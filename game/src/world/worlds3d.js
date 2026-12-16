/**
 * 12-World x 15-Diorama (180 3D Dioramas, 1,620+ differences) blueprint generator.
 * Places rich 3D props across front (z > 0), flank (|x| > 1.5), and back (z < 0)
 * of the turntable so rotating with Q/E or mouse drag is essential.
 */

import { mulberry32, pick, randInt, randRange, shuffle } from '../core/rng.js';
import { dioramaTitle, forgerForCategory, FORGERY_KINDS, WORLDS } from '../core/differences.js';

const PROP_TEMPLATES = [
  { kind: 'tower', label: 'Clocktower', log: 'the clocktower spire shifted' },
  { kind: 'house', label: 'Townhouse', log: 'the townhouse facade changed' },
  { kind: 'lighthouse', label: 'Lighthouse', log: 'the lighthouse beacon changed' },
  { kind: 'windmill', label: 'Windmill', log: 'the windmill sails turned' },
  { kind: 'tree', label: 'Pine Tree', log: 'the pine tree altered' },
  { kind: 'boat', label: 'Harbor Boat', log: 'the harbor boat shifted' },
  { kind: 'lantern', label: 'Streetlamp', log: 'the streetlamp went dark' },
  { kind: 'crates', label: 'Cargo Stack', log: 'the cargo crates changed count' },
  { kind: 'arch', label: 'Stone Arch', log: 'the stone archway shifted' },
  { kind: 'dome', label: 'Brass Dome', log: 'the brass dome rotated' },
  { kind: 'chalet', label: 'Gable Chalet', log: 'the chalet roof changed' },
  { kind: 'balloon', label: 'Airship', log: 'the moored airship shifted' },
  { kind: 'mushroom', label: 'Toadstool', log: 'the giant toadstool altered' },
  { kind: 'well', label: 'Courtyard Well', log: 'the stone well changed' },
];

const PALETTES = [
  ['#e07a5f', '#2ec4b6'],
  ['#3d5a80', '#f4a261'],
  ['#e76f51', '#38bdf8'],
  ['#9b5de5', '#00bbf9'],
  ['#f59e0b', '#ec4899'],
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
  const slots = shuffle(rng, TURNTABLE_SLOTS);
  const propCount = 26;
  const diffCount = Math.min(world.diffCount, propCount - 2);

  const props = [];
  const differences = [];

  for (let i = 0; i < propCount; i++) {
    const slot = slots[i];
    const kind = worldKinds[i % worldKinds.length];
    const tpl = PROP_TEMPLATES.find((t) => t.kind === kind) || PROP_TEMPLATES[0];
    const pair = pick(rng, PALETTES);
    const yaw = randRange(rng, -Math.PI, Math.PI);
    const scale = randRange(rng, 0.85, 1.15);

    let diff = null;
    if (i < diffCount) {
      const category = FORGERY_KINDS[(i + worldIdx + modelIdx) % FORGERY_KINDS.length];
      diff = {
        id: `d3-${worldIdx}-${modelIdx}-${i}`,
        num: i + 1,
        x: slot.x,
        y: 0.75,
        z: slot.z,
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
      x: slot.x + randRange(rng, -0.12, 0.12),
      y: 0,
      z: slot.z + randRange(rng, -0.12, 0.12),
      yaw,
      scale,
      colorA: pair[0],
      colorB: pair[1],
      count: randInt(rng, 2, 4),
      diff,
    });
  }

  return {
    actIndex: worldIdx,
    caseIndex: modelIdx,
    act: world,
    title: dioramaTitle(worldIdx, modelIdx),
    seed,
    primaryForger,
    timeLimit: world.timeLimit,
    groundColor: getWorldGroundColor(world.id),
    props,
    differences,
  };
}

function getWorldPropMix(worldId) {
  const map = {
    harbor: ['lighthouse', 'boat', 'house', 'stall', 'villager', 'crates', 'lantern', 'fence'],
    windmill: ['windmill', 'arch', 'house', 'tree', 'villager', 'well', 'fence', 'bench'],
    alpine: ['chalet', 'tree', 'chalet', 'villager', 'lantern', 'well', 'fence', 'bench'],
    observatory: ['dome', 'dome', 'arch', 'tower', 'villager', 'lantern', 'crates', 'bench'],
    pagoda: ['pagoda', 'arch', 'lantern', 'tree', 'villager', 'pagoda', 'boat', 'bench'],
    reef: ['coral', 'arch', 'coral', 'crates', 'lighthouse', 'boat', 'lantern'],
    skyport: ['balloon', 'balloon', 'windmill', 'tower', 'stall', 'villager', 'crates', 'lantern'],
    apothecary: ['cauldron', 'tower', 'chalet', 'stall', 'villager', 'lantern', 'mushroom', 'well'],
    mushroom: ['mushroom', 'mushroom', 'tree', 'villager', 'well', 'lantern', 'fence', 'bench'],
    carnival: ['ferris', 'balloon', 'stall', 'house', 'villager', 'lantern', 'crates', 'fence'],
    oasis: ['pyramid', 'dome', 'palm', 'stall', 'villager', 'well', 'arch', 'crates'],
    moonbase: ['crystal', 'dome', 'balloon', 'crystal', 'villager', 'tower', 'lantern'],
  };
  return map[worldId] || map.harbor;
}

function getWorldGroundColor(worldId) {
  const map = {
    harbor: '#355c7d',
    windmill: '#4d7c43',
    alpine: '#cbd5e1',
    observatory: '#5c4b3b',
    pagoda: '#3f4e4f',
    reef: '#155e75',
    skyport: '#6b4c3b',
    apothecary: '#3b2d4a',
    mushroom: '#2d5a3c',
    carnival: '#4c3b6e',
    oasis: '#c29b61',
    moonbase: '#475569',
  };
  return map[worldId] || '#475569';
}
