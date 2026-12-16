/**
 * 10-World x 12-Painting (120 paintings, 1,104+ differences) procedural storybook generator.
 * Every single world has its own bespoke multi-layer architectural/environmental illustration.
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
    { slotId: 'skyOrb', x: 90, y: 68, category: 'phase', label: 'Celestial Orb · Phase', logText: 'the sky orb changed phase' },
    { slotId: 'skyComet', x: 200, y: 58, category: 'missing', label: 'Sky Detail · Omission', logText: 'a sky detail vanished' },
    { slotId: 'skyBanner', x: 325, y: 74, category: 'color', label: 'Canopy · Pigment', logText: 'the upper banner changed colour' },
    { slotId: 'skyDetail', x: 455, y: 76, category: 'missing', label: 'High Perch · Omission', logText: 'a drifting cloud vanished' },
    { slotId: 'leftMid', x: 96, y: 204, category: 'count', label: 'Left Alcove · Count', logText: 'ornaments changed count: 3 → 4' },
    { slotId: 'centerMid', x: 280, y: 196, category: 'flip', label: 'Centerpiece · Flipped', logText: 'the centerpiece turned around' },
    { slotId: 'rightMid', x: 460, y: 204, category: 'color', label: 'Right Feature · Pigment', logText: 'the right feature changed hue' },
    { slotId: 'benchLeft', x: 112, y: 334, category: 'extra', label: 'Foreground · Extra', logText: 'an extra curio appeared' },
    { slotId: 'benchCenter', x: 280, y: 334, category: 'shape', label: 'Centerpiece · Motif', logText: 'the central motif swapped' },
    { slotId: 'benchRight', x: 448, y: 332, category: 'light', label: 'Lantern · Light', logText: 'the corner lantern went dark' },
    { slotId: 'floorLeft', x: 168, y: 426, category: 'flip', label: 'Lower Relic · Flipped', logText: 'the lower relic reversed' },
    { slotId: 'floorRight', x: 396, y: 426, category: 'count', label: 'Lower Stack · Count', logText: 'the lower stack changed count' },
  ];
  for (const s of base) {
    s.x += randInt(rng, -6, 6);
    s.y += randInt(rng, -4, 4);
  }
  return base;
}

function mut(scene, isSuspect, slotId) {
  return isSuspect ? scene.diffBySlot.get(slotId) || null : null;
}

export function drawPlateScene(ctx, scene, isSuspect, animTime) {
  const id = scene.act.id;
  if (id === 'harbor' || id === 'rooftops') {
    drawHarborAndRooftops(ctx, scene, isSuspect, animTime);
  } else {
    drawBespokeWorld(ctx, scene, isSuspect, animTime);
  }
}

function drawHarborAndRooftops(ctx, scene, isSuspect, animTime) {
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
  const bob = Math.sin(animTime * 1.4) * 2.5;
  ctx.save();
  ctx.translate(174, 72 + bob);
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
    drawFluffyCloud(ctx, 468 + Math.sin(animTime * 0.5) * 3, 72);
  }

  const sea = ctx.createLinearGradient(0, 305, 0, 392);
  sea.addColorStop(0, '#2a4a6e');
  sea.addColorStop(1, '#15273d');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 305, PLATE_W, 88);
  // Shimmering water reflections under buildings & lighthouse
  ctx.fillStyle = 'rgba(253, 224, 71, 0.14)';
  for (const rx of [40, 145, 225, 330, 425, 488]) {
    ctx.fillRect(rx, 310, 26, 4);
    ctx.fillRect(rx + 4, 320, 18, 3);
  }
  ctx.fillStyle = 'rgba(254, 243, 199, 0.22)';
  for (let i = 0; i < 16; i++) {
    ctx.fillRect(24 + ((i * 43 + scene.seed) % 500), 324 + (i % 4) * 14, 22, 2);
  }

  // Harbor bunting flags strung across the street
  ctx.save();
  ctx.strokeStyle = 'rgba(244, 234, 210, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(126, 218);
  ctx.quadraticCurveTo(210, 236, 290, 212);
  ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const fx = 140 + i * 22;
    const fy = 222 + Math.sin((i / 6) * Math.PI) * 8;
    ctx.fillStyle = ['#e11d48', '#fbbf24', '#38bdf8', '#10b981'][i % 4];
    ctx.beginPath();
    ctx.moveTo(fx - 4, fy);
    ctx.lineTo(fx + 4, fy);
    ctx.lineTo(fx, fy + 8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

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

  const boatBob = Math.sin(animTime * 2) * 1.5;
  drawSailboat(ctx, 156, 346 + boatBob, mut(scene, isSuspect, 'sailboatA') ? -1 : 1, pal.accent, 0.95);
  drawSailboat(ctx, 356, 348 - boatBob, -1, mut(scene, isSuspect, 'sailboatB') ? pal.altAccent : pal.accent, 0.85);

  ctx.fillStyle = '#4b3d33';
  ctx.fillRect(0, 388, PLATE_W, 102);
  ctx.fillStyle = '#6b5748';
  ctx.fillRect(0, 388, PLATE_W, 10);
  // Cobblestone courses
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.16)';
  ctx.lineWidth = 1;
  for (let py = 408; py < PLATE_H; py += 18) {
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(PLATE_W, py);
    ctx.stroke();
  }

  // Mooring bollards & rope along pier edge
  for (const bx of [36, 152, 274, 360, 512]) {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(bx - 4, 382, 8, 12);
    ctx.fillRect(bx - 6, 380, 12, 4);
  }

  // Harbor market stall with striped canopy
  ctx.fillStyle = '#5c3a21';
  ctx.fillRect(202, 422, 86, 38);
  ctx.fillStyle = '#9a6b3b';
  ctx.fillRect(206, 402, 5, 22);
  ctx.fillRect(279, 402, 5, 22);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#e11d48' : '#fef3c7';
    ctx.fillRect(198 + i * 15.5, 396, 15.5, 10);
  }

  // Wooden barrels + second pier lamp
  for (const [bx, by] of [[126, 434], [146, 438], [496, 434]]) {
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = '#1e160e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(bx, by, 9, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  const lampOn = !mut(scene, isSuspect, 'pierLamp');
  for (const lx of [86, 326]) {
    const isThisLit = lx === 86 ? lampOn : true;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(lx - 3, 396, 6, 48);
    ctx.fillStyle = isThisLit ? '#fde047' : '#475569';
    ctx.beginPath();
    ctx.arc(lx, 394, 8.5, 0, Math.PI * 2);
    ctx.fill();
    if (isThisLit) {
      ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
      ctx.beginPath();
      ctx.arc(lx, 394, 25, 0, Math.PI * 2);
      ctx.fill();
    }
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

/**
 * Renders Worlds III-X with unmistakable bespoke themes (Glasshouse, Night Market,
 * Winter Village, Coral Reef, Alchemist Sanctum, Skyport, Mushroom Hollow, Observatory).
 */
function drawBespokeWorld(ctx, scene, isSuspect, animTime) {
  const { act, palette: pal } = scene;
  const id = act.id;

  // Theme-specific sky & ground
  const themes = {
    glasshouse: { skyA: '#38bdf8', skyB: '#d8f3dc', ground: '#8c7258', mid: '#2d6a4f' },
    nightmarket: { skyA: '#1e1b4b', skyB: '#9d174d', ground: '#3b2c2a', mid: '#7c2d12' },
    winter: { skyA: '#1e3a5f', skyB: '#bae6fd', ground: '#e2e8f0', mid: '#cbd5e1' },
    reef: { skyA: '#0284c7', skyB: '#083344', ground: '#c2a878', mid: '#0e7490' },
    apothecary: { skyA: '#2e1065', skyB: '#581c87', ground: '#4a3525', mid: '#3b2147' },
    skyport: { skyA: '#312e81', skyB: '#fb923c', ground: '#4a3228', mid: '#6e4a3a' },
    mushroom: { skyA: '#064e3b', skyB: '#34d399', ground: '#3f6212', mid: '#14532d' },
    observatory: { skyA: '#090d24', skyB: '#1e293b', ground: '#273043', mid: '#1e293b' },
  };
  const t = themes[id] || themes.observatory;

  const sky = ctx.createLinearGradient(0, 0, 0, 310);
  sky.addColorStop(0, t.skyA);
  sky.addColorStop(1, t.skyB);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, PLATE_W, 310);

  // Stars / snow / bubbles
  ctx.fillStyle = id === 'winter' ? '#ffffff' : '#fef3c7';
  for (const s of scene.stars) {
    ctx.globalAlpha = s.a * (0.65 + 0.35 * Math.sin(animTime * 2));
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // World-specific mid-ground architecture
  if (id === 'glasshouse') {
    ctx.strokeStyle = '#1b4332';
    ctx.lineWidth = 3;
    for (let x = 0; x <= PLATE_W; x += 93) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 290);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(280, 270, 240, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#2d6a4f';
    for (let x = 20; x < PLATE_W; x += 44) {
      ctx.beginPath();
      ctx.arc(x, 292, 28, Math.PI, 0);
      ctx.fill();
    }
  } else if (id === 'nightmarket') {
    for (let x = 28; x < PLATE_W - 80; x += 130) {
      drawDetailedTownhouse(ctx, { x, y: 185, w: 110, h: 115, wall: '#7c2d12', roof: '#1e1b4b', litRows: 3, awningColor: '#e11d48' });
    }
    // Strung red paper lanterns
    for (let x = 45; x < PLATE_W - 20; x += 58) {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.ellipse(x, 128 + Math.sin(x) * 8, 9, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'winter') {
    for (let x = 24; x < PLATE_W - 60; x += 132) {
      drawDetailedTownhouse(ctx, { x, y: 196, w: 112, h: 106, wall: '#64748b', roof: '#f8fafc', litRows: 3, chimneySmoke: true });
    }
    // Pine trees
    for (const px of [158, 296, 434]) {
      ctx.fillStyle = '#14532d';
      ctx.beginPath();
      ctx.moveTo(px, 210);
      ctx.lineTo(px + 22, 298);
      ctx.lineTo(px - 22, 298);
      ctx.closePath();
      ctx.fill();
    }
  } else if (id === 'reef') {
    // Temple columns + coral silhouettes
    ctx.fillStyle = 'rgba(186, 230, 253, 0.22)';
    for (const cx of [70, 210, 350, 490]) {
      ctx.fillRect(cx - 10, 120, 20, 185);
    }
    ctx.fillStyle = '#f43f5e';
    for (const fx of [130, 280, 420]) {
      ctx.beginPath();
      ctx.arc(fx, 292, 26, Math.PI, 0);
      ctx.fill();
    }
  } else if (id === 'skyport') {
    // Moored dirigible in sky
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.ellipse(280, 118, 95, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#78350f';
    ctx.fillRect(245, 152, 70, 14);
  } else if (id === 'mushroom') {
    // Giant spotted toadstool houses
    for (const [mx, col] of [[115, '#e11d48'], [280, '#f59e0b'], [445, '#8b5cf6']]) {
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(mx - 20, 215, 40, 88);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(mx, 215, 46, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(mx - 18, 194, 7, 0, Math.PI * 2);
      ctx.arc(mx + 14, 188, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'observatory') {
    drawObservatoryDome(ctx, 180, 210, 1);
    drawObservatoryDome(ctx, 380, 210, -1);
  } else {
    // Apothecary shelves
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(30, 145, PLATE_W - 60, 10);
    ctx.fillRect(30, 225, PLATE_W - 60, 10);
  }

  // Ground / terrace with rich world-specific foreground structures
  ctx.fillStyle = t.ground;
  ctx.fillRect(0, 295, PLATE_W, 195);
  ctx.fillStyle = act.trim;
  ctx.globalAlpha = 0.4;
  ctx.fillRect(0, 295, PLATE_W, 4);
  ctx.globalAlpha = 1;

  // World-specific foreground landmarks (so every thumbnail in Gallery is packed!)
  if (id === 'glasshouse') {
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(225, 360, 110, 24);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(235, 354, 90, 8);
  } else if (id === 'winter') {
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.ellipse(280, 385, 115, 34, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'reef') {
    ctx.fillStyle = '#78350f';
    ctx.fillRect(240, 365, 80, 45);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(240, 382, 80, 6);
  } else if (id === 'apothecary') {
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(280, 385, 42, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#10b981';
    ctx.fillRect(244, 378, 72, 8);
  } else if (id === 'observatory') {
    ctx.strokeStyle = '#d4a853';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(280, 385, 58, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Curated interactive difference anchors
  const slots = getWorldSlots(id, mulberry32(scene.seed));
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
      drawMoon(ctx, 0, 0, shp === 1, t.skyA);
    } else if (idx < 4) {
      drawFluffyCloud(ctx, 0, 0, col);
      if (!hide) {
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.arc(0, -14, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = col;
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      if (shp === 0) ctx.arc(0, 0, 15, 0, Math.PI * 2);
      else ctx.roundRect(-15, -15, 30, 30, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fef3c7';
      for (let k = 0; k < cnt; k++) {
        ctx.beginPath();
        ctx.arc(-8 + k * 6, 0, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!hide) {
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(12, -12, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (extra) {
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(18, -14, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  });
}
