/**
 * Painted procedural sky-gradient CanvasTextures and distant 3D horizon silhouettes.
 */

import * as THREE from 'three';

const skyTexCache = new Map();

const WORLD_SKY_GRADIENTS = {
  harbor: ['#0f172a', '#1d4ed8', '#f59e0b'],
  windmill: ['#1e3a8a', '#3b82f6', '#fde68a'],
  alpine: ['#0f172a', '#0284c7', '#bae6fd'],
  observatory: ['#090d24', '#312e81', '#c084fc'],
  pagoda: ['#2e1065', '#9d174d', '#fda4af'],
  reef: ['#042f2e', '#0e7490', '#5eead4'],
  skyport: ['#1e1b4b', '#7c2d12', '#fdba74'],
  apothecary: ['#1e1035', '#581c87', '#d8b4fe'],
  mushroom: ['#022c22', '#047857', '#6ee7b7'],
  carnival: ['#1e1b4b', '#831843', '#fde047'],
  oasis: ['#451a03', '#b45309', '#fcd34d'],
  moonbase: ['#020617', '#1e1b4b', '#6366f1'],
};

const PRESET_GRADIENTS = {
  daylight: ['#1e3a8a', '#38bdf8', '#fef3c7'],
  sunset: ['#450a0a', '#c2410c', '#fde047'],
  night: ['#020617', '#0f172a', '#334155'],
};

export function getSkyTexture(worldId, preset = null) {
  const key = `${worldId}|${preset || 'default'}`;
  if (skyTexCache.has(key)) return skyTexCache.get(key);
  if (typeof document === 'undefined') return null;

  const stops = PRESET_GRADIENTS[preset] || WORLD_SKY_GRADIENTS[worldId] || WORLD_SKY_GRADIENTS.harbor;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, stops[0]);
  grad.addColorStop(0.62, stops[1]);
  grad.addColorStop(1, stops[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle stars in upper sky
  ctx.fillStyle = 'rgba(255, 250, 230, 0.72)';
  for (let i = 0; i < 36; i++) {
    const sx = ((i * 73 + 19) % 244) + 6;
    const sy = ((i * 41 + 11) % 130) + 6;
    ctx.beginPath();
    ctx.arc(sx, sy, (i % 3) * 0.6 + 0.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft sun/moon halo near horizon
  const orb = ctx.createRadialGradient(196, 154, 4, 196, 154, 44);
  orb.addColorStop(0, 'rgba(255, 248, 220, 0.92)');
  orb.addColorStop(0.35, 'rgba(253, 224, 71, 0.32)');
  orb.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = orb;
  ctx.fillRect(140, 100, 112, 112);

  const tex = new THREE.CanvasTexture(canvas);
  skyTexCache.set(key, tex);
  return tex;
}

export function buildHorizonRing(worldId) {
  const grp = new THREE.Group();
  grp.name = 'horizonRing';
  const mat = new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.42 });

  const count = 18;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const r = 7.8 + (i % 2) * 0.7;
    const h = 1.2 + ((i * 7) % 5) * 0.42;
    const geo = worldId === 'pagoda' || worldId === 'carnival'
      ? new THREE.BoxGeometry(0.95, h, 0.35)
      : new THREE.ConeGeometry(0.95, h, 5);
    const sil = new THREE.Mesh(geo, mat);
    sil.position.set(Math.cos(a) * r, -1.2 + h * 0.4, Math.sin(a) * r);
    sil.rotation.y = -a;
    grp.add(sil);
  }
  return grp;
}
