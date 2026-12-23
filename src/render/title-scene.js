import { WORLD } from '../game/config.js';

const night = '#100f20';
const ink = '#090916';

// A fixed twilight panorama. Only the fire and drifting embers need repainting.
export function paintValley(ctx) {
  const box = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  function disc(x, y, radius, color) {
    for (let dy = -radius; dy <= radius; dy++) {
      const dx = Math.floor(Math.sqrt(radius ** 2 - dy ** 2));
      box(x - dx, y + dy, 2 * dx + 1, 1, color);
    }
  }
  function pine(x, base, height, color) {
    box(x - 1, base - height, 2, height, color);
    for (let i = 0; i < height - 4; i++) {
      const w = Math.max(0, Math.floor(i * 0.16 + (i % 11) * 0.55 + Math.sin(i * 1.7)));
      box(x - w, base - height + i, 2 * w + 1, 1, color);
    }
  }

  box(0, 0, WORLD.WIDTH, WORLD.HEIGHT, night);
  const sky = ['#191730', '#242044', '#31274f', '#49305e', '#653957', '#914758', '#c56052', '#eb8852'];
  sky.forEach((color, i) => box(0, i * 18, 480, 18, color));
  for (let i = 0; i < 116; i++) {
    const x = (97 * i + i * i) % 480;
    const y = (53 * i + Math.floor(i / 3)) % 78;
    box(x, y, 1, 1, i % 4 ? '#736598' : '#f7d8ab');
    if (i % 23 === 0) {
      box(x - 1, y, 3, 1, '#eab58b');
      box(x, y - 2, 1, 5, '#ffe4b2');
    }
  }
  for (const [radius, color] of [[53, '#894259'], [46, '#b45354'], [41, '#ec794f'], [38, '#ffb660'], [36, '#ffdda0']]) {
    disc(334, 81, radius, color);
  }
  // Light breaks through thin cloud banks across the lower moon.
  for (let i = 0; i < 34; i++) {
    const x = 312 + (i * 13) % 46;
    const y = 62 + i * 19 % 42;
    const w = 1 + i % 5;
    box(x, y, w, 2, '#ffd18b');
    box(x + 1, y + 2, w, 1, '#fff0b5');
  }
  for (let i = 0; i < 53; i++) {
    const x = 183 + (i * 73) % 298;
    const y = 31 + (i * 37) % 90;
    if (x > 278 && x < 355 && y < 93) continue;
    const color = sky[Math.floor(y / 18) - 1];
    box(x, y, 10 + i % 23, 2, color);
    box(x + 6, y - 2, 9 + i % 12, 2, color);
    box(x - 6, y + 2, 24 + i % 31, 1, color);
  }

  for (let i = 0; i < 28; i++) {
    const x = (i * 113) % 480;
    const y = 45 + i * 17 % 65;
    if (x > 270 && x < 365 && y < 91) continue;
    const band = Math.floor(y / 18);
    for (let j = 0; j < 5; j++) {
      const w = 5 + (i * j + j * 7) % 15;
      box(x + j * 5, y - j % 3, w, 3, sky[band - 1]);
      box(x + j * 5, y + 3, w, 1, sky[band + 1]);
    }
  }
  for (let x = 0; x < 480; x++) {
    const peak = Math.abs((x + 5) % 115 - 58);
    const y = 90 + Math.floor(peak * 0.84 + Math.sin(x * 0.2) * 3 + Math.sin(x * 0.75));
    box(x, y, 1, 160 - y, '#543350');
    if (x % 115 > 53) box(x, y, 1, 2 + Math.floor(peak / 4), '#a75150');
    const ridge = 126 + Math.floor(10 * Math.sin(x / 23) + Math.cos(x * 0.3) * 2);
    box(x, ridge, 1, 164 - ridge, '#352443');
  }

  // The keep is silhouetted against the moon. A few lanterns trace its stairway.
  function spire(x, base, h, w) {
    const top = base - h;
    box(x - w, top, 2 * w + 1, h, night);
    box(x - w, top, w, h, '#39223e');
    box(x - w, top, 2, h, '#58304a');
    box(x - w - 1, top, 2 * w + 3, 3, ink);
    box(x - w, top + 3, w, 1, '#843c48');
    for (let i = 1; i < h / 5; i++) {
      box(x - w + i % w, top + 4 * i, 2, 1, '#352443');
    }
    for (let i = 0; i <= w + 2; i++) {
      box(x - i, top - 3 * (w + 3 - i), 2 * i + 1, 3, night);
      box(x - i, top - 3 * (w + 3 - i), 1, 3, '#74394b');
    }
    for (let i = 1; i < w + 3; i++) {
      const y = top - 3 * (w + 3 - i);
      box(x - i, y, Math.ceil(i / 2), 3, '#522943');
      box(x - i, y, 1, 2, '#d6704f');
      if (i % 2) box(x - i + 1, y + 2, i, 1, '#843c48');
    }
    for (let y = top + 10; y < base; y += 14) {
      box(x - w - 1, y, 2 * w + 3, 2, ink);
      box(x - w - 1, y, w, 1, '#a24b49');
    }
    box(x - w - 1, top - 4, w + 1, 1, '#aa5550');
    const tip = top - (w + 3) * 3;
    box(x, tip - 6, 1, 7, night);
    if (w >= 6) {
      box(x + 1, tip - 5, 9, 3, '#9e293b');
      box(x + 9, tip - 4, 6, 2, '#9e293b');
    }
    for (let y = top + 6; y < base - 3; y += 9) {
      box(x - 2, y, 1, 3, '#f79d55');
      if (w > 4) box(x + 2, y, 1, 3, '#b55943');
    }
  }
  spire(357, 131, 47, 5);
  spire(373, 130, 59, 7);
  spire(388, 134, 36, 5);
  box(332, 109, 66, 27, night);
  for (let x = 332; x < 397; x += 5) box(x, 106, 3, 4, night);
  spire(337, 138, 29, 4);
  spire(350, 136, 35, 4);
  spire(381, 135, 38, 4);
  spire(398, 141, 27, 4);
  for (let x = 354; x <= 376; x++) {
    const h = 16 - Math.abs(x - 365);
    box(x, 109 - h, 1, h + 18, night);
    box(x, 109 - h, 1, 2, x < 365 ? '#b45648' : '#452642');
  }
  disc(365, 106, 5, '#71344a');
  disc(365, 106, 4, '#fa9851');
  box(365, 102, 1, 9, night);
  box(361, 106, 9, 1, night);
  box(361, 120, 7, 11, '#ec794f');
  box(362, 118, 5, 10, '#ffbf63');
  for (const x of [355, 359, 369, 373, 389, 393]) {
    box(x, 113, 1, 3, '#ea9253');
    box(x, 121, 1, 3, '#aa5550');
  }
  for (let x = 264; x < 480; x++) {
    const y = Math.min(163, 126 + Math.floor(Math.abs(x - 366) * 0.44 + Math.sin(x / 4) * 2));
    box(x, y, 1, 165 - y, night);
    if (x % 7 < 2) box(x, y, 1, 4 + x % 9, '#38223b');
  }
  // The torch road crosses a stone aqueduct above the lake.
  for (let x = 293; x < 359; x++) {
    const y = 158 - Math.floor((x - 293) * 0.41);
    const arch = Math.abs((x - 293) % 13 - 6);
    box(x, y, 1, 4 + Math.floor(arch * arch / 5), '#291933');
    box(x, y, 1, 1, '#aa5249');
    if (arch >= 5) box(x, y + 5, 1, 159 - y, '#291933');
    if (!arch) box(x, y - 3, 1, 3, '#ffb356');
  }
  for (let i = 0; i < 13; i++) box(363 - i * 5, 131 + i * 2, 2, 1, '#ec955c');
  box(0, 164, 480, 43, '#382543');
  for (let i = 0; i < 168; i++) {
    const y = i * 13 % 41;
    const x = 196 + i * 71 % 242;
    box(x, 164 + y, 2 + i % 19, 1, Math.abs(x - 328) < 14 + y ? '#ad5052' : '#573151');
  }

  for (let i = 0; i < 95; i++) {
    const y = i * 7 % 39;
    const x = 315 + ((i * 17 + i * i) % 37) - Math.floor(y / 4);
    box(x, 165 + y, 2 + i % 9, 1, ['#763b50', '#d66952', '#924453'][i % 3]);
    if (i % 4 === 0) box(x, 165 + y, 3, 1, '#ffb762');
  }

  // Dark banks and trees frame a quiet area for the title and controls.
  for (let x = 0; x < 480; x++) {
    const y = Math.min(200, 80 + Math.floor(x * 0.46 + 10 * Math.cos(x / 31)));
    box(x, y, 1, 270 - y, night);
    const slope = 204 + Math.floor(11 * Math.sin(x / 32) + 2 * Math.sin(x / 5));
    box(x, slope, 1, 270 - slope, ink);
  }
  for (let i = 0; i < 44; i++) {
    pine(i * 6, 193, 48 + (i * i * 31 % 43) + Math.floor((44 - i) * 1.2), night);
    pine(400 + i * 2, 207, 48 + (i * 11 % 31) + i, night);
  }
  for (const [x, h] of [[1, 236], [18, 179], [39, 130], [203, 96], [224, 120], [245, 82],
    [259, 55], [395, 62], [414, 115], [439, 143], [465, 212], [481, 240]]) {
    pine(x, 223, h, ink);
  }
  // Sloping terraces of firelit shale, with grass breaking up their edges.
  for (let i = 0; i < 180; i++) {
    const x = 180 + (i * 73 + i * i * 7) % 283;
    const y = 215 + i * 23 % 48;
    const d = Math.abs(x - 327) + Math.abs(y - 225) * 2;
    const w = 4 + i % 15;
    box(x, y, w, 3, d < 60 ? '#4a2232' : '#171428');
    box(x + 2, y, w - 2, 1, d < 53 ? '#a44735' : '#262039');
  }
  for (const [x, y, r] of [[9, 28, 62], [468, 30, 78], [16, 208, 38], [454, 211, 59],
    [60, 257, 36], [207, 259, 44], [411, 267, 39], [242, 210, 17], [390, 219, 14]]) {
    canopy(box, x, y, r);
  }
  for (let i = 0; i < 65; i++) {
    box(266 + i * 31 % 111, 218 + i * 13 % 25, 2 + i % 7, 1, '#322033');
  }
  for (let i = 0; i < 6; i++) {
    const x = 290 + i * 6;
    const y = 60 - (i * 7 % 11);
    box(x, y, 2, 1, night);
    box(x + 2, y + 1, 1, 1, night);
    box(x + 3, y, 2, 1, night);
  }
}

// Layered leaf clusters, lit from the valley side.
function canopy(box, x, y, radius) {
  const facing = x < 300 ? 1 : -1;
  for (let i = 0; i < radius * 2; i++) {
    const a = i * 2.4;
    const r = Math.sqrt(i / (radius * 2)) * radius;
    const left = Math.round(x + r * Math.cos(a));
    const top = Math.round(y + r * Math.sin(a) * 0.75);
    const w = 6 + (i * 7) % 11;
    const edge = facing * (left - x) > radius * 0.58;
    for (let dy = -7; dy <= 6; dy++) {
      const span = w - Math.floor(w * dy * dy / 72);
      box(left - span, top + dy, 2 * span, 1, dy < 1 ? '#101629' : ink);
    }
    for (let j = 0; j < 6; j++) {
      const lx = left + facing * (w - 3 - ((j * 7 + i) % w));
      const ly = top - 6 + (j * j + i) % 5;
      box(lx, ly, 3, 3, edge ? '#25374a' : '#17243a');
      box(lx + facing, ly - 1, 2, 1, edge ? (j === 3 ? '#96504c' : '#396064') : '#203048');
    }
  }
}

const cloak = [
  '.....kk..k.......',
  '..k.kGgkkGk..k...',
  '..ggggrggggggg...',
  '..kggggGGGGggk...',
  '..kMmmmmmMMggk...',
  '..kmmmmsssssMg...',
  '...ksssssmmmgk...',
  '...ksssssssmgk...',
  '..krrRRRRRrrGk...',
  '.krRRrrrrrRGGMk..',
  '..krrrRRrrrRmmg..',
  '..krrgGGgrrRsmk..',
  '..krrrggrrrRsmk..',
  '.krrRrgrrrRrsgk..',
  '.krRrrgrrrRsskkk.',
  '.krRrrrrrRrsksmgk',
  'krRrrrrrRrrkssssg',
  'kRrrrRrRrrskkssmk',
  'kggggggggggkkssgk',
  '.kkkkkkkkkkk.kmmg',
];
const hood = [
  '.......kkk.......',
  '.....kkRrrkk.....',
  '....kRrrrRrrk....',
  '...kRrrrRrrRrk...',
  '...krrrRrrRrgk...',
  '..krRrrrrrRrgk...',
  '..kRrrrrrrggk....',
  '.kRrrrrrgggmk....',
  'kRRrrrRrrrgmk....',
  '.krRRrrRRrgmk....',
  '.krggggggggmg....',
  '.krRrrrRrrskk....',
  '.krRrrrRrrskmk...',
  'krrRrrrRrrrkgkk..',
  'krRrrrrrRrrksmmgk',
  'krrrrrrrrrrrksssg',
  'kRRrrrrrrRRRkkssk',
  '.kkkkkkkkkkk.kmmg',
];

export function paintCamp(ctx, frame) {
  function box(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  function guest(rows, x, flip, fabric, trim) {
    const colors = { G: '#fff1aa', k: ink, s: '#211c32', m: '#554058', M: '#8a6671', g: '#f79350', r: fabric, R: trim };
    rows.forEach((row, y) => {
      for (let i = 0; i < row.length; i++) {
        if (row[i] !== '.') box(x + (flip ? 16 - i : i) * 2, 231 - (rows.length - y) * 2, 2, 2, colors[row[i]]);
      }
    });
  }
  for (let i = 0; i < 10; i++) {
    const w = 34 - Math.abs(5 - i) * 4;
    box(327 - w, 221 + i, 2 * w, 1, i % 2 ? '#522434' : '#7b3033');
  }
  // Sword planted in the bank.
  box(268, 187, 3, 43, '#382d49');
  box(271, 198, 1, 31, '#d28150');
  box(262, 196, 15, 2, '#c07442');
  box(267, 184, 5, 4, '#a95837');
  box(269, 198, 1, 24, '#8e88a4');
  box(267, 198, 5, 4, '#66618a');
  box(268, 197, 3, 3, '#ffce71');
  box(269, 198, 1, 1, '#ad233c');
  box(263, 196, 13, 1, '#ffdf91');
  for (let y = 189; y < 196; y += 2) box(268, y, 3, 1, '#92503f');
  guest(cloak, 278, false, '#6d2135', '#ae3540');
  guest(hood, 342, true, '#26304a', '#41546a');
  for (let i = 0; i < 9; i++) {
    const h = [5, 10, 8, 15, 18, 12, 8, 10, 4][i] + (frame + i * 5) % 4;
    const x = 319 + i * 2;
    box(x, 224 - h, 2, h, '#da4128');
    if (h > 4) box(x, 228 - h, 2, h - 4, '#ffa22e');
    if (h > 9) box(x, 233 - h, 2, h - 9, '#fff3a7');
  }
  for (let i = 0; i < 7; i++) {
    const age = (frame + i * 13) % 32;
    box(320 + i * 2 + Math.floor(Math.sin(age / 3 + i) * 3), 212 - age, 1, 2, age < 15 ? '#ffdb69' : '#bc4136');
  }
  for (let i = 0; i < 6; i++) {
    box(315 + i * 4, 223 + i % 2, 5, 4, '#281824');
    box(315 + i * 4, 223 + i % 2, 4, 1, '#eb7842');
  }
}
