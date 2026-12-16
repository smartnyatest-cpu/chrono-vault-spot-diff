/**
 * Main 3D game controller: synchronized Q/E, mouse & touch turntable rotation,
 * Three.js Raycaster + 2D fallback hit testing, Chrono-Agent accusation,
 * tactical Chrono-Rift repel, 180-diorama Gallery, 20-Kind Codex, and ?shot= hooks.
 */

import { SoundEngine } from '../audio/sound.js';
import { DIORAMAS_PER_WORLD, dioramaTitle, FORGERS, WORLDS } from '../core/differences.js';
import { generate3dCase } from '../world/worlds3d.js';
import { getGalleryHit, render3dCodex, render3dGallery } from './codex.js';
import { ACCUSE_BTNS, LEFT_RECT, RIGHT_RECT, Stage3D } from './stage3d.js';

const STORAGE_KEY = 'chrono_vault_progress_v2';

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : { solved: {} };
  } catch (_) {
    return { solved: {} };
  }
}

function saveCaseProgress(actIdx, caseIdx, score, stars) {
  const prog = loadProgress();
  const key = `${actIdx}-${caseIdx}`;
  const prev = prog.solved[key];
  prog.solved[key] = {
    bestScore: Math.max(prev?.bestScore || 0, score),
    stars: Math.max(prev?.stars || 0, stars),
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prog));
  } catch (_) {}
}

const webglCanvas = document.getElementById('webgl-canvas');
const overlayCanvas = document.getElementById('overlay-canvas');
const toastEl = document.getElementById('toast');
const stage = new Stage3D(webglCanvas, overlayCanvas);
const sound = new SoundEngine();

const ui = {
  act: document.getElementById('hud-act'),
  caseTitle: document.getElementById('hud-case'),
  pips: document.getElementById('pip-track'),
  found: document.getElementById('hud-found'),
  total: document.getElementById('hud-total'),
  remaining: document.getElementById('hud-remaining'),
  score: document.getElementById('hud-score'),
  streak: document.getElementById('hud-streak'),
  btnCases: document.getElementById('btn-cases'),
  btnGallery: document.getElementById('btn-gallery'),
  btnCodex: document.getElementById('btn-codex'),
  btnCloseCases: document.getElementById('btn-close-cases'),
  btnRotL: document.getElementById('btn-rot-l'),
  btnRotR: document.getElementById('btn-rot-r'),
  btnSky: document.getElementById('btn-sky'),
  btnXray: document.getElementById('btn-xray'),
  btnUv: document.getElementById('btn-uv'),
  btnHint: document.getElementById('btn-hint'),
  btnAudio: document.getElementById('btn-audio'),
  casesModal: document.getElementById('cases-modal'),
  modalTitle: document.getElementById('modal-progress-title'),
  actTabs: document.getElementById('act-tabs'),
  caseGrid: document.getElementById('case-grid'),
};

let toastTimer = null;
function showToast(msg) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

const state = {
  actIndex: 0,
  caseIndex: 0,
  modalAct: 0,
  scene: null,
  phase: 'play',
  score: 0,
  streak: 1,
  timeLeft: 135,
  turntableYaw: 0.42,
  targetYaw: 0.42,
  cameraPitch: 0.56,
  targetPitch: 0.56,
  cameraZoom: 8.6,
  targetZoom: 8.6,
  skyPreset: null,
  xrayActive: false,
  uvTarget: null,
  hintTarget: null,
  accusedForger: null,
  accusedCorrect: false,
  hoverRel: null,
  misses: [],
  callouts: [],
  particles: [],
  swabZ: -3.4,
  swabTimer: 18,
  astrolabeCharge: 0,
  riftFreezeTimer: 0,
  viewMode: 'play',
  galleryPage: 0,
  dragging: false,
  dragMoved: false,
  lastDragX: 0,
  lastDragY: 0,
  pinchDist: null,
  frozen: false,
};

function setViewMode(mode) {
  state.viewMode = mode;
  if (ui.btnGallery) ui.btnGallery.classList.toggle('active', mode === 'gallery');
  if (ui.btnCodex) ui.btnCodex.classList.toggle('active', mode === 'codex');
  if (mode === 'gallery') render3dGallery(stage, state.galleryPage);
  else if (mode === 'codex') render3dCodex(stage);
}

function loadCase(actIndex, caseIndex) {
  state.actIndex = ((actIndex % WORLDS.length) + WORLDS.length) % WORLDS.length;
  state.caseIndex = ((caseIndex % DIORAMAS_PER_WORLD) + DIORAMAS_PER_WORLD) % DIORAMAS_PER_WORLD;
  state.scene = generate3dCase(state.actIndex, state.caseIndex);
  stage.loadDiorama(state.scene);
  state.phase = 'play';
  state.streak = 1;
  state.timeLeft = state.scene.timeLimit;
  state.turntableYaw = state.targetYaw = 0.42;
  state.cameraPitch = state.targetPitch = 0.56;
  state.cameraZoom = state.targetZoom = 8.6;
  state.swabZ = -3.4;
  state.swabTimer = 18;
  state.astrolabeCharge = 0;
  state.riftFreezeTimer = 0;
  state.uvTarget = null;
  state.hintTarget = null;
  state.accusedForger = null;
  state.accusedCorrect = false;
  state.misses = [];
  state.callouts = [];
  state.particles = [];
  setViewMode('play');
  syncHud();
}

function syncHud() {
  const act = state.scene.act;
  const total = state.scene.differences.length;
  const found = state.scene.differences.filter((d) => d.found).length;
  const remaining = state.scene.differences.filter((d) => !d.found && !d.cleaned).length;

  ui.act.textContent = `Wing ${act.roman} · ${act.title}`;
  ui.caseTitle.textContent = `#${state.actIndex * DIORAMAS_PER_WORLD + state.caseIndex + 1}/180 · ${state.scene.title.split(' ').slice(0, 3).join(' ')}`;
  ui.found.textContent = String(found);
  ui.total.textContent = String(total);
  ui.remaining.textContent = String(remaining);
  ui.score.textContent = state.score.toLocaleString();
  ui.streak.textContent = `×${state.streak}`;
  if (ui.btnXray) ui.btnXray.classList.toggle('active', state.xrayActive);
  if (ui.btnUv) ui.btnUv.classList.toggle('active', Boolean(state.uvTarget));

  ui.pips.innerHTML = '';
  state.scene.differences.forEach((d) => {
    const pip = document.createElement('span');
    pip.className = `pip${d.found ? ' found' : d.cleaned ? ' lost' : ''}`;
    ui.pips.appendChild(pip);
  });
}

function toCanvasCoords(clientX, clientY) {
  const rect = overlayCanvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * overlayCanvas.width,
    y: ((clientY - rect.top) / rect.height) * overlayCanvas.height,
  };
}

function hitPlate(x, y) {
  if (x >= LEFT_RECT.x && x <= LEFT_RECT.x + LEFT_RECT.w && y >= LEFT_RECT.y && y <= LEFT_RECT.y + LEFT_RECT.h) return LEFT_RECT;
  if (x >= RIGHT_RECT.x && x <= RIGHT_RECT.x + RIGHT_RECT.w && y >= RIGHT_RECT.y && y <= RIGHT_RECT.y + RIGHT_RECT.h) return RIGHT_RECT;
  return null;
}

function completeCase(won) {
  state.phase = won ? 'solved' : 'timeout';
  if (won) {
    const foundCount = state.scene.differences.filter((d) => d.found).length;
    const stars = foundCount === state.scene.differences.length ? 3 : foundCount >= state.scene.differences.length - 1 ? 2 : 1;
    state.score += Math.round(state.timeLeft * 12) + 500;
    saveCaseProgress(state.actIndex, state.caseIndex, state.score, stars);
    sound.playSolved();
  }
  syncHud();
}

function handlePlateClick(x, y) {
  if (state.viewMode === 'gallery') {
    const hit = getGalleryHit(x, y, state.galleryPage);
    if (hit) {
      sound.playClick();
      loadCase(hit.worldIdx, hit.modelIdx);
      showToast(`Loaded #${hit.worldIdx * DIORAMAS_PER_WORLD + hit.modelIdx + 1} · ${state.scene.title}`);
    } else {
      setViewMode('play');
    }
    return;
  }
  if (state.viewMode === 'codex') {
    setViewMode('play');
    return;
  }
  if (state.phase !== 'play') {
    if (state.phase === 'solved') advanceCase();
    else loadCase(state.actIndex, state.caseIndex);
    return;
  }

  const foundCount = state.scene.differences.filter((d) => d.found).length;
  if (foundCount >= 3 && !state.accusedForger) {
    for (const btn of ACCUSE_BTNS) {
      if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) {
        state.accusedForger = btn.id;
        state.accusedCorrect = btn.id === state.scene.primaryForger;
        if (state.accusedCorrect) {
          state.score += 500;
          showToast(`Correct! ${FORGERS[btn.id].name} unmasked (+500)`);
        } else {
          showToast(`Not ${FORGERS[btn.id].short} — true agent is ${FORGERS[state.scene.primaryForger].name}!`);
        }
        sound.playAccuse(state.accusedCorrect);
        syncHud();
        return;
      }
    }
  }

  const rect = hitPlate(x, y);
  if (!rect) return;
  const isRight = rect === RIGHT_RECT;

  let matched = null;
  const hitDiffId = stage.raycastDiffOnPlate(x, y, rect);
  if (hitDiffId) {
    const cand = state.scene.differences.find((d) => d.id === hitDiffId && !d.found && !d.cleaned);
    if (cand) matched = cand;
  }

  if (!matched) {
    let bestDist = Infinity;
    for (const diff of state.scene.differences) {
      if (diff.found || diff.cleaned) continue;
      const proj = stage.projectDiffToPlate(diff, rect, state.turntableYaw, isRight);
      if (!proj) continue;
      const dist = Math.hypot(x - proj.x, y - proj.y);
      if (dist <= 30 && dist < bestDist) {
        bestDist = dist;
        matched = diff;
      }
    }
  }

  if (matched) {
    matched.found = true;
    matched.foundAt = performance.now() / 1000;
    if (state.hintTarget === matched) state.hintTarget = null;
    if (state.uvTarget === matched) state.uvTarget = null;

    const pts = 200 * state.streak;
    state.score += pts;
    state.streak = Math.min(5, state.streak + 1);
    state.astrolabeCharge = Math.min(3, state.astrolabeCharge + 1);
    if (state.streak >= 2 && state.swabZ > -3.4) state.swabZ = Math.max(-3.4, state.swabZ - 1.1);

    const rp = stage.projectDiffToPlate(matched, rect, state.turntableYaw, isRight);
    state.callouts.push({
      x: rp?.x ?? x,
      y: rp?.y ?? y,
      text: `+${pts}${state.streak >= 2 ? ' · RIFT REPELLED' : ''} · ${matched.label}`,
      age: 0,
    });

    for (const [r, rightFlag] of [[LEFT_RECT, false], [RIGHT_RECT, true]]) {
      const p = stage.projectDiffToPlate(matched, r, state.turntableYaw, rightFlag);
      if (!p) continue;
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * Math.PI * 2;
        const spd = 45 + (k % 3) * 32;
        state.particles.push({ x: p.x, y: p.y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, age: 0, life: 0.55 });
      }
    }
    sound.playFind(state.streak);

    if (state.scene.differences.every((d) => d.found || d.cleaned)) {
      completeCase(true);
    } else {
      syncHud();
    }
  } else {
    state.streak = 1;
    state.timeLeft = Math.max(0, state.timeLeft - 3);
    state.misses.push({ x, y, age: 0 });
    sound.playMiss();
    if (state.timeLeft <= 0) completeCase(false);
    else syncHud();
  }
}

function triggerHint() {
  if (state.phase !== 'play' || state.viewMode !== 'play') return;
  const unfound = state.scene.differences.filter((d) => !d.found && !d.cleaned);
  if (unfound.length === 0) return;
  state.hintTarget = unfound[0];
  state.timeLeft = Math.max(1, state.timeLeft - 5);
  sound.playHint();
  syncHud();
}

function triggerUvLamp() {
  if (state.phase !== 'play' || state.viewMode !== 'play') return;
  const unfound = state.scene.differences.filter((d) => !d.found && !d.cleaned);
  if (unfound.length === 0) return;
  state.uvTarget = state.uvTarget ? null : unfound[unfound.length - 1];
  sound.playHint();
  syncHud();
}

function triggerTemporalPulse() {
  if (state.phase !== 'play' || state.viewMode !== 'play' || state.astrolabeCharge < 3) return;
  state.astrolabeCharge = 0;
  state.riftFreezeTimer = 8;
  state.swabZ = Math.max(-3.4, state.swabZ - 2.0);
  sound.playPulse();
  showToast('Temporal Pulse! Chrono-Rift frozen for 8s');
  state.callouts.push({
    x: RIGHT_RECT.x + RIGHT_RECT.w / 2,
    y: RIGHT_RECT.y + 92,
    text: 'TEMPORAL PULSE · RIFT FROZEN 8s',
    age: 0,
  });
  syncHud();
}

function advanceCase() {
  if (state.caseIndex + 1 < DIORAMAS_PER_WORLD) loadCase(state.actIndex, state.caseIndex + 1);
  else loadCase(state.actIndex + 1, 0);
}

function openCasesModal() {
  state.modalAct = state.actIndex;
  renderCasesModal();
  ui.casesModal.classList.remove('hidden');
}

function renderCasesModal() {
  const prog = loadProgress();
  const solvedCount = Object.keys(prog.solved).length;
  if (ui.modalTitle) ui.modalTitle.textContent = `180 3D Dioramas · ${solvedCount}/180 Solved`;

  ui.actTabs.innerHTML = '';
  WORLDS.forEach((world, idx) => {
    const btn = document.createElement('button');
    btn.className = `brass-btn${idx === state.modalAct ? ' active' : ''}`;
    btn.textContent = `${world.roman}. ${world.title}`;
    btn.addEventListener('click', () => {
      state.modalAct = idx;
      renderCasesModal();
    });
    ui.actTabs.appendChild(btn);
  });

  const world = WORLDS[state.modalAct];
  ui.caseGrid.innerHTML = '';
  for (let idx = 0; idx < DIORAMAS_PER_WORLD; idx++) {
    const tile = document.createElement('button');
    const isCur = state.modalAct === state.actIndex && idx === state.caseIndex;
    const rec = prog.solved[`${state.modalAct}-${idx}`];
    const starsStr = rec ? '★'.repeat(rec.stars) + '☆'.repeat(3 - rec.stars) : '';
    tile.className = `case-tile${isCur ? ' current' : ''}${rec ? ' solved' : ''}`;
    tile.innerHTML = `<div class="case-tile-head"><strong>#${state.modalAct * DIORAMAS_PER_WORLD + idx + 1}</strong><span class="case-stars">${starsStr}</span></div><span>${dioramaTitle(state.modalAct, idx)}</span><small>${world.diffCount} 3D rifts${rec ? ` · Best ${rec.bestScore.toLocaleString()}` : ''}</small>`;
    tile.addEventListener('click', () => {
      loadCase(state.modalAct, idx);
      ui.casesModal.classList.add('hidden');
    });
    ui.caseGrid.appendChild(tile);
  }
}

overlayCanvas.addEventListener('mousedown', (ev) => {
  state.dragging = true;
  state.dragMoved = false;
  state.lastDragX = ev.clientX;
  state.lastDragY = ev.clientY;
});

window.addEventListener('mousemove', (ev) => {
  const pos = toCanvasCoords(ev.clientX, ev.clientY);
  const rect = hitPlate(pos.x, pos.y);
  state.hoverRel = rect ? { u: (pos.x - rect.x) / rect.w, v: (pos.y - rect.y) / rect.h } : null;

  if (!state.dragging) return;
  const dx = ev.clientX - state.lastDragX;
  const dy = ev.clientY - state.lastDragY;
  if (Math.abs(dx) > 3 || Math.abs(dy) > 3) state.dragMoved = true;
  state.targetYaw += dx * 0.011;
  state.targetPitch = Math.max(0.28, Math.min(1.05, state.targetPitch + dy * 0.006));
  state.lastDragX = ev.clientX;
  state.lastDragY = ev.clientY;
});

overlayCanvas.addEventListener('mouseleave', () => { state.hoverRel = null; });
window.addEventListener('mouseup', () => { state.dragging = false; });

overlayCanvas.addEventListener('click', (ev) => {
  if (state.dragMoved) return;
  const { x, y } = toCanvasCoords(ev.clientX, ev.clientY);
  handlePlateClick(x, y);
});

overlayCanvas.addEventListener('wheel', (ev) => {
  ev.preventDefault();
  state.targetZoom = Math.max(5.5, Math.min(11.5, state.targetZoom + ev.deltaY * 0.005));
}, { passive: false });

overlayCanvas.addEventListener('touchstart', (ev) => {
  if (ev.touches.length === 1) {
    state.dragging = true;
    state.dragMoved = false;
    state.lastDragX = ev.touches[0].clientX;
    state.lastDragY = ev.touches[0].clientY;
    state.pinchDist = null;
  } else if (ev.touches.length === 2) {
    state.dragging = false;
    state.dragMoved = true;
    state.pinchDist = Math.hypot(
      ev.touches[0].clientX - ev.touches[1].clientX,
      ev.touches[0].clientY - ev.touches[1].clientY,
    );
  }
}, { passive: true });

overlayCanvas.addEventListener('touchmove', (ev) => {
  ev.preventDefault();
  if (ev.touches.length === 1 && state.dragging) {
    const dx = ev.touches[0].clientX - state.lastDragX;
    const dy = ev.touches[0].clientY - state.lastDragY;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) state.dragMoved = true;
    state.targetYaw += dx * 0.012;
    state.targetPitch = Math.max(0.28, Math.min(1.05, state.targetPitch + dy * 0.007));
    state.lastDragX = ev.touches[0].clientX;
    state.lastDragY = ev.touches[0].clientY;
  } else if (ev.touches.length === 2 && state.pinchDist) {
    const nd = Math.hypot(
      ev.touches[0].clientX - ev.touches[1].clientX,
      ev.touches[0].clientY - ev.touches[1].clientY,
    );
    state.targetZoom = Math.max(5.5, Math.min(11.5, state.targetZoom + (state.pinchDist - nd) * 0.02));
    state.pinchDist = nd;
  }
}, { passive: false });

overlayCanvas.addEventListener('touchend', (ev) => {
  if (!state.dragMoved && ev.changedTouches.length === 1) {
    const { x, y } = toCanvasCoords(ev.changedTouches[0].clientX, ev.changedTouches[0].clientY);
    handlePlateClick(x, y);
  }
  state.dragging = false;
  state.pinchDist = null;
});

if (ui.btnRotL) ui.btnRotL.addEventListener('click', () => { state.targetYaw -= 0.55; sound.playClick(); });
if (ui.btnRotR) ui.btnRotR.addEventListener('click', () => { state.targetYaw += 0.55; sound.playClick(); });
if (ui.btnSky) ui.btnSky.addEventListener('click', () => {
  const order = [null, 'daylight', 'sunset', 'night'];
  state.skyPreset = order[(order.indexOf(state.skyPreset) + 1) % order.length];
  sound.playClick();
});
if (ui.btnXray) ui.btnXray.addEventListener('click', () => { state.xrayActive = !state.xrayActive; sound.playClick(); syncHud(); });
if (ui.btnUv) ui.btnUv.addEventListener('click', triggerUvLamp);
ui.btnHint.addEventListener('click', triggerHint);
ui.btnCases.addEventListener('click', openCasesModal);
if (ui.btnGallery) ui.btnGallery.addEventListener('click', () => setViewMode(state.viewMode === 'gallery' ? 'play' : 'gallery'));
if (ui.btnCodex) ui.btnCodex.addEventListener('click', () => setViewMode(state.viewMode === 'codex' ? 'play' : 'codex'));
ui.btnCloseCases.addEventListener('click', () => ui.casesModal.classList.add('hidden'));
ui.btnAudio.addEventListener('click', () => {
  const muted = sound.toggleMute();
  ui.btnAudio.textContent = muted ? '✕' : '♪';
});

window.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') { ui.casesModal.classList.add('hidden'); setViewMode('play'); }
  else if (ev.key === '1') state.skyPreset = 'daylight';
  else if (ev.key === '2') state.skyPreset = 'sunset';
  else if (ev.key === '3') state.skyPreset = 'night';
  else if (ev.key === '0') state.skyPreset = null;
  else if (ev.key === 'q' || ev.key === 'Q') { state.targetYaw -= 0.45; sound.playClick(); }
  else if (ev.key === 'e' || ev.key === 'E') { state.targetYaw += 0.45; sound.playClick(); }
  else if (ev.key === 'w' || ev.key === 'W') state.targetPitch = Math.min(1.05, state.targetPitch + 0.08);
  else if (ev.key === 's' || ev.key === 'S') state.targetPitch = Math.max(0.28, state.targetPitch - 0.08);
  else if (ev.key === '=' || ev.key === '+') state.targetZoom = Math.max(5.5, state.targetZoom - 0.5);
  else if (ev.key === '-' || ev.key === '_') state.targetZoom = Math.min(11.5, state.targetZoom + 0.5);
  else if (ev.key === 'g' || ev.key === 'G') setViewMode(state.viewMode === 'gallery' ? 'play' : 'gallery');
  else if (ev.key === 'c' || ev.key === 'C') setViewMode(state.viewMode === 'codex' ? 'play' : 'codex');
  else if (ev.key === 'x' || ev.key === 'X') { state.xrayActive = !state.xrayActive; sound.playClick(); syncHud(); }
  else if (ev.key === 'u' || ev.key === 'U') triggerUvLamp();
  else if (ev.key === 'h' || ev.key === 'H') triggerHint();
  else if (ev.key === 'm' || ev.key === 'M') {
    const muted = sound.toggleMute();
    ui.btnAudio.textContent = muted ? '✕' : '♪';
  } else if (ev.key === 'Tab') {
    ev.preventDefault();
    if (ui.casesModal.classList.contains('hidden')) openCasesModal();
    else ui.casesModal.classList.add('hidden');
  } else if (ev.key === ' ' || ev.key === 'Enter') {
    if (state.phase === 'play' && ev.key === ' ') {
      ev.preventDefault();
      triggerTemporalPulse();
    } else if (state.phase === 'solved') { ev.preventDefault(); advanceCase(); }
    else if (state.phase === 'timeout') { ev.preventDefault(); loadCase(state.actIndex, state.caseIndex); }
  }
});

function applyShotQuery() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return;

  if (shot === 'gallery' || shot === 'codex') {
    state.frozen = true;
    setViewMode(shot);
    syncHud();
    return;
  }

  const act = Number(params.get('act') ?? 0);
  const cIdx = Number(params.get('case') ?? 0);
  const foundN = Number(params.get('found') ?? 3);
  loadCase(act, cIdx);
  state.frozen = true;

  if (shot === 'play' || shot === 'backside') {
    const diffs = state.scene.differences;
    const count = Math.min(foundN, diffs.length - 2);
    for (let i = 0; i < count; i++) {
      diffs[i].found = true;
      diffs[i].foundAt = 0;
      state.score += 200 * (i + 1);
    }
    if (diffs.length > 5) diffs[diffs.length - 1].cleaned = true;
    state.streak = Math.min(5, foundN + 1);
    state.astrolabeCharge = 3;
    state.timeLeft = state.scene.timeLimit - 24;
    state.swabZ = -0.35;
    state.uvTarget = diffs.find((d) => !d.found && !d.cleaned && d.zone !== 'back') || diffs[Math.min(count, diffs.length - 1)];
    if (shot === 'backside') {
      state.turntableYaw = state.targetYaw = 3.25;
      state.skyPreset = 'sunset';
    }
    if (count > 0) {
      stage.camera.position.set(
        0,
        Math.sin(state.cameraPitch) * state.cameraZoom,
        Math.cos(state.cameraPitch) * state.cameraZoom,
      );
      stage.camera.lookAt(0, 0.35, 0);
      stage.camera.updateMatrixWorld(true);
      const lastDiff = diffs[0];
      const rp = stage.projectDiffToPlate(lastDiff, RIGHT_RECT, state.turntableYaw, true);
      if (rp) {
        const cy = Math.max(RIGHT_RECT.y + 68, Math.min(RIGHT_RECT.y + RIGHT_RECT.h - 24, rp.y));
        state.callouts.push({
          x: rp.x,
          y: cy,
          text: `+${200 * count} · RIFT REPELLED · ${lastDiff.label}`,
          age: 0.15,
        });
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2;
          state.particles.push({ x: rp.x + Math.cos(a) * 20, y: rp.y + Math.sin(a) * 20, vx: 0, vy: 0, age: 0.15, life: 0.55 });
        }
      }
    }
  }
  syncHud();
}

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (!state.frozen) {
    const damp = 1 - Math.exp(-11 * dt);
    state.turntableYaw += (state.targetYaw - state.turntableYaw) * damp;
    state.cameraPitch += (state.targetPitch - state.cameraPitch) * damp;
    state.cameraZoom += (state.targetZoom - state.cameraZoom) * damp;
  }

  if (!state.frozen && state.viewMode === 'play' && state.phase === 'play' && ui.casesModal.classList.contains('hidden')) {
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    if (state.riftFreezeTimer > 0) {
      state.riftFreezeTimer = Math.max(0, state.riftFreezeTimer - dt);
    } else {
      state.swabTimer -= dt;
    }
    if (state.riftFreezeTimer <= 0 && state.swabTimer <= 0) {
      state.swabZ += dt * 0.42;
      for (const d of state.scene.differences) {
        if (!d.found && !d.cleaned) {
          const rz = d.z * Math.cos(state.turntableYaw) - d.x * Math.sin(state.turntableYaw);
          if (rz <= state.swabZ - 0.15) {
            d.cleaned = true;
            sound.playWipe();
            const rp = stage.projectDiffToPlate(d, RIGHT_RECT, state.turntableYaw, true);
            if (rp) state.callouts.push({ x: rp.x, y: rp.y, text: `WIPED · ${d.label}`, age: 0 });
            syncHud();
          }
        }
      }
      if (state.swabZ >= 3.4) {
        state.swabZ = -3.4;
        state.swabTimer = 18;
      }
    }
    if (state.timeLeft <= 0 || state.scene.differences.every((d) => d.found || d.cleaned)) {
      const won = state.scene.differences.some((d) => d.found) && state.timeLeft > 0;
      completeCase(won);
    }
  }

  for (const m of state.misses) m.age += dt;
  state.misses = state.misses.filter((m) => m.age < 0.65);

  for (const c of state.callouts) c.age += dt;
  state.callouts = state.callouts.filter((c) => c.age < 1.4);

  for (const p of state.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  state.particles = state.particles.filter((p) => p.age < p.life);

  if (state.viewMode === 'play') {
    stage.render(state, state.frozen ? 1.2 : now / 1000);
  }

  if (!state.frozen) requestAnimationFrame(loop);
}

loadCase(0, 0);
applyShotQuery();
requestAnimationFrame(loop);
