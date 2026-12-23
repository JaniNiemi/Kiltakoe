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

test('boss opening escorts form a separated front screen', () => {
  const { combat } = findEnemy('boss');
  const [boss, grunt, shooter] = combat.enemies;

  assert.equal(boss.kind, 'boss');
  assert.deepEqual([boss.x, boss.y], [240, 65]);
  assert.equal(grunt.kind, 'grunt');
  assert.deepEqual([grunt.x, grunt.y], [232, 110]);
  assert.equal(shooter.kind, 'shooter');
  assert.deepEqual([shooter.x, shooter.y], [263, 100]);
  assert.ok(Math.hypot(grunt.x - shooter.x, grunt.y - shooter.y) > grunt.r + shooter.r);
  for (const escort of [grunt, shooter]) {
    assert.ok(Math.hypot(escort.x - boss.x, escort.y - boss.y) > escort.r + boss.r);
    assert.ok(Math.hypot(escort.x - 240, escort.y - 170) > escort.r + 11);
  }
});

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

test('Ember Slash keeps its independent fixed radius and does not waste cooldown outside it', () => {
  const outOfRange = preparePartyAttack('leader', 50, { leaderRangeBonus: true });
  assert.equal(outOfRange.actor.range, 57);
  outOfRange.actor.attackTimer = 999;
  outOfRange.actor.skillTimers.ember_slash = 0;
  tick(outOfRange.state, 1 / 60, new Set());
  assert.equal(outOfRange.actor.skillTimers.ember_slash, 0, 'must not waste cooldown on target outside 38 + 9');
  assert.equal(outOfRange.target.hp, 1000, 'fixed radius 38 plus target radius 9 must not reach 50');
  assert.equal(outOfRange.combat.effects.some((entry) => entry.skill === 'ember_slash'), false);

  const mixed = preparePartyAttack('leader', 40, { leaderRangeBonus: true });
  const farEnemy = { ...mixed.target, id: 'far-grunt', x: mixed.actor.x + 50, y: mixed.actor.y, hp: 1000, maxHp: 1000 };
  mixed.combat.enemies.push(farEnemy);
  mixed.actor.attackTimer = 999;
  mixed.actor.skillTimers.ember_slash = 0;
  tick(mixed.state, 1 / 60, new Set());
  assert.ok(mixed.actor.skillTimers.ember_slash > 0);
  assert.ok(mixed.target.hp < 1000, 'enemy inside 38 + 9 takes Ember Slash damage');
  assert.equal(farEnemy.hp, 1000, 'fixed radius 38 must not spill onto enemy at 50 even with range 57');
  const effect = mixed.combat.effects.find((entry) => entry.skill === 'ember_slash');
  assert.ok(effect);
  assert.equal(effect.radius, 38);
  assert.equal(Object.prototype.hasOwnProperty.call(effect, 'r'), false);
});

test('Flame Nova only casts when a living enemy is inside its blast radius', () => {
  for (const [gap, targetRadius, shouldCast] of [
    [102.5, 9, false],
    [58, 9, false],
    [57, 9, true],
    [74, 25, false],
    [73, 25, true],
  ]) {
    const { state, combat, actor, target } = preparePartyAttack('arcanist', gap, { targetRadius });
    actor.level = 3;
    actor.attackTimer = 999;
    actor.skillTimers.ember_bolt = 999;
    actor.skillTimers.flame_nova = 0;
    tick(state, 1 / 60, new Set());
    assert.equal(actor.skillTimers.flame_nova > 0, shouldCast, `gap=${gap}, r=${targetRadius}`);
    assert.equal(target.hp < 1000, shouldCast, `damage gap=${gap}, r=${targetRadius}`);
    assert.equal(combat.effects.some((entry) => entry.skill === 'flame_nova'), shouldCast);
  }
});

test('Shield Bash only casts inside its radius and Backstab stays target-centered', () => {
  const bashMiss = preparePartyAttack('vanguard', 41);
  assert.equal(bashMiss.actor.range, 42);
  bashMiss.actor.attackTimer = 999;
  bashMiss.actor.skillTimers.shield_bash = 0;
  tick(bashMiss.state, 1 / 60, new Set());
  assert.equal(bashMiss.actor.skillTimers.shield_bash, 0);
  assert.equal(bashMiss.target.hp, 1000);

  const bashHit = preparePartyAttack('vanguard', 39);
  bashHit.actor.attackTimer = 999;
  bashHit.actor.skillTimers.shield_bash = 0;
  tick(bashHit.state, 1 / 60, new Set());
  assert.ok(bashHit.actor.skillTimers.shield_bash > 0);
  assert.ok(bashHit.target.hp < 1000);

  const backstab = preparePartyAttack('rogue', 30);
  const splash = { ...backstab.target, id: 'splash-grunt', x: backstab.target.x + 25, y: backstab.target.y, hp: 1000, maxHp: 1000 };
  backstab.combat.enemies.push(splash);
  backstab.actor.attackTimer = 999;
  backstab.actor.skillTimers.backstab = 0;
  tick(backstab.state, 1 / 60, new Set());
  assert.ok(backstab.actor.skillTimers.backstab > 0);
  assert.ok(backstab.target.hp < 1000);
  assert.ok(splash.hp < 1000, 'target-centered Backstab should splash around the target');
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

test('brute landing damage matches the exact warned landing radius', () => {
  for (const offset of [0, 0.1, 11]) {
    const { state, enemy, leader } = prepareEnemyAttack('brute', 90);
    leader.r = 11;
    enemy.cooldowns.charge = 0;
    tick(state, 1 / 60, new Set());
    leader.y += BRUTE_CHARGE.radius + offset;
    for (let i = 0; i < 55; i++) tick(state, 1 / 60, new Set());
    assert.equal(leader.hp < 1000, offset === 0, `offset=${offset}`);
  }
});

test('brute charge travels locked line, hits once per target, and allows clean edge dodge', () => {
  const oneHit = prepareEnemyAttack('brute', 90);
  oneHit.leader.r = 11;
  oneHit.leader.armor = 0;
  oneHit.enemy.cooldowns.charge = 0;
  const startX = oneHit.enemy.x;
  const startY = oneHit.enemy.y;
  tick(oneHit.state, 1 / 60, new Set());
  const { endX, endY } = oneHit.enemy.cooldowns;
  const expectedDamage = oneHit.enemy.damage * 1.25;
  for (let i = 0; i < 60 && oneHit.enemy.cooldowns.windup > 0; i++) tick(oneHit.state, 1 / 60, new Set());
  // Walk right through body contact during travel and stop inside landing disk
  for (let i = 0; i < 40 && oneHit.enemy.cooldowns.chargeTime > 0; i++) {
    tick(oneHit.state, 1 / 60, new Set());
    const dx = endX - startX;
    const dy = endY - startY;
    const len = Math.hypot(dx, dy) || 1;
    const cross = Math.abs((oneHit.enemy.x - startX) * dy - (oneHit.enemy.y - startY) * dx) / len;
    assert.ok(cross < 0.01, 'brute must remain on locked line');
  }
  assert.equal(oneHit.enemy.x, endX);
  assert.equal(oneHit.enemy.y, endY);
  assert.equal(oneHit.enemy.cooldowns.hit.length, 1);
  assert.equal(1000 - oneHit.leader.hp, expectedDamage, 'body contact plus landing must deal only one charge hit');

  const dodged = prepareEnemyAttack('brute', 90);
  dodged.leader.r = 11;
  dodged.enemy.cooldowns.charge = 0;
  tick(dodged.state, 1 / 60, new Set());
  dodged.leader.y += BRUTE_CHARGE.radius + 1;
  for (let i = 0; i < 60; i++) tick(dodged.state, 1 / 60, new Set());
  assert.equal(dodged.leader.hp, 1000, 'dodging 1px outside the 24px landing circle must escape');
  assert.equal(dodged.enemy.cooldowns.hit.length, 0);
});

test('leader unlocks one working automatic skill per character level', () => {
  const ids = ['ember_slash', 'life_aura', 'rally', 'oathguard', 'sunbolt'];
  for (let level = 1; level <= 5; level++) {
    const { state, actor } = preparePartyAttack('leader', 24);
    actor.level = level;
    actor.hp = 10;
    for (const id of ids) actor.skillTimers[id] = 0;
    tick(state, 1 / 60, new Set());
    assert.deepEqual(ids.filter(id => actor.skillTimers[id] > 0), ids.slice(0, level));
    assert.equal(actor.guard > 0, level >= 4);
  }
});

test('Life Aura respects distance, cooldown, health caps and downed allies', () => {
  for (const gap of [32, 33, null]) {
    const { state, actor, combat } = preparePartyAttack('leader', 190);
    const ally = combat.party[1];
    actor.level = 2;
    actor.hp = actor.maxHp - 1;
    actor.skillTimers.life_aura = 0;
    actor.skillPower = 99;
    Object.assign(ally, { x: actor.x + gap, y: actor.y, hp: gap ? 10 : 0, down: !gap });
    tick(state, 1 / 60, new Set());
    assert.equal(actor.hp, actor.maxHp);
    assert.equal(ally.hp, gap === 32 ? 13 : gap ? 10 : 0);
    assert.ok(combat.effects.some(e => e.skill === 'life_aura' && e.radius === 32));
    actor.hp -= 10;
    for (let i = 0; i < 179; i++) tick(state, 1 / 60, new Set());
    assert.equal(actor.hp, actor.maxHp - 10);
    tick(state, 1 / 30, new Set());
    assert.equal(actor.hp, actor.maxHp - 7);
  }
});

test('Mender prioritizes lowest health fraction and caps skill scaling independently of damage', () => {
  const { state, combat, actor } = preparePartyAttack('mender', 180);
  const leader = combat.party[0];
  leader.hp = 1;
  actor.hp = actor.maxHp / 2;
  actor.damage = 999;
  actor.skillPower = 10;
  actor.skillTimers.mend = 0;
  tick(state, 1 / 60, new Set());
  assert.equal(actor.healPower, 17);
  assert.equal(leader.hp, 1 + 9 + 17 * 0.9 * 1.6);
  assert.equal(actor.skillTimers.mend, 6);
  assert.equal(actor.attackTimer, actor.attackInterval);
  actor.level = 3;
  actor.skillTimers.sanctuary = 0;
  const before = actor.hp;
  tick(state, 1 / 60, new Set());
  assert.equal(actor.hp, before + 17 * 0.65 * 1.6);
  assert.equal(actor.skillTimers.sanctuary, 16);
});

function wardParty() {
  const { state, actor, combat } = preparePartyAttack('leader', 180);
  const ally = combat.party[1];
  Object.assign(actor, { level: 3, hp: 50, maxHp: 100 });
  actor.skillTimers.rally = 0;
  Object.assign(ally, { down: false, x: actor.x + 36, y: actor.y });
  const step = () => tick(state, 1 / 60, new Set());
  function hit(target) {
    combat.zones.push({ x: target.x, y: target.y, t: 0.01, hostile: true, r: 1, damage: 30 });
    step();
  }
  return { actor, ally, combat, step, hit };
}

test('Rally Ward blocks one hit per recipient without healing, even after separation', () => {
  const { actor, ally, combat, step, hit } = wardParty();
  step();
  assert.equal(actor.hp, 50);
  assert.equal(actor.ward, 3);
  assert.equal(ally.ward, 3);
  assert.equal(actor.skillTimers.rally, 14);
  ally.x += 4;
  combat.invulnerability = 0.1;
  hit(actor);
  assert.ok(actor.ward > 0);
  combat.invulnerability = 0;
  actor.guard = 1;
  hit(actor);
  assert.equal(actor.hp, 50);
  assert.equal(actor.ward, 0);
  hit(actor);
  assert.ok(actor.hp < 50);
  assert.ok(ally.ward > 0);
  hit(ally);
  assert.equal(ally.hp, ally.maxHp);
  assert.equal(ally.ward, 0);
});

test('Rally Ward excludes downed and distant allies and expires without stacking', () => {
  for (const down of [true, false]) {
    const { actor, ally, step, hit } = wardParty();
    ally.down = down;
    ally.x = actor.x + (down ? 20 : 37);
    ally.hp = down ? 0 : 1;
    actor.hp = 100;
    step();
    assert.equal(actor.ward, 0);
    actor.hp = 65;
    step();
    assert.equal(ally.ward, 0);
    assert.equal(ally.down, down);
    assert.equal(ally.hp, down ? 0 : 1);
    actor.skillTimers.rally = 0;
    step();
    assert.equal(actor.ward, 3);
    for (let i = 0; i < 181; i++) step();
    assert.equal(actor.ward, 0);
    hit(actor);
    assert.ok(actor.hp < 65);
  }
});
