/**
 * Living, transport, and nature 3D diorama prop builders (boats, stalls, villagers, trees, crystals).
 */

import * as THREE from 'three';
import { getMat } from './materials3d.js';

export function buildDetailProp(g, prop, ctx) {
  const { cat, opacity, omitTop, countMod, baseMat, trimMat, darkMat, glowMat } = ctx;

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
    case 'tree': {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.14, 0.56, 8),
        getMat('#6b3f1d', { tex: 'wood', rough: 0.9, opacity }),
      );
      trunk.position.y = 0.28;
      trunk.castShadow = true;
      g.add(trunk);
      const overrideTint = cat === 'faded' || cat === 'blank' || cat === 'greyed' || cat === 'color' || cat === 'swapped';
      const shades = overrideTint ? [ctx.color] : ['#2e7d32', '#3d8b40', '#4f822b', '#5da657'];
      const puffs = [
        [0, 0.72, 0, 0.34],
        [-0.22, 0.62, 0.12, 0.25],
        [0.22, 0.64, -0.1, 0.24],
        [0.05, 0.94, 0.06, 0.24],
        [-0.12, 0.82, -0.16, 0.22],
      ];
      const countPuffs = omitTop ? 3 : puffs.length;
      for (let idx = 0; idx < countPuffs; idx++) {
        const [px, py, pz, r] = puffs[idx];
        const blob = new THREE.Mesh(
          new THREE.SphereGeometry(r, 10, 9),
          getMat(shades[idx % shades.length], { tex: 'foliage', rough: 0.94, bumpScale: 0.065, opacity }),
        );
        blob.position.set(px, py, pz);
        blob.castShadow = true;
        g.add(blob);
      }
      break;
    }
    case 'mushroom': {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.52, 8), trimMat);
      trunk.position.y = 0.26;
      g.add(trunk);
      const foliage = new THREE.Mesh(
        new THREE.SphereGeometry(0.36, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
        baseMat,
      );
      foliage.position.y = 0.5;
      foliage.castShadow = true;
      g.add(foliage);
      break;
    }
    case 'boat': {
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
}
