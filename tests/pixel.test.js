import test from 'node:test';
import assert from 'node:assert/strict';

import { createPixelRenderer } from '../src/render/pixel.js';
import {
  SCENE_ART,
  SCENE_IDS,
  TILE_MATRICES,
  MATRIX_ROLE_KEYS,
} from '../src/render/scene-data.js';
import { CLASS_DEFS, PALETTE, WORLD } from '../src/game/config.js';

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
