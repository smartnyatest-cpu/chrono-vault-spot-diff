/**
 * Main 3D game controller: synchronized Q/E & drag turntable rotation,
 * 3D screen-projected hit testing, tactical Restorer Swab repel,
 * 180-diorama Gallery, 20-Kind Codex, and deterministic ?shot= hooks.
 */

import { SoundEngine } from '../audio/sound.js';
import { DIORAMAS_PER_WORLD, WORLDS } from '../core/differences.js';
import { generate3dCase } from '../world/worlds3d.js';
import { render3dCodex, render3dGallery } from './codex.js';
import { LEFT_RECT, RIGHT_RECT, Stage3D } from './stage3d.js';

const webglCanvas = document.getElementById('webgl-canvas');
const overlayCanvas = document.getElementById('overlay-canvas');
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
  actTabs: document.getElementById('act-tabs'),
  caseGrid: document.getElementById('case-grid'),
};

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
  cameraPitch: 0.56,
  cameraZoom: 8.6,
  skyPreset: null, // null (world default) | 'daylight' | 'sunset' | 'night'
  xrayActive: false,
  uvTarget: null,
  hintTarget: null,
  misses: [],
  callouts: [],
  particles: [],
  swabZ: -3.4,
  swabTimer: 18,
  viewMode: 'play',
  dragging: false,
  dragMoved: false,
  lastDragX: 0,
  lastDragY: 0,
  frozen: false,
};

function loadCase(actIndex, caseIndex) {
  state.actIndex = ((actIndex % WORLDS.length) + WORLDS.length) % WORLDS.length;
  state.caseIndex = ((caseIndex % DIORAMAS_PER_WORLD) + DIORAMAS_PER_WORLD) % DIORAMAS_PER_WORLD;
  state.scene = generate3dCase(state.actIndex, state.caseIndex);
  stage.loadDiorama(state.scene);
  state.phase = 'play';
  state.streak = 1;
  state.timeLeft = state.scene.timeLimit;
  state.turntableYaw = 0.42;
  state.swabZ = -3.4;
  state.swabTimer = 18;
  state.uvTarget = null;
  state.hintTarget = null;
  state.misses = [];
  state.callouts = [];
  state.particles = [];
  state.viewMode = 'play';
  syncHud();
}

function syncHud() {
  const act = state.scene.act;
  const total = state.scene.differences.length;
  const found = state.scene.differences.filter((d) => d.found).length;
  const remaining = total - found;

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
  for (let i = 0; i < total; i++) {
    const pip = document.createElement('span');
    pip.className = `pip${i < found ? ' found' : ''}`;
    ui.pips.appendChild(pip);
  }
}

function toCanvasCoords(ev) {
  const rect = overlayCanvas.getBoundingClientRect();
  return {
    x: ((ev.clientX - rect.left) / rect.width) * overlayCanvas.width,
    y: ((ev.clientY - rect.top) / rect.height) * overlayCanvas.height,
  };
}

function hitPlate(x, y) {
  if (x >= LEFT_RECT.x && x <= LEFT_RECT.x + LEFT_RECT.w && y >= LEFT_RECT.y && y <= LEFT_RECT.y + LEFT_RECT.h) return LEFT_RECT;
  if (x >= RIGHT_RECT.x && x <= RIGHT_RECT.x + RIGHT_RECT.w && y >= RIGHT_RECT.y && y <= RIGHT_RECT.y + RIGHT_RECT.h) return RIGHT_RECT;
  return null;
}

function handlePlateClick(x, y) {
  if (state.viewMode !== 'play') {
    state.viewMode = 'play';
    return;
  }
  if (state.phase !== 'play') {
    if (state.phase === 'solved') advanceCase();
    else loadCase(state.actIndex, state.caseIndex);
    return;
  }

  const rect = hitPlate(x, y);
  if (!rect) return;

  let matched = null;
  let bestDist = Infinity;
  for (const diff of state.scene.differences) {
    if (diff.found || diff.cleaned) continue;
    const proj = stage.projectDiffToPlate(diff, rect, state.turntableYaw);
    if (!proj) continue;
    const dist = Math.hypot(x - proj.x, y - proj.y);
    if (dist <= 34 && dist < bestDist) {
      bestDist = dist;
      matched = diff;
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
    if (state.streak >= 2 && state.swabZ > -3.4) state.swabZ = Math.max(-3.4, state.swabZ - 1.1);

    const rp = stage.projectDiffToPlate(matched, rect, state.turntableYaw);
    state.callouts.push({
      x: rp?.x ?? x,
      y: rp?.y ?? y,
      text: `+${pts}${state.streak >= 2 ? ' · SWAB REPELLED' : ''} · ${matched.label}`,
      age: 0,
    });

    for (const r of [LEFT_RECT, RIGHT_RECT]) {
      const p = stage.projectDiffToPlate(matched, r, state.turntableYaw);
      if (!p) continue;
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * Math.PI * 2;
        const spd = 45 + (k % 3) * 32;
        state.particles.push({ x: p.x, y: p.y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, age: 0, life: 0.55 });
      }
    }
    sound.playFind(state.streak);

    if (state.scene.differences.every((d) => d.found || d.cleaned)) {
      state.score += Math.round(state.timeLeft * 12) + 500;
      state.phase = 'solved';
      sound.playSolved();
    }
    syncHud();
  } else {
    state.streak = 1;
    state.timeLeft = Math.max(0, state.timeLeft - 3);
    state.misses.push({ x, y, age: 0 });
    sound.playMiss();
    if (state.timeLeft <= 0) state.phase = 'timeout';
    syncHud();
  }
}

function triggerHint() {
  if (state.phase !== 'play') return;
  const unfound = state.scene.differences.filter((d) => !d.found && !d.cleaned);
  if (unfound.length === 0) return;
  state.hintTarget = unfound[0];
  state.timeLeft = Math.max(1, state.timeLeft - 5);
  sound.playHint();
  syncHud();
}

function triggerUvLamp() {
  if (state.phase !== 'play') return;
  const unfound = state.scene.differences.filter((d) => !d.found && !d.cleaned);
  if (unfound.length === 0) return;
  state.uvTarget = state.uvTarget ? null : unfound[unfound.length - 1];
  sound.playHint();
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
    tile.className = `case-tile${isCur ? ' current' : ''}`;
    tile.innerHTML = `<strong>Model ${state.modalAct * DIORAMAS_PER_WORLD + idx + 1}</strong><span>${world.title}</span><small>${world.diffCount} 3D slips</small>`;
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
  if (!state.dragging) return;
  const dx = ev.clientX - state.lastDragX;
  const dy = ev.clientY - state.lastDragY;
  if (Math.abs(dx) > 3 || Math.abs(dy) > 3) state.dragMoved = true;
  state.turntableYaw += dx * 0.01;
  state.cameraPitch = Math.max(0.28, Math.min(1.05, state.cameraPitch + dy * 0.006));
  state.lastDragX = ev.clientX;
  state.lastDragY = ev.clientY;
});
overlayCanvas.addEventListener('wheel', (ev) => {
  ev.preventDefault();
  state.cameraZoom = Math.max(5.5, Math.min(11.5, state.cameraZoom + ev.deltaY * 0.005));
}, { passive: false });
window.addEventListener('mouseup', () => {
  state.dragging = false;
});
overlayCanvas.addEventListener('click', (ev) => {
  if (state.dragMoved) return;
  const { x, y } = toCanvasCoords(ev);
  handlePlateClick(x, y);
});

if (ui.btnRotL) ui.btnRotL.addEventListener('click', () => { state.turntableYaw -= 0.45; });
if (ui.btnRotR) ui.btnRotR.addEventListener('click', () => { state.turntableYaw += 0.45; });
if (ui.btnSky) ui.btnSky.addEventListener('click', () => {
  const order = [null, 'daylight', 'sunset', 'night'];
  state.skyPreset = order[(order.indexOf(state.skyPreset) + 1) % order.length];
});
if (ui.btnXray) ui.btnXray.addEventListener('click', () => { state.xrayActive = !state.xrayActive; syncHud(); });
if (ui.btnUv) ui.btnUv.addEventListener('click', triggerUvLamp);
ui.btnHint.addEventListener('click', triggerHint);
ui.btnCases.addEventListener('click', openCasesModal);
if (ui.btnGallery) ui.btnGallery.addEventListener('click', () => { state.viewMode = state.viewMode === 'gallery' ? 'play' : 'gallery'; });
if (ui.btnCodex) ui.btnCodex.addEventListener('click', () => { state.viewMode = state.viewMode === 'codex' ? 'play' : 'codex'; });
ui.btnCloseCases.addEventListener('click', () => ui.casesModal.classList.add('hidden'));
ui.btnAudio.addEventListener('click', () => {
  const muted = sound.toggleMute();
  ui.btnAudio.textContent = muted ? '✕' : '♪';
});

window.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') state.viewMode = 'play';
  else if (ev.key === '1') state.skyPreset = 'daylight';
  else if (ev.key === '2') state.skyPreset = 'sunset';
  else if (ev.key === '3') state.skyPreset = 'night';
  else if (ev.key === 'q' || ev.key === 'Q') state.turntableYaw -= 0.35;
  else if (ev.key === 'e' || ev.key === 'E') state.turntableYaw += 0.35;
  else if (ev.key === 'w' || ev.key === 'W') state.cameraPitch = Math.min(1.05, state.cameraPitch + 0.08);
  else if (ev.key === 's' || ev.key === 'S') state.cameraPitch = Math.max(0.28, state.cameraPitch - 0.08);
  else if (ev.key === '=' || ev.key === '+') state.cameraZoom = Math.max(5.5, state.cameraZoom - 0.5);
  else if (ev.key === '-' || ev.key === '_') state.cameraZoom = Math.min(11.5, state.cameraZoom + 0.5);
  else if (ev.key === 'g' || ev.key === 'G') state.viewMode = state.viewMode === 'gallery' ? 'play' : 'gallery';
  else if (ev.key === 'c' || ev.key === 'C') state.viewMode = state.viewMode === 'codex' ? 'play' : 'codex';
  else if (ev.key === 'x' || ev.key === 'X') { state.xrayActive = !state.xrayActive; syncHud(); }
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
    if (state.phase === 'solved') { ev.preventDefault(); advanceCase(); }
    else if (state.phase === 'timeout') { ev.preventDefault(); loadCase(state.actIndex, state.caseIndex); }
  }
});

function applyShotQuery() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return;

  if (shot === 'gallery' || shot === 'codex') {
    state.viewMode = shot;
    state.frozen = true;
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
    for (let i = 0; i < Math.min(foundN, diffs.length - 2); i++) {
      diffs[i].found = true;
      diffs[i].foundAt = 0;
      state.score += 200 * (i + 1);
    }
    if (diffs.length > 5) diffs[diffs.length - 1].cleaned = true;
    state.streak = Math.min(5, foundN + 1);
    state.timeLeft = state.scene.timeLimit - 24;
    state.swabZ = -0.35;
    state.uvTarget = diffs[Math.min(foundN + 1, diffs.length - 1)];
    if (shot === 'backside') {
      state.turntableYaw = 3.25;
      state.skyPreset = 'sunset';
    }
  }
  syncHud();
}

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (!state.frozen && state.viewMode === 'play' && state.phase === 'play' && ui.casesModal.classList.contains('hidden')) {
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    state.swabTimer -= dt;
    if (state.swabTimer <= 0) {
      state.swabZ += dt * 0.42;
      for (const d of state.scene.differences) {
        if (!d.found && !d.cleaned) {
          const rz = d.z * Math.cos(state.turntableYaw) - d.x * Math.sin(state.turntableYaw);
          if (rz <= state.swabZ - 0.15) {
            d.cleaned = true;
            const rp = stage.projectDiffToPlate(d, RIGHT_RECT, state.turntableYaw);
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
      state.phase = state.scene.differences.some((d) => d.found) && state.timeLeft > 0 ? 'solved' : 'timeout';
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

  stage.render(state, state.frozen ? 1.2 : now / 1000);
  if (state.viewMode === 'gallery') render3dGallery(stage);
  else if (state.viewMode === 'codex') render3dCodex(stage);

  if (!state.frozen) requestAnimationFrame(loop);
}

loadCase(0, 0);
applyShotQuery();
requestAnimationFrame(loop);
