/**
 * Shared Three.js material cache and geometry/material disposal helpers.
 */

import * as THREE from 'three';
import { getProceduralTexture } from './textures3d.js';

const matCache = new Map();

export function getMat(hex, opts = {}) {
  const key = `${hex}|${opts.emissive ?? ''}|${opts.rough ?? 0.65}|${opts.metal ?? 0.1}|${opts.opacity ?? 1}|${opts.tex ?? ''}`;
  if (!matCache.has(key)) {
    const m = new THREE.MeshStandardMaterial({
      color: hex,
      map: opts.tex ? getProceduralTexture(opts.tex, hex) : null,
      emissive: opts.emissive ?? 0x000000,
      emissiveIntensity: opts.emissive ? 0.85 : 0,
      roughness: opts.rough ?? 0.65,
      metalness: opts.metal ?? 0.1,
      transparent: (opts.opacity ?? 1) < 1,
      opacity: opts.opacity ?? 1,
    });
    m.userData._cached = true;
    matCache.set(key, m);
  }
  return matCache.get(key);
}

export function disposeGroup(group) {
  if (!group) return;
  group.traverse((obj) => {
    if (obj.isMesh) {
      if (obj.geometry) obj.geometry.dispose();
      const mat = obj.userData._origMat || obj.material;
      if (mat && !mat.userData?._cached) {
        mat.dispose();
      }
    }
  });
}
