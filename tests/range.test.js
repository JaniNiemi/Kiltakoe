import test from 'node:test';
import assert from 'node:assert/strict';

import { createRun, act, tick } from '../src/game/engine.js';
import { generateQuest, selectQuestScene, rollQuestReward } from '../src/game/generator.js';
import { BRUTE_CHARGE, CLASS_DEFS, createEmptyEquipment } from '../src/game/config.js';

const EPSILON = 0.01;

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
  state.questBoard = [quest];
  assert.equal(act(state, 'startQuest', { questId: quest.id }).ok, true);
  return quest;
}

function disableParty(combat) {
  for (const member of combat.party) {
    member.speed = 0;
    member.attackTimer = 999;
    for (const key of Object.keys(member.skillTimers)) member.skillTimers[key] = 999;
  }
}

function preparePartyAttack(classId, distance, options = {}) {
  const state = createRun({ questlineId: options.questlineId || 'dragon', seed: options.seed ?? 101 });
  state.mainProgress = options.mainProgress ?? 0;
  state.peril = options.peril ?? 0;
  state.questIndex = options.questIndex ?? 0;
  const companionClass = classId === 'leader' ? 'vanguard' : classId;
  state.party[1] = makeActor(companionClass, `test-${companionClass}`);
  if (classId === 'leader' && options.leaderRangeBonus) {
    state.party[0].equipment.weapon = { affixes: { range: 6 } };
    state.party[0].equipment.necklace = { affixes: { range: 5 } };
    state.party[0].equipment.ring1 = { affixes: { range: 4 } };
    state.party[0].equipment.ring2 = { affixes: { range: 4 } };
  }
  const quest = startQuest(state);
  const combat = state.combat;
  const target = combat.enemies[0];
  const actor = combat.party[classId === 'leader' ? 0 : 1];
  disableParty(combat);
  combat.party.forEach((member, index) => {
    member.x = index === 0 ? 140 : 100;
    member.y = 100;
    if (classId === 'leader' && index > 0) member.down = true;
  });
  actor.x = 100;
  actor.y = 100;
  actor.down = false;
  actor.attackTimer = 0;

  combat.enemies = [target];
  combat.projectiles = [];
  combat.zones = [];
  combat.spawnTimer = 999;
  target.kind = 'grunt';
  target.range = 18;
  target.r = options.targetRadius || 9;
  target.x = actor.x + distance;
  target.y = actor.y;
  target.hp = 1000;
  target.maxHp = 1000;
  target.speed = 0;
  target.damage = 0;
  target.attackTimer = 999;
  target.cooldowns.zone = 999;
  target.cooldowns.volley = 999;
  target.cooldowns.charge = 999;
  target.cooldowns.windup = 0;
  target.cooldowns.chargeTime = 0;
  return { state, combat, actor, target, quest };
}

function findEnemy(kind) {
  for (let seed = 1; seed <= 200; seed += 1) {
    const state = createRun({ questlineId: 'dragon', seed });
    state.mainProgress = 0;
    state.peril = 0;
    state.questIndex = 0;
    startQuest(state, { finalBoss: kind === 'boss' });
    const enemy = state.combat.enemies.find((entry) => entry.kind === kind);
    if (enemy) return { state, combat: state.combat, enemy };
  }
  throw new Error(`No deterministic spawn found for ${kind}.`);
}

function prepareEnemyAttack(kind, distance) {
  const { state, combat, enemy } = findEnemy(kind);
  const leader = combat.party[0];
  disableParty(combat);
  combat.party.forEach((member, index) => {
    member.x = index === 0 ? 100 : 300;
    member.y = 100;
    if (index > 0) member.down = true;
  });
  leader.down = false;
  leader.hp = 1000;
  leader.maxHp = 1000;
  leader.r = 40;
  leader.x = 100;
  leader.y = 100;

  combat.enemies = [enemy];
  combat.projectiles = [];
  combat.zones = [];
  combat.spawnTimer = 999;
  enemy.x = leader.x + distance;
  enemy.y = leader.y;
  enemy.hp = 1000;
  enemy.maxHp = 1000;
  enemy.speed = 0;
  enemy.damage = 10;
  enemy.attackTimer = 0;
  enemy.cooldowns.zone = 999;
  enemy.cooldowns.volley = 999;
  enemy.cooldowns.charge = 999;
  enemy.cooldowns.windup = 0;
  enemy.cooldowns.chargeTime = 0;
  return { state, combat, enemy, leader };
}

test('leader and vanguard basic melee hit inside and miss outside actor.range', () => {
  for (const classId of ['leader', 'vanguard']) {
    const range = CLASS_DEFS[classId].base.range;
    const inside = preparePartyAttack(classId, range - EPSILON);
    assert.equal(inside.actor.range, range);
    tick(inside.state, 1 / 60, new Set());
    assert.ok(inside.target.hp < 1000, `${classId} should hit inside range`);

    const outside = preparePartyAttack(classId, range + EPSILON);
    tick(outside.state, 1 / 60, new Set());
    assert.equal(outside.target.hp, 1000, `${classId} should miss outside range`);
  }
});

test('rogue creates a friendly dagger inside range and no dagger outside range', () => {
  const range = CLASS_DEFS.rogue.base.range;
  const inside = preparePartyAttack('rogue', range - EPSILON);
  tick(inside.state, 1 / 60, new Set());
  const dagger = inside.combat.projectiles.find((projectile) => projectile.kind === 'dagger');
  assert.ok(dagger);
  assert.equal(dagger.hostile, false);
  tick(inside.state, 0.25, new Set());
  assert.ok(inside.target.hp < 1000);

  const outside = preparePartyAttack('rogue', range + EPSILON);
  tick(outside.state, 1 / 60, new Set());
  assert.equal(outside.combat.projectiles.some((projectile) => projectile.kind === 'dagger'), false);
  tick(outside.state, 0.25, new Set());
  assert.equal(outside.target.hp, 1000);
});

test('leader equipment range bonus extends basic attacks from 38 to 57', () => {
  const inside = preparePartyAttack('leader', 57 - EPSILON, { leaderRangeBonus: true });
  assert.equal(inside.actor.range, 57);
  tick(inside.state, 1 / 60, new Set());
  assert.ok(inside.target.hp < 1000);

  const outside = preparePartyAttack('leader', 57 + EPSILON, { leaderRangeBonus: true });
  assert.equal(outside.actor.range, 57);
  tick(outside.state, 1 / 60, new Set());
  assert.equal(outside.target.hp, 1000);
});

test('grunt, brute, and boss basic melee have no hidden large-target radius bonus', () => {
  for (const [kind, range] of [['grunt', 18], ['brute', 24], ['boss', 34]]) {
    const outside = prepareEnemyAttack(kind, range + 1);
    assert.equal(outside.enemy.range, range);
    tick(outside.state, 1 / 60, new Set());
    assert.equal(outside.leader.hp, 1000, `${kind} must not add target.r to basic range`);

    const inside = prepareEnemyAttack(kind, range - 1);
    tick(inside.state, 1 / 60, new Set());
    assert.ok(inside.leader.hp < 1000, `${kind} should hit inside center range`);
  }
});

test('shooter keeps its nominal 145 range and hostile projectile behavior', () => {
  const outside = prepareEnemyAttack('shooter', 146);
  assert.equal(outside.enemy.range, 145);
  tick(outside.state, 1 / 60, new Set());
  assert.equal(outside.combat.projectiles.some((projectile) => projectile.kind === 'hostile_shot'), false);

  const inside = prepareEnemyAttack('shooter', 144);
  tick(inside.state, 1 / 60, new Set());
  const shot = inside.combat.projectiles.find((projectile) => projectile.kind === 'hostile_shot');
  assert.ok(shot);
  assert.equal(shot.hostile, true);
});

test('brute physical charge contact is preserved outside basic melee range', () => {
  const setup = prepareEnemyAttack('brute', 0);
  const { state, enemy, leader } = setup;
  assert.ok(enemy.r + leader.r > enemy.range);
  enemy.x = leader.x + enemy.r + leader.r;
  enemy.y = leader.y;
  Object.assign(enemy.cooldowns, { chargeTime: 0.1, endX: enemy.x, endY: enemy.y, hit: [] });
  enemy.attackTimer = 0;
  tick(state, 1 / 60, new Set());
  assert.ok(leader.hp < 1000);
});

test('Ember Slash keeps its independent fixed radius and no effect.r', () => {
  const setup = preparePartyAttack('leader', 50, { leaderRangeBonus: true });
  const { state, combat, actor, target } = setup;
  assert.equal(actor.range, 57);
  actor.attackTimer = 999;
  actor.skillTimers.ember_slash = 0;
  tick(state, 1 / 60, new Set());

  assert.ok(actor.skillTimers.ember_slash > 0);
  assert.equal(target.hp, 1000, 'fixed radius 38 plus target radius 9 must not reach 50');
  const effect = combat.effects.find((entry) => entry.skill === 'ember_slash');
  assert.ok(effect);
  assert.equal(Object.prototype.hasOwnProperty.call(effect, 'r'), false);
});

test('range changes preserve scene assignment and exact reward behavior', () => {
  const state = createRun({ questlineId: 'dragon', seed: 2026 });
  state.mainProgress = 0;
  state.peril = 0;
  state.questIndex = 0;
  const quest = generateQuest(state, { type: 'clear', difficulty: 2, index: 0, story: 'necromancer', main: false });
  const rngState = state.rng.state;
  const nextId = state.nextId;
  const rewardSnapshot = JSON.stringify(quest.reward);
  const expectedScene = selectQuestScene(state, quest);
  const expectedReward = rollQuestReward(state, quest);
  assert.equal(selectQuestScene(state, quest), expectedScene);
  assert.deepEqual(rollQuestReward(state, quest), expectedReward);
  assert.equal(state.rng.state, rngState);
  assert.equal(state.nextId, nextId);

  state.questBoard = [quest];
  assert.equal(act(state, 'startQuest', { questId: quest.id }).ok, true);
  assert.equal(state.activeQuest.sceneId, expectedScene);
  assert.equal(state.combat.sceneId, expectedScene);
  assert.equal(JSON.stringify(state.activeQuest.reward), rewardSnapshot);

  const goldBefore = state.gold;
  const fameBefore = state.fame;
  state.combat.kills = quest.target;
  state.combat.enemies = [];
  tick(state, 1 / 60, new Set());
  assert.equal(state.phase, 'result');
  assert.equal(state.lastReward.gold, quest.reward.gold);
  assert.equal(state.lastReward.fame, quest.reward.fame);
  assert.equal(state.lastReward.goldVariance, quest.reward.goldVariance);
  assert.equal(state.lastReward.fameVariance, quest.reward.fameVariance);
  assert.equal(state.gold, goldBefore + quest.reward.gold);
  assert.equal(state.fame, fameBefore + quest.reward.fame);
  assert.equal(state.activeQuest.sceneId, expectedScene);
  assert.equal(state.combat.sceneId, expectedScene);
  assert.equal(JSON.stringify(state.activeQuest.reward), rewardSnapshot);
});

test('melee and projectile critical hits show the rolled damage once and leave ash on kills', () => {
  for (const classId of ['leader', 'ranger']) {
    const { state, actor, combat, target } = preparePartyAttack(classId, 30);
    actor.crit = 1;
    actor.damage = 20;
    target.hp = 34;
    tick(state, 0.15);
    const numbers = combat.effects.filter(e => e.kind === 'number');
    assert.equal(numbers.length, 1);
    assert.equal(numbers[0].text, '35');
    assert.ok(numbers[0].critical && numbers[0].heavy);
    assert.equal(combat.effects.filter(e => e.kind === 'ash').length, 1);
    assert.equal(combat.kills, 1);
    tick(state, 0.65);
    assert.equal(combat.effects.length, 0);
  }
});

test('brute locks the reachable endpoint, never blasts a remote or dodging target', () => {
  for (const [gap, dodge, edge] of [[97, false, false], [96, false, false], [96, true, false], [75, false, true]]) {
    const { state, combat, enemy, leader } = prepareEnemyAttack('brute', gap);
    leader.r = 11;
    if (edge) {
      leader.x = leader.r;
      enemy.x = leader.x + gap;
    }
    enemy.cooldowns.charge = 0;
    const advance = () => tick(state, 1 / 60, new Set());
    advance();
    const cd = enemy.cooldowns;
    assert.equal(combat.zones.length, 0);
    if (gap > BRUTE_CHARGE.maxDistance) {
      assert.equal(cd.windup, 0);
      continue;
    }
    assert.equal(cd.windup, BRUTE_CHARGE.windup);
    assert.equal(cd.endX, edge ? enemy.r : leader.x);
    assert.equal(cd.endY, leader.y);
    if (dodge) leader.y += 60;
    for (let i = 0; i < 60 && cd.windup > 0; i++) advance();
    assert.equal(leader.hp, 1000);
    assert.equal(cd.chargeTime, BRUTE_CHARGE.duration);
    for (let i = 0; i < 30 && cd.chargeTime > 0; i++) advance();
    assert.equal(enemy.x, cd.endX);
    assert.equal(enemy.y, cd.endY);
    assert.equal(cd.hit.length, dodge ? 0 : 1);
    assert.equal(leader.hp < 1000, !dodge);
  }
});

test('brute landing damage includes exactly the warned radius plus actor radius', () => {
  for (const offset of [0, 0.1]) {
    const { state, enemy, leader } = prepareEnemyAttack('brute', 90);
    leader.r = 11;
    enemy.cooldowns.charge = 0;
    tick(state, 1 / 60, new Set());
    leader.y += BRUTE_CHARGE.radius + leader.r + offset;
    for (let i = 0; i < 55; i++) tick(state, 1 / 60, new Set());
    assert.equal(leader.hp < 1000, offset === 0);
  }
});
