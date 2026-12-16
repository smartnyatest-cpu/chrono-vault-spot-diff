/**
 * 12 distinct multi-tier sculpted 3D turntable terrain bases & perimeter landmarks.
 */

import * as THREE from 'three';
import { getProceduralTexture } from './textures3d.js';

export function buildWorldTerrain(worldId, groundColor, getMat) {
  const grp = new THREE.Group();

  // Base textured terrain disk
  const texKind =
    worldId === 'harbor' || worldId === 'reef' ? 'water'
      : worldId === 'carnival' ? 'checker'
        : worldId === 'skyport' ? 'wood'
          : 'cobble';

  const baseMat = new THREE.MeshStandardMaterial({
    color: groundColor,
    map: getProceduralTexture(texKind, groundColor),
    roughness: worldId === 'harbor' || worldId === 'reef' ? 0.35 : 0.82,
    metalness: worldId === 'harbor' || worldId === 'reef' ? 0.25 : 0.05,
  });

  const disk = new THREE.Mesh(new THREE.CylinderGeometry(3.38, 3.38, 0.14, 48), baseMat);
  disk.position.y = -0.04;
  disk.receiveShadow = true;
  grp.add(disk);

  // World-specific multi-tier relief & perimeter architecture
  if (worldId === 'harbor') {
    // Raised cobblestone quay + wooden pier extending into water
    const quay = new THREE.Mesh(
      new THREE.CylinderGeometry(2.55, 2.65, 0.24, 32),
      new THREE.MeshStandardMaterial({ color: '#6b5748', map: getProceduralTexture('cobble', '#6b5748'), roughness: 0.8 }),
    );
    quay.position.set(-0.2, 0.08, -0.2);
    quay.receiveShadow = true;
    grp.add(quay);

    const pier = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.16, 1.5),
      new THREE.MeshStandardMaterial({ color: '#8f5d34', map: getProceduralTexture('wood', '#8f5d34'), roughness: 0.75 }),
    );
    pier.position.set(1.5, 0.05, 1.7);
    grp.add(pier);
  } else if (worldId === 'windmill') {
    // Rolling green hill + winding blue canal + stone bridge
    const canal = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.06, 0.9), getMat('#0284c7', { rough: 0.25, metal: 0.3 }));
    canal.position.set(0, 0.02, 0.65);
    grp.add(canal);
    const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.1, 12, 1, false, 0, Math.PI), getMat('#94a3b8'));
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 0.06, 0.65);
    grp.add(bridge);
  } else if (worldId === 'alpine') {
    // Snow mounds + frozen ice pond
    for (const [hx, hz, hr] of [[-1.6, -1.2, 1.3], [1.5, -1.3, 1.1]]) {
      const mound = new THREE.Mesh(new THREE.SphereGeometry(hr, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), getMat('#f8fafc', { rough: 0.9 }));
      mound.scale.set(1, 0.45, 1);
      mound.position.set(hx, 0.0, hz);
      grp.add(mound);
    }
    const ice = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.06, 24), getMat('#7dd3fc', { rough: 0.15, metal: 0.35 }));
    ice.position.set(0.2, 0.03, 1.4);
    grp.add(ice);
  } else if (worldId === 'observatory' || worldId === 'oasis') {
    // Stepped sandstone / mesa plateau
    const tier = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.45, 0.28, 8), getMat(worldId === 'oasis' ? '#d4a373' : '#7c5338'));
    tier.position.y = 0.12;
    tier.receiveShadow = true;
    grp.add(tier);
    if (worldId === 'oasis') {
      const pool = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.08, 20), getMat('#0ea5e9', { rough: 0.2 }));
      pool.position.set(0.8, 0.04, 1.45);
      grp.add(pool);
    }
  } else if (worldId === 'pagoda' || worldId === 'apothecary') {
    // Stone garden courtyard + koi moat or rune ring
    const court = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.45, 0.2, 24), getMat('#4b5563'));
    court.position.y = 0.08;
    grp.add(court);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.55, 0.05, 8, 36),
      getMat(worldId === 'pagoda' ? '#ef4444' : '#a855f7', { emissive: worldId === 'pagoda' ? '#991b1b' : '#6b21a8' }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.2;
    grp.add(ring);
  } else if (worldId === 'moonbase') {
    // Lunar craters & glowing landing pad
    for (const [cx, cz, cr] of [[-1.7, 1.2, 0.65], [1.6, -1.2, 0.75], [-0.4, -1.8, 0.55]]) {
      const crater = new THREE.Mesh(new THREE.TorusGeometry(cr, 0.09, 8, 20), getMat('#64748b'));
      crater.rotation.x = Math.PI / 2;
      crater.position.set(cx, 0.04, cz);
      grp.add(crater);
    }
  } else {
    // Central raised plaza terrace for Reef, Skyport, Mushroom, Carnival
    const terrace = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.3, 0.22, 24), getMat('#524134'));
    terrace.position.y = 0.09;
    terrace.receiveShadow = true;
    grp.add(terrace);
  }

  return grp;
}
