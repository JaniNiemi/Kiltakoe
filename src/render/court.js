// Painted once into the static arena cache. All shapes use integer pixel steps.
const stone = ['#100f20', '#1d1b32', '#302c46', '#494260', '#73617a'];
const jade = ['#0c1826', '#162937', '#25404a', '#395866', '#64777b'];
const ash = ['#1c101e', '#301a29', '#4b2633', '#6e3940', '#91534b'];
const night = ['#091322', '#102335', '#164143', '#28715b', '#659052'];
const cold = ['#124855', '#168584', '#37c6b0', '#acffe0'];
const fire = ['#632437', '#b7462e', '#f68437', '#ffdb77'];
const violet = ['#45205c', '#753786', '#ba69cd', '#f3b2fb'];

export function paintCourt(ctx, id, rect, drawLandmarks) {
  const crypt = id === 'necromancer-main-room';
  const keep = id === 'castle-hallway';
  const library = id === 'arcane-library';
  const ritual = id === 'cultist-ritual-room';
  const drain = id === 'sewer';
  const hall = crypt || keep || library || ritual || drain || id === 'hallway';
  const rock = id === 'dragon-den' || id === 'cave' || id === 'mushroom-grotto';
  const green = id === 'forest' || id === 'sunlit-ruins';
  const p =
    id === 'sunlit-ruins'
      ? ['#201b2b', '#393040', '#554445', '#866650', '#bc985b']
      : crypt || drain || id === 'cave'
        ? jade
        : ritual || id === 'dragon-den'
          ? ash
          : green
            ? night
            : stone;
  const light =
    crypt || drain || id === 'graveyard' || id === 'cave'
      ? cold
      : library || id === 'mushroom-grotto'
        ? violet
        : fire;
  const box = (x, y, w, h, c, a) => rect(ctx, x, y, w, h, c, a);
  // Local repeatable decoration pattern, independent of the run seed.
  let seed = 103 * id.length;
  function roll(n) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 4294967296) * n);
  }
  function oval(x, y, w, h, c, a = 1) {
    for (let i = 0; i < h; i += 2) {
      const r = Math.round(w * Math.sqrt(1 - (i / h) ** 2));
      box(x - r, y + i, 2 * r, 2, c, a);
      box(x - r, y - i - 2, 2 * r, 2, c, a);
    }
  }
  function lamp(x, y) {
    oval(x, y - 8, 25, 22, light[1], 0.09);
    oval(x, y - 8, 15, 14, light[2], 0.14);
    oval(x + 3, y + 9, 13, 4, p[0], 0.65);
    box(x - 4, y, 9, 10, p[0]);
    box(x - 2, y, 4, 8, p[3]);
    box(x - 6, y + 6, 13, 3, p[1]);
    box(x - 5, y + 6, 9, 1, light[1]);
    box(x - 7, y - 4, 15, 5, p[0]);
    box(x - 6, y - 2, 11, 2, light[0]);
    box(x - 7, y - 5, 15, 2, light[2]);
    for (const [dx, height] of [
      [-5, 6],
      [-3, 4],
      [-1, 11],
      [1, 8],
      [3, 5],
      [5, 8],
    ]) {
      box(x + dx, y - 5 - height, 2, height, light[1]);
      box(x + dx, y - 4 - height, 1, height, light[2]);
    }
    box(x - 3, y - 9, 7, 5, light[2]);
    box(x - 1, y - 12, 3, 7, light[3]);
    box(x + 1, y - 17, 2, 4, light[2]);
    box(x - 4, y - 20, 1, 2, light[3]);
  }
  function pillar(x, y) {
    oval(x + 8, y, 21, 6, p[0], 0.7);
    box(x - 10, y - 60, 21, 60, p[0]);
    box(x - 8, y - 60, 16, 54, p[2]);
    for (const k of [-7, -3, 1, 5]) {
      box(x + k, y - 59, 2, 52, k < 1 ? p[3] : p[1]);
      box(x + k - 1, y - 59, 1, 52, p[1]);
    }
    for (const [dy, w] of [
      [-47, 12],
      [-42, 10],
      [-18, 9],
      [-10, 11],
      [-5, 14],
    ]) {
      box(x - w, y + dy, w * 2 + 1, 6, p[0]);
      box(x - w + 1, y + dy, w * 2 - 2, 3, p[2]);
      box(x - w + 1, y + dy, w + 1, 1, p[4]);
      box(x + 4, y + dy + 1, w - 5, 2, p[1]);
    }
    box(x - 1, y - 36, 3, 12, light[0]);
    box(x - 3, y - 32, 7, 4, light[1]);
    box(x - 1, y - 33, 3, 6, light[2]);
  }
  function lancet(x, y) {
    // Tall pointed arch with paired lights, tracery and a stepped stone rim.
    for (let i = 0; i < 10; i++) {
      const w = Math.min(16, 2 + i * 2);
      box(x - w - 3, y + i * 2, 2 * w + 7, 2, p[0]);
      box(x - w - 2, y + i * 2, 2 * w + 5, 2, p[3]);
      box(x - w, y + i * 2, 2 * w + 1, 2, p[1]);
    }
    box(x - 19, y + 20, 39, 22, p[0]);
    box(x - 18, y + 20, 37, 21, p[2]);
    box(x - 16, y + 18, 33, 23, p[0]);
    for (const dx of [-8, 8]) {
      for (let j = 0; j < 4; j++) box(x + dx - 1 - j, y + 12 + j * 2, 3 + 2 * j, 2, light[1]);
      box(x + dx - 5, y + 20, 11, 18, light[0]);
      for (let j = 0; j < 4; j++) box(x + dx - 4 + j * 2, y + 20, 1, 17, light[j === 1 ? 2 : 1], 0.75);
      for (const h of [21, 29, 36]) box(x + dx - 5, y + h, 11, 1, p[0]);
    }
    for (let i = -4; i <= 4; i++)
      box(x - 4 + Math.abs(i), y + 11 + i, 9 - 2 * Math.abs(i), 1, light[Math.abs(i) > 2 ? 1 : 2]);
    box(x - 1, y + 9, 3, 5, light[3]);
    box(x - 21, y + 40, 43, 5, p[0]);
    box(x - 20, y + 40, 41, 2, p[3]);
    box(x - 17, y + 40, 23, 1, p[4]);
    oval(x, y + 24, 22, 20, light[1], 0.09);
  }
  function seal(x, y, w, h) {
    for (const scale of [1, 0.93, 0.65]) {
      for (let i = 0; i < 180; i++) {
        const a = (i * Math.PI) / 90;
        box(x + Math.cos(a) * w * scale, y + Math.sin(a) * h * scale, 3, 1, light[1], 0.26);
      }
    }
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      const dx = x + w * 0.8 * Math.cos(a),
        dy = y + h * 0.8 * Math.sin(a);
      for (let j = -3; j <= 3; j++) box(dx - 3 + Math.abs(j), dy + j, 7 - 2 * Math.abs(j), 1, light[1], 0.38);
    }
  }
  if (!hall) drawLandmarks();
  if (hall) {
    // Broad broken flagstones and low contrast inlays in the battle plane.
    for (let j = 0; j < 15; j++)
      for (let i = -1; i < 13; i++) {
        const x = i * 40 + (j % 2) * 20,
          y = 18 * j;
        box(x, y, 39, 17, p[roll(3)], 0.16);
        box(x + 1, y, 35, 1, p[3], 0.17);
        box(x + 39, y, 1, 18, p[0], 0.38);
        box(x, y + 17, 40, 1, p[0], 0.42);
        box(x + 2 + roll(20), y + 2, roll(13), 1, p[4], 0.14);
      }
    if (crypt || ritual || library) seal(240, 150, 112, 73);
    for (const x of [68, 398]) {
      box(x, 0, 14, 270, p[0], 0.55);
      for (let y = 0; y < 270; y += 12) {
        box(x + 1, y, 12, 11, p[2]);
        box(x + 2, y, 1, 10, p[3]);
        box(x + 6, y + 3, 2, 5, light[1], 0.55);
      }
    }
    drawLandmarks();
    box(0, 0, 480, 51, p[0]);
    for (let j = 0; j < 6; j++)
      for (let i = -1; i < 25; i++) {
        const x = i * 20 + (j % 2) * 10;
        box(x, j * 8, 19, 7, p[1 + roll(2)]);
        box(x + 1, j * 8, 16, 1, p[3], 0.48);
        box(x, j * 8 + 5, 19, 2, p[0], 0.42);
      }
    for (let j = 0; j < 3; j++) {
      box(0, 47 + j * 4, 480, 4, p[0]);
      box(0, 47 + j * 4, 480, 1, p[3]);
    }
    if (drain) {
      for (let x = 28; x < 480; x += 53) {
        oval(x, 26, 19, 18, p[3]);
        oval(x, 28, 16, 16, p[0]);
        for (let i = -10; i <= 10; i += 5) box(x + i, 13, 2, 28, p[2]);
        box(x - 14, 22, 29, 2, p[1]);
        box(x - 14, 41, 28, 2, light[1], 0.5);
      }
    } else if (library) {
      const spines = ['#934449', '#634469', '#9c733e', '#2f666a', '#424567'];
      for (let y = 0; y < 45; y += 15) {
        for (let x = 0; x < 480; x += 5) {
          const h = 7 + roll(6);
          box(x, y + 12 - h, 4, h, spines[roll(5)]);
          box(x, y + 14 - h, 3, 1, '#da9a62', 0.62);
        }
        box(0, y + 12, 480, 3, '#21131d');
        box(0, y + 12, 480, 1, '#875145');
      }
      for (const x of [152, 328]) lancet(x, 0);
    } else {
      for (const x of [38, 152, 208, 272, 328, 442]) lancet(x, 0);
      if (keep || ritual)
        for (const x of [77, 403]) {
          box(x - 14, 0, 29, 43, '#36172b');
          box(x - 12, 0, 25, 42, '#9b3341');
          for (let j = 0; j < 13; j++) box(x - 12 + j, 42 + j, 25 - 2 * j, 1, '#7c2638');
          for (const k of [-10, 10]) box(x + k, 0, 1, 44, '#e69652');
          for (let j = -9; j <= 9; j++) {
            box(x - Math.abs(j), 22 + j, 2, 1, '#edb765');
            box(x + Math.abs(j), 22 + j, 2, 1, '#edb765');
          }
          box(x - 1, 12, 3, 24, '#edb765');
          box(x - 4, 17, 9, 2, '#ffe49e');
        }
    }
    for (const x of [13, 111, 180, 300, 369, 467]) pillar(x, 61);
    for (const x of [97, 383]) lamp(x, 59);
    for (const x of [26, 454]) lamp(x, 213);
  }
  function tuft(x, y) {
    box(x - 2, y, 7, 2, p[0], 0.65);
    box(x - 2, y - 2, 2, 2, p[2]);
    box(x, y - 3, 2, 4, p[3]);
    box(x + 3, y - 2, 1, 3, p[3]);
    box(x, y - 4, 1, 2, p[4]);
  }
  function crag(x, y, w, h) {
    // Split, overhanging rock face with a bevel on the lit edge.
    const z = green ? ['#161523', '#30232c', '#52353a', '#805647', '#ad7951'] : p;
    oval(x + 4, y, w + 4, 5, z[0], 0.68);
    for (let i = 0; i < h; i += 2) {
      const cut = Math.floor(Math.abs(i - h / 2) / 5);
      const left = x - w + cut;
      box(left - 1, y - h + i, 2 * (w - cut) + 2, 2, z[0]);
      box(left + 1, y - h + i, w, 2, z[i < h * 0.65 ? 2 : 1]);
      box(left + 2, y - h + i, Math.max(1, w - i / 2), 2, z[3]);
      box(x + 2, y - h + i, w - cut - 4, 2, z[1]);
    }
    oval(x, y - h, w - 1, 6, z[0]);
    oval(x - 1, y - h - 1, w - 2, 5, z[3]);
    oval(x - 3, y - h - 2, w - 5, 3, z[4]);
    box(x - 2, y - h + 5, 2, h / 2, z[1]);
    box(x, y - h + 3, 4, 3, z[1]);
    if (green) {
      oval(x - 2, y - h - 4, w - 2, 4, p[3]);
      for (let j = 0; j < 4; j++) tuft(x - w + roll(w * 2), y - h - 5 + roll(4));
    }
  }
  function bough(x, y, w) {
    // Stagger the low silhouette and overlap lobes along the sunward edge.
    const tip = roll(4);
    oval(x + 2, y + 3, w + 1, 9 + tip, p[0]);
    oval(x, y, w, 9, p[1]);
    oval(x - 2, y - 3, w - 3, 7, p[2]);
    for (let j = 0; j < 16; j++) {
      const dx = x + roll(2 * w - 6) - w + 3;
      const dy = y + roll(10) - 6;
      const shade = dy > y + 1 ? 1 : 2;
      box(dx - 3, dy, 7, 3, p[shade]);
      box(dx - 1, dy + 2, 4, 3, p[shade]);
      box(dx - 3, dy - 1, 4, 2, p[shade + 1]);
      if (j % 3 === 0) box(dx - 4, dy, 3, 2, p[shade + 2]);
    }
    for (let i = 0; i < 5; i++) {
      const dx = x - w + 2 + i * 5;
      const dy = y - 4 - roll(7) + Math.abs(2 - i) * 2;
      box(dx, dy, 7, 4, p[2]);
      box(dx + 2, dy - 2, 4, 5, p[3]);
      box(dx, dy, 5, 2, p[3]);
      if (i < 3) box(dx + 2, dy - 2, 3, 1, p[4]);
      box(dx + 4, dy + 5 + tip, 2, 2, p[3]);
    }
  }
  function oak(x, y) {
    oval(x + 7, y, 27, 8, p[0], 0.65);
    for (let i = 0; i < 20; i++) {
      const bend = Math.floor(3 * Math.sin(i / 5));
      const root = Math.max(0, i - 12);
      const l = x + bend - root - 7;
      box(l - 2, y - 20 + i, 18 + 2 * root, 1, '#0e111f');
      box(l, y - 20 + i, 11 + root, 1, '#382633');
      box(l + 1, y - 20 + i, 3, 1, '#785044');
      box(l + 6 + root, y - 20 + i, 2, 1, '#58343a');
    }
    for (const [dx, dy, w] of [
      [13, -20, 15],
      [-12, -21, 16],
      [0, -17, 13],
      [10, -32, 15],
      [-9, -33, 17],
      [0, -43, 14],
    ])
      bough(x + dx, y + dy, w);
    tuft(x - 10, y + 2);
    tuft(x + 12, y - 3);
  }
  if (!hall && !rock) {
    // A winding dirt track with two broken, grassy verges.
    for (let y = 0; y < 270; y += 3) {
      const cx = 230 + Math.round(55 * Math.sin(y / 51));
      const w = 43 + roll(9) + Math.round(10 * Math.cos(y / 16));
      box(cx - w - 9, y, 2 * w + 18, 3, '#635044', 0.15);
      box(cx - w, y, 2 * w, 3, '#866342', green ? 0.25 : 0.12);
      box(cx + roll(w * 2) - w, y, roll(9) + 2, 1, '#9b7955', 0.25);
      if (roll(2)) tuft(cx + (roll(2) ? 1 : -1) * (w + roll(12)), y);
    }
    for (let i = 0; i < 80; i++) {
      const x = roll(480),
        y = roll(270);
      if (x > 125 && x < 355 && y > 65 && y < 205) continue;
      oval(x, y, 15, 6, p[2], 0.48);
      for (let j = 0; j < 6; j++) tuft(x + roll(30) - 15, y + roll(11) - 5);
      if (i % 4 === 0) {
        box(x, y - 5, 3, 2, '#ac6576');
        box(x + 1, y - 6, 1, 2, '#edb573');
      }
    }
    for (let x = 0; x < 500; x += 24) crag(x, 27 + roll(14), 14 + roll(4), 18 + roll(5));
    for (let x = 0; x < 500; x += 23) crag(x, 279 + roll(6), 15, 24 + roll(12));
    if (id === 'forest') {
      for (let x = 0; x < 520; x += 42) oak(x, 37 + roll(27));
      for (let x = 0; x < 505; x += 28) bough(x, roll(19), 17);
      for (const [x, y] of [[68, 97], [66, 227], [395, 91], [410, 233]]) {
        bough(x, y, 14);
        bough(x - 14, y + 6, 12);
        tuft(x + 12, y + 12);
      }
      for (const x of [10, 468]) for (let y = 65; y < 270; y += 38) oak(x + roll(29) - 14, y + roll(14));
      for (const x of [25, 72, 105, 391, 428, 467]) oak(x, 284 + roll(13));
    } else {
      for (const x of [24, 94, 364, 442]) {
        pillar(x, 50 + roll(16));
        pillar(x, 267 - roll(8));
      }
      for (const x of [20, 452]) {
        for (let y = 32; y < 246; y += 27) bough(x, y, 18);
        lamp(x + 7, 138);
      }
    }
  }
  if (id === 'sunlit-ruins') {
    for (let i = 0; i < 5; i++) {
      const left = 45 + i * 85;
      for (let j = 0; j < 94; j++) {
        box(left - j, 3 * j, 18 + i * 4, 3, '#ffb968', 0.055);
        box(left - j + 32, 3 * j, 5, 3, '#ffd57b', 0.045);
      }
    }
  }
  if (rock) {
    for (let x = 0; x < 500; x += 19) {
      crag(x, 18 + roll(24), 12 + roll(7), 22);
      crag(x, 290, 13 + roll(5), 25 + roll(22));
    }
    for (const x of [8, 472]) for (let y = 35; y < 260; y += 21) crag(x, y, 12 + roll(12), 20);
    for (let i = 0; i < 22; i++) {
      const x = roll(2) ? 26 + roll(55) : 399 + roll(55),
        y = 25 + roll(223);
      oval(x, y, 20, 9, light[1], 0.12);
      if (id === 'mushroom-grotto') {
        box(x - 2, y - 10, 5, 12, p[3]);
        box(x - 2, y - 10, 2, 10, light[2]);
        oval(x, y - 9, 10, 4, p[0]);
        oval(x, y - 12, 9, 6, light[0]);
        oval(x - 2, y - 14, 6, 4, light[1]);
        box(x - 5, y - 16, 3, 2, light[3]);
        box(x + 3, y - 13, 2, 2, light[2]);
      } else {
        for (let j = -1; j <= 1; j++) {
          const h = 7 + roll(11);
          for (let k = 0; k < h; k++) {
            const l = x + j * (5 + Math.floor(k / 4));
            const width = Math.min(3, h - k);
            box(l - width, y - k, width * 2, 1, light[0]);
            box(l - width, y - k, width, 1, light[1]);
            box(l - width, y - k, 1, 1, light[2]);
          }
        }
      }
    }
    if (id === 'dragon-den') seal(240, 149, 130, 78);
  }
}
