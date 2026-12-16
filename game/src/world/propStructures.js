/**
 * Architectural 3D diorama prop builders (lighthouses, townhouses, windmills, domes, pagodas, pyramids).
 */

import * as THREE from 'three';
import { getMat } from './materials3d.js';
import { getProceduralTexture } from './textures3d.js';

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
    case 'tower':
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
      const brickTex = getProceduralTexture('brick', color);
      const wallMat = new THREE.MeshStandardMaterial({ color, map: brickTex, roughness: 0.72, transparent: opacity < 1, opacity });
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.12, 0.72), darkMat);
      plinth.position.y = 0.06;
      g.add(plinth);
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.62, 0.66), wallMat);
      box.position.y = 0.42;
      box.castShadow = true;
      g.add(box);
      if (!omitTop) {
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
        const chim = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 0.12), darkMat);
        chim.position.set(0.22, 1.0, 0.14);
        g.add(chim);
        for (const [py, pr] of [[1.22, 0.07], [1.34, 0.09], [1.47, 0.06]]) {
          const puff = new THREE.Mesh(new THREE.SphereGeometry(pr, 8, 8), getMat('#e2e8f0', { opacity: 0.65 }));
          puff.position.set(0.24, py, 0.14);
          g.add(puff);
        }
      }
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
