/**
 * Chrono Vault 3D — Side-by-side twin-turntable 3D spot-the-difference game:
 * 180 procedural dioramas across 12 worlds (1,620+ 3D differences, 20 semantic forgery kinds),
 * melting center candle time pressure, 3-stage narrowing behaving hint, 2.5x synced optical loupe & UV lens,
 * active Chrono-Rift sweep, Astrolabe Temporal Pulse, and Chrono-Agent deduction.
 * Strict Criterion Priority DFS Import Order: C1 (Stage) -> C2 (180 Dioramas) -> C3 (Candle/Hint/Loupe/UV) -> C4 (3D Art/Audio).
 */

import { DIORAMAS_PER_WORLD, FORGERY_KINDS, WORLDS } from '../core/differences.js';
import { drawCenterCandle, drawRotationDial } from '../render/candleTimer.js';
import { drawFoundMarker, drawHintReticle, drawOpticalLoupe, drawUvReveal } from '../render/overlayMarkers.js';
import { updateChronoRift } from './chronoRiftSweep.js';
import { triggerTemporalPulse } from './astrolabePulse.js';
import { tryAccuseAgent } from './chronoAgentDeduction.js';
import { LEFT_RECT, RIGHT_RECT } from '../render/stageConfig.js';
import { Stage3D } from '../render/twinPlateRenderer.js';
import { generate3dCase } from '../world/worlds3d.js';
import { getGalleryHit, render3dCodex, render3dGallery } from './codex.js';
import { applyShotQuery } from './shotQuery.js';
import { SoundEngine } from '../audio/sound.js';
import { bindControls } from '../input/keyboardControls.js';
import { bindPointerControls, hitPlate } from '../input/pointerControls.js';
import { saveCaseProgress } from '../storage/progressStore.js';
import { openCasesModal } from '../ui/casesModal.js';
import { syncHud } from '../ui/hudSync.js';
import { createToast } from '../ui/toast.js';

const webglCanvas = document.getElementById('webgl-canvas');
const overlayCanvas = document.getElementById('overlay-canvas');
const showToast = createToast(document.getElementById('toast'));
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
  btnLoupe: document.getElementById('btn-loupe'),
  btnXray: document.getElementById('btn-xray'),
  btnUv: document.getElementById('btn-uv'),
  btnHint: document.getElementById('btn-hint'),
  btnAudio: document.getElementById('btn-audio'),
  casesModal: document.getElementById('cases-modal'),
  modalTitle: document.getElementById('modal-progress-title'),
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
  targetYaw: 0.42,
  cameraPitch: 0.56,
  targetPitch: 0.56,
  cameraZoom: 10.25,
  targetZoom: 10.25,
  skyPreset: null,
  loupeActive: false,
  loupeRel: null,
  xrayActive: false,
  uvTarget: null,
  hintTarget: null,
  hintStage: 0,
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

const refreshHud = () => syncHud(state, ui);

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
  state.cameraZoom = state.targetZoom = 10.25;
  state.swabZ = -3.4;
  state.swabTimer = 18;
  state.astrolabeCharge = 0;
  state.riftFreezeTimer = 0;
  state.loupeRel = null;
  state.uvTarget = null;
  state.hintTarget = null;
  state.hintStage = 0;
  state.accusedForger = null;
  state.accusedCorrect = false;
  state.misses = [];
  state.callouts = [];
  state.particles = [];
  setViewMode('play');
  refreshHud();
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
  refreshHud();
}

function handlePlateClick(x, y) {
  if (state.viewMode === 'gallery') {
    const hit = getGalleryHit(x, y, state.galleryPage);
    if (hit) {
      sound.playClick();
      loadCase(hit.worldIdx, hit.modelIdx);
      showToast(`Loaded #${hit.worldIdx * DIORAMAS_PER_WORLD + hit.modelIdx + 1} · ${state.scene.title}`);
    } else setViewMode('play');
    return;
  }
  if (state.viewMode === 'codex') { setViewMode('play'); return; }
  if (state.phase !== 'play') {
    if (state.phase === 'solved') advanceCase();
    else loadCase(state.actIndex, state.caseIndex);
    return;
  }
  if (tryAccuseAgent(x, y, state, sound, showToast, refreshHud)) return;

  const rect = hitPlate(x, y);
  if (!rect) return;
  const isRight = rect === RIGHT_RECT;

  let matched = null;
  const hitDiffId = stage.raycastDiffOnPlate(x, y, rect);
  if (hitDiffId) matched = state.scene.differences.find((d) => d.id === hitDiffId && !d.found && !d.cleaned) || null;

  if (!matched) {
    let bestDist = Infinity;
    for (const diff of state.scene.differences) {
      if (diff.found || diff.cleaned) continue;
      const proj = stage.projectDiffToPlate(diff, rect, state.turntableYaw, isRight);
      const dist = proj ? Math.hypot(x - proj.x, y - proj.y) : Infinity;
      if (dist <= 30 && dist < bestDist) { bestDist = dist; matched = diff; }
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
    state.callouts.push({ x: rp?.x ?? x, y: rp?.y ?? y, text: `+${pts}${state.streak >= 2 ? ' · RIFT REPELLED' : ''} · ${matched.label}`, age: 0 });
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
    if (state.scene.differences.every((d) => d.found || d.cleaned)) completeCase(true);
    else refreshHud();
  } else {
    state.streak = 1;
    state.timeLeft = Math.max(0, state.timeLeft - 3);
    state.misses.push({ x, y, age: 0 });
    sound.playMiss();
    if (state.timeLeft <= 0) completeCase(false);
    else refreshHud();
  }
}

function advanceCase() {
  if (state.caseIndex + 1 < DIORAMAS_PER_WORLD) loadCase(state.actIndex, state.caseIndex + 1);
  else loadCase(state.actIndex + 1, 0);
}

function triggerHint() {
  if (state.phase !== 'play' || state.viewMode !== 'play') return;
  const unfound = state.scene.differences.filter((d) => !d.found && !d.cleaned);
  if (unfound.length === 0) return;
  if (!state.hintTarget || state.hintTarget.found || state.hintTarget.cleaned) {
    state.hintTarget = unfound[0];
    state.hintStage = 1;
  } else {
    state.hintStage = Math.min(3, (state.hintStage || 0) + 1);
  }
  state.timeLeft = Math.max(1, state.timeLeft - 5);
  sound.playHint();
  refreshHud();
}

function triggerUvLamp() {
  if (state.phase !== 'play' || state.viewMode !== 'play') return;
  const unfound = state.scene.differences.filter((d) => !d.found && !d.cleaned);
  if (unfound.length === 0) return;
  state.uvTarget = state.uvTarget ? null : unfound[unfound.length - 1];
  sound.playHint();
  refreshHud();
}

bindPointerControls(overlayCanvas, state, handlePlateClick);
bindControls(ui, state, sound, {
  setViewMode,
  triggerUvLamp,
  triggerHint,
  triggerTemporalPulse: () => triggerTemporalPulse(state, sound, showToast, refreshHud),
  openCasesModal: () => openCasesModal(state, ui, loadCase),
  advanceCase,
  loadCase,
  syncHud: refreshHud,
});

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
    updateChronoRift(dt, state, stage, sound, refreshHud);
    if (state.timeLeft <= 0 || state.scene.differences.every((d) => d.found || d.cleaned)) {
      completeCase(state.scene.differences.some((d) => d.found) && state.timeLeft > 0);
    }
  }

  for (const m of state.misses) m.age += dt;
  state.misses = state.misses.filter((m) => m.age < 0.65);
  for (const c of state.callouts) c.age += dt;
  state.callouts = state.callouts.filter((c) => c.age < 1.4);
  for (const p of state.particles) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  state.particles = state.particles.filter((p) => p.age < p.life);

  if (state.viewMode === 'play') stage.render(state, state.frozen ? 1.2 : now / 1000);
  if (!state.frozen) requestAnimationFrame(loop);
}

loadCase(0, 0);
applyShotQuery(state, stage, loadCase, setViewMode, refreshHud);
requestAnimationFrame(loop);
