import { WORLD, CLASS_DEFS, STORY_DEFS, PALETTE } from '../game/config.js';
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

function shadeColor(color, factor) {
  const value = String(color || PALETTE.panel).replace('#', '');
  if (value.length !== 6) return color;
  const channels = [0, 2, 4].map((offset) => parseInt(value.slice(offset, offset + 2), 16));
  if (channels.some((channel) => !Number.isFinite(channel))) return color;
  return `#${channels.map((channel) => Math.round(clamp(channel * factor, 0, 255)).toString(16).padStart(2, '0')).join('')}`;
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
  return { width, height: rows.length, pixels, runs };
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
    ctx.fillStyle = override || palette[pixel.key] || PALETTE.muted;
    ctx.fillRect(Math.round(x + px * scale), Math.round(y + py * scale), scale, scale);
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
  const override = options.override || null;
  ctx.globalAlpha = alpha;
  for (const pixel of sprite.pixels) {
    let dx = (flipX ? -1 : 1) * (pixel.x - centerX);
    let dy = pixel.y - centerY;
    if (rotation === 1) [dx, dy] = [-dy, dx];
    else if (rotation === 2) [dx, dy] = [-dx, -dy];
    else if (rotation === 3) [dx, dy] = [dy, -dx];
    ctx.fillStyle = override || palette[pixel.key] || PALETTE.muted;
    ctx.fillRect(Math.round(x + dx * scale), Math.round(y + dy * scale), scale, scale);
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

const CLASS_PALETTES = {};
for (const [classId, definition] of Object.entries(CLASS_DEFS)) {
  CLASS_PALETTES[classId] = {
    ...BASE_PALETTE,
    c: definition.color,
    C: shadeColor(definition.color, 0.55),
    a: definition.accent,
  };
}

// Six different silhouettes: crown, great helm, hood, pointed hat, ranger
// cowl, and masked rogue. Weapons are separate maps so they can be flashed
// without changing any actor data.
const PARTY_SPRITES = {
  leader: compile([
    '......g..g......',
    '.....gggggg.....',
    '.....ssssss.....',
    '....ssssssss....',
    '....sesssses....',
    '....ssssssss....',
    '.....sSSss......',
    '...kkcccccckk...',
    '..kcccccccccck..',
    '.kcccaaaaaacccck',
    '.kcccaaaaaacccck',
    '..kcccccccccck..',
    '...kcckkkkcck...',
    '...kbbk..kbbk...',
    '...kbbk..kbbk...',
    '..kkkkk..kkkkk..',
  ]),
  vanguard: compile([
    '.....mmmmmm.....',
    '....mMMMMMMm....',
    '....mMssssMm....',
    '....mMsessMm....',
    '....mMssssMm....',
    '.....mSSSSm.....',
    '...kkcccccckk...',
    '..kcccccccccck..',
    '.kcccaaaaaacccck',
    '.kcccaaaaaacccck',
    '..kcccccccccck..',
    '...kcckkkkcck...',
    '...kbbk..kbbk...',
    '...kbbk..kbbk...',
    '..kkkkk..kkkkk..',
    '................',
  ]),
  mender: compile([
    '.....vvvvvv.....',
    '....vVVVVVVv....',
    '...vVssssssVv...',
    '...vVsessssVv...',
    '...vVssssssVv...',
    '....vVssSSv.....',
    '...kkcccccckk...',
    '..kcccccccccck..',
    '.kcccaaaaaacccck',
    '.kcccaaaaaacccck',
    '..kcccccccccck..',
    '...kcckkkkcck...',
    '...kbbk..kbbk...',
    '...kbbk..kbbk...',
    '..kkkkk..kkkkk..',
    '................',
  ]),
  arcanist: compile([
    '.......uu.......',
    '......uUUu......',
    '.....uUUUUu.....',
    '....uUUUUUUu....',
    '...uuuuuuuuuu...',
    '.....ssssss.....',
    '....sesssses....',
    '.....sSSss......',
    '...kkcccccckk...',
    '..kcccccccccck..',
    '.kcccaaaaaacccck',
    '.kcccaaaaaacccck',
    '..kcccccccccck..',
    '...kbbk..kbbk...',
    '...kbbk..kbbk...',
    '..kkkkk..kkkkk..',
  ]),
  ranger: compile([
    '.....TTTTTT.....',
    '....TttttttT....',
    '...TtssssssTt...',
    '...TsessssesT...',
    '...TssssssssT...',
    '....TssSSssT....',
    '...kkcccccckk...',
    '..kcccccccccck..',
    '.kcccaaaaaacccck',
    '.kcccaaaaaacccck',
    '..kcccccccccck..',
    '...kcckkkkcck...',
    '...kbbk..kbbk...',
    '...kbbk..kbbk...',
    '..kkkkk..kkkkk..',
    '................',
  ]),
  rogue: compile([
    '.....hhhhhh.....',
    '....hhhhhhhh....',
    '....ssssssss....',
    '....seSSSSes....',
    '....ssssssss....',
    '.....sSSss......',
    '...kkcccccckk...',
    '..kcccccccccck..',
    '.kcccaaaaaacccck',
    '.kcccaaaaaacccck',
    '..kcccccccccck..',
    '...kcckkkkcck...',
    '...kbbk..kbbk...',
    '...kbbk..kbbk...',
    '..kkkkk..kkkkk..',
    '................',
  ]),
};

const CLASS_GEAR = {
  leader: compile([
    '................',
    '..............m.',
    '.............mM.',
    '.............mM.',
    '.............mM.',
    '.............mM.',
    '....mm.......mM.',
    '...mMMm......mM.',
    '...mMMm......gg.',
    '...mMMm......bb.',
    '...mMMm.....bb..',
    '....mm......b...',
    '................',
    '................',
    '................',
    '................',
  ]),
  vanguard: compile([
    '................',
    '................',
    '................',
    '................',
    '................',
    '..mmmm..........',
    '.mMMMMm.........',
    '.mMaaMm.........',
    '.mMaaMm.........',
    '.mMMMMm.........',
    '..mmmm..........',
    '................',
    '................',
    '................',
    '................',
    '................',
  ]),
  mender: compile([
    '...........vv...',
    '...........vV...',
    '...........vv...',
    '..........bvb...',
    '..........b.b...',
    '..........b.b...',
    '..........b.b...',
    '..........b.b...',
    '..........b.b...',
    '..........b.b...',
    '..........b.b...',
    '..........b.b...',
    '..........b.b...',
    '.........bbb....',
    '................',
    '................',
  ]),
  arcanist: compile([
    '...........uu...',
    '..........uUUu..',
    '..........uUwu..',
    '..........uUUu..',
    '...........uu...',
    '..........b.b...',
    '..........b.b...',
    '..........b.b...',
    '..........b.b...',
    '..........b.b...',
    '..........b.b...',
    '..........b.b...',
    '..........b.b...',
    '.........bbb....',
    '................',
    '................',
  ]),
  ranger: compile([
    '................',
    '.............b..',
    '............b.b.',
    '...........b..b.',
    '...........b..b.',
    '...........X..b.',
    '...........X..b.',
    '...........X..b.',
    '...........X..b.',
    '...........b..b.',
    '...........b..b.',
    '............b.b.',
    '.............b..',
    '................',
    '................',
    '................',
  ]),
  rogue: compile([
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '..m..........m..',
    '.mM..........Mm.',
    '.mM..........Mm.',
    '..m..........m..',
    '..b..........b..',
    '.bb..........bb.',
    '................',
    '................',
    '................',
    '................',
  ]),
};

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

const GRUNT_SPRITE = compile([
  '.....kkkkkk.....',
  '....kmmmmmmk....',
  '...kmmmmmmmmk...',
  '...kmssssssmk...',
  '...kmseSSesmk...',
  '...kmssssssmk...',
  '....ksSSssk.....',
  '...kkrrrrrrkk...',
  '..krrrrrrrrrrk..',
  '..krrrggrrrrrk..',
  '..krrrrrrrrrrk..',
  '...krrrrrrrrk...',
  '...kbbk..kbbk...',
  '...kbbk..kbbk...',
  '..kkkkk..kkkkk..',
  '................',
]);

const SHOOTER_SPRITE = compile([
  '.....nnnnnn.....',
  '....nNNNNNNn....',
  '...nNssssssNn...',
  '...nNsessssNn...',
  '...nNssssssNn...',
  '....nNssSSn.....',
  '...kkcccccckk...',
  '..kcccccccccck..',
  '..kcccaaaacccck.',
  '..kcccccccccck..',
  '...kcccccccck...',
  '...kbbk..kbbk...',
  '...kbbk..kbbk...',
  '...kbbk..kbbk...',
  '..kkkkk..kkkkk..',
  '................',
]);

const BRUTE_SPRITE = compile([
  '......kk....kk......',
  '.....kmmk..kmmk.....',
  '....kmmmmkkmmmmk....',
  '....kmssssssssmk....',
  '....kmseSSSSesmk....',
  '....kmssssssssmk....',
  '.....kssSSSSsk......',
  '...kkkrrrrrrrkkk....',
  '..krrrrrrrrrrrrrk...',
  '.krrrrggggggrrrrrk..',
  '.krrrrrrrrrrrrrrrk..',
  '.krrrrrrrrrrrrrrrk..',
  '..krrrrrrrrrrrrrk...',
  '..kbbbkkkkkkbbbk....',
  '..kbbk......kbbk....',
  '..kbbk......kbbk....',
  '.kkkkk......kkkkk...',
  '....................',
]);

const ENEMY_GEAR = {
  grunt: compile([
    '................',
    '..............m.',
    '.............mM.',
    '.............mM.',
    '.............mM.',
    '.............mM.',
    '.............mM.',
    '.............gg.',
    '............bb..',
    '...........bb...',
    '..........bb....',
    '.........bb.....',
    '................',
    '................',
    '................',
    '................',
  ]),
  shooter: compile([
    '................',
    '................',
    '................',
    '................',
    '.....b......b...',
    '....b.b....b.b..',
    '...b...bbbb...b.',
    '...b...bXXb...b.',
    '...b...bbbb...b.',
    '....b.b....b.b..',
    '.....b......b...',
    '................',
    '................',
    '................',
    '................',
    '................',
  ]),
  brute: compile([
    '....................',
    '....................',
    '..............mmm...',
    '.............mMMMm..',
    '.............mMMMm..',
    '..............bbb...',
    '..............b.b...',
    '..............b.b...',
    '..............b.b...',
    '..............b.b...',
    '..............b.b...',
    '..............b.b...',
    '..............b.b...',
    '.............bbb....',
    '....................',
    '....................',
    '....................',
    '....................',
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
  dragon: compile([
    '................................',
    '..kk..........................kk',
    'krrk........................krrk',
    'krrrk......................krrrk',
    'krrrrrk....kkkkkkkk....krrrrrk..',
    'krrrrrrk..kkrrrrrrkk..krrrrrrk..',
    'krrrrrrrkkkrrrrrrrrkkkrrrrrrrk..',
    'krrrrrrrrrkrrrrrrrrrkrrrrrrrrk..',
    '.krrrrrrrrkrrmmrrrrrkrrrrrrrk...',
    '..krrrrrrrkrrmmrrrrrkrrrrrrrk...',
    '...kkkrrrrkrrrrrrrrrkrrrrkkk....',
    '.....kkrrkrrrrrrrrrrrkrrkk......',
    '.......kkkrrrrggrrrrrkkk........',
    '........krrrrggggrrrrrk.........',
    '........krrrrrrrrrrrrrk.........',
    '.........krrrrrrrrrrrk..........',
    '..........krrrrrrrrrk...........',
    '..........krrkkkkrrrk...........',
    '.........krrk....krrk...........',
    '........krrk......krrk..........',
    '.......krrk........krrk.........',
    '......krrk..........krrk........',
    '.....kkk..............kkk.......',
    '................................',
  ]),
  necromancer: compile([
    '........kkkkkkkk........',
    '......kknnnnnnnnkk......',
    '.....knnNNNNNNNNnnk.....',
    '....knNNNNNNNNNNNNnk....',
    '....kNNkkkkkkkkNNNNk....',
    '....kNkBBBBBBBBkNNNk....',
    '....kNkBeBBBBeBkNNNk....',
    '....kNkBBBBBBBBkNNNk....',
    '.....kNkBBkkBBkNNk......',
    '......kkkkkkkkkkk.......',
    '....kkknnnnnnnnkkk......',
    '...knnnnnnnnnnnnnnnk....',
    '..knnnnNNNNNNNNnnnnnk...',
    '..knnnNNNNNNNNNNnnnnk...',
    '..knnnNNkkkkkkNNnnnnk...',
    '..knnnNNkNNNNkNNnnnnk...',
    '..knnnNNkNNNNkNNnnnnk...',
    '..knnnNNkkkkkkNNnnnnk...',
    '..knnnNNNNNNNNNNnnnnk...',
    '...knnnnnnnnnnnnnnnk....',
    '...knnnnnnnnnnnnnnnk....',
    '....knnnnnnnnnnnnnk.....',
    '....knnnnk..knnnnnk.....',
    '....kBBBk....kBBBBk.....',
    '....kBBBk....kBBBBk.....',
    '.....kkk......kkkk......',
    '........................',
    '........................',
  ]),
  cultist: compile([
    '..kk..............kk....',
    '.krrk............krrk...',
    '.krrrk..........krrrk...',
    '..krrrkkkkkkkkkrrrk.....',
    '...krrrrrrrrrrrrrk......',
    '....kkkkkkkkkkkkk.......',
    '....koooooooooook.......',
    '...koOOOOOOOOOOook......',
    '...koOppppppppOok.......',
    '...koOpwwppwwpOok.......',
    '...koOppppppppOok.......',
    '....koOppppppOok........',
    '.....kkkkkkkkkk.........',
    '...kkkrrrrrrrrkkk.......',
    '..krrrrrrrrrrrrrrrk.....',
    '.krrrrggggggggrrrrrk....',
    '.krrrrggrrrrggrrrrrk....',
    '.krrrrrrrrrrrrrrrrrk....',
    '.krrrrrrrrrrrrrrrrrk....',
    '..krrrrrrrrrrrrrrrk.....',
    '..krrrrrrrrrrrrrrrk.....',
    '...krrrrrrrrrrrrrk......',
    '...krrrrk..krrrrrk......',
    '...kBBBk....kBBBBk......',
    '...kBBBk....kBBBBk......',
    '....kkk......kkkk.......',
  ]),
};

const BOSS_GEAR = {
  dragon: compile([
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '..........................g.....',
    '.........................gGg....',
    '.........................gGg....',
    '..........................g.....',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ]),
  necromancer: compile([
    '....................u...',
    '...................uUu..',
    '...................uUu..',
    '....................u...',
    '....................b...',
    '....................b...',
    '....................b...',
    '....................b...',
    '....................b...',
    '....................b...',
    '....................b...',
    '....................b...',
    '....................b...',
    '....................b...',
    '....................b...',
    '....................b...',
    '....................b...',
    '....................b...',
    '....................b...',
    '....................b...',
    '...................bbb..',
    '....................b...',
    '....................b...',
    '....................b...',
    '....................b...',
    '...................bbb..',
    '........................',
    '........................',
  ]),
  cultist: compile([
    '....................r...',
    '...................rRr..',
    '...................rRr..',
    '....................r...',
    '....................b...',
    '....................b...',
    '....................b...',
    '....................b...',
    '....................b...',
    '....................b...',
    '....................b...',
    '....................b...',
    '....................b...',
    '....................b...',
    '....................b...',
    '....................b...',
    '....................b...',
    '....................b...',
    '....................b...',
    '....................b...',
    '...................bbb..',
    '....................b...',
    '....................b...',
    '....................b...',
    '....................b...',
    '...................bbb..',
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
    ctx.fillStyle = palette[pixel.key] || PALETTE.muted;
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

function drawScene(ctx, combat, seconds) {
  const sceneId = sceneIdFor(combat);
  const scene = SCENE_ART[sceneId] || SCENE_ART.hallway;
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
  drawLandmarks(ctx, scene, sceneId);
  drawAmbient(ctx, scene, sceneId, seconds);
  rect(ctx, 0, 0, WIDTH, 3, PALETTE.ink, 0.62);
  rect(ctx, 0, HEIGHT - 3, WIDTH, 3, PALETTE.ink, 0.62);
  rect(ctx, 0, 0, 3, HEIGHT, PALETTE.ink, 0.62);
  rect(ctx, WIDTH - 3, 0, 3, HEIGHT, PALETTE.ink, 0.62);
  for (let x = 0; x < WIDTH; x += TILE) {
    rect(ctx, x + 2, 0, 8, 2, scene.palette.detail, 0.35);
    rect(ctx, x + 5, HEIGHT - 2, 8, 2, scene.palette.detail, 0.3);
  }
}

function enemyPalette(combat, actor) {
  const story = STORY_DEFS[storyKeyFor(combat, actor)];
  const color = story ? story.color : PALETTE.ember;
  return {
    ...BASE_PALETTE,
    c: shadeColor(color, 0.72),
    C: shadeColor(color, 0.42),
    a: story ? shadeColor(color, 1.35) : PALETTE.gold,
    r: color,
    R: shadeColor(color, 1.25),
    n: story && story.id === 'necromancer' ? story.color : BASE_PALETTE.n,
    N: story && story.id === 'necromancer' ? shadeColor(story.color, 1.35) : BASE_PALETTE.N,
  };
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

function drawLeaderRangeRing(ctx, combat) {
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

function drawRelics(ctx, combat, seconds) {
  const relics = combat && Array.isArray(combat.relics) ? combat.relics : [];
  for (let index = 0; index < relics.length; index += 1) {
    const relic = relics[index];
    if (!relic || !Number.isFinite(Number(relic.x)) || !Number.isFinite(Number(relic.y))) continue;
    const x = Number(relic.x);
    const y = Number(relic.y);
    const bob = Math.round(Math.sin(seconds * 3 + index * 1.7) * 2);
    const pulse = 0.5 + 0.5 * Math.sin(seconds * 4 + index);
    pixelDisc(ctx, x, y + 3, 13, PALETTE.gold, 0.05 + pulse * 0.05);
    blitCentered(ctx, RELIC_SPRITE, BASE_PALETTE, x, y - 3 + bob, { scale: 1 });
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
    sprite = PARTY_SPRITES[classId] || PARTY_SPRITES.leader;
    gear = classId === 'rogue' && posing ? ROGUE_THROW_GEAR : (CLASS_GEAR[classId] || CLASS_GEAR.leader);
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
    gear = BOSS_GEAR[bossKind] || null;
    palette = enemyPalette(combat, { ...actor, variant: bossKind === 'cultist' ? 'cult' : bossKind });
    scale = radius >= 40 ? 3 : 2;
  } else if (kind === 'brute') {
    sprite = BRUTE_SPRITE;
    gear = ENEMY_GEAR.brute;
    palette = enemyPalette(combat, actor);
  } else if (kind === 'shooter') {
    sprite = SHOOTER_SPRITE;
    gear = ENEMY_GEAR.shooter;
    palette = enemyPalette(combat, actor);
  } else {
    sprite = GRUNT_SPRITE;
    gear = ENEMY_GEAR.grunt;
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
  rect(ctx, x - radius, y - 1, radius * 2, 2, PALETTE.ink, 0.34);
  rect(ctx, x - radius * 0.65, y + 1, radius * 1.3, 2, PALETTE.ink, 0.28);
  rect(ctx, x - radius * 0.35, y - 2, radius * 0.7, 1, PALETTE.ink, 0.3);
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

function drawActor(ctx, actor, combat, isParty, index, seconds) {
  if (!actor || !Number.isFinite(Number(actor.x)) || !Number.isFinite(Number(actor.y))) return;
  const visual = actorVisual(actor, combat, isParty, index, seconds);
  drawShadow(ctx, actor, visual);
  const flash = actor.flash === true ? 1 : Math.max(0, numberOr(actor.flash, 0));
  if (actor.down) {
    const downScale = visual.bossKind ? 2 : visual.scale;
    const downLeft = Number(actor.x) - DOWN_SPRITE.width * downScale / 2;
    const downTop = visual.foot - DOWN_SPRITE.height * downScale;
    blit(ctx, DOWN_SPRITE, visual.palette, downLeft, downTop, { scale: downScale, flipX: visual.flipX, alpha: 0.62 });
  } else {
    blit(ctx, visual.sprite, visual.palette, visual.left, visual.top, { scale: visual.scale, flipX: visual.flipX });
    if (visual.gear) blit(ctx, visual.gear, visual.palette, visual.left, visual.top, { scale: visual.scale, flipX: visual.flipX });
    if (visual.weapon) {
      blit(ctx, visual.weapon, visual.palette, visual.left, visual.top, {
        scale: visual.scale, flipX: visual.flipX, flipY: visual.weaponFlipY,
      });
    }
    if (visual.weaponOverlay) {
      blit(ctx, visual.weaponOverlay, visual.palette, visual.left + visual.weaponOffsetX, visual.top + visual.weaponOffsetY, {
        scale: visual.scale, flipX: visual.flipX, flipY: visual.weaponFlipY, alpha: 0.84,
      });
    }
    if (flash > 0) {
      const alpha = clamp(flash * 7, 0.2, 0.86);
      blit(ctx, visual.sprite, visual.palette, visual.left, visual.top, { scale: visual.scale, flipX: visual.flipX, alpha, override: PALETTE.text });
      if (visual.gear) blit(ctx, visual.gear, visual.palette, visual.left, visual.top, { scale: visual.scale, flipX: visual.flipX, alpha, override: PALETTE.text });
      if (visual.weapon) blit(ctx, visual.weapon, visual.palette, visual.left, visual.top, { scale: visual.scale, flipX: visual.flipX, flipY: visual.weaponFlipY, alpha, override: PALETTE.text });
      if (visual.weaponOverlay) blit(ctx, visual.weaponOverlay, visual.palette, visual.left + visual.weaponOffsetX, visual.top + visual.weaponOffsetY, { scale: visual.scale, flipX: visual.flipX, flipY: visual.weaponFlipY, alpha, override: PALETTE.text });
    }
  }
  drawHpBar(ctx, actor, visual, isParty);
}

function drawActors(ctx, combat, seconds) {
  const actors = [];
  const party = combat && Array.isArray(combat.party) ? combat.party : [];
  const enemies = combat && Array.isArray(combat.enemies) ? combat.enemies : [];
  party.forEach((actor, index) => actors.push({ actor, isParty: true, index, order: actors.length }));
  enemies.forEach((actor, index) => actors.push({ actor, isParty: false, index: index + party.length, order: actors.length }));
  actors.sort((a, b) => numberOr(a.actor && a.actor.y, 0) - numberOr(b.actor && b.actor.y, 0) || a.order - b.order);
  for (const entry of actors) drawActor(ctx, entry.actor, combat, entry.isParty, entry.index, seconds);
}

function projectilePalette(projectile, hostile) {
  const color = projectile.color || (hostile ? PALETTE.danger : PALETTE.magic);
  return {
    ...BASE_PALETTE,
    a: color,
    A: shadeColor(color, 1.3),
    u: color,
    U: shadeColor(color, 1.3),
    r: color,
    R: shadeColor(color, 1.3),
    M: shadeColor(color, 1.35),
    m: color,
    v: projectile.kind === 'heal' ? PALETTE.heal : color,
    V: shadeColor(color, 1.35),
  };
}

function drawProjectiles(ctx, combat) {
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
    blitCentered(ctx, sprite, palette, x, y, { scale, rotation, flipX: false, alpha: 0.96 });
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

function drawEffects(ctx, combat) {
  const effects = combat && Array.isArray(combat.effects) ? combat.effects : [];
  for (let index = 0; index < effects.length; index += 1) {
    const effect = effects[index];
    if (!effect || !Number.isFinite(Number(effect.x)) || !Number.isFinite(Number(effect.y))) continue;
    const progress = effectProgress(effect);
    const alpha = clamp(1 - progress, 0.08, 1);
    const x = Number(effect.x);
    const y = Number(effect.y) - Math.round(progress * 10);
    const kind = String(effect.kind || effect.type || '').toLowerCase();
    const color = effect.color || (kind.includes('heal') ? PALETTE.heal : kind.includes('magic') ? PALETTE.magic : PALETTE.gold);
    if (effect.text !== undefined && effect.text !== null && String(effect.text).length) {
      const textColor = kind.includes('heal') || kind.includes('mend')
        ? BASE_PALETTE.V
        : kind.includes('magic') ? BASE_PALETTE.U : BASE_PALETTE.G;
      text(ctx, String(effect.text), x, y - 7, textColor, 2, 'center', Math.max(0.75, alpha), true);
    } else if (kind.includes('heal') || kind.includes('mend')) {
      rect(ctx, x - 1, y - 5, 3, 11, color, alpha);
      rect(ctx, x - 5, y - 1, 11, 3, color, alpha);
      rect(ctx, x - 1, y - 5, 1, 11, PALETTE.text, alpha * 0.7);
    } else if (kind.includes('slash') || kind.includes('hit')) {
      for (let step = 0; step < 7; step += 1) {
        const px = x - 8 + step * 3;
        const py = y - 5 + Math.round(Math.sin(step * 0.8) * 3);
        rect(ctx, px, py, 2, 2, color, alpha);
      }
    } else {
      const radius = 3 + Math.round(progress * 10);
      const directions = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
      for (let direction = 0; direction < directions.length; direction += 1) {
        const [dx, dy] = directions[direction];
        const size = direction < 4 ? 2 : 1;
        rect(ctx, x + dx * radius, y + dy * radius, size, size, color, alpha);
      }
      rect(ctx, x - 1, y - 1, 3, 3, PALETTE.text, alpha * 0.75);
    }
  }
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

export function createPixelRenderer(canvas) {
  if (!canvas || typeof canvas.getContext !== 'function') throw new Error('A canvas element is required.');
  if (canvas.width !== WIDTH) canvas.width = WIDTH;
  if (canvas.height !== HEIGHT) canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('A 2D canvas context is required.');
  if (canvas.style) canvas.style.imageRendering = 'pixelated';
  ctx.imageSmoothingEnabled = false;
  let destroyed = false;

  function render(combat, seconds) {
    if (destroyed) return;
    const state = combat && typeof combat === 'object' ? combat : {};
    const time = Number.isFinite(Number(seconds)) ? Number(seconds) : numberOr(state.time, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = 1;
    drawScene(ctx, state, time);
    drawLeaderRangeRing(ctx, state);
    drawZones(ctx, state, time);
    drawRelics(ctx, state, time);
    drawActors(ctx, state, time);
    drawProjectiles(ctx, state);
    drawEffects(ctx, state);
    drawBossHud(ctx, state);
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    ctx.globalAlpha = 1;
    if (typeof ctx.clearRect === 'function') ctx.clearRect(0, 0, WIDTH, HEIGHT);
  }

  return { render, destroy };
}
