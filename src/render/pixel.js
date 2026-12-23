import { paintCourt } from './court.js';
import { WORLD, BRUTE_CHARGE, PARTY_HIT_SECONDS, CLASS_DEFS, STORY_DEFS, PALETTE } from '../game/config.js';
import {
  SCENE_ART,
  SCENE_IDS,
  TILE_MATRICES,
  LANDMARK_MATRICES,
  MATRIX_ROLE_KEYS,
  TILE_SIZE,
} from './scene-data.js';

const WIDTH = WORLD.WIDTH;
const HEIGHT = WORLD.HEIGHT;
const TILE = TILE_SIZE || WORLD.TILE || 16;

function numberOr(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, value));
}

function releaseCanvas(value) {
  const target = value && value.canvas ? value.canvas : value;
  if (!target || typeof target !== 'object') return;
  if (typeof target.width === 'number') target.width = 0;
  if (typeof target.height === 'number') target.height = 0;
}

function createCache(maxEntries, onEvict = null) {
  const limit = Math.max(1, Math.floor(maxEntries));
  const map = new Map();
  return {
    get(key) {
      if (!map.has(key)) return undefined;
      const value = map.get(key);
      map.delete(key);
      map.set(key, value);
      return value;
    },
    set(key, value) {
      if (map.has(key)) {
        const previous = map.get(key);
        map.delete(key);
        if (onEvict && previous !== value) onEvict(previous);
      }
      map.set(key, value);
      while (map.size > limit) {
        const oldestKey = map.keys().next().value;
        const oldestValue = map.get(oldestKey);
        map.delete(oldestKey);
        if (onEvict) onEvict(oldestValue);
      }
      return value;
    },
    clear() {
      if (onEvict) {
        for (const value of map.values()) onEvict(value);
      }
      map.clear();
    },
    get size() {
      return map.size;
    },
  };
}

function createOffscreenCanvas(width, height, customFactory) {
  let canvas = null;
  if (typeof customFactory === 'function') {
    canvas = customFactory(width, height);
  } else if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
  } else if (typeof OffscreenCanvas === 'function') {
    canvas = new OffscreenCanvas(width, height);
  }
  if (!canvas || typeof canvas.getContext !== 'function') return null;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

const SHADE_COLOR_CACHE = createCache(256);
const PALETTE_IDS = new WeakMap();
let nextSpriteId = 1;

function shadeColor(color, factor) {
  const key = `${color}|${factor}`;
  const cached = SHADE_COLOR_CACHE.get(key);
  if (cached !== undefined) return cached;
  const value = String(color || PALETTE.panel).replace('#', '');
  if (value.length !== 6) return color;
  const channels = [0, 2, 4].map((offset) => parseInt(value.slice(offset, offset + 2), 16));
  if (channels.some((channel) => !Number.isFinite(channel))) return color;
  const shaded = `#${channels.map((channel) => Math.round(clamp(channel * factor, 0, 255)).toString(16).padStart(2, '0')).join('')}`;
  return SHADE_COLOR_CACHE.set(key, shaded);
}

function rect(ctx, x, y, width, height, color, alpha = 1) {
  const w = Math.round(width);
  const h = Math.round(height);
  if (w <= 0 || h <= 0 || alpha <= 0) return;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
  ctx.globalAlpha = 1;
}

// Matrices are compiled once; dots are transparent and every other character
// is a palette key. This keeps all artwork on the low-resolution pixel grid.
function compile(rows) {
  const width = rows.reduce((largest, row) => Math.max(largest, row.length), 0);
  const pixels = [];
  const runs = [];
  rows.forEach((row, y) => {
    let runStart = 0;
    while (runStart < row.length) {
      const key = row[runStart];
      if (key === '.' || key === ' ') {
        runStart += 1;
        continue;
      }
      let runEnd = runStart + 1;
      while (runEnd < row.length && row[runEnd] === key) runEnd += 1;
      runs.push({ x: runStart, y, width: runEnd - runStart, key });
      runStart = runEnd;
    }
    for (let x = 0; x < row.length; x += 1) {
      const key = row[x];
      if (key !== '.' && key !== ' ') pixels.push({ x, y, key });
    }
  });
  return { id: nextSpriteId++, width, height: rows.length, pixels, runs };
}

function blitCached(ctx, cacheState, sprite, palette, x, y, options = {}) {
  const scale = Math.max(1, Math.round(numberOr(options.scale, 1)));
  const alpha = clamp(numberOr(options.alpha, 1), 0, 1);
  if (alpha <= 0) return;
  const lean = Math.abs(numberOr(options.lean, 0));
  const override = options.override || null;
  const paletteKey = override ? `ovr:${override}` : PALETTE_IDS.get(palette);
  if (!cacheState || !cacheState.enabled || lean > 0 || !paletteKey || !sprite.id) {
    blit(ctx, sprite, palette, x, y, options);
    return;
  }
  const flipX = !!options.flipX;
  const flipY = !!options.flipY;
  const key = `b|${sprite.id}|${paletteKey}|${scale}|${flipX ? 1 : 0}|${flipY ? 1 : 0}`;
  let cached = cacheState.sprites.get(key);
  if (cached) {
    cacheState.stats.spriteHits += 1;
  } else {
    cacheState.stats.spriteMisses += 1;
    const width = Math.max(1, sprite.width * scale);
    const height = Math.max(1, sprite.height * scale);
    const offscreen = createOffscreenCanvas(width, height, cacheState.createCanvas);
    if (!offscreen) {
      blit(ctx, sprite, palette, x, y, options);
      return;
    }
    blit(offscreen.ctx, sprite, palette, 0, 0, {
      scale, flipX, flipY, alpha: 1, override,
    });
    cached = offscreen.canvas;
    cacheState.sprites.set(key, cached);
  }
  ctx.globalAlpha = alpha;
  ctx.drawImage(cached, Math.round(x), Math.round(y));
  ctx.globalAlpha = 1;
}

function blitCenteredCached(ctx, cacheState, sprite, palette, x, y, options = {}) {
  const scale = Math.max(1, Math.round(numberOr(options.scale, 1)));
  const alpha = clamp(numberOr(options.alpha, 1), 0, 1);
  if (alpha <= 0) return;
  const override = options.override || null;
  const paletteKey = override ? `ovr:${override}` : PALETTE_IDS.get(palette);
  if (!cacheState || !cacheState.enabled || !paletteKey || !sprite.id) {
    blitCentered(ctx, sprite, palette, x, y, options);
    return;
  }
  const flipX = !!options.flipX;
  const rotation = ((Math.round(numberOr(options.rotation, 0)) % 4) + 4) % 4;
  const outset = Math.max(0, Math.round(numberOr(options.outset, 0)));
  const key = `c|${sprite.id}|${paletteKey}|${scale}|${flipX ? 1 : 0}|${rotation}|${outset}`;
  let entry = cacheState.sprites.get(key);
  if (entry) {
    cacheState.stats.spriteHits += 1;
  } else {
    cacheState.stats.spriteMisses += 1;
    const rotW = rotation % 2 ? sprite.height : sprite.width;
    const rotH = rotation % 2 ? sprite.width : sprite.height;
    const width = Math.max(1, rotW * scale + 2 * outset);
    const height = Math.max(1, rotH * scale + 2 * outset);
    const originX = -((rotW - 1) / 2) * scale - outset;
    const originY = -((rotH - 1) / 2) * scale - outset;
    const offscreen = createOffscreenCanvas(width, height, cacheState.createCanvas);
    if (!offscreen) {
      blitCentered(ctx, sprite, palette, x, y, options);
      return;
    }
    blitCentered(offscreen.ctx, sprite, palette, -originX, -originY, {
      scale, flipX, rotation, alpha: 1, outset, override,
    });
    entry = { canvas: offscreen.canvas, originX, originY };
    cacheState.sprites.set(key, entry);
  }
  ctx.globalAlpha = alpha;
  ctx.drawImage(entry.canvas, Math.round(x + entry.originX), Math.round(y + entry.originY));
  ctx.globalAlpha = 1;
}

function blit(ctx, sprite, palette, x, y, options = {}) {
  const scale = Math.max(1, Math.round(numberOr(options.scale, 1)));
  const alpha = clamp(numberOr(options.alpha, 1), 0, 1);
  if (alpha <= 0) return;
  const flipX = !!options.flipX;
  const flipY = !!options.flipY;
  const override = options.override || null;
  ctx.globalAlpha = alpha;
  for (const pixel of sprite.pixels) {
    const px = flipX ? sprite.width - 1 - pixel.x : pixel.x;
    const py = flipY ? sprite.height - 1 - pixel.y : pixel.y;
    // Shear whole rows about the feet so equipment and flash stay pixel-aligned.
    const lean = options.lean ? Math.round(options.lean * (1 - py / (sprite.height - 1))) : 0;
    ctx.fillStyle = override || palette[pixel.key] || PALETTE.muted;
    ctx.fillRect(Math.round(x + px * scale) + lean, Math.round(y + py * scale), scale, scale);
  }
  ctx.globalAlpha = 1;
}

function blitCentered(ctx, sprite, palette, x, y, options = {}) {
  const scale = Math.max(1, Math.round(numberOr(options.scale, 1)));
  const alpha = clamp(numberOr(options.alpha, 1), 0, 1);
  if (alpha <= 0) return;
  const flipX = !!options.flipX;
  const rotation = ((Math.round(numberOr(options.rotation, 0)) % 4) + 4) % 4;
  const centerX = (sprite.width - 1) / 2;
  const centerY = (sprite.height - 1) / 2;
  const outset = options.outset || 0;
  const override = options.override || null;
  ctx.globalAlpha = alpha;
  for (const pixel of sprite.pixels) {
    let dx = (flipX ? -1 : 1) * (pixel.x - centerX);
    let dy = pixel.y - centerY;
    if (rotation === 1) [dx, dy] = [-dy, dx];
    else if (rotation === 2) [dx, dy] = [-dx, -dy];
    else if (rotation === 3) [dx, dy] = [dy, -dx];
    ctx.fillStyle = override || palette[pixel.key] || PALETTE.muted;
    ctx.fillRect(Math.round(x + dx * scale) - outset, Math.round(y + dy * scale) - outset,
      scale + 2 * outset, scale + 2 * outset);
  }
  ctx.globalAlpha = 1;
}

const DATA_TILES = {};
for (const [name, rows] of Object.entries(TILE_MATRICES)) DATA_TILES[name] = compile(rows);
const DATA_LANDMARKS = {};
for (const [name, rows] of Object.entries(LANDMARK_MATRICES)) DATA_LANDMARKS[name] = compile(rows);
const DATA_PALETTES = {};
for (const [sceneId, scene] of Object.entries(SCENE_ART)) {
  const palette = {};
  for (const [key, role] of Object.entries(MATRIX_ROLE_KEYS)) {
    palette[key] = scene.palette[role] || PALETTE.muted;
  }
  DATA_PALETTES[sceneId] = palette;
}

const BASE_PALETTE = {
  k: PALETTE.ink,
  d: PALETTE.deep,
  p: PALETTE.panel,
  P: PALETTE.panelLight,
  s: '#e7b88a',
  S: '#b87562',
  h: '#59382d',
  m: '#a8b4c0',
  M: '#e2e8df',
  b: '#6b4634',
  B: '#d8c49a',
  w: '#fff4d6',
  e: PALETTE.ink,
  g: PALETTE.gold,
  G: '#fff0b3',
  r: PALETTE.ember,
  R: '#ffb05c',
  n: '#9b8bd9',
  N: '#d7c9ff',
  v: PALETTE.heal,
  V: '#d8ffe5',
  u: PALETTE.magic,
  U: '#f0d4ff',
  o: '#e58b6f',
  O: '#ffd0b5',
  t: PALETTE.grass,
  T: PALETTE.grassLight,
  x: PALETTE.stone,
  X: PALETTE.stoneLight,
  c: PALETTE.gold,
  C: '#8a5a32',
  a: '#fff0b3',
};

PALETTE_IDS.set(BASE_PALETTE, 'base');
const CLASS_PALETTES = {};
for (const [classId, definition] of Object.entries(CLASS_DEFS)) {
  const classPalette = {
    ...BASE_PALETTE,
    k: '#100c1e', X: '#617297', x: '#343557', m: '#a2beda', M: '#eafaff',
    s: '#ffcf93', S: '#be6751', h: '#602c30', b: '#723f3a',
    r: '#c82e49', g: '#f5ae45', G: '#fff3a7',
    c: definition.color,
    C: shadeColor(definition.color, 0.55),
    a: definition.accent,
  };
  PALETTE_IDS.set(classPalette, `class:${classId}`);
  CLASS_PALETTES[classId] = classPalette;
}

// Hard light breaks on metal, cloth and bone keep silhouettes clear at 1x.
const PARTY_SPRITES = {
  leader: compile([
    '.......k........',
    '...k..kgk..k....',
    '...kgkGwGkgk..k.',
    '...kGgcgggCk.kwk',
    '...khBBbhhbk.kMk',
    '..khBskssSkhkkMk',
    '..khSsksskShkkmk',
    '..khhSSbbbhhkkmk',
    '..kGgkhhhkgCkkmk',
    '.kMmmGrrrgmXkgGg',
    'kGgggkmMmXxk.kbk',
    'kgCcckXmgXkmbkbk',
    'kgCGckgGggCk.kbk',
    'kCgcCkmXrrCk..k.',
    '.krgkXxkCrCrk...',
    'krrkkmbk.kmbkk..',
    'kCk.kbbk.kbbbk..',
    '.k..kkkk.kkkkk..',
  ]),
  vanguard: compile([
    '....kkk.........',
    '..kkcccCk.......',
    '.kcCkkkMcCk.....',
    '.kC..kMmmmXk....',
    '.k..kMmcXcmXk...',
    '....kMmcXcmXk...',
    '....kXkkkkkkk...',
    '..kkkmkakakXkk..',
    '.kMacXmmXmmXmxk.',
    'kacccckmXmXkXXk.',
    'kckakCkXcXkmbk..',
    'kcaGaCkbggbbk...',
    'kckakCkmXmcCk...',
    '.kccCkXcXmcCk...',
    '..kCkXmXkXmmk...',
    '...kkbbk.kbbk...',
    '...kXmXk.kXmmk..',
    '...kkkkk.kkkkk..',
  ]),
  mender: compile([
    '.......k.....v..',
    '......kMk...vVv.',
    '.....kMacCk..v..',
    '....kMackcCkgGgk',
    '...kMackkkCk.b..',
    '...kacksskSk.b..',
    '...kMckaskSk.b..',
    '..kMackSSkCk.b..',
    '..kMmagggcCkkbk.',
    '.kMmcCkgkcCkssk.',
    '.kMckcaGacCkkbk.',
    '.kcSkccgcCCk.b..',
    '..kkMckgkCck.b..',
    '..kMackgkCcCkb..',
    '.kMaccGgcCCckb..',
    '.kacckgcCkCCkb..',
    '.kgggkgCkggCkb..',
    '..kkkkkkkkkk.k..',
  ]),
  arcanist: compile([
    '........kk......',
    '......kkuUk...u.',
    '.....kuCkkk..uUu',
    '....kucCk....Uwu',
    '...kuccCCk..kuUk',
    '..kugggggCk..gb.',
    '.kuUauncCCck.b..',
    'kccccCCkkkkkkb..',
    '..kCkkUkkUk..b..',
    '..kuckkkkCk.kbk.',
    '.kUuCkgGgCkkssk.',
    '.kuCkkUgCcCkkbk.',
    '.kCskccgkCCk.b..',
    '..kkuggbbgCk.b..',
    '..kUucgkCCck.b..',
    '.kuuckgkCnCckb..',
    'kCcCkgggkCCckb..',
    '.kkk.kkkkkkk.k..',
  ]),
  ranger: compile([
    '...a......k.....',
    '..ck....kkCk..g.',
    '..ka..kkacCk..bk',
    '.b.k.kaccCCkk.Bk',
    '.ab.kacCkkkkk..B',
    '..b.kcCkssSk..kB',
    '..b.kCkskssk.k.b',
    '...kkCkSSShk.k.b',
    '..kcCkgcccCkk..b',
    '.kcmbbgCCkkXk..g',
    '.kCskmbbkCbkssgB',
    '..kkkCCgbbk.k..B',
    '..kckbgbbbk..k.B',
    '..kCkcCkCCk...kb',
    '.kCkXmk.kXmk..bk',
    '.kkkbbk.kbbk..g.',
    '...kbbk.kbbbk...',
    '...kkkk.kkkkk...',
  ]),
  rogue: compile([
    '......kkk.......',
    '....kkcCCkk.....',
    '...kcCXXxCCk....',
    '..kcCXxkkxCCk...',
    '..kCXkkSSkkxk...',
    '..kXksakksSk....',
    '..kXkckkkcck....',
    '..kCkccCrCCk....',
    'kkccCkCCCCkXk...',
    'kCCkkXgbbxkXk...',
    '.kkkmkkXgbkbk...',
    '..ksskbggbkssk..',
    '..kkkXcXkCkkk...',
    '...kXxk.kXxk....',
    '..kXmk..kXmk....',
    '..kbbk..kbbk....',
    '.kbbbk..kbbbk...',
    '.kkkkk..kkkkk...',
  ]),
};

// Three successive highlights on the existing attack timer.
const SWORD_ARC = [
  compile(['GGG.......', '..wwG.....', '....wwG...', '......MG..', '........m.']),
  compile(['...m..', '....M.', '....wG', '....ww', '....ww', '....wG', '...wG.', '..GM..', '.m....']),
  compile(['........M', '......Gw.', '....Gww..', '...wwG...', 'GGG......']),
];

const ROGUE_BLADES = compile([
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '.w............w.',
  '.Mm..........mM.',
  '..m..........m..',
  '..g..........g..',
  '................',
  '................',
  '................',
  '................',
]);

// Weapon overlays are visual only. Simulation reach remains actor.range.
const VANGUARD_SPEAR_IDLE = compile([
  '.............kk.',
  '............kMMk',
  '...........kMwwk',
  '..........kMMk..',
  '.........kBBk...',
  '........kBBk....',
  '.......kBBk.....',
  '......kBBk......',
  '.....kBBk.......',
  '....kBBk........',
  '...kBBk.........',
  '..kBBk..........',
  '.kBBk...........',
  '.kk.............',
  '................',
  '................',
]);

const VANGUARD_THRUST_OVERLAY = compile([
  '.............kk.',
  '............kMMk',
  '...........kMwwk',
  '..........kMMk..',
  '.........kBBk...',
  '........kBBk....',
  '.......kBBk.....',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
]);

const ROGUE_THROW_GEAR = compile([
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '..b.........mM..',
  '............mMM.',
  '...........mM...',
  '..b........mM...',
  '..b.........bb..',
  '.bb.........bb..',
  '................',
  '................',
  '................',
  '................',
]);

// Larger combat silhouettes retain the small portraits for guild and HUD use.
const COMBAT_HEROES = {
  leader: compile([
    '..........k...........',
    '.....k...kGk...k......',
    '....kgk.kGwgk.kgk.....',
    '....kGggGrrgGgggk.....',
    '....kggGGggggCCCk..k..',
    '....kCggCCggCCbbk.kwk.',
    '...khGBBhBBbhhhhk.kMk.',
    '...khBBssbhssShhk.kMk.',
    '...kBhskwsskwShbk.kMk.',
    '...khSskessekSbhk.kmk.',
    '....khSssBBsSbhk..kmk.',
    '...kkrrhhbbbhrrkk.kmk.',
    '..kGggGkrrrrrgMmmkkXk.',
    '.kGCCCCgkgggcXmXxkgggk',
    '.kggrrrCkMmmmXxCkkkbk.',
    '.kGrrGrrkmXXxkCkkssSk.',
    '.kgrGGGgkbgGgbbkgkkbk.',
    '.kCrrGrrkXmmmXkCrk.k..',
    '..kCrrrCkmXXxmrCrrk...',
    '..krkCkkxXxkXXxkCCk...',
    '.krCrkbbbk..kbbbkCk...',
    'kCCkkmXxxk..kXmXxkk...',
    'kk..kkkkkk..kkkkkk....',
  ]),
  vanguard: compile([
    '....kkkkkk.........',
    '..kkaccccCkk.......',
    '.kacccCCCccCk......',
    'kccCkkkCCkggkk.....',
    'kCCk..kkkGMMmmkk...',
    'kCk..kMwMmgmXXxxk..',
    'kk..kMMmmmgmXXxxk..',
    '....kMmmXXgXXXXxk..',
    '....kmMmmmmmmmXXk..',
    '....kXkkkkkkkkXxk..',
    '...kkmXkaakkakXxkk.',
    '..kMMmXmXkXXkXmmXXk',
    '.kGaacGkXmmXmXkXxxk',
    'kGcccccgkXXXXXkbkk.',
    'kaccGccCkmmXxxkssk.',
    'kccGGGcCkXxCbbkkk..',
    'kCcCGcCCkgggggk....',
    'kCCcGcCCkmXcccCk...',
    '.kCCcCCkXXXccCCk...',
    '..kCCckmXXkkmmmXk..',
    '...kkkXxxk.kXxxk...',
    '....kmXXXk.kmXXXxk.',
    '....kkkkkk.kkkkkkk.',
  ]),
  mender: compile([
    '........k...........',
    '.......kak.......v..',
    '......kawwk.....vVv.',
    '.....kawaaakk..vVwVv',
    '....kawagcaCck..vVv.',
    '...kawagcccCCk.kgvgk',
    '..kawagcCCCCCck.kgk.',
    '..kaagCkkkkkkCk.kbk.',
    '..kagCksssssSkCkkbk.',
    '..kacCksksskSkCkkbk.',
    '.kwaCcksksskSkckkbk.',
    '.kwaCccksssSkcckkbk.',
    '.kmacccggGGgccckkbk.',
    'kMmaacccgvgcCCkkssSk',
    'kmXkcccgGGgCCkbkkbk.',
    '.ksskCccggCCkck.kbk.',
    '..kkkacagacCkck.kbk.',
    '...kwacagaCCcCkkkbk.',
    '..kwaccagcaCCcCkkbk.',
    '..kaaccagcaCcCCkkbk.',
    '.kacccagggaaccCkkbk.',
    '.kgggGGgggggggCkkbk.',
    '..kkkkkkkkkkkkk..k..',
  ]),
  arcanist: compile([
    '............kkkkk....',
    '..........kkUuuCk....',
    '........kkUucckk.....',
    '.......kUuccCk....u..',
    '......kUuucCCk...uUu.',
    '.....kUucccCCk..uUwUu',
    '....kUucccccCCk..uUu.',
    '....kggGGggggCk.kguGk',
    '..kkUucccccccCCkkgbk.',
    '.kUuccccccCCCCCCkkbk.',
    'kccCCCCkkkkkkkkkkkbk.',
    '.kkkkCkkUUkUkCkk.kbk.',
    '....kCkkukkkkCk..kbk.',
    '...kUuccggggcCkk.kbk.',
    '..kUucCcgUgCCkxkkssk.',
    '.kUucCkCCgCCkXxkkkbk.',
    '.kCskkccgggbbkk..kbk.',
    '..kkkUccCgCccCk..kbk.',
    '...kUuccCgCCccCk.kbk.',
    '..kUuccCkgkCCccCkkbk.',
    '.kUuccCkgggkCcccCkbk.',
    'kCCCkkkbbbbbkCCckkbk.',
    'kkkk..kkk.kkk.kkk.k..',
  ]),
  ranger: compile([
    '...........kk.........',
    '..........kack........',
    '...a....kkaccCk.......',
    '..aa...kaccccCCk.k....',
    '..ka..kacccCCCck.kgk..',
    '.b.k.kaccCCCCCCck.kBk.',
    '.ab.kaccCCkkkkkCk.kBk.',
    '..b.kacCkhBBbhhkk..kbk',
    '..b.kcCkhsssssSk...kBk',
    '..b.kCcksksSkSSk...kBk',
    '...kkCcksksSkShk...kBk',
    '..kacCckkssSShk....kbk',
    '.kacccCggccCCkk...kgk.',
    '.kcCkmmmbbCCkXkkkksSk.',
    '.kCskXmmXbbkXXkkkksSk.',
    '..kkkCXxXXbbkk....kgk.',
    '..kcckbgGggbk......kbk',
    '.kaccCkCccCCk......kBk',
    '.kccCkXmXkXXxk....kBk.',
    '.kCCkkXXxkXxxk...kBk..',
    '.kk.kbbbk.kbbbk..kgk..',
    '...kbbbXk.kXbbbk.k....',
    '...kkkkkk.kkkkkk......',
  ]),
  rogue: compile([
    '.........kkkk.....',
    '.......kkaccCkk...',
    '......kaccCCCCck..',
    '.....kaccXXXxxCck.',
    '....kaccXXxxkkxCCk',
    '....kccXxkkkSSkxCk',
    '...kccXkkssssSSkCk',
    '...kcCXksakksakkCk',
    '...kCCXksckksckXk.',
    '...kCCXkxxxxxxxkk.',
    '..kkCcxkXXxxxkk...',
    '.kacccCkrrrrCCkk..',
    'kaccCCkrrccCrXxxk.',
    'kCCkkXmXbbgXkXkkk.',
    '.kkkXxxkkbbbXkk...',
    '...ksskXxxgbXksSk.',
    '....kkkbbgGgbkkk..',
    '....kCCXXcccCCk...',
    '...kCCXXxkkXXxk...',
    '..kCCXmXk..kXmxk..',
    '..kkkbbbk..kbbbk..',
    '...kbbbxk..kxbbbk.',
    '...kkkkkk..kkkkkk.',
  ]),
};

const ENEMY_SPRITES = {
  grunt: compile([
    '..k.........k......',
    '..kBk......kBk.....',
    '..kMBkk..kkBMk.....',
    '..kXmMMmmmmmXk...k.',
    '...kmMMmmXXxxk..kMk',
    '...kMmmXXXXxxk.kMMk',
    '...kXxkkkkkkxk.kMmk',
    '...kXkRrkkrRkk.kmxk',
    '...kXkrrkkrCkk.kXxk',
    '...kkBMBkkMBk.kXXk.',
    '..kcckBBBBBkk.kgggk',
    '.krcCCkBkBkCck.kbk.',
    'kXmmxkggggkkXkBBk..',
    'kXXxkBMMBBkkXkkbk..',
    '.kBBkkXXxxkkk..k...',
    '..kkkccggCck.......',
    '...kccCkkCCck......',
    '...kXmk..kXmk......',
    '..kXXXk..kXXXk.....',
    '..kkkkk..kkkkk.....',
  ]),
  shooter: compile([
    '.........kk.........',
    '.......kkrcCkk......',
    '.....kkrrccCCCk.....',
    '....krcccccCCxxk....',
    '...krccccCCxxxkk....',
    '...kcccCCkkkkkxk....',
    '...kcCCkkrrkkrkk....',
    '...kCCxkBRrkRrk..kgk',
    '..kCcxkkBBkkBBk..kBk',
    '..kCccCkkBBBBk..kBkk',
    '..krcCckkBkBkk.kBk..',
    '.kcrccCCkgCkk.kBk...',
    '.kcckXXkkgbbkkBk....',
    '.kCkBMMBBkkXkBkk....',
    '..kkkXXkbbBgkkBk....',
    '...kccCggCck..kBk...',
    '..krcCCkkCCck..kBk..',
    '.kCCkkbk.kbbk...kgk.',
    '.kkkXxxk.kXxxk......',
    '...kkkkk.kkkkk......',
  ]),
  brute: compile([
    '...kk...........kk........',
    '..kMBk.........kBMk.......',
    '..kMBkk..kkkk.kkBMk.......',
    '..kXMMBkkmMMmkBMMXk....kk.',
    '...kXmmMMmggmmmXXk....kMmk',
    '...kXmMMmgRRgXXXxk...kMMXk',
    '...kXmmXXXggXXXXxk..kMMmxk',
    '...kXXkkkXmmXkkkxk.kMmmXxk',
    '..kkXkRrrkkkkrrRkkkmmXXxk.',
    '.kMMXkrrCkXXkCrrkXmXxxkk..',
    'kMMmmkBkkBBBBkkBkXXxkbk...',
    'kmXXxxkBBkBBkBBkxxxkkbk...',
    'kXxxkkCkBkBBkBkccCk.kbk...',
    '.kkkXkcckkkkkkrcCkk.kbk...',
    '.kMMxkXXmccccXXxkXkkBBk...',
    'kMMXxkXmXgggXmXxkxxkBBk...',
    'kXxxkkXXXmmmXXXxkkk.kbk...',
    'kBBBkbbbgGGGgbbbbk..kkk...',
    '.kkkkrccCGgGCCccCk........',
    '...krcCCkkkkkcccCk........',
    '...kMMmXxk..kMmmXk........',
    '...kXXxxxk..kXXxxk........',
    '..kmmXXXxk..kmmXXXk.......',
    '..kkkkkkkk..kkkkkkk.......',
  ]),
};

const DOWN_SPRITE = compile([
  '................',
  '..kkkk....kkkk..',
  '.kssssk..kssssk.',
  '.kseSSk..kSsesk.',
  '..kkkkkkkkkkkk..',
  '.kcccckkkkcccck.',
  '.kbbbbkkkkbbbbk.',
  '..kkkk....kkkk..',
]);

// Final bosses use larger, deliberately blocky matrices rather than scaled
// vector drawings. Each has a different silhouette and story palette.
const BOSS_SPRITES = {
  necromancer: compile([
    '..............kk..............',
    '........k....kGGk....k........',
    '......k.gk..kgvvgk..kg.k......',
    '.....kBkgGkkgGVVGgkkGgkBk.....',
    '.....kMbgGggggvvggggGgbMk.....',
    '......kBgCgkkggggkkgCgBk......',
    '......kngggGGggggGGgggnk......',
    '.....knnCkgkkggggkkgkCnnk.....',
    '....kNncCkMMwwwwwwMMkCcnNk....',
    '.k..kuncCkMBBBBBBBBMkCcnuk..k.',
    '.kB.kcnCkBMkkkkkkkkMBkCnck.Bk.',
    '.kMBkCnCkBkVvvkkvvVkBkCnCkBMk.',
    '..kMBkCCkBkvvkkkkvvkBkCCkBMk..',
    '..kXMkkCkMBkkBkkBkkBMkCkkMXk..',
    '..kXmngCkkBBkBBBBkBBkkCgnmXk..',
    '.kknncngCkBkkBkkBkkBkCgncnnkk.',
    'kNnncCCkgCkkkkkkkkkkCgkCCcnnNk',
    'kcncCkkkXggGGggggGGggXkkkCcnck',
    'kCcCkBBkmXkgGgvvgGgkXmkBBkCcCk',
    'kCCkMBkkXmkggvVVvggkmXkkBMkCCk',
    '.kckBBkkXxkCgVwwVgCkxXkkBBkck.',
    '..kkBkkcmXkCggvvggCkXmckkBkk..',
    '...kkkNccCkXggggggXkCccNkkk...',
    '.v..knncCCkgXkggkXgkCCcnnk..v.',
    '.VvknccCCkgCkcggckCgkCCccnkvV.',
    'vvkNncCkkgCCkcggckCCgkkCcnNkvv',
    '.kNccCk.gCCknCkkCnkCCg.kCccNk.',
    '.kncCk.kCCk.ncCCcn.kCCk.kCcnk.',
    'kcck..kCck..kCccCk..kcCk..kcck',
    'kk...kkk....kkkkkk....kkk...kk',
  ]),
  dragon: compile([
    '...kk..........................kk...',
    '..kRRk......k..........k......kRRk..',
    '.kRrrck.....kB........Bk.....kcrrRk.',
    'kRrcCcck....kMB......BMk....kccCcrRk',
    'krrccCcck....kMB....BMk....kccCccrrk',
    'kRkrrCCcck...kMMBkkBMMk...kccCCrrkRk',
    'krCkrrCccck.kXBBkggkBBXk.kcccCrrkCrk',
    'kcCCkrCckrkkXmrggRRggrmXkkrkcCrkCCck',
    'kckCCkrkcckMrRrrrrrrrrRrMkcckrkCCkck',
    'kCckcckkckXRRrrccrrccrrRRXkckkcckcCk',
    'kCCckckcckgrGgrRrccrRrgGrgkcckckcCCk',
    'kcCkCckCkkkGwMkrRggRrkMwGkkkCkcCkCck',
    'kCk.kCckXckkGwkccRRcckwGkkcXkcCk.kCk',
    'kk..kCkXrcckkkkgrrrrgkkkkccrXkCk..kk',
    '....kkmRrccckRrrccccrrRkcccrRmkk....',
    '....krRRrrcckrRkkrrkkRrkccrrRRrk....',
    '...kRrrccCCckgrrrrrrrrgkcCCccrrRk...',
    '...krrrrkCcckMBBMBBMBBMkccCkrrrrk...',
    '..krrccCkCCcckBkBkkBkBkccCCkCccrrk..',
    '..kRccCckCkkcckkkggkkkcckkCkcCccRk..',
    '..krccCCkk.kcCggGGGGggCck.kkCCccrk..',
    '..kccCCk..krCkggbbbbggkCrk..kCCcck..',
    '.krrccCk.krrCkgbbggbbgkCrrk.kCccrrk.',
    '.kRrcck..krcckggGGGGggkccrk..kccrRk.',
    'kBBkBkBk.kBkkBkkkkkkkkBkkBk.kBkBkBBk',
    'kMkkMkkk.kMkkMk......kMkkMk.kkkMkkMk',
    'kk.kk....kk..kk......kk..kk....kk.kk',
  ]),
  cultist: compile([
    '.kk......................kk.',
    '.kRk.........kk.........kRk.',
    '.kRrk.......kggk.......krRk.',
    '.kRrck.....kGGGGk.....kcrRk.',
    '.kcrrck...kGgrrgGk...kcrrck.',
    '..kcrrck.kGgrRRrgGk.kcrrck..',
    '..kccrrkgGgGggggGgGgkrrcck..',
    '...kcccrkgCCkggkCCgkrccck...',
    '....kCcrrgGGGGGGGGgrrcCk....',
    '.....krcCgMMBBBBMMgCcrk.....',
    '....krcckgBkkkkkkBgkccrk....',
    '....krcCkBkwwkkwwkBkCcrk....',
    '...krrcCkBkRRkkRRkBkCcrrk...',
    '..krccCkCgBkkBBkkBgCkCccrk..',
    '..krcCkckgkBBkkBBkgkckCcrk..',
    '.kRcckCcckgkkggkkgkccCkccRk.',
    'kRcckCkccCgGggggGgCcckCkccRk',
    'krckgkXkcCkgGrrGgkCckXkgkcrk',
    'kckgGkXxkckgrRRrgkckxXkGgkck',
    'kkgGgkXXkCkgRwwRgkCkXXkgGgkk',
    '.kgBkkrccCkgrRRrgkCccrkkBgk.',
    '..kBkkrccCkgGrrGgkCccrkkBk..',
    '...kkRrcCkgkggggkgkCcrRkk...',
    '...kRrccCkgckggkcgkCccrRk...',
    '..kRrccCkgcCkggkCcgkCccrRk..',
    '..krrcCkgccCkggkCccgkCcrrk..',
    '.kRrcCkggcCCkggkCCcggkCcrRk.',
    '.krcCkgccCkCkggkCkCccgkCcrk.',
    'krcCkgccCk.kCggCk.kCccgkCcrk',
    'kgggkkggk..kkkkkk..kggkkgggk',
    'kkkk..kk............kk..kkkk',
  ]),
};

const RELIC_SPRITE = compile([
  '....gggg....',
  '...gGGGGg...',
  '..gGwwGGgg..',
  '..gGwwGGgg..',
  '.gGGGGGGGGg.',
  '.gGGggggGGg.',
  '..gGGGGGGg..',
  '...gGGGGg...',
  '....gggg....',
  '.....bb.....',
  '.....bb.....',
  '....bbbb....',
]);

const PROJECTILE_SPRITES = {
  dagger: compile([
    '....kk...',
    '...kMwk..',
    '..kMMmk..',
    '.kMMmmk..',
    'kmmkbbk..',
    '.kkkbbk..',
    '...kkk...',
  ]),
  arrow: compile([
    '....a....',
    '...aaa...',
    '..aaaaa..',
    'aaaaaaaaw',
    '..aaaaa..',
    '...aaa...',
    '....a....',
  ]),
  bolt: compile([
    '...u...',
    '..uUu..',
    '.uUUUu.',
    'uUUwUUu',
    '.uUUUu.',
    '..uUu..',
    '...u...',
  ]),
  heal: compile([
    '...v...',
    '...v...',
    '..vVv..',
    'vvVwwVv',
    '..vVv..',
    '...v...',
    '...v...',
  ]),
  bone: compile([
    'bb.....bb',
    'bbb...bbb',
    '.bbbbbbb.',
    '..bbBBB..',
    '.bbbbbbb.',
    'bbb...bbb',
    'bb.....bb',
  ]),
  fire: compile([
    '...r...',
    '..rRr..',
    '.rRRRr.',
    'rRRwRRr',
    '.rRRRr.',
    '..rRr..',
    '...r...',
  ]),
};

// A tiny 3x5 font keeps labels and floating combat text in the same pixel
// medium as the sprites, without relying on a platform font or an asset.
const GLYPHS = {
  A: ['010', '101', '111', '101', '101'], B: ['110', '101', '110', '101', '110'],
  C: ['011', '100', '100', '100', '011'], D: ['110', '101', '101', '101', '110'],
  E: ['111', '100', '110', '100', '111'], F: ['111', '100', '110', '100', '100'],
  G: ['011', '100', '101', '101', '011'], H: ['101', '101', '111', '101', '101'],
  I: ['111', '010', '010', '010', '111'], J: ['001', '001', '001', '101', '010'],
  K: ['101', '101', '110', '101', '101'], L: ['100', '100', '100', '100', '111'],
  M: ['101', '111', '111', '101', '101'], N: ['101', '111', '111', '101', '101'],
  O: ['010', '101', '101', '101', '010'], P: ['110', '101', '110', '100', '100'],
  Q: ['010', '101', '101', '111', '011'], R: ['110', '101', '110', '101', '101'],
  S: ['011', '100', '010', '001', '110'], T: ['111', '010', '010', '010', '010'],
  U: ['101', '101', '101', '101', '111'], V: ['101', '101', '101', '101', '010'],
  W: ['101', '101', '111', '111', '101'], X: ['101', '101', '010', '101', '101'],
  Y: ['101', '101', '010', '010', '010'], Z: ['111', '001', '010', '100', '111'],
  0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'],
  2: ['110', '001', '010', '100', '111'], 3: ['110', '001', '010', '001', '110'],
  4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '110', '001', '110'],
  6: ['011', '100', '111', '101', '111'], 7: ['111', '001', '010', '010', '010'],
  8: ['111', '101', '111', '101', '111'], 9: ['111', '101', '111', '001', '110'],
  ':': ['000', '010', '000', '010', '000'], '.': ['000', '000', '000', '000', '010'],
  '/': ['001', '001', '010', '100', '100'], '-': ['000', '000', '111', '000', '000'],
  '—': ['000', '000', '111', '000', '000'], '–': ['000', '000', '111', '000', '000'],
  '−': ['000', '000', '111', '000', '000'],
  '+': ['000', '010', '111', '010', '000'], '!': ['010', '010', '010', '000', '010'],
  '?': ['110', '001', '010', '000', '010'], '%': ['101', '001', '010', '100', '101'],
  '(': ['001', '010', '010', '010', '001'], ')': ['100', '010', '010', '010', '100'],
  ',': ['000', '000', '000', '010', '100'], "'": ['010', '010', '000', '000', '000'],
  '’': ['010', '010', '000', '000', '000'],
  '>': ['100', '010', '001', '010', '100'], '<': ['001', '010', '100', '010', '001'],
  '=': ['000', '111', '000', '111', '000'], '_': ['000', '000', '000', '000', '111'],
  ' ': ['000', '000', '000', '000', '000'],
};
const FONT = {};
for (const [character, rows] of Object.entries(GLYPHS)) FONT[character] = compile(rows);

function textWidth(value, scale = 1) {
  const length = String(value == null ? '' : value).length;
  return length ? (length * 4 - 1) * scale : 0;
}

function paintText(ctx, value, x, y, color, scale, alpha) {
  const string = String(value == null ? '' : value).toUpperCase();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  for (let index = 0; index < string.length; index += 1) {
    const glyph = FONT[string[index]] || FONT['?'];
    for (const pixel of glyph.pixels) {
      if (pixel.key === '1') ctx.fillRect(Math.round(x + (index * 4 + pixel.x) * scale), Math.round(y + pixel.y * scale), scale, scale);
    }
  }
  ctx.globalAlpha = 1;
}

function text(ctx, value, x, y, color = PALETTE.text, scale = 1, align = 'left', alpha = 1, shadow = false) {
  const string = String(value == null ? '' : value);
  const size = Math.max(1, Math.round(scale));
  const width = textWidth(string, size);
  let start = x;
  if (align === 'center') start -= width / 2;
  else if (align === 'right') start -= width;
  if (shadow) {
    const outline = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]];
    for (const [dx, dy] of outline) paintText(ctx, string, start + dx * size, y + dy * size, PALETTE.ink, size, alpha);
  }
  paintText(ctx, string, start, y, color, size, alpha);
  return width;
}

function short(value, maximum) {
  const string = String(value == null ? '' : value);
  return string.length > maximum ? string.slice(0, maximum) : string;
}

function panel(ctx, x, y, width, height, accent = PALETTE.panelLight) {
  rect(ctx, x, y, width, height, PALETTE.deep, 0.94);
  rect(ctx, x, y, width, 1, accent, 0.9);
  rect(ctx, x, y + height - 1, width, 1, PALETTE.ink, 0.9);
  rect(ctx, x, y, 1, height, accent, 0.65);
  rect(ctx, x + width - 1, y, 1, height, PALETTE.ink, 0.9);
}

function normalizeStory(value) {
  let candidate = value;
  if (candidate && typeof candidate === 'object') candidate = candidate.id || candidate.kind || candidate.variant || candidate.name;
  const key = String(candidate || '').toLowerCase();
  if (key === 'cult' || key === 'cultist' || key === 'hierophant') return 'cult';
  if (key === 'necromancer' || key === 'necro' || key === 'hollow') return 'necromancer';
  if (key === 'dragon' || key === 'wyrm' || key === 'ashwing') return 'dragon';
  return STORY_DEFS[key] ? key : '';
}

function questData(combat) {
  return combat && combat.quest && typeof combat.quest === 'object' ? combat.quest : {};
}

function storyKeyFor(combat, actor = null) {
  const quest = questData(combat);
  const candidates = actor ? [actor.variant, actor.story, actor.kind] : [];
  candidates.push(
    combat && combat.story,
    combat && combat.storyId,
    quest.story,
    quest.storyId,
    quest.tag,
    quest.variant,
    quest.antagonist,
  );
  for (const candidate of candidates) {
    const key = normalizeStory(candidate);
    if (key) return key;
  }
  if (!actor && combat && Array.isArray(combat.enemies)) {
    for (const enemy of combat.enemies) {
      const key = normalizeStory(enemy && (enemy.variant || enemy.kind));
      if (key) return key;
    }
  }
  return '';
}

function bossKindFor(actor, combat) {
  if (!actor) return '';
  const kind = String(actor.kind || '').toLowerCase();
  const variant = String(actor.variant || '').toLowerCase();
  const directKind = normalizeStory(kind);
  if (directKind) return directKind === 'cult' ? 'cultist' : directKind;
  const directVariant = normalizeStory(variant);
  if (!kind && directVariant) return directVariant === 'cult' ? 'cultist' : directVariant;
  if (kind === 'boss' || kind === 'finalboss' || kind === 'final_boss' || variant === 'boss') {
    const story = storyKeyFor(combat, actor) || 'dragon';
    return story === 'cult' ? 'cultist' : story;
  }
  return '';
}

const LEGACY_SCENE_BY_BIOME = Object.freeze({
  grass: 'forest',
  stone: 'hallway',
  crypt: 'necromancer-main-room',
  ember: 'dragon-den',
  cult: 'cultist-ritual-room',
  'necromancer-main': 'necromancer-main-room',
  'cultist-ritual': 'cultist-ritual-room',
});

function canonicalSceneId(value) {
  const sceneId = String(value == null ? '' : value);
  return Object.prototype.hasOwnProperty.call(SCENE_ART, sceneId) ? sceneId : '';
}

function sceneIdFor(combat) {
  const hasSceneId = combat && combat.sceneId !== undefined && combat.sceneId !== null;
  if (hasSceneId) return canonicalSceneId(combat.sceneId) || 'hallway';

  // Only old fixtures without a sceneId use the former biome/story hints.
  const quest = questData(combat);
  const legacy = String((combat && (combat.biome || combat.terrain)) || quest.biome || quest.terrain || '').toLowerCase();
  if (legacy) {
    const canonical = canonicalSceneId(legacy);
    if (canonical) return canonical;
    return Object.prototype.hasOwnProperty.call(LEGACY_SCENE_BY_BIOME, legacy)
      ? LEGACY_SCENE_BY_BIOME[legacy]
      : 'hallway';
  }
  const story = storyKeyFor(combat);
  if (story === 'necromancer') return 'necromancer-main-room';
  if (story === 'dragon') return 'dragon-den';
  if (story === 'cult') return 'cultist-ritual-room';
  return 'hallway';
}

function sceneSeed(sceneId) {
  const text = String(sceneId);
  const sceneIndex = Math.max(0, SCENE_IDS.indexOf(sceneId));
  let hash = (2166136261 ^ Math.imul(sceneIndex + 1, 2654435761)) >>> 0;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function positiveModulo(value, modulus) {
  const divisor = Math.max(1, Math.floor(Number(modulus) || 1));
  return ((Number(value) % divisor) + divisor) % divisor;
}

function weightedTile(scene, seed, column, row) {
  const tiles = Array.isArray(scene.tiles) ? scene.tiles : [];
  let total = 0;
  for (const tile of tiles) {
    const weight = Math.round(numberOr(tile && tile.weight, 0));
    if (tile && DATA_TILES[tile.matrix] && weight > 0) total += weight;
  }
  if (total <= 0) return DATA_TILES.flagA || null;
  let hash = (seed ^ Math.imul(column + 1, 73856093) ^ Math.imul(row + 1, 19349663)) >>> 0;
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177) >>> 0;
  const selector = positiveModulo(hash ^ (hash >>> 16), total);
  let cumulative = 0;
  for (const tile of tiles) {
    const weight = Math.round(numberOr(tile && tile.weight, 0));
    if (!tile || !DATA_TILES[tile.matrix] || weight <= 0) continue;
    cumulative += weight;
    if (selector < cumulative) return DATA_TILES[tile.matrix];
  }
  return DATA_TILES.flagA || null;
}

function blitSceneMatrix(ctx, sprite, sceneId, x, y, options = {}) {
  if (!sprite) return;
  const palette = DATA_PALETTES[sceneId] || DATA_PALETTES.hallway;
  const scale = Math.max(1, Math.round(numberOr(options.scale, 1)));
  const baseAlpha = clamp(numberOr(options.alpha, 1), 0, 1);
  if (baseAlpha <= 0 || !palette) return;
  const flipX = !!options.flipX;
  const flipY = !!options.flipY;
  const quiet = options.quiet === true;
  const central = options.central === true;
  const items = sprite.runs || sprite.pixels;
  for (const pixel of items) {
    const runWidth = pixel.width || 1;
    const role = MATRIX_ROLE_KEYS[pixel.key];
    let alpha = baseAlpha;
    if (quiet && central && role !== 'floor' && role !== 'floorAlt' && role !== 'floorDark') alpha *= 0.18;
    else if (quiet && (role === 'grid' || role === 'detail')) alpha *= 0.38;
    else if (quiet && role === 'ambient') alpha *= 0.35;
    if (central) alpha *= clamp(numberOr(options.centralFade, 1), 0, 1);
    if (alpha <= 0) continue;
    const px = flipX ? sprite.width - pixel.x - runWidth : pixel.x;
    const py = flipY ? sprite.height - 1 - pixel.y : pixel.y;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = options.override || palette[pixel.key] || PALETTE.muted;
    ctx.fillRect(Math.round(x + px * scale), Math.round(y + py * scale), runWidth * scale, scale);
  }
  ctx.globalAlpha = 1;
}

function drawAmbient(ctx, scene, sceneId, seconds) {
  const ambient = scene.ambient;
  if (!ambient || !ambient.area) return;
  const area = ambient.area;
  const x0 = Math.round(numberOr(area.x, 0) * TILE);
  const y0 = Math.round(numberOr(area.y, 0) * TILE);
  const width = Math.min(Math.round(numberOr(area.w, 0) * TILE), WIDTH - x0);
  const height = Math.min(Math.round(numberOr(area.h, 0) * TILE), HEIGHT - y0);
  if (width <= 0 || height <= 0) return;
  const density = clamp(numberOr(ambient.density, 0.2), 0, 1);
  const speed = Math.max(0.01, numberOr(ambient.speed, 0.3));
  const count = Math.min(48, Math.max(1, Math.round((width / TILE) * (height / TILE) * density * 0.35)));
  const color = scene.palette[ambient.role] || scene.palette.ambient;
  const seed = sceneSeed(sceneId);
  const type = String(ambient.type || 'mote').toLowerCase();
  for (let index = 0; index < count; index += 1) {
    const step = Math.floor(seconds * speed * (1 + (index % 3)) * 4);
    const x = x0 + positiveModulo(index * 37 + seed + step * (index % 2 ? 1 : -1), width);
    let y = y0 + positiveModulo(index * 29 + seed + step * 2, height);
    let alpha = 0.1 + 0.08 * (0.5 + 0.5 * Math.sin(seconds * 2 + index));
    let w = 1;
    let h = 1;
    if (type === 'drip') {
      y = y0 + positiveModulo(index * 31 + step * 3, height);
      h = 3;
      alpha *= 0.8;
    } else if (type === 'ember') {
      y = y0 + height - 1 - positiveModulo(index * 31 + step * 3, height);
      alpha *= 1.1;
    } else if (type === 'fog') {
      w = 8;
      alpha *= 0.35;
    } else if (type === 'leaf') {
      w = 2;
      y += Math.round(Math.sin(seconds + index) * 2);
    } else if (type === 'spore' || type === 'spark') {
      w = index % 3 === 0 ? 2 : 1;
      h = w;
      alpha *= 0.8;
    }
    const central = x >= TILE * 4 && x < TILE * 26 && y >= TILE * 3 && y < TILE * 14;
    rect(ctx, x, y, w, h, color, central ? alpha * 0.45 : alpha);
  }
}

function centralTile(column, row) {
  return column >= 4 && column < 26 && row >= 3 && row < 14;
}

function intersectsCentral(x, y, width, height) {
  return x < 26 * TILE && x + width > 4 * TILE && y < 14 * TILE && y + height > 3 * TILE;
}

// Structured regions are deterministic tile overlays, not a second biome
// renderer. They provide water, carpet, paths, and wall bands while the
// weighted base tiles remain quiet underneath them.
function drawRegions(ctx, scene, sceneId) {
  const regions = Array.isArray(scene.regions) ? scene.regions : [];
  for (const region of regions) {
    if (!region) continue;
    const sprite = DATA_TILES[region.matrix];
    if (!sprite) continue;
    const startX = Math.round(numberOr(region.x, 0));
    const startY = Math.round(numberOr(region.y, 0));
    const width = Math.max(0, Math.round(numberOr(region.w, 0)));
    const height = Math.max(0, Math.round(numberOr(region.h, 0)));
    for (let row = 0; row < height; row += 1) {
      for (let column = 0; column < width; column += 1) {
        const tileX = startX + column;
        const tileY = startY + row;
        blitSceneMatrix(ctx, sprite, sceneId, tileX * TILE, tileY * TILE, {
          alpha: numberOr(region.alpha, 1),
          flipX: !!region.flipX,
          flipY: !!region.flipY,
          quiet: region.quiet === true,
          central: centralTile(tileX, tileY),
          centralFade: numberOr(region.centralFade, 1),
        });
      }
    }
    if (region.borderRole) {
      const x = startX * TILE;
      const y = startY * TILE;
      const pixelWidth = width * TILE;
      const pixelHeight = height * TILE;
      const central = intersectsCentral(x, y, pixelWidth, pixelHeight);
      const fade = central ? clamp(numberOr(region.centralFade, 1), 0, 1) : 1;
      const color = scene.palette[region.borderRole] || scene.palette.detail;
      const alpha = numberOr(region.borderAlpha, 0.5) * fade;
      rect(ctx, x, y, pixelWidth, 1, color, alpha);
      rect(ctx, x, y + pixelHeight - 1, pixelWidth, 1, color, alpha);
      rect(ctx, x, y, 1, pixelHeight, color, alpha);
      rect(ctx, x + pixelWidth - 1, y, 1, pixelHeight, color, alpha);
    }
  }
}

function drawLandmarks(ctx, scene, sceneId) {
  const landmarks = Array.isArray(scene.landmarks) ? scene.landmarks : [];
  // Floor decals sit below solid silhouettes. Both are still below the ring,
  // zones, actors, and projectiles in the main render order.
  for (const layer of ['floor', 'object']) {
    for (const landmark of landmarks) {
      if (!landmark || !landmark.anchor || (landmark.layer || 'object') !== layer) continue;
      const sprite = DATA_LANDMARKS[landmark.matrix];
      if (!sprite) continue;
      const scale = Math.max(1, Math.round(numberOr(landmark.scale, 1)));
      const x = numberOr(landmark.anchor.x, 0) * TILE;
      const y = numberOr(landmark.anchor.y, 0) * TILE;
      const central = intersectsCentral(x, y, sprite.width * scale, sprite.height * scale);
      // Cast a crisp offset silhouette below solid scenery, never below floor markings.
      if (layer === 'object') {
        blitSceneMatrix(ctx, sprite, sceneId, x + scale, y + scale * 2, {
          scale, flipX: landmark.flipX, flipY: landmark.flipY,
          override: scene.palette.landmarkDark, alpha: 0.48 * landmark.alpha,
        });
      }
      blitSceneMatrix(ctx, sprite, sceneId, x, y, {
        flipX: !!landmark.flipX,
        flipY: !!landmark.flipY,
        scale,
        alpha: numberOr(landmark.alpha, 1),
        central,
        centralFade: layer === 'floor' ? numberOr(landmark.centralFade, 0.55) : 1,
      });
    }
  }
}

function drawStaticScene(ctx, scene, sceneId) {
  const seed = sceneSeed(sceneId);
  rect(ctx, 0, 0, WIDTH, HEIGHT, scene.palette.floor);
  const columns = Math.ceil(WIDTH / TILE);
  const rows = Math.ceil(HEIGHT / TILE);
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const central = centralTile(column, row);
      blitSceneMatrix(ctx, weightedTile(scene, seed, column, row), sceneId, column * TILE, row * TILE, {
        alpha: 0.94,
        quiet: true,
        central,
      });
    }
  }
  drawRegions(ctx, scene, sceneId);
  // Stepped edge shading stays below all combat cues.
  for (const inset of [8, 20, 36]) {
    const shade = scene.palette.landmarkDark;
    rect(ctx, 0, 0, WIDTH, inset, shade, 0.13);
    rect(ctx, 0, HEIGHT - inset, WIDTH, inset, shade, 0.13);
    rect(ctx, 0, 0, inset, HEIGHT, shade, 0.13);
    rect(ctx, WIDTH - inset, 0, inset, HEIGHT, shade, 0.13);
  }
  paintCourt(ctx, sceneId, rect, () => drawLandmarks(ctx, scene, sceneId));
}

function drawSceneBorder(ctx, scene) {
  rect(ctx, 0, 0, WIDTH, 3, PALETTE.ink, 0.62);
  rect(ctx, 0, HEIGHT - 3, WIDTH, 3, PALETTE.ink, 0.62);
  rect(ctx, 0, 0, 3, HEIGHT, PALETTE.ink, 0.62);
  rect(ctx, WIDTH - 3, 0, 3, HEIGHT, PALETTE.ink, 0.62);
  for (let x = 0; x < WIDTH; x += TILE) {
    rect(ctx, x + 2, 0, 8, 2, scene.palette.detail, 0.35);
    rect(ctx, x + 5, HEIGHT - 2, 8, 2, scene.palette.detail, 0.3);
  }
}

function drawScene(ctx, combat, seconds, cacheState = null) {
  const sceneId = sceneIdFor(combat);
  const scene = SCENE_ART[sceneId] || SCENE_ART.hallway;
  if (cacheState && cacheState.enabled) {
    let cachedScene = cacheState.arenas.get(sceneId);
    if (cachedScene) {
      cacheState.stats.arenaHits += 1;
    } else {
      cacheState.stats.arenaMisses += 1;
      const offscreen = createOffscreenCanvas(WIDTH, HEIGHT, cacheState.createCanvas);
      if (offscreen) {
        drawStaticScene(offscreen.ctx, scene, sceneId);
        cachedScene = offscreen.canvas;
        cacheState.arenas.set(sceneId, cachedScene);
      }
    }
    if (cachedScene) {
      ctx.globalAlpha = 1;
      ctx.drawImage(cachedScene, 0, 0);
      drawAmbient(ctx, scene, sceneId, seconds);
      drawSceneBorder(ctx, scene);
      return;
    }
  }
  drawStaticScene(ctx, scene, sceneId);
  drawAmbient(ctx, scene, sceneId, seconds);
  drawSceneBorder(ctx, scene);
}

const ENEMY_PALETTE_CACHE = createCache(16);

function enemyPalette(combat, actor) {
  const storyId = storyKeyFor(combat, actor);
  const key = storyId || 'default';
  const cached = ENEMY_PALETTE_CACHE.get(key);
  if (cached) return cached;
  const story = STORY_DEFS[storyId];
  const color = story ? story.color : PALETTE.ember;
  const palette = {
    ...BASE_PALETTE,
    k: '#100a1a', X: '#515177', x: '#302341', m: '#8797be', M: '#c2d2ec',
    B: '#dfbf8c', v: '#55ffe0', V: '#c5fff3',
    c: shadeColor(color, 0.72),
    C: shadeColor(color, 0.42),
    a: story ? shadeColor(color, 1.35) : PALETTE.gold,
    r: '#f54444',
    R: '#ffba5e',
  };
  if (storyId === 'necromancer') {
    Object.assign(palette, { n: '#7162b7', N: '#c4a0fa', c: '#5d428d', C: '#322357',
      B: '#abbcbf', g: '#d49b4e', G: '#ffe996', v: '#14eac3', V: '#c1fff4' });
  } else if (storyId === 'dragon') {
    Object.assign(palette, { c: '#a1253a', C: '#501531', r: '#ef4833', R: '#ff9960' });
  } else if (storyId === 'cult') {
    Object.assign(palette, { c: '#86204a', C: '#401636', r: '#d52a5f', R: '#ff7864' });
  }
  PALETTE_IDS.set(palette, `enemy:${key}`);
  return ENEMY_PALETTE_CACHE.set(key, palette);
}

function pixelDisc(ctx, x, y, radius, color, alpha = 1) {
  const r = Math.max(1, Math.round(radius));
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  for (let dy = -r; dy <= r; dy += 1) {
    const dx = Math.floor(Math.sqrt(Math.max(0, r * r - dy * dy)));
    ctx.fillRect(Math.round(x - dx), Math.round(y + dy), dx * 2 + 1, 1);
  }
  ctx.globalAlpha = 1;
}

function pixelRing(ctx, x, y, radius, color, alpha = 1, thickness = 1, options = {}) {
  const r = Math.max(1, Math.round(radius));
  const edge = Math.max(1, Math.round(thickness));
  const dash = options && Array.isArray(options.dash) ? options.dash : null;
  const on = dash ? Math.max(0, Math.round(numberOr(dash[0], 0))) : 0;
  const off = dash ? Math.max(0, Math.round(numberOr(dash[1], 0))) : 0;
  const period = on + off;
  const phase = Math.round(numberOr(options && options.phase, 0));
  let index = 0;
  const plot = (px, py, width, height) => {
    const current = index;
    index += 1;
    if (period > 0 && positiveModulo(current + phase, period) >= on) return;
    ctx.fillRect(Math.round(px), Math.round(py), width, height);
  };
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  for (let dy = -r; dy <= r; dy += 1) {
    const dx = Math.floor(Math.sqrt(Math.max(0, r * r - dy * dy)));
    plot(x - dx, y + dy, edge, 1);
    plot(x + dx - edge + 1, y + dy, edge, 1);
  }
  for (let dx = -r; dx <= r; dx += 1) {
    const dy = Math.floor(Math.sqrt(Math.max(0, r * r - dx * dx)));
    plot(x + dx, y - dy, 1, edge);
    plot(x + dx, y + dy - edge + 1, 1, edge);
  }
  ctx.globalAlpha = 1;
}

function pixelLine(ctx, x0, y0, x1, y1, color, alpha = 1, step = 4) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const length = Math.hypot(dx, dy);
  if (length <= 0.001) {
    rect(ctx, x0, y0, 1, 1, color, alpha);
    return;
  }
  const nx = dx / length;
  const ny = dy / length;
  for (let distance = 0; distance <= length; distance += Math.max(1, step)) {
    rect(ctx, x0 + nx * distance, y0 + ny * distance, 1, 1, color, alpha);
  }
}

function drawLeaderRangeRing(ctx, combat, cacheState = null) {
  const party = combat && Array.isArray(combat.party) ? combat.party : [];
  const leader = party[0];
  if (!leader || leader.classId !== 'leader' || leader.down || leader.downed) return;
  if (!Number.isFinite(Number(leader.hp)) || Number(leader.hp) <= 0) return;
  const range = Number(leader.range);
  const x = Number(leader.x);
  const y = Number(leader.y);
  if (!Number.isFinite(range) || range <= 0 || !Number.isFinite(x) || !Number.isFinite(y)) return;
  const radius = Math.max(1, Math.round(range));
  const dash = { dash: [2, 3], phase: 0 };
  if (cacheState && cacheState.enabled) {
    let entry = cacheState.rings.get(radius);
    if (entry) {
      cacheState.stats.ringHits += 1;
    } else {
      cacheState.stats.ringMisses += 1;
      const pad = radius + 2;
      const size = pad * 2 + 1;
      const offscreen = createOffscreenCanvas(size, size, cacheState.createCanvas);
      if (offscreen) {
        pixelRing(offscreen.ctx, pad, pad, radius + 1, PALETTE.ink, 0.18, 1, dash);
        pixelRing(offscreen.ctx, pad, pad, radius, CLASS_DEFS.leader.color || PALETTE.gold, 0.28, 1, dash);
        entry = { canvas: offscreen.canvas, pad };
        cacheState.rings.set(radius, entry);
      }
    }
    if (entry) {
      ctx.globalAlpha = 1;
      ctx.drawImage(entry.canvas, Math.round(x) - entry.pad, Math.round(y) - entry.pad);
      return;
    }
  }
  pixelRing(ctx, x, y, radius + 1, PALETTE.ink, 0.18, 1, dash);
  pixelRing(ctx, x, y, radius, CLASS_DEFS.leader.color || PALETTE.gold, 0.28, 1, dash);
}

function zoneProgress(zone) {
  if (Number.isFinite(Number(zone.progress))) return clamp(Number(zone.progress), 0, 1);
  const duration = Math.max(0.001, numberOr(zone.max ?? zone.duration ?? zone.maxTime, 1));
  const remaining = zone.t ?? zone.remaining ?? zone.life ?? zone.time;
  if (remaining !== undefined && Number.isFinite(Number(remaining))) return clamp(1 - Number(remaining) / duration, 0, 1);
  const elapsed = zone.elapsed ?? zone.age;
  if (elapsed !== undefined && Number.isFinite(Number(elapsed))) return clamp(Number(elapsed) / duration, 0, 1);
  return 0.35;
}

function drawZones(ctx, combat, seconds) {
  const zones = combat && Array.isArray(combat.zones) ? combat.zones : [];
  for (let index = 0; index < zones.length; index += 1) {
    const zone = zones[index];
    if (!zone || !Number.isFinite(Number(zone.x)) || !Number.isFinite(Number(zone.y))) continue;
    const x = Number(zone.x);
    const y = Number(zone.y);
    const radius = Math.max(3, numberOr(zone.r ?? zone.radius, 24));
    const friendly = zone.friendly === true || zone.hostile === false || zone.team === 'party';
    const color = friendly ? PALETTE.heal : PALETTE.danger;
    const core = friendly ? '#d8ffe5' : '#fff4d6';
    const progress = zoneProgress(zone);
    const pulse = clamp(0.72 + 0.28 * Math.sin(seconds * 8 + index), 0, 1);
    if (zone.shape === 'rect' || zone.width || zone.w) {
      const width = Math.max(4, numberOr(zone.width ?? zone.w, radius * 2));
      const height = Math.max(4, numberOr(zone.height ?? zone.h, radius * 2));
      const left = x - width / 2;
      const top = y - height / 2;
      rect(ctx, left, top, width, height, color, 0.1 + progress * 0.13);
      rect(ctx, left - 1, top - 1, width + 2, 3, PALETTE.ink, 0.85);
      rect(ctx, left - 1, top + height - 2, width + 2, 3, PALETTE.ink, 0.85);
      rect(ctx, left - 1, top - 1, 3, height + 2, PALETTE.ink, 0.85);
      rect(ctx, left + width - 2, top - 1, 3, height + 2, PALETTE.ink, 0.85);
      rect(ctx, left, top, width, 1, color, pulse);
      rect(ctx, left, top + height - 1, width, 1, color, pulse);
      rect(ctx, left, top, 1, height, color, pulse);
      rect(ctx, left + width - 1, top, 1, height, color, pulse);
      rect(ctx, left + 3, top + 3, Math.max(0, width * progress - 6), Math.max(0, height - 6), color, 0.1);
      rect(ctx, x - 1, y - 1, 3, 3, core, 0.9);
      rect(ctx, x - 4, y, 9, 1, core, 0.55);
      rect(ctx, x, y - 4, 1, 9, core, 0.55);
    } else {
      const inner = Math.max(2, radius * (0.15 + progress * 0.85));
      pixelDisc(ctx, x, y, radius, color, 0.08 + progress * 0.13);
      pixelRing(ctx, x, y, radius + 1, PALETTE.ink, 0.82, 3);
      pixelRing(ctx, x, y, radius, color, 0.72 + pulse * 0.25, 2);
      pixelRing(ctx, x, y, inner + 1, PALETTE.ink, 0.55, 2);
      pixelRing(ctx, x, y, inner, color, 0.7, 1);
      const tick = Math.max(2, Math.round(radius * 0.18));
      rect(ctx, x - 2, y - radius - tick - 1, 5, tick + 2, PALETTE.ink, 0.75);
      rect(ctx, x - 2, y + radius - 1, 5, tick + 2, PALETTE.ink, 0.75);
      rect(ctx, x - radius - tick - 1, y - 2, tick + 2, 5, PALETTE.ink, 0.75);
      rect(ctx, x + radius - 1, y - 2, tick + 2, 5, PALETTE.ink, 0.75);
      rect(ctx, x - 1, y - radius - tick, 3, tick, color, pulse);
      rect(ctx, x - 1, y + radius + 1, 3, tick, color, pulse);
      rect(ctx, x - radius - tick, y - 1, tick, 3, color, pulse);
      rect(ctx, x + radius + 1, y - 1, tick, 3, color, pulse);
      rect(ctx, x - 1, y - 1, 3, 3, core, 0.92);
      rect(ctx, x - 4, y, 9, 1, core, 0.6);
      rect(ctx, x, y - 4, 1, 9, core, 0.6);
    }
  }
}

function drawRelics(ctx, combat, seconds, cacheState = null) {
  const relics = combat && Array.isArray(combat.relics) ? combat.relics : [];
  for (let index = 0; index < relics.length; index += 1) {
    const relic = relics[index];
    if (!relic || !Number.isFinite(Number(relic.x)) || !Number.isFinite(Number(relic.y))) continue;
    const x = Number(relic.x);
    const y = Number(relic.y);
    const bob = Math.round(Math.sin(seconds * 3 + index * 1.7) * 2);
    const pulse = 0.5 + 0.5 * Math.sin(seconds * 4 + index);
    pixelDisc(ctx, x, y + 3, 13, PALETTE.gold, 0.05 + pulse * 0.05);
    blitCenteredCached(ctx, cacheState, RELIC_SPRITE, BASE_PALETTE, x, y - 3 + bob, { scale: 1 });
    const sparkle = Math.sin(seconds * 6 + index) > 0 ? 2 : 1;
    rect(ctx, x - 10, y - 10 + bob, sparkle, 1, PALETTE.text, 0.8);
    rect(ctx, x - 10 + Math.floor(sparkle / 2), y - 11 + bob, 1, sparkle + 2, PALETTE.text, 0.8);
    rect(ctx, x + 9, y - 1 - bob, 1, 3, PALETTE.gold, 0.65);
    rect(ctx, x - 2, y - 18 - bob, 5, 2, PALETTE.gold, 0.8);
    rect(ctx, x, y - 20 - bob, 1, 2, PALETTE.text, 0.8);
  }
}

function attackPose(actor) {
  const interval = Number(actor.attackInterval);
  const timer = Number(actor.attackTimer);
  if (!Number.isFinite(interval) || interval <= 0 || !Number.isFinite(timer) || timer <= 0) return false;
  const elapsed = interval - timer;
  return elapsed >= 0 && elapsed <= 0.16;
}

function actorVisual(actor, combat, isParty, index, seconds) {
  const radius = Math.max(2, numberOr(actor.r, isParty ? 7 : 8));
  const bossKind = isParty ? '' : bossKindFor(actor, combat);
  const kind = String(actor.kind || actor.variant || (isParty ? actor.classId : 'grunt') || 'grunt').toLowerCase();
  const faceX = numberOr(actor.faceX, 1);
  const faceY = numberOr(actor.faceY, 0);
  let sprite;
  let gear = null;
  let weapon = null;
  let weaponOverlay = null;
  let weaponOffsetX = 0;
  let weaponOffsetY = 0;
  let weaponFlipY = false;
  let palette;
  let scale = radius >= 18 ? 2 : 1;
  if (isParty) {
    const classId = CLASS_DEFS[actor.classId] ? actor.classId : 'leader';
    const posing = attackPose(actor);
    const vertical = Math.abs(faceY) > Math.abs(faceX);
    sprite = COMBAT_HEROES[classId] || COMBAT_HEROES.leader;
    if (classId === 'rogue') gear = posing ? ROGUE_THROW_GEAR : ROGUE_BLADES;
    palette = CLASS_PALETTES[classId] || CLASS_PALETTES.leader;
    if (classId === 'vanguard') {
      weapon = VANGUARD_SPEAR_IDLE;
      weaponFlipY = vertical && faceY < 0;
      if (posing) {
        weaponOverlay = VANGUARD_THRUST_OVERLAY;
        weaponOffsetX = vertical ? 0 : (faceX < 0 ? -4 : 4);
        weaponOffsetY = vertical ? Math.sign(faceY) * 3 : 0;
      }
    }
  } else if (bossKind) {
    sprite = BOSS_SPRITES[bossKind] || BOSS_SPRITES.dragon;
    palette = enemyPalette(combat, { ...actor, variant: bossKind === 'cultist' ? 'cult' : bossKind });
    scale = radius >= 40 ? 3 : 2;
  } else {
    sprite = ENEMY_SPRITES[kind] || ENEMY_SPRITES.grunt;
    palette = enemyPalette(combat, actor);
  }
  const bob = actor.down ? 0 : (Math.sin(seconds * 5 + index * 1.9) > 0.72 ? -1 : 0);
  const foot = Number(actor.y) + radius * (bossKind ? 0.9 : 0.72);
  const left = Number(actor.x) - sprite.width * scale / 2;
  const top = foot - sprite.height * scale + bob;
  return {
    radius, bossKind, kind, sprite, gear, weapon, weaponOverlay, weaponOffsetX, weaponOffsetY, weaponFlipY,
    palette, scale, left, top, foot, flipX: faceX < 0,
  };
}

function drawShadow(ctx, actor, visual) {
  const x = Number(actor.x);
  const y = visual.foot + 1;
  const radius = visual.radius * (visual.bossKind ? 1.25 : 0.9);
  rect(ctx, x - radius * 0.6, y - 3, radius * 1.2, 1, '#080919', 0.5);
  rect(ctx, x - radius, y - 2, radius * 2, 3, '#080919', 0.74);
  rect(ctx, x - radius * 0.7, y + 1, radius * 1.65, 2, '#080919', 0.62);
  rect(ctx, x + 1, y + 3, radius * 0.8, 1, '#080919', 0.4);
}

function drawHpBar(ctx, actor, visual, isParty) {
  if (visual.bossKind) return;
  const maximum = Math.max(1, numberOr(actor.maxHp ?? actor.max, numberOr(actor.hp, 1)));
  const hp = clamp(numberOr(actor.hp, 0), 0, maximum);
  const ratio = hp / maximum;
  const width = Math.round(clamp(visual.radius * 2.1, 16, visual.kind === 'brute' ? 30 : 24));
  const x = Math.round(Number(actor.x) - width / 2);
  const y = Math.round(Math.max(4, visual.top - 5));
  const color = isParty ? (ratio > 0.35 ? PALETTE.heal : PALETTE.gold) : (ratio > 0.35 ? PALETTE.ember : PALETTE.danger);
  rect(ctx, x - 1, y - 1, width + 2, 5, PALETTE.ink, 0.9);
  rect(ctx, x, y, width, 3, PALETTE.panelLight, 1);
  rect(ctx, x, y, width * ratio, 3, color, 1);
  rect(ctx, x, y, width * ratio, 1, shadeColor(color, 1.35), 0.8);
}

function drawActor(ctx, actor, combat, isParty, index, seconds, cacheState = null) {
  if (!actor || !Number.isFinite(Number(actor.x)) || !Number.isFinite(Number(actor.y))) return;
  const visual = actorVisual(actor, combat, isParty, index, seconds);
  drawShadow(ctx, actor, visual);
  const flash = actor.flash === true ? 1 : Math.max(0, numberOr(actor.flash, 0));
  if (actor.down) {
    const downScale = visual.bossKind ? 2 : visual.scale;
    const downLeft = Number(actor.x) - DOWN_SPRITE.width * downScale / 2;
    const downTop = visual.foot - DOWN_SPRITE.height * downScale;
    blitCached(ctx, cacheState, DOWN_SPRITE, visual.palette, downLeft, downTop, { scale: downScale, flipX: visual.flipX, alpha: 0.62 });
  } else {
    const { scale, flipX, palette, left, top } = visual;
    const lean = isParty ? (flipX ? 2 : -2) * clamp(flash / PARTY_HIT_SECONDS, 0, 1) : 0;
    const spearX = flipX ? -2 : 6;
    function drawLayers(override, alpha) {
      const options = { scale, flipX, lean, alpha, override };
      blitCached(ctx, cacheState, visual.sprite, palette, left, top, options);
      if (visual.gear) blitCached(ctx, cacheState, visual.gear, palette, left + 2, top + 5, options);
      if (visual.weapon) {
        options.flipY = visual.weaponFlipY;
        blitCached(ctx, cacheState, visual.weapon, palette, left + spearX, top + 6, options);
        if (visual.weaponOverlay) {
          blitCached(ctx, cacheState, visual.weaponOverlay, palette, left + spearX + visual.weaponOffsetX,
            top + 6 + visual.weaponOffsetY, { ...options, alpha: alpha * 0.84 });
        }
      }
    }
    drawLayers(null, 1);
    if (isParty && actor.classId === 'leader' && attackPose(actor)) {
      const phase = Math.min(2, Math.floor((actor.attackInterval - actor.attackTimer) * 18));
      const arc = SWORD_ARC[phase];
      const offset = phase === 1 ? 12 : 7;
      const arcX = actor.x + (flipX ? -offset - arc.width : offset);
      blitCached(ctx, cacheState, arc, palette, arcX, top + 3 + phase * 6, { flipX });
    }
    if (isParty && actor.ward > 0) {
      const x = actor.x + 7;
      const y = top + 2;
      const blue = actor.ward < 0.6 ? '#55849e' : '#8ceaff';
      rect(ctx, x - 1, y - 1, 9, 8, PALETTE.ink);
      rect(ctx, x, y, 7, 5, blue);
      rect(ctx, x + 1, y + 5, 5, 1, blue);
      rect(ctx, x + 2, y + 6, 3, 1, blue);
      rect(ctx, x + 1, y + 1, 5, 3, '#245080');
      rect(ctx, x + 3, y + 1, 1, 4, '#ffffff');
    }
    if (isParty && actor.bastion > 0) {
      const x = actor.x - 12;
      const y = top + 2;
      rect(ctx, x - 1, y - 1, 7, 9, PALETTE.ink, 0.9);
      rect(ctx, x, y, 5, 6, PALETTE.gold, 0.9);
      rect(ctx, x + 1, y + 6, 3, 2, PALETTE.gold, 0.9);
      rect(ctx, x + 2, y + 1, 1, 4, '#fff0b3', 0.9);
    }
    if (!isParty && actor.taunt > 0) {
      rect(ctx, actor.x + visual.radius + 2, actor.y - 5, 5, 5, PALETTE.ink, 0.85);
      rect(ctx, actor.x + visual.radius + 3, actor.y - 4, 3, 3, PALETTE.gold, 0.9);
    }
    if (!isParty && actor.snare > 0) {
      rect(ctx, actor.x - visual.radius - 6, actor.y - 5, 5, 5, PALETTE.ink, 0.85);
      rect(ctx, actor.x - visual.radius - 5, actor.y - 4, 3, 3, PALETTE.magic, 0.9);
    }
    if (flash > 0) drawLayers(PALETTE.text, clamp(flash * 7, 0.2, 0.86));
  }
  drawHpBar(ctx, actor, visual, isParty);
}

function drawActors(ctx, combat, seconds, cacheState = null) {
  const actors = [];
  const party = combat && Array.isArray(combat.party) ? combat.party : [];
  const enemies = combat && Array.isArray(combat.enemies) ? combat.enemies : [];
  party.forEach((actor, index) => actors.push({ actor, isParty: true, index, order: actors.length }));
  enemies.forEach((actor, index) => actors.push({ actor, isParty: false, index: index + party.length, order: actors.length }));
  actors.sort((a, b) => numberOr(a.actor && a.actor.y, 0) - numberOr(b.actor && b.actor.y, 0) || a.order - b.order);
  for (const entry of actors) drawActor(ctx, entry.actor, combat, entry.isParty, entry.index, seconds, cacheState);
}

const PROJECTILE_PALETTE_CACHE = createCache(64);

function projectilePalette(projectile, hostile) {
  const color = projectile.color || (hostile ? PALETTE.danger : PALETTE.magic);
  const heal = projectile.kind === 'heal';
  const key = `${color}|${hostile ? 1 : 0}|${heal ? 1 : 0}`;
  const cached = PROJECTILE_PALETTE_CACHE.get(key);
  if (cached) return cached;
  const palette = {
    ...BASE_PALETTE,
    a: color,
    b: hostile ? color : BASE_PALETTE.b,
    B: hostile ? BASE_PALETTE.w : BASE_PALETTE.B,
    A: shadeColor(color, 1.3),
    u: color,
    U: shadeColor(color, 1.3),
    r: color,
    R: shadeColor(color, 1.3),
    M: shadeColor(color, 1.35),
    m: color,
    v: heal ? PALETTE.heal : color,
    V: shadeColor(color, 1.35),
  };
  PALETTE_IDS.set(palette, `proj:${key}`);
  return PROJECTILE_PALETTE_CACHE.set(key, palette);
}

function drawProjectiles(ctx, combat, cacheState = null) {
  const projectiles = combat && Array.isArray(combat.projectiles) ? combat.projectiles : [];
  for (const projectile of projectiles) {
    if (!projectile || !Number.isFinite(Number(projectile.x)) || !Number.isFinite(Number(projectile.y))) continue;
    const x = Number(projectile.x);
    const y = Number(projectile.y);
    const vx = numberOr(projectile.vx, 0);
    const vy = numberOr(projectile.vy, 0);
    const hostile = projectile.hostile === true || projectile.friendly === false || projectile.team === 'enemy';
    const kind = String(projectile.kind || projectile.type || projectile.variant || projectile.classId || '').toLowerCase();
    const dagger = kind.includes('dagger') || kind.includes('rogue');
    let sprite = dagger ? PROJECTILE_SPRITES.dagger : PROJECTILE_SPRITES.bolt;
    if (!dagger && (kind.includes('arrow') || kind.includes('ranger') || kind.includes('shot'))) sprite = PROJECTILE_SPRITES.arrow;
    else if (!dagger && (kind.includes('heal') || kind.includes('mend'))) sprite = PROJECTILE_SPRITES.heal;
    else if (!dagger && (kind.includes('bone') || kind.includes('necro'))) sprite = PROJECTILE_SPRITES.bone;
    else if (!dagger && (kind.includes('fire') || kind.includes('dragon') || kind.includes('cult') || kind.includes('ember'))) sprite = PROJECTILE_SPRITES.fire;
    const palette = projectilePalette(projectile, hostile);
    const speed = Math.hypot(vx, vy);
    if (speed > 0.001) {
      const nx = vx / speed;
      const ny = vy / speed;
      const tailLength = dagger ? 2 : 3;
      for (let tail = tailLength; tail >= 1; tail -= 1) {
        const size = dagger ? 1 : (tail === 1 ? 2 : 1);
        const tailX = x - nx * tail * 3;
        const tailY = y - ny * tail * 3;
        const alpha = dagger ? 0.16 + (tailLength - tail) * 0.1 : 0.18 + (3 - tail) * 0.12;
        if (dagger) rect(ctx, tailX - (size + 1) / 2, tailY - (size + 1) / 2, size + 1, size + 1, PALETTE.ink, alpha * 0.55);
        rect(ctx, tailX - size / 2, tailY - size / 2, size, size, dagger ? palette.M : palette.a, alpha);
      }
    }
    const vertical = Math.abs(vy) > Math.abs(vx) * 1.4;
    const rotation = vertical ? (vy >= 0 ? 1 : 3) : (vx < 0 ? 2 : 0);
    const scale = numberOr(projectile.r ?? projectile.radius, 3) >= 7 ? 2 : 1;
    if (kind === 'piercing_shot') {
      const length = Math.hypot(vx, vy) || 1;
      const nx = vx / length;
      const ny = vy / length;
      for (const side of [-2, 2]) {
        rect(ctx, x - nx * 9 - ny * side, y - ny * 9 + nx * side, 2, 2, palette.a, 0.62);
        rect(ctx, x - nx * 13 - ny * side, y - ny * 13 + nx * side, 1, 1, '#fff4d6', 0.48);
      }
    }
    if (hostile) {
      blitCenteredCached(ctx, cacheState, sprite, palette, x, y, { scale, rotation, override: PALETTE.ink, outset: 1 });
    }
    blitCenteredCached(ctx, cacheState, sprite, palette, x, y, { scale, rotation, alpha: 0.96 });
  }
}

function effectProgress(effect) {
  if (Number.isFinite(Number(effect.progress))) return clamp(Number(effect.progress), 0, 1);
  const duration = Math.max(0.001, numberOr(effect.max ?? effect.duration ?? effect.maxLife, 1));
  const remaining = effect.t ?? effect.life ?? effect.remaining;
  if (remaining !== undefined && Number.isFinite(Number(remaining))) return clamp(1 - Number(remaining) / duration, 0, 1);
  const elapsed = effect.elapsed ?? effect.age;
  if (elapsed !== undefined && Number.isFinite(Number(elapsed))) return clamp(Number(elapsed) / duration, 0, 1);
  return 0.35;
}

// Threats use the same facing and travel distance as the combat simulation.
function drawWarnings(ctx, combat) {
  for (const enemy of combat.enemies || []) {
    const cd = enemy.cooldowns;
    if (!cd) continue;
    if (cd.windup > 0 || cd.chargeTime > 0) {
      const dx = cd.endX - enemy.x;
      const dy = cd.endY - enemy.y;
      const length = Math.hypot(dx, dy);
      pixelDisc(ctx, cd.endX, cd.endY, BRUTE_CHARGE.radius, PALETTE.danger, 0.14);
      pixelRing(ctx, cd.endX, cd.endY, BRUTE_CHARGE.radius + 1, PALETTE.ink, 0.75, 1);
      pixelRing(ctx, cd.endX, cd.endY, BRUTE_CHARGE.radius, PALETTE.danger, 0.9, 2);
      for (let d = enemy.r; d < length; d += 7) {
        const x = enemy.x + dx * d / length;
        const y = enemy.y + dy * d / length;
        const edgeX = dy * enemy.r / length;
        const edgeY = dx * enemy.r / length;
        rect(ctx, x + edgeX, y - edgeY, 2, 2, PALETTE.danger, 0.65);
        rect(ctx, x - edgeX, y + edgeY, 2, 2, PALETTE.danger, 0.65);
        rect(ctx, x - 2, y - 2, 5, 5, PALETTE.ink, 0.8);
        rect(ctx, x - 1, y - 1, 3, 3, cd.windup < 0.16 ? '#fff4d6' : PALETTE.danger);
      }
    }
    const volley = enemy.kind === 'boss' && cd.volley > 0 && cd.volley < 0.55;
    const aiming = (enemy.kind === 'shooter' && enemy.attackTimer > 0 && enemy.attackTimer < 0.35)
      || (volley && enemy.variant === 'necromancer');
    if (aiming) {
      let nearest = Infinity;
      let target = enemy.taunt > 0
        ? (combat.party || []).find((actor) => actor.id === enemy.tauntTargetId && !actor.down && actor.hp > 0)
        : null;
      if (target) {
        nearest = Math.hypot(target.x - enemy.x, target.y - enemy.y);
      } else {
        for (const actor of combat.party || []) {
          const distance = Math.hypot(actor.x - enemy.x, actor.y - enemy.y);
          if (!actor.down && distance < nearest) {
            nearest = distance;
            target = actor;
          }
        }
      }
      if (!target || (!volley && nearest > enemy.range)) continue;
      for (let d = enemy.r + 4; d < Math.min(nearest, enemy.r + 28); d += 6) {
        const x = enemy.x + (target.x - enemy.x) * d / nearest;
        const y = enemy.y + (target.y - enemy.y) * d / nearest;
        rect(ctx, x - 1, y - 1, 3, 3, PALETTE.ink);
        rect(ctx, x, y, 1, 1, PALETTE.danger);
      }
    } else if (volley) {
      pixelRing(ctx, enemy.x, enemy.y, enemy.r + 5, PALETTE.danger, 0.85, 1, { dash: [3, 6] });
    }
    if (volley || aiming) {
      const y = Math.max(3, enemy.y - enemy.r - 14);
      rect(ctx, enemy.x - 2, y - 1, 5, 9, PALETTE.ink);
      rect(ctx, enemy.x - 1, y, 3, 4, PALETTE.danger);
      rect(ctx, enemy.x - 1, y + 5, 3, 2, '#fff4d6');
    }
  }
}

function drawSkill(ctx, effect, p) {
  const { x, y, skill, color } = effect;
  const r = effect.radius * (0.55 + p * 0.45);
  const a = 0.85 * (1 - p);
  const capstoneRadius = Math.max(1, numberOr(effect.radius, 12));
  if (skill === 'challenge') {
    pixelRing(ctx, x, y, capstoneRadius, PALETTE.gold, a, 1, { dash: [4, 3] });
    pixelRing(ctx, x, y, Math.max(1, capstoneRadius - 3), color, a * 0.65, 1);
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      rect(ctx, x + dx * capstoneRadius - 1, y + dy * capstoneRadius - 1, 3, 3, PALETTE.gold, a);
    }
  } else if (skill === 'chain_mend') {
    const chain = Array.isArray(effect.chain) ? effect.chain : [];
    let previous = { x, y };
    for (const point of chain) {
      pixelLine(ctx, previous.x, previous.y, point.x, point.y, PALETTE.heal, a * 0.8, 4);
      rect(ctx, point.x - 3, point.y, 7, 2, PALETTE.heal, a);
      rect(ctx, point.x, point.y - 3, 2, 7, '#d8ffe5', a);
      previous = point;
    }
    if (!chain.length) pixelRing(ctx, x, y, capstoneRadius, PALETTE.heal, a, 1, { dash: [2, 4] });
  } else if (skill === 'star_snare') {
    pixelDisc(ctx, x, y, capstoneRadius, PALETTE.magic, a * 0.1);
    pixelRing(ctx, x, y, capstoneRadius, PALETTE.magic, a, 1, { dash: [2, 4] });
    for (let index = 0; index < 4; index += 1) {
      const angle = index * Math.PI / 2 + p * 0.5;
      rect(ctx, x + Math.cos(angle) * capstoneRadius - 1, y + Math.sin(angle) * capstoneRadius - 1,
        3, 3, '#f0d4ff', a);
    }
    rect(ctx, x - 4, y, 9, 1, PALETTE.magic, a * 0.8);
    rect(ctx, x, y - 4, 1, 9, PALETTE.magic, a * 0.8);
  } else if (skill === 'piercing_shot') {
    const dx = numberOr(effect.dirX, 1);
    const dy = numberOr(effect.dirY, 0);
    const length = Math.hypot(dx, dy) || 1;
    const nx = dx / length;
    const ny = dy / length;
    for (const offset of [-3, 0, 3]) {
      pixelLine(ctx, x - nx * 12 - ny * offset, y - ny * 12 + nx * offset,
        x + nx * 12 - ny * offset, y + ny * 12 + nx * offset, color, a * 0.85, 3);
    }
    rect(ctx, x + nx * 13 - 1, y + ny * 13 - 1, 3, 3, '#fff4d6', a);
  } else if (skill === 'knife_fan') {
    pixelRing(ctx, x, y, Math.max(1, capstoneRadius - 4), color, a * 0.45, 1, { dash: [2, 5] });
    for (let index = 0; index < 8; index += 1) {
      const angle = index * Math.PI / 4 + p * 0.35;
      const px = x + Math.cos(angle) * capstoneRadius;
      const py = y + Math.sin(angle) * capstoneRadius;
      rect(ctx, px - 1, py - 1, index % 2 ? 3 : 2, index % 2 ? 1 : 2,
        index % 2 ? color : '#ffd0b5', a);
    }
  } else if (skill === 'life_aura') {
    pixelRing(ctx, x, y, effect.radius, PALETTE.heal, a, 1, { dash: [3, 5] });
  } else if (skill === 'rally') {
    pixelRing(ctx, x, y, effect.radius, '#8ceaff', a, 1);
  } else if (skill === 'mend' || skill === 'sanctuary') {
    const count = skill === 'sanctuary' ? 3 : 1;
    for (let i = 0; i < count; i++) {
      const px = x + (i - (count - 1) / 2) * 11;
      const py = y - 10 - p * 10 - (i % 2) * 4;
      rect(ctx, px - 3, py, 7, 2, PALETTE.heal, a);
      rect(ctx, px, py - 3, 2, 7, PALETTE.heal, a);
    }
  } else if (skill === 'oathguard' || skill === 'guardian' || skill === 'shield_bash') {
    pixelRing(ctx, x, y, r, color, a, 1, { dash: [5, 3] });
    if (skill === 'guardian') pixelRing(ctx, x, y, r + 3, color, a / 2, 1);
  } else if (skill === 'hunters_mark' || skill === 'backstab') {
    for (const d of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const offset = skill === 'backstab' ? i : 14 - 5 * p - i;
        rect(ctx, x + d * offset, y + offset, 2, 2, color, a);
        rect(ctx, x + d * offset, y - offset, 2, 2, color, a);
      }
    }
  } else {
    const slash = skill === 'ember_slash';
    const count = slash ? 20 : skill === 'flame_nova' ? 16 : 6;
    for (let i = 0; i < count; i++) {
      const angle = slash ? i * 0.115 + p * 4 : i * Math.PI * 2 / count;
      const px = x + Math.cos(angle) * r;
      const py = y + Math.sin(angle) * r;
      if (skill === 'smoke_step') rect(ctx, px, py, 4, 4, '#958da5', a * 0.65);
      else if (skill === 'quick_shot') rect(ctx, px, py, 4, 1, color, a);
      else rect(ctx, px, py, 2, slash ? 2 : 3, i % 2 ? color : '#ffa261', a);
    }
  }
}

function drawTrails(ctx, combat, seconds, cacheState = null) {
  const leader = combat.party?.[0];
  const dash = combat.effects?.find(e => e.kind === 'dash');
  if (leader && !leader.down && dash) {
    const visual = actorVisual(leader, combat, true, 0, seconds);
    const p = effectProgress(dash);
    for (const f of [0.35, 0.7]) {
      blitCached(ctx, cacheState, visual.sprite, visual.palette, visual.left + (dash.x - leader.x) * f,
        visual.top + (dash.y - leader.y) * f, {
          scale: visual.scale, flipX: visual.flipX, alpha: (1 - p) * (0.48 - f * 0.36), override: PALETTE.gold,
        });
    }
  }
  for (const effect of combat.effects || []) {
    if (effect.kind === 'skill') drawSkill(ctx, effect, effectProgress(effect));
    if (effect.kind === 'ash' || effect.kind === 'burst') {
      const p = effectProgress(effect);
      for (let i = 0; i < 7; i++) {
        const x = effect.x + (i - 3) * (1 + 3 * p);
        const y = effect.y - (3 + (i * 7 % 11)) * p * 1.5;
        rect(ctx, x, y, 2, 2, i % 2 ? effect.color : '#a599a1', 1 - p);
      }
    }
  }
}

function drawEffects(ctx, combat) {
  const effects = combat.effects || [];
  const labels = effects.filter(e => e.text && e.kind !== 'number');
  const numbers = effects.filter(e => e.kind === 'number').reverse();
  const priority = e => e.party ? 2 : e.critical ? 1 : 0;
  numbers.sort((a, b) => priority(b) - priority(a));
  const placed = [];
  for (const effect of [...labels, ...numbers]) {
    if (placed.length >= 4) break;
    const p = effectProgress(effect);
    const width = textWidth(effect.text);
    const x = clamp(effect.x, width / 2 + 2, WIDTH - width / 2 - 2);
    const y = clamp(effect.y - 12 - Math.round(p * 10), 2, HEIGHT - 9);
    if (placed.some(b => Math.abs(x - b.x) < (width + b.width) / 2 + 4 && Math.abs(y - b.y) < 9)) continue;
    placed.push({ x, y, width });
    text(ctx, effect.text, x, y, effect.color, 1, 'center', Math.min(1, (1 - p) * 4), true);
  }
}

function drawHealthWarning(ctx, combat, seconds, reduced) {
  const leader = combat.party?.[0];
  if (!leader || leader.down || !(leader.hp > 0 && leader.hp <= leader.maxHp * 0.25)) return;
  const alpha = reduced ? 0.45 : 0.45 + Math.sin(seconds * 5) * 0.14;
  for (const x of [0, WIDTH - 2]) rect(ctx, x, 0, 2, HEIGHT, PALETTE.danger, alpha);
  for (const y of [0, HEIGHT - 2]) rect(ctx, 0, y, WIDTH, 2, PALETTE.danger, alpha);
}

function drawBossHud(ctx, combat) {
  const enemies = combat && Array.isArray(combat.enemies) ? combat.enemies : [];
  const boss = enemies.find((enemy) => bossKindFor(enemy, combat));
  if (boss) {
    const kind = bossKindFor(boss, combat);
    const storyKey = kind === 'cultist' ? 'cult' : kind;
    const story = STORY_DEFS[storyKey] || STORY_DEFS.dragon;
    const maximum = Math.max(1, numberOr(boss.maxHp ?? boss.max, numberOr(boss.hp, 1)));
    const hp = clamp(numberOr(boss.hp, 0), 0, maximum);
    const bossY = HEIGHT - 33;
    panel(ctx, 80, bossY, 320, 26, story.color);
    text(ctx, short(boss.name || story.antagonist || 'FINAL BOSS', 36), 90, bossY + 4, story.color, 2);
    rect(ctx, 90, bossY + 18, 300, 6, PALETTE.ink, 1);
    rect(ctx, 91, bossY + 19, 298, 4, PALETTE.panelLight, 1);
    rect(ctx, 91, bossY + 19, 298 * (hp / maximum), 4, story.color, 1);
    rect(ctx, 91, bossY + 19, 298 * (hp / maximum), 1, PALETTE.text, 0.55);
  }
}

export function createPixelRenderer(canvas, options = {}) {
  if (!canvas || typeof canvas.getContext !== 'function') throw new Error('A canvas element is required.');
  if (canvas.width !== WIDTH) canvas.width = WIDTH;
  if (canvas.height !== HEIGHT) canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('A 2D canvas context is required.');
  if (canvas.style) canvas.style.imageRendering = 'pixelated';
  ctx.imageSmoothingEnabled = false;
  let destroyed = false;

  const customCreateCanvas = options && typeof options.createCanvas === 'function' ? options.createCanvas : null;
  const cacheEnabled = typeof ctx.drawImage === 'function' && Boolean(createOffscreenCanvas(1, 1, customCreateCanvas));
  const cacheState = {
    enabled: cacheEnabled,
    createCanvas: customCreateCanvas,
    arenas: createCache(4, releaseCanvas),
    sprites: createCache(256, releaseCanvas),
    rings: createCache(16, releaseCanvas),
    stats: {
      arenaHits: 0,
      arenaMisses: 0,
      spriteHits: 0,
      spriteMisses: 0,
      ringHits: 0,
      ringMisses: 0,
    },
  };

  function render(combat, seconds, shake = 0, reduced = false) {
    if (destroyed) return;
    const state = combat && typeof combat === 'object' ? combat : {};
    const time = Number.isFinite(Number(seconds)) ? Number(seconds) : numberOr(state.time, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = 1;
    if (shake) {
      rect(ctx, 0, 0, WIDTH, HEIGHT, PALETTE.ink);
      ctx.translate(shake, 0);
    }
    drawScene(ctx, state, time, cacheState);
    drawLeaderRangeRing(ctx, state, cacheState);
    drawTrails(ctx, state, time, cacheState);
    drawZones(ctx, state, time);
    drawRelics(ctx, state, time, cacheState);
    drawActors(ctx, state, time, cacheState);
    drawEffects(ctx, state);
    drawWarnings(ctx, state);
    drawProjectiles(ctx, state, cacheState);
    if (shake) ctx.translate(-shake, 0);
    drawHealthWarning(ctx, state, time, reduced);
    drawBossHud(ctx, state);
  }

  function getCacheStats() {
    return {
      enabled: cacheState.enabled,
      arenas: cacheState.arenas.size,
      sprites: cacheState.sprites.size,
      rings: cacheState.rings.size,
      ...cacheState.stats,
    };
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    cacheState.arenas.clear();
    cacheState.sprites.clear();
    cacheState.rings.clear();
    ctx.globalAlpha = 1;
    if (typeof ctx.clearRect === 'function') ctx.clearRect(0, 0, WIDTH, HEIGHT);
  }

  return { render, destroy, getCacheStats };
}

// Reuse the combat silhouettes and class palettes in the guild.
export function paintPortrait(ctx, classId) {
  const palette = CLASS_PALETTES[classId] || CLASS_PALETTES.leader;
  blit(ctx, PARTY_SPRITES[classId] || PARTY_SPRITES.leader, palette, 1, 1);
  if (classId === 'vanguard') blit(ctx, VANGUARD_SPEAR_IDLE, palette, 4, 3);
  if (classId === 'rogue') blit(ctx, ROGUE_BLADES, palette, 1, 1);
}

// Seated upper bodies share the battle palette. Leave weapons outside the frame.
export function paintSeatedHero(ctx, classId, x, y, flip) {
  const sprite = PARTY_SPRITES[classId] || PARTY_SPRITES.leader;
  const palette = CLASS_PALETTES[classId] || CLASS_PALETTES.leader;
  for (const pixel of sprite.pixels) {
    if (pixel.y >= 13 || pixel.x >= 13) continue;
    if (classId === 'ranger' && pixel.x < 4 && pixel.y < 8) continue;
    ctx.fillStyle = palette[pixel.key];
    ctx.fillRect(x + (flip ? 7 - pixel.x : pixel.x - 7), y + pixel.y, 1, 1);
  }
}

export function paintIcon(ctx, rows, color) {
  blit(ctx, compile(rows), {
    ...BASE_PALETTE, k: '#090916', c: color, t: shadeColor(color, 0.52), s: '#56607b',
  }, 0, 0);
}
