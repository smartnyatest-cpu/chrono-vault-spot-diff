/**
 * Grayscale procedural heightmap bumpMaps for tactile 3D surface relief
 * (shingles, half-timber, ashlar stone, flocked foliage, wood planks).
 */

import * as THREE from 'three';

const bumpCache = new Map();

export function getBumpTexture(kind) {
  if (!kind || typeof document === 'undefined') return null;
  if (bumpCache.has(kind)) return bumpCache.get(kind);

  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, S, S);

  if (kind === 'shingle') {
    const rowH = 24;
    const tileW = 28;
    for (let row = 0; row * rowH < S + rowH; row++) {
      const y = row * rowH;
      const off = row % 2 === 0 ? 0 : tileW * 0.5;
      for (let col = -1; col * tileW < S + tileW; col++) {
        const x = col * tileW + off;
        ctx.fillStyle = '#dcdcdc';
        ctx.fillRect(x + 1, y + 1, tileW - 3, rowH - 4);
        ctx.fillStyle = '#242424';
        ctx.fillRect(x, y + rowH - 3.5, tileW, 3.5);
        ctx.fillRect(x + tileW - 2.5, y, 2.5, rowH);
      }
    }
  } else if (kind === 'halfTimber') {
    ctx.fillStyle = '#9a9a9a';
    ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 14;
    for (const [x0, y0, x1, y1] of [[0, 10, S, 10], [0, S - 10, S, S - 10], [0, 126, S, 126], [10, 0, 10, S], [S - 10, 0, S - 10, S], [128, 0, 128, S]]) {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
  } else if (kind === 'stone' || kind === 'brick') {
    ctx.fillStyle = '#2b2b2b';
    ctx.fillRect(0, 0, S, S);
    const rowH = 24;
    const blockW = 48;
    ctx.fillStyle = '#e0e0e0';
    for (let r = 0; r * rowH < S + rowH; r++) {
      const off = r % 2 === 0 ? 0 : blockW * 0.5;
      for (let c = -1; c * blockW < S + blockW; c++) {
        ctx.fillRect(c * blockW + off + 2, r * rowH + 2, blockW - 4, rowH - 4);
      }
    }
  } else if (kind === 'foliage') {
    for (let i = 0; i < 240; i++) {
      const fx = (i * 97 + 19) % S;
      const fy = (i * 61 + 23) % S;
      ctx.fillStyle = i % 2 === 0 ? '#ebebeb' : '#404040';
      ctx.beginPath();
      ctx.arc(fx, fy, 8 + (i % 6), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'wood') {
    for (let y = 0; y < S; y += 24) {
      ctx.fillStyle = '#d4d4d4';
      ctx.fillRect(0, y, S, 21);
      ctx.fillStyle = '#2b2b2b';
      ctx.fillRect(0, y + 21, S, 3);
    }
  } else {
    return null;
  }

  const bump = new THREE.CanvasTexture(canvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  if (kind === 'halfTimber') bump.repeat.set(1, 1);
  else if (kind === 'stone') bump.repeat.set(2, 3);
  else bump.repeat.set(2, 2);
  bumpCache.set(kind, bump);
  return bump;
}
