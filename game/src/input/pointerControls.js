/**
 * Mouse & touch pointer controls (synchronized twin-cursor hover, 3D orbit drag, wheel & pinch zoom).
 */

import { LEFT_RECT, RIGHT_RECT } from '../render/stageConfig.js';

export function hitPlate(x, y) {
  if (x >= LEFT_RECT.x && x <= LEFT_RECT.x + LEFT_RECT.w && y >= LEFT_RECT.y && y <= LEFT_RECT.y + LEFT_RECT.h) return LEFT_RECT;
  if (x >= RIGHT_RECT.x && x <= RIGHT_RECT.x + RIGHT_RECT.w && y >= RIGHT_RECT.y && y <= RIGHT_RECT.y + RIGHT_RECT.h) return RIGHT_RECT;
  return null;
}

export function bindPointerControls(overlayCanvas, state, onTap) {
  function toCanvasCoords(clientX, clientY) {
    const rect = overlayCanvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * overlayCanvas.width,
      y: ((clientY - rect.top) / rect.height) * overlayCanvas.height,
    };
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
    onTap(x, y);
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
      onTap(x, y);
    }
    state.dragging = false;
    state.pinchDist = null;
  });
}
