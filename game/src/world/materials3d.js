/**
 * Shared Three.js material cache and geometry/material disposal helpers.
 * Uses color '#ffffff' whenever a CanvasTexture map bakes the base color to prevent dark double-multiply.
 */

import * as THREE from 'three';
import { getBumpTexture, getProceduralTexture } from './textures3d.js';

const matCache = new Map();

export function getMat(hex, opts = {}) {
  const bumpScale = opts.bumpScale ?? (opts.tex ? 0.045 : 0);
  const key = `${hex}|${opts.emissive ?? ''}|${opts.rough ?? 0.86}|${opts.metal ?? 0.06}|${opts.opacity ?? 1}|${opts.tex ?? ''}|${bumpScale}`;
  if (!matCache.has(key)) {
    const map = opts.tex ? getProceduralTexture(opts.tex, hex) : null;
    const bumpMap = opts.tex ? getBumpTexture(opts.tex) : null;
    const m = new THREE.MeshStandardMaterial({
      color: map ? '#ffffff' : hex,
      map,
      bumpMap,
      bumpScale: bumpMap ? bumpScale : 0,
      emissive: opts.emissive ?? 0x000000,
      emissiveIntensity: opts.emissive ? 0.85 : 0,
      roughness: opts.rough ?? 0.86,
      metalness: opts.metal ?? 0.06,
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
