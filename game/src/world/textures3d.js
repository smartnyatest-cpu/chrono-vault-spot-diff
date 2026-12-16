/**
 * Procedural offline THREE.CanvasTexture generators for rich 3D surface detail
 * (brick walls, cobblestone plazas, roof shingles, wood planks, water ripples).
 */

import * as THREE from 'three';

const texCache = new Map();

export function getProceduralTexture(kind, baseHex = '#888888') {
  const key = `${kind}|${baseHex}`;
  if (texCache.has(key)) return texCache.get(key);
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);

  if (kind === 'brick') {
    ctx.strokeStyle = 'rgba(255, 245, 220, 0.22)';
    ctx.lineWidth = 2;
    for (let y = 0; y < 128; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(128, y);
      ctx.stroke();
      const off = (y / 16) % 2 === 0 ? 0 : 16;
      for (let x = off; x < 128; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 16);
        ctx.stroke();
      }
    }
  } else if (kind === 'cobble') {
    for (let y = 0; y < 128; y += 16) {
      for (let x = 0; x < 128; x += 16) {
        ctx.fillStyle = (x + y) % 32 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.12)';
        ctx.beginPath();
        ctx.roundRect(x + 2, y + 2, 12, 12, 4);
        ctx.fill();
      }
    }
  } else if (kind === 'wood') {
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.24)';
    ctx.lineWidth = 2;
    for (let y = 0; y < 128; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(128, y);
      ctx.stroke();
    }
  } else if (kind === 'water') {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 2;
    for (let y = 8; y < 128; y += 20) {
      ctx.beginPath();
      ctx.moveTo(8 + (y % 15), y);
      ctx.lineTo(48 + (y % 15), y);
      ctx.moveTo(72, y + 8);
      ctx.lineTo(116, y + 8);
      ctx.stroke();
    }
  } else if (kind === 'checker') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    for (let y = 0; y < 128; y += 32) {
      for (let x = 0; x < 128; x += 32) {
        if (((x + y) / 32) % 2 === 0) ctx.fillRect(x, y, 32, 32);
      }
    }
  } else if (kind === 'stripe') {
    ctx.fillStyle = '#fef3c7';
    for (let i = -128; i < 256; i += 28) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 12, 0);
      ctx.lineTo(i - 52, 128);
      ctx.lineTo(i - 64, 128);
      ctx.closePath();
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  texCache.set(key, tex);
  return tex;
}
