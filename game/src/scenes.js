/**
 * Procedural 6-world diorama generator producing 48 deterministic twin-plate cases.
 * Plate coordinate space is 560 x 490 logical pixels.
 */

import { mulberry32, pick, randInt, randRange, shuffle } from './rng.js';
import { ACTS, forgerForCategory } from './differences.js';

export const PLATE_W = 560;
export const PLATE_H = 490;

const COLOR_PAIRS = [
  ['#e11d48', '#10b981'],
  ['#3b82f6', '#f59e0b'],
  ['#a855f7', '#06b6d4'],
  ['#f97316', '#8b5cf6'],
  ['#eab308', '#ec4899'],
  ['#14b8a6', '#f43f5e'],
];

const WORLD_PROPS = {
  horology: ['pocketWatch', 'gearCluster', 'pendulumClock', 'hourglass', 'oilVial', 'caliper', 'waxSeal', 'bellJar'],
  botanical: ['orchidPot', 'fernFrond', 'butterflyPin', 'terrarium', 'wateringCan', 'sundial', 'mushroom', 'waxSeal'],
  observatory: ['astrolabe', 'telescope', 'starChart', 'compassRose', 'lunarDial', 'sextant', 'orrery', 'waxSeal'],
  apothecary: ['alembic', 'crystalFlask', 'mortarPestle', 'herbBundle', 'runeScroll', 'candleStick', 'eyeJar', 'waxSeal'],
  bathysphere: ['porthole', 'jellyfish', 'coralBranch', 'divingHelm', 'pressureGauge', 'nautilus', 'treasureChest', 'waxSeal'],
  skyship: ['dirigible', 'propeller', 'barometer', 'signalFlag', 'turbine', 'anchorHook', 'cloudCompass', 'waxSeal'],
};

const PROP_LABELS = {
  pocketWatch: 'Pocket Watch',
  gearCluster: 'Brass Gearwork',
  pendulumClock: 'Mantel Clock',
  hourglass: 'Sandglass',
  oilVial: 'Lubricant Vial',
  caliper: 'Vernier Caliper',
  waxSeal: 'Archival Seal',
  bellJar: 'Escapement Dome',
  orchidPot: 'Rare Orchid',
  fernFrond: 'Pressed Fern',
  butterflyPin: 'Mounted Monarch',
  terrarium: 'Glass Terrarium',
  wateringCan: 'Copper Can',
  sundial: 'Garden Sundial',
  mushroom: 'Amanita Cluster',
  astrolabe: 'Brass Astrolabe',
  telescope: 'Refractor Scope',
  starChart: 'Constellation Map',
  compassRose: 'Mariner Compass',
  lunarDial: 'Lunar Phase Plate',
  sextant: 'Navigator Sextant',
  orrery: 'Planetary Orrery',
  alembic: 'Glass Alembic',
  crystalFlask: 'Elixir Flask',
  mortarPestle: 'Stone Mortar',
  herbBundle: 'Dried Botanicals',
  runeScroll: 'Cipher Scroll',
  candleStick: 'Tallow Taper',
  eyeJar: 'Specimen Jar',
  porthole: 'Brass Porthole',
  jellyfish: 'Moon Jelly',
  coralBranch: 'Reef Coral',
  divingHelm: 'Mark V Helmet',
  pressureGauge: 'Depth Gauge',
  nautilus: 'Nautilus Shell',
  treasureChest: 'Salvage Coffer',
  dirigible: 'Scout Airship',
  propeller: 'Twin-Blade Rotor',
  barometer: 'Storm Barometer',
  signalFlag: 'Pennant Rack',
  turbine: 'Aether Turbine',
  anchorHook: 'Mooring Grapnel',
  cloudCompass: 'Drift Indicator',
};

const DIFF_CATEGORIES = ['missing', 'extra', 'color', 'flip', 'count', 'shape'];

export function generateCase(actIndex, caseIndex) {
  const act = ACTS[actIndex % ACTS.length];
  const seed = ((actIndex + 1) * 7919 + (caseIndex + 1) * 104729) >>> 0;
  const rng = mulberry32(seed);

  const primaryForger = pick(rng, ['phantom', 'tinker', 'mimic']);
  const propPool = WORLD_PROPS[act.id] || WORLD_PROPS.horology;

  // 5 columns x 4 rows = 20 non-overlapping slots
  const cols = 5;
  const rows = 4;
  const marginX = 62;
  const marginY = 66;
  const stepX = (PLATE_W - marginX * 2) / (cols - 1);
  const stepY = (PLATE_H - marginY * 2) / (rows - 1);

  const slots = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      slots.push({
        x: marginX + c * stepX + randRange(rng, -8, 8),
        y: marginY + r * stepY + randRange(rng, -7, 7),
        row: r,
        col: c,
      });
    }
  }

  const slotOrder = shuffle(rng, slots);
  const propCount = Math.min(slots.length, 16 + Math.floor(actIndex / 2));
  const diffCount = Math.min(act.diffCount, propCount - 4);

  // Bias ~55% of differences toward primaryForger so Saboteur deduction is fair and rewarding
  const props = [];
  const differences = [];

  for (let i = 0; i < propCount; i++) {
    const slot = slotOrder[i];
    const kind = propPool[i % propPool.length];
    const pair = pick(rng, COLOR_PAIRS);
    const baseScale = randRange(rng, 0.88, 1.06);
    const baseCount = randInt(rng, 4, 6);
    const baseDir = rng() > 0.5 ? 1 : -1;
    const baseShape = rng() > 0.5 ? 0 : 1;

    let diff = null;
    if (i < diffCount) {
      let category;
      if (rng() < 0.58) {
        const cats = primaryForger === 'phantom'
          ? ['missing', 'extra']
          : primaryForger === 'tinker'
            ? ['flip', 'count']
            : ['color', 'shape'];
        category = pick(rng, cats);
      } else {
        category = pick(rng, DIFF_CATEGORIES);
      }

      const catVerb = {
        missing: 'Omission',
        extra: 'Phantom Detail',
        color: 'Pigment Shift',
        flip: 'Orientation Flip',
        count: 'Count Mismatch',
        shape: 'Motif Swap',
      }[category];

      diff = {
        id: `d-${actIndex}-${caseIndex}-${i}`,
        x: slot.x,
        y: slot.y,
        radius: 34,
        category,
        forger: forgerForCategory(category),
        label: `${PROP_LABELS[kind] || kind} · ${catVerb}`,
        found: false,
        foundAt: 0,
      };
      differences.push(diff);
    }

    props.push({
      kind,
      x: slot.x,
      y: slot.y,
      scale: baseScale,
      colorA: pair[0],
      colorB: pair[1],
      count: baseCount,
      dir: baseDir,
      shape: baseShape,
      seed: randInt(rng, 1, 99999),
      diff,
    });
  }

  // Sort top-to-bottom for clean painter's order
  props.sort((a, b) => a.y - b.y);

  return {
    actIndex,
    caseIndex,
    act,
    title: act.cases[caseIndex % act.cases.length],
    seed,
    primaryForger,
    timeLimit: act.timeLimit,
    props,
    differences,
  };
}

export function drawPlateScene(ctx, scene, isSuspect, animTime) {
  const { act, props } = scene;
  const pal = act.palette;

  // 1. Rich backdrop gradient
  const grad = ctx.createLinearGradient(0, 0, 0, PLATE_H);
  grad.addColorStop(0, pal.bgTop);
  grad.addColorStop(1, pal.bgBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, PLATE_W, PLATE_H);

  // 2. World-specific architectural framing & shelves
  drawWorldBackdrop(ctx, act, pal, animTime, scene.seed);

  // 3. Props in painter's order
  for (const prop of props) {
    drawProp(ctx, prop, isSuspect, pal, animTime);
  }
}

function drawWorldBackdrop(ctx, act, pal, animTime, seed) {
  ctx.save();
  // Warm top-down museum spotlight
  const spot = ctx.createRadialGradient(PLATE_W / 2, 70, 20, PLATE_W / 2, 230, 340);
  spot.addColorStop(0, 'rgba(255, 240, 200, 0.085)');
  spot.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, PLATE_W, PLATE_H);

  // Subtle archival alcove arch & blueprint lines
  ctx.strokeStyle = 'rgba(255, 245, 220, 0.055)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(PLATE_W / 2, 160, 210, Math.PI, 0);
  ctx.stroke();

  for (let x = 28; x < PLATE_W; x += 56) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, PLATE_H);
    ctx.stroke();
  }
  for (let y = 28; y < PLATE_H; y += 56) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(PLATE_W, y);
    ctx.stroke();
  }

  // Horizontal display shelves aligned under the 4 prop rows
  const shelfYs = [104, 220, 336, 452];
  for (const sy of shelfYs) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.fillRect(20, sy + 5, PLATE_W - 40, 9);
    ctx.fillStyle = pal.wood;
    ctx.fillRect(20, sy, PLATE_W - 40, 7);
    ctx.fillStyle = pal.trim;
    ctx.globalAlpha = 0.42;
    ctx.fillRect(20, sy, PLATE_W - 40, 1.5);
    // Brass shelf brackets
    ctx.fillRect(36, sy + 7, 6, 8);
    ctx.fillRect(PLATE_W - 42, sy + 7, 6, 8);
    ctx.globalAlpha = 1;
  }

  // Soft vignette
  const vig = ctx.createRadialGradient(PLATE_W / 2, PLATE_H / 2, 140, PLATE_W / 2, PLATE_H / 2, 390);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, PLATE_W, PLATE_H);

  // Subtle ambient motes (identical on both plates)
  const rng = mulberry32(seed ^ 0x9e3779b9);
  ctx.fillStyle = pal.glow;
  for (let i = 0; i < 18; i++) {
    const bx = rng() * PLATE_W;
    const by = rng() * PLATE_H;
    const r = 1 + rng() * 1.6;
    const drift = Math.sin(animTime * 0.9 + i) * 3;
    ctx.globalAlpha = 0.14 + 0.08 * Math.sin(animTime * 1.5 + i * 2);
    ctx.beginPath();
    ctx.arc(bx + drift, by, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawProp(ctx, prop, isSuspect, pal, animTime) {
  const cat = isSuspect && prop.diff ? prop.diff.category : null;
  const color = cat === 'color' ? prop.colorB : prop.colorA;
  const count = cat === 'count' ? prop.count + 2 : prop.count;
  const dir = cat === 'flip' ? -prop.dir : prop.dir;
  const shape = cat === 'shape' ? 1 - prop.shape : prop.shape;
  const omitDetail = cat === 'missing';
  const addExtra = cat === 'extra';

  ctx.save();
  ctx.translate(prop.x, prop.y);
  ctx.scale(prop.scale * dir, prop.scale);

  // Soft contact shadow on shelf
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 26, 26, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  switch (prop.kind) {
    case 'pocketWatch':
    case 'pendulumClock':
    case 'lunarDial':
      drawTimepiece(ctx, color, count, shape, omitDetail, animTime);
      break;
    case 'gearCluster':
    case 'astrolabe':
    case 'turbine':
      drawGearwork(ctx, color, count, shape, omitDetail, pal.trim);
      break;
    case 'oilVial':
    case 'alembic':
    case 'crystalFlask':
    case 'eyeJar':
    case 'bellJar':
      drawVessel(ctx, color, count, shape, omitDetail);
      break;
    case 'orchidPot':
    case 'fernFrond':
    case 'terrarium':
    case 'mushroom':
      drawBotanical(ctx, color, count, shape, omitDetail);
      break;
    case 'butterflyPin':
    case 'jellyfish':
    case 'nautilus':
    case 'coralBranch':
      drawBioSpecimen(ctx, color, count, shape, omitDetail);
      break;
    case 'telescope':
    case 'caliper':
    case 'sextant':
    case 'anchorHook':
    case 'wateringCan':
      drawInstrument(ctx, color, count, shape, omitDetail, pal.trim);
      break;
    case 'starChart':
    case 'compassRose':
    case 'sundial':
    case 'pressureGauge':
    case 'barometer':
    case 'cloudCompass':
      drawDial(ctx, color, count, shape, omitDetail, pal.trim);
      break;
    case 'dirigible':
    case 'propeller':
    case 'signalFlag':
    case 'divingHelm':
    case 'porthole':
      drawAeronautic(ctx, color, count, shape, omitDetail, pal.trim);
      break;
    default:
      drawCurio(ctx, color, count, shape, omitDetail, pal.trim);
      break;
  }

  // Extra phantom detail (always crisp & unmistakable on Suspect when category === 'extra')
  if (addExtra) {
    ctx.save();
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#1f160c';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(19, -18, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(17.5, -19.5, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawTimepiece(ctx, color, count, shape, omitDetail, animTime) {
  // Top fob ring
  ctx.strokeStyle = '#d4a853';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -28, 6, 0, Math.PI * 2);
  ctx.stroke();

  // Case
  ctx.fillStyle = '#292117';
  ctx.strokeStyle = '#d4a853';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Inner dial
  ctx.fillStyle = '#f4ead2';
  ctx.beginPath();
  ctx.arc(0, 0, 18.5, 0, Math.PI * 2);
  ctx.fill();

  // Hour ticks (count changes!)
  ctx.strokeStyle = '#3b2c1a';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 13.5, Math.sin(a) * 13.5);
    ctx.lineTo(Math.cos(a) * 17, Math.sin(a) * 17);
    ctx.stroke();
  }

  // Central gem / motif (shape changes)
  ctx.fillStyle = color;
  if (shape === 0) {
    ctx.beginPath();
    ctx.arc(0, 6, 4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(4.5, 6.5);
    ctx.lineTo(0, 11);
    ctx.lineTo(-4.5, 6.5);
    ctx.closePath();
    ctx.fill();
  }

  // Hands (minute hand omitted if omitDetail)
  ctx.strokeStyle = '#1e160e';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(9, -6);
  ctx.stroke();

  if (!omitDetail) {
    const secA = -Math.PI / 2 + Math.sin(animTime * 0.4) * 0.15;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(secA) * 13, Math.sin(secA) * 13);
    ctx.stroke();
  }
}

function drawGearwork(ctx, color, count, shape, omitDetail, trim) {
  const teeth = count + 3;
  ctx.fillStyle = color;
  ctx.strokeStyle = '#1c150c';
  ctx.lineWidth = 2;

  ctx.beginPath();
  for (let i = 0; i < teeth * 2; i++) {
    const r = i % 2 === 0 ? 25 : 19;
    const a = (i / (teeth * 2)) * Math.PI * 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner cutout
  ctx.fillStyle = '#18130e';
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.fill();

  // Center hub
  ctx.fillStyle = trim;
  if (shape === 0) {
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillRect(-5, -5, 10, 10);
  }

  if (!omitDetail) {
    ctx.fillStyle = '#f4ead2';
    ctx.beginPath();
    ctx.arc(14, -14, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function drawVessel(ctx, color, count, shape, omitDetail) {
  // Cork stopper
  if (!omitDetail) {
    ctx.fillStyle = '#b45309';
    ctx.strokeStyle = '#1c1208';
    ctx.lineWidth = 1.6;
    ctx.fillRect(-5, -28, 10, 8);
    ctx.strokeRect(-5, -28, 10, 8);
  }

  // Neck
  ctx.fillStyle = 'rgba(220, 240, 255, 0.22)';
  ctx.strokeStyle = 'rgba(244, 234, 210, 0.75)';
  ctx.lineWidth = 2;
  ctx.fillRect(-6, -20, 12, 10);
  ctx.strokeRect(-6, -20, 12, 10);

  // Body (round vs triangular)
  ctx.beginPath();
  if (shape === 0) {
    ctx.arc(0, 6, 19, 0, Math.PI * 2);
  } else {
    ctx.moveTo(-6, -10);
    ctx.lineTo(6, -10);
    ctx.lineTo(22, 22);
    ctx.lineTo(-22, 22);
    ctx.closePath();
  }
  ctx.fillStyle = 'rgba(220, 240, 255, 0.16)';
  ctx.fill();
  ctx.stroke();

  // Glowing liquid inside
  ctx.save();
  ctx.clip();
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.85;
  ctx.fillRect(-24, 3, 48, 26);

  // Bubbles (count)
  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha = 0.65;
  for (let i = 0; i < Math.min(count, 6); i++) {
    ctx.beginPath();
    ctx.arc(-10 + i * 4.5, 13 - (i % 2) * 5, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBotanical(ctx, color, count, shape, omitDetail) {
  // Terracotta / brass pot
  ctx.fillStyle = '#92400e';
  ctx.strokeStyle = '#1f1208';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-14, 4);
  ctx.lineTo(14, 4);
  ctx.lineTo(10, 24);
  ctx.lineTo(-10, 24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Stems & leaves
  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, 4);
  ctx.quadraticCurveTo(6, -8, 0, -20);
  ctx.stroke();

  if (!omitDetail) {
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.ellipse(-9, -4, 8, 4, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Petals / caps (count + color + shape)
  const petals = Math.min(count, 7);
  ctx.fillStyle = color;
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2;
    const px = Math.cos(a) * 10;
    const py = -18 + Math.sin(a) * 8;
    ctx.beginPath();
    if (shape === 0) {
      ctx.arc(px, py, 5, 0, Math.PI * 2);
    } else {
      ctx.ellipse(px, py, 6.5, 3.5, a, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(0, -18, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawBioSpecimen(ctx, color, count, shape, omitDetail) {
  // Wings or bells
  ctx.fillStyle = color;
  ctx.strokeStyle = '#1b140d';
  ctx.lineWidth = 2;

  if (shape === 0) {
    ctx.beginPath();
    ctx.ellipse(-12, -4, 13, 17, -0.35, 0, Math.PI * 2);
    ctx.ellipse(12, -4, 13, 17, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(22, -2);
    ctx.lineTo(12, 14);
    ctx.lineTo(-12, 14);
    ctx.lineTo(-22, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Spots (count)
  ctx.fillStyle = '#fef3c7';
  for (let i = 0; i < Math.min(count, 6); i++) {
    const side = i % 2 === 0 ? -1 : 1;
    ctx.beginPath();
    ctx.arc(side * (9 + (i % 3) * 3), -8 + Math.floor(i / 2) * 7, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Antennae / tail
  if (!omitDetail) {
    ctx.strokeStyle = '#f4ead2';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-2, -16);
    ctx.quadraticCurveTo(-8, -26, -12, -25);
    ctx.moveTo(2, -16);
    ctx.quadraticCurveTo(8, -26, 12, -25);
    ctx.stroke();
  }
}

function drawInstrument(ctx, color, count, shape, omitDetail, trim) {
  ctx.save();
  ctx.rotate(-0.4);
  // Barrel
  ctx.fillStyle = trim;
  ctx.strokeStyle = '#1c150c';
  ctx.lineWidth = 2;
  ctx.fillRect(-24, -7, 46, 14);
  ctx.strokeRect(-24, -7, 46, 14);

  // Colored grip band
  ctx.fillStyle = color;
  ctx.fillRect(-8, -7, 16, 14);

  // Brass rings (count)
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < Math.min(count, 5); i++) {
    const rx = -18 + i * 9;
    ctx.beginPath();
    ctx.moveTo(rx, -7);
    ctx.lineTo(rx, 7);
    ctx.stroke();
  }

  // Lens / tip
  if (!omitDetail) {
    ctx.fillStyle = shape === 0 ? '#38bdf8' : '#a7f3d0';
    ctx.beginPath();
    ctx.arc(24, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawDial(ctx, color, count, shape, omitDetail, trim) {
  ctx.fillStyle = '#181410';
  ctx.strokeStyle = trim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 23, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Star/compass points (count)
  ctx.fillStyle = color;
  const pts = Math.min(count, 8);
  for (let i = 0; i < pts; i++) {
    const a = (i / pts) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 18);
    ctx.lineTo(Math.cos(a + 0.25) * 6, Math.sin(a + 0.25) * 6);
    ctx.lineTo(Math.cos(a - 0.25) * 6, Math.sin(a - 0.25) * 6);
    ctx.closePath();
    ctx.fill();
  }

  // Center jewel
  ctx.fillStyle = '#fef3c7';
  if (shape === 0) {
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillRect(-4.5, -4.5, 9, 9);
  }

  // Needle
  if (!omitDetail) {
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-10, 10);
    ctx.lineTo(13, -13);
    ctx.stroke();
  }
}

function drawAeronautic(ctx, color, count, shape, omitDetail, trim) {
  // Hull / frame
  ctx.fillStyle = color;
  ctx.strokeStyle = '#1f160c';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  if (shape === 0) {
    ctx.ellipse(0, -4, 26, 14, 0, 0, Math.PI * 2);
  } else {
    ctx.roundRect(-24, -18, 48, 28, 6);
  }
  ctx.fill();
  ctx.stroke();

  // Portholes / rivets (count)
  ctx.fillStyle = '#fef3c7';
  const holes = Math.min(count, 6);
  for (let i = 0; i < holes; i++) {
    ctx.beginPath();
    ctx.arc(-15 + i * 6, -4, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Gondola / tail fin
  if (!omitDetail) {
    ctx.fillStyle = trim;
    ctx.fillRect(-10, 11, 20, 7);
    ctx.strokeRect(-10, 11, 20, 7);
  }
}

function drawCurio(ctx, color, count, shape, omitDetail, trim) {
  ctx.fillStyle = color;
  ctx.strokeStyle = '#1f160c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (shape === 0) {
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
  } else {
    ctx.moveTo(0, -22);
    ctx.lineTo(20, 0);
    ctx.lineTo(0, 22);
    ctx.lineTo(-20, 0);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();

  // Embossed rings / notches (count)
  ctx.strokeStyle = trim;
  ctx.lineWidth = 1.6;
  for (let i = 0; i < Math.min(count, 5); i++) {
    ctx.beginPath();
    ctx.arc(0, 0, 5 + i * 3, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (!omitDetail) {
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(0, -14, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}
