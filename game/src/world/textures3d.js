/**
 * High-contrast 256px/512px procedural CanvasTextures + grayscale bumpMaps
 * (terracotta shingles, half-timbered masonry, ashlar stone, flocked foliage,
 * stippled grass & mortar-outlined cobblestone plazas).
 */

import * as THREE from 'three';

const texCache = new Map();
const bumpCache = new Map();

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

function drawVillageGround(ctx, baseHex) {
  const cx = 256;
  const cy = 256;

  // Base meadow/sand/snow tone
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle organic lawn tonal patches + dense stipple grass tufts (zero smooth plastic look)
  for (let i = 0; i < 64; i++) {
    const px = ((i * 137 + 29) % 480) + 16;
    const py = ((i * 89 + 41) % 480) + 16;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 230, 0.08)' : 'rgba(18, 36, 14, 0.10)';
    ctx.beginPath();
    ctx.ellipse(px, py, 18 + (i % 14), 11 + (i % 9), (i % 5) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 950; i++) {
    const gx = (i * 197 + 31) % 512;
    const gy = (i * 113 + 17) % 512;
    ctx.fillStyle = i % 3 === 0
      ? 'rgba(255, 252, 220, 0.16)'
      : i % 3 === 1
        ? 'rgba(20, 40, 14, 0.16)'
        : 'rgba(120, 140, 60, 0.12)';
    ctx.fillRect(gx, gy, (i % 2) + 2, (i % 3) + 2);
  }

  // Mortar backing for radiating stone paths & outer ring walkway
  const stoneTones = ['#d8cbb4', '#cabaa0', '#dfd4c0', '#bcae94'];
  const drawRoadStones = (x0, y0, x1, y1, width, step) => {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    const ux = dx / len;
    const uy = dy / len;
    const nx = -uy;
    const ny = ux;

    ctx.strokeStyle = '#6f614d';
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    const cols = width > 28 ? 3 : 2;
    let idx = 0;
    for (let d = 12; d < len - 6; d += step) {
      for (let c = 0; c < cols; c++) {
        const lat = (c - (cols - 1) / 2) * (width / (cols + 0.3)) + ((idx % 2) - 0.5) * 2;
        const sx = x0 + ux * d + nx * lat;
        const sy = y0 + uy * d + ny * lat;
        ctx.fillStyle = stoneTones[(idx + c) % stoneTones.length];
        ctx.strokeStyle = '#5c4e3c';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(sx, sy, (width / cols) * 0.48, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      idx++;
    }
  };

  // Outer cobblestone walkway ring
  ctx.strokeStyle = '#6f614d';
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.arc(cx, cy, 185, 0, Math.PI * 2);
  ctx.stroke();
  const ringCount = 68;
  for (let i = 0; i < ringCount; i++) {
    const a = (i / ringCount) * Math.PI * 2;
    for (const ro of [-5.5, 5.5]) {
      const rx = cx + Math.cos(a) * (185 + ro);
      const ry = cy + Math.sin(a) * (185 + ro);
      ctx.fillStyle = stoneTones[(i + (ro > 0 ? 1 : 0)) % stoneTones.length];
      ctx.strokeStyle = '#5c4e3c';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(rx, ry, 5.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Radiating cobblestone avenues
  for (const ang of [0, Math.PI * 0.25, Math.PI * 0.5, Math.PI, Math.PI * 1.25, Math.PI * 1.5]) {
    const wide = Math.abs(Math.sin(ang * 2)) < 0.1;
    drawRoadStones(
      cx + Math.cos(ang) * 90,
      cy + Math.sin(ang) * 90,
      cx + Math.cos(ang) * 234,
      cy + Math.sin(ang) * 234,
      wide ? 34 : 24,
      12,
    );
  }

  // Central cobblestone plaza base mortar & dressed curb stones
  ctx.fillStyle = '#736450';
  ctx.beginPath();
  ctx.arc(cx, cy, 100, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#564938';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Concentric mosaic cobble paving blocks in center plaza
  for (let r = 16; r <= 92; r += 13) {
    const n = Math.max(8, Math.floor((r * Math.PI * 2) / 13));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (r % 26 === 0 ? 0.14 : 0);
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(a);
      ctx.fillStyle = stoneTones[(i + Math.floor(r / 13)) % stoneTones.length];
      ctx.strokeStyle = '#564938';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-5, -5.5, 10, 11, 2.5);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }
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
        // Sunlit top bevel + crisp bottom shadow lip of each roof shingle
        ctx.fillStyle = 'rgba(255, 236, 205, 0.22)';
        ctx.fillRect(x + 1, y + 1, tileW - 2, 3);
        ctx.fillStyle = 'rgba(28, 10, 4, 0.45)';
        ctx.fillRect(x, y + rowH - 3.5, tileW, 3.5);
        ctx.fillRect(x + tileW - 2.5, y, 2.5, rowH);
      }
    }
  } else if (kind === 'halfTimber') {
    // Brick/plaster stipple grain
    for (let i = 0; i < 320; i++) {
      const gx = (i * 83 + 17) % S;
      const gy = (i * 47 + 13) % S;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 248, 230, 0.14)' : 'rgba(20, 12, 6, 0.14)';
      ctx.fillRect(gx, gy, 3, 2);
    }
    // Subtle masonry courses beneath timber frame
    ctx.strokeStyle = 'rgba(255, 244, 224, 0.18)';
    ctx.lineWidth = 1.6;
    for (let y = 16; y < S; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(S, y);
      ctx.stroke();
    }
    // Dark oak storybook timber framing beams & diagonal braces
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
