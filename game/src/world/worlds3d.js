/**
 * 12-World x 15-Diorama (180 3D Dioramas, 1,620+ differences) blueprint generator.
 * Places rich 3D props across front (z > 0), flank (|x| > 1.5), and back (z < 0)
 * of the turntable so rotating with Q/E or mouse drag is essential.
 */

import { mulberry32, pick, randInt, randRange, shuffle } from '../core/rng.js';
import { dioramaTitle, FORGERS, forgerForCategory, FORGERY_KINDS, WORLDS } from '../core/differences.js';

const PROP_TEMPLATES = {
  tower:      { label: 'Clocktower',      log: 'the clocktower spire shifted' },
  house:      { label: 'Townhouse',       log: 'the townhouse facade changed' },
  lighthouse: { label: 'Lighthouse',      log: 'the lighthouse beacon changed' },
  windmill:   { label: 'Windmill',        log: 'the windmill sails altered' },
  tree:       { label: 'Pine Tree',       log: 'the pine tree altered' },
  boat:       { label: 'Harbor Boat',     log: 'the harbor boat shifted' },
  lantern:    { label: 'Streetlamp',      log: 'the streetlamp altered' },
  crates:     { label: 'Cargo Stack',     log: 'the cargo crates changed' },
  arch:       { label: 'Stone Arch',      log: 'the stone archway shifted' },
  dome:       { label: 'Brass Dome',      log: 'the brass dome altered' },
  chalet:     { label: 'Gable Chalet',    log: 'the chalet roof changed' },
  balloon:    { label: 'Airship',         log: 'the moored airship shifted' },
  mushroom:   { label: 'Toadstool',       log: 'the giant toadstool altered' },
  well:       { label: 'Courtyard Well',  log: 'the stone well changed' },
  stall:      { label: 'Market Stall',    log: 'the market stall awning changed' },
  villager:   { label: 'Townsfolk',       log: 'the villager figure shifted' },
  fence:      { label: 'Timber Fence',    log: 'the timber fence changed' },
  bench:      { label: 'Park Bench',      log: 'the park bench altered' },
  pagoda:     { label: 'Pagoda Tower',    log: 'the pagoda tiers changed' },
  coral:      { label: 'Coral Spire',     log: 'the coral reef cluster altered' },
  cauldron:   { label: 'Alchemist Pot',   log: 'the glowing cauldron changed' },
  ferris:     { label: 'Ferris Wheel',    log: 'the carnival wheel altered' },
  pyramid:    { label: 'Sun Pyramid',     log: 'the desert pyramid changed' },
  palm:       { label: 'Oasis Palm',      log: 'the palm tree canopy changed' },
  crystal:    { label: 'Lunar Crystal',   log: 'the crystal cluster altered' },
};

const UNIVERSAL_KINDS = [
  'extra', 'color', 'size', 'moved', 'rotated', 'tilted',
  'pattern', 'shape', 'swapped', 'doubled', 'stretch',
  'toppled', 'lifted', 'faded', 'greyed', 'blank',
];
const HAS_TOP = new Set(['villager', 'stall', 'pagoda', 'pyramid', 'cauldron', 'tower', 'lighthouse', 'house', 'chalet', 'windmill', 'dome', 'balloon', 'boat', 'crates', 'lantern', 'arch', 'well', 'palm', 'tree', 'mushroom', 'ferris', 'coral', 'crystal', 'fence', 'bench']);
const HAS_GLOW = new Set(['pyramid', 'ferris', 'cauldron', 'tower', 'lighthouse', 'house', 'chalet', 'crystal', 'crates', 'lantern', 'arch', 'well']);
const HAS_COUNT = new Set(['fence', 'bench', 'coral', 'house', 'chalet', 'crates', 'lantern', 'arch', 'well']);

function getValidKindsForProp(propKind) {
  const list = UNIVERSAL_KINDS.slice();
  if (HAS_TOP.has(propKind)) list.push('missing');
  if (HAS_GLOW.has(propKind)) list.push('light', 'phase');
  if (HAS_COUNT.has(propKind)) list.push('count');
  return list;
}

const PALETTES = [
  ['#e07a5f', '#2ec4b6'],
  ['#3d5a80', '#f4a261'],
  ['#e76f51', '#38bdf8'],
  ['#4a6b8a', '#d9a441'],
  ['#d98a36', '#3d7a74'],
];

// 28 curated 3D turntable positions (inner, mid, outer rim, front, sides, and back)
const TURNTABLE_SLOTS = [
  { x: 0, y: 0.14, z: 0.2, zone: 'center' },
  { x: -1.75, y: 0.14, z: 1.45, zone: 'front' },
  { x: 0.05, y: 0, z: 2.05, zone: 'front' },
  { x: 1.75, y: 0.14, z: 1.4, zone: 'front' },
  { x: -2.45, y: 0, z: 0.1, zone: 'side' },
  { x: 2.45, y: 0, z: 0.15, zone: 'side' },
  { x: -1.65, y: 0.14, z: -1.55, zone: 'back' },
  { x: 0.0, y: 0, z: -2.1, zone: 'back' },
  { x: 1.7, y: 0.14, z: -1.5, zone: 'back' },
  { x: -0.95, y: 0.14, z: 1.05, zone: 'front' },
  { x: 1.05, y: 0.14, z: 1.0, zone: 'front' },
  { x: -1.05, y: 0.14, z: -1.05, zone: 'back' },
  { x: 1.0, y: 0.14, z: -1.05, zone: 'back' },
  { x: 2.1, y: 0, z: -0.75, zone: 'back' },
  { x: -2.1, y: 0, z: -0.8, zone: 'back' },
  { x: -0.85, y: 0, z: 2.45, zone: 'front' },
  { x: 0.9, y: 0, z: 2.45, zone: 'front' },
  { x: -2.25, y: 0, z: 1.15, zone: 'side' },
  { x: 2.35, y: 0, z: 1.05, zone: 'side' },
  { x: -0.45, y: 0.14, z: 0.55, zone: 'center' },
  { x: 0.55, y: 0.14, z: -0.45, zone: 'center' },
  { x: -1.35, y: 0, z: 2.1, zone: 'front' },
  { x: 1.4, y: 0, z: 2.05, zone: 'front' },
  { x: -2.65, y: 0, z: -0.45, zone: 'side' },
  { x: 2.65, y: 0, z: -0.4, zone: 'side' },
  { x: -0.65, y: 0, z: -2.55, zone: 'back' },
  { x: 0.75, y: 0, z: -2.55, zone: 'back' },
  { x: 0.0, y: 0, z: 2.75, zone: 'front' },
];

export function generate3dCase(worldIdx, modelIdx) {
  const world = WORLDS[worldIdx % WORLDS.length];
  const seed = ((worldIdx + 1) * 9973 + (modelIdx + 1) * 104729) >>> 0;
  const rng = mulberry32(seed);
  const primaryForger = pick(rng, ['phantom', 'tinker', 'mimic', 'eclipse']);

  const worldKinds = getWorldPropMix(world.id);
  // Always keep slot 0 (center landmark) pinned at (0, 0.05) and shuffle the surrounding village slots
  const centerSlot = TURNTABLE_SLOTS[0];
  const outerSlots = shuffle(rng, TURNTABLE_SLOTS.slice(1));
  const slots = [centerSlot, ...outerSlots];
  const propCount = 15;
  const diffCount = Math.min(world.diffCount, propCount - 2);

  const props = [];
  const differences = [];
  const usedCategories = new Set();

  for (let i = 0; i < propCount; i++) {
    const slot = slots[i];
    const kind = worldKinds[i % worldKinds.length];
    const tpl = PROP_TEMPLATES[kind] || PROP_TEMPLATES.tower;
    const pair = pick(rng, PALETTES);
    const yaw = randRange(rng, -Math.PI, Math.PI);
    const scale = randRange(rng, 1.18, 1.42);
    const px = slot.x + randRange(rng, -0.08, 0.08);
    const pz = slot.z + randRange(rng, -0.08, 0.08);

    let diff = null;
    if (i < diffCount) {
      const validKinds = getValidKindsForProp(kind);
      const forgerCats = FORGERS[primaryForger].categories.filter((c) => validKinds.includes(c));
      let category;
      if (i < Math.ceil(diffCount * 0.55) && forgerCats.length > 0) {
        const fresh = forgerCats.filter((c) => !usedCategories.has(c));
        category = pick(rng, fresh.length > 0 ? fresh : forgerCats);
      } else {
        const preferred = FORGERY_KINDS[(i + worldIdx + modelIdx) % FORGERY_KINDS.length];
        category = validKinds.includes(preferred) ? preferred : validKinds[(i + modelIdx) % validKinds.length];
      }
      usedCategories.add(category);

      diff = {
        id: `d3-${worldIdx}-${modelIdx}-${i}`,
        num: i + 1,
        x: px,
        y: 0.72,
        z: pz,
        zone: slot.zone,
        radius: 0.85,
        category,
        forger: forgerForCategory(category),
        label: `${tpl.label} · ${category.toUpperCase()}`,
        logText: `${tpl.log}${slot.zone === 'back' ? ' (round the back)' : ''}`,
        found: false,
        cleaned: false,
        foundAt: 0,
      };
      differences.push(diff);
    }

    props.push({
      id: `p-${i}`,
      kind,
      x: px,
      y: 0,
      z: pz,
      yaw,
      scale,
      colorA: pair[0],
      colorB: pair[1],
      count: randInt(rng, 2, 3),
      diff,
    });
  }

  const trueCounts = { phantom: 0, tinker: 0, mimic: 0, eclipse: 0 };
  for (const d of differences) trueCounts[d.forger]++;
  let trueForger = primaryForger;
  let maxC = -1;
  for (const k of Object.keys(trueCounts)) {
    if (trueCounts[k] > maxC) {
      maxC = trueCounts[k];
      trueForger = k;
    }
  }

  return {
    actIndex: worldIdx,
    caseIndex: modelIdx,
    act: world,
    title: dioramaTitle(worldIdx, modelIdx),
    seed,
    primaryForger: trueForger,
    timeLimit: world.timeLimit,
    groundColor: getWorldGroundColor(world.id),
    props,
    differences,
  };
}

function getWorldPropMix(worldId) {
  const map = {
    harbor: ['tower', 'house', 'stall', 'boat', 'tree', 'house', 'villager', 'lantern', 'crates', 'bench', 'stall', 'tree'],
    windmill: ['windmill', 'house', 'tree', 'arch', 'stall', 'villager', 'well', 'fence', 'bench', 'tree', 'house'],
    alpine: ['chalet', 'tree', 'chalet', 'tree', 'villager', 'lantern', 'well', 'fence', 'bench', 'stall'],
    observatory: ['dome', 'tower', 'arch', 'house', 'tree', 'villager', 'lantern', 'crates', 'bench', 'dome'],
    pagoda: ['pagoda', 'arch', 'tree', 'lantern', 'house', 'villager', 'pagoda', 'boat', 'bench', 'tree'],
    reef: ['coral', 'arch', 'boat', 'coral', 'crates', 'lantern', 'palm', 'villager', 'stall'],
    skyport: ['balloon', 'tower', 'windmill', 'house', 'stall', 'villager', 'crates', 'lantern', 'balloon'],
    apothecary: ['cauldron', 'chalet', 'tower', 'stall', 'tree', 'villager', 'lantern', 'mushroom', 'well'],
    mushroom: ['mushroom', 'tree', 'mushroom', 'chalet', 'villager', 'well', 'lantern', 'fence', 'bench'],
    carnival: ['ferris', 'stall', 'balloon', 'house', 'tree', 'villager', 'lantern', 'crates', 'fence'],
    oasis: ['pyramid', 'palm', 'dome', 'stall', 'house', 'villager', 'well', 'arch', 'palm', 'crates'],
    moonbase: ['crystal', 'dome', 'tower', 'crystal', 'balloon', 'villager', 'lantern', 'crates', 'arch'],
  };
  return map[worldId] || map.harbor;
}

function getWorldGroundColor(worldId) {
  const map = {
    harbor: '#6a9458',
    windmill: '#74a852',
    alpine: '#dce7f2',
    observatory: '#8c7b66',
    pagoda: '#6e8c68',
    reef: '#2e8ca3',
    skyport: '#9c7e5e',
    apothecary: '#6c5a7a',
    mushroom: '#4f8a58',
    carnival: '#84749c',
    oasis: '#d9b574',
    moonbase: '#7a8a9e',
  };
  return map[worldId] || '#74a852';
}
