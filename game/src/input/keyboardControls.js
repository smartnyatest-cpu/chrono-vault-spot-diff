/**
 * Keyboard & HUD button bindings for turntable rotation, lighting, tools, and modals.
 */

export function bindControls(ui, state, sound, actions) {
  const { setViewMode, triggerUvLamp, triggerHint, triggerTemporalPulse, openCasesModal, advanceCase, loadCase, syncHud } = actions;

  if (ui.btnRotL) ui.btnRotL.addEventListener('click', () => { state.targetYaw -= 0.55; sound.playClick(); });
  if (ui.btnRotR) ui.btnRotR.addEventListener('click', () => { state.targetYaw += 0.55; sound.playClick(); });
  if (ui.btnSky) ui.btnSky.addEventListener('click', () => {
    const order = [null, 'daylight', 'sunset', 'night'];
    state.skyPreset = order[(order.indexOf(state.skyPreset) + 1) % order.length];
    sound.playClick();
  });
  if (ui.btnXray) ui.btnXray.addEventListener('click', () => { state.xrayActive = !state.xrayActive; sound.playClick(); syncHud(); });
  if (ui.btnLoupe) ui.btnLoupe.addEventListener('click', () => { state.loupeActive = !state.loupeActive; sound.playClick(); syncHud(); });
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
    else if (ev.key === 'l' || ev.key === 'L') { state.loupeActive = !state.loupeActive; sound.playClick(); syncHud(); }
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
      if (state.phase === 'play' && ev.key === ' ') { ev.preventDefault(); triggerTemporalPulse(); }
      else if (state.phase === 'solved') { ev.preventDefault(); advanceCase(); }
      else if (state.phase === 'timeout') { ev.preventDefault(); loadCase(state.actIndex, state.caseIndex); }
    }
  });
}
