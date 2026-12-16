/**
 * Live-rendered 3D Archive Gallery (180 3D Dioramas across 12 Worlds)
 * and 20-Kind Forger's Codex using actual Three.js WebGL thumbnails.
 */

import * as THREE from 'three';
import { FORGERS, forgerForCategory, FORGERY_KINDS, WORLDS } from '../core/differences.js';
import { buildDioramaGroup, disposeGroup } from '../world/dioramaBuilder.js';
import { generate3dCase } from '../world/worlds3d.js';

export const GALLERY_LAYOUT = { cols: 12, rows: 6, startX: 36, startY: 64, cellW: 101, cellH: 96, thumbW: 92, thumbH: 80 };

export function getGalleryHit(x, y, pageOffset = 0) {
  const g = GALLERY_LAYOUT;
  for (let w = 0; w < g.cols; w++) {
    for (let m = 0; m < g.rows; m++) {
      const tx = g.startX + w * g.cellW;
      const ty = g.startY + m * g.cellH;
      if (x >= tx && x <= tx + g.thumbW && y >= ty && y <= ty + g.thumbH) {
        const modelIdx = (pageOffset * g.rows + m) % 15;
        return { worldIdx: w, modelIdx };
      }
    }
  }
  return null;
}

export function render3dGallery(stage3d, pageOffset = 0) {
  const ctx = stage3d.ctx;
  const W = 1280;
  const H = 680;
  ctx.clearRect(0, 0, W, H);

  ctx.textAlign = 'left';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillStyle = '#fbbf24';
  ctx.fillText('THE 3D ARCHIVE GALLERY', 36, 38);

  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillStyle = '#f4ead2';
  ctx.fillText('CLICK ANY DIORAMA TO PLAY · 180 MODELS · 12 WORLDS · PRESS ESC TO RETURN', 350, 36);

  const renderer = stage3d.renderer;
  const scene = stage3d.createLitScene();
  const cam = new THREE.PerspectiveCamera(36, 92 / 80, 0.1, 50);
  cam.position.set(0, 5.4, 8.6);
  cam.lookAt(0, 0.3, 0);

  const g = GALLERY_LAYOUT;
  for (let w = 0; w < g.cols; w++) {
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.fillStyle = WORLDS[w].trim;
    ctx.textAlign = 'center';
    ctx.fillText(WORLDS[w].title.split(' ')[0], g.startX + w * g.cellW + 46, g.startY - 6);

    for (let m = 0; m < g.rows; m++) {
      const modelIdx = (pageOffset * g.rows + m) % 15;
      const data = generate3dCase(w, modelIdx);
      const grp = buildDioramaGroup(data, false);
      grp.rotation.y = 0.45 + m * 0.25;
      scene.add(grp);

      const tx = g.startX + w * g.cellW;
      const ty = g.startY + m * g.cellH;
      const wy = H - (ty + g.thumbH);

      renderer.setClearColor(new THREE.Color(WORLDS[w].sky[0]), 1);
      renderer.setViewport(tx, wy, g.thumbW, g.thumbH);
      renderer.setScissor(tx, wy, g.thumbW, g.thumbH);
      renderer.render(scene, cam);
      scene.remove(grp);
      disposeGroup(grp);

      ctx.strokeStyle = 'rgba(212, 168, 83, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(tx, ty, g.thumbW, g.thumbH);
    }
  }
}

export function render3dCodex(stage3d) {
  const ctx = stage3d.ctx;
  const W = 1280;
  const H = 680;
  ctx.clearRect(0, 0, W, H);

  ctx.textAlign = 'left';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillStyle = '#2dd4bf';
  ctx.fillText('THE 3D TEMPORAL CODEX · 20 KINDS', 36, 36);

  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillStyle = '#a69982';
  ctx.fillText('Every semantic 3D anomaly rendered live from twin timelines · Click or press ESC to return', 480, 34);

  const renderer = stage3d.renderer;
  const lScene = stage3d.createLitScene();
  const rScene = stage3d.createLitScene();
  const cam = new THREE.PerspectiveCamera(34, 108 / 92, 0.1, 50);
  cam.position.set(0, 4.4, 7.6);
  cam.lookAt(0, 0.35, 0);

  const cols = 5;
  const cardW = 232;
  const cardH = 144;
  const gapX = 12;
  const gapY = 10;

  for (let i = 0; i < FORGERY_KINDS.length; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = 36 + col * (cardW + gapX);
    const y = 54 + row * (cardH + gapY);

    const data = generate3dCase(i % 12, Math.floor(i / 12));
    const lg = buildDioramaGroup(data, false);
    const rg = buildDioramaGroup(data, true);
    lg.rotation.y = 0.5;
    rg.rotation.y = 0.5;
    lScene.add(lg);
    rScene.add(rg);

    const thumbW = 100;
    const thumbH = 92;
    const wy = H - (y + 34 + thumbH);
    renderer.setClearColor(new THREE.Color(data.act.sky[0]), 1);
    renderer.setViewport(x + 10, wy, thumbW, thumbH);
    renderer.setScissor(x + 10, wy, thumbW, thumbH);
    renderer.render(lScene, cam);

    renderer.setViewport(x + 122, wy, thumbW, thumbH);
    renderer.setScissor(x + 122, wy, thumbW, thumbH);
    renderer.render(rScene, cam);

    lScene.remove(lg);
    disposeGroup(lg);
    rScene.remove(rg);
    disposeGroup(rg);

    const forger = FORGERS[forgerForCategory(FORGERY_KINDS[i])];
    ctx.strokeStyle = 'rgba(212, 168, 83, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(x, y, cardW, cardH);
    ctx.strokeRect(x + 10, y + 34, thumbW, thumbH);
    ctx.strokeRect(x + 122, y + 34, thumbW, thumbH);

    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillStyle = forger.accent;
    ctx.textAlign = 'left';
    ctx.fillText(`${i + 1} · ${FORGERY_KINDS[i].toUpperCase()}`, x + 10, y + 20);
  }
}
