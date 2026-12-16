/**
 * Procedural Three.js miniature 3D diorama builder.
 * Constructs detailed tabletop villages, lighthouses, windmills, chalets, domes,
 * and semantic 3D mutations for twin-turntable inspection.
 */

import * as THREE from 'three';
import { buildWorldTerrain } from './terrain3d.js';
import { getProceduralTexture } from './textures3d.js';

const matCache = new Map();
const OUTLINE_MAT = new THREE.MeshBasicMaterial({ color: 0x16110c, side: THREE.BackSide });
OUTLINE_MAT.userData._cached = true;

function addToonOutline(group) {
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
    outline.scale.copy(m.scale).multiplyScalar(1.06);
    outline.userData._isOutline = true;
    m.parent.add(outline);
  }
}

function getMat(hex, opts = {}) {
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

  // Multi-tier sculpted terrain base & perimeter landmarks
  root.add(buildWorldTerrain(sceneData.act.id, sceneData.groundColor, getMat));

  // Signature 3D Chrono-Astrolabe centerpiece hovering over the diorama
  const astro = new THREE.Group();
  astro.name = 'chronoAstrolabe';
  astro.position.set(0, 2.65, 0);
  astro.scale.setScalar(0.85);
  const ringMat = getMat('#fbbf24', { emissive: '#b45309', metal: 0.85, rough: 0.2 });
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.035, 8, 28), ringMat);
  const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.03, 8, 24), ringMat);
  r2.rotation.x = Math.PI / 3;
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.18), getMat('#2dd4bf', { emissive: '#0d9488' }));
  astro.add(r1, r2, core);
  root.add(astro);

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

  // 3D Weather particles (snowflakes, fireflies, bubbles, or glowing embers)
  const weatherGroup = new THREE.Group();
  weatherGroup.name = 'weatherParticles';
  const wId = sceneData.act.id;
  const pCol = wId === 'alpine' ? '#ffffff' : wId === 'reef' ? '#bae6fd' : wId === 'mushroom' || wId === 'pagoda' ? '#fde047' : '#fb923c';
  const pMat = getMat(pCol, { emissive: wId === 'alpine' ? undefined : pCol, opacity: 0.85 });
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const rad = 0.8 + (i % 4) * 0.65;
    const speck = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), pMat);
    speck.position.set(Math.cos(a) * rad, 0.55 + (i % 5) * 0.42, Math.sin(a) * rad);
    weatherGroup.add(speck);
  }
  root.add(weatherGroup);

  return root;
}

function buildPropMesh(prop, isSuspect) {
  const cat = isSuspect && prop.diff ? prop.diff.category : null;
  const g = new THREE.Group();

  const isBlank = cat === 'blank';
  const isPattern = cat === 'pattern';
  const isShape = cat === 'shape';
  const color = isBlank
    ? '#e2e8f0'
    : cat === 'color' || cat === 'swapped'
      ? prop.colorB
      : cat === 'greyed'
        ? '#64748b'
        : prop.colorA;
  const opacity = cat === 'faded' ? 0.38 : 1;
  const omitTop = cat === 'missing';
  const addExtra = cat === 'extra' || cat === 'doubled';
  const countMod = cat === 'count' ? prop.count + 2 : prop.count;

  const baseMat = getMat(color, { opacity, tex: isPattern ? 'stripe' : '' });
  const trimMat = getMat(isBlank ? '#cbd5e1' : '#fef3c7', { opacity });
  const darkMat = getMat(isBlank ? '#94a3b8' : '#29211a', { opacity });
  const glowMat = getMat(
    cat === 'light' ? '#1e293b' : cat === 'phase' ? '#38bdf8' : '#fde047',
    {
      emissive: cat === 'light' ? undefined : cat === 'phase' ? '#0284c7' : '#f59e0b',
      opacity,
    },
  );

  switch (prop.kind) {
    case 'villager': {
      const coat = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 8), baseMat);
      coat.position.y = 0.21;
      coat.castShadow = true;
      g.add(coat);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), trimMat);
      head.position.y = 0.48;
      g.add(head);
      if (!omitTop) {
        const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.1, 8), darkMat);
        hat.position.y = 0.58;
        g.add(hat);
      }
      break;
    }
    case 'stall': {
      const counter = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.34, 0.42), getMat('#78350f', { opacity }));
      counter.position.y = 0.17;
      g.add(counter);
      for (const px of [-0.28, 0.28]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.56, 6), darkMat);
        pole.position.set(px, 0.45, -0.14);
        g.add(pole);
      }
      if (!omitTop) {
        for (let s = 0; s < 4; s++) {
          const stripe = new THREE.Mesh(
            new THREE.BoxGeometry(0.18, 0.06, 0.5),
            s % 2 === 0 ? baseMat : trimMat,
          );
          stripe.position.set(-0.27 + s * 0.18, 0.72, 0.02);
          stripe.rotation.x = 0.22;
          g.add(stripe);
        }
      }
      break;
    }
    case 'fence':
    case 'bench': {
      for (let p = 0; p < Math.min(countMod + 1, 4); p++) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.08), darkMat);
        post.position.set(-0.3 + p * 0.2, 0.16, 0);
        g.add(post);
      }
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.07, 0.12), baseMat);
      rail.position.y = 0.22;
      g.add(rail);
      break;
    }
    case 'pagoda': {
      for (let t = 0; t < 3; t++) {
        const tier = new THREE.Mesh(new THREE.BoxGeometry(0.68 - t * 0.14, 0.28, 0.68 - t * 0.14), baseMat);
        tier.position.y = 0.14 + t * 0.42;
        tier.castShadow = true;
        g.add(tier);
        if (!omitTop || t < 2) {
          const eave = new THREE.Mesh(new THREE.ConeGeometry(0.56 - t * 0.1, 0.2, 4), darkMat);
          eave.position.y = 0.36 + t * 0.42;
          eave.rotation.y = Math.PI / 4;
          g.add(eave);
        }
      }
      break;
    }
    case 'pyramid': {
      const pyr = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.15, 4), getMat('#e9c46a', { opacity }));
      pyr.position.y = 0.57;
      pyr.rotation.y = Math.PI / 4;
      pyr.castShadow = true;
      g.add(pyr);
      if (!omitTop) {
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.32, 4), glowMat);
        tip.position.y = 1.05;
        tip.rotation.y = Math.PI / 4;
        g.add(tip);
      }
      break;
    }
    case 'palm': {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.05, 8), darkMat);
      trunk.position.y = 0.52;
      trunk.rotation.z = 0.12;
      g.add(trunk);
      for (let f = 0; f < 5; f++) {
        const frond = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.65, 5), getMat('#2a9d8f', { opacity }));
        frond.position.set(Math.cos((f / 5) * Math.PI * 2) * 0.22, 1.02, Math.sin((f / 5) * Math.PI * 2) * 0.22);
        frond.rotation.z = Math.PI / 3;
        frond.rotation.y = (f / 5) * Math.PI * 2;
        g.add(frond);
      }
      break;
    }
    case 'coral': {
      for (let b = 0; b < Math.min(countMod + 1, 5); b++) {
        const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 0.75 + (b % 2) * 0.3, 8), baseMat);
        branch.position.set((b - 1.5) * 0.16, 0.42, (b % 2) * 0.14 - 0.07);
        branch.rotation.z = (b - 1.5) * 0.22;
        branch.castShadow = true;
        g.add(branch);
      }
      break;
    }
    case 'crystal': {
      for (let c = 0; c < 3; c++) {
        const spire = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.24 - c * 0.04),
          getMat(cat === 'color' ? prop.colorB : '#a855f7', { emissive: '#7e22ce', opacity }),
        );
        spire.scale.set(0.7, 2.2, 0.7);
        spire.position.set((c - 1) * 0.2, 0.45 + (c === 1 ? 0.22 : 0), 0);
        g.add(spire);
      }
      break;
    }
    case 'ferris': {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.22, 0.9, 6), darkMat);
      stand.position.y = 0.45;
      g.add(stand);
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.06, 8, 20), baseMat);
      wheel.position.y = 1.02;
      g.add(wheel);
      for (let c = 0; c < 6; c++) {
        const a = (c / 6) * Math.PI * 2;
        const car = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.14), glowMat);
        car.position.set(Math.cos(a) * 0.56, 1.02 + Math.sin(a) * 0.56, 0);
        g.add(car);
      }
      break;
    }
    case 'cauldron': {
      const pot = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.65), darkMat);
      pot.position.y = 0.36;
      g.add(pot);
      if (!omitTop) {
        const brew = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 14), getMat('#10b981', { emissive: '#059669' }));
        brew.position.y = 0.44;
        g.add(brew);
      }
      break;
    }
    case 'tower':
    case 'lighthouse': {
      // Striped red-and-white / terracotta-and-cream lighthouse with balcony & glass lantern
      const whiteMat = getMat('#f8fafc', { opacity });
      const stripeMat = getMat(cat === 'color' ? prop.colorB : '#e11d48', { opacity });
      const segs = [
        [0.38, 0.34, 0.42, 0.21, whiteMat],
        [0.34, 0.31, 0.38, 0.61, stripeMat],
        [0.31, 0.28, 0.38, 0.99, whiteMat],
      ];
      for (const [rt, rb, h, y, m] of segs) {
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(rb, rt, h, 14), m);
        cyl.position.y = y;
        cyl.castShadow = true;
        g.add(cyl);
      }
      const rail = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.03, 6, 16), darkMat);
      rail.rotation.x = Math.PI / 2;
      rail.position.y = 1.2;
      g.add(rail);
      if (!omitTop) {
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.44, 12), stripeMat);
        cap.position.y = 1.66;
        g.add(cap);
        const finial = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 6), getMat('#d4a853', { metal: 0.8, rough: 0.2 }));
        finial.position.y = 1.94;
        g.add(finial);
      }
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.24, 10), glowMat);
      lamp.position.y = 1.34;
      g.add(lamp);
      for (let s = 0; s < 4; s++) {
        const a = (s / 4) * Math.PI * 2;
        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.26, 4), darkMat);
        strut.position.set(Math.cos(a) * 0.18, 1.34, Math.sin(a) * 0.18);
        g.add(strut);
      }
      break;
    }
    case 'house':
    case 'chalet': {
      const brickTex = getProceduralTexture('brick', color);
      const wallMat = new THREE.MeshStandardMaterial({ color, map: brickTex, roughness: 0.72, transparent: opacity < 1, opacity });
      // Stone plinth + main walls + timber beams
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.12, 0.72), darkMat);
      plinth.position.y = 0.06;
      g.add(plinth);
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.62, 0.66), wallMat);
      box.position.y = 0.42;
      box.castShadow = true;
      g.add(box);
      if (!omitTop) {
        // Extruded pitched gable roof with overhanging eaves
        const roofShape = new THREE.Shape();
        roofShape.moveTo(-0.46, 0);
        roofShape.lineTo(0, 0.42);
        roofShape.lineTo(0.46, 0);
        roofShape.lineTo(0.38, -0.05);
        roofShape.lineTo(0, 0.32);
        roofShape.lineTo(-0.38, -0.05);
        roofShape.closePath();
        const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 0.78, bevelEnabled: false });
        roofGeo.translate(0, 0.72, -0.39);
        const roof = new THREE.Mesh(roofGeo, getMat('#b45309', { opacity }));
        roof.castShadow = true;
        g.add(roof);
        // Chimney + 3-puff rising smoke trail
        const chim = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 0.12), darkMat);
        chim.position.set(0.22, 1.0, 0.14);
        g.add(chim);
        for (const [py, pr] of [[1.22, 0.07], [1.34, 0.09], [1.47, 0.06]]) {
          const puff = new THREE.Mesh(new THREE.SphereGeometry(pr, 8, 8), getMat('#e2e8f0', { opacity: 0.65 }));
          puff.position.set(0.24, py, 0.14);
          g.add(puff);
        }
      }
      // Stone doorstep + framed windows
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.14), trimMat);
      step.position.set(0, 0.05, 0.4);
      g.add(step);
      for (let i = 0; i < Math.min(countMod, 4); i++) {
        const wx = -0.2 + (i % 2) * 0.4;
        const wy = 0.28 + Math.floor(i / 2) * 0.24;
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.21, 0.04), darkMat);
        frame.position.set(wx, wy, 0.33);
        g.add(frame);
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.17, 0.06), glowMat);
        win.position.set(wx, wy, 0.34);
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
      // Sculpted boat hull + mast + twin triangular sails
      const hullShape = new THREE.Shape();
      hullShape.moveTo(-0.42, 0.14);
      hullShape.lineTo(0.42, 0.14);
      hullShape.lineTo(0.26, -0.06);
      hullShape.lineTo(-0.28, -0.06);
      hullShape.closePath();
      const hullGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.28, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02 });
      hullGeo.translate(0, 0.08, -0.14);
      const hull = new THREE.Mesh(hullGeo, darkMat);
      hull.castShadow = true;
      g.add(hull);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.03, 0.24), getMat('#b45309', { opacity }));
      deck.position.y = 0.22;
      g.add(deck);
      const bowLamp = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), glowMat);
      bowLamp.position.set(0.38, 0.26, 0);
      g.add(bowLamp);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.88, 6), trimMat);
      mast.position.y = 0.56;
      g.add(mast);
      if (!omitTop) {
        const sailShape = new THREE.Shape();
        sailShape.moveTo(0.03, 0);
        sailShape.lineTo(0.36, 0);
        sailShape.lineTo(0.03, 0.68);
        sailShape.closePath();
        const sail = new THREE.Mesh(new THREE.ExtrudeGeometry(sailShape, { depth: 0.02, bevelEnabled: false }), baseMat);
        sail.position.y = 0.24;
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
    prop.x + (cat === 'moved' ? 0.44 : 0),
    prop.y + (cat === 'lifted' ? 0.44 : 0),
    prop.z,
  );
  g.rotation.y = prop.yaw + (cat === 'rotated' ? Math.PI : 0);
  if (cat === 'tilted') g.rotation.z = 0.4;
  if (cat === 'toppled') g.rotation.z = 1.25;

  const s = prop.scale * (cat === 'size' ? 1.38 : 1);
  g.scale.set(s, s * (cat === 'stretch' ? 1.44 : 1), s);
  if (cat !== 'faded') addToonOutline(g);
  g.userData.prop = prop;
  g.userData.kind = prop.kind;
  g.userData.diffId = prop.diff ? prop.diff.id : null;
  return g;
}
