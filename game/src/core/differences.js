/**
 * Semantic forgery taxonomy (16 types), 4 Master Forgers, and 10-World (120-painting) catalog.
 */

export const FORGERS = {
  phantom: {
    id: 'phantom',
    name: 'Vespera the Phantom',
    specialty: 'Missing · Extra · Faded',
    accent: '#38bdf8',
    categories: ['missing', 'extra', 'faded'],
  },
  tinker: {
    id: 'tinker',
    name: 'Corvus the Tinker',
    specialty: 'Flipped · Tilted · Count · Doubled',
    accent: '#f59e0b',
    categories: ['flip', 'tilted', 'count', 'doubled'],
  },
  mimic: {
    id: 'mimic',
    name: 'Aurelia the Mimic',
    specialty: 'Color · Shape · Pattern · Greyed',
    accent: '#c084fc',
    categories: ['color', 'shape', 'pattern', 'greyed'],
  },
  eclipse: {
    id: 'eclipse',
    name: 'Noctis the Watchman',
    specialty: 'Phase · Light · Size · Moved · Swapped',
    accent: '#34d399',
    categories: ['phase', 'light', 'size', 'moved', 'swapped'],
  },
};

export const WORLDS = [
  { id: 'harbor', roman: 'I', title: "Clockmaker's Harbor", diffCount: 8, timeLimit: 130, trim: '#fbbf24' },
  { id: 'rooftops', roman: 'II', title: 'Rooftops & Comets', diffCount: 9, timeLimit: 135, trim: '#93c5fd' },
  { id: 'glasshouse', roman: 'III', title: 'Glasshouse Conservatory', diffCount: 9, timeLimit: 135, trim: '#6ee7b7' },
  { id: 'nightmarket', roman: 'IV', title: 'Night Lantern Market', diffCount: 9, timeLimit: 140, trim: '#fda4af' },
  { id: 'winter', roman: 'V', title: 'Winter Frost Village', diffCount: 10, timeLimit: 140, trim: '#bae6fd' },
  { id: 'reef', roman: 'VI', title: 'Sunken Coral Reef', diffCount: 10, timeLimit: 145, trim: '#5eead4' },
  { id: 'apothecary', roman: 'VII', title: "Alchemist's Sanctum", diffCount: 10, timeLimit: 145, trim: '#d8b4fe' },
  { id: 'skyport', roman: 'VIII', title: 'Golden-Hour Skyport', diffCount: 11, timeLimit: 150, trim: '#fdba74' },
  { id: 'mushroom', roman: 'IX', title: 'Mushroom Hollow', diffCount: 11, timeLimit: 150, trim: '#86efac' },
  { id: 'observatory', roman: 'X', title: 'Celestial Observatory', diffCount: 12, timeLimit: 155, trim: '#c4b5fd' },
];

const PAINTING_PREFIXES = [
  'Dawn at', 'Twilight over', 'Lanterns of', 'The Quiet', 'Midnight in', 'Bells of',
  'Gilded', 'Misty', 'Amber', 'Solstice at', 'Starlit', 'High Tide at',
];

export function paintingTitle(worldIdx, caseIdx) {
  const w = WORLDS[worldIdx % WORLDS.length];
  return `${PAINTING_PREFIXES[caseIdx % PAINTING_PREFIXES.length]} ${w.title}`;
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
