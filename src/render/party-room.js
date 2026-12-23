import { paintSeatedHero } from './pixel.js';

export const ROOM_WIDTH = 144;
export const ROOM_HEIGHT = 40;
const seats = [71, 91, 51, 111, 31];
const ink = '#160f1c';
const oak = '#66362b';
const gold = '#e9a95c';
const light = '#fff2b0';

// All coordinates are native pixels. The animation clock is independent of the run.
function roomTools(ctx, frame) {
  function box(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  function flame(x, y, size) {
    const lean = [0, 1, 0, -1, 0, 0][(frame + x) % 6];
    box(x - size, y - size, 2 * size + 1, size, '#d4512e');
    box(x - size + 1, y - size * 2, 2 * size - 1, size * 2, '#ff962e');
    box(x + lean, y - size * 2 - 1, 1, size + 1, gold);
    box(x, y - size, 1, size, light);
  }

  return { box, flame };
}

export function paintRoom(ctx, party, tier, frame) {
  const { box, flame } = roomTools(ctx, frame);
  // Stone, exposed beams and the warm edge of the hearth.
  box(0, 0, 144, 40, ink);
  for (let y = 0; y < 30; y += 5) {
    for (let x = (y % 2) * 5; x < 135; x += 10) {
      box(x, y, 9, 4, x < 30 ? '#66332c' : '#392532');
      box(x, y, 8, 1, x < 30 ? '#8e4830' : '#49313a');
    }
  }
  for (const x of [0, 25, 55, 85, 114, 139]) {
    box(x, 0, 5, 33, ink);
    box(x + 1, 0, 2, 31, oak);
    box(x + 1, 2, 1, 26, '#915034');
    for (let i = 0; i < 6; i++) {
      if (x > 0) box(x - i, 8 - i, 2, 2, '#542733');
      if (x < 139) box(x + 3 + i, 8 - i, 2, 2, '#542733');
    }
  }
  box(0, 0, 144, 3, ink);
  box(0, 1, 144, 1, oak);
  for (let y = 30; y < 39; y += 3) box(0, y, 144, 2, '#48242a');

  // Mantel, recessed firebox and hot coals.
  box(2, 12, 24, 4, ink);
  box(2, 12, 24, 1, '#be7043');
  box(3, 13, 22, 1, oak);
  box(6, 16, 16, 14, '#321623');
  box(7, 18, 14, 11, '#7b2620');
  box(8, 23, 12, 6, '#bd4222');
  for (const x of [4, 22]) {
    for (let y = 16; y < 30; y += 4) {
      box(x, y, 3, 3, '#89453b');
      box(x === 4 ? 6 : 22, y, 1, 3, '#d7773a');
    }
  }
  flame(10, 28, 2);
  flame(14, 28, 3 + (frame % 4 === 0 ? 1 : 0));
  flame(18, 28, 2);
  box(6, 28, 16, 2, ink);
  box(8, 28, 6, 1, '#e95c2f');
  box(16, 29, 4, 1, gold);
  box(3, 30, 22, 1, '#c2723e');
  box(7, 33, 13, 1, '#8e4930');
  box(10, 36, 7, 1, oak);

  // Cool moonlight in a leaded arched window.
  for (let i = -8; i <= 8; i++) {
    const top = 4 + Math.floor(i * i / 10);
    box(128 + i, top, 1, 23 - top, '#29365b');
    box(128 + i, top, 1, 2, '#556592');
    box(128 + i, 20 - Math.abs(i % 5), 1, 4 + Math.abs(i % 5), '#171e38');
    if ((i + 9) % 3 === 0) {
      const drop = top + (frame * 2 + i + 9) % (20 - top);
      box(128 + i, drop, 1, 2, '#697ba5');
    }
  }
  box(130, 9, 4, 4, '#a9c5e0');
  box(131, 8, 3, 4, '#d2e3ec');
  box(132, 8, 3, 3, '#29365b');
  box(127, 5, 2, 19, ink);
  box(120, 14, 17, 1, ink);
  box(118, 24, 21, 2, oak);
  box(119, 24, 18, 1, '#86616a');

  // A party pennant, provisions and small keepsakes earned through fame.
  box(63, 3, 16, 9, '#732337');
  for (let i = 0; i < 5; i++) box(64 + i, 12 + i, 14 - 2 * i, 1, '#732337');
  box(62, 3, 18, 1, '#b57547');
  for (let i = -3; i <= 3; i++) {
    const offset = 3 - Math.abs(i);
    box(71 + i, 9 - offset, 1, 1, gold);
    box(71 + i, 9 + offset, 1, 1, gold);
  }
  for (const x of [34, 94]) {
    box(x, 13, 15, 2, ink);
    box(x, 13, 15, 1, '#97563c');
    for (let i = 0; i < 3; i++) {
      const color = ['#497376', '#b56939', '#954455'][i];
      box(x + 2 + 4 * i, 10, 3, 3, color);
      box(x + 3 + 4 * i, 8 - i % 2, 1, 3, color);
      box(x + 2 + 4 * i, 10, 1, 1, '#d7ae77');
    }
  }
  for (const x of [14, 8, 20].slice(0, tier - 1)) {
    box(x - 2, 7, 5, 3, gold);
    box(x - 1, 10, 3, 1, '#b86a32');
    box(x, 10, 1, 2, gold);
    box(x - 1, 6, 2, 2, light);
  }

  paintTable(ctx, party, frame);
}

export function paintTable(ctx, party, frame) {
  const { box, flame } = roomTools(ctx, frame);
  // Fixed places keep existing guests seated when a recruit joins.
  for (let i = 0; i < party.length; i++) {
    const x = seats[i];
    const sip = (frame + i * 7) % 38;
    box(x - 8, 21, 16, 10, ink);
    box(x - 7, 20, 14, 2, '#925036');
    box(x - 7, 22, 14, 8, '#54232c');
    paintSeatedHero(ctx, party[i].classId, x, sip < 3 ? 17 : 16, x > 71);
    const hand = x + (x > 71 ? -5 : 4);
    const y = sip < 3 ? 25 : 28;
    box(hand - 1, y - 2, 4, 4, ink);
    box(hand, y - 1, 2, 3, '#ae6440');
    box(hand - 1, y - 2, 4, 1, '#efbe80');
    box(hand - 1, y, 2, 1, '#ffcd92');
  }
  // Bevelled oak tabletop, map and a loaf of bread.
  box(21, 30, 101, 6, ink);
  box(23, 29, 97, 4, '#975135');
  box(23, 29, 97, 1, '#bd7542');
  box(21, 33, 101, 1, '#dc8d4a');
  for (const x of [27, 109]) {
    box(x, 35, 6, 5, ink);
    box(x + 1, 35, 2, 4, oak);
  }
  for (let x = 25; x < 115; x += 12) {
    box(x, 31, 7, 1, oak);
    box(x + 4, 32, 6, 1, '#ca7044');
    box(x, 34, 1, 1, gold);
  }
  for (const x of [25, 115]) {
    box(x, 31, 3, 4, '#643340');
    box(x, 31, 3, 1, gold);
    box(x + 1, 33, 1, 1, light);
  }
  box(61, 30, 18, 3, '#dba35d');
  box(63, 30, 14, 1, '#ffe4a0');
  box(67, 31, 5, 1, '#a45638');
  box(73, 32, 2, 1, '#a45638');
  box(90, 31, 9, 1, ink);
  box(91, 29, 7, 2, '#d7883b');
  box(93, 28, 4, 2, gold);
  for (const x of [41, 101]) {
    box(x - 2, 31, 5, 1, '#612c2a');
    box(x - 1, 26, 2, 5, '#ffc978');
    flame(x, 26, 1);
  }
}
