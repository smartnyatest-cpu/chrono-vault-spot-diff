/**
 * 10-World x 12-Painting (120 paintings, 1,080+ differences) procedural scene generator.
 */

import { mulberry32, pick, randInt, shuffle } from '../core/rng.js';
import { forgerForCategory, paintingTitle, WORLDS } from '../core/differences.js';
import {
  drawClockTower,
  drawDetailedTownhouse,
  drawFluffyCloud,
  drawLighthouse,
  drawMoon,
  drawObservatoryDome,
  drawRooftopCat,
  drawSailboat,
  drawSkyWithStarsAndComet,
  drawWaterTank,
} from './architecture.js';

export const PLATE_W = 560;
export const PLATE_H = 490;

const HUE_PAIRS = [
  ['#e11d48', '#10b981'],
  ['#2563eb', '#f59e0b'],
  ['#9333ea', '#06b6d4'],
  ['#ea580c', '#8b5cf6'],
  ['#eab308', '#ec4899'],
];

export function generateCase(worldIdx, caseIdx) {
  const world = WORLDS[worldIdx % WORLDS.length];
  const seed = ((worldIdx + 1) * 7919 + (caseIdx + 1) * 104729) >>> 0;
  const rng = mulberry32(seed);
  const primaryForger = pick(rng, ['phantom', 'tinker', 'mimic', 'eclipse']);

  const slots = getWorldSlots(world.id, rng);
  const chosen = shuffle(rng, slots).slice(0, Math.min(world.diffCount, slots.length));

  const differences = chosen.map((slot, i) => ({
    id: `d-${worldIdx}-${caseIdx}-${i}`,
    num: i + 1,
    x: slot.x,
    y: slot.y,
    radius: 31,
    category: slot.category,
    forger: forgerForCategory(slot.category),
    label: slot.label,
    logText: slot.logText,
    slotId: slot.slotId,
    found: false,
    cleaned: false,
    foundAt: 0,
  }));

  const diffBySlot = new Map();
  for (const d of differences) diffBySlot.set(d.slotId, d);

  const stars = [];
  for (let i = 0; i < 34; i++) {
    stars.push({
      x: rng() * PLATE_W,
      y: 12 + rng() * 145,
      r: 0.8 + rng() * 1.3,
      a: 0.35 + rng() * 0.55,
    });
  }

  return {
    actIndex: worldIdx,
    caseIndex: caseIdx,
    act: world,
    title: paintingTitle(worldIdx, caseIdx),
    seed,
    primaryForger,
    timeLimit: world.timeLimit,
    stars,
    palette: {
      skyTop: pick(rng, ['#131b3a', '#1a1638', '#152238', '#251738']),
      skyMid: pick(rng, ['#3c2f5c', '#2c3e66', '#4a325c', '#3b3b66']),
      skyBot: pick(rng, ['#c97b63', '#d9825b', '#6d7ea8', '#b8687a']),
      houseA: pick(rng, ['#c9644a', '#d48c46', '#5b8a72', '#6b7aa1']),
      houseB: pick(rng, ['#4a7c89', '#8e6c88', '#b88655', '#4f775d']),
      houseC: pick(rng, ['#d9a441', '#a65c6c', '#5a7d9a', '#8c6d46']),
      accent: pick(rng, HUE_PAIRS)[0],
      altAccent: pick(rng, HUE_PAIRS)[1],
    },
    diffBySlot,
    differences,
  };
}

function getWorldSlots(worldId, rng) {
  if (worldId === 'harbor' || worldId === 'rooftops') {
    return [
      { slotId: 'moon', x: 76, y: 68, category: 'phase', label: 'Moon · Phase', logText: "the moon's phase changed" },
      { slotId: 'constellation', x: 256, y: 44, category: 'missing', label: 'Constellation · Missing', logText: 'the star constellation faded' },
      { slotId: 'comet', x: 326, y: 74, category: 'missing', label: 'Comet · Omission', logText: 'the shooting comet vanished' },
      { slotId: 'balloon', x: 174, y: 72, category: 'color', label: 'Balloon · Pigment', logText: 'the hot-air balloon changed colour' },
      { slotId: 'cloud', x: 468, y: 72, category: 'missing', label: 'Cloud · Missing', logText: 'the drifting cloud vanished' },
      { slotId: 'waterTank', x: 64, y: 158, category: 'count', label: 'Water Tank · Hoops', logText: 'water tank hoops: 3 → 2' },
      { slotId: 'clockHands', x: 152, y: 172, category: 'flip', label: 'Clocktower · Hands', logText: 'the clock hands jumped' },
      { slotId: 'observatory', x: 320, y: 162, category: 'flip', label: 'Observatory · Dome', logText: 'the observatory dome turned' },
      { slotId: 'windows', x: 68, y: 244, category: 'count', label: 'House · Windows', logText: 'lit house windows: 3 → 2' },
      { slotId: 'dormer', x: 236, y: 202, category: 'shape', label: 'Attic · Window Shape', logText: 'the attic window changed shape' },
      { slotId: 'roofCat', x: 274, y: 190, category: 'extra', label: 'Roof · Extra Cat', logText: 'an extra ginger cat appeared' },
      { slotId: 'awning', x: 344, y: 282, category: 'color', label: 'Shop · Awning Hue', logText: 'the shop awning changed colour' },
      { slotId: 'lighthouse', x: 492, y: 214, category: 'color', label: 'Lighthouse · Bands', logText: 'the lighthouse bands changed hue' },
      { slotId: 'sailboatA', x: 156, y: 346, category: 'flip', label: 'Sloop · Tack', logText: 'the harbor sloop tacked around' },
      { slotId: 'sailboatB', x: 356, y: 348, category: 'color', label: 'Cutter · Sail', logText: 'the cutter jib changed colour' },
      { slotId: 'pierLamp', x: 86, y: 404, category: 'light', label: 'Pier Lamp · Light', logText: 'the pier lamp went dark' },
      { slotId: 'crates', x: 422, y: 428, category: 'count', label: 'Crates · Stack', logText: 'pier crates: 3 → 4' },
    ];
  }
  const base = [
    { slotId: 'skyOrb', x: 96, y: 72, category: 'phase', label: 'Celestial Orb · Phase', logText: 'the sky orb changed phase' },
    { slotId: 'skyComet', x: 185, y: 54, category: 'missing', label: 'Comet · Omission', logText: 'the shooting comet vanished' },
    { slotId: 'skyBanner', x: 280, y: 78, category: 'color', label: 'Canopy · Pigment', logText: 'the canopy shifted colour' },
    { slotId: 'skyDetail', x: 430, y: 82, category: 'missing', label: 'Sky Relic · Omission', logText: 'a high detail vanished' },
    { slotId: 'leftMid', x: 108, y: 204, category: 'count', label: 'Left Alcove · Count', logText: 'ornaments changed count: 3 → 4' },
    { slotId: 'centerMid', x: 280, y: 196, category: 'flip', label: 'Centerpiece · Flipped', logText: 'the centerpiece turned around' },
    { slotId: 'rightMid', x: 452, y: 204, category: 'color', label: 'Right Vessel · Pigment', logText: 'the right vessel changed dye' },
    { slotId: 'benchLeft', x: 118, y: 332, category: 'extra', label: 'Foreground · Extra', logText: 'an extra curio appeared' },
    { slotId: 'benchCenter', x: 280, y: 336, category: 'shape', label: 'Tabletop · Motif', logText: 'the tabletop motif swapped' },
    { slotId: 'benchRight', x: 446, y: 330, category: 'light', label: 'Corner Lamp · Light', logText: 'the corner lantern went out' },
    { slotId: 'floorLeft', x: 168, y: 430, category: 'flip', label: 'Lower Relic · Flipped', logText: 'the lower relic reversed' },
    { slotId: 'floorRight', x: 392, y: 430, category: 'count', label: 'Lower Stack · Count', logText: 'the lower stack changed count' },
  ];
  for (const s of base) {
    s.x += randInt(rng, -8, 8);
    s.y += randInt(rng, -5, 5);
  }
  return base;
}

function mut(scene, isSuspect, slotId) {
  return isSuspect ? scene.diffBySlot.get(slotId) || null : null;
}

export function drawPlateScene(ctx, scene, isSuspect, animTime) {
  if (scene.act.id === 'harbor' || scene.act.id === 'rooftops') {
    drawHarborAndRooftops(ctx, scene, isSuspect);
  } else {
    drawThemedWorld(ctx, scene, isSuspect, animTime);
  }
}

function drawHarborAndRooftops(ctx, scene, isSuspect) {
  const pal = scene.palette;
  drawSkyWithStarsAndComet(
    ctx,
    PLATE_W,
    315,
    pal.skyTop,
    pal.skyMid,
    pal.skyBot,
    scene.stars,
    !mut(scene, isSuspect, 'comet'),
    !mut(scene, isSuspect, 'constellation'),
  );

  drawMoon(ctx, 76, 68, Boolean(mut(scene, isSuspect, 'moon')), pal.skyTop);

  const balColor = mut(scene, isSuspect, 'balloon') ? pal.altAccent : pal.accent;
  ctx.save();
  ctx.translate(174, 72);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-6, 12);
  ctx.lineTo(-4, 23);
  ctx.moveTo(6, 12);
  ctx.lineTo(4, 23);
  ctx.stroke();
  ctx.fillStyle = '#78350f';
  ctx.fillRect(-5, 23, 10, 7);
  ctx.fillStyle = balColor;
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.ellipse(0, 0, 5, 14.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (!mut(scene, isSuspect, 'cloud')) {
    drawFluffyCloud(ctx, 468, 72);
  }

  // Harbor water
  const sea = ctx.createLinearGradient(0, 305, 0, 392);
  sea.addColorStop(0, '#2a4a6e');
  sea.addColorStop(1, '#15273d');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 305, PLATE_W, 88);
  ctx.fillStyle = 'rgba(254, 243, 199, 0.22)';
  for (let i = 0; i < 14; i++) {
    ctx.fillRect(24 + ((i * 43 + scene.seed) % 500), 320 + (i % 4) * 14, 22, 2);
  }

  // Dense overlapping skyline (zero gaps across 560px)
  drawObservatoryDome(ctx, 320, 174, mut(scene, isSuspect, 'observatory') ? -1 : 1);

  drawDetailedTownhouse(ctx, {
    x: 14,
    y: 204,
    w: 112,
    h: 106,
    wall: pal.houseA,
    roof: '#3d2c28',
    litRows: mut(scene, isSuspect, 'windows') ? 2 : 3,
    chimneySmoke: true,
    flowerBox: true,
  });
  drawWaterTank(ctx, 64, 158, mut(scene, isSuspect, 'waterTank') ? 2 : 3);

  drawClockTower(ctx, 152, 138, mut(scene, isSuspect, 'clockHands') ? -1 : 1);

  drawDetailedTownhouse(ctx, {
    x: 184,
    y: 222,
    w: 102,
    h: 88,
    wall: pal.houseB,
    roof: '#2d3748',
    litRows: 2,
    chimneySmoke: true,
    windowShape: mut(scene, isSuspect, 'dormer') ? 'round' : 'rect',
  });
  if (mut(scene, isSuspect, 'roofCat')) {
    drawRooftopCat(ctx, 274, 192);
  }

  drawDetailedTownhouse(ctx, {
    x: 290,
    y: 196,
    w: 108,
    h: 114,
    wall: pal.houseC,
    roof: '#4a3228',
    litRows: 3,
    chimneySmoke: false,
    awningColor: mut(scene, isSuspect, 'awning') ? pal.altAccent : pal.accent,
  });

  drawDetailedTownhouse(ctx, {
    x: 398,
    y: 214,
    w: 76,
    h: 96,
    wall: '#5b6d82',
    roof: '#2b3445',
    litRows: 2,
    chimneySmoke: true,
  });

  drawLighthouse(ctx, 492, 310, mut(scene, isSuspect, 'lighthouse') ? pal.altAccent : '#e11d48', true);

  drawSailboat(ctx, 156, 346, mut(scene, isSuspect, 'sailboatA') ? -1 : 1, pal.accent, 0.95);
  drawSailboat(ctx, 356, 348, -1, mut(scene, isSuspect, 'sailboatB') ? pal.altAccent : pal.accent, 0.85);

  ctx.fillStyle = '#4b3d33';
  ctx.fillRect(0, 388, PLATE_W, 102);
  ctx.fillStyle = '#6b5748';
  ctx.fillRect(0, 388, PLATE_W, 10);

  const lampOn = !mut(scene, isSuspect, 'pierLamp');
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(83, 396, 6, 48);
  ctx.fillStyle = lampOn ? '#fde047' : '#475569';
  ctx.beginPath();
  ctx.arc(86, 394, 8.5, 0, Math.PI * 2);
  ctx.fill();
  if (lampOn) {
    ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
    ctx.beginPath();
    ctx.arc(86, 394, 25, 0, Math.PI * 2);
    ctx.fill();
  }

  const crateN = mut(scene, isSuspect, 'crates') ? 4 : 3;
  for (let i = 0; i < crateN; i++) {
    const cx = 388 + (i % 2) * 28 + Math.floor(i / 2) * 14;
    const cy = 434 - Math.floor(i / 2) * 24;
    ctx.fillStyle = '#9a6b3b';
    ctx.strokeStyle = '#291a0d';
    ctx.lineWidth = 2;
    ctx.fillRect(cx, cy, 24, 22);
    ctx.strokeRect(cx, cy, 24, 22);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + 24, cy + 22);
    ctx.stroke();
  }
}

function drawThemedWorld(ctx, scene, isSuspect, animTime) {
  const { act, palette: pal } = scene;
  const topGrad = ctx.createLinearGradient(0, 0, 0, 300);
  topGrad.addColorStop(0, pal.skyTop);
  topGrad.addColorStop(1, pal.skyBot);
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, PLATE_W, 300);

  ctx.fillStyle = '#fef3c7';
  for (const s of scene.stars) {
    ctx.globalAlpha = s.a * (0.6 + 0.4 * Math.sin(animTime * 2));
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (act.id === 'glasshouse') {
    ctx.strokeStyle = '#1b4332';
    ctx.lineWidth = 3;
    for (let x = 0; x <= PLATE_W; x += 93) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 285);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(280, 260, 240, Math.PI, 0);
    ctx.stroke();
  }

  ctx.fillStyle = '#3b2c20';
  ctx.fillRect(0, 285, PLATE_W, 205);
  ctx.fillStyle = act.trim;
  ctx.globalAlpha = 0.4;
  ctx.fillRect(0, 285, PLATE_W, 4);
  ctx.globalAlpha = 1;

  const slots = getWorldSlots(act.id, mulberry32(scene.seed));
  slots.forEach((slot, idx) => {
    const m = mut(scene, isSuspect, slot.slotId);
    const col = m?.category === 'color' ? pal.altAccent : (idx % 2 === 0 ? pal.accent : act.trim);
    const cnt = m?.category === 'count' ? 4 : 3;
    const flip = m?.category === 'flip' ? -1 : 1;
    const shp = m?.category === 'shape' ? 1 : 0;
    const hide = m?.category === 'missing' || m?.category === 'light';
    const extra = m?.category === 'extra';

    ctx.save();
    ctx.translate(slot.x, slot.y);
    ctx.scale(flip, 1);

    if (idx === 0) {
      drawMoon(ctx, 0, 0, shp === 1, pal.skyTop);
    } else if (idx < 4) {
      drawFluffyCloud(ctx, 0, 0, col);
      if (!hide) {
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.arc(0, -14, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (idx < 7) {
      ctx.fillStyle = col;
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 4, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(-5, -24, 10, 10);
      ctx.strokeRect(-5, -24, 10, 10);
      for (let k = 0; k < cnt; k++) {
        ctx.beginPath();
        ctx.arc(-8 + k * 6, 4, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = '#78350f';
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-13, 4);
      ctx.lineTo(13, 4);
      ctx.lineTo(9, 24);
      ctx.lineTo(-9, 24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = col;
      for (let k = 0; k < cnt + 1; k++) {
        const a = (k / (cnt + 1)) * Math.PI * 2;
        ctx.beginPath();
        if (shp === 0) ctx.arc(Math.cos(a) * 10, -10 + Math.sin(a) * 8, 5, 0, Math.PI * 2);
        else ctx.ellipse(Math.cos(a) * 10, -10 + Math.sin(a) * 8, 6.5, 3.5, a, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!hide) {
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.arc(0, -10, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (extra) {
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(20, -16, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  });
}
