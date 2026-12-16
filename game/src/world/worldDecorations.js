/**
 * Dense handcrafted streetscape decorations (leafy trees, flowerbeds, benches, lamps, barrels,
 * and mini townsfolk) with >= 0.85u exclusion radius from all differences to prevent 3D occlusion.
 */

import * as THREE from 'three';
import { mulberry32 } from '../core/rng.js';
import { getMat } from './materials3d.js';

const DECOR_CANDIDATES = [
  [-0.75, 0.65], [0.75, -0.65], [-1.25, 0.35], [1.25, -0.25],
  [-0.35, -1.25], [0.4, 1.3], [-1.9, -0.2], [1.9, 0.25],
  [-1.35, 1.75], [1.35, -1.75], [-2.55, 0.65], [2.55, -0.65],
  [-0.7, 2.25], [0.7, -2.25], [2.15, 1.55], [-2.15, -1.55],
  [0.0, 1.15], [0.0, -1.15], [-1.5, -1.9], [1.5, 1.9],
  [-2.75, -1.05], [2.75, 1.05], [-0.95, -2.55], [0.95, 2.55],
  [-2.35, 1.85], [2.35, -1.85],
];

function isClearOfDiffs(x, z, differences) {
  for (const d of differences) {
    if (Math.hypot(x - d.x, z - d.z) < 0.85) return false;
    if (z > d.z && Math.abs(x - d.x) < 0.42 && Math.hypot(x - d.x, z - d.z) < 1.25) return false;
  }
  return true;
}

export function buildWorldDecorations(sceneData) {
  const grp = new THREE.Group();
  grp.name = 'worldDecorations';
  const rng = mulberry32((sceneData.seed ^ 0x51a7b3) >>> 0);
  const wId = sceneData.act.id;

  // Low central cobblestone plaza curb ring around the central landmark
  const curbMat = getMat('#b8a890', { rough: 0.86 });
  const curb = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.045, 6, 28), curbMat);
  curb.rotation.x = Math.PI / 2;
  curb.position.y = 0.05;
  grp.add(curb);

  let placed = 0;
  for (const [cx, cz] of DECOR_CANDIDATES) {
    if (placed >= 18) break;
    if (!isClearOfDiffs(cx, cz, sceneData.differences)) continue;

    const item = buildDecorItem(wId, placed, rng);
    item.position.set(cx, 0.05, cz);
    item.rotation.y = rng() * Math.PI * 2;
    grp.add(item);
    placed++;
  }

  return grp;
}

function buildDecorItem(worldId, idx, rng) {
  const g = new THREE.Group();
  const woodMat = getMat('#8b5a2b');
  const darkWood = getMat('#5c3818');
  const goldMat = getMat('#fbbf24', { emissive: '#b45309', metal: 0.65, rough: 0.3 });
  const leafColors = worldId === 'alpine'
    ? ['#94c5cc', '#bae6fd', '#e0f2fe']
    : worldId === 'oasis'
      ? ['#65a30d', '#84cc16', '#4d7c0f']
      : ['#2e7d32', '#43a047', '#66bb6a'];

  const kind = idx % 5;
  if (kind === 0) {
    // Lush multi-sphere leafy miniature shrub/tree
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.24, 6), darkWood);
    trunk.position.y = 0.12;
    g.add(trunk);
    for (const [px, py, pz, r, ci] of [[0, 0.32, 0, 0.16, 0], [-0.1, 0.26, 0.06, 0.12, 1], [0.1, 0.27, -0.05, 0.11, 2]]) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 7), getMat(leafColors[ci]));
      puff.position.set(px, py, pz);
      puff.castShadow = true;
      g.add(puff);
    }
  } else if (kind === 1) {
    // Stone flowerbed planter with colorful blooms
    const box = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.09, 8), getMat('#a89b86'));
    box.position.y = 0.045;
    g.add(box);
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), getMat(leafColors[1]));
    bush.scale.set(1.1, 0.6, 1.1);
    bush.position.y = 0.11;
    g.add(bush);
    const bloomCols = ['#f43f5e', '#facc15', '#fb923c', '#a855f7'];
    for (let b = 0; b < 4; b++) {
      const a = (b / 4) * Math.PI * 2;
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), getMat(bloomCols[(idx + b) % 4]));
      fl.position.set(Math.cos(a) * 0.09, 0.17, Math.sin(a) * 0.09);
      g.add(fl);
    }
  } else if (kind === 2) {
    // Cozy miniature wooden park bench
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.12), woodMat);
    seat.position.y = 0.12;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.03), woodMat);
    back.position.set(0, 0.2, -0.05);
    g.add(seat, back);
    for (const lx of [-0.13, 0.13]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.1), darkWood);
      leg.position.set(lx, 0.06, 0);
      g.add(leg);
    }
  } else if (kind === 3) {
    // Brass streetlamp or wooden barrel cluster
    if (idx % 2 === 0) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.42, 6), darkWood);
      post.position.y = 0.21;
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), goldMat);
      lamp.position.y = 0.44;
      g.add(post, lamp);
    } else {
      for (const [bx, bz] of [[-0.08, 0], [0.08, 0.04]]) {
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.19, 8), woodMat);
        barrel.position.set(bx, 0.095, bz);
        barrel.castShadow = true;
        g.add(barrel);
      }
    }
  } else {
    // Tiny strolling figurine (adds life to the village)
    const coatCols = ['#e11d48', '#2563eb', '#d97706', '#0d9488'];
    const coat = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.24, 7), getMat(coatCols[idx % 4]));
    coat.position.y = 0.12;
    coat.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), getMat('#fde68a'));
    head.position.y = 0.28;
    g.add(coat, head);
  }

  g.scale.setScalar(0.95 + rng() * 0.2);
  return g;
}
