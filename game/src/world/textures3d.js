/**
 * Procedural offline THREE.CanvasTexture generators for rich 3D surface detail
 * (brick walls, cobblestone plazas, roof shingles, wood planks, water ripples, village ground).
 */

import * as THREE from 'three';

const texCache = new Map();

export function getProceduralTexture(kind, baseHex = '#888888') {
  const key = `${kind}|${baseHex}`;
  if (texCache.has(key)) return texCache.get(key);
  if (typeof document === 'undefined') return null;

  if (kind === 'villageGround') {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const cx = 256;
    const cy = 256;

    // Rich sunlit base terrain (meadow/sand/snow/water tint)
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);

    // Organic grass/ground texture flecks
    for (let i = 0; i < 420; i++) {
      const gx = (i * 97 + 31) % 512;
      const gy = (i * 53 + 17) % 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,240,0.09)' : 'rgba(20,30,15,0.08)';
      ctx.beginPath();
      ctx.arc(gx, gy, 3 + (i % 6), 0, Math.PI * 2);
      ctx.fill();
    }

    // 4 branching cobblestone footpaths radiating from the central plaza
    ctx.strokeStyle = '#c8b99e';
    ctx.lineWidth = 34;
    ctx.lineCap = 'round';
    for (const ang of [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5, Math.PI * 0.25, Math.PI * 1.25]) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ang) * 230, cy + Math.sin(ang) * 230);
      ctx.stroke();
    }
    ctx.strokeStyle = '#9c8b70';
    ctx.lineWidth = 2;
    for (const ang of [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ang) * 230, cy + Math.sin(ang) * 230);
      ctx.stroke();
    }

    // Outer stone ring walkway
    ctx.strokeStyle = '#cbbca0';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(cx, cy, 185, 0, Math.PI * 2);
    ctx.stroke();

    // Central cobblestone plaza circle
    ctx.fillStyle = '#d6c8ae';
    ctx.beginPath();
    ctx.arc(cx, cy, 98, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8c7a60';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Concentric cobble paver rings in the central plaza
    for (let r = 24; r <= 88; r += 16) {
      const n = Math.floor((r * Math.PI * 2) / 14);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        ctx.fillStyle = (i + r) % 2 === 0 ? 'rgba(255,250,240,0.3)' : 'rgba(90,75,55,0.18)';
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    texCache.set(key, tex);
    return tex;
  }

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);

  if (kind === 'brick') {
    ctx.strokeStyle = 'rgba(255, 248, 232, 0.28)';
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
  } else if (kind === 'shingle') {
    for (let y = 0; y < 128; y += 14) {
      const off = (y / 14) % 2 === 0 ? 0 : 10;
      for (let x = -10; x < 138; x += 20) {
        ctx.fillStyle = (x + y) % 28 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.14)';
        ctx.fillRect(x + off + 1, y + 1, 18, 12);
        ctx.strokeStyle = 'rgba(0,0,0,0.22)';
        ctx.strokeRect(x + off + 1, y + 1, 18, 12);
      }
    }
  } else if (kind === 'cobble') {
    for (let y = 0; y < 128; y += 16) {
      for (let x = 0; x < 128; x += 16) {
        ctx.fillStyle = (x + y) % 32 === 0 ? 'rgba(255,250,240,0.16)' : 'rgba(60,45,30,0.14)';
        ctx.beginPath();
        ctx.roundRect(x + 2, y + 2, 12, 12, 4);
        ctx.fill();
      }
    }
  } else if (kind === 'wood') {
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.lineWidth = 2;
    for (let y = 0; y < 128; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(128, y);
      ctx.stroke();
    }
  } else if (kind === 'water') {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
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
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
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
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  texCache.set(key, tex);
  return tex;
}
