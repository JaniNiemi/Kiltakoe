import test from 'node:test';
import assert from 'node:assert/strict';

import { createRun, act, tick } from '../src/game/engine.js';
import { generateQuest } from '../src/game/generator.js';
import {
  BOSS_SCENE_IDS,
  CLASS_DEFS,
  PERIL,
  STORY_DEFS,
  WORLD,
  characterQuestXp,
  clamp,
  createEmptyEquipment,
  perilModifiersFor,
  playerQuestXp,
} from '../src/game/config.js';

const ENEMY_BASES = {
  grunt: { r: 9, hp: 34, speed: 48, damage: 9, range: 18, interval: 1.05 },
  shooter: { r: 8, hp: 28, speed: 42, damage: 8, range: 145, interval: 1.8 },
  brute: { r: 13, hp: 82, speed: 34, damage: 15, range: 24, interval: 1.45 },
  boss: { r: 25, hp: 520, speed: 38, damage: 20, range: 34, interval: 1.15 },
};

const FORMATION_TEMPLATES = {
  tank: [
    { forward: 26, side: 0 },
    { forward: 24, side: -24 },
    { forward: 24, side: 24 },
    { forward: -24, side: 0 },
  ],
  melee: [
    { forward: 15, side: -14 },
    { forward: 15, side: 14 },
    { forward: 4, side: -29 },
    { forward: 4, side: 29 },
  ],
  back: [
    { forward: -20, side: -20 },
    { forward: -20, side: 20 },
    { forward: -38, side: -11 },
    { forward: -38, side: 11 },
  ],
};

function makeActor(classId, id) {
  return {
    id,
    name: id,
    classId,
    level: 1,
    xp: 0,
    stats: { ...CLASS_DEFS[classId].baseStats },
    equipment: createEmptyEquipment(),
    price: 0,
  };
}

function startQuest(state, options = {}) {
  const quest = generateQuest(state, {
    type: 'clear',
    difficulty: 1,
    index: state.questIndex ?? 0,
    story: state.story,
    main: true,
    ...options,
  });
  if (options.target !== undefined) quest.target = options.target;
  if (options.duration !== undefined) quest.duration = options.duration;
  state.questBoard = [quest];
  assert.equal(act(state, 'startQuest', { questId: quest.id }).ok, true);
  return quest;
}

function fixture(options = {}) {
  const state = createRun({
    questlineId: options.questlineId || 'dragon',
    seed: options.seed ?? 424242,
  });
  const classes = options.classes || ['vanguard'];
  state.party = [
    state.party[0],
    ...classes.map((classId, index) => makeActor(classId, `test-${classId}-${index + 1}`)),
  ];
  state.mainProgress = options.mainProgress ?? 0;
  state.peril = options.peril ?? 0;
  state.questIndex = options.questIndex ?? 0;
  const quest = startQuest(state, options);
  const combat = state.combat;
  combat.projectiles = [];
  combat.zones = [];
  combat.spawnTimer = 999;
  return {
    state,
    quest,
    combat,
    leader: combat.party[0],
    companions: combat.party.slice(1),
  };
}

function disableActor(actor, options = {}) {
  if (options.stop !== false) actor.speed = 0;
  actor.attackTimer = 999;
  for (const key of Object.keys(actor.skillTimers)) actor.skillTimers[key] = 999;
}

function disableParty(combat, options = {}) {
  for (const actor of combat.party) disableActor(actor, options);
}

function makeEnemy(kind, x, y, options = {}) {
  const base = ENEMY_BASES[kind];
  const hp = options.hp === undefined ? base.hp : options.hp;
  return {
    id: options.id || `test-${kind}`,
    kind,
    variant: 'dragon',
    x,
    y,
    r: base.r,
    hp,
    maxHp: options.maxHp === undefined ? hp : options.maxHp,
    speed: base.speed,
    damage: base.damage,
    range: base.range,
    attackInterval: base.interval,
    attackSpeed: 1,
    perilModifiers: [],
    attackTimer: 999,
    cooldowns: {
      zone: 999,
      volley: 999,
      charge: 999,
      windup: 0,
      chargeTime: 0,
      dirX: 0,
      dirY: 0,
    },
    flash: 0,
    mark: 0,
    markPower: 1,
    ...options,
  };
}

function neutralizeEnemy(enemy) {
  enemy.speed = 0;
  enemy.damage = 0;
  enemy.attackTimer = 999;
  enemy.cooldowns.zone = 999;
  enemy.cooldowns.volley = 999;
  enemy.cooldowns.charge = 999;
  enemy.cooldowns.windup = 0;
  enemy.cooldowns.chargeTime = 0;
  return enemy;
}

function makeProjectile(options) {
  return {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    r: 20,
    damage: 50,
    hostile: false,
    life: 1,
    color: '#ffffff',
    kind: 'test_shot',
    ...options,
  };
}

function downLeader(leader) {
  leader.hp = 0;
  leader.down = true;
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function formationGroup(actor) {
  const definition = CLASS_DEFS[actor.classId] || CLASS_DEFS.leader;
  if (definition.role === 'tank') return 'tank';
  if (definition.role === 'melee') return 'melee';
  return 'back';
}

function expectedFormationSlot(combat, index) {
  const actor = combat.party[index];
  const group = formationGroup(actor);
  let rank = 0;
  for (let current = 1; current < index; current += 1) {
    if (formationGroup(combat.party[current]) === group) rank += 1;
  }
  const templates = FORMATION_TEMPLATES[group];
  const slot = templates[Math.min(rank, templates.length - 1)];
  const leader = combat.party[0];
  const dirX = combat.formationDirX;
  const dirY = combat.formationDirY;
  return {
    x: clamp(leader.x + dirX * slot.forward - dirY * slot.side, actor.r, WORLD.WIDTH - actor.r),
    y: clamp(leader.y + dirY * slot.forward + dirX * slot.side, actor.r, WORLD.HEIGHT - actor.r),
  };
}

function formationError(combat, index) {
  return distance(combat.party[index], expectedFormationSlot(combat, index));
}

function localOffset(combat, actor) {
  const leader = combat.party[0];
  const dx = actor.x - leader.x;
  const dy = actor.y - leader.y;
  const dirX = combat.formationDirX;
  const dirY = combat.formationDirY;
  return {
    forward: dx * dirX + dy * dirY,
    side: dx * -dirY + dy * dirX,
  };
}

function assertClose(actual, expected, tolerance = 0.0001) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} should be within ${tolerance} of ${expected}`);
}

function isolateFormation(setup, x = 240, y = 135) {
  const { combat, leader, companions } = setup;
  combat.enemies = [];
  disableActor(leader);
  leader.x = x;
  leader.y = y;
  companions.forEach((actor, index) => {
    disableActor(actor, { stop: false });
    actor.x = 40 + index * 20;
    actor.y = 40 + index * 20;
  });
  return setup;
}

function settleFormation(state, combat, keys = new Set(), maxSteps = 600) {
  for (let step = 0; step < maxSteps; step += 1) {
    tick(state, 1 / 60, keys);
    const settled = combat.party.every((actor, index) => {
      if (index === 0 || actor.down || actor.hp <= 0) return true;
      return formationError(combat, index) < 0.05;
    });
    if (settled) return step + 1;
  }
  throw new Error('Formation did not settle within the deterministic step limit.');
}

function settleDynamicCompanion(state, combat, index, maxSteps = 600) {
  const actor = combat.party[index];
  let previousX = actor.x;
  let previousY = actor.y;
  for (let step = 0; step < maxSteps; step += 1) {
    tick(state, 1 / 60, new Set());
    const moved = Math.hypot(actor.x - previousX, actor.y - previousY);
    if (moved <= 0.0001) return step + 1;
    previousX = actor.x;
    previousY = actor.y;
  }
  throw new Error('Dynamic companion movement did not settle within the deterministic step limit.');
}

function assertExactPayout(state, quest, goldBefore, fameBefore) {
  assert.equal(state.lastReward.gold, quest.reward.gold);
  assert.equal(state.lastReward.fame, quest.reward.fame);
  assert.equal(state.lastReward.baseGold, quest.reward.baseGold);
  assert.equal(state.lastReward.baseFame, quest.reward.baseFame);
  assert.equal(state.lastReward.goldVariance, quest.reward.goldVariance);
  assert.equal(state.lastReward.fameVariance, quest.reward.fameVariance);
  assert.equal(state.gold, goldBefore + quest.reward.gold);
  assert.equal(state.fame, fameBefore + quest.reward.fame);
}

function completeWithDebug(state) {
  const result = act(state, 'debug', { command: 'completeQuest' });
  assert.equal(result.ok, true);
  return result;
}

function continueToGuild(state) {
  const result = act(state, 'continue', {});
  assert.equal(result.ok, true);
  return result;
}

function startBoardQuest(state, index = 0) {
  const quest = state.questBoard[index];
  assert.ok(quest, 'the requested board offer exists');
  assert.equal(act(state, 'startQuest', { questId: quest.id }).ok, true);
  return state.activeQuest;
}

function xpSnapshot(state) {
  return {
    playerXp: state.playerXp,
    party: state.party.map((actor) => ({ id: actor.id, xp: actor.xp })),
  };
}

function assertExactQuestXp(state, quest, before) {
  const finalBoss = quest.type === 'boss' || quest.finalBoss === true;
  const playerGain = playerQuestXp(quest.difficulty, finalBoss);
  const characterGain = characterQuestXp(quest.difficulty, finalBoss);
  assert.equal(state.playerXp, before.playerXp + playerGain);
  assert.equal(state.lastReward.xp, playerGain);
  assert.equal(state.lastReward.playerXp, playerGain);
  assert.equal(state.lastReward.characterXp, characterGain);
  for (const actor of state.party) {
    const previous = before.party.find((entry) => entry.id === actor.id);
    assert.ok(previous, `missing XP fixture for ${actor.id}`);
    assert.equal(actor.xp, previous.xp + characterGain, `${actor.id} gains character XP exactly once`);
  }
}

function progressionSnapshot(state) {
  return {
    phase: state.phase,
    gold: state.gold,
    fame: state.fame,
    playerXp: state.playerXp,
    playerLevel: state.playerLevel,
    questIndex: state.questIndex,
    mainProgress: state.mainProgress,
    peril: state.peril,
    defeatReason: state.defeatReason,
    party: state.party.map((actor) => ({ id: actor.id, xp: actor.xp, level: actor.level })),
    lastReward: state.lastReward ? JSON.parse(JSON.stringify(state.lastReward)) : null,
    combatOver: state.combat ? state.combat.over : null,
  };
}

function ordinaryEnemySnapshot(combat) {
  return combat.enemies
    .filter((enemy) => enemy.kind !== 'boss')
    .map((enemy) => ({
      id: enemy.id,
      kind: enemy.kind,
      variant: enemy.variant,
      hp: enemy.hp,
      maxHp: enemy.maxHp,
      speed: enemy.speed,
      damage: enemy.damage,
      range: enemy.range,
      attackInterval: enemy.attackInterval,
      attackSpeed: enemy.attackSpeed,
      perilModifiers: [...(enemy.perilModifiers || [])],
    }));
}

function isolateRealBossAttack(setup) {
  const { state, combat, leader, companions } = setup;
  const boss = combat.enemies.find((enemy) => enemy.kind === 'boss');
  assert.ok(boss, 'the real final-boss spawn exists');
  disableParty(combat);
  for (const companion of companions) {
    companion.hp = 0;
    companion.down = true;
  }
  Object.assign(leader, {
    x: 100,
    y: 100,
    hp: leader.maxHp,
    down: false,
    armor: 0,
    invulnerability: 0,
  });
  Object.assign(boss, { x: 120, y: 100, speed: 0, attackTimer: 0 });
  Object.assign(boss.cooldowns, {
    zone: 999,
    volley: 999,
    charge: 999,
    windup: 0,
    chargeTime: 0,
    dirX: 0,
    dirY: 0,
  });
  combat.enemies = [boss];
  combat.projectiles = [];
  combat.zones = [];
  combat.spawnTimer = 999;
  combat.invulnerability = 0;
  state.debug.invulnerable = false;
  return { state, combat, leader, boss };
}

test('formation direction rotates with normalized movement and is retained while stationary', () => {
  const { state, combat, companions } = isolateFormation(fixture({ classes: ['vanguard', 'ranger', 'rogue'] }));
  assert.equal(combat.formationDirX, 1);
  assert.equal(combat.formationDirY, 0);
  settleFormation(state, combat);
  companions.forEach((actor, index) => assert.ok(formationError(combat, index + 1) < 0.05));

  const diagonal = new Set(['KeyW', 'KeyD']);
  settleFormation(state, combat, diagonal);
  assertClose(combat.formationDirX, Math.SQRT1_2);
  assertClose(combat.formationDirY, -Math.SQRT1_2);
  assertClose(Math.hypot(combat.formationDirX, combat.formationDirY), 1);
  companions.forEach((actor, index) => assert.ok(formationError(combat, index + 1) < 0.05));

  const retainedX = combat.formationDirX;
  const retainedY = combat.formationDirY;
  settleFormation(state, combat);
  assert.equal(combat.formationDirX, retainedX);
  assert.equal(combat.formationDirY, retainedY);
  companions.forEach((actor, index) => assert.ok(formationError(combat, index + 1) < 0.05));

  settleFormation(state, combat, new Set(['KeyA']));
  assert.equal(combat.formationDirX, -1);
  assert.equal(combat.formationDirY, 0);
  companions.forEach((actor, index) => assert.ok(formationError(combat, index + 1) < 0.05));
});

test('role geometry places vanguard in front and ranged/support classes behind', () => {
  const { state, combat, companions } = isolateFormation(fixture({
    classes: ['vanguard', 'ranger', 'mender', 'arcanist'],
  }));
  settleFormation(state, combat);
  const [vanguard, ranger, mender, arcanist] = companions;
  const vanguardOffset = localOffset(combat, vanguard);
  assertClose(vanguardOffset.forward, 26, 0.06);
  assertClose(vanguardOffset.side, 0, 0.06);
  for (const actor of [ranger, mender, arcanist]) {
    assert.ok(localOffset(combat, actor).forward < 0, `${actor.classId} should be behind the leader`);
  }
  assertClose(localOffset(combat, ranger).forward, -20, 0.06);
  assertClose(localOffset(combat, ranger).side, -20, 0.06);
  assertClose(localOffset(combat, mender).forward, -20, 0.06);
  assertClose(localOffset(combat, mender).side, 20, 0.06);
  assertClose(localOffset(combat, arcanist).forward, -38, 0.06);
  assertClose(localOffset(combat, arcanist).side, -11, 0.06);
});

test('rogue keeps its front/flank local slot as formation direction rotates', () => {
  const { state, combat, companions } = isolateFormation(fixture({ classes: ['rogue'] }));
  const rogue = companions[0];
  settleFormation(state, combat);
  assertClose(localOffset(combat, rogue).forward, 15, 0.06);
  assertClose(localOffset(combat, rogue).side, -14, 0.06);

  settleFormation(state, combat, new Set(['KeyW']));
  assert.equal(combat.formationDirX, 0);
  assert.equal(combat.formationDirY, -1);
  assertClose(localOffset(combat, rogue).forward, 15, 0.06);
  assertClose(localOffset(combat, rogue).side, -14, 0.06);
  assert.ok(formationError(combat, 1) < 0.05);
});

test('first rogue attacks an enemy engaging the leader while following formation', () => {
  const { state, combat, leader, companions } = isolateFormation(fixture({ classes: ['rogue'] }));
  const rogue = companions[0];
  settleFormation(state, combat);
  const enemy = neutralizeEnemy(makeEnemy('grunt', leader.x + 12, leader.y + 13, { hp: 1000 }));
  enemy.damage = 9;
  enemy.attackTimer = 0;
  combat.enemies = [enemy];
  rogue.attackTimer = 0;
  const leaderHp = leader.hp;
  assert.ok(distance(enemy, leader) <= enemy.range);
  assert.ok(formationError(combat, 1) < 0.05);
  assertClose(distance(rogue, leader), Math.hypot(15, 14), 0.06);
  assertClose(distance(rogue, enemy), Math.hypot(3, 27), 0.06);
  assert.ok(distance(rogue, enemy) <= rogue.range);

  tick(state, 1 / 60, new Set());
  assert.ok(leader.hp < leaderHp, 'the grunt attacks the leader at its own melee range');
  assert.ok(rogue.attackTimer > 0, 'rogue automatically acquires the leader-engaging enemy');
  tick(state, 0.1, new Set());
  assert.ok(enemy.hp < 1000, 'the formation-following rogue dagger damages the enemy');
});

test('duplicate rogue flank ranks preserve exact slots and sprite-scale spacing', () => {
  const { state, combat, leader, companions } = isolateFormation(fixture({
    classes: ['rogue', 'rogue', 'rogue', 'rogue'],
  }));
  settleFormation(state, combat);
  const expected = [
    { forward: 15, side: -14 },
    { forward: 15, side: 14 },
    { forward: 4, side: -29 },
    { forward: 4, side: 29 },
  ];
  companions.forEach((actor, index) => {
    const offset = localOffset(combat, actor);
    assertClose(offset.forward, expected[index].forward, 0.06);
    assertClose(offset.side, expected[index].side, 0.06);
    assert.ok(distance(actor, leader) >= actor.r + leader.r, 'rogue must not overlap the leader sprite');
    for (let other = index + 1; other < companions.length; other += 1) {
      const ally = companions[other];
      assert.ok(distance(actor, ally) >= actor.r + ally.r, 'duplicate rogue sprites must not overlap');
    }
  });
  assertClose(distance(companions[0], companions[1]), 28, 0.11);
  assertClose(distance(companions[0], companions[2]), Math.hypot(11, 15), 0.11);
});

test('downed same-role allies never reshuffle a living companion rank', () => {
  const { state, combat, companions } = isolateFormation(fixture({ classes: ['vanguard', 'vanguard', 'ranger'] }));
  const [first, second] = companions;
  settleFormation(state, combat);
  assertClose(localOffset(combat, second).forward, 24, 0.06);
  assertClose(localOffset(combat, second).side, -24, 0.06);

  first.hp = 0;
  first.down = true;
  const downX = first.x;
  const downY = first.y;
  tick(state, 1 / 60, new Set());
  assert.equal(first.x, downX);
  assert.equal(first.y, downY);
  assert.ok(formationError(combat, 2) < 0.05);
  assertClose(localOffset(combat, second).forward, 24, 0.06);
  assertClose(localOffset(combat, second).side, -24, 0.06);
});

test('basic-attack facing does not rotate formation direction', () => {
  const { state, combat, leader, companions } = isolateFormation(fixture({ classes: ['vanguard'] }));
  settleFormation(state, combat);
  const enemy = neutralizeEnemy(makeEnemy('grunt', leader.x - 20, leader.y, { hp: 1000 }));
  combat.enemies = [enemy];
  companions[0].speed = 0;
  leader.attackTimer = 0;

  tick(state, 1 / 60, new Set());
  assert.ok(enemy.hp < 1000);
  assert.ok(leader.faceX < 0, 'the leader faces the attack target behind it');
  assert.equal(combat.formationDirX, 1);
  assert.equal(combat.formationDirY, 0);
  assert.ok(formationError(combat, 1) < 0.05);
  assert.equal(companions.length, 1);
});

test('far followers use the exact distance catch-up multiplier and 4x cap', () => {
  const { state, combat, leader, companions } = isolateFormation(fixture({ classes: ['vanguard'] }));
  const actor = companions[0];
  actor.speed = 100;
  const target = expectedFormationSlot(combat, 1);
  actor.x = target.x - 32;
  actor.y = target.y;
  const nearStart = { x: actor.x, y: actor.y };

  tick(state, 1 / 60, new Set());
  assertClose(distance(nearStart, actor), 225 / 60);
  assertClose(formationError(combat, 1), 28.25);

  actor.x = leader.x - 40;
  actor.y = leader.y;
  const farStart = { x: actor.x, y: actor.y };
  tick(state, 1 / 60, new Set());
  assertClose(distance(farStart, actor), (125 + 100 * 66 / 32) / 60);
});

test('settled followers keep bounded error during continuous normal movement', () => {
  const { state, combat, leader, companions } = isolateFormation(fixture({ classes: ['vanguard', 'arcanist'] }), 180, 135);
  settleFormation(state, combat);
  leader.speed = 86;
  const startX = leader.x;
  let maxError = 0;

  for (let step = 0; step < 60; step += 1) {
    tick(state, 1 / 60, new Set(['KeyD']));
    companions.forEach((actor, index) => {
      maxError = Math.max(maxError, formationError(combat, index + 1));
    });
  }
  assertClose(leader.x - startX, 86);
  assert.equal(combat.formationDirX, 1);
  assert.equal(combat.formationDirY, 0);
  assert.ok(maxError < 4, `normal-movement formation error reached ${maxError}`);
});

test('a normalized full 0.18-second dash keeps formation error below one pixel', () => {
  const { state, combat, leader, companions } = isolateFormation(fixture({ classes: ['vanguard', 'ranger'] }), 180, 135);
  settleFormation(state, combat);
  leader.speed = 78;
  leader.faceX = 2;
  leader.faceY = 0;
  combat.formationDirX = 1;
  combat.formationDirY = 0;
  combat.dashCooldown = 0;
  combat.dashTime = 0;
  const startX = leader.x;
  let maxError = 0;

  for (const dt of [0.05, 0.05, 0.05, 0.03]) {
    tick(state, dt, new Set(['Space']));
    assert.equal(combat.formationDirX, 1);
    assert.equal(combat.formationDirY, 0);
    companions.forEach((actor, index) => {
      maxError = Math.max(maxError, formationError(combat, index + 1));
    });
  }
  assertClose(leader.x - startX, Math.max(300, leader.speed * 4) * 0.18);
  assert.ok(maxError < 1, `formation error reached ${maxError}`);
  assert.ok(combat.dashCooldown > 0);
});

test('direction-aware formation targets clamp to world walls', () => {
  const setup = isolateFormation(fixture({ classes: ['vanguard', 'ranger'] }));
  const { state, combat, leader, companions } = setup;
  leader.x = WORLD.WIDTH - leader.r;
  leader.y = 135;
  combat.formationDirX = 1;
  combat.formationDirY = 0;
  settleFormation(state, combat);

  for (const actor of combat.party) {
    assert.ok(actor.x >= actor.r && actor.x <= WORLD.WIDTH - actor.r);
    assert.ok(actor.y >= actor.r && actor.y <= WORLD.HEIGHT - actor.r);
  }
  companions.forEach((actor, index) => assert.ok(formationError(combat, index + 1) < 0.05));
  assertClose(companions[0].x, WORLD.WIDTH - companions[0].r);
});

test('front-line companions approach the closest reachable enemy and stop inside attack range', () => {
  const { state, combat, leader, companions } = isolateFormation(fixture({ classes: ['vanguard'] }));
  const vanguard = companions[0];
  settleFormation(state, combat);
  const close = neutralizeEnemy(makeEnemy('grunt', leader.x + 72, leader.y, { id: 'close', hp: 1000 }));
  const far = neutralizeEnemy(makeEnemy('grunt', leader.x + 105, leader.y, { id: 'far', hp: 1000 }));
  combat.enemies = [far, close];
  const startDistance = distance(vanguard, close);
  const rngState = state.rng.state;
  const nextId = state.nextId;

  settleDynamicCompanion(state, combat, 1);

  assert.ok(distance(vanguard, close) < startDistance, 'vanguard approaches the closest enemy');
  assertClose(distance(vanguard, close), Math.max(16, vanguard.range * 0.82), 0.05);
  assert.ok(distance(vanguard, close) <= vanguard.range);
  assert.ok(distance(vanguard, leader) <= 40.0001, 'vanguard remains inside the player circle');
  assert.equal(state.rng.state, rngState, 'movement consumes no RNG');
  assert.equal(state.nextId, nextId, 'movement creates no IDs');
});

test('front-line companions hold formation when an enemy is beyond attack reach from the player circle', () => {
  const { state, combat, leader, companions } = isolateFormation(fixture({ classes: ['vanguard'] }));
  settleFormation(state, combat);
  const enemy = neutralizeEnemy(makeEnemy('grunt', leader.x + 180, leader.y, { hp: 1000 }));
  combat.enemies = [enemy];
  const startX = companions[0].x;
  const startY = companions[0].y;

  tick(state, 1 / 60, new Set());

  assert.equal(companions[0].x, startX);
  assert.equal(companions[0].y, startY);
  assert.ok(formationError(combat, 1) < 0.05);
});

test('rogue dynamic engagement preserves dagger range and attack behavior', () => {
  const { state, combat, leader, companions } = isolateFormation(fixture({ classes: ['rogue'] }));
  const rogue = companions[0];
  settleFormation(state, combat);
  const enemy = neutralizeEnemy(makeEnemy('grunt', leader.x + 60, leader.y, { hp: 1000 }));
  combat.enemies = [enemy];
  const startDistance = distance(rogue, enemy);

  settleDynamicCompanion(state, combat, 1);

  assert.ok(distance(rogue, enemy) < startDistance);
  assertClose(distance(rogue, enemy), Math.max(16, rogue.range * 0.82), 0.05);
  assert.ok(distance(rogue, enemy) <= rogue.range);
  assert.ok(distance(rogue, leader) <= 40.0001);
  rogue.attackTimer = 0;
  combat.projectiles = [];
  tick(state, 1 / 60, new Set());
  assert.ok(combat.projectiles.some((projectile) => projectile.kind === 'dagger'));
});

test('backline allies kite locally away from threats without leaving the player circle', () => {
  for (const classId of ['mender', 'arcanist', 'ranger']) {
    const { state, combat, leader, companions } = isolateFormation(fixture({ classes: [classId] }));
    const actor = companions[0];
    settleFormation(state, combat);
    const anchor = expectedFormationSlot(combat, 1);
    const enemy = neutralizeEnemy(makeEnemy('grunt', anchor.x - 16, anchor.y, { hp: 1000 }));
    combat.enemies = [enemy];
    const startClearance = distance(actor, enemy);
    const rngState = state.rng.state;

    settleDynamicCompanion(state, combat, 1);

    assert.ok(actor.x > anchor.x, `${classId} moves away from the closer enemy`);
    assertClose(distance(actor, anchor), 40, 0.05);
    assert.ok(distance(actor, enemy) > startClearance, `${classId} gains enemy clearance`);
    assert.ok(distance(actor, enemy) <= actor.range, `${classId} can still attack`);
    assert.ok(distance(actor, leader) <= 40.0001, `${classId} stays near the player`);
    assert.equal(state.rng.state, rngState);
  }
});

test('backline allies return to exact formation when enemies are outside safe range', () => {
  const { state, combat, companions } = isolateFormation(fixture({ classes: ['ranger'] }));
  settleFormation(state, combat);
  const enemy = neutralizeEnemy(makeEnemy('grunt', 450, 135, { hp: 1000 }));
  combat.enemies = [enemy];
  const startX = companions[0].x;
  const startY = companions[0].y;

  tick(state, 1 / 60, new Set());

  assert.equal(companions[0].x, startX);
  assert.equal(companions[0].y, startY);
  assert.ok(formationError(combat, 1) < 0.05);
});

test('backline corner fallback finds deterministic clearance without RNG', () => {
  const { state, combat, leader, companions } = isolateFormation(fixture({ classes: ['ranger'] }), 11, 11);
  const ranger = companions[0];
  combat.formationDirX = 1;
  combat.formationDirY = 0;
  settleFormation(state, combat);
  const anchor = expectedFormationSlot(combat, 1);
  const enemy = neutralizeEnemy(makeEnemy('grunt', anchor.x, anchor.y, { hp: 1000 }));
  combat.enemies = [enemy];
  const rngState = state.rng.state;
  const nextId = state.nextId;

  settleDynamicCompanion(state, combat, 1);

  assert.ok(distance(ranger, enemy) > 0, 'corner fallback finds a clear position');
  assert.ok(distance(ranger, leader) <= 40.0001);
  const settledX = ranger.x;
  const settledY = ranger.y;
  for (let step = 0; step < 12; step += 1) tick(state, 1 / 60, new Set());
  assertClose(ranger.x, settledX);
  assertClose(ranger.y, settledY);
  assert.ok(ranger.x >= ranger.r && ranger.x <= WORLD.WIDTH - ranger.r);
  assert.ok(ranger.y >= ranger.r && ranger.y <= WORLD.HEIGHT - ranger.r);
  assert.equal(state.rng.state, rngState);
  assert.equal(state.nextId, nextId);
});

test('dynamic companions keep attack positioning and the player circle during a full dash', () => {
  const { state, combat, leader, companions } = isolateFormation(fixture({ classes: ['vanguard', 'ranger'] }), 180, 135);
  settleFormation(state, combat);
  const [vanguard, ranger] = companions;
  const enemy = neutralizeEnemy(makeEnemy('grunt', leader.x + 90, leader.y, { hp: 1000 }));
  combat.enemies = [enemy];
  leader.speed = 78;
  leader.faceX = 1;
  leader.faceY = 0;
  combat.formationDirX = 1;
  combat.formationDirY = 0;
  combat.dashCooldown = 0;
  combat.dashTime = 0;
  const startX = leader.x;
  const rngState = state.rng.state;

  for (const dt of [0.05, 0.05, 0.05, 0.03]) {
    tick(state, dt, new Set(['Space']));
    for (const actor of companions) {
      assert.ok(Number.isFinite(actor.x) && Number.isFinite(actor.y));
      assert.ok(distance(actor, leader) <= 40.0001, `${actor.classId} stays inside the dash circle`);
    }
  }

  assertClose(leader.x - startX, Math.max(300, leader.speed * 4) * 0.18);
  assert.ok(distance(vanguard, enemy) <= vanguard.range, 'vanguard reaches attack range during the dash');
  assert.ok(combat.dashCooldown > 0);
  assert.equal(state.rng.state, rngState);
});

test('stationary living companions are hard-clamped to the 40px player circle', () => {
  const { state, combat, leader, companions } = fixture({ classes: ['vanguard'] });
  const actor = companions[0];
  combat.enemies = [];
  combat.spawnTimer = 999;
  disableParty(combat);
  leader.x = 240;
  leader.y = 135;
  actor.x = 400;
  actor.y = 135;

  tick(state, 1 / 60, new Set());

  assertClose(actor.x, 280, 0.0001);
  assertClose(actor.y, 135, 0.0001);
  assertClose(distance(actor, leader), 40, 0.0001);
});

test('companion skills cannot move a living ally outside the 40px player circle', () => {
  const { state, combat, leader, companions } = fixture({ classes: ['rogue'] });
  const rogue = companions[0];
  disableParty(combat);
  combat.spawnTimer = 999;
  combat.projectiles = [];
  leader.x = 240;
  leader.y = 135;
  rogue.x = 300;
  rogue.y = 135;
  rogue.level = 3;
  combat.enemies = [neutralizeEnemy(makeEnemy('grunt', 270, 135, { hp: 1000 }))];
  rogue.skillTimers.backstab = 999;
  rogue.skillTimers.smoke_step = 0;

  tick(state, 1 / 60, new Set());

  assert.ok(rogue.skillTimers.smoke_step > 0, 'the rogue smoke-step skill triggered');
  assertClose(rogue.x, 280, 0.0001);
  assertClose(rogue.y, 135, 0.0001);
  assertClose(distance(rogue, leader), 40, 0.0001);
});

test('formation companions retain automatic basic attacks and unlocked skills', () => {
  const { state, combat, leader, companions } = fixture();
  const vanguard = companions[0];
  const enemy = neutralizeEnemy(makeEnemy('grunt', 302, 120, { hp: 1000 }));
  combat.enemies = [enemy];
  leader.x = 240;
  leader.y = 120;
  vanguard.x = 278;
  vanguard.y = 120;
  disableActor(leader);
  disableActor(vanguard);
  vanguard.attackTimer = 0;

  tick(state, 1 / 60, new Set());
  assert.ok(enemy.hp < 1000);
  assert.ok(vanguard.attackTimer > 0);
  assert.equal(vanguard.x, 278);
  assert.equal(vanguard.y, 120);

  enemy.hp = 1000;
  vanguard.attackTimer = 999;
  vanguard.skillTimers.shield_bash = 0;
  tick(state, 1 / 60, new Set());
  assert.ok(enemy.hp < 1000);
  assert.ok(vanguard.skillTimers.shield_bash > 0);
});

test('leader loss continues with a living companion but solo leader loss is defeat', () => {
  const assisted = fixture({ seed: 101 });
  const { state, combat, leader, companions } = assisted;
  const companion = companions[0];
  const enemy = neutralizeEnemy(makeEnemy('grunt', 110, 100, { hp: 1000 }));
  combat.enemies = [enemy];
  disableParty(combat);
  leader.x = 100;
  leader.y = 100;
  leader.hp = 1;
  leader.attackTimer = 0;
  leader.skillTimers.ember_slash = 0;
  companion.x = 400;
  companion.y = 220;
  enemy.damage = 50;
  enemy.attackTimer = 0;

  tick(state, 1 / 60, new Set());
  assert.equal(state.phase, 'action');
  assert.equal(combat.leaderDown, true);
  assert.equal(leader.down, true);
  assert.equal(companion.down, false);

  const hpAfterLeaderLoss = enemy.hp;
  leader.attackTimer = 0;
  leader.skillTimers.ember_slash = 0;
  enemy.attackTimer = 999;
  tick(state, 1 / 60, new Set());
  assert.equal(enemy.hp, hpAfterLeaderLoss, 'downed leader cannot basic-attack or use skills');
  assert.equal(leader.skillTimers.ember_slash, 0);
  assert.equal(state.phase, 'action');

  const solo = fixture({ classes: [], seed: 102 });
  solo.combat.enemies = [neutralizeEnemy(makeEnemy('grunt', 110, 100, { hp: 1000 }))];
  disableActor(solo.leader);
  solo.leader.x = 100;
  solo.leader.y = 100;
  solo.leader.hp = 1;
  solo.combat.enemies[0].damage = 50;
  solo.combat.enemies[0].attackTimer = 0;
  tick(solo.state, 1 / 60, new Set());
  assert.equal(solo.state.phase, 'defeat');
  assert.equal(solo.combat.over, true);
  assert.equal(solo.combat.leaderDown, true);
});

test('a living leader continues solo when every companion is down', () => {
  const { state, combat, leader, companions } = fixture();
  combat.enemies = [];
  disableParty(combat);
  companions[0].hp = 0;
  companions[0].down = true;
  leader.speed = 78;
  const startX = leader.x;

  tick(state, 1 / 60, new Set(['KeyD']));
  assert.equal(state.phase, 'action');
  assert.equal(combat.leaderDown, false);
  assert.ok(leader.x > startX);
  assert.equal(companions[0].down, true);
});

test('defeat occurs on a whole-party wipe with defeatReason party-wipe', () => {
  const { state, combat, leader, companions } = fixture();
  combat.enemies = [];
  disableParty(combat);
  for (const actor of combat.party) {
    actor.x = 100;
    actor.y = 100;
    actor.hp = 1;
  }
  combat.zones = [{ x: 100, y: 100, r: 20, t: 0.001, max: 0.001, damage: 50, hostile: true }];

  tick(state, 1 / 60, new Set());
  assert.equal(state.phase, 'defeat');
  assert.equal(state.defeatReason, 'party-wipe');
  assert.equal(combat.over, true);
  assert.equal(combat.leaderDown, true);
  assert.ok(combat.party.every((actor) => actor.down && actor.hp === 0));
  assert.equal(companions.length, 1);
  assert.equal(leader.down, true);
});

test('objective success wins an exact same-checkpoint wipe tie without changing rewards or scene', () => {
  const { state, quest, combat, leader } = fixture({ classes: [], target: 1 });
  disableActor(leader);
  leader.x = 100;
  leader.y = 100;
  leader.hp = 1;
  const enemy = neutralizeEnemy(makeEnemy('grunt', 300, 100, { hp: 1 }));
  combat.enemies = [enemy];
  combat.projectiles = [
    makeProjectile({ x: 100, y: 100, hostile: true, kind: 'hostile_shot' }),
    makeProjectile({ x: 300, y: 100, hostile: false, kind: 'friendly_shot' }),
  ];
  const goldBefore = state.gold;
  const fameBefore = state.fame;
  const sceneId = state.activeQuest.sceneId;

  tick(state, 1 / 60, new Set());
  assert.equal(state.phase, 'result');
  assert.equal(combat.over, true);
  assert.equal(leader.down, true);
  assert.equal(combat.leaderDown, true);
  assert.equal(state.lastReward.leaderDowned, true);
  assertExactPayout(state, quest, goldBefore, fameBefore);
  assert.equal(state.activeQuest.sceneId, sceneId);
  assert.equal(combat.sceneId, sceneId);
});

test('an earlier defeat checkpoint cannot be reversed by a later projectile', () => {
  const { state, combat, leader } = fixture({ classes: [], target: 1 });
  disableActor(leader);
  leader.x = 100;
  leader.y = 100;
  leader.hp = 1;
  const enemy = neutralizeEnemy(makeEnemy('grunt', 110, 100, { hp: 1 }));
  enemy.damage = 50;
  enemy.attackTimer = 0;
  const friendly = makeProjectile({ x: 110, y: 100, hostile: false });
  combat.enemies = [enemy];
  combat.projectiles = [friendly];

  tick(state, 1 / 60, new Set());
  assert.equal(state.phase, 'defeat');
  assert.equal(enemy.hp, 1);
  assert.equal(friendly.life, 1);
});

test('after leader loss companions seek clear objectives and keep attacking and using skills', () => {
  const { state, combat, leader, companions } = fixture();
  const companion = companions[0];
  const enemy = neutralizeEnemy(makeEnemy('grunt', 300, 100, { hp: 1000 }));
  combat.enemies = [enemy];
  downLeader(leader);
  leader.x = 300;
  leader.y = 220;
  disableActor(leader);
  companion.x = 100;
  companion.y = 100;
  disableActor(companion, { stop: false });

  tick(state, 1 / 60, new Set());
  assert.equal(state.phase, 'action');
  assert.equal(combat.leaderDown, true);
  assert.ok(companion.x > 100);

  enemy.x = companion.x + 20;
  enemy.y = companion.y;
  companion.attackTimer = 0;
  tick(state, 1 / 60, new Set());
  assert.ok(enemy.hp < 1000);

  enemy.hp = 1000;
  companion.attackTimer = 999;
  companion.skillTimers.shield_bash = 0;
  tick(state, 1 / 60, new Set());
  assert.ok(enemy.hp < 1000);
  assert.ok(companion.skillTimers.shield_bash > 0);
});

test('relics respawn only after two seconds and repeated pickups never exceed one visible', () => {
  const { state, combat, leader, companions } = fixture({ type: 'collect', target: 3 });
  const companion = companions[0];
  combat.enemies = [];
  disableParty(combat);
  leader.x = 200;
  leader.y = 200;
  companion.x = 40;
  companion.y = 40;
  combat.relics = [{ x: 200, y: 200 }];
  combat.relicQueue = [{ x: 300, y: 200 }, { x: 400, y: 200 }];
  combat.relicRespawnTimer = 0;

  tick(state, 1 / 60, new Set());
  assert.equal(combat.collected, 1);
  assert.equal(combat.relics.length, 0);
  assert.equal(combat.relicQueue.length, 2);
  assert.equal(combat.relicRespawnTimer, 2);
  assert.equal(state.phase, 'action');

  leader.x = 40;
  leader.y = 40;
  tick(state, 1.99, new Set());
  assert.equal(combat.relics.length, 0, 'no relic appears before two seconds');
  assert.equal(combat.relicQueue.length, 2);
  assert.ok(combat.relicRespawnTimer > 0);
  tick(state, 0.02, new Set());
  assert.equal(combat.relics.length, 1);
  assert.deepEqual(combat.relics[0], { x: 300, y: 200 });
  assert.equal(combat.relicQueue.length, 1);
  assert.equal(combat.relicRespawnTimer, 0);
  assert.equal(combat.collected, 1);

  leader.x = 300;
  leader.y = 200;
  tick(state, 1 / 60, new Set());
  assert.equal(combat.collected, 2);
  assert.equal(combat.relics.length, 0);
  assert.equal(combat.relicQueue.length, 1);
  assert.equal(combat.relicRespawnTimer, 2);

  leader.x = 40;
  leader.y = 40;
  tick(state, 2.01, new Set());
  assert.equal(combat.relics.length, 1);
  assert.deepEqual(combat.relics[0], { x: 400, y: 200 });
  assert.equal(combat.relicQueue.length, 0);
  assert.equal(combat.collected, 2);

  leader.x = 400;
  leader.y = 200;
  tick(state, 1 / 60, new Set());
  assert.equal(state.phase, 'result');
  assert.equal(combat.collected, 3);
  assert.equal(combat.relics.length, 0);
  assert.equal(combat.relicQueue.length, 0);
  assert.equal(combat.relicRespawnTimer, 0);
});

test('no relic respawns after the final target even with a legacy queued position', () => {
  const { state, combat, leader, companions } = fixture({ type: 'collect', target: 1 });
  combat.enemies = [];
  disableParty(combat);
  leader.x = 200;
  leader.y = 200;
  companions[0].x = 40;
  companions[0].y = 40;
  combat.relics = [{ x: 200, y: 200 }];
  combat.relicQueue = [{ x: 300, y: 200 }];
  combat.relicRespawnTimer = 0;

  tick(state, 1 / 60, new Set());
  assert.equal(state.phase, 'result');
  assert.equal(combat.collected, 1);
  assert.equal(combat.relics.length, 0);
  assert.equal(combat.relicQueue.length, 1);
  assert.equal(combat.relicRespawnTimer, 0);
  tick(state, 5, new Set());
  assert.equal(combat.relics.length, 0);
  assert.equal(combat.relicQueue.length, 1);
});

test('a companion collects initial and delayed relics after leader loss before normal revival', () => {
  const { state, quest, combat, leader, companions } = fixture({ classes: ['rogue'], type: 'collect', target: 2 });
  const companion = companions[0];
  combat.enemies = [];
  combat.relics = [{ x: 160, y: 100 }];
  combat.relicQueue = [{ x: 260, y: 100 }];
  combat.relicRespawnTimer = 0;
  downLeader(leader);
  leader.x = 300;
  leader.y = 220;
  disableActor(leader);
  companion.x = 100;
  companion.y = 100;
  disableActor(companion, { stop: false });
  const goldBefore = state.gold;
  const fameBefore = state.fame;
  const sceneId = state.activeQuest.sceneId;

  let steps = 0;
  while (combat.collected === 0 && steps < 120) {
    tick(state, 1 / 60, new Set());
    steps += 1;
  }
  assert.equal(combat.collected, 1);
  assert.ok(steps < 120);
  assert.equal(state.phase, 'action');
  assert.equal(combat.relics.length, 0);
  assert.equal(combat.relicQueue.length, 1);
  assert.equal(combat.relicRespawnTimer, 2);
  assert.ok(companion.x > 100, 'autonomous companion seeks the initial relic');
  const afterFirstPickupX = companion.x;

  tick(state, 1.99, new Set());
  assert.equal(combat.collected, 1);
  assert.equal(combat.relics.length, 0);
  assert.equal(combat.relicQueue.length, 1);
  assert.ok(combat.relicRespawnTimer > 0);
  tick(state, 0.02, new Set());
  assert.equal(state.phase, 'action');
  assert.equal(combat.collected, 1);
  assert.equal(combat.relics.length, 1);
  assert.deepEqual(combat.relics[0], { x: 260, y: 100 });
  assert.equal(combat.relicQueue.length, 0);
  assert.equal(combat.relicRespawnTimer, 0);

  steps = 0;
  while (combat.collected < 2 && state.phase === 'action' && steps < 180) {
    tick(state, 1 / 60, new Set());
    steps += 1;
  }
  assert.equal(combat.collected, 2);
  assert.ok(steps < 180);
  assert.ok(companion.x > afterFirstPickupX, 'autonomous companion seeks the delayed relic');
  assert.equal(state.phase, 'result');
  assert.equal(combat.relics.length, 0);
  assert.equal(combat.relicQueue.length, 0);
  assert.equal(leader.down, true);
  assert.equal(leader.hp, 0);
  assert.equal(combat.leaderDown, true);
  assert.equal(state.lastReward.leaderDowned, true);
  assertExactPayout(state, quest, goldBefore, fameBefore);
  assert.equal(state.activeQuest.sceneId, sceneId);
  assert.equal(combat.sceneId, sceneId);

  const completedCombat = combat;
  const continued = act(state, 'continue', {});
  assert.equal(continued.ok, true);
  assert.equal(continued.message, 'Leader revived. The run continues.');
  assert.equal(state.message, 'Leader revived. The run continues.');
  assert.ok(completedCombat.party.every((actor) => !actor.down && actor.hp === actor.maxHp));
  assert.equal(completedCombat.leaderDown, false);
  assert.equal(state.combat, null);

  const nextQuest = state.questBoard[0];
  assert.equal(nextQuest.finalBoss, false);
  assert.equal(act(state, 'startQuest', { questId: nextQuest.id }).ok, true);
  assert.ok(state.combat.party.every((actor) => !actor.down && actor.hp === actor.maxHp));
  assert.equal(state.combat.leaderDown, false);
  const nextLeader = state.combat.party[0];
  const startX = nextLeader.x;
  tick(state, 1 / 60, new Set(['KeyD']));
  assert.ok(nextLeader.x > startX, 'player control resumes in the next quest');
});

test('survive AI kites, attacks, heals, uses skills, and can complete after leader loss', () => {
  const { state, combat, leader, companions } = fixture({
    classes: ['mender', 'vanguard'],
    type: 'survive',
    duration: 1,
  });
  const [mender, vanguard] = companions;
  const enemy = neutralizeEnemy(makeEnemy('grunt', 230, 120, { hp: 1000 }));
  combat.enemies = [enemy];
  downLeader(leader);
  leader.x = 300;
  leader.y = 220;
  disableActor(leader);
  mender.x = 200;
  mender.y = 120;
  disableActor(mender, { stop: false });
  mender.attackTimer = 0;
  mender.skillTimers.mend = 0;
  vanguard.x = 220;
  vanguard.y = 120;
  vanguard.hp = 50;
  disableActor(vanguard);
  vanguard.attackTimer = 0;

  tick(state, 1 / 60, new Set());
  assert.equal(state.phase, 'action');
  assert.ok(mender.x < 200, 'mender kites away from the nearby enemy');
  assert.ok(vanguard.hp > 50, 'mender heals a wounded living companion');
  assert.ok(mender.skillTimers.mend > 0, 'unlocked healing skill still triggers');
  assert.ok(enemy.hp < 1000, 'vanguard keeps attacking autonomously');

  combat.time = 0.99;
  tick(state, 0.02, new Set());
  assert.equal(state.phase, 'result');
  assert.equal(state.lastReward.leaderDowned, true);
  assert.equal(leader.down, true);
});

test('final-boss success after leader loss is terminal victory with New Run only', () => {
  const { state, quest, combat, leader, companions } = fixture({ finalBoss: true });
  const companion = companions[0];
  const boss = neutralizeEnemy(makeEnemy('boss', 300, 100, { hp: 1000 }));
  combat.enemies = [boss];
  downLeader(leader);
  leader.x = 300;
  leader.y = 220;
  disableActor(leader);
  companion.x = 100;
  companion.y = 100;
  disableActor(companion, { stop: false });
  assert.equal(state.activeQuest.sceneId, BOSS_SCENE_IDS.dragon);
  assert.equal(combat.sceneId, BOSS_SCENE_IDS.dragon);

  tick(state, 1 / 60, new Set());
  assert.equal(state.phase, 'action');
  assert.ok(companion.x > 100, 'companion seeks the boss autonomously');

  boss.x = companion.x + 20;
  boss.y = companion.y;
  boss.hp = 1;
  companion.speed = 0;
  companion.attackTimer = 0;
  const goldBefore = state.gold;
  const fameBefore = state.fame;
  tick(state, 1 / 60, new Set());
  assert.equal(state.phase, 'victory');
  assert.equal(state.lastReward.finalBoss, true);
  assert.equal(state.lastReward.leaderDowned, true);
  assert.equal(leader.down, true);
  assertExactPayout(state, quest, goldBefore, fameBefore);
  assert.equal(state.activeQuest.sceneId, BOSS_SCENE_IDS.dragon);
  assert.equal(combat.sceneId, BOSS_SCENE_IDS.dragon);

  const board = state.questBoard;
  const continued = act(state, 'continue', {});
  assert.equal(continued.ok, false);
  assert.equal(state.phase, 'victory');
  assert.equal(state.questBoard, board);
  assert.equal(state.questBoard.length, 1);
  assert.equal(act(state, 'newRun', { questlineId: 'dragon', seed: 424242 }).ok, true);
  assert.equal(state.phase, 'guild');
  assert.equal(state.combat, null);
  assert.equal(state.lastReward, null);
});

test('main success increments mainProgress and questIndex without adding Peril', () => {
  const { state, quest } = fixture({
    mainProgress: 4,
    peril: 5,
    questIndex: 7,
    main: true,
    story: 'dragon',
    target: 1,
  });
  const goldBefore = state.gold;
  const fameBefore = state.fame;
  const xpBefore = xpSnapshot(state);

  completeWithDebug(state);

  assert.equal(state.phase, 'result');
  assert.equal(state.mainProgress, 5);
  assert.equal(state.questIndex, 8);
  assert.equal(state.peril, 5);
  assert.equal(state.lastReward.contractKind, 'main');
  assert.equal(state.lastReward.mainProgressBefore, 4);
  assert.equal(state.lastReward.mainProgressAfter, 5);
  assert.equal(state.lastReward.perilBefore, 5);
  assert.equal(state.lastReward.perilAfter, 5);
  assert.equal(state.lastReward.perilDelta, 0);
  assertExactPayout(state, quest, goldBefore, fameBefore);
  assertExactQuestXp(state, quest, xpBefore);
});

test('side success pays exact rewards and XP once while advancing Peril rather than mainProgress', () => {
  const { state, quest } = fixture({
    mainProgress: 3,
    peril: 2,
    questIndex: 4,
    main: false,
    story: 'cult',
    difficulty: 2,
    target: 1,
  });
  const goldBefore = state.gold;
  const fameBefore = state.fame;
  const xpBefore = xpSnapshot(state);

  completeWithDebug(state);

  assert.equal(state.phase, 'result');
  assert.equal(state.mainProgress, 3);
  assert.equal(state.questIndex, 5);
  assert.equal(state.peril, 3);
  assert.equal(state.lastReward.contractKind, 'side');
  assert.equal(state.lastReward.ending, 'result');
  assert.equal(state.lastReward.mainProgressAfter, 3);
  assert.equal(state.lastReward.perilBefore, 2);
  assert.equal(state.lastReward.perilAfter, 3);
  assert.equal(state.lastReward.perilDelta, 1);
  assertExactPayout(state, quest, goldBefore, fameBefore);
  assertExactQuestXp(state, quest, xpBefore);
});

test('main completions and rerolls never reduce Peril', () => {
  const { state } = fixture({ mainProgress: 2, peril: 6, main: true, target: 1 });
  const initialPeril = state.peril;

  completeWithDebug(state);
  assert.equal(state.mainProgress, 3);
  assert.equal(state.peril, initialPeril);
  continueToGuild(state);

  const beforeReroll = state.peril;
  assert.equal(act(state, 'rerollBoard', {}).ok, true);
  assert.equal(state.peril, beforeReroll);

  const nextQuest = startBoardQuest(state);
  assert.equal(nextQuest.main, true);
  completeWithDebug(state);
  assert.equal(state.mainProgress, 4);
  assert.equal(state.peril, initialPeril);
});

test('side work leaves ordinary enemy scaling tied to mainProgress', () => {
  const common = {
    seed: 8181,
    classes: ['vanguard'],
    type: 'clear',
    difficulty: 1,
    main: false,
    story: 'cult',
    mainProgress: 2,
  };
  const baseline = fixture({ ...common, questIndex: 0, peril: 0 });
  const afterSideWork = fixture({ ...common, questIndex: 40, peril: 9 });
  const baselineEnemies = ordinaryEnemySnapshot(baseline.combat);

  assert.deepEqual(ordinaryEnemySnapshot(afterSideWork.combat), baselineEnemies);

  const higherProgress = fixture({ ...common, questIndex: 40, peril: 9, mainProgress: 6 });
  assert.notDeepEqual(ordinaryEnemySnapshot(higherProgress.combat), baselineEnemies);
  for (const enemy of higherProgress.combat.enemies) {
    const base = ENEMY_BASES[enemy.kind];
    const difficulty = higherProgress.quest.difficulty;
    const progress = higherProgress.state.mainProgress;
    const scale = 1 + (difficulty - 1) * 0.22 + progress * 0.035;
    assert.equal(enemy.maxHp, Math.round(base.hp * scale));
    assert.equal(enemy.damage, Math.round(base.damage * (1 + (difficulty - 1) * 0.18 + progress * 0.025) * 10) / 10);
    assertClose(enemy.speed, base.speed * (1 + (difficulty - 1) * 0.05));
    assertClose(enemy.attackInterval, base.interval);
    assert.equal(enemy.attackSpeed, 1);
    assert.deepEqual(enemy.perilModifiers, []);
  }
});

test('Peril 9 side success pays exactly once before kingdom-falls and cannot pay or add Peril again', () => {
  const { state, quest } = fixture({
    mainProgress: 4,
    peril: 9,
    questIndex: 8,
    main: false,
    story: 'cult',
    difficulty: 2,
    target: 1,
  });
  const goldBefore = state.gold;
  const fameBefore = state.fame;
  const xpBefore = xpSnapshot(state);

  completeWithDebug(state);

  assert.equal(state.phase, 'defeat');
  assert.equal(state.defeatReason, 'kingdom-falls');
  assert.equal(state.peril, PERIL.MAX);
  assert.equal(state.mainProgress, 4);
  assert.equal(state.questIndex, 9);
  assert.equal(state.lastReward.ending, 'kingdom-falls');
  assert.equal(state.lastReward.defeatReason, 'kingdom-falls');
  assert.equal(state.lastReward.perilBefore, 9);
  assert.equal(state.lastReward.perilAfter, PERIL.MAX);
  assert.equal(state.lastReward.perilDelta, 1);
  assertExactPayout(state, quest, goldBefore, fameBefore);
  assertExactQuestXp(state, quest, xpBefore);

  const afterCompletion = progressionSnapshot(state);
  const repeated = act(state, 'debug', { command: 'completeQuest' });
  assert.equal(repeated.ok, false);
  assert.deepEqual(progressionSnapshot(state), afterCompletion);
  tick(state, 5, new Set());
  assert.deepEqual(progressionSnapshot(state), afterCompletion);
});

test('final-boss Peril 0/4/8 modifiers affect only the boss and real attacks use stored attack speed', () => {
  const setups = [0, 4, 8].map((peril) => fixture({
    seed: 9090,
    mainProgress: 3,
    peril,
    finalBoss: true,
    main: true,
    story: 'dragon',
  }));
  const baselineMinions = ordinaryEnemySnapshot(setups[0].combat);

  for (const setup of setups) {
    const { state, quest, combat } = setup;
    const modifiers = perilModifiersFor(state.peril);
    const expectedNames = PERIL.MODIFIERS
      .filter((modifier) => state.peril >= modifier.threshold)
      .map((modifier) => modifier.name);
    const boss = combat.enemies.find((enemy) => enemy.kind === 'boss');
    assert.ok(boss);
    assert.deepEqual(combat.perilModifiers, expectedNames);
    assert.deepEqual(boss.perilModifiers, expectedNames);
    assert.deepEqual(ordinaryEnemySnapshot(combat), baselineMinions);

    const difficulty = quest.difficulty;
    const progress = state.mainProgress;
    const scale = 1 + (difficulty - 1) * 0.22 + progress * 0.035;
    const expectedMaxHp = Math.round(520 * scale * (1 + state.party.length * 0.12) * modifiers.hpMultiplier);
    const expectedDamage = Math.round(20 * (1 + (difficulty - 1) * 0.18 + progress * 0.025) * modifiers.damageMultiplier * 10) / 10;
    assert.equal(boss.maxHp, expectedMaxHp);
    assert.equal(boss.hp, expectedMaxHp);
    assert.equal(boss.damage, expectedDamage);
    assertClose(boss.speed, 38 * (1 + (difficulty - 1) * 0.05) * modifiers.speedMultiplier);
    assertClose(boss.attackInterval, 1.15 / modifiers.attackSpeedMultiplier);
    assert.equal(boss.attackSpeed, modifiers.attackSpeedMultiplier);

    const attack = isolateRealBossAttack(setup);
    const hpBefore = attack.leader.hp;
    tick(state, 1 / 60, new Set());
    assert.ok(attack.leader.hp < hpBefore, `Peril ${state.peril} boss makes a real basic attack`);
    assertClose(attack.boss.attackTimer, attack.boss.attackInterval);
    assertClose(attack.boss.attackTimer, 1.15 / modifiers.attackSpeedMultiplier);
  }
});

test('Peril accelerates boss special cooldowns without modifying later minion spawns', () => {
  for (const [storyIndex, story] of ['dragon', 'necromancer', 'cult'].entries()) {
    const pair = [0, 8].map((peril) => fixture({
      seed: 9200 + storyIndex,
      questlineId: story,
      mainProgress: 3,
      peril,
      finalBoss: true,
      main: true,
      story,
    }));
    const snapshots = [];

    for (const setup of pair) {
      const { state, combat } = setup;
      const { boss } = isolateRealBossAttack(setup);
      boss.attackTimer = 999;
      boss.cooldowns.zone = 0;
      boss.cooldowns.volley = 0;

      tick(state, 1 / 60, new Set());

      const attackSpeed = perilModifiersFor(state.peril).attackSpeedMultiplier;
      assertClose(boss.cooldowns.zone, (story === 'cult' ? 2.5 : 3.4) / attackSpeed);
      assertClose(boss.cooldowns.volley, 4.2 / attackSpeed);
      assert.equal(combat.zones.length, 1, `${story} boss creates its zone`);
      assert.equal(combat.projectiles.length, story === 'necromancer' ? 3 : story === 'cult' ? 12 : 9,
        `${story} boss creates its volley`);

      combat.zones = [];
      combat.projectiles = [];
      boss.cooldowns.zone = 999;
      boss.cooldowns.volley = 999;
      combat.spawnTimer = 0;
      tick(state, 1 / 60, new Set());

      const minions = combat.enemies.filter((enemy) => enemy.kind !== 'boss');
      assert.equal(minions.length, 1, `${story} boss wave spawns one later minion`);
      assert.equal(minions[0].attackSpeed, 1, `${story} later minion attack speed is isolated`);
      assert.deepEqual(minions[0].perilModifiers, [], `${story} later minion modifiers are isolated`);
      snapshots.push(ordinaryEnemySnapshot(combat));
    }

    assert.deepEqual(snapshots[1], snapshots[0], `${story} Peril changes a later minion's base stats`);
  }
});

test('final victory stores the selected line Hero text and party snapshot with down flags', () => {
  const { state, combat, leader, companions } = fixture({
    seed: 12121,
    questlineId: 'necromancer',
    story: 'necromancer',
    main: true,
    finalBoss: true,
    classes: ['vanguard', 'ranger'],
  });
  downLeader(leader);
  companions[0].hp = 0;
  companions[0].down = true;

  completeWithDebug(state);

  assert.equal(state.phase, 'victory');
  assert.equal(state.defeatReason, null);
  assert.equal(state.lastReward.story, 'necromancer');
  assert.equal(state.lastReward.questlineName, STORY_DEFS.necromancer.name);
  assert.equal(state.lastReward.heroTitle, STORY_DEFS.necromancer.heroTitle);
  assert.equal(state.lastReward.epilogue, STORY_DEFS.necromancer.epilogue);
  assert.equal(state.lastReward.leaderDowned, true);
  assert.equal(state.activeQuest.sceneId, BOSS_SCENE_IDS.necromancer);
  assert.equal(combat.sceneId, BOSS_SCENE_IDS.necromancer);
  assert.equal(state.lastReward.partySnapshot.length, combat.party.length);
  for (const member of combat.party) {
    const snapshot = state.lastReward.partySnapshot.find((entry) => entry.actorId === member.actorId);
    const actor = state.party.find((entry) => entry.id === member.actorId);
    assert.ok(snapshot);
    assert.ok(actor);
    assert.equal(snapshot.name, member.name);
    assert.equal(snapshot.classId, member.classId);
    assert.equal(snapshot.level, actor.level);
    assert.equal(snapshot.down, member.down);
    assert.equal(snapshot.hp, member.hp);
    assert.equal(snapshot.maxHp, member.maxHp);
  }
  assert.deepEqual(state.lastReward.partySnapshot.map((entry) => entry.down), [true, true, false]);
  assert.deepEqual(state.lastReward.partySnapshot.map((entry) => entry.hp > 0), [false, false, true]);
});

test('questlineSelection returns the same state object to menu without creating a run', () => {
  const state = createRun({ questlineId: 'cult', seed: 13131 });
  const identity = state;
  const result = act(state, 'questlineSelection');

  assert.equal(result.ok, true);
  assert.strictEqual(state, identity);
  assert.equal(state.phase, 'menu');
  assert.equal(state.seed, undefined);
  assert.equal(state.rng, undefined);
  assert.equal(state.party, undefined);
  assert.equal(state.questBoard, undefined);
  assert.equal(state.activeQuest, undefined);
  assert.equal(state.combat, undefined);
  assert.equal(state.lastReward, undefined);
});

test('front line ignores an unreachable enemy even if it is closer to the companion', () => {
  const { state, combat, leader, companions } = isolateFormation(fixture());
  settleFormation(state, combat);
  const outside = neutralizeEnemy(makeEnemy('grunt', leader.x + 84, leader.y, { id: 'outside' }));
  const reachable = neutralizeEnemy(makeEnemy('grunt', leader.x, leader.y + 60, { id: 'reachable' }));
  combat.enemies = [outside, reachable];
  const [tank] = companions;
  assert.ok(distance(tank, outside) < distance(tank, reachable));
  settleDynamicCompanion(state, combat, 1);
  assert.ok(distance(tank, reachable) <= tank.range);
  assert.ok(distance(tank, leader) <= 40.0001);
});

test('a full party starts inside the tighter circle and stays inside at arena corners', () => {
  const { state, combat, leader, companions } = fixture({ classes: ['vanguard', 'rogue', 'ranger', 'mender'] });
  disableParty(combat);
  combat.enemies = [];
  for (const actor of companions) assert.ok(distance(leader, actor) <= 40.0001);
  for (const x of [leader.r, WORLD.WIDTH - leader.r]) {
    for (const y of [leader.r, WORLD.HEIGHT - leader.r]) {
      Object.assign(leader, { x, y });
      for (const actor of companions) Object.assign(actor, { x: 240, y: 135 });
      tick(state, 1 / 60, new Set());
      for (const actor of companions) {
        assert.ok(distance(leader, actor) <= 40.0001);
        assert.ok(actor.x >= actor.r && actor.x <= WORLD.WIDTH - actor.r);
        assert.ok(actor.y >= actor.r && actor.y <= WORLD.HEIGHT - actor.r);
      }
    }
  }
});
