/**
 * Clockmaker's warm walnut workbench backdrop & inlaid brass blueprint grid.
 */

import * as THREE from 'three';

const benchTexCache = new Map();

const WORKBENCH_PALETTES = {
  daylight: { base: '#5c3d28', mid: '#4a301e', edge: '#2d1c11', grid: 'rgba(226, 192, 128, 0.16)', arc: 'rgba(232, 200, 138, 0.24)' },
  sunset: { base: '#543222', mid: '#3f2418', edge: '#26140d', grid: 'rgba(251, 191, 36, 0.16)', arc: 'rgba(253, 186, 116, 0.24)' },
  night: { base: '#332924', mid: '#251e1a', edge: '#161210', grid: 'rgba(186, 165, 130, 0.14)', arc: 'rgba(212, 185, 138, 0.20)' },
};

export function getSkyTexture(worldId, preset = null) {
  const key = `bench|${preset || 'daylight'}`;
  if (benchTexCache.has(key)) return benchTexCache.get(key);
  if (typeof document === 'undefined') return null;

  const pal = WORKBENCH_PALETTES[preset] || WORKBENCH_PALETTES.daylight;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Warm walnut wood radial studio lighting
  const rad = ctx.createRadialGradient(256, 256, 40, 256, 256, 360);
  rad.addColorStop(0, pal.base);
  rad.addColorStop(0.65, pal.mid);
  rad.addColorStop(1, pal.edge);
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle horizontal walnut wood grain planks
  for (let y = 0; y < 512; y += 3) {
    const alpha = 0.03 + ((y * 17) % 7) * 0.008;
    ctx.fillStyle = y % 6 === 0 ? `rgba(255, 226, 185, ${alpha})` : `rgba(24, 12, 6, ${alpha * 1.4})`;
    ctx.fillRect(0, y, 512, 2);
  }
  ctx.strokeStyle = 'rgba(20, 10, 4, 0.22)';
  ctx.lineWidth = 1.5;
  for (let p = 64; p < 512; p += 64) {
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(512, p);
    ctx.stroke();
  }

  // Fine brass clockmaker blueprint grid
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 1;
  for (let i = 32; i < 512; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Subtle brass drafting arcs & corner crosshairs
  ctx.strokeStyle = pal.arc;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.arc(256, 256, 206, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.arc(256, 256, 224, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  benchTexCache.set(key, tex);
  return tex;
}

export function buildHorizonRing() {
  const grp = new THREE.Group();
  grp.name = 'workbenchSurface';

  // Soft shadow-catching walnut workbench tabletop beneath the turntable
  const benchGeo = new THREE.CylinderGeometry(9.5, 9.5, 0.12, 48);
  const benchMat = new THREE.MeshStandardMaterial({
    color: 0x4b3120,
    roughness: 0.86,
    metalness: 0.04,
  });
  const bench = new THREE.Mesh(benchGeo, benchMat);
  bench.position.y = -0.58;
  bench.receiveShadow = true;
  grp.add(bench);

  // Inlaid thin brass compass ring on the workbench around the turntable
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xc8a35a,
    roughness: 0.42,
    metalness: 0.55,
  });
  const outerBrass = new THREE.Mesh(new THREE.RingGeometry(4.02, 4.08, 64), ringMat);
  outerBrass.rotation.x = -Math.PI / 2;
  outerBrass.position.y = -0.51;
  grp.add(outerBrass);

  const tickGeo = new THREE.BoxGeometry(0.05, 0.01, 0.18);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const tick = new THREE.Mesh(tickGeo, ringMat);
    tick.position.set(Math.cos(a) * 4.22, -0.505, Math.sin(a) * 4.22);
    tick.rotation.y = -a + Math.PI / 2;
    grp.add(tick);
  }

  // Front-left workbench corner: clockmaker's brass drafting square & etched scale marks
  const ruler = new THREE.Group();
  ruler.position.set(-2.58, -0.49, 2.82);
  ruler.rotation.y = 0.72;
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x2a1f16, roughness: 0.6, metalness: 0.35 });
  const armLong = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.04, 0.18), ringMat);
  armLong.castShadow = true;
  const armCross = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.055, 0.62), darkMetal);
  armCross.position.set(-0.46, 0.01, 0.22);
  armCross.castShadow = true;
  ruler.add(armLong, armCross);
  for (let m = 0; m < 5; m++) {
    const mark = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.01, 0.07), darkMetal);
    mark.position.set(-0.26 + m * 0.16, 0.022, -0.04);
    ruler.add(mark);
  }
  grp.add(ruler);

  // Front-right workbench corner: handcrafted brass pocket watch & chain loop
  const watch = new THREE.Group();
  watch.position.set(2.85, -0.48, 2.68);
  watch.rotation.y = -0.35;
  const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.09, 24), ringMat);
  bezel.castShadow = true;
  const dial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.34, 0.1, 24),
    new THREE.MeshStandardMaterial({ color: 0xf7edd5, roughness: 0.55 }),
  );
  const hand1 = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.02, 0.24), darkMetal);
  hand1.position.set(0.04, 0.056, -0.06);
  hand1.rotation.y = 0.5;
  const hand2 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.18), darkMetal);
  hand2.position.set(-0.04, 0.056, 0.04);
  hand2.rotation.y = -0.8;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 10), ringMat);
  crown.rotation.x = Math.PI / 2;
  crown.position.set(0, 0.01, -0.47);
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 6, 16), ringMat);
  bow.rotation.x = Math.PI / 2;
  bow.position.set(0, -0.01, -0.58);
  watch.add(bezel, dial, hand1, hand2, crown, bow);
  grp.add(watch);

  return grp;
}
