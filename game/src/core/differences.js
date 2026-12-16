/**
 * 20-Kind semantic forgery taxonomy, 4 Master Forgers, and 12-World (180-diorama) 3D catalog.
 */

export const FORGERY_KINDS = [
  'missing', 'extra', 'color', 'size', 'moved',
  'rotated', 'tilted', 'count', 'pattern', 'shape',
  'phase', 'light', 'swapped', 'doubled', 'stretch',
  'toppled', 'lifted', 'faded', 'greyed', 'blank',
];

export const FORGERS = {
  phantom: {
    id: 'phantom',
    name: 'Vespera the Phantom',
    short: 'Vespera',
    specialty: 'Missing · Extra · Faded · Blank · Lifted',
    accent: '#38bdf8',
    categories: ['missing', 'extra', 'faded', 'blank', 'lifted'],
  },
  tinker: {
    id: 'tinker',
    name: 'Corvus the Tinker',
    short: 'Corvus',
    specialty: 'Rotated · Tilted · Count · Doubled · Toppled',
    accent: '#f59e0b',
    categories: ['rotated', 'tilted', 'count', 'doubled', 'toppled'],
  },
  mimic: {
    id: 'mimic',
    name: 'Aurelia the Mimic',
    short: 'Aurelia',
    specialty: 'Color · Shape · Pattern · Greyed · Swapped',
    accent: '#c084fc',
    categories: ['color', 'shape', 'pattern', 'greyed', 'swapped'],
  },
  eclipse: {
    id: 'eclipse',
    name: 'Noctis the Watchman',
    short: 'Noctis',
    specialty: 'Phase · Light · Size · Moved · Stretch',
    accent: '#34d399',
    categories: ['phase', 'light', 'size', 'moved', 'stretch'],
  },
};

export const WORLDS = [
  { id: 'harbor', roman: 'I', title: "Clockmaker's Harbor", diffCount: 8, timeLimit: 135, trim: '#fbbf24', sky: ['#172554', '#c97b63'] },
  { id: 'windmill', roman: 'II', title: 'Windmill Downs', diffCount: 8, timeLimit: 135, trim: '#86efac', sky: ['#1e3a8a', '#93c5fd'] },
  { id: 'alpine', roman: 'III', title: 'Alpine Frost Chalet', diffCount: 9, timeLimit: 140, trim: '#bae6fd', sky: ['#0f172a', '#7dd3fc'] },
  { id: 'observatory', roman: 'IV', title: 'Observatory Mesa', diffCount: 9, timeLimit: 140, trim: '#93c5fd', sky: ['#090d24', '#3b2f63'] },
  { id: 'pagoda', roman: 'V', title: 'Lantern Pagoda', diffCount: 9, timeLimit: 145, trim: '#fda4af', sky: ['#3b0764', '#be185d'] },
  { id: 'reef', roman: 'VI', title: 'Sunken Coral Temple', diffCount: 9, timeLimit: 145, trim: '#5eead4', sky: ['#0369a1', '#083344'] },
  { id: 'skyport', roman: 'VII', title: 'Golden-Hour Skyport', diffCount: 9, timeLimit: 150, trim: '#fdba74', sky: ['#312e81', '#fb923c'] },
  { id: 'apothecary', roman: 'VIII', title: "Alchemist's Keep", diffCount: 9, timeLimit: 150, trim: '#d8b4fe', sky: ['#2e1065', '#6b21a8'] },
  { id: 'mushroom', roman: 'IX', title: 'Mushroom Hollow', diffCount: 10, timeLimit: 155, trim: '#6ee7b7', sky: ['#064e3b', '#34d399'] },
  { id: 'carnival', roman: 'X', title: 'Clockwork Carnival', diffCount: 10, timeLimit: 155, trim: '#fde047', sky: ['#1e1b4b', '#db2777'] },
  { id: 'oasis', roman: 'XI', title: 'Desert Caravanserai', diffCount: 10, timeLimit: 160, trim: '#fcd34d', sky: ['#451a03', '#f59e0b'] },
  { id: 'moonbase', roman: 'XII', title: 'Lunar Clockworks', diffCount: 10, timeLimit: 165, trim: '#c4b5fd', sky: ['#020617', '#1e1b4b'] },
];

export const DIORAMAS_PER_WORLD = 15;

const PREFIXES = [
  'Dawn at', 'Twilight over', 'Lanterns of', 'The Quiet', 'Midnight in',
  'Bells of', 'Gilded', 'Misty', 'Amber', 'Solstice at',
  'Starlit', 'High Tide at', 'Frost on', 'Echoes of', 'Crown of',
];

export function dioramaTitle(worldIdx, modelIdx) {
  const w = WORLDS[worldIdx % WORLDS.length];
  return `${PREFIXES[modelIdx % PREFIXES.length]} ${w.title}`;
}

export function forgerForCategory(category) {
  for (const key of Object.keys(FORGERS)) {
    if (FORGERS[key].categories.includes(category)) return key;
  }
  return 'phantom';
}

export function tallyForgerEvidence(differences) {
  const counts = { phantom: 0, tinker: 0, mimic: 0, eclipse: 0 };
  for (const diff of differences) {
    if (diff.found) counts[diff.forger] = (counts[diff.forger] || 0) + 1;
  }
  let top = 'phantom';
  let best = -1;
  for (const key of Object.keys(counts)) {
    if (counts[key] > best) {
      best = counts[key];
      top = key;
    }
  }
  return { counts, suspect: best > 0 ? top : null };
}
