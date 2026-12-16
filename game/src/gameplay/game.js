/**
 * Main game controller: state loop, mouse/keyboard controls, UV Lamp,
 * 120-painting Gallery modal, and deterministic ?shot= inspection hooks.
 */

import { SoundEngine } from '../audio/sound.js';
import { WORLDS } from '../core/differences.js';
import { generateCase } from '../world/worlds.js';
import { GameRenderer, LEFT_RECT, RIGHT_RECT } from './renderer.js';

const canvas = document.getElementById('game-canvas');
const renderer = new GameRenderer(canvas);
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
  btnLoupe: document.getElementById('btn-loupe'),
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
  timeLeft: 130,
  loupeActive: false,
  xrayActive: false,
  uvTarget: null,
  hintTarget: null,
  misses: [],
  callouts: [],
  particles: [],
  shake: 0,
  pointer: { x: 0, y: 0, insidePlate: false, plate: 'right', localX: 0, localY: 0 },
  swabY: 0,
  swabTimer: 18,
  viewMode: 'play', // 'play' | 'gallery' | 'codex'
  frozen: false,
};

function loadCase(actIndex, caseIndex) {
  state.actIndex = ((actIndex % WORLDS.length) + WORLDS.length) % WORLDS.length;
  state.caseIndex = ((caseIndex % 12) + 12) % 12;
  state.scene = generateCase(state.actIndex, state.caseIndex);
  state.phase = 'play';
  state.streak = 1;
  state.timeLeft = state.scene.timeLimit;
  state.swabY = 0;
  state.swabTimer = 18;
  state.uvTarget = null;
  state.hintTarget = null;
  state.misses = [];
  state.callouts = [];
  syncHud();
}

function syncHud() {
  const act = state.scene.act;
  const total = state.scene.differences.length;
  const found = state.scene.differences.filter((d) => d.found).length;
  const remaining = total - found;

  ui.act.textContent = `Wing ${act.roman} · ${act.title}`;
  ui.caseTitle.textContent = `Painting ${state.actIndex * 12 + state.caseIndex + 1} of 120 — ${state.scene.title}`;
  ui.found.textContent = String(found);
  ui.total.textContent = String(total);
  ui.remaining.textContent = String(remaining);
  ui.score.textContent = state.score.toLocaleString();
  ui.streak.textContent = `×${state.streak}`;
  ui.btnLoupe.classList.toggle('active', state.loupeActive);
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
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((ev.clientX - rect.left) / rect.width) * canvas.width,
    y: ((ev.clientY - rect.top) / rect.height) * canvas.height,
  };
}

function hitPlate(x, y) {
  if (x >= LEFT_RECT.x && x <= LEFT_RECT.x + LEFT_RECT.w && y >= LEFT_RECT.y && y <= LEFT_RECT.y + LEFT_RECT.h) {
    return { plate: 'left', rect: LEFT_RECT, localX: x - LEFT_RECT.x, localY: y - LEFT_RECT.y };
  }
  if (x >= RIGHT_RECT.x && x <= RIGHT_RECT.x + RIGHT_RECT.w && y >= RIGHT_RECT.y && y <= RIGHT_RECT.y + RIGHT_RECT.h) {
    return { plate: 'right', rect: RIGHT_RECT, localX: x - RIGHT_RECT.x, localY: y - RIGHT_RECT.y };
  }
  return null;
}

function handlePlateClick(x, y) {
  if (state.phase !== 'play') {
    if (state.phase === 'solved') advanceCase();
    else loadCase(state.actIndex, state.caseIndex);
    return;
  }

  const hit = hitPlate(x, y);
  if (!hit) return;

  let matched = null;
  let bestDist = Infinity;
  for (const diff of state.scene.differences) {
    if (diff.found || diff.cleaned) continue;
    const dist = Math.hypot(hit.localX - diff.x, hit.localY - diff.y);
    if (dist <= diff.radius && dist < bestDist) {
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
    if (state.streak >= 2 && state.swabY > 0) {
      state.swabY = Math.max(0, state.swabY - 65);
    }
    state.callouts.push({
      x: hit.rect.x + matched.x,
      y: hit.rect.y + matched.y,
      text: `+${pts}${state.streak >= 2 ? ' · SWAB REPELLED' : ''} · ${matched.label}`,
      age: 0,
    });
    // Spawn golden celebration particles on both plates
    for (const px of [LEFT_RECT.x + matched.x, RIGHT_RECT.x + matched.x]) {
      const py = LEFT_RECT.y + matched.y;
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * Math.PI * 2;
        const spd = 45 + (k % 3) * 32;
        state.particles.push({ x: px, y: py, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, age: 0, life: 0.55 });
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
    state.shake = 0.25;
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

function toggleLoupe() {
  state.loupeActive = !state.loupeActive;
  syncHud();
}

function advanceCase() {
  if (state.caseIndex + 1 < 12) loadCase(state.actIndex, state.caseIndex + 1);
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
  for (let idx = 0; idx < 12; idx++) {
    const tile = document.createElement('button');
    const isCur = state.modalAct === state.actIndex && idx === state.caseIndex;
    tile.className = `case-tile${isCur ? ' current' : ''}`;
    tile.innerHTML = `<strong>Painting ${state.modalAct * 12 + idx + 1}</strong><span>${world.title}</span><small>${world.diffCount} slips</small>`;
    tile.addEventListener('click', () => {
      loadCase(state.modalAct, idx);
      ui.casesModal.classList.add('hidden');
    });
    ui.caseGrid.appendChild(tile);
  }
}

canvas.addEventListener('mousemove', (ev) => {
  const { x, y } = toCanvasCoords(ev);
  const hit = hitPlate(x, y);
  state.pointer = hit
    ? { x, y, insidePlate: true, plate: hit.plate, localX: hit.localX, localY: hit.localY }
    : { x, y, insidePlate: false, plate: 'right', localX: 0, localY: 0 };
});

canvas.addEventListener('mouseleave', () => { state.pointer.insidePlate = false; });
canvas.addEventListener('click', (ev) => {
  const { x, y } = toCanvasCoords(ev);
  handlePlateClick(x, y);
});
canvas.addEventListener('contextmenu', (ev) => {
  ev.preventDefault();
  toggleLoupe();
});

ui.btnLoupe.addEventListener('click', toggleLoupe);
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
  else if (ev.key === 'g' || ev.key === 'G') state.viewMode = state.viewMode === 'gallery' ? 'play' : 'gallery';
  else if (ev.key === 'c' || ev.key === 'C') state.viewMode = state.viewMode === 'codex' ? 'play' : 'codex';
  else if (ev.key === 'h' || ev.key === 'H') triggerHint();
  else if (ev.key === 'u' || ev.key === 'U') triggerUvLamp();
  else if (ev.key === 'x' || ev.key === 'X') { state.xrayActive = !state.xrayActive; syncHud(); }
  else if (ev.key === 'l' || ev.key === 'L') toggleLoupe();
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
    return;
  }

  const act = Number(params.get('act') ?? 0);
  const cIdx = Number(params.get('case') ?? 0);
  const foundN = Number(params.get('found') ?? 3);
  loadCase(act, cIdx);
  state.frozen = true;

  if (shot === 'play' || shot === 'loupe' || shot === 'hint') {
    const diffs = state.scene.differences;
    for (let i = 0; i < Math.min(foundN, diffs.length - 2); i++) {
      diffs[i].found = true;
      diffs[i].foundAt = 0;
      state.score += 200 * (i + 1);
    }
    if (shot === 'play' && diffs.length > 5) {
      diffs[diffs.length - 1].cleaned = true;
    }
    state.streak = Math.min(5, foundN + 1);
    state.timeLeft = state.scene.timeLimit - 24;
    state.swabY = 148;
    state.uvTarget = diffs[Math.min(foundN + 1, diffs.length - 1)];

    if (shot === 'loupe') {
      const target = diffs[Math.min(foundN, diffs.length - 1)];
      state.loupeActive = true;
      state.pointer = {
        x: RIGHT_RECT.x + target.x,
        y: RIGHT_RECT.y + target.y,
        insidePlate: true,
        plate: 'right',
        localX: target.x,
        localY: target.y,
      };
    } else if (shot === 'hint') {
      state.hintTarget = diffs[Math.min(foundN, diffs.length - 1)];
    }
  } else if (shot === 'solved') {
    for (const d of state.scene.differences) {
      d.found = true;
      d.foundAt = 0;
    }
    state.score = 4850;
    state.phase = 'solved';
  }
  syncHud();
}

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (!state.frozen && state.phase === 'play' && ui.casesModal.classList.contains('hidden')) {
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    state.swabTimer -= dt;
    if (state.swabTimer <= 0) {
      state.swabY += dt * 28;
      for (const d of state.scene.differences) {
        if (!d.found && !d.cleaned && d.y <= state.swabY - 12) {
          d.cleaned = true;
          state.callouts.push({ x: RIGHT_RECT.x + d.x, y: RIGHT_RECT.y + d.y, text: `WIPED · ${d.label}`, age: 0 });
          syncHud();
        }
      }
      if (state.swabY >= 490) {
        state.swabY = 0;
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
  state.shake = Math.max(0, state.shake - dt);

  renderer.render(state, state.frozen ? 1.2 : now / 1000);
  requestAnimationFrame(loop);
}

loadCase(0, 0);
applyShotQuery();
requestAnimationFrame(loop);
