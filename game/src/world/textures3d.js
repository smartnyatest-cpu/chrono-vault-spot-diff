/**
 * High-contrast 256px procedural CanvasTextures for architectural & natural surfaces
 * (terracotta shingles, half-timbered masonry, ashlar stone, flocked foliage, wood planks).
 */

import * as THREE from 'three';
import { getBumpTexture } from './bumpTextures3d.js';
import { drawVillageGround } from './groundTextures3d.js';

export { getBumpTexture };

const texCache = new Map();

function shiftHex(hex, delta) {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return hex;
  const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + delta));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + delta));
  const b = Math.max(0, Math.min(255, (num & 255) + delta));
  return `rgb(${r},${g},${b})`;
}

export function getProceduralTexture(kind, baseHex = '#888888') {
  const key = `${kind}|${baseHex}`;
  if (texCache.has(key)) return texCache.get(key);
  if (typeof document === 'undefined') return null;

  if (kind === 'villageGround') {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    drawVillageGround(canvas.getContext('2d'), baseHex);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    texCache.set(key, tex);
    return tex;
  }

  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, S, S);

  if (kind === 'shingle') {
    const rowH = 24;
    const tileW = 28;
    for (let row = 0; row * rowH < S + rowH; row++) {
      const y = row * rowH;
      const off = row % 2 === 0 ? 0 : tileW * 0.5;
      for (let col = -1; col * tileW < S + tileW; col++) {
        const x = col * tileW + off;
        const delta = ((row * 7 + col * 11) % 3 - 1) * 14;
        ctx.fillStyle = shiftHex(baseHex, delta);
        ctx.fillRect(x, y, tileW, rowH);
        ctx.fillStyle = 'rgba(255, 236, 205, 0.22)';
        ctx.fillRect(x + 1, y + 1, tileW - 2, 3);
        ctx.fillStyle = 'rgba(28, 10, 4, 0.45)';
        ctx.fillRect(x, y + rowH - 3.5, tileW, 3.5);
        ctx.fillRect(x + tileW - 2.5, y, 2.5, rowH);
      }
    }
  } else if (kind === 'halfTimber') {
    for (let i = 0; i < 320; i++) {
      const gx = (i * 83 + 17) % S;
      const gy = (i * 47 + 13) % S;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 248, 230, 0.14)' : 'rgba(20, 12, 6, 0.14)';
      ctx.fillRect(gx, gy, 3, 2);
    }
    ctx.strokeStyle = 'rgba(255, 244, 224, 0.18)';
    ctx.lineWidth = 1.6;
    for (let y = 16; y < S; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(S, y);
      ctx.stroke();
    }
    const drawBeam = (x0, y0, x1, y1, w) => {
      ctx.strokeStyle = '#362112';
      ctx.lineWidth = w;
      ctx.lineCap = 'square';
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.strokeStyle = '#57361e';
      ctx.lineWidth = Math.max(2, w * 0.3);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    };
    drawBeam(0, 10, S, 10, 14);
    drawBeam(0, S - 10, S, S - 10, 14);
    drawBeam(0, 126, S, 126, 12);
    drawBeam(10, 0, 10, S, 14);
    drawBeam(S - 10, 0, S - 10, S, 14);
    drawBeam(128, 0, 128, S, 10);
    drawBeam(14, 14, 124, 122, 9);
    drawBeam(S - 14, 14, 132, 122, 9);
  } else if (kind === 'stone') {
    const rowH = 24;
    const blockW = 48;
    ctx.fillStyle = '#5c5040';
    ctx.fillRect(0, 0, S, S);
    for (let r = 0; r * rowH < S + rowH; r++) {
      const y = r * rowH;
      const off = r % 2 === 0 ? 0 : blockW * 0.5;
      for (let c = -1; c * blockW < S + blockW; c++) {
        const x = c * blockW + off;
        const delta = ((r * 13 + c * 7) % 5 - 2) * 9;
        ctx.fillStyle = shiftHex(baseHex, delta);
        ctx.fillRect(x + 2, y + 2, blockW - 4, rowH - 4);
        ctx.fillStyle = 'rgba(255, 250, 235, 0.18)';
        ctx.fillRect(x + 2, y + 2, blockW - 4, 2.5);
      }
    }
  } else if (kind === 'foliage') {
    for (let i = 0; i < 280; i++) {
      const fx = ((i * 97 + 19) % (S + 16)) - 8;
      const fy = ((i * 61 + 23) % (S + 16)) - 8;
      const r = 7 + (i % 7) * 1.4;
      const tone = i % 3 === 0 ? -24 : i % 3 === 1 ? 10 : 28;
      ctx.fillStyle = shiftHex(baseHex, tone);
      ctx.beginPath();
      ctx.arc(fx, fy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'brick') {
    ctx.strokeStyle = 'rgba(255, 248, 232, 0.28)';
    ctx.lineWidth = 2.5;
    for (let y = 0; y < S; y += 20) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(S, y);
      ctx.stroke();
      const off = (y / 20) % 2 === 0 ? 0 : 22;
      for (let x = off; x < S; x += 44) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 20);
        ctx.stroke();
      }
    }
  } else if (kind === 'cobble') {
    for (let y = 0; y < S; y += 24) {
      for (let x = 0; x < S; x += 24) {
        ctx.fillStyle = (x + y) % 48 === 0 ? 'rgba(255,250,240,0.2)' : 'rgba(50,38,24,0.2)';
        ctx.beginPath();
        ctx.roundRect(x + 2, y + 2, 20, 20, 5);
        ctx.fill();
      }
    }
  } else if (kind === 'wood') {
    for (let y = 0; y < S; y += 24) {
      ctx.fillStyle = (y / 24) % 2 === 0 ? 'rgba(255,240,215,0.08)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect(0, y, S, 24);
      ctx.fillStyle = 'rgba(25, 12, 4, 0.35)';
      ctx.fillRect(0, y + 21, S, 3);
    }
  } else if (kind === 'water') {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 3;
    for (let y = 14; y < S; y += 28) {
      ctx.beginPath();
      ctx.moveTo(12 + (y % 20), y);
      ctx.lineTo(90 + (y % 20), y);
      ctx.moveTo(140, y + 10);
      ctx.lineTo(224, y + 10);
      ctx.stroke();
    }
  } else if (kind === 'checker') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    for (let y = 0; y < S; y += 32) {
      for (let x = 0; x < S; x += 32) {
        if (((x + y) / 32) % 2 === 0) ctx.fillRect(x, y, 32, 32);
      }
    }
  } else if (kind === 'stripe') {
    ctx.fillStyle = '#fef3c7';
    for (let i = -S; i < S * 2; i += 44) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 20, 0);
      ctx.lineTo(i - 96, S);
      ctx.lineTo(i - 116, S);
      ctx.closePath();
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (kind === 'halfTimber') tex.repeat.set(1, 1);
  else if (kind === 'stone') tex.repeat.set(2, 3);
  else tex.repeat.set(2, 2);
  texCache.set(key, tex);
  return tex;
}
