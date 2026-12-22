import { WORLD } from '../game/config.js';
import { paintValley } from './title-scene.js';
import { paintTable } from './party-room.js';

const shadow = '#100d1b';
const iron = '#201728';
const wood = '#4c2630';
const copper = '#985139';
const gold = '#e49d57';

function box(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

// The valley is the same view as the title screen, seen through the east window.
function windowView(ctx) {
  const valley = document.createElement('canvas');
  valley.width = WORLD.WIDTH;
  valley.height = WORLD.HEIGHT;
  paintValley(valley.getContext('2d'));
  for (let x = 0; x < 66; x++) {
    const top = 69 + Math.floor((x - 33) ** 2 / 34);
    box(ctx, 402 + x, top - 7, 1, 185 - top, '#634152');
    box(ctx, 402 + x, top - 4, 1, 183 - top, shadow);
    const height = 172 - top;
    ctx.drawImage(valley, 274 + x * 2, 14 + (top - 69) * 2, 2, height * 2, 402 + x, top, 1, height);
  }
  ctx.globalAlpha = 0.31;
  box(ctx, 402, 69, 66, 103, '#221943');
  ctx.globalAlpha = 1;
  for (const x of [421, 446]) {
    box(ctx, x, 73, 3, 100, shadow);
    box(ctx, x, 74, 1, 96, '#6e4856');
  }
  for (const y of [100, 146]) box(ctx, 402, y, 66, 3, shadow);
  box(ctx, 396, 172, 78, 8, shadow);
  box(ctx, 397, 172, 76, 2, '#996052');
  box(ctx, 399, 174, 72, 3, wood);
  // Folded wine-red curtains.
  for (let i = 0; i < 13; i++) {
    const inset = Math.floor(Math.abs(9 - i) * 1.4);
    for (const x of [397, 461]) {
      box(ctx, x + i, 50, 1, 72 - inset, i % 4 === 1 ? '#77273c' : '#46192f');
      box(ctx, x + i, 122 - inset, 1, 2, '#b57445');
    }
  }
}

function hearth(ctx, tier) {
  box(ctx, 4, 101, 82, 110, shadow);
  // Wrought-iron crest above the mantel.
  box(ctx, 37, 71, 17, 15, shadow);
  for (let i = 0; i < 7; i++) {
    box(ctx, 38 + i, 85 + i, 15 - 2 * i, 1, shadow);
    box(ctx, 39 + i, 83 + i, 13 - 2 * i, 1, '#7b2735');
  }
  box(ctx, 39, 73, 13, 10, '#7b2735');
  box(ctx, 45, 75, 1, 11, gold);
  box(ctx, 42, 78, 7, 1, gold);
  box(ctx, 44, 75, 3, 1, gold);
  for (let y = 0; y < 9; y++) {
    for (const x of [7, 69]) {
      const row = 113 + y * 10;
      box(ctx, x, row, 14, 9, y % 2 ? '#55313b' : '#482b39');
      box(ctx, x, row, 14, 1, '#805047');
      box(ctx, x === 7 ? x + 11 : x, row + 1, 3, 8, '#9f5134');
    }
  }
  for (let x = -24; x <= 24; x++) {
    const arch = Math.floor(x * x / 24);
    box(ctx, 45 + x, 111, 1, 14 + arch, '#462836');
    box(ctx, 45 + x, 120 + arch, 1, 5, '#713638');
    box(ctx, 45 + x, 124 + arch, 1, 2, '#d1763c');
    box(ctx, 45 + x, 126 + arch, 1, 75 - arch, '#301524');
    box(ctx, 45 + x, 156 + Math.floor(arch / 2), 1, 45 - Math.floor(arch / 2), '#68202a');
  }
  for (const y of [101, 202]) {
    box(ctx, 2, y, 86, 11, shadow);
    box(ctx, 2, y, 86, 2, copper);
    box(ctx, 4, y + 2, 82, 5, wood);
    box(ctx, 9, y + 7, 72, 1, '#743637');
    box(ctx, 22, y, 45, 1, gold);
  }
  for (const x of [27, 58, 18].slice(0, tier - 1)) {
    box(ctx, x - 4, 89, 9, 6, '#a35b33');
    box(ctx, x - 4, 89, 9, 2, gold);
    box(ctx, x - 2, 91, 2, 3, '#ffe095');
    box(ctx, x - 1, 95, 3, 5, gold);
    box(ctx, x - 3, 99, 7, 2, copper);
  }
}

export function paintTavern(ctx, tier) {
  ctx.imageSmoothingEnabled = false;
  box(ctx, 0, 0, 480, 270, shadow);
  for (let row = 0; row < 20; row++) {
    for (let x = -12 * (row % 2); x < 480; x += 24) {
      const y = row * 11;
      box(ctx, x, y, 23, 10, (row + x) % 5 ? '#31202d' : '#392430');
      box(ctx, x + 1, y, 21, 1, '#482c35');
      box(ctx, x, y + 8, 23, 2, iron);
    }
  }
  // Oak boards, heavy posts and braces.
  for (let y = 213; y < 270; y += 8) {
    box(ctx, 0, y, 480, 7, y < 240 ? '#39202a' : '#241623');
    box(ctx, 0, y, 480, 1, '#512b2d');
    for (let x = y % 7 * 12; x < 480; x += 87) {
      box(ctx, x, y, 2, 7, shadow);
      box(ctx, x + 8, y + 3, 21, 1, '#241423');
    }
  }
  for (const x of [0, 88, 161, 303, 382, 470]) {
    box(ctx, x, 0, 13, 217, shadow);
    box(ctx, x + 2, 0, 8, 212, wood);
    box(ctx, x + 2, 0, 2, 212, '#783d35');
    for (const y of [62, 189, 201]) {
      box(ctx, x - 1, y, 15, 6, shadow);
      box(ctx, x + 2, y + 1, 2, 2, copper);
    }
    for (let i = 0; i < 44; i++) {
      box(ctx, x + 6 - i, 86 - i, 6, 8, '#271723');
      box(ctx, x + 5 + i, 86 - i, 6, 8, '#271723');
    }
  }
  for (const y of [0, 41]) {
    box(ctx, 0, y, 480, 13, shadow);
    box(ctx, 0, y + 2, 480, 7, wood);
    box(ctx, 0, y + 8, 480, 1, copper);
  }
  ctx.save();
  ctx.translate(13, 0);
  windowView(ctx);
  ctx.restore();
  ctx.save();
  ctx.translate(-14, 0);
  hearth(ctx, tier);
  ctx.restore();
  // Shelves, stoneware and leather-bound books in the shadows.
  for (const x of [109, 318, 416]) {
    const y = x === 416 ? 207 : 192;
    box(ctx, x - 3, y, 60, 6, shadow);
    box(ctx, x - 3, y, 60, 1, copper);
    for (let i = 0; i < 6; i++) {
      const left = x + i * 8;
      const height = 7 + (i * 7) % 6;
      const color = ['#49515a', '#854637', '#64293c'][i % 3];
      box(ctx, left, y - height, 6, height, color);
      box(ctx, left + 1, y - height, 1, height - 2, '#ae7652');
      if (i < 3) box(ctx, left + 2, y - height - 4, 2, 4, color);
      else box(ctx, left, y - 4, 6, 1, gold);
    }
  }
  for (let i = 0; i < 9; i++) {
    box(ctx, 10 - i * 2, 214 + 4 * i, 44 + 4 * i, 2, i < 5 ? '#7e3730' : '#51262a');
  }
  ctx.globalAlpha = 0.28;
  box(ctx, 0, 0, 480, 270, shadow);
  ctx.globalAlpha = 1;
}

export function paintTavernLife(ctx, party, frame) {
  ctx.save();
  ctx.translate(-14, 0);
  for (let i = 0; i < 19; i++) {
    const x = 27 + i * 2;
    const wave = Math.sin(i * 1.45 + frame * 0.9) * 5 + Math.sin(i + frame) * 3;
    const h = Math.round(14 + (9 - Math.abs(i - 9)) * 2 + wave);
    box(ctx, x, 196 - h, 2, h, '#b63628');
    box(ctx, x, 196 - Math.floor(h * 0.7), 2, Math.floor(h * 0.7), '#f3732a');
    box(ctx, x, 196 - Math.floor(h * 0.37), 2, Math.floor(h * 0.37), '#ffd16a');
  }
  for (let i = 0; i < 7; i++) {
    const age = (frame + i * 11) % 27;
    box(ctx, 33 + i * 4 + Math.floor(3 * Math.sin(age)), 171 - age, 1, 2, age < 15 ? gold : copper);
    box(ctx, 23 + i * 6, 194 + i % 3, 8, 6, shadow);
    box(ctx, 24 + i * 6, 194 + i % 3, 6, 1, '#bc4d24');
  }
  ctx.restore();
  ctx.save();
  ctx.translate(98, 188);
  ctx.scale(2, 2);
  paintTable(ctx, party, frame);
  ctx.restore();
}
