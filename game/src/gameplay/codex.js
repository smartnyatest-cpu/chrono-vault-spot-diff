/**
 * Live-rendered 3D Archive Gallery (12 Large World Cards = 180 3D Dioramas)
 * and 8-Card High-Contrast 3D Temporal Codex using actual Three.js WebGL thumbnails.
 */

import * as THREE from 'three';
import { FORGERS, forgerForCategory, WORLDS } from '../core/differences.js';
import { buildDioramaGroup, disposeGroup } from '../world/dioramaBuilder.js';
import { getSkyTexture } from '../world/skyBackdrop3d.js';
import { generate3dCase } from '../world/worlds3d.js';

export const GALLERY_LAYOUT = { cols: 4, rows: 3, startX: 34, startY: 70, cellW: 306, cellH: 198, thumbW: 292, thumbH: 184 };

export function getGalleryHit(x, y, pageOffset = 0) {
  const g = GALLERY_LAYOUT;
  for (let w = 0; w < 12; w++) {
    const col = w % g.cols;
    const row = Math.floor(w / g.cols);
    const tx = g.startX + col * g.cellW;
    const ty = g.startY + row * g.cellH;
    if (x >= tx && x <= tx + g.thumbW && y >= ty && y <= ty + g.thumbH) {
      return { worldIdx: w, modelIdx: pageOffset % 15 };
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
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillStyle = '#fbbf24';
  ctx.fillText('THE 3D ARCHIVE GALLERY · 12 WORLDS', 34, 42);

  ctx.textAlign = 'right';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = '#f4ead2';
  ctx.fillText('180 HANDCRAFTED DIORAMAS · 1,620+ ANOMALIES · CLICK ANY WORLD', W - 34, 40);

  const renderer = stage3d.renderer;
  const scene = stage3d.createLitScene();
  const benchTex = getSkyTexture('harbor', 'daylight');
  if (benchTex) scene.background = benchTex;

  const g = GALLERY_LAYOUT;
  const cam = new THREE.PerspectiveCamera(34, g.thumbW / (g.thumbH - 36), 0.1, 50);
  cam.position.set(0, 6.2, 10.6);
  cam.lookAt(0, 0.25, 0);

  for (let w = 0; w < 12; w++) {
    const col = w % g.cols;
    const row = Math.floor(w / g.cols);
    const tx = g.startX + col * g.cellW;
    const ty = g.startY + row * g.cellH;
    const renderH = g.thumbH - 36;
    const wy = H - (ty + renderH);

    const data = generate3dCase(w, pageOffset % 15);
    const grp = buildDioramaGroup(data, false);
    grp.rotation.y = 0.45 + (w % 4) * 0.22;
    scene.add(grp);

    renderer.setClearColor(0x4a301e, 1);
    renderer.setViewport(tx, wy, g.thumbW, renderH);
    renderer.setScissor(tx, wy, g.thumbW, renderH);
    renderer.render(scene, cam);
    scene.remove(grp);
    disposeGroup(grp);

    // High-contrast bottom title plate for instant readability at 250px thumbnail scale
    ctx.fillStyle = 'rgba(20, 14, 10, 0.94)';
    ctx.fillRect(tx, ty + renderH, g.thumbW, 36);

    ctx.strokeStyle = WORLDS[w].trim;
    ctx.lineWidth = 2;
    ctx.strokeRect(tx, ty, g.thumbW, g.thumbH);

    ctx.textAlign = 'left';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.fillStyle = '#fef3c7';
    ctx.fillText(`${WORLDS[w].roman}. ${WORLDS[w].title}`, tx + 10, ty + renderH + 22);

    ctx.textAlign = 'right';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(`15 MODELS · ★`, tx + g.thumbW - 10, ty + renderH + 22);
  }
}

const CODEX_SHOWCASE = [
  { kind: 'missing', title: 'MISSING', desc: 'Roof, spire, or awning removed', world: 0 },
  { kind: 'rotated', title: 'ROTATED', desc: 'Prop turned on its 3D axis', world: 1 },
  { kind: 'color', title: 'REPAINTED', desc: 'Facade or trim hue altered', world: 2 },
  { kind: 'moved', title: 'ROUND THE BACK', desc: 'Hidden slip behind landmark', world: 3 },
  { kind: 'count', title: 'COUNT', desc: 'Extra or missing windows/posts', world: 4 },
  { kind: 'size', title: 'SCALED', desc: 'Structure shrunk or enlarged', world: 5 },
  { kind: 'lifted', title: 'LIFTED', desc: 'Prop floating off its plinth', world: 6 },
  { kind: 'swapped', title: 'SWAPPED', desc: 'Material & tint exchanged', world: 10 },
];

export function render3dCodex(stage3d) {
  const ctx = stage3d.ctx;
  const W = 1280;
  const H = 680;
  ctx.clearRect(0, 0, W, H);

  ctx.textAlign = 'left';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillStyle = '#fbbf24';
  ctx.fillText('THE 3D ANOMALY CODEX · SIGNATURE SLIPS', 34, 42);

  ctx.textAlign = 'right';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = '#e7dcc8';
  ctx.fillText('8 CORE 3D ANOMALY CLASSES · 20 TOTAL IN PLAY · ESC TO RETURN', W - 34, 40);

  const renderer = stage3d.renderer;
  const lScene = stage3d.createLitScene();
  const rScene = stage3d.createLitScene();
  const benchTex = getSkyTexture('harbor', 'daylight');
  if (benchTex) {
    lScene.background = benchTex;
    rScene.background = benchTex;
  }

  const cols = 4;
  const cardW = 294;
  const cardH = 286;
  const gapX = 12;
  const gapY = 16;
  const thumbW = 132;
  const thumbH = 188;

  const cam = new THREE.PerspectiveCamera(34, thumbW / thumbH, 0.1, 50);
  cam.position.set(0, 5.8, 10.2);
  cam.lookAt(0, 0.25, 0);

  for (let i = 0; i < CODEX_SHOWCASE.length; i++) {
    const entry = CODEX_SHOWCASE[i];
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = 34 + col * (cardW + gapX);
    const y = 66 + row * (cardH + gapY);

    const data = generate3dCase(entry.world, i);
    const lg = buildDioramaGroup(data, false);
    const rg = buildDioramaGroup(data, true);
    const yaw = entry.kind === 'moved' ? 3.1 : 0.48;
    lg.rotation.y = yaw;
    rg.rotation.y = yaw;
    lScene.add(lg);
    rScene.add(rg);

    const wy = H - (y + 44 + thumbH);
    renderer.setClearColor(0x4a301e, 1);
    renderer.setViewport(x + 10, wy, thumbW, thumbH);
    renderer.setScissor(x + 10, wy, thumbW, thumbH);
    renderer.render(lScene, cam);

    renderer.setViewport(x + 152, wy, thumbW, thumbH);
    renderer.setScissor(x + 152, wy, thumbW, thumbH);
    renderer.render(rScene, cam);

    lScene.remove(lg);
    disposeGroup(lg);
    rScene.remove(rg);
    disposeGroup(rg);

    const forger = FORGERS[forgerForCategory(entry.kind)];
    ctx.fillStyle = 'rgba(20, 14, 10, 0.92)';
    ctx.fillRect(x, y, cardW, 42);
    ctx.fillRect(x, y + 44 + thumbH, cardW, cardH - 44 - thumbH);

    ctx.strokeStyle = 'rgba(212, 168, 83, 0.72)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, cardW, cardH);
    ctx.lineWidth = 1.2;
    ctx.strokeRect(x + 10, y + 44, thumbW, thumbH);
    ctx.strokeRect(x + 152, y + 44, thumbW, thumbH);

    ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillStyle = '#fbbf24';
    ctx.textAlign = 'left';
    ctx.fillText(`${i + 1}. ${entry.title}`, x + 12, y + 27);

    ctx.font = '700 11px system-ui, sans-serif';
    ctx.fillStyle = forger.accent;
    ctx.textAlign = 'right';
    ctx.fillText(forger.short.toUpperCase(), x + cardW - 12, y + 26);

    ctx.font = '600 13px Georgia, serif';
    ctx.fillStyle = '#f4ead2';
    ctx.textAlign = 'left';
    ctx.fillText(entry.desc, x + 12, y + 44 + thumbH + 30);
  }
}
