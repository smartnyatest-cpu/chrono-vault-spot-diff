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
    new THREE.CylinderGeometry(3.48, 3.68, 0.38, 48),
    getMat('#4a2c18', { rough: 0.45, metal: 0.15 }),
  );
  plinth.position.y = -0.24;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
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
  astro.position.set(0, 2.55, 0);
  astro.scale.setScalar(0.62);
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
  const isFaded = cat === 'faded';
  const isPattern = cat === 'pattern';
  const color = isBlank ? '#e2e8f0'
    : isFaded ? '#d9d2c5'
    : cat === 'color' || cat === 'swapped' ? prop.colorB
    : cat === 'greyed' ? '#64748b'
    : prop.colorA;
  const opacity = 1;

  const ctx = {
    cat,
    color,
    opacity,
    omitTop: cat === 'missing',
    countMod: cat === 'count' ? prop.count + 2 : prop.count,
    baseMat: getMat(color, { opacity, rough: isFaded ? 0.94 : undefined, tex: isPattern ? 'stripe' : '' }),
    trimMat: getMat(isBlank ? '#cbd5e1' : isFaded ? '#d6cfc2' : '#fef3c7', { opacity, rough: isFaded ? 0.94 : undefined }),
    darkMat: getMat(isBlank ? '#94a3b8' : isFaded ? '#7d7468' : '#29211a', { opacity, rough: isFaded ? 0.94 : undefined }),
    glowMat: getMat(
      cat === 'light' ? '#1e293b' : cat === 'phase' ? '#38bdf8' : isFaded ? '#e5dec9' : '#fde047',
      { emissive: cat === 'light' || isFaded ? undefined : cat === 'phase' ? '#0284c7' : '#f59e0b', opacity },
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
