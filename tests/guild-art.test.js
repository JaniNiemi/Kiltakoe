import test from 'node:test';
import assert from 'node:assert/strict';
import { CLASS_DEFS, ITEM_SLOT_TYPES, STORY_DEFS } from '../src/game/config.js';
import { GUILD_ICONS, paintStory } from '../src/render/guild-art.js';
import { paintFirelight } from '../src/render/tavern.js';
import { paintCamp, paintValley } from '../src/render/title-scene.js';
import { paintRoom, paintTable, ROOM_HEIGHT, ROOM_WIDTH } from '../src/render/party-room.js';
import { paintIcon, paintPortrait } from '../src/render/pixel.js';

function record(paint) {
  const calls = [];
  paint({
    imageSmoothingEnabled: false,
    fillRect(x, y, w, h) {
      assert.ok([x, y, w, h].every(Number.isInteger));
      assert.ok(w > 0 && h > 0);
      assert.match(this.fillStyle, /^#[0-9a-f]{6}$/i);
      calls.push([x, y, w, h, this.fillStyle]);
    },
  });
  assert.ok(calls.length > 0);
  return calls;
}

test('every equipment type has a distinct 16px icon with a rarity accent', () => {
  for (const rows of Object.values(GUILD_ICONS)) {
    assert.equal(rows.length, 16);
    for (const row of rows) assert.equal(row.length, 16);
  }
  const shapes = new Set();
  for (const key of [...ITEM_SLOT_TYPES, 'staff', 'maul', 'focus']) {
    const rows = GUILD_ICONS[key];
    const calls = record(ctx => paintIcon(ctx, rows, '#123456'));
    assert.ok(calls.some(pixel => pixel[4] === '#123456'), key);
    shapes.add(rows.join(''));
  }
  assert.equal(shapes.size, ITEM_SLOT_TYPES.length + 3);
});

test('each class portrait fits the guild frame including weapon pixels', () => {
  const portraits = new Set();
  for (const id of Object.keys(CLASS_DEFS)) {
    const calls = record(ctx => paintPortrait(ctx, id));
    assert.ok(calls.every(([x, y]) => x >= 0 && x < 20 && y >= 0 && y < 20), id);
    portraits.add(JSON.stringify(calls));
  }
  assert.equal(portraits.size, Object.keys(CLASS_DEFS).length);
});

test('story art is deterministic and distinct across the three campaigns', () => {
  const banners = new Set();
  for (const story of Object.keys(STORY_DEFS)) {
    const paint = ctx => paintStory(ctx, story, 'clear');
    const calls = record(paint);
    assert.deepEqual(record(paint), calls);
    banners.add(JSON.stringify(calls));
  }
  assert.equal(banners.size, 3);
});

test('the room reflects each occupied seat including duplicate classes, fame and idle motion', () => {
  const party = ['leader', 'ranger', 'ranger', 'mender', 'arcanist'].map((classId, id) => ({ classId, id }));
  const render = (count, tier = 1, frame = 3) => record(ctx => paintRoom(ctx, party.slice(0, count), tier, frame));
  for (let count = 2; count <= 5; count++) {
    const calls = render(count);
    assert.ok(calls.every(([x, y, w, h]) => x >= 0 && x + w <= ROOM_WIDTH && y >= 0 && y + h <= ROOM_HEIGHT));
    assert.ok(calls.length > render(count - 1).length);
  }
  assert.notDeepEqual(render(5, 4), render(5));
  assert.notDeepEqual(render(5, 1, 5), render(5));
  assert.deepEqual(render(2), render(2));
});

test('standalone tavern table fits every class and redraws cleanly at either facing', () => {
  const designs = new Set();
  for (const classId of Object.keys(CLASS_DEFS)) {
    const party = Object.freeze(Array.from({ length: 5 }, (_, id) => Object.freeze({ classId, id })));
    const paint = ctx => paintTable(ctx, party, 3);
    const calls = record(paint);
    assert.ok(calls.every(([x, y, w, h]) => x >= 0 && x + w <= ROOM_WIDTH && y >= 0 && y + h <= ROOM_HEIGHT));
    assert.deepEqual(record(paint), calls);
    designs.add(JSON.stringify(calls));
  }
  assert.equal(designs.size, Object.keys(CLASS_DEFS).length);
});

test('title art stays on the pixel grid and animates the camp separately', () => {
  assert.deepEqual(record(paintValley), record(paintValley));
  const first = record(ctx => paintCamp(ctx, 0));
  const next = record(ctx => paintCamp(ctx, 1));
  assert.notDeepEqual(first, next);
  assert.deepEqual(first, record(ctx => paintCamp(ctx, 32)));
});

test('tavern firelight stays within the scene and animates independently of the table', () => {
  const render = frame => record(ctx => {
    let x = 0;
    paintFirelight({
      save() {},
      restore() { x = 0; },
      translate(dx) { x += dx; },
      fillRect(left, top, w, h) {
        ctx.fillStyle = this.fillStyle;
        ctx.fillRect(x + left, top, w, h);
      },
    }, frame);
    assert.equal(x, 0);
  });
  const scene = render(0);
  assert.ok(scene.every(([x, y, w, h]) => x >= 0 && x + w <= 480 && y >= 0 && y + h <= 270));
  assert.notDeepEqual(scene, render(3));
  assert.deepEqual(scene, render(0));
});
