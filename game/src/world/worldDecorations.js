/**
 * Dense handcrafted streetscape micro-details (flocked shrubs, flowerbeds, benches,
 * low picket fences, streetlamps, barrel/crate stacks, and 4-6 strolling townsfolk)
 * with strict >= 0.9u exclusion radius from all differences to prevent 3D occlusion.
 */

import * as THREE from 'three';
import { mulberry32 } from '../core/rng.js';
import { getMat } from './materials3d.js';

const DECOR_CANDIDATES = [
  [-0.78, 0.68], [0.78, -0.68], [-1.25, 0.35], [1.25, -0.25],
  [-0.35, -1.25], [0.42, 1.32], [-1.92, -0.22], [1.92, 0.28],
  [-1.35, 1.75], [1.35, -1.75], [-2.55, 0.65], [2.55, -0.65],
  [-0.72, 2.25], [0.72, -2.25], [2.15, 1.55], [-2.15, -1.55],
  [0.0, 1.15], [0.0, -1.15], [-1.5, -1.9], [1.5, 1.9],
  [-2.72, -1.02], [2.72, 1.02], [-0.95, -2.55], [0.95, 2.55],
  [-2.35, 1.82], [2.35, -1.82], [-1.72, 0.88], [1.72, -0.88],
  [-0.52, 1.78], [0.52, -1.78], [-2.85, 0.12], [2.85, -0.12],
  [-1.88, -1.32], [1.88, 1.28], [-0.22, 2.82], [0.22, -2.82],
  [-1.18, 2.48], [1.18, -2.48], [-2.68, -0.35], [2.68, 0.35],
  [-0.88, 0.05], [0.88, -0.05],
];

const PATTERN_TYPES = ['townsfolk', 'fence', 'flowerbed', 'bench', 'townsfolk', 'shrub', 'crates', 'lamp', 'townsfolk', 'flowerbed'];

function isClearOfDiffs(x, z, differences) {
  for (const d of differences) {
    if (Math.hypot(x - d.x, z - d.z) < 0.9) return false;
    if (z > d.z && Math.abs(x - d.x) < 0.45 && Math.hypot(x - d.x, z - d.z) < 1.3) return false;
  }
  return true;
}

export function buildWorldDecorations(sceneData) {
  const grp = new THREE.Group();
  grp.name = 'worldDecorations';
  const rng = mulberry32((sceneData.seed ^ 0x51a7b3) >>> 0);
  const wId = sceneData.act.id;

  // Low central cobblestone plaza curb ring around the central landmark
  const curbMat = getMat('#b8a890', { tex: 'cobble', rough: 0.9 });
  const curb = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.045, 6, 28), curbMat);
  curb.rotation.x = Math.PI / 2;
  curb.position.y = 0.05;
  grp.add(curb);

  const placedPts = [];
  let placed = 0;
  for (const [cx, cz] of DECOR_CANDIDATES) {
    if (placed >= 26) break;
    if (Math.hypot(cx, cz) > 3.05) continue;
    if (!isClearOfDiffs(cx, cz, sceneData.differences)) continue;
    if (placedPts.some(([ox, oz]) => Math.hypot(cx - ox, cz - oz) < 0.46)) continue;

    const kind = PATTERN_TYPES[placed % PATTERN_TYPES.length];
    const item = buildDecorItem(wId, kind, placed, rng);
    item.position.set(cx, 0.05, cz);
    item.rotation.y = rng() * Math.PI * 2;
    grp.add(item);
    placedPts.push([cx, cz]);
    placed++;
  }

  // Harbor pierside barrel/crate micro-clusters when clear of diffs
  if (wId === 'harbor') {
    for (const [px, pz] of [[1.22, 2.02], [1.84, 1.26]]) {
      if (isClearOfDiffs(px, pz, sceneData.differences)) {
        const cargo = buildDecorItem(wId, 'crates', placed++, rng);
        cargo.position.set(px, 0.15, pz);
        cargo.rotation.y = rng() * Math.PI * 2;
        grp.add(cargo);
      }
    }
  }

  return grp;
}

function buildDecorItem(worldId, kind, idx, rng) {
  const g = new THREE.Group();
  const woodMat = getMat('#8b5a2b', { tex: 'wood', rough: 0.88 });
  const darkWood = getMat('#5c3818', { rough: 0.88 });
  const goldMat = getMat('#fbbf24', { emissive: '#b45309', metal: 0.65, rough: 0.3 });
  const leafColors = worldId === 'alpine'
    ? ['#88b6be', '#a8d5e5', '#cbe6f2']
    : worldId === 'oasis'
      ? ['#5c9212', '#74b21c', '#4a7610']
      : ['#2e7d32', '#3d8b40', '#5da657'];

  if (kind === 'shrub') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.22, 6), darkWood);
    trunk.position.y = 0.11;
    g.add(trunk);
    for (const [px, py, pz, r, ci] of [[0, 0.30, 0, 0.15, 0], [-0.09, 0.24, 0.06, 0.11, 1], [0.09, 0.25, -0.05, 0.105, 2]]) {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(r, 8, 7),
        getMat(leafColors[ci], { tex: 'foliage', rough: 0.94, bumpScale: 0.055 }),
      );
      puff.position.set(px, py, pz);
      puff.castShadow = true;
      g.add(puff);
    }
  } else if (kind === 'flowerbed') {
    const box = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.085, 8), getMat('#a89b86', { tex: 'stone', rough: 0.9 }));
    box.position.y = 0.042;
    g.add(box);
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), getMat(leafColors[1], { tex: 'foliage', rough: 0.92 }));
    bush.scale.set(1.1, 0.6, 1.1);
    bush.position.y = 0.105;
    g.add(bush);
    const bloomCols = ['#f43f5e', '#facc15', '#fb923c', '#3b82f6'];
    for (let b = 0; b < 5; b++) {
      const a = (b / 5) * Math.PI * 2;
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), getMat(bloomCols[(idx + b) % 4]));
      fl.position.set(Math.cos(a) * 0.085, 0.16, Math.sin(a) * 0.085);
      g.add(fl);
    }
  } else if (kind === 'bench') {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.12), woodMat);
    seat.position.y = 0.12;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.11, 0.03), woodMat);
    back.position.set(0, 0.19, -0.045);
    g.add(seat, back);
    for (const lx of [-0.12, 0.12]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.1), darkWood);
      leg.position.set(lx, 0.06, 0);
      g.add(leg);
    }
  } else if (kind === 'fence') {
    // Low storybook wooden picket fence (zero camera occlusion)
    const picketMat = getMat('#d6c6ad', { tex: 'wood', rough: 0.88 });
    for (const px of [-0.14, 0, 0.14]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.17, 0.035), picketMat);
      post.position.set(px, 0.085, 0);
      post.castShadow = true;
      g.add(post);
    }
    for (const ry of [0.055, 0.125]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.025, 0.025), woodMat);
      rail.position.set(0, ry, 0);
      g.add(rail);
    }
  } else if (kind === 'lamp') {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.035, 0.4, 6), getMat('#292524', { metal: 0.5, rough: 0.5 }));
    post.position.y = 0.2;
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), goldMat);
    lamp.position.y = 0.42;
    g.add(post, lamp);
  } else if (kind === 'crates') {
    for (const [bx, bz] of [[-0.085, 0.02], [0.075, -0.02]]) {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.16, 8), woodMat);
      barrel.position.set(bx, 0.08, bz);
      barrel.castShadow = true;
      g.add(barrel);
    }
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.12, 0.13), getMat('#a16d3b', { tex: 'wood', rough: 0.88 }));
    crate.position.set(0.0, 0.06, 0.11);
    crate.castShadow = true;
    g.add(crate);
  } else {
    // Charming mini townsfolk figurine with bright collar & cap
    const coatCols = ['#dc2626', '#2563eb', '#d97706', '#0d9488', '#4f46e5'];
    const coat = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.22, 8), getMat(coatCols[idx % coatCols.length], { rough: 0.82 }));
    coat.position.y = 0.11;
    coat.castShadow = true;
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.018, 6, 10), getMat('#fef3c7'));
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 0.21;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 8), getMat('#fde68a'));
    head.position.y = 0.27;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.062, 0.04, 8), darkWood);
    cap.position.y = 0.32;
    g.add(coat, scarf, head, cap);
  }

  g.scale.setScalar(0.95 + rng() * 0.18);
  return g;
}
