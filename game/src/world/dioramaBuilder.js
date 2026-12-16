/**
 * Procedural Three.js miniature 3D diorama assembler.
 * Combines turntable plinth, sculpted world terrain, Chrono-Astrolabe, weather, and toon-outlined props.
 */

import * as THREE from 'three';
import { disposeGroup, getMat } from './materials3d.js';
import { buildDetailProp } from './propDetails.js';
import { buildStructureProp } from './propStructures.js';
import { addToonOutline } from './storybookOutlines.js';
import { buildWorldTerrain } from './terrain3d.js';
import { buildWorldDecorations } from './worldDecorations.js';

export { disposeGroup };

export function buildDioramaGroup(sceneData, isSuspect) {
  const root = new THREE.Group();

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

  root.add(buildWorldTerrain(sceneData.act.id, sceneData.groundColor, getMat));
  root.add(buildWorldDecorations(sceneData));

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

  for (const prop of sceneData.props) {
    root.add(buildPropMesh(prop, isSuspect));
  }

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
  const color = isBlank ? '#e2e8f0' : cat === 'color' || cat === 'swapped' ? prop.colorB : cat === 'greyed' ? '#64748b' : prop.colorA;
  const opacity = cat === 'faded' ? 0.38 : 1;

  const ctx = {
    cat,
    color,
    opacity,
    omitTop: cat === 'missing',
    countMod: cat === 'count' ? prop.count + 2 : prop.count,
    baseMat: getMat(color, { opacity, tex: isPattern ? 'stripe' : '' }),
    trimMat: getMat(isBlank ? '#cbd5e1' : '#fef3c7', { opacity }),
    darkMat: getMat(isBlank ? '#94a3b8' : '#29211a', { opacity }),
    glowMat: getMat(
      cat === 'light' ? '#1e293b' : cat === 'phase' ? '#38bdf8' : '#fde047',
      { emissive: cat === 'light' ? undefined : cat === 'phase' ? '#0284c7' : '#f59e0b', opacity },
    ),
  };

  if (!buildStructureProp(g, prop, ctx)) {
    buildDetailProp(g, prop, ctx);
  }

  if (cat === 'extra' || cat === 'doubled') {
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), getMat('#fbbf24', { emissive: '#f59e0b' }));
    orb.position.set(0.36, 0.95, 0.22);
    g.add(orb);
  }

  g.position.set(prop.x + (cat === 'moved' ? 0.44 : 0), prop.y + (cat === 'lifted' ? 0.44 : 0), prop.z);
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
