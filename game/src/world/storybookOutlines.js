/**
 * Inverted-hull dark-ink toon outlines for crisp storybook 3D silhouettes.
 */

import * as THREE from 'three';

const OUTLINE_MAT = new THREE.MeshBasicMaterial({
  color: 0x16110c,
  side: THREE.BackSide,
});
OUTLINE_MAT.userData._cached = true;

export function addToonOutline(group, thickness = 1.06) {
  const meshes = [];
  group.traverse((obj) => {
    if (obj.isMesh && obj.geometry && !obj.material?.transparent && !obj.material?.emissiveIntensity) {
      meshes.push(obj);
    }
  });
  for (const m of meshes) {
    const outline = new THREE.Mesh(m.geometry, OUTLINE_MAT);
    outline.position.copy(m.position);
    outline.rotation.copy(m.rotation);
    outline.scale.copy(m.scale).multiplyScalar(thickness);
    outline.userData._isOutline = true;
    m.parent.add(outline);
  }
}
