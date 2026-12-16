/**
 * 12 world-specific ambient scatter decorations + stepping-stone paths
 * with >= 0.9u exclusion radius from all differences to prevent 3D occlusion.
 */

import * as THREE from 'three';
import { mulberry32 } from '../core/rng.js';
import { getMat } from './materials3d.js';

const DECOR_CANDIDATES = [
  [-0.5, 0.35], [0.45, -0.35], [-1.25, 0.35], [1.25, -0.25],
  [-0.3, -1.3], [0.35, 1.35], [-1.9, -0.15], [1.9, 0.25],
  [-1.35, 1.75], [1.35, -1.75], [-2.55, 0.65], [2.55, -0.65],
  [-0.7, 2.25], [0.7, -2.25], [2.15, 1.55], [-2.15, -1.55],
  [0.0, 0.95], [0.0, -0.95], [-1.5, -1.9], [1.5, 1.9],
];

function isClearOfDiffs(x, z, differences) {
  for (const d of differences) {
    if (Math.hypot(x - d.x, z - d.z) < 0.9) return false;
    // Also avoid standing directly in front of a diff prop toward camera (+z)
    if (z > d.z && Math.abs(x - d.x) < 0.45 && Math.hypot(x - d.x, z - d.z) < 1.35) return false;
  }
  return true;
}

export function buildWorldDecorations(sceneData) {
  const grp = new THREE.Group();
  grp.name = 'worldDecorations';
  const rng = mulberry32((sceneData.seed ^ 0x51a7b3) >>> 0);
  const wId = sceneData.act.id;

  // Stepping-stone plaza pavers across the center disk
  const paverMat = getMat('#94a3b8', { rough: 0.85 });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const rad = 0.72 + (i % 2) * 0.48;
    const px = Math.cos(a) * rad;
    const pz = Math.sin(a) * rad;
    const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.04, 7), paverMat);
    stone.position.set(px, 0.08, pz);
    grp.add(stone);
  }

  let placed = 0;
  for (const [cx, cz] of DECOR_CANDIDATES) {
    if (placed >= 12) break;
    if (!isClearOfDiffs(cx, cz, sceneData.differences)) continue;

    const item = buildDecorItem(wId, placed, rng);
    item.position.set(cx, 0.1, cz);
    item.rotation.y = rng() * Math.PI * 2;
    grp.add(item);
    placed++;
  }

  return grp;
}

function buildDecorItem(worldId, idx, rng) {
  const g = new THREE.Group();
  const woodMat = getMat('#78350f');
  const goldMat = getMat('#fbbf24', { emissive: '#b45309', metal: 0.7, rough: 0.3 });
  const leafMat = getMat(worldId === 'alpine' ? '#bae6fd' : worldId === 'oasis' ? '#65a30d' : '#16a34a');
  const flowerMat = getMat(idx % 2 === 0 ? '#f43f5e' : '#facc15', { emissive: idx % 2 === 0 ? '#be123c' : '#ca8a04' });

  if (worldId === 'harbor' || worldId === 'reef' || worldId === 'skyport') {
    if (idx % 2 === 0) {
      for (const [bx, bz] of [[-0.08, 0], [0.08, 0.04]]) {
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.2, 8), woodMat);
        barrel.position.set(bx, 0.1, bz);
        g.add(barrel);
      }
    } else {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.34, 6), woodMat);
      post.position.y = 0.17;
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), goldMat);
      orb.position.y = 0.36;
      g.add(post, orb);
    }
  } else if (worldId === 'alpine') {
    const base = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), getMat('#f8fafc'));
    base.position.y = 0.1;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), getMat('#f8fafc'));
    head.position.y = 0.24;
    g.add(base, head);
  } else if (worldId === 'observatory' || worldId === 'moonbase' || worldId === 'apothecary') {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.13), getMat('#64748b'));
    rock.position.y = 0.08;
    const glow = new THREE.Mesh(new THREE.OctahedronGeometry(0.07), getMat('#a855f7', { emissive: '#7e22ce' }));
    glow.position.y = 0.22;
    g.add(rock, glow);
  } else {
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 7), leafMat);
    bush.position.y = 0.09;
    const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), flowerMat);
    bloom.position.set(0.04, 0.2, 0.03);
    g.add(bush, bloom);
  }

  g.scale.setScalar(0.9 + rng() * 0.25);
  return g;
}
