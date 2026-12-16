/**
 * Procedural Three.js miniature 3D diorama builder.
 * Constructs detailed tabletop villages, lighthouses, windmills, chalets, domes,
 * and semantic 3D mutations for twin-turntable inspection.
 */

import * as THREE from 'three';

const matCache = new Map();
function getMat(hex, opts = {}) {
  const key = `${hex}|${opts.emissive ?? ''}|${opts.rough ?? 0.65}|${opts.metal ?? 0.1}|${opts.opacity ?? 1}`;
  if (!matCache.has(key)) {
    matCache.set(
      key,
      new THREE.MeshStandardMaterial({
        color: hex,
        emissive: opts.emissive ?? 0x000000,
        emissiveIntensity: opts.emissive ? 0.85 : 0,
        roughness: opts.rough ?? 0.65,
        metalness: opts.metal ?? 0.1,
        transparent: (opts.opacity ?? 1) < 1,
        opacity: opts.opacity ?? 1,
      }),
    );
  }
  return matCache.get(key);
}

export function buildDioramaGroup(sceneData, isSuspect) {
  const root = new THREE.Group();

  // Walnut & brass turntable plinth
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(3.45, 3.65, 0.34, 48),
    getMat('#2a1e14', { rough: 0.5, metal: 0.2 }),
  );
  plinth.position.y = -0.22;
  plinth.receiveShadow = true;
  root.add(plinth);

  const brassRim = new THREE.Mesh(
    new THREE.TorusGeometry(3.46, 0.055, 10, 48),
    getMat('#d4a853', { rough: 0.3, metal: 0.75 }),
  );
  brassRim.rotation.x = Math.PI / 2;
  brassRim.position.y = -0.05;
  root.add(brassRim);

  // Terrain top disk
  const terrain = new THREE.Mesh(
    new THREE.CylinderGeometry(3.35, 3.35, 0.12, 48),
    getMat(sceneData.groundColor, { rough: 0.85 }),
  );
  terrain.position.y = -0.04;
  terrain.receiveShadow = true;
  root.add(terrain);

  // Degree tick pegs around rim
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const peg = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.08, 0.14),
      getMat(i === 0 ? '#34d399' : '#d4a853', { metal: 0.7, rough: 0.3 }),
    );
    peg.position.set(Math.sin(a) * 3.45, -0.02, Math.cos(a) * 3.45);
    peg.rotation.y = a;
    root.add(peg);
  }

  // Props
  for (const prop of sceneData.props) {
    const group = buildPropMesh(prop, isSuspect);
    root.add(group);
  }

  // Atmospheric 3D floating clouds & sun/moon orb above the village
  const cloudGroup = new THREE.Group();
  cloudGroup.name = 'skyClouds';
  const cloudMat = getMat('#f8fafc', { rough: 0.9, opacity: 0.9 });
  for (const [cx, cy, cz, sc] of [[-2.1, 2.55, -1.2, 0.45], [2.2, 2.75, -0.8, 0.52], [0.2, 2.95, -2.0, 0.4]]) {
    const c = new THREE.Group();
    for (const [ox, oy, r] of [[-0.35, 0, 0.28], [0, 0.12, 0.36], [0.36, 0, 0.26]]) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 10), cloudMat);
      puff.position.set(ox, oy, 0);
      c.add(puff);
    }
    c.position.set(cx, cy, cz);
    c.scale.setScalar(sc);
    cloudGroup.add(c);
  }
  root.add(cloudGroup);

  return root;
}

function buildPropMesh(prop, isSuspect) {
  const cat = isSuspect && prop.diff ? prop.diff.category : null;
  const g = new THREE.Group();

  const color = cat === 'color' || cat === 'swapped' ? prop.colorB : cat === 'greyed' ? '#64748b' : prop.colorA;
  const opacity = cat === 'faded' ? 0.42 : 1;
  const omitTop = cat === 'missing';
  const addExtra = cat === 'extra' || cat === 'doubled';
  const countMod = cat === 'count' ? prop.count + 2 : prop.count;

  const baseMat = getMat(color, { opacity });
  const trimMat = getMat('#fef3c7', { opacity });
  const darkMat = getMat('#29211a', { opacity });
  const glowMat = getMat(cat === 'light' || cat === 'phase' ? '#334155' : '#fde047', {
    emissive: cat === 'light' || cat === 'phase' ? undefined : '#f59e0b',
    opacity,
  });

  switch (prop.kind) {
    case 'tower':
    case 'lighthouse': {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 1.45, 12), baseMat);
      body.position.y = 0.72;
      body.castShadow = true;
      g.add(body);
      if (!omitTop) {
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.55, 12), darkMat);
        cap.position.y = 1.65;
        cap.castShadow = true;
        g.add(cap);
      }
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), glowMat);
      lamp.position.set(0, 1.32, 0.24);
      g.add(lamp);
      break;
    }
    case 'house':
    case 'chalet': {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.68, 0.66), baseMat);
      box.position.y = 0.34;
      box.castShadow = true;
      g.add(box);
      if (!omitTop) {
        const roof = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.48, 4), darkMat);
        roof.position.y = 0.9;
        roof.rotation.y = Math.PI / 4;
        roof.castShadow = true;
        g.add(roof);
      }
      for (let i = 0; i < Math.min(countMod, 4); i++) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.05), glowMat);
        win.position.set(-0.2 + (i % 2) * 0.4, 0.24 + Math.floor(i / 2) * 0.24, 0.34);
        g.add(win);
      }
      break;
    }
    case 'windmill': {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 1.2, 8), trimMat);
      body.position.y = 0.6;
      body.castShadow = true;
      g.add(body);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.36, 8), baseMat);
      cap.position.y = 1.36;
      g.add(cap);
      if (!omitTop) {
        const hub = new THREE.Group();
        hub.name = 'windmillHub';
        hub.position.set(0, 1.0, 0.28);
        for (let i = 0; i < 4; i++) {
          const blade = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.72, 0.04), darkMat);
          blade.rotation.z = (i * Math.PI) / 2 + 0.35;
          hub.add(blade);
        }
        g.add(hub);
      }
      break;
    }
    case 'dome': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.55, 16), trimMat);
      base.position.y = 0.28;
      base.castShadow = true;
      g.add(base);
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        getMat('#d4a853', { metal: 0.7, rough: 0.3, opacity }),
      );
      dome.position.y = 0.55;
      g.add(dome);
      if (!omitTop) {
        const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.55, 10), baseMat);
        scope.position.set(0, 0.85, 0.28);
        scope.rotation.x = Math.PI / 3;
        g.add(scope);
      }
      break;
    }
    case 'balloon': {
      const env = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 14), baseMat);
      env.position.y = 1.15;
      env.scale.set(1, 1.2, 1);
      env.castShadow = true;
      g.add(env);
      if (!omitTop) {
        const basket = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.2), darkMat);
        basket.position.y = 0.45;
        g.add(basket);
      }
      break;
    }
    case 'tree':
    case 'mushroom': {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.52, 8), darkMat);
      trunk.position.y = 0.26;
      g.add(trunk);
      const foliage = new THREE.Mesh(
        prop.kind === 'mushroom' ? new THREE.SphereGeometry(0.36, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2) : new THREE.ConeGeometry(0.38, 0.85, 10),
        prop.kind === 'mushroom' ? baseMat : getMat('#15803d', { opacity }),
      );
      foliage.position.y = prop.kind === 'mushroom' ? 0.5 : 0.76;
      foliage.castShadow = true;
      g.add(foliage);
      break;
    }
    case 'boat': {
      const hull = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.22, 0.34), darkMat);
      hull.position.y = 0.11;
      hull.castShadow = true;
      g.add(hull);
      if (!omitTop) {
        const sail = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.72, 3), baseMat);
        sail.position.y = 0.58;
        g.add(sail);
      }
      break;
    }
    default: {
      // Crates / lantern / arch / well
      for (let i = 0; i < Math.min(countMod, 4); i++) {
        const crate = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), i % 2 === 0 ? baseMat : trimMat);
        crate.position.set((i % 2) * 0.26 - 0.13, 0.15 + Math.floor(i / 2) * 0.3, 0);
        crate.castShadow = true;
        g.add(crate);
      }
      if (!omitTop) {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), glowMat);
        bulb.position.y = 0.82;
        g.add(bulb);
      }
      break;
    }
  }

  if (addExtra) {
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.16),
      getMat('#fbbf24', { emissive: '#f59e0b' }),
    );
    orb.position.set(0.36, 0.95, 0.22);
    g.add(orb);
  }

  // Apply spatial transforms & mutations
  g.position.set(
    prop.x + (cat === 'moved' ? 0.42 : 0),
    prop.y + (cat === 'lifted' ? 0.42 : 0),
    prop.z,
  );
  g.rotation.y = prop.yaw + (cat === 'rotated' ? Math.PI : 0);
  if (cat === 'tilted') g.rotation.z = 0.38;
  if (cat === 'toppled') g.rotation.z = 1.25;

  const s = prop.scale * (cat === 'size' ? 1.32 : 1);
  g.scale.set(s, s * (cat === 'stretch' ? 1.42 : 1), s);
  g.userData.prop = prop;
  g.userData.kind = prop.kind;
  return g;
}
