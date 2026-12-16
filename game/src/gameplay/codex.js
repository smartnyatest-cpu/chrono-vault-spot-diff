/**
 * Live-rendered 3D Archive Gallery (180 3D Dioramas across 12 Worlds)
 * and 20-Kind Forger's Codex using actual Three.js WebGL thumbnails.
 */

import * as THREE from 'three';
import { FORGERY_KINDS, WORLDS } from '../core/differences.js';
import { buildDioramaGroup } from '../world/dioramaBuilder.js';
import { generate3dCase } from '../world/worlds3d.js';

export function render3dGallery(stage3d) {
  const ctx = stage3d.ctx;
  const W = 1280;
  const H = 680;
  ctx.clearRect(0, 0, W, H);

  ctx.textAlign = 'left';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillStyle = '#fbbf24';
  ctx.fillText('THE 3D ARCHIVE GALLERY', 36, 40);

  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillStyle = '#f4ead2';
  ctx.fillText('180 3D DIORAMAS · 12 WORLDS · 1,620+ DIFFERENCES · 20 FORGERY KINDS', 390, 38);

  const renderer = stage3d.renderer;
  const scene = stage3d.createLitScene();
  const cam = new THREE.PerspectiveCamera(36, 92 / 80, 0.1, 50);
  cam.position.set(0, 5.4, 8.6);
  cam.lookAt(0, 0.3, 0);

  const cols = 12;
  const rows = 6;
  const startX = 36;
  const startY = 64;
  const cellW = 101;
  const cellH = 96;

  for (let w = 0; w < cols; w++) {
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.fillStyle = WORLDS[w].trim;
    ctx.textAlign = 'center';
    ctx.fillText(WORLDS[w].title.split(' ')[0], startX + w * cellW + 46, startY - 6);

    for (let m = 0; m < rows; m++) {
      const data = generate3dCase(w, m);
      const grp = buildDioramaGroup(data, false);
      grp.rotation.y = 0.45 + m * 0.25;
      scene.add(grp);

      const tx = startX + w * cellW;
      const ty = startY + m * cellH;
      const wy = H - (ty + 80);

      renderer.setClearColor(new THREE.Color(WORLDS[w].sky[0]), 1);
      renderer.setViewport(tx, wy, 92, 80);
      renderer.setScissor(tx, wy, 92, 80);
      renderer.render(scene, cam);
      scene.remove(grp);

      ctx.strokeStyle = 'rgba(212, 168, 83, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(tx, ty, 92, 80);
    }
  }
}

export function render3dCodex(stage3d) {
  const ctx = stage3d.ctx;
  const W = 1280;
  const H = 680;
  ctx.clearRect(0, 0, W, H);

  ctx.textAlign = 'left';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillStyle = '#2dd4bf';
  ctx.fillText('THE 3D TEMPORAL CODEX', 36, 40);

  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillStyle = '#a69982';
  ctx.fillText('20 semantic 3D chrono-anomaly kinds rendered live from twin timelines', 370, 38);

  const renderer = stage3d.renderer;
  const lScene = stage3d.createLitScene();
  const rScene = stage3d.createLitScene();
  const cam = new THREE.PerspectiveCamera(34, 108 / 92, 0.1, 50);
  cam.position.set(0, 4.4, 7.6);
  cam.lookAt(0, 0.35, 0);

  const cols = 4;
  const cardW = 292;
  const cardH = 142;

  for (let i = 0; i < 16; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = 36 + col * (cardW + 14);
    const y = 60 + row * (cardH + 10);

    const data = generate3dCase(i % 12, Math.floor(i / 12));
    const lg = buildDioramaGroup(data, false);
    const rg = buildDioramaGroup(data, true);
    lg.rotation.y = 0.5;
    rg.rotation.y = 0.5;
    lScene.add(lg);
    rScene.add(rg);

    const wy = H - (y + 124);
    renderer.setClearColor(new THREE.Color(data.act.sky[0]), 1);
    renderer.setViewport(x + 12, wy, 128, 92);
    renderer.setScissor(x + 12, wy, 128, 92);
    renderer.render(lScene, cam);

    renderer.setViewport(x + 152, wy, 128, 92);
    renderer.setScissor(x + 152, wy, 128, 92);
    renderer.render(rScene, cam);

    lScene.remove(lg);
    rScene.remove(rg);

    ctx.strokeStyle = 'rgba(212, 168, 83, 0.45)';
    ctx.lineWidth = 1.3;
    ctx.strokeRect(x, y, cardW, cardH);
    ctx.strokeRect(x + 12, y + 32, 128, 92);
    ctx.strokeRect(x + 152, y + 32, 128, 92);

    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillStyle = '#fbbf24';
    ctx.textAlign = 'left';
    ctx.fillText(`${i + 1} · ${FORGERY_KINDS[i].toUpperCase()}`, x + 12, y + 20);
  }
}
