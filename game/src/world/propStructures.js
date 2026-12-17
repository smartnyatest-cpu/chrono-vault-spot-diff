/**
 * Architectural 3D diorama prop builders (lighthouses, townhouses, windmills, domes, pagodas, pyramids).
 */

import * as THREE from 'three';
import { getMat } from './materials3d.js';
import { getBumpTexture, getProceduralTexture } from './textures3d.js';

export function buildStructureProp(g, prop, ctx) {
  const { cat, color, opacity, omitTop, countMod, baseMat, trimMat, darkMat, glowMat } = ctx;

  switch (prop.kind) {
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
      return true;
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
      return true;
    }
    case 'tower': {
      // Dressed ashlar Stone & Brass Clocktower
      const wallTint = cat === 'blank' ? '#e2e8f0' : cat === 'faded' ? '#d9d2c5' : '#d6c7ae';
      const stoneMat = getMat(wallTint, { tex: 'stone', rough: 0.88, bumpScale: 0.055, opacity });
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.68), darkMat);
      plinth.position.y = 0.08;
      g.add(plinth);
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.18, 0.52), stoneMat);
      shaft.position.y = 0.72;
      shaft.castShadow = true;
      g.add(shaft);
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.06, 0.58), darkMat);
      cornice.position.y = 1.24;
      g.add(cornice);
      const belfry = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.09, 0.6), getMat('#d4a853', { metal: 0.55, rough: 0.35, opacity }));
      belfry.position.y = 1.32;
      g.add(belfry);

      // Brass-rimmed glowing clock faces on front & back
      for (const sz of [0.27, -0.27]) {
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 16), getMat('#d4a853', { metal: 0.75, rough: 0.25, opacity }));
        rim.rotation.x = Math.PI / 2;
        rim.position.set(0, 1.04, sz);
        const face = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.05, 16), glowMat);
        face.rotation.x = Math.PI / 2;
        face.position.set(0, 1.04, sz);
        const hand = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.11, 0.06), darkMat);
        hand.position.set(0.02, 1.07, sz);
        hand.rotation.z = cat === 'rotated' ? -0.9 : 0.45;
        g.add(rim, face, hand);
      }

      if (!omitTop) {
        const spireTint = cat === 'blank' ? '#cbd5e1' : cat === 'faded' ? '#cfc7b8' : cat === 'color' ? prop.colorB : '#3b4c63';
        const spireMat = getMat(spireTint, { tex: 'shingle', rough: 0.86, bumpScale: 0.05, opacity });
        const spire = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.64, 4), spireMat);
        spire.position.y = 1.68;
        spire.rotation.y = Math.PI / 4;
        spire.castShadow = true;
        g.add(spire);
        const finial = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), getMat('#fbbf24', { metal: 0.8, rough: 0.25, opacity }));
        finial.position.y = 2.02;
        g.add(finial);
      }
      return true;
    }
    case 'lighthouse': {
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
      return true;
    }
    case 'house':
    case 'chalet': {
      const wallMat = getMat(color, { tex: 'halfTimber', rough: 0.88, bumpScale: 0.05, opacity });
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.12, 0.74), getMat('#6f6254', { tex: 'cobble', rough: 0.9, opacity }));
      plinth.position.y = 0.06;
      g.add(plinth);
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.62, 0.66), wallMat);
      box.position.y = 0.42;
      box.castShadow = true;
      g.add(box);
      if (!omitTop) {
        // Triangular gable wall fill tucked inside the shingled roof slopes
        const gableShape = new THREE.Shape();
        gableShape.moveTo(-0.37, 0);
        gableShape.lineTo(0, 0.38);
        gableShape.lineTo(0.37, 0);
        gableShape.closePath();
        const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.64, bevelEnabled: false });
        gableGeo.translate(0, 0.72, -0.32);
        const gable = new THREE.Mesh(gableGeo, getMat(color, { rough: 0.88, opacity }));
        gable.castShadow = true;
        g.add(gable);

        // Two crisp BoxGeometry roof slopes (clean UVs -> sharp terracotta shingles + bumpMap)
        const roofHex = cat === 'blank' ? '#e2e8f0' : cat === 'faded' ? '#cfc7b8' : '#c4522d';
        const roofMat = getMat(roofHex, { tex: 'shingle', rough: 0.88, bumpScale: 0.06, opacity });
        const slopeGeo = new THREE.BoxGeometry(0.62, 0.065, 0.82);
        for (const side of [-1, 1]) {
          const slab = new THREE.Mesh(slopeGeo, roofMat);
          slab.position.set(side * 0.21, 0.92, 0);
          slab.rotation.z = -side * 0.77;
          slab.castShadow = true;
          g.add(slab);
        }

        // Ridge timber beam & bargeboard eave accents
        const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.075, 0.85), darkMat);
        ridge.position.set(0, 1.12, 0);
        g.add(ridge);

        const chim = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 0.12), getMat('#8c5340', { tex: 'brick', rough: 0.9, opacity }));
        chim.position.set(0.22, 1.0, 0.14);
        const chimCap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.16), darkMat);
        chimCap.position.set(0.22, 1.16, 0.14);
        g.add(chim, chimCap);
        for (const [py, pr] of [[1.25, 0.065], [1.37, 0.085], [1.49, 0.055]]) {
          const puff = new THREE.Mesh(new THREE.SphereGeometry(pr, 8, 8), getMat('#f8fafc', { opacity: 0.82 }));
          puff.position.set(0.24, py, 0.14);
          g.add(puff);
        }
      }
      // Front wooden door with frame & brass handle
      const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.32, 0.05), darkMat);
      doorFrame.position.set(0, 0.24, 0.33);
      g.add(doorFrame);
      const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.28, 0.06), getMat('#7c3f1c', { tex: 'wood', opacity }));
      doorPanel.position.set(0, 0.23, 0.34);
      g.add(doorPanel);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), getMat('#fbbf24', { metal: 0.8, rough: 0.25 }));
      knob.position.set(0.055, 0.22, 0.375);
      g.add(knob);

      const step = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.16), trimMat);
      step.position.set(0, 0.05, 0.4);
      g.add(step);
      const shutterMat = getMat(cat === 'blank' ? '#cbd5e1' : '#3d281a', { opacity });
      const boxMat = getMat(cat === 'blank' ? '#cbd5e1' : '#a84828', { opacity });
      for (let i = 0; i < Math.min(countMod, 4); i++) {
        const wx = -0.22 + (i % 2) * 0.44;
        const wy = 0.28 + Math.floor(i / 2) * 0.26;
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.21, 0.04), darkMat);
        frame.position.set(wx, wy, 0.33);
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.17, 0.055), glowMat);
        win.position.set(wx, wy, 0.34);
        const mulV = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.17, 0.065), darkMat);
        mulV.position.set(wx, wy, 0.345);
        const mulH = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.018, 0.065), darkMat);
        mulH.position.set(wx, wy, 0.345);
        // Outer shutter + terracotta flowerbox sill
        const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.20, 0.03), shutterMat);
        shutter.position.set(wx + (wx < 0 ? -0.105 : 0.105), wy, 0.34);
        const flowerBox = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.042, 0.06), boxMat);
        flowerBox.position.set(wx, wy - 0.115, 0.355);
        g.add(frame, win, mulV, mulH, shutter, flowerBox);
        if (cat !== 'blank') {
          for (const [fx, fcol] of [[-0.038, '#f43f5e'], [0.038, '#facc15']]) {
            const dot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), getMat(fcol));
            dot.position.set(wx + fx, wy - 0.088, 0.362);
            g.add(dot);
          }
        }
      }
      return true;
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
      return true;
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
      return true;
    }
    default:
      return false;
  }
}
