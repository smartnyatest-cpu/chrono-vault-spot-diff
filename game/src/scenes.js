/**
 * Full-canvas procedural storybook diorama generator:
 * 6 distinct illustrated worlds x 8 seeded cases = 48 scenes with 384+ differences.
 * Plate coordinate space is 560 x 490 logical pixels.
 */

import { mulberry32, pick, randInt, randRange, shuffle } from './rng.js';
import { ACTS, forgerForCategory } from './differences.js';

export const PLATE_W = 560;
export const PLATE_H = 490;

const COLOR_PAIRS = [
  ['#e11d48', '#10b981'],
  ['#2563eb', '#f59e0b'],
  ['#9333ea', '#06b6d4'],
  ['#ea580c', '#8b5cf6'],
  ['#eab308', '#ec4899'],
  ['#0d9488', '#f43f5e'],
];

const DIFF_CATEGORIES = ['missing', 'extra', 'color', 'flip', 'count', 'shape'];

// Curated spatial anchors per world so every prop sits naturally in the scene
const WORLD_ANCHORS = {
  horology: [
    { x: 112, y: 120, kind: 'wallClock', label: 'Grand Wall Clock' },
    { x: 280, y: 112, kind: 'moonSky', label: 'Window Moon' },
    { x: 448, y: 118, kind: 'pendulumClock', label: 'Mantel Timepiece' },
    { x: 94, y: 235, kind: 'gearCluster', label: 'Wall Gearwork' },
    { x: 205, y: 245, kind: 'blueprint', label: 'Drafting Blueprint' },
    { x: 355, y: 240, kind: 'lamp', label: 'Brass Desk Lamp' },
    { x: 468, y: 238, kind: 'birdCage', label: 'Automaton Cage' },
    { x: 86, y: 348, kind: 'bookStack', label: 'Horology Tomes' },
    { x: 196, y: 342, kind: 'pocketWatch', label: 'Pocket Chronometer' },
    { x: 306, y: 346, kind: 'hourglass', label: 'Brass Sandglass' },
    { x: 410, y: 345, kind: 'oilVial', label: 'Lubricant Flask' },
    { x: 495, y: 350, kind: 'caliper', label: 'Vernier Caliper' },
    { x: 140, y: 432, kind: 'waxSeal', label: 'Archival Seal' },
    { x: 280, y: 428, kind: 'bellJar', label: 'Escapement Dome' },
    { x: 425, y: 432, kind: 'compassRose', label: 'Drafting Compass' },
  ],
  botanical: [
    { x: 120, y: 92, kind: 'cloud', label: 'Glasshouse Cloud' },
    { x: 280, y: 84, kind: 'sunDisk', label: 'Conservatory Sun' },
    { x: 438, y: 95, kind: 'hangingFern', label: 'Hanging Basket' },
    { x: 96, y: 205, kind: 'butterflyPin', label: 'Monarch Butterfly' },
    { x: 215, y: 210, kind: 'orchidPot', label: 'Crown Orchid' },
    { x: 345, y: 208, kind: 'terrarium', label: 'Glass Terrarium' },
    { x: 465, y: 204, kind: 'bird', label: 'Glasshouse Finch' },
    { x: 88, y: 326, kind: 'wateringCan', label: 'Copper Watering Can' },
    { x: 200, y: 325, kind: 'mushroom', label: 'Amanita Cluster' },
    { x: 315, y: 324, kind: 'sundial', label: 'Stone Sundial' },
    { x: 425, y: 326, kind: 'orchidPot', label: 'Lotus Planter' },
    { x: 495, y: 332, kind: 'lantern', label: 'Iron Lantern' },
    { x: 145, y: 432, kind: 'fernFrond', label: 'Pressed Fern' },
    { x: 285, y: 430, kind: 'flowerBed', label: 'Tulip Border' },
    { x: 430, y: 432, kind: 'waxSeal', label: 'Botanical Tag' },
  ],
  observatory: [
    { x: 110, y: 88, kind: 'moonSky', label: 'Crescent Moon' },
    { x: 280, y: 92, kind: 'planet', label: 'Ringed Planet' },
    { x: 448, y: 90, kind: 'starCluster', label: 'Constellation' },
    { x: 100, y: 205, kind: 'starChart', label: 'Celestial Map' },
    { x: 225, y: 212, kind: 'orrery', label: 'Brass Orrery' },
    { x: 350, y: 205, kind: 'astrolabe', label: 'Mariner Astrolabe' },
    { x: 465, y: 212, kind: 'lantern', label: 'Dome Lantern' },
    { x: 96, y: 336, kind: 'telescope', label: 'Refractor Scope' },
    { x: 215, y: 338, kind: 'globe', label: 'Armillary Globe' },
    { x: 335, y: 340, kind: 'compassRose', label: 'Azimuth Compass' },
    { x: 455, y: 338, kind: 'sextant', label: 'Navigator Sextant' },
    { x: 145, y: 432, kind: 'bookStack', label: 'Star Ephemeris' },
    { x: 285, y: 430, kind: 'lunarDial', label: 'Lunar Phase Dial' },
    { x: 425, y: 432, kind: 'waxSeal', label: 'Observatory Seal' },
  ],
  apothecary: [
    { x: 115, y: 112, kind: 'candleStick', label: 'Wall Sconce' },
    { x: 280, y: 105, kind: 'runeWindow', label: 'Stained Lancet' },
    { x: 445, y: 112, kind: 'herbBundle', label: 'Dried Herbs' },
    { x: 90, y: 225, kind: 'crystalFlask', label: 'Ruby Elixir' },
    { x: 196, y: 225, kind: 'eyeJar', label: 'Specimen Jar' },
    { x: 308, y: 225, kind: 'alembic', label: 'Glass Alembic' },
    { x: 416, y: 225, kind: 'crystalFlask', label: 'Cobalt Tincture' },
    { x: 492, y: 228, kind: 'owl', label: 'Perched Owl' },
    { x: 105, y: 346, kind: 'bookStack', label: 'Grimoire Stack' },
    { x: 220, y: 344, kind: 'mortarPestle', label: 'Stone Mortar' },
    { x: 340, y: 344, kind: 'cauldron', label: 'Copper Crucible' },
    { x: 455, y: 344, kind: 'scales', label: 'Apothecary Scales' },
    { x: 150, y: 432, kind: 'runeScroll', label: 'Cipher Scroll' },
    { x: 285, y: 432, kind: 'mushroom', label: 'Spore Cap' },
    { x: 425, y: 432, kind: 'waxSeal', label: 'Alchemist Seal' },
  ],
  bathysphere: [
    { x: 115, y: 90, kind: 'jellyfish', label: 'Moon Jellyfish' },
    { x: 280, y: 88, kind: 'fishSchool', label: 'Reef Fish' },
    { x: 445, y: 92, kind: 'jellyfish', label: 'Abyssal Jelly' },
    { x: 96, y: 210, kind: 'porthole', label: 'Brass Porthole' },
    { x: 220, y: 212, kind: 'anchorHook', label: 'Sunken Anchor' },
    { x: 345, y: 212, kind: 'pressureGauge', label: 'Depth Gauge' },
    { x: 465, y: 208, kind: 'fish', label: 'Lantern Fish' },
    { x: 92, y: 340, kind: 'coralBranch', label: 'Staghorn Coral' },
    { x: 208, y: 342, kind: 'divingHelm', label: 'Mark V Helmet' },
    { x: 332, y: 344, kind: 'treasureChest', label: 'Salvage Coffer' },
    { x: 455, y: 340, kind: 'coralBranch', label: 'Fan Coral' },
    { x: 148, y: 432, kind: 'nautilus', label: 'Nautilus Shell' },
    { x: 285, y: 432, kind: 'pearlClam', label: 'Giant Clam' },
    { x: 425, y: 432, kind: 'waxSeal', label: 'Bathysphere Tag' },
  ],
  skyship: [
    { x: 112, y: 86, kind: 'cloud', label: 'Cumulus Bank' },
    { x: 280, y: 92, kind: 'dirigible', label: 'Distant Airship' },
    { x: 448, y: 88, kind: 'balloon', label: 'Scout Balloon' },
    { x: 100, y: 205, kind: 'signalFlag', label: 'Signal Pennants' },
    { x: 225, y: 208, kind: 'propeller', label: 'Twin Propeller' },
    { x: 350, y: 206, kind: 'barometer', label: 'Storm Barometer' },
    { x: 465, y: 208, kind: 'cloudCompass', label: 'Drift Dial' },
    { x: 96, y: 340, kind: 'turbine', label: 'Aether Turbine' },
    { x: 215, y: 340, kind: 'anchorHook', label: 'Mooring Grapnel' },
    { x: 335, y: 342, kind: 'gearCluster', label: 'Winch Gearwork' },
    { x: 455, y: 340, kind: 'lantern', label: 'Beacon Lamp' },
    { x: 145, y: 432, kind: 'blueprint', label: 'Hull Schematic' },
    { x: 285, y: 432, kind: 'crate', label: 'Cargo Crate' },
    { x: 425, y: 432, kind: 'waxSeal', label: 'Hangar Seal' },
  ],
};

export function generateCase(actIndex, caseIndex) {
  const act = ACTS[actIndex % ACTS.length];
  const seed = ((actIndex + 1) * 7919 + (caseIndex + 1) * 104729) >>> 0;
  const rng = mulberry32(seed);

  const primaryForger = pick(rng, ['phantom', 'tinker', 'mimic']);
  const anchors = WORLD_ANCHORS[act.id] || WORLD_ANCHORS.horology;
  const order = shuffle(rng, anchors);
  const diffCount = Math.min(act.diffCount, anchors.length - 3);

  const props = [];
  const differences = [];

  for (let i = 0; i < order.length; i++) {
    const anchor = order[i];
    const pair = pick(rng, COLOR_PAIRS);
    const baseScale = randRange(rng, 1.12, 1.26);
    const baseCount = randInt(rng, 3, 5);
    const baseDir = rng() > 0.5 ? 1 : -1;
    const baseShape = rng() > 0.5 ? 0 : 1;

    let diff = null;
    if (i < diffCount) {
      let category;
      if (rng() < 0.58) {
        const cats =
          primaryForger === 'phantom'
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
        extra: 'Extra Detail',
        color: 'Pigment Shift',
        flip: 'Flipped',
        count: 'Count Mismatch',
        shape: 'Motif Swap',
      }[category];

      diff = {
        id: `d-${actIndex}-${caseIndex}-${i}`,
        x: anchor.x,
        y: anchor.y,
        radius: 35,
        category,
        forger: forgerForCategory(category),
        label: `${anchor.label} · ${catVerb}`,
        found: false,
        foundAt: 0,
      };
      differences.push(diff);
    }

    props.push({
      kind: anchor.kind,
      x: anchor.x,
      y: anchor.y,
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
  drawWorldEnvironment(ctx, act, scene.seed, animTime);
  for (const prop of props) {
    drawSceneProp(ctx, prop, isSuspect, act.palette, animTime);
  }
}

function drawWorldEnvironment(ctx, act, seed, animTime) {
  const rng = mulberry32(seed ^ 0x9e3779b9);
  ctx.save();

  if (act.id === 'horology') {
    // Warm amber-lit workshop wall with striped archival wallpaper
    const wall = ctx.createLinearGradient(0, 0, 0, 305);
    wall.addColorStop(0, '#46311f');
    wall.addColorStop(1, '#68472b');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, PLATE_W, 305);

    ctx.fillStyle = 'rgba(255, 225, 165, 0.045)';
    for (let x = 0; x < PLATE_W; x += 24) {
      ctx.fillRect(x, 0, 12, 300);
    }

    // Left & right oak bookshelves with colorful leather tomes
    for (const bx of [18, PLATE_W - 138]) {
      ctx.fillStyle = '#382414';
      ctx.fillRect(bx, 28, 120, 265);
      ctx.strokeStyle = '#9c7338';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, 28, 120, 265);
      for (const sy of [92, 165, 240]) {
        ctx.fillStyle = '#5c3b1e';
        ctx.fillRect(bx + 2, sy, 116, 8);
        for (let k = 0; k < 9; k++) {
          const bh = 28 + ((k * 7 + seed) % 18);
          ctx.fillStyle = ['#8b2635', '#2e5a44', '#2b4570', '#9a6b2f', '#5a3a63'][k % 5];
          ctx.fillRect(bx + 8 + k * 12, sy - bh, 10, bh);
        }
      }
    }

    // Center tall arched twilight window with starry vista & rooftops
    ctx.save();
    ctx.beginPath();
    ctx.arc(280, 112, 74, Math.PI, 0);
    ctx.lineTo(354, 210);
    ctx.lineTo(206, 210);
    ctx.closePath();
    ctx.fillStyle = '#13203d';
    ctx.fill();
    ctx.clip();

    ctx.fillStyle = '#fef3c7';
    for (let i = 0; i < 18; i++) {
      ctx.beginPath();
      ctx.arc(210 + rng() * 140, 42 + rng() * 115, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    // Distant rooftops in window
    ctx.fillStyle = '#0b1326';
    ctx.fillRect(205, 168, 42, 45);
    ctx.fillRect(252, 154, 46, 58);
    ctx.fillRect(302, 164, 52, 48);
    ctx.restore();

    ctx.strokeStyle = '#d4a853';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(280, 112, 74, Math.PI, 0);
    ctx.lineTo(354, 210);
    ctx.lineTo(206, 210);
    ctx.closePath();
    ctx.stroke();

    // Window mullions
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(280, 38);
    ctx.lineTo(280, 210);
    ctx.moveTo(206, 128);
    ctx.lineTo(354, 128);
    ctx.stroke();

    // Oak workbench & crimson archival runner
    ctx.fillStyle = '#734a28';
    ctx.fillRect(0, 295, PLATE_W, 195);
    ctx.fillStyle = '#9b6639';
    ctx.fillRect(0, 295, PLATE_W, 14);
    ctx.fillStyle = '#6b1d28';
    ctx.fillRect(95, 309, PLATE_W - 190, 76);
    ctx.strokeStyle = '#d4a853';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(98, 312, PLATE_W - 196, 70);
    ctx.fillStyle = '#4a2e16';
    ctx.fillRect(0, 385, PLATE_W, 105);
  } else if (act.id === 'botanical') {
    // Sunlit sky + clouds + glasshouse iron arches
    const sky = ctx.createLinearGradient(0, 0, 0, 280);
    sky.addColorStop(0, '#4ea8de');
    sky.addColorStop(0.65, '#90e0ef');
    sky.addColorStop(1, '#d8f3dc');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, PLATE_W, 280);

    // Warm sunbeams
    ctx.fillStyle = 'rgba(255, 251, 220, 0.18)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(190 + i * 70, 0);
      ctx.lineTo(230 + i * 70, 0);
      ctx.lineTo(120 + i * 110, 295);
      ctx.lineTo(55 + i * 110, 295);
      ctx.closePath();
      ctx.fill();
    }

    // Glasshouse iron arches
    ctx.strokeStyle = '#264639';
    ctx.lineWidth = 3.5;
    for (let x = 0; x <= PLATE_W; x += 93) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 275);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(280, 260, 250, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(280, 260, 175, Math.PI, 0);
    ctx.stroke();

    // Lush rolling hedge + brick garden wall + stone terrace
    ctx.fillStyle = '#1b4332';
    ctx.fillRect(0, 240, PLATE_W, 60);
    ctx.fillStyle = '#2d6a4f';
    for (let x = 16; x < PLATE_W; x += 44) {
      ctx.beginPath();
      ctx.arc(x, 246, 28, Math.PI, 0);
      ctx.fill();
    }
    ctx.fillStyle = '#40916c';
    for (let x = 36; x < PLATE_W; x += 52) {
      ctx.beginPath();
      ctx.arc(x, 262, 22, Math.PI, 0);
      ctx.fill();
    }
    ctx.fillStyle = '#b79d7b';
    ctx.fillRect(0, 295, PLATE_W, 195);
    ctx.fillStyle = '#d4be9e';
    ctx.fillRect(0, 295, PLATE_W, 16);
    // Stone terrace tile grid
    ctx.strokeStyle = 'rgba(70, 50, 30, 0.18)';
    ctx.lineWidth = 1.5;
    for (let x = 0; x < PLATE_W; x += 70) {
      ctx.beginPath();
      ctx.moveTo(x, 311);
      ctx.lineTo(x, PLATE_H);
      ctx.stroke();
    }
    ctx.fillStyle = '#8b7355';
    ctx.fillRect(0, 390, PLATE_W, 100);
  } else if (act.id === 'observatory') {
    // Deep indigo starlit sky + brass dome ribs + slate floor
    const sky = ctx.createLinearGradient(0, 0, 0, 295);
    sky.addColorStop(0, '#0b132b');
    sky.addColorStop(0.6, '#1c2541');
    sky.addColorStop(1, '#3a506b');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, PLATE_W, 295);

    // Twinkling stars
    ctx.fillStyle = '#fef3c7';
    for (let i = 0; i < 42; i++) {
      ctx.globalAlpha = 0.4 + 0.5 * Math.sin(animTime * 2 + i);
      ctx.beginPath();
      ctx.arc(rng() * PLATE_W, rng() * 240, 0.8 + rng() * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Observatory balcony rail & floor
    ctx.fillStyle = '#273043';
    ctx.fillRect(0, 285, PLATE_W, 205);
    ctx.fillStyle = '#917440';
    ctx.fillRect(0, 285, PLATE_W, 10);
    ctx.fillStyle = '#1b2232';
    ctx.fillRect(0, 390, PLATE_W, 100);
  } else if (act.id === 'apothecary') {
    // Warm plum-and-stone apothecary + timber shelves
    const wall = ctx.createLinearGradient(0, 0, 0, 300);
    wall.addColorStop(0, '#2a1834');
    wall.addColorStop(1, '#43254f');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, PLATE_W, 300);

    // Wooden apothecary shelf at y=252
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(28, 250, PLATE_W - 56, 12);
    ctx.fillStyle = '#d4a853';
    ctx.globalAlpha = 0.35;
    ctx.fillRect(28, 250, PLATE_W - 56, 2);
    ctx.globalAlpha = 1;

    // Stone counter
    ctx.fillStyle = '#3b2d44';
    ctx.fillRect(0, 305, PLATE_W, 185);
    ctx.fillStyle = '#564363';
    ctx.fillRect(0, 305, PLATE_W, 14);
  } else if (act.id === 'bathysphere') {
    // Sunlit turquoise ocean + sandy seabed
    const sea = ctx.createLinearGradient(0, 0, 0, 340);
    sea.addColorStop(0, '#16697a');
    sea.addColorStop(0.6, '#0f4c5c');
    sea.addColorStop(1, '#082d38');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, PLATE_W, 340);

    // Light shafts
    ctx.fillStyle = 'rgba(165, 243, 252, 0.08)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(80 + i * 120, 0);
      ctx.lineTo(130 + i * 120, 0);
      ctx.lineTo(200 + i * 110, 330);
      ctx.lineTo(110 + i * 110, 330);
      ctx.closePath();
      ctx.fill();
    }

    // Sandy seabed
    ctx.fillStyle = '#c2a878';
    ctx.beginPath();
    ctx.moveTo(0, 325);
    ctx.quadraticCurveTo(180, 305, 360, 325);
    ctx.quadraticCurveTo(470, 338, PLATE_W, 318);
    ctx.lineTo(PLATE_W, PLATE_H);
    ctx.lineTo(0, PLATE_H);
    ctx.closePath();
    ctx.fill();
  } else {
    // Skyship Hangar: golden-hour sunset sky + hangar deck
    const sky = ctx.createLinearGradient(0, 0, 0, 300);
    sky.addColorStop(0, '#3d2c5e');
    sky.addColorStop(0.55, '#b55464');
    sky.addColorStop(1, '#f4a261');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, PLATE_W, 300);

    // Timber gantry & deck
    ctx.fillStyle = '#4a3228';
    ctx.fillRect(0, 295, PLATE_W, 195);
    ctx.fillStyle = '#6e4a3a';
    ctx.fillRect(0, 295, PLATE_W, 14);
    ctx.fillStyle = '#2e1f19';
    ctx.fillRect(0, 390, PLATE_W, 100);
  }

  ctx.restore();
}

function drawSceneProp(ctx, prop, isSuspect, pal, animTime) {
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

  // Soft grounded shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 28, 26, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  switch (prop.kind) {
    case 'wallClock':
    case 'pendulumClock':
    case 'pocketWatch':
    case 'lunarDial':
      drawTimepiece(ctx, color, count, shape, omitDetail, animTime);
      break;
    case 'gearCluster':
    case 'astrolabe':
    case 'turbine':
    case 'orrery':
      drawGearwork(ctx, color, count, shape, omitDetail, pal.trim);
      break;
    case 'oilVial':
    case 'alembic':
    case 'crystalFlask':
    case 'eyeJar':
    case 'bellJar':
    case 'hourglass':
      drawVessel(ctx, color, count, shape, omitDetail);
      break;
    case 'orchidPot':
    case 'fernFrond':
    case 'terrarium':
    case 'mushroom':
    case 'hangingFern':
    case 'flowerBed':
    case 'herbBundle':
      drawBotanical(ctx, color, count, shape, omitDetail);
      break;
    case 'butterflyPin':
    case 'jellyfish':
    case 'nautilus':
    case 'coralBranch':
    case 'bird':
    case 'fish':
    case 'fishSchool':
    case 'owl':
    case 'pearlClam':
      drawCreature(ctx, color, count, shape, omitDetail);
      break;
    case 'telescope':
    case 'caliper':
    case 'sextant':
    case 'anchorHook':
    case 'wateringCan':
    case 'scales':
      drawInstrument(ctx, color, count, shape, omitDetail, pal.trim);
      break;
    case 'starChart':
    case 'compassRose':
    case 'sundial':
    case 'pressureGauge':
    case 'barometer':
    case 'cloudCompass':
    case 'globe':
    case 'moonSky':
    case 'planet':
    case 'sunDisk':
    case 'starCluster':
      drawCelestialOrDial(ctx, color, count, shape, omitDetail, pal.trim);
      break;
    case 'dirigible':
    case 'balloon':
    case 'propeller':
    case 'signalFlag':
    case 'divingHelm':
    case 'porthole':
      drawCraft(ctx, color, count, shape, omitDetail, pal.trim);
      break;
    case 'cloud':
      drawCloud(ctx, color, count, shape, omitDetail);
      break;
    case 'bookStack':
    case 'blueprint':
    case 'runeScroll':
    case 'crate':
    case 'treasureChest':
      drawTomeOrChest(ctx, color, count, shape, omitDetail, pal.trim);
      break;
    default:
      drawLanternOrLamp(ctx, color, count, shape, omitDetail, pal.trim);
      break;
  }

  if (addExtra) {
    ctx.save();
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#1f160c';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(20, -18, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(18.5, -19.5, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawTimepiece(ctx, color, count, shape, omitDetail, animTime) {
  ctx.strokeStyle = '#d4a853';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -28, 6, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#292117';
  ctx.strokeStyle = '#d4a853';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f8f0dc';
  ctx.beginPath();
  ctx.arc(0, 0, 18.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#3b2c1a';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < count + 1; i++) {
    const a = (i / (count + 1)) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 13.5, Math.sin(a) * 13.5);
    ctx.lineTo(Math.cos(a) * 17, Math.sin(a) * 17);
    ctx.stroke();
  }

  ctx.fillStyle = color;
  if (shape === 0) {
    ctx.beginPath();
    ctx.arc(0, 7, 4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(0, 3);
    ctx.lineTo(4.5, 7);
    ctx.lineTo(0, 11);
    ctx.lineTo(-4.5, 7);
    ctx.closePath();
    ctx.fill();
  }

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
  const teeth = count + 4;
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

  ctx.fillStyle = '#18130e';
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.fill();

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
  if (!omitDetail) {
    ctx.fillStyle = '#b45309';
    ctx.strokeStyle = '#1c1208';
    ctx.lineWidth = 1.6;
    ctx.fillRect(-5, -28, 10, 8);
    ctx.strokeRect(-5, -28, 10, 8);
  }
  ctx.fillStyle = 'rgba(220, 240, 255, 0.25)';
  ctx.strokeStyle = 'rgba(244, 234, 210, 0.85)';
  ctx.lineWidth = 2;
  ctx.fillRect(-6, -20, 12, 10);
  ctx.strokeRect(-6, -20, 12, 10);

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
  ctx.fillStyle = 'rgba(220, 240, 255, 0.2)';
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.clip();
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.88;
  ctx.fillRect(-24, 3, 48, 26);
  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha = 0.7;
  for (let i = 0; i < Math.min(count, 6); i++) {
    ctx.beginPath();
    ctx.arc(-10 + i * 4.5, 13 - (i % 2) * 5, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBotanical(ctx, color, count, shape, omitDetail) {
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

  ctx.strokeStyle = '#15803d';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(0, 4);
  ctx.quadraticCurveTo(6, -8, 0, -20);
  ctx.stroke();

  if (!omitDetail) {
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.ellipse(-10, -4, 8, 4, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  const petals = Math.min(count + 1, 7);
  ctx.fillStyle = color;
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2;
    const px = Math.cos(a) * 10;
    const py = -18 + Math.sin(a) * 8;
    ctx.beginPath();
    if (shape === 0) ctx.arc(px, py, 5, 0, Math.PI * 2);
    else ctx.ellipse(px, py, 6.5, 3.5, a, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(0, -18, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawCreature(ctx, color, count, shape, omitDetail) {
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

  ctx.fillStyle = '#fef3c7';
  for (let i = 0; i < Math.min(count, 6); i++) {
    const side = i % 2 === 0 ? -1 : 1;
    ctx.beginPath();
    ctx.arc(side * (9 + (i % 3) * 3), -8 + Math.floor(i / 2) * 7, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  if (!omitDetail) {
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 2;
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
  ctx.rotate(-0.35);
  ctx.fillStyle = trim;
  ctx.strokeStyle = '#1c150c';
  ctx.lineWidth = 2;
  ctx.fillRect(-24, -7, 46, 14);
  ctx.strokeRect(-24, -7, 46, 14);
  ctx.fillStyle = color;
  ctx.fillRect(-8, -7, 16, 14);

  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < Math.min(count, 5); i++) {
    const rx = -18 + i * 9;
    ctx.beginPath();
    ctx.moveTo(rx, -7);
    ctx.lineTo(rx, 7);
    ctx.stroke();
  }

  if (!omitDetail) {
    ctx.fillStyle = shape === 0 ? '#38bdf8' : '#a7f3d0';
    ctx.beginPath();
    ctx.arc(24, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawCelestialOrDial(ctx, color, count, shape, omitDetail, trim) {
  ctx.fillStyle = '#181410';
  ctx.strokeStyle = trim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = color;
  const pts = Math.min(count + 1, 8);
  for (let i = 0; i < pts; i++) {
    const a = (i / pts) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 18);
    ctx.lineTo(Math.cos(a + 0.25) * 6, Math.sin(a + 0.25) * 6);
    ctx.lineTo(Math.cos(a - 0.25) * 6, Math.sin(a - 0.25) * 6);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = '#fef3c7';
  if (shape === 0) {
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillRect(-4.5, -4.5, 9, 9);
  }

  if (!omitDetail) {
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-10, 10);
    ctx.lineTo(13, -13);
    ctx.stroke();
  }
}

function drawCraft(ctx, color, count, shape, omitDetail, trim) {
  ctx.fillStyle = color;
  ctx.strokeStyle = '#1f160c';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  if (shape === 0) ctx.ellipse(0, -4, 26, 14, 0, 0, Math.PI * 2);
  else ctx.roundRect(-24, -18, 48, 28, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fef3c7';
  const holes = Math.min(count + 1, 6);
  for (let i = 0; i < holes; i++) {
    ctx.beginPath();
    ctx.arc(-15 + i * 6, -4, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  if (!omitDetail) {
    ctx.fillStyle = trim;
    ctx.fillRect(-10, 11, 20, 7);
    ctx.strokeRect(-10, 11, 20, 7);
  }
}

function drawCloud(ctx, color, count, shape, omitDetail) {
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(-14, 4, 12, 0, Math.PI * 2);
  ctx.arc(0, -4, 15, 0, Math.PI * 2);
  ctx.arc(15, 4, 11, 0, Math.PI * 2);
  ctx.fill();

  if (!omitDetail) {
    ctx.fillStyle = color;
    for (let i = 0; i < Math.min(count, 4); i++) {
      ctx.beginPath();
      ctx.arc(-12 + i * 8, 18, shape === 0 ? 2.5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawTomeOrChest(ctx, color, count, shape, omitDetail, trim) {
  const n = Math.min(count, 4);
  for (let i = 0; i < n; i++) {
    const y = 12 - i * 9;
    ctx.fillStyle = i % 2 === 0 ? color : trim;
    ctx.strokeStyle = '#1f160c';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-22, y, 44, 8, shape === 0 ? 3 : 0);
    ctx.fill();
    ctx.stroke();
  }
  if (!omitDetail) {
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(0, -14, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function drawLanternOrLamp(ctx, color, count, shape, omitDetail, trim) {
  ctx.fillStyle = trim;
  ctx.fillRect(-10, 16, 20, 6);
  ctx.fillRect(-3, -4, 6, 20);

  ctx.fillStyle = color;
  ctx.strokeStyle = '#1c150c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (shape === 0) {
    ctx.moveTo(-18, -2);
    ctx.lineTo(18, -2);
    ctx.lineTo(11, -18);
    ctx.lineTo(-11, -18);
    ctx.closePath();
  } else {
    ctx.arc(0, -10, 14, Math.PI, 0);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();

  if (!omitDetail) {
    ctx.fillStyle = '#fef08a';
    for (let i = 0; i < Math.min(count, 4); i++) {
      ctx.beginPath();
      ctx.arc(-9 + i * 6, 4, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
