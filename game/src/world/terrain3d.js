/**
 * 12 distinct multi-tier sculpted 3D turntable terrain bases & perimeter landmarks.
 */

import * as THREE from 'three';
import { getProceduralTexture } from './textures3d.js';

export function buildWorldTerrain(worldId, groundColor, getMat) {
  const grp = new THREE.Group();

  // Base textured village terrain disk (cobblestone plaza + branching paths + lawn)
  const texKind = worldId === 'reef' ? 'water' : 'villageGround';

  const baseMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: getProceduralTexture(texKind, groundColor),
    roughness: worldId === 'reef' ? 0.35 : 0.85,
    metalness: worldId === 'reef' ? 0.2 : 0.04,
  });

  const disk = new THREE.Mesh(new THREE.CylinderGeometry(3.38, 3.38, 0.14, 48), baseMat);
  disk.position.y = -0.04;
  disk.receiveShadow = true;
  grp.add(disk);

  // World-specific multi-tier relief & 12 signature Hero Landmarks
  if (worldId === 'harbor') {
    // Sunlit harbor water bay on the front-right rim + timber pier
    const waterArc = new THREE.Mesh(
      new THREE.CylinderGeometry(3.34, 3.34, 0.04, 32, 1, false, 0.1, Math.PI * 0.65),
      new THREE.MeshStandardMaterial({ color: '#3b82b6', map: getProceduralTexture('water', '#3b82b6'), roughness: 0.28, metalness: 0.2 }),
    );
    waterArc.position.y = 0.04;
    waterArc.receiveShadow = true;
    grp.add(waterArc);

    const pier = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.14, 1.45),
      new THREE.MeshStandardMaterial({ color: '#b07b48', map: getProceduralTexture('wood', '#b07b48'), roughness: 0.72 }),
    );
    pier.position.set(1.55, 0.08, 1.65);
    pier.receiveShadow = true;
    grp.add(pier);
    for (const [bx, bz] of [[1.05, 2.35], [1.95, 2.35]]) {
      const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.24, 8), getMat('#d4a853', { metal: 0.7, rough: 0.3 }));
      bollard.position.set(bx, 0.2, bz);
      grp.add(bollard);
    }
    const capstan = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.22, 10), getMat('#d4a853', { metal: 0.8, rough: 0.25 }));
    capstan.position.set(1.5, 0.22, 2.15);
    grp.add(capstan);
  } else if (worldId === 'windmill') {
    const canal = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.06, 0.9), getMat('#0284c7', { rough: 0.25, metal: 0.3 }));
    canal.position.set(0, 0.02, 0.65);
    grp.add(canal);
    const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.1, 12, 1, false, 0, Math.PI), getMat('#94a3b8'));
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 0.06, 0.65);
    grp.add(bridge);
    for (const rz of [0.16, 1.14]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.14, 0.06), getMat('#78350f'));
      rail.position.set(0, 0.42, rz);
      grp.add(rail);
    }
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.06, 6, 12), getMat('#b45309'));
    wheel.name = 'heroSpin';
    wheel.position.set(1.9, 0.38, 0.65);
    grp.add(wheel);
  } else if (worldId === 'alpine') {
    for (const [hx, hz, hr] of [[-1.6, -1.2, 1.3], [1.5, -1.3, 1.1]]) {
      const mound = new THREE.Mesh(new THREE.SphereGeometry(hr, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), getMat('#f8fafc', { rough: 0.9 }));
      mound.scale.set(1, 0.45, 1);
      mound.position.set(hx, 0.0, hz);
      grp.add(mound);
    }
    const ice = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.06, 24), getMat('#7dd3fc', { rough: 0.15, metal: 0.35 }));
    ice.position.set(0.2, 0.03, 1.4);
    grp.add(ice);
    const frostSpire = new THREE.Mesh(new THREE.OctahedronGeometry(0.32), getMat('#bae6fd', { emissive: '#0284c7', opacity: 0.85 }));
    frostSpire.name = 'heroPulse';
    frostSpire.scale.set(0.7, 2.0, 0.7);
    frostSpire.position.set(-2.2, 0.65, 1.5);
    grp.add(frostSpire);
  } else if (worldId === 'observatory' || worldId === 'oasis') {
    const tier = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.45, 0.28, 8), getMat(worldId === 'oasis' ? '#d4a373' : '#7c5338'));
    tier.position.y = 0.12;
    tier.receiveShadow = true;
    grp.add(tier);
    if (worldId === 'oasis') {
      const pool = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.08, 20), getMat('#0ea5e9', { rough: 0.2 }));
      pool.position.set(0.8, 0.04, 1.45);
      grp.add(pool);
      const obelisk = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.35, 4), getMat('#fbbf24', { emissive: '#b45309' }));
      obelisk.position.set(-2.2, 0.68, 1.4);
      grp.add(obelisk);
    } else {
      const brassRing = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.05, 8, 20), getMat('#fbbf24', { metal: 0.85, rough: 0.2 }));
      brassRing.name = 'heroSpin';
      brassRing.position.set(-2.3, 0.72, 1.35);
      grp.add(brassRing);
    }
  } else if (worldId === 'pagoda' || worldId === 'apothecary') {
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
    if (worldId === 'pagoda') {
      for (const tx of [-0.45, 0.45]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.1, 8), getMat('#dc2626'));
        post.position.set(tx, 0.55, 2.45);
        grp.add(post);
      }
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.12, 0.14), getMat('#dc2626'));
      lintel.position.set(0, 1.05, 2.45);
      grp.add(lintel);
    } else {
      const rune = new THREE.Mesh(new THREE.OctahedronGeometry(0.26), getMat('#c084fc', { emissive: '#7e22ce' }));
      rune.name = 'heroPulse';
      rune.position.set(-2.1, 0.75, 1.6);
      grp.add(rune);
    }
  } else if (worldId === 'moonbase') {
    for (const [cx, cz, cr] of [[-1.7, 1.2, 0.65], [1.6, -1.2, 0.75], [-0.4, -1.8, 0.55]]) {
      const crater = new THREE.Mesh(new THREE.TorusGeometry(cr, 0.09, 8, 20), getMat('#64748b'));
      crater.rotation.x = Math.PI / 2;
      crater.position.set(cx, 0.04, cz);
      grp.add(crater);
    }
    const dish = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.25, 14, 1, true), getMat('#94a3b8', { metal: 0.7, rough: 0.3 }));
    dish.name = 'heroSpin';
    dish.position.set(-2.1, 0.72, 1.65);
    dish.rotation.x = -Math.PI / 3;
    grp.add(dish);
  } else {
    const terrace = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.3, 0.22, 24), getMat('#524134'));
    terrace.position.y = 0.09;
    terrace.receiveShadow = true;
    grp.add(terrace);
    const heroCol = worldId === 'reef' ? '#2dd4bf' : worldId === 'mushroom' ? '#34d399' : '#fbbf24';
    const hero = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 8, 20), getMat(heroCol, { emissive: heroCol }));
    hero.name = 'heroSpin';
    hero.position.set(-2.15, 0.62, 1.55);
    grp.add(hero);
  }

  return grp;
}
