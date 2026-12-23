import test from 'node:test';
import assert from 'node:assert/strict';

import { createPixelRenderer } from '../src/render/pixel.js';
import {
  SCENE_ART,
  SCENE_IDS,
  TILE_MATRICES,
  MATRIX_ROLE_KEYS,
} from '../src/render/scene-data.js';
import { BRUTE_CHARGE, CLASS_DEFS, PALETTE, WORLD } from '../src/game/config.js';

const CANONICAL_IDS = [
  'sewer',
  'cave',
  'hallway',
  'castle-hallway',
  'dragon-den',
  'necromancer-main-room',
  'cultist-ritual-room',
  'forest',
  'graveyard',
  'arcane-library',
  'sunlit-ruins',
  'mushroom-grotto',
];

function makeCombat(sceneId = 'hallway', overrides = {}) {
  return {
    sceneId,
    party: [],
    enemies: [],
    projectiles: [],
    zones: [],
    relics: [],
    effects: [],
    quest: { type: 'clear', story: 'dragon', target: 8 },
    time: 0,
    kills: 0,
    collected: 0,
    objectiveProgress: 0,
    ...overrides,
  };
}

function makeActor(classId, overrides = {}) {
  return {
    classId,
    x: 240,
    y: 135,
    r: classId === 'vanguard' ? 12 : 11,
    hp: 100,
    maxHp: 100,
    range: classId === 'vanguard' ? 23 : classId === 'rogue' ? 22 : 25,
    down: false,
    flash: 0,
    faceX: 1,
    faceY: 0,
    attackTimer: 0,
    attackInterval: classId === 'vanguard' ? 0.95 : classId === 'rogue' ? 0.65 : 0.72,
    ...overrides,
  };
}

function makeProjectile(kind, overrides = {}) {
  return {
    x: 100,
    y: 100,
    vx: 20,
    vy: 0,
    r: 4,
    color: CLASS_DEFS.rogue.accent,
    kind,
    ...overrides,
  };
}

function createRecordingRenderer() {
  const calls = [];
  const clears = [];
  const ctx = {
    globalAlpha: 1,
    fillStyle: '#000000',
    imageSmoothingEnabled: true,
    fillRect(x, y, width, height) {
      calls.push({ x, y, width, height, color: ctx.fillStyle, alpha: ctx.globalAlpha, order: calls.length });
    },
    clearRect(x, y, width, height) {
      clears.push({ x, y, width, height });
    },
  };
  const canvas = {
    width: 300,
    height: 150,
    style: {},
    getContext(kind) {
      assert.equal(kind, '2d');
      return ctx;
    },
  };
  const renderer = createPixelRenderer(canvas);
  return { renderer, canvas, ctx, calls, clears };
}

function signature(calls) {
  return JSON.stringify(calls.map((call) => [call.x, call.y, call.width, call.height, call.color, call.alpha]));
}

function renderSignature(combat, seconds = 1.25) {
  const harness = createRecordingRenderer();
  harness.renderer.render(combat, seconds);
  return { ...harness, signature: signature(harness.calls) };
}

function assertFiniteIntegerCalls(calls) {
  assert.ok(calls.length > 0);
  for (const call of calls) {
    for (const key of ['x', 'y', 'width', 'height']) {
      assert.ok(Number.isFinite(call[key]), `${key} must be finite`);
      assert.ok(Number.isInteger(call[key]), `${key} must be an integer`);
    }
    assert.ok(call.width > 0 && call.height > 0);
  }
}

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) deepFreeze(child);
  }
  return value;
}

function isRingCall(call) {
  return call.width === 1 && call.height === 1 && (
    (call.color === PALETTE.ink && call.alpha === 0.18)
    || (call.color === CLASS_DEFS.leader.color && call.alpha === 0.28)
  );
}

test('all 12 canonical scenes have distinct deterministic finite pixel output', () => {
  assert.deepEqual(SCENE_IDS, CANONICAL_IDS);
  const signatures = new Set();
  for (const sceneId of CANONICAL_IDS) {
    assert.ok(SCENE_ART[sceneId], `missing ${sceneId}`);
    const first = renderSignature(makeCombat(sceneId));
    const second = renderSignature(makeCombat(sceneId));
    assert.equal(first.signature, second.signature, `${sceneId} is not deterministic`);
    assertFiniteIntegerCalls(first.calls);
    assert.ok(first.calls.some((call) => (
      (call.width >= 32 && call.width < WORLD.WIDTH)
      || (call.height >= 32 && call.height < WORLD.HEIGHT)
    )), `${sceneId} needs a readable large landmark`);
    assert.ok(!signatures.has(first.signature), `${sceneId} duplicates another scene`);
    signatures.add(first.signature);
    assert.equal(first.canvas.width, WORLD.WIDTH);
    assert.equal(first.canvas.height, WORLD.HEIGHT);
    assert.equal(first.canvas.style.imageRendering, 'pixelated');
    assert.equal(first.ctx.imageSmoothingEnabled, false);
  }
  assert.equal(signatures.size, 12);
});

test('structured regions emit their data colors, positions, and central fades', () => {
  for (const sceneId of CANONICAL_IDS) {
    const scene = SCENE_ART[sceneId];
    const { calls } = renderSignature(makeCombat(sceneId), 0);
    for (const region of scene.regions) {
      const rows = TILE_MATRICES[region.matrix];
      const firstRow = rows[0];
      const offset = [...firstRow].findIndex((key) => key !== '.');
      assert.ok(offset >= 0, `${sceneId} ${region.matrix} needs a visible first row`);
      const key = firstRow[offset];
      const role = MATRIX_ROLE_KEYS[key];
      const tileX = region.x + offset;
      const tileY = region.y;
      const central = tileX >= 4 && tileX < 26 && tileY >= 3 && tileY < 14;
      const expectedAlpha = region.alpha * (central ? (region.centralFade ?? 1) : 1);
      const expectedX = tileX * 16;
      const expectedY = tileY * 16;
      assert.ok(calls.some((call) => (
        call.x === expectedX && call.y === expectedY
        && call.color === scene.palette[role]
        && Math.abs(call.alpha - expectedAlpha) < 1e-9
      )), `${sceneId} did not render region ${region.matrix} at ${expectedX},${expectedY}`);
    }
  }
});

test('scene resolution prefers sceneId and limits legacy inference to old fixtures', () => {
  const unknown = renderSignature(makeCombat('not-a-scene'));
  const hallway = renderSignature(makeCombat('hallway'));
  assert.equal(unknown.signature, hallway.signature);
  const prototypeId = renderSignature(makeCombat('__proto__'));
  assert.equal(prototypeId.signature, hallway.signature);

  const legacy = makeCombat(null, { biome: 'grass' });
  const forest = renderSignature(makeCombat('forest'));
  assert.equal(renderSignature(legacy).signature, forest.signature);
});

test('hostile and friendly zones retain semantic contrast in every scene', () => {
  for (const sceneId of CANONICAL_IDS) {
    const combat = makeCombat(sceneId, {
      zones: [
        { x: 180, y: 130, r: 24, t: 0.5, max: 1, hostile: true },
        { x: 300, y: 130, r: 20, t: 0.5, max: 1, friendly: true },
      ],
    });
    const { calls } = renderSignature(combat, 0);
    assert.ok(calls.some((call) => call.color === PALETTE.danger), `${sceneId} hostile color`);
    assert.ok(calls.some((call) => call.color === PALETTE.heal), `${sceneId} friendly color`);
    assert.ok(calls.some((call) => call.color === PALETTE.ink && call.alpha >= 0.5), `${sceneId} keyline`);
    assert.ok(calls.some((call) => call.color === '#fff4d6'), `${sceneId} hostile pale core`);
    assert.ok(calls.some((call) => call.color === '#d8ffe5'), `${sceneId} friendly pale core`);
  }
});

test('leader ring follows range every frame, hides when invalid or down, and precedes zones', () => {
  const harness = createRecordingRenderer();
  const combat = makeCombat('hallway', {
    party: [makeActor('leader')],
    zones: [{ x: 240, y: 135, r: 30, t: 0.5, max: 1, hostile: true }],
  });
  harness.renderer.render(combat, 0);
  const firstRing = harness.calls.filter(isRingCall);
  assert.ok(firstRing.length > 0);
  const firstRingOrder = harness.calls.findIndex(isRingCall);
  const firstZoneOrder = harness.calls.findIndex((call) => call.color === PALETTE.danger && call.alpha > 0.5);
  assert.ok(firstRingOrder >= 0 && firstZoneOrder > firstRingOrder);

  harness.calls.length = 0;
  combat.party[0].range = 40;
  harness.renderer.render(combat, 0);
  const secondRing = harness.calls.filter(isRingCall);
  assert.ok(secondRing.length > 0);
  assert.notEqual(signature(firstRing), signature(secondRing));

  for (const leader of [
    makeActor('leader', { down: true }),
    makeActor('leader', { hp: 0 }),
    makeActor('leader', { range: 0 }),
    makeActor('leader', { range: Number.NaN }),
  ]) {
    const result = renderSignature(makeCombat('hallway', { party: [leader] }), 0);
    assert.equal(result.calls.filter(isRingCall).length, 0);
  }
});

test('downed actors keep their sprite without a persistent duplicate DOWN label', () => {
  const baseline = renderSignature(makeCombat('hallway'), 0);
  const down = renderSignature(makeCombat('hallway', {
    party: [makeActor('leader', { down: true, hp: 0 })],
  }), 0);
  assert.equal(signature(down.calls.slice(0, baseline.calls.length)), baseline.signature);
  const actorCalls = down.calls.slice(baseline.calls.length);
  assert.ok(actorCalls.some((call) => call.alpha === 0.62), 'down sprite remains visible');
  assert.ok(!actorCalls.some((call) => call.color === PALETTE.danger && call.alpha === 0.9), 'persistent DOWN text must not duplicate event text');

  const event = renderSignature(makeCombat('hallway', {
    party: [makeActor('leader', { down: true, hp: 0 })],
    effects: [{ x: 240, y: 100, text: 'LEADER DOWN', t: 1, max: 1.2, color: PALETTE.danger }],
  }), 0);
  assert.ok(event.calls.length > down.calls.length, 'one-shot leader-down event text remains visible');
});

test('vanguard spear has idle, timer-driven thrust, and facing-aware output', () => {
  const idle = renderSignature(makeCombat('hallway', {
    party: [makeActor('vanguard', { attackTimer: 0, attackInterval: 0.95, faceX: 1 })],
  }), 0);
  const thrust = renderSignature(makeCombat('hallway', {
    party: [makeActor('vanguard', { attackTimer: 0.95, attackInterval: 0.95, faceX: 1 })],
  }), 0);
  const late = renderSignature(makeCombat('hallway', {
    party: [makeActor('vanguard', { attackTimer: 0.1, attackInterval: 0.95, faceX: 1 })],
  }), 0);
  const left = renderSignature(makeCombat('hallway', {
    party: [makeActor('vanguard', { attackTimer: 0.95, attackInterval: 0.95, faceX: -1 })],
  }), 0);
  const vertical = renderSignature(makeCombat('hallway', {
    party: [makeActor('vanguard', { attackTimer: 0.95, attackInterval: 0.95, faceX: 0, faceY: -1 })],
  }), 0);
  assert.notEqual(idle.signature, thrust.signature);
  assert.equal(idle.signature, late.signature);
  assert.notEqual(thrust.signature, left.signature);
  assert.notEqual(thrust.signature, vertical.signature);
  assert.ok(idle.calls.some((call) => call.color === CLASS_DEFS.vanguard.accent));
  assert.ok(thrust.calls.some((call) => call.color === CLASS_DEFS.vanguard.accent));
  assert.ok(idle.calls.some((call) => call.color === '#fff4d6' && call.x > 240 && call.y < 135), 'spear needs a pale readable tip');
  assert.ok(left.calls.some((call) => call.color === '#fff4d6' && call.x < 240 && call.y < 135), 'spear tip must follow facing');
});

test('rogue throw pose and dagger projectiles are distinct from arrows and bolts', () => {
  const idle = renderSignature(makeCombat('hallway', {
    party: [makeActor('rogue', { attackTimer: 0, attackInterval: 0.65 })],
  }), 0);
  const throwing = renderSignature(makeCombat('hallway', {
    party: [makeActor('rogue', { attackTimer: 0.65, attackInterval: 0.65 })],
  }), 0);
  assert.notEqual(idle.signature, throwing.signature);

  const dagger = renderSignature(makeCombat('hallway', { projectiles: [makeProjectile('rogue_attack')] }), 0);
  const daggerShot = renderSignature(makeCombat('hallway', { projectiles: [makeProjectile('dagger_shot')] }), 0);
  const arrow = renderSignature(makeCombat('hallway', { projectiles: [makeProjectile('ranger_attack')] }), 0);
  const bolt = renderSignature(makeCombat('hallway', { projectiles: [makeProjectile('arcanist_attack')] }), 0);
  const vertical = renderSignature(makeCombat('hallway', {
    projectiles: [makeProjectile('rogue_attack', { vx: 0, vy: 20 })],
  }), 0);
  assert.equal(dagger.signature, daggerShot.signature, 'dagger kinds must precede generic shot fallback');
  assert.notEqual(dagger.signature, arrow.signature);
  assert.notEqual(dagger.signature, bolt.signature);
  assert.notEqual(arrow.signature, bolt.signature);
  assert.notEqual(dagger.signature, vertical.signature, 'dagger rotation/trail must follow velocity');
  assert.ok(dagger.calls.some((call) => call.color === PALETTE.ink && Math.hypot(call.x - 100, call.y - 100) < 15));
  assert.ok(dagger.calls.some((call) => call.color === '#fff4d6' && Math.hypot(call.x - 100, call.y - 100) < 15));
  assert.ok(dagger.calls.some((call) => call.alpha > 0 && call.alpha < 0.5 && call.x < 100));
});

test('frozen combat inputs remain unchanged through all render paths', () => {
  const combat = makeCombat('mushroom-grotto', {
    party: [
      makeActor('leader'),
      makeActor('vanguard', { attackTimer: 0.95 }),
      makeActor('rogue', { attackTimer: 0.65 }),
    ],
    enemies: [{ kind: 'boss', variant: 'dragon', x: 360, y: 70, r: 25, hp: 500, maxHp: 500, flash: 0 }],
    zones: [{ x: 200, y: 150, r: 25, t: 0.5, max: 1, hostile: true }],
    relics: [{ x: 120, y: 180 }],
    projectiles: [makeProjectile('rogue_attack')],
    effects: [{ x: 100, y: 100, text: 'HIT', t: 0.5, max: 1, color: PALETTE.gold }],
  });
  const before = JSON.stringify(combat);
  deepFreeze(combat);
  assert.doesNotThrow(() => renderSignature(combat, 2));
  assert.equal(JSON.stringify(combat), before);
});

test('party hits lean away from facing with anchored feet and a matching flash', () => {
  const baseline = renderSignature(makeCombat(), 0).calls.length;
  for (const classId of ['leader', 'vanguard', 'rogue']) {
    for (const faceX of [-1, 1]) {
      function pixels(flash) {
        const actor = makeActor(classId, { flash, faceX, range: 0 });
        const { calls } = renderSignature(makeCombat('hallway', { party: [actor] }), 0);
        return calls.slice(baseline).filter((call) => call.width === 1 && call.height === 1);
      }
      const idle = pixels(0);
      const hit = pixels(0.16);
      const bright = hit.filter((call) => call.color === PALETTE.text && call.alpha === 0.86);
      assert.equal(bright.length, idle.length);
      assert.equal(bright[0].x - idle[0].x, -2 * faceX);
      const foot = Math.max(...idle.map((pixel) => pixel.y));
      for (const [i, pixel] of idle.entries()) {
        const shift = (bright[i].x - pixel.x) * faceX;
        assert.ok(shift >= -2 && shift <= 0);
        if (pixel.y === foot) assert.equal(bright[i].x, pixel.x);
        assert.equal(bright[i].x, hit[i].x);
        assert.equal(bright[i].y, pixel.y);
      }
    }
  }
});

test('enemy projectiles have a dark outline and a bright core over every arena', () => {
  for (const id of CANONICAL_IDS) {
    const shots = ['hostile_shot', 'necromancer_bolt', 'dragon_volley', 'cult_volley']
      .map((kind, i) => makeProjectile(kind, { x: 60 + i * 120, hostile: true, color: PALETTE.danger }));
    const baseline = renderSignature(makeCombat(id), 0).calls.length;
    const { calls } = renderSignature(makeCombat(id, { projectiles: shots }), 0);
    const pixels = calls.slice(baseline);
    for (const shot of shots) {
      const nearby = pixels.filter((p) => Math.abs(p.x - shot.x) <= 6 && Math.abs(p.y - shot.y) <= 6);
      const outline = nearby.find((p) => p.width === 3 && p.color === PALETTE.ink);
      const highlight = nearby.find((p) => p.width === 1 && p.color === '#fff4d6');
      assert.ok(outline && highlight && outline.order < highlight.order, id + ' ' + shot.kind);
    }
  }
});

test('number budget favors party health and critical hits and suppresses overlaps', () => {
  const effects = Array.from({ length: 7 }, (_, i) => ({
    kind: 'number', text: '12', x: 60 + 40 * i, y: 120, color: '#00000' + i,
    t: 0.4, max: 0.5, party: i === 0, critical: i === 1,
  }));
  effects[2].x = effects[0].x;
  const { calls } = renderSignature(makeCombat('forest', { effects }));
  const shown = effects.filter(e => calls.some(c => c.color === e.color));
  assert.deepEqual(shown, [effects[0], effects[1], effects[5], effects[6]]);
});

test('charge warning follows the locked direction and shots draw over effects', () => {
  const enemy = { kind: 'brute', x: 120, y: 130, r: 13, hp: 100, maxHp: 100, speed: 34,
    cooldowns: { windup: 0.4, endX: 205, endY: 130 } };
  const state = makeCombat('forest', { enemies: [enemy],
    projectiles: [makeProjectile('hostile_shot', { hostile: true, x: 150, y: 130 })] });
  const { calls } = renderSignature(state);
  const warning = calls.find(c => c.x === 132 && c.y === 129 && c.width === 3 && c.color === PALETTE.danger);
  assert.ok(warning);
  assert.ok(calls.some(c => c.color === '#fff4d6' && c.order > warning.order));
});

test('low health pulses at the edge until the leader goes down', () => {
  const edge = hp => renderSignature(makeCombat('forest', { party: [makeActor('leader', { hp, down: hp === 0 })] }))
    .calls.some(c => c.color === PALETTE.danger && c.width === WORLD.WIDTH && c.height === 2);
  assert.equal(edge(26), false);
  assert.equal(edge(25), true);
  assert.equal(edge(0), false);
});

test('Rally Ward badge only appears on a protected living hero', () => {
  const badge = (ward, down) => renderSignature(makeCombat('forest', {
    party: [makeActor('leader', { ward, down })],
  })).calls.some(c => c.color === '#8ceaff' && c.width === 7);
  assert.ok(badge(3, false));
  assert.ok(!badge(0, false));
  assert.ok(!badge(3, true));
});

function parseHexColor(color) {
  const hex = String(color || '#000000').replace('#', '');
  if (hex.length !== 6) return [0, 0, 0];
  return [
    parseInt(hex.slice(0, 2), 16) || 0,
    parseInt(hex.slice(2, 4), 16) || 0,
    parseInt(hex.slice(4, 6), 16) || 0,
  ];
}

function createPixelBufferCanvas(width, height, counters = null) {
  let w = width;
  let h = height;
  let data = new Uint8ClampedArray(w * h * 4);
  const ctx = {
    globalAlpha: 1,
    fillStyle: '#000000',
    imageSmoothingEnabled: true,
    _tx: 0,
    _ty: 0,
    translate(dx, dy) {
      ctx._tx += dx;
      ctx._ty += dy;
    },
    clearRect(x, y, rw, rh) {
      const x0 = Math.max(0, Math.floor(x + ctx._tx));
      const y0 = Math.max(0, Math.floor(y + ctx._ty));
      const x1 = Math.min(w, Math.floor(x + ctx._tx + rw));
      const y1 = Math.min(h, Math.floor(y + ctx._ty + rh));
      for (let py = y0; py < y1; py += 1) {
        for (let px = x0; px < x1; px += 1) {
          const i = (py * w + px) * 4;
          data[i] = 0; data[i + 1] = 0; data[i + 2] = 0; data[i + 3] = 0;
        }
      }
    },
    fillRect(x, y, rw, rh) {
      if (counters) counters.fillRects += 1;
      const [sr, sg, sb] = parseHexColor(ctx.fillStyle);
      const sa = Math.max(0, Math.min(1, ctx.globalAlpha));
      if (sa <= 0) return;
      const x0 = Math.max(0, Math.floor(x + ctx._tx));
      const y0 = Math.max(0, Math.floor(y + ctx._ty));
      const x1 = Math.min(w, Math.floor(x + ctx._tx + rw));
      const y1 = Math.min(h, Math.floor(y + ctx._ty + rh));
      for (let py = y0; py < y1; py += 1) {
        for (let px = x0; px < x1; px += 1) {
          const i = (py * w + px) * 4;
          const da = data[i + 3] / 255;
          const outA = sa + da * (1 - sa);
          if (outA <= 0) continue;
          data[i] = Math.round((sr * sa + data[i] * da * (1 - sa)) / outA);
          data[i + 1] = Math.round((sg * sa + data[i + 1] * da * (1 - sa)) / outA);
          data[i + 2] = Math.round((sb * sa + data[i + 2] * da * (1 - sa)) / outA);
          data[i + 3] = Math.round(outA * 255);
        }
      }
    },
    drawImage(srcCanvas, dx, dy) {
      if (counters) counters.drawImages += 1;
      const src = srcCanvas._buffer;
      const sw = srcCanvas.width;
      const sh = srcCanvas.height;
      const ga = Math.max(0, Math.min(1, ctx.globalAlpha));
      if (ga <= 0 || !src) return;
      const ox = Math.floor(dx + ctx._tx);
      const oy = Math.floor(dy + ctx._ty);
      for (let sy = 0; sy < sh; sy += 1) {
        const py = oy + sy;
        if (py < 0 || py >= h) continue;
        for (let sx = 0; sx < sw; sx += 1) {
          const px = ox + sx;
          if (px < 0 || px >= w) continue;
          const si = (sy * sw + sx) * 4;
          const sa = (src[si + 3] / 255) * ga;
          if (sa <= 0) continue;
          const di = (py * w + px) * 4;
          const da = data[di + 3] / 255;
          const outA = sa + da * (1 - sa);
          data[di] = Math.round((src[si] * sa + data[di] * da * (1 - sa)) / outA);
          data[di + 1] = Math.round((src[si + 1] * sa + data[di + 1] * da * (1 - sa)) / outA);
          data[di + 2] = Math.round((src[si + 2] * sa + data[di + 2] * da * (1 - sa)) / outA);
          data[di + 3] = Math.round(outA * 255);
        }
      }
    },
  };
  return {
    get width() { return w; },
    set width(next) { w = next; data = new Uint8ClampedArray(Math.max(0, w * h * 4)); },
    get height() { return h; },
    set height(next) { h = next; data = new Uint8ClampedArray(Math.max(0, w * h * 4)); },
    get _buffer() { return data; },
    style: {},
    getContext(kind) {
      assert.equal(kind, '2d');
      return ctx;
    },
  };
}

test('offscreen caches reuse arenas, sprites, and rings, stay bounded, and clear on destroy', () => {
  const counters = { fillRects: 0, drawImages: 0 };
  const mainCanvas = createPixelBufferCanvas(WORLD.WIDTH, WORLD.HEIGHT, counters);
  const created = [];
  const renderer = createPixelRenderer(mainCanvas, {
    createCanvas(w, h) {
      const off = createPixelBufferCanvas(w, h, counters);
      created.push(off);
      return off;
    },
  });
  const combat = makeCombat('dragon-den', {
    party: [
      makeActor('leader', { x: 200, y: 150, range: 38 }),
      makeActor('vanguard', { x: 240, y: 150, attackTimer: 0.9, attackInterval: 0.95 }),
    ],
    enemies: [{ kind: 'boss', variant: 'dragon', x: 240, y: 70, r: 25, hp: 500, maxHp: 500, flash: 0 }],
    projectiles: [makeProjectile('rogue_attack'), makeProjectile('hostile_shot', { hostile: true, x: 160, y: 120 })],
    relics: [{ x: 350, y: 180 }],
  });

  renderer.render(combat, 1);
  const firstFillRects = counters.fillRects;
  const firstStats = renderer.getCacheStats();
  assert.equal(firstStats.enabled, true);
  assert.equal(firstStats.arenaMisses, 1);
  assert.equal(firstStats.arenas, 1);
  assert.ok(firstStats.sprites > 0);
  assert.equal(firstStats.rings, 1);

  counters.fillRects = 0;
  counters.drawImages = 0;
  renderer.render(combat, 1.1);
  const secondStats = renderer.getCacheStats();
  assert.equal(secondStats.arenaHits, 1);
  assert.ok(secondStats.spriteHits > 0);
  assert.equal(secondStats.ringHits, 1);
  assert.ok(counters.fillRects < firstFillRects * 0.5, `expected major fillRect drop (${counters.fillRects} vs ${firstFillRects})`);
  assert.ok(counters.drawImages >= 3);

  // Changing scenes invalidates miss counts and keeps arena cache bounded to 4.
  for (const id of ['sewer', 'cave', 'forest', 'graveyard', 'hallway']) {
    renderer.render(makeCombat(id), 0);
  }
  const boundedStats = renderer.getCacheStats();
  assert.equal(boundedStats.arenas, 4, 'arena cache must evict beyond 4 scenes');
  assert.ok(created.some((off) => off.width === 0 && off.height === 0), 'evicted canvases must be released');

  renderer.destroy();
  const cleared = renderer.getCacheStats();
  assert.equal(cleared.arenas, 0);
  assert.equal(cleared.sprites, 0);
  assert.equal(cleared.rings, 0);
});

test('cached rendering matches uncached pixel output for arena, ring, sprites, projectiles, and relic', () => {
  const combat = makeCombat('forest', {
    party: [
      makeActor('leader', { x: 200, y: 150, range: 38 }),
      makeActor('vanguard', { x: 235, y: 145, attackTimer: 0.9, attackInterval: 0.95 }),
      makeActor('rogue', { x: 255, y: 160, faceX: -1, attackTimer: 0.6, attackInterval: 0.65 }),
    ],
    enemies: [
      { kind: 'grunt', variant: 'dragon', x: 290, y: 140, r: 9, hp: 30, maxHp: 34, flash: 0 },
      { kind: 'boss', variant: 'dragon', x: 240, y: 70, r: 25, hp: 400, maxHp: 520, flash: 0 },
    ],
    projectiles: [
      makeProjectile('rogue_attack', { x: 270, y: 150, vx: 100, vy: 0 }),
      makeProjectile('hostile_shot', { hostile: true, x: 180, y: 110, vx: 80, vy: 0, color: PALETTE.danger }),
    ],
    relics: [{ x: 360, y: 185 }],
  });

  const cachedCanvas = createPixelBufferCanvas(WORLD.WIDTH, WORLD.HEIGHT);
  const cachedRenderer = createPixelRenderer(cachedCanvas, {
    createCanvas: (w, h) => createPixelBufferCanvas(w, h),
  });
  cachedRenderer.render(combat, 0.5);

  const uncachedCanvas = createPixelBufferCanvas(WORLD.WIDTH, WORLD.HEIGHT);
  const uncachedRenderer = createPixelRenderer(uncachedCanvas, {
    createCanvas: () => null,
  });
  assert.equal(uncachedRenderer.getCacheStats().enabled, false);
  uncachedRenderer.render(combat, 0.5);

  // Offscreen 8-bit alpha buffers quantize translucent ring alphas (0.18 / 0.28)
  // to integer bytes, so allow at most +/-1 per channel while verifying exact geometry.
  let maxDelta = 0;
  let diffPixels = 0;
  for (let i = 0; i < cachedCanvas._buffer.length; i += 4) {
    let changed = false;
    for (let c = 0; c < 4; c += 1) {
      const delta = Math.abs(cachedCanvas._buffer[i + c] - uncachedCanvas._buffer[i + c]);
      if (delta > 0) changed = true;
      if (delta > maxDelta) maxDelta = delta;
    }
    if (changed) diffPixels += 1;
  }
  assert.ok(maxDelta <= 1, `expected max channel delta <= 1, got ${maxDelta}`);
  assert.ok(diffPixels < 200, `expected only quantized translucent ring diffs, got ${diffPixels} pixels`);
  cachedRenderer.destroy();
  uncachedRenderer.destroy();
});

test('brute landing telegraph draws a crisp disk and ring at the exact BRUTE_CHARGE radius', () => {
  const enemy = {
    kind: 'brute', x: 120, y: 130, r: 13, hp: 100, maxHp: 100, speed: 34,
    cooldowns: { windup: 0.4, endX: 205, endY: 130 },
  };
  const { calls } = renderSignature(makeCombat('forest', { enemies: [enemy] }), 0);
  const disk = calls.find((c) => c.color === PALETTE.danger && Math.abs(c.alpha - 0.14) < 1e-9 && c.x === 205 - BRUTE_CHARGE.radius && c.y === 130);
  const outerInk = calls.find((c) => c.color === PALETTE.ink && Math.abs(c.alpha - 0.75) < 1e-9 && c.x === 205 - (BRUTE_CHARGE.radius + 1));
  const ring = calls.find((c) => c.color === PALETTE.danger && Math.abs(c.alpha - 0.9) < 1e-9 && c.x === 205 - BRUTE_CHARGE.radius && c.y === 130);
  assert.ok(disk && outerInk && ring, 'landing telegraph must draw filled disk, ink outline, and exact-radius danger ring');
});

test('level-five capstone effects are distinct finite pixel cues', () => {
  const effects = [
    { skill: 'challenge', radius: 24, color: CLASS_DEFS.vanguard.accent },
    { skill: 'chain_mend', radius: 30, color: CLASS_DEFS.mender.accent, chain: [{ x: 260, y: 135 }, { x: 280, y: 155 }] },
    { skill: 'star_snare', radius: 24, color: CLASS_DEFS.arcanist.accent },
    { skill: 'piercing_shot', radius: 14, color: CLASS_DEFS.ranger.accent, dirX: 1, dirY: 0 },
    { skill: 'knife_fan', radius: 24, color: CLASS_DEFS.rogue.accent },
  ];
  const signatures = effects.map((effect) => {
    const combat = makeCombat('hallway', {
      effects: [{ kind: 'skill', x: 240, y: 135, t: 0.2, max: 0.34, ...effect }],
    });
    const result = renderSignature(combat, 0);
    assertFiniteIntegerCalls(result.calls);
    return result.signature;
  });
  assert.equal(new Set(signatures).size, effects.length);
});

test('Oathleader sword arc follows attack phase and facing without moving the actor', () => {
  function pose(timer, faceX = 1) {
    const leader = makeActor('leader', { attackTimer: timer, attackInterval: 1, faceX });
    return renderSignature(makeCombat('forest', { party: [leader] }), 0).signature;
  }
  assert.equal(pose(0), pose(0.7));
  assert.equal(new Set([pose(0), pose(1), pose(0.93), pose(0.86)]).size, 4);
  assert.notEqual(pose(0.93), pose(0.93, -1));
});
