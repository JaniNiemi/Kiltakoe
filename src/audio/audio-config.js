const MINOR = Object.freeze([0, 2, 3, 5, 7, 8, 10]);
const MAJOR = Object.freeze([0, 2, 4, 5, 7, 9, 11]);
const HARMONIC_MINOR = Object.freeze([0, 2, 3, 5, 7, 8, 11]);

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

export const MUSIC_TRACKS = Object.freeze({
  guild: track({
    tempo: 72, root: 50, bassWave: 'sine', percussionStep: 0,
    lead: [0, null, 4, null, 2, null, 1, null, 0, null, 4, null, 5, null, 4, null],
    bass: [0, -2, -4, -2],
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

export const SFX_DEFS = Object.freeze({
  ui: sfx({ kind: 'tone', frequency: 660, endFrequency: 520, duration: 0.05, type: 'square', gain: 0.12 }),
  error: sfx({ kind: 'tone', frequency: 160, endFrequency: 110, duration: 0.16, type: 'sawtooth', gain: 0.14 }),
  buy: sfx(
    { kind: 'tone', frequency: 880, duration: 0.07, type: 'sine', gain: 0.12 },
    { kind: 'tone', frequency: 1320, duration: 0.12, type: 'sine', gain: 0.1, delay: 0.07 },
  ),
  quest: sfx(
    { kind: 'tone', frequency: 110, endFrequency: 220, duration: 0.25, type: 'sawtooth', gain: 0.15 },
    { kind: 'noise', duration: 0.12, gain: 0.08, frequency: 500 },
  ),
  hit: sfx(
    { kind: 'noise', duration: 0.055, gain: 0.17, frequency: 1800 },
    { kind: 'tone', frequency: 150, endFrequency: 70, duration: 0.07, type: 'square', gain: 0.13 },
  ),
  damage: sfx(
    { kind: 'tone', frequency: 120, endFrequency: 45, duration: 0.22, type: 'sawtooth', gain: 0.18 },
    { kind: 'noise', duration: 0.16, gain: 0.11, frequency: 600 },
  ),
  skill: sfx(
    { kind: 'tone', frequency: 280, endFrequency: 920, duration: 0.24, type: 'triangle', gain: 0.13 },
    { kind: 'tone', frequency: 560, endFrequency: 1240, duration: 0.2, type: 'sine', gain: 0.07, delay: 0.04 },
  ),
  dash: sfx(
    { kind: 'noise', duration: 0.14, gain: 0.11, frequency: 2400 },
    { kind: 'tone', frequency: 220, endFrequency: 90, duration: 0.1, type: 'triangle', gain: 0.06 },
  ),
  relic: sfx(
    { kind: 'tone', frequency: 660, duration: 0.12, type: 'sine', gain: 0.11 },
    { kind: 'tone', frequency: 990, duration: 0.16, type: 'sine', gain: 0.09, delay: 0.08 },
    { kind: 'tone', frequency: 1320, duration: 0.22, type: 'sine', gain: 0.08, delay: 0.16 },
  ),
  heal: sfx(
    { kind: 'tone', frequency: 420, endFrequency: 680, duration: 0.25, type: 'sine', gain: 0.1 },
    { kind: 'tone', frequency: 630, endFrequency: 840, duration: 0.2, type: 'triangle', gain: 0.06, delay: 0.08 },
  ),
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
  defeat: sfx(
    { kind: 'tone', frequency: 220, endFrequency: 110, duration: 0.35, type: 'sawtooth', gain: 0.14 },
    { kind: 'tone', frequency: 164, endFrequency: 55, duration: 0.5, type: 'sine', gain: 0.13, delay: 0.18 },
  ),
});

export const ACTION_SFX = Object.freeze({
  selectQuest: 'ui',
  rerollBoard: 'ui',
  rerollShop: 'ui',
  hire: 'buy',
  buy: 'buy',
  sell: 'buy',
  equip: 'ui',
  unequip: 'ui',
  dismiss: 'ui',
  train: 'skill',
  continue: 'ui',
  newRun: 'quest',
  debug: 'ui',
});
