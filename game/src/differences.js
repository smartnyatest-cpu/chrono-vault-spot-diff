/**
 * Semantic difference taxonomy, Saboteur deduction model, and 6-Act (72-case) catalog.
 */

export const FORGERS = {
  phantom: {
    id: 'phantom',
    name: 'Vespera the Phantom',
    specialty: 'Omissions & Phantoms (Missing / Extra)',
    accent: '#38bdf8',
    categories: ['missing', 'extra'],
  },
  tinker: {
    id: 'tinker',
    name: 'Corvus the Tinker',
    specialty: 'Mechanical Shifts (Flip / Count)',
    accent: '#f59e0b',
    categories: ['flip', 'count'],
  },
  mimic: {
    id: 'mimic',
    name: 'Aurelia the Mimic',
    specialty: 'Pigment & Crest Swaps (Color / Shape)',
    accent: '#c084fc',
    categories: ['color', 'shape'],
  },
};

export const ACTS = [
  {
    id: 'horology',
    roman: 'I',
    title: "Horologist's Atelier",
    palette: { bgTop: '#3b2b1d', bgBot: '#1d140c', wood: '#6e4726', trim: '#d4a853', glow: '#fbbf24' },
    diffCount: 7,
    timeLimit: 120,
    cases: [
      'The Pendulum Desk', 'Mainspring Ledger', 'Escapement Bench', 'Tourbillon Cabinet',
      'Chime Tower Blueprint', 'Chronometer Tray', 'Grandfather Facade', 'Midnight Regulator',
      'Breguet Study', 'Jewel Bearing Box', 'Bell-Jar Automaton', 'Equinox Masterpiece',
    ],
  },
  {
    id: 'botanical',
    roman: 'II',
    title: 'Botanical Conservatory',
    palette: { bgTop: '#193829', bgBot: '#0d1f16', wood: '#2d4f3c', trim: '#74c69d', glow: '#34d399' },
    diffCount: 8,
    timeLimit: 125,
    cases: [
      'Orchid Vitrine', 'Fernery Archway', 'Pressed Specimen Folio', 'Sundial Courtyard',
      'Terrarium Shelf', 'Monarch Pinboard', 'Moss Lantern', 'Glasshouse Apex',
      'Lotus Basin', 'Topiary Terrace', 'Briar Rose Gate', 'Solstice Bloom',
    ],
  },
  {
    id: 'observatory',
    roman: 'III',
    title: "Cartographer's Observatory",
    palette: { bgTop: '#101b33', bgBot: '#080d1a', wood: '#1e2942', trim: '#93c5fd', glow: '#60a5fa' },
    diffCount: 8,
    timeLimit: 130,
    cases: [
      'Astrolabe Folio', 'Equatorial Dome', 'Sextant Compass Table', 'Lunar Phase Chart',
      'Meridian Transit', 'Zephyr Wind Rose', 'Comet Ephemeris', 'Celestial Orrery',
      'Parallax Lens', 'Polaris Quadrant', 'Ecliptic Ring', 'Nebula Plate',
    ],
  },
  {
    id: 'apothecary',
    roman: 'IV',
    title: "Alchemist's Apothecary",
    palette: { bgTop: '#24142b', bgBot: '#110916', wood: '#341e3d', trim: '#d8b4fe', glow: '#c084fc' },
    diffCount: 9,
    timeLimit: 135,
    cases: [
      'Alembic Still', 'Cinnabar Cabinet', 'Mortar & Sigil', 'Belladonna Rack',
      'Phosphor Crucible', 'Elixir Ledger', 'Crystal Retort', 'Philosopher Vault',
      'Saffron Tincture', 'Mandrake Shelf', 'Vellum Grimoire', 'Aether Distillation',
    ],
  },
  {
    id: 'bathysphere',
    roman: 'V',
    title: 'Sunken Bathysphere',
    palette: { bgTop: '#0d252e', bgBot: '#061217', wood: '#163842', trim: '#5eead4', glow: '#2dd4bf' },
    diffCount: 10,
    timeLimit: 140,
    cases: [
      'Abyssal Porthole', 'Pressure Manifold', 'Coral Specimen Bell', 'Diving Helm Locker',
      'Bioluminescent Reef', 'Sonar Brass Array', 'Trench Salvage Chest', 'Nautilus Bulkhead',
      'Kelp Cathedral', 'Pearl Grotto', 'Sunken Astrolabe', 'Mariana Vault',
    ],
  },
  {
    id: 'skyship',
    roman: 'VI',
    title: 'Skyship Hangar',
    palette: { bgTop: '#261d1c', bgBot: '#120e0e', wood: '#3d2c28', trim: '#fda4af', glow: '#fb7185' },
    diffCount: 11,
    timeLimit: 145,
    cases: [
      'Dirigible Gondola', 'Propeller Rigging', 'Barometer Bridge', 'Signal Flag Rack',
      'Rivet & Valve Wall', 'Aether Turbine', 'Cloudline Mooring', 'Flagship Blueprint',
      'Zeppelin Hangar', 'Storm Rudder', 'Ballast Manifold', 'Stratosphere Sovereign',
    ],
  },
];

export function forgerForCategory(category) {
  for (const key of Object.keys(FORGERS)) {
    if (FORGERS[key].categories.includes(category)) return key;
  }
  return 'phantom';
}

export function tallyForgerEvidence(differences) {
  const counts = { phantom: 0, tinker: 0, mimic: 0 };
  for (const diff of differences) {
    if (diff.found) {
      counts[diff.forger] = (counts[diff.forger] || 0) + 1;
    }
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
