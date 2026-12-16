/**
 * Full-canvas continuous storybook diorama generator:
 * 6 richly illustrated worlds x 16 seeded paintings = 96 paintings, 768+ semantic differences.
 * Plate coordinate space is 560 x 490 logical pixels.
 */

import { mulberry32, pick, randInt, shuffle } from './rng.js';
import { ACTS, forgerForCategory } from './differences.js';

export const PLATE_W = 560;
export const PLATE_H = 490;

const HUE_PAIRS = [
  ['#e11d48', '#10b981'],
  ['#2563eb', '#f59e0b'],
  ['#9333ea', '#06b6d4'],
  ['#ea580c', '#8b5cf6'],
  ['#eab308', '#ec4899'],
  ['#0d9488', '#f43f5e'],
];

/**
 * Generates a deterministic painting with 10-12 curated environmental difference slots
 * woven directly into the architecture, sky, water, and foreground props.
 */
export function generateCase(actIndex, caseIndex) {
  const act = ACTS[actIndex % ACTS.length];
  const seed = ((actIndex + 1) * 7919 + (caseIndex + 1) * 104729) >>> 0;
  const rng = mulberry32(seed);
  const primaryForger = pick(rng, ['phantom', 'tinker', 'mimic']);

  const slots = getWorldSlots(act.id, rng);
  const chosen = shuffle(rng, slots).slice(0, Math.min(act.diffCount, slots.length));

  const differences = chosen.map((slot, i) => {
    const category = slot.category;
    return {
      id: `d-${actIndex}-${caseIndex}-${i}`,
      x: slot.x,
      y: slot.y,
      radius: 32,
      category,
      forger: forgerForCategory(category),
      label: slot.label,
      logText: slot.logText,
      slotId: slot.slotId,
      found: false,
      cleaned: false,
      foundAt: 0,
    };
  });

  // Map active mutations by slotId for O(1) lookup during rendering
  const diffBySlot = new Map();
  for (const d of differences) diffBySlot.set(d.slotId, d);

  return {
    actIndex,
    caseIndex,
    act,
    title: act.cases[caseIndex % act.cases.length],
    seed,
    primaryForger,
    timeLimit: act.timeLimit,
    palette: {
      skyTop: pick(rng, ['#16213e', '#1a1a2e', '#1e293b', '#2b1b3d']),
      skyBot: pick(rng, ['#c97b63', '#d97757', '#4a6fa5', '#b56576']),
      houseA: pick(rng, ['#c9644a', '#d48c46', '#5b8a72', '#6b7aa1']),
      houseB: pick(rng, ['#4a7c89', '#8e6c88', '#b88655', '#4f775d']),
      houseC: pick(rng, ['#d9a441', '#a65c6c', '#5a7d9a', '#8c6d46']),
      accent: pick(rng, HUE_PAIRS)[0],
      altAccent: pick(rng, HUE_PAIRS)[1],
      roofFlag: rng() > 0.5 ? 1 : -1,
      starCount: randInt(rng, 18, 30),
    },
    diffBySlot,
    differences,
  };
}

function getWorldSlots(worldId, rng) {
  if (worldId === 'horology') {
    return [
      { slotId: 'moon', x: 96, y: 74, category: 'shape', label: 'Crescent Moon · Phase', logText: "the moon's phase shifted" },
      { slotId: 'balloon', x: 245, y: 82, category: 'color', label: 'Sky Balloon · Pigment', logText: 'the hot-air balloon changed colour' },
      { slotId: 'cloud', x: 375, y: 92, category: 'missing', label: 'Drifting Cloud · Omission', logText: 'a drifting cloud vanished' },
      { slotId: 'clockHands', x: 185, y: 172, category: 'flip', label: 'Clocktower · Hands', logText: 'the clocktower hands reversed' },
      { slotId: 'weathervane', x: 325, y: 148, category: 'flip', label: 'Rooftop Vane · Flipped', logText: 'the weathervane turned around' },
      { slotId: 'windows', x: 118, y: 256, category: 'count', label: 'Harbor House · Windows', logText: 'lit attic windows: 3 → 2' },
      { slotId: 'lighthouse', x: 468, y: 218, category: 'color', label: 'Lighthouse · Stripes', logText: 'the lighthouse bands changed hue' },
      { slotId: 'roofCat', x: 266, y: 218, category: 'extra', label: 'Gable Roof · Extra Cat', logText: 'an extra ginger cat appeared' },
      { slotId: 'sailboat', x: 210, y: 348, category: 'flip', label: 'Harbor Sloop · Sail', logText: 'the sloop tacked the other way' },
      { slotId: 'pierLamp', x: 102, y: 404, category: 'missing', label: 'Pier Lantern · Light', logText: 'a pier lantern went dark' },
      { slotId: 'crates', x: 416, y: 428, category: 'count', label: 'Cargo Crates · Stack', logText: 'pier crates: 3 → 4' },
    ];
  }
  // Shared rich architectural slots adapted per world
  const base = [
    { slotId: 'skyOrb', x: 98, y: 76, category: 'shape', label: 'Celestial Orb · Phase', logText: 'the sky orb changed phase' },
    { slotId: 'skyBanner', x: 260, y: 84, category: 'color', label: 'Upper Canopy · Hue', logText: 'the upper canopy shifted hue' },
    { slotId: 'skyDetail', x: 420, y: 88, category: 'missing', label: 'High Perch · Omission', logText: 'a high detail slipped away' },
    { slotId: 'leftMid', x: 110, y: 205, category: 'count', label: 'Left Arch · Count', logText: 'ornaments changed count: 3 → 4' },
    { slotId: 'centerMid', x: 280, y: 198, category: 'flip', label: 'Centerpiece · Flipped', logText: 'the centerpiece turned around' },
    { slotId: 'rightMid', x: 450, y: 208, category: 'color', label: 'Right Vessel · Pigment', logText: 'the right vessel changed dye' },
    { slotId: 'benchLeft', x: 120, y: 332, category: 'extra', label: 'Foreground · Extra', logText: 'an extra curio appeared' },
    { slotId: 'benchCenter', x: 280, y: 335, category: 'shape', label: 'Tabletop · Motif', logText: 'the tabletop motif swapped' },
    { slotId: 'benchRight', x: 445, y: 330, category: 'missing', label: 'Corner Lamp · Light', logText: 'the corner light went out' },
    { slotId: 'floorLeft', x: 170, y: 430, category: 'flip', label: 'Lower Relic · Flipped', logText: 'the lower relic reversed' },
    { slotId: 'floorRight', x: 390, y: 430, category: 'count', label: 'Lower Stack · Count', logText: 'the lower stack changed count' },
  ];
  // Slight seeded jitter so each case feels distinct
  for (const s of base) {
    s.x += randInt(rng, -10, 10);
    s.y += randInt(rng, -6, 6);
  }
  return base;
}

export function drawPlateScene(ctx, scene, isSuspect, animTime) {
  const actId = scene.act.id;
  if (actId === 'horology') {
    drawHarborPainting(ctx, scene, isSuspect, animTime);
  } else {
    drawThemedDiorama(ctx, scene, isSuspect, animTime);
  }
}

function mutated(scene, isSuspect, slotId) {
  if (!isSuspect) return null;
  return scene.diffBySlot.get(slotId) || null;
}

/**
 * World I: Rich storybook Harborfront & Clocktower painting (14+ overlapping architectural layers).
 */
function drawHarborPainting(ctx, scene, isSuspect, animTime) {
  const pal = scene.palette;
  const rng = mulberry32(scene.seed ^ 0x517cc1b7);

  // 1. Twilight sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, 315);
  sky.addColorStop(0, pal.skyTop);
  sky.addColorStop(0.68, '#4d3b62');
  sky.addColorStop(1, pal.skyBot);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, PLATE_W, 315);

  // Twinkling stars
  ctx.fillStyle = '#fef3c7';
  for (let i = 0; i < pal.starCount; i++) {
    ctx.globalAlpha = 0.4 + 0.45 * Math.sin(animTime * 1.8 + i);
    ctx.beginPath();
    ctx.arc(rng() * PLATE_W, 14 + rng() * 145, 0.9 + rng() * 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // 2. Moon (slot: 'moon', shape: crescent vs full)
  const moonMut = mutated(scene, isSuspect, 'moon');
  ctx.save();
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(96, 74, 22, 0, Math.PI * 2);
  ctx.fill();
  if (!moonMut) {
    ctx.fillStyle = pal.skyTop;
    ctx.beginPath();
    ctx.arc(105, 69, 19, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 3. Hot-air balloon (slot: 'balloon', color)
  const balMut = mutated(scene, isSuspect, 'balloon');
  const balColor = balMut ? pal.altAccent : pal.accent;
  ctx.save();
  ctx.translate(245, 82);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-6, 12);
  ctx.lineTo(-4, 24);
  ctx.moveTo(6, 12);
  ctx.lineTo(4, 24);
  ctx.stroke();
  ctx.fillStyle = '#78350f';
  ctx.fillRect(-5, 24, 10, 7);
  ctx.fillStyle = balColor;
  ctx.strokeStyle = '#1e1b18';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.ellipse(0, 0, 6, 16.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 4. Drifting cloud (slot: 'cloud', missing)
  if (!mutated(scene, isSuspect, 'cloud')) {
    ctx.fillStyle = 'rgba(255, 245, 235, 0.85)';
    ctx.beginPath();
    ctx.arc(360, 96, 14, 0, Math.PI * 2);
    ctx.arc(378, 88, 18, 0, Math.PI * 2);
    ctx.arc(398, 95, 13, 0, Math.PI * 2);
    ctx.fill();
  }

  // 5. Harbor water + shimmer
  const sea = ctx.createLinearGradient(0, 305, 0, 395);
  sea.addColorStop(0, '#2a4a6e');
  sea.addColorStop(1, '#162940');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 305, PLATE_W, 90);
  ctx.fillStyle = 'rgba(254, 243, 199, 0.22)';
  for (let i = 0; i < 12; i++) {
    ctx.fillRect(30 + ((i * 47 + scene.seed) % 480), 322 + (i % 4) * 14, 24, 2);
  }

  // 6. Waterfront Buildings & Clocktower
  // Left townhouse (slot: 'windows', count 3 vs 2)
  drawTownhouse(ctx, 32, 205, 118, 105, pal.houseA, '#3d2c28', mutated(scene, isSuspect, 'windows') ? 2 : 3);
  // Center-left Clocktower (slot: 'clockHands', flip)
  ctx.fillStyle = '#8b5e3c';
  ctx.strokeStyle = '#1f160c';
  ctx.lineWidth = 2;
  ctx.fillRect(156, 136, 58, 174);
  ctx.strokeRect(156, 136, 58, 174);
  ctx.fillStyle = '#4a2e1f';
  ctx.beginPath();
  ctx.moveTo(150, 136);
  ctx.lineTo(185, 92);
  ctx.lineTo(220, 136);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(185, 172, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  const handDir = mutated(scene, isSuspect, 'clockHands') ? -1 : 1;
  ctx.strokeStyle = '#1e160e';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(185, 172);
  ctx.lineTo(185 + 11 * handDir, 165);
  ctx.moveTo(185, 172);
  ctx.lineTo(185, 158);
  ctx.stroke();

  // Middle townhouse + Gable Cat (slot: 'roofCat', extra)
  drawTownhouse(ctx, 220, 224, 96, 86, pal.houseB, '#2d3748', 2);
  if (mutated(scene, isSuspect, 'roofCat')) {
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(266, 218, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(260, 214);
    ctx.lineTo(262, 206);
    ctx.lineTo(266, 212);
    ctx.moveTo(272, 214);
    ctx.lineTo(270, 206);
    ctx.lineTo(266, 212);
    ctx.fill();
  }

  // Right townhouse + Weathervane (slot: 'weathervane', flip)
  drawTownhouse(ctx, 320, 198, 102, 112, pal.houseC, '#4a3228', 3);
  const vaneDir = mutated(scene, isSuspect, 'weathervane') ? -1 : 1;
  ctx.save();
  ctx.translate(325, 148);
  ctx.scale(vaneDir, 1);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, 16);
  ctx.lineTo(0, 0);
  ctx.moveTo(-12, 4);
  ctx.lineTo(14, 4);
  ctx.stroke();
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.moveTo(14, 4);
  ctx.lineTo(6, 0);
  ctx.lineTo(6, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 7. Striped Lighthouse (slot: 'lighthouse', color)
  const lhMut = mutated(scene, isSuspect, 'lighthouse');
  const lhStripe = lhMut ? pal.altAccent : '#e11d48';
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(452, 310);
  ctx.lineTo(458, 178);
  ctx.lineTo(478, 178);
  ctx.lineTo(484, 310);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = lhStripe;
  ctx.fillRect(456, 208, 24, 18);
  ctx.fillRect(454, 252, 28, 18);
  // Lantern room & light beam
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(458, 162, 20, 16);
  ctx.strokeRect(458, 162, 20, 16);
  ctx.fillStyle = 'rgba(254, 240, 138, 0.16)';
  ctx.beginPath();
  ctx.moveTo(458, 170);
  ctx.lineTo(350, 135);
  ctx.lineTo(350, 200);
  ctx.closePath();
  ctx.fill();

  // 8. Sailboat on water (slot: 'sailboat', flip)
  const sailDir = mutated(scene, isSuspect, 'sailboat') ? -1 : 1;
  ctx.save();
  ctx.translate(210, 348);
  ctx.scale(sailDir, 1);
  ctx.fillStyle = '#78350f';
  ctx.beginPath();
  ctx.moveTo(-24, 6);
  ctx.lineTo(24, 6);
  ctx.lineTo(16, 16);
  ctx.lineTo(-16, 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.lineTo(20, 2);
  ctx.lineTo(0, 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = pal.accent;
  ctx.beginPath();
  ctx.moveTo(-2, -22);
  ctx.lineTo(-16, 2);
  ctx.lineTo(-2, 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 9. Cobblestone Harbor Pier
  ctx.fillStyle = '#4b3d33';
  ctx.fillRect(0, 388, PLATE_W, 102);
  ctx.fillStyle = '#6b5748';
  ctx.fillRect(0, 388, PLATE_W, 10);

  // Pier Lamp (slot: 'pierLamp', missing glow)
  const lampOff = Boolean(mutated(scene, isSuspect, 'pierLamp'));
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(99, 396, 6, 48);
  ctx.fillStyle = lampOff ? '#475569' : '#fde047';
  ctx.beginPath();
  ctx.arc(102, 394, 9, 0, Math.PI * 2);
  ctx.fill();
  if (!lampOff) {
    ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
    ctx.beginPath();
    ctx.arc(102, 394, 24, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cargo Crates (slot: 'crates', count 3 vs 4)
  const crateCount = mutated(scene, isSuspect, 'crates') ? 4 : 3;
  for (let i = 0; i < crateCount; i++) {
    const cx = 382 + (i % 2) * 28 + Math.floor(i / 2) * 14;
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

function drawTownhouse(ctx, x, y, w, h, wallColor, roofColor, litCount) {
  ctx.fillStyle = wallColor;
  ctx.strokeStyle = '#1f160c';
  ctx.lineWidth = 2;
  ctx.fillRect(x, y, w, h);
  ctx.strokeRect(x, y, w, h);

  // Gable roof
  ctx.fillStyle = roofColor;
  ctx.beginPath();
  ctx.moveTo(x - 6, y);
  ctx.lineTo(x + w / 2, y - 34);
  ctx.lineTo(x + w + 6, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Windows
  const cols = 3;
  const rows = 2;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const wx = x + 14 + c * ((w - 28) / 2.2);
      const wy = y + 18 + r * 36;
      const isLit = r === 0 ? c < litCount : (c + r) % 2 === 0;
      ctx.fillStyle = isLit ? '#fde68a' : '#1e293b';
      ctx.fillRect(wx, wy, 16, 22);
      ctx.strokeRect(wx, wy, 16, 22);
    }
  }
}

/**
 * Worlds II-VI: Rich layered storybook dioramas tailored to each theme.
 */
function drawThemedDiorama(ctx, scene, isSuspect, animTime) {
  const { act, palette: pal } = scene;
  const rng = mulberry32(scene.seed ^ 0x9e3779b9);

  // Backdrop sky / wall
  const topGrad = ctx.createLinearGradient(0, 0, 0, 300);
  topGrad.addColorStop(0, act.palette.bgTop);
  topGrad.addColorStop(1, act.palette.bgBot);
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, PLATE_W, 300);

  // World-specific background architecture
  if (act.id === 'botanical') {
    const sky = ctx.createLinearGradient(0, 0, 0, 280);
    sky.addColorStop(0, '#38bdf8');
    sky.addColorStop(1, '#d8f3dc');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, PLATE_W, 280);
    ctx.strokeStyle = '#1b4332';
    ctx.lineWidth = 3;
    for (let x = 0; x <= PLATE_W; x += 93) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 280);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(280, 260, 240, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#2d6a4f';
    for (let x = 16; x < PLATE_W; x += 42) {
      ctx.beginPath();
      ctx.arc(x, 268, 28, Math.PI, 0);
      ctx.fill();
    }
  } else if (act.id === 'observatory') {
    ctx.fillStyle = '#fef3c7';
    for (let i = 0; i < 36; i++) {
      ctx.globalAlpha = 0.4 + 0.5 * Math.sin(animTime * 2 + i);
      ctx.beginPath();
      ctx.arc(rng() * PLATE_W, rng() * 250, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (act.id === 'bathysphere') {
    const sea = ctx.createLinearGradient(0, 0, 0, 330);
    sea.addColorStop(0, '#0ea5e9');
    sea.addColorStop(1, '#082f49');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, PLATE_W, 330);
  } else if (act.id === 'skyship') {
    const sky = ctx.createLinearGradient(0, 0, 0, 295);
    sky.addColorStop(0, '#312e81');
    sky.addColorStop(0.55, '#be185d');
    sky.addColorStop(1, '#fb923c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, PLATE_W, 295);
  }

  // Foreground terrace / table
  ctx.fillStyle = act.palette.wood;
  ctx.fillRect(0, 285, PLATE_W, 205);
  ctx.fillStyle = act.palette.trim;
  ctx.globalAlpha = 0.45;
  ctx.fillRect(0, 285, PLATE_W, 4);
  ctx.globalAlpha = 1;

  // Render the 11 curated diorama anchors with semantic mutations
  const slots = getWorldSlots(act.id, mulberry32(scene.seed));
  slots.forEach((slot, idx) => {
    const mut = mutated(scene, isSuspect, slot.slotId);
    const col = mut?.category === 'color' ? pal.altAccent : (idx % 2 === 0 ? pal.accent : act.palette.trim);
    const cnt = mut?.category === 'count' ? 4 : 3;
    const flip = mut?.category === 'flip' ? -1 : 1;
    const shp = mut?.category === 'shape' ? 1 : 0;
    const hide = mut?.category === 'missing';
    const extra = mut?.category === 'extra';

    ctx.save();
    ctx.translate(slot.x, slot.y);
    ctx.scale(flip, 1);

    if (idx < 3) {
      // Upper sky/arch elements
      ctx.fillStyle = col;
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (shp === 0) ctx.arc(0, 0, 20, 0, Math.PI * 2);
      else ctx.roundRect(-20, -16, 40, 32, 8);
      ctx.fill();
      ctx.stroke();
      if (!hide) {
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.arc(0, -18, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Mid/foreground pedestals, vessels, plants, and relics
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 26, 24, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = col;
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (shp === 0) ctx.roundRect(-18, -18, 36, 38, 6);
      else {
        ctx.moveTo(0, -22);
        ctx.lineTo(22, 18);
        ctx.lineTo(-22, 18);
        ctx.closePath();
      }
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fef3c7';
      for (let k = 0; k < cnt; k++) {
        ctx.beginPath();
        ctx.arc(-10 + k * 7, 0, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!hide) {
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(14, -14, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (extra) {
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(22, -16, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  });
}
