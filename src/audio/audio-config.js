const MINOR = Object.freeze([0, 2, 3, 5, 7, 8, 10]);
const MAJOR = Object.freeze([0, 2, 4, 5, 7, 9, 11]);
const HARMONIC_MINOR = Object.freeze([0, 2, 3, 5, 7, 8, 11]);

// Eight bars in D minor. Each step is an eighth note, with space for the lute decay.
const GUILD_AIR = [
  [4, null, 7, null, null, 6, 4, null],
  [2, null, null, 4, 3, null, 2, null],
  [1, null, 3, null, 6, null, null, 4],
  [2, 1, 0, null, null, null, null, null],
  [4, null, 7, 8, 9, null, 8, null],
  [7, null, 5, null, null, 4, 3, null],
  [2, null, 4, null, 1, null, null, 2],
  [0, null, null, null, null, null, null, null],
];

export const BOSS_CHANT = [0, null, 4, 5, 4, null, 2, null, 1, null, 2, 1, 0, null, null, null];

function track(options) {
  return Object.freeze({
    leadWave: 'triangle',
    bassWave: 'sine',
    leadGain: 0.11,
    bassGain: 0.13,
    droneGain: 0.035,
    percussionGain: 0.035,
    percussionFrequency: 1200,
    percussionStep: 4,
    ...options,
    scale: Object.freeze(options.scale || MINOR),
    lead: Object.freeze(options.lead),
    bass: Object.freeze(options.bass),
  });
}

export const LUTE_THEME = track({
  tempo: 72, root: 50, percussionStep: 0,
  lead: GUILD_AIR.flat(),
  bass: [0, -2, -1, 0, 0, -2, -3, 0],
});

export const MUSIC_TRACKS = Object.freeze({
  // Back by the Hearth. A light D major dance with a quieter answering phrase.
  guild: track({
    tempo: 104, root: 50, scale: MAJOR, percussionStep: 0,
    lead: [
      2, null, 4, 5, 4, null, 2, 1,
      0, null, 3, null, 5, 4, 3, null,
      2, null, 4, 2, 7, null, 6, 5,
      4, null, 1, null, null, null, 1, 2,
      5, null, 7, 8, 9, null, 7, null,
      5, 4, 3, null, 2, null, 0, null,
      1, null, 2, 3, 4, null, 1, null,
      2, 1, 0, null, null, null, null, null,
    ],
    bass: [0, -4, 0, -3, -2, -4, -3, 0],
  }),
  victory: track({
    tempo: 100, root: 50, scale: MAJOR, leadWave: 'triangle', bassWave: 'triangle',
    lead: [0, 2, 4, 7, 4, 7, 9, null, 7, 4, 2, 4, 7, null, 9, null],
    bass: [0, 4, 5, 4],
  }),
  defeat: track({
    tempo: 54, root: 45, leadWave: 'sine', percussionStep: 8, droneGain: 0.05,
    lead: [7, null, 5, null, 4, null, 2, null, 1, null, 0, null, -2, null, 0, null],
    bass: [0, -2, -4, -5],
  }),
  sewer: track({
    tempo: 76, root: 48, leadWave: 'square', bassWave: 'triangle', percussionFrequency: 900,
    lead: [0, null, null, 3, null, 2, null, null, 0, null, 5, null, 3, null, 2, null],
    bass: [0, 0, -2, -4],
  }),
  cave: track({
    tempo: 60, root: 45, leadWave: 'sine', percussionStep: 8, droneGain: 0.05,
    lead: [null, null, 0, null, null, null, 3, null, null, null, 2, null, null, null, 1, null],
    bass: [0, -2, -4, -2],
  }),
  hallway: track({
    tempo: 84, root: 50,
    lead: [0, 2, 4, null, 2, 4, 5, null, 4, 2, 1, null, 2, 4, 2, null],
    bass: [0, -2, -4, -2],
  }),
  'castle-hallway': track({
    tempo: 76, root: 50, leadWave: 'sawtooth', bassWave: 'triangle', leadGain: 0.075,
    lead: [0, null, 4, null, 7, null, 4, null, 5, null, 4, null, 2, null, 1, null],
    bass: [0, 4, -2, -4],
  }),
  'dragon-den': track({
    tempo: 100, root: 52, leadWave: 'sawtooth', bassWave: 'sawtooth',
    percussionStep: 2, percussionGain: 0.065, percussionFrequency: 700,
    lead: [0, 0, 3, 5, 4, 3, 2, 0, 5, 4, 3, 2, 1, 0, -2, 0],
    bass: [0, 0, -2, -4],
  }),
  'necromancer-main-room': track({
    tempo: 66, root: 49, scale: HARMONIC_MINOR, leadWave: 'sine', percussionStep: 8, droneGain: 0.055,
    lead: [0, null, 1, null, 6, null, 1, null, 0, null, 6, null, 5, null, 1, null],
    bass: [0, -2, -4, -5],
  }),
  'cultist-ritual-room': track({
    tempo: 92, root: 54, leadWave: 'square', percussionStep: 2, percussionFrequency: 800,
    lead: [0, 3, 2, 3, 5, 3, 2, 1, 0, 3, 5, 6, 5, 3, 2, 1],
    bass: [0, 1, -2, -4],
  }),
  forest: track({
    tempo: 80, root: 55, scale: MAJOR, percussionStep: 8, percussionGain: 0.025,
    lead: [0, null, 2, 4, null, 2, 1, null, 0, null, 4, 5, null, 4, 2, null],
    bass: [0, -2, -4, -2],
  }),
  graveyard: track({
    tempo: 58, root: 45, leadWave: 'sine', percussionStep: 8, droneGain: 0.05,
    lead: [0, null, null, null, 3, null, null, null, 2, null, null, null, 1, null, 0, null],
    bass: [0, -2, -4, -5],
  }),
  'arcane-library': track({
    tempo: 88, root: 50, leadWave: 'square',
    lead: [0, 2, 4, 6, 4, 2, 1, 2, 0, 2, 4, 7, 6, 4, 2, 1],
    bass: [0, -2, -4, -2],
  }),
  'sunlit-ruins': track({
    tempo: 84, root: 48, scale: MAJOR, percussionGain: 0.03,
    lead: [0, 2, 4, null, 5, 4, 2, null, 1, 2, 4, null, 5, 4, 2, null],
    bass: [0, 4, -2, -4],
  }),
  'mushroom-grotto': track({
    tempo: 72, root: 52, leadWave: 'sine', percussionStep: 8, droneGain: 0.025,
    lead: [0, 4, 2, 5, 4, 7, 5, 4, 2, 5, 4, 7, 6, 5, 4, 2],
    bass: [0, -2, -4, -2],
  }),
});

function sfx(...events) {
  return Object.freeze(events.map((event) => Object.freeze(event)));
}

function note(frequency, duration, gain, delay = 0, endFrequency, type = 'sine') {
  return { kind: 'tone', frequency, duration, gain, delay, endFrequency, type };
}

function noise(frequency, duration, gain, delay = 0) {
  return { kind: 'noise', frequency, duration, gain, delay };
}

export const SFX_DEFS = Object.freeze({
  leader: sfx(noise(2700, 0.14, 0.14), note(610, 0.14, 0.045, 0.035, 410)),
  vanguard: sfx(noise(950, 0.13, 0.18), note(168, 0.18, 0.1, 0.018, 71, 'triangle')),
  rogue: sfx(noise(3600, 0.1, 0.12), noise(2100, 0.08, 0.1, 0.05)),
  ranger: sfx(note(370, 0.11, 0.065, 0, 125, 'triangle'), noise(1700, 0.18, 0.11, 0.02)),
  mender: sfx(note(740, 0.28, 0.05), note(1110, 0.2, 0.026, 0.03)),
  arcanist: sfx(note(255, 0.22, 0.075, 0, 720, 'triangle'), noise(840, 0.2, 0.06)),
  critical: sfx(noise(3200, 0.16, 0.18), note(160, 0.22, 0.16, 0, 46), note(1190, 0.32, 0.05)),
  equip: sfx(noise(1950, 0.11, 0.17), note(810, 0.15, 0.06), note(1230, 0.18, 0.035, 0.05)),
  recruit: sfx(note(294, 0.31, 0.12, 0, 294, 'triangle'), note(440, 0.32, 0.11, 0.12), note(587, 0.57, 0.12, 0.24)),
  legendary: sfx(...[293.66, 440, 587.33, 698.46, 880, 1318.51].map((hz, i) =>
    note(hz, 1.5, 0.12 - 0.012 * i, i * 0.075))),
  ui: sfx(note(510, 0.08, 0.085, 0, 360, 'triangle')),
  error: sfx(note(160, 0.19, 0.12, 0, 110, 'triangle')),
  buy: sfx(note(1320, 0.18, 0.07), note(1890, 0.23, 0.045, 0.06), noise(3200, 0.07, 0.12)),
  quest: sfx(note(147, 0.48, 0.14, 0, 146, 'triangle'), note(220, 0.48, 0.1, 0.08), noise(500, 0.25, 0.09)),
  hit: sfx(noise(1800, 0.07, 0.1), note(143, 0.1, 0.09, 0, 65)),
  damage: sfx(note(128, 0.24, 0.16, 0, 43, 'triangle'), noise(950, 0.18, 0.19)),
  skill: sfx(noise(1750, 0.21, 0.13), note(440, 0.32, 0.075), note(660, 0.34, 0.046, 0.045)),
  dash: sfx(
    { kind: 'noise', duration: 0.14, gain: 0.11, frequency: 2400 },
    { kind: 'tone', frequency: 220, endFrequency: 90, duration: 0.1, type: 'triangle', gain: 0.06 },
  ),
  relic: sfx(
    { kind: 'tone', frequency: 660, duration: 0.12, type: 'sine', gain: 0.11 },
    { kind: 'tone', frequency: 990, duration: 0.16, type: 'sine', gain: 0.09, delay: 0.08 },
    { kind: 'tone', frequency: 1320, duration: 0.22, type: 'sine', gain: 0.08, delay: 0.16 },
  ),
  heal: sfx(note(587, 0.46, 0.08), note(880, 0.52, 0.054, 0.065), note(1174, 0.4, 0.03, 0.11)),
  complete: sfx(
    { kind: 'tone', frequency: 392, duration: 0.12, type: 'triangle', gain: 0.12 },
    { kind: 'tone', frequency: 523, duration: 0.12, type: 'triangle', gain: 0.12, delay: 0.1 },
    { kind: 'tone', frequency: 659, duration: 0.25, type: 'triangle', gain: 0.11, delay: 0.2 },
  ),
  victory: sfx(
    { kind: 'tone', frequency: 392, duration: 0.18, type: 'triangle', gain: 0.13 },
    { kind: 'tone', frequency: 523, duration: 0.18, type: 'triangle', gain: 0.13, delay: 0.14 },
    { kind: 'tone', frequency: 659, duration: 0.18, type: 'triangle', gain: 0.13, delay: 0.28 },
    { kind: 'tone', frequency: 784, duration: 0.42, type: 'triangle', gain: 0.14, delay: 0.42 },
  ),
  // Inharmonic partials of a tolling bell.
  defeat: sfx(...[110, 220, 263, 330, 449, 600].map((hz, i) => note(hz, 5 - i * 0.6, 0.115 / (1 + i * 0.5)))),
});

export const ACTION_SFX = Object.freeze({
  selectQuest: 'ui',
  rerollBoard: 'ui',
  rerollShop: 'ui',
  hire: 'recruit',
  buy: 'buy',
  sell: 'buy',
  equip: 'equip',
  unequip: 'equip',
  dismiss: 'ui',
  train: 'skill',
  continue: 'ui',
  newRun: 'quest',
  questlineSelection: 'ui',
  debug: 'ui',
});
