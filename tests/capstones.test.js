import test from 'node:test';
import assert from 'node:assert/strict';

import { createRun, act, tick } from '../src/game/engine.js';
import { generateQuest } from '../src/game/generator.js';
import {
  CLASS_DEFS,
  COMPANION_CLASS_IDS,
  createEmptyEquipment,
} from '../src/game/config.js';

const CAPSTONES = {
  vanguard: 'challenge',
  mender: 'chain_mend',
  arcanist: 'star_snare',
  ranger: 'piercing_shot',
  rogue: 'knife_fan',
};

function makeActor(classId, id) {
  return {
    id,
    name: id,
    classId,
    level: 5,
    xp: 0,
    stats: { ...CLASS_DEFS[classId].baseStats },
    equipment: createEmptyEquipment(),
    price: 0,
  };
}

function makeEnemy(id, x, y, options = {}) {
  const kind = options.kind || 'grunt';
  const maximum = options.maxHp ?? options.hp ?? 1000;
  return {
    id,
    kind,
    variant: 'dragon',
    x,
    y,
    r: options.r ?? (kind === 'boss' ? 25 : 9),
    hp: options.hp ?? maximum,
    maxHp: maximum,
    speed: options.speed ?? 0,
    damage: 0,
    range: kind === 'boss' ? 34 : 18,
    attackInterval: 1,
    attackSpeed: 1,
    attackTimer: 999,
    cooldowns: {
      zone: 999,
      volley: 999,
      charge: 999,
      windup: 0,
      chargeTime: 0,
      hit: [],
    },
    flash: 0,
    mark: options.mark ?? 0,
    markPower: options.markPower ?? 1.35,
    taunt: 0,
    tauntTargetId: null,
    snare: 0,
    snareFactor: 1,
    ...options,
  };
}

function disableParty(combat) {
  for (const member of combat.party) {
    member.speed = 0;
    member.attackTimer = 999;
    for (const key of Object.keys(member.skillTimers)) member.skillTimers[key] = 999;
  }
}

function fixture(classId, classes = [classId]) {
  const state = createRun({ questlineId: 'dragon', seed: 777 });
  state.party = [
    state.party[0],
    ...classes.map((id, index) => makeActor(id, `test-${id}-${index}`)),
  ];
  const quest = generateQuest(state, {
    type: 'clear',
    difficulty: 1,
    index: 0,
    story: 'dragon',
    main: true,
  });
  quest.target = 99;
  state.questBoard = [quest];
  assert.equal(act(state, 'startQuest', { questId: quest.id }).ok, true);
  const combat = state.combat;
  combat.enemies = [];
  combat.projectiles = [];
  combat.zones = [];
  combat.spawnTimer = 999;
  disableParty(combat);
  combat.party.forEach((member, index) => {
    member.x = 200 + Math.min(index * 10, 40);
    member.y = 135;
  });
  return {
    state,
    combat,
    leader: combat.party[0],
    actor: combat.party.find((member) => member.classId === classId),
  };
}

function primeCapstone(setup, skillId) {
  const { state, actor } = setup;
  actor.level = 4;
  actor.skillTimers[skillId] = 0;
  tick(state, 1 / 60, new Set());
  assert.equal(actor.skillTimers[skillId], 0, `${skillId} must remain locked at level 4`);
  actor.level = 5;
  actor.skillTimers[skillId] = 0;
}

function step(setup) {
  tick(setup.state, 1 / 60, new Set());
}

test('all five companions have a described level-5 capstone and the leader is unchanged', () => {
  assert.deepEqual(COMPANION_CLASS_IDS, ['vanguard', 'mender', 'arcanist', 'ranger', 'rogue']);
  for (const classId of COMPANION_CLASS_IDS) {
    const skills = CLASS_DEFS[classId].skills;
    assert.deepEqual(skills.map((skill) => skill.unlockLevel), [1, 3, 5], classId);
    assert.equal(skills[2].id, CAPSTONES[classId]);
    assert.ok(skills[2].name.length <= 14, `${classId} capstone name should stay short`);
    assert.ok(skills[2].description.length > 60, `${classId} needs an informative tooltip`);
    assert.ok(skills.every((skill) => skill.description), `${classId} skill tooltips must be data-driven`);
    assert.ok(skills[2].cooldown > 0);
  }
  assert.equal(CLASS_DEFS.mender.skills[2].maxHeal, 20);
  for (const classId of ['arcanist', 'ranger', 'rogue']) {
    assert.ok(CLASS_DEFS[classId].skills[2].damageCap > 0);
    assert.ok(CLASS_DEFS[classId].skills[2].skillPowerCap <= 1.6);
    assert.ok(CLASS_DEFS[classId].skills[2].bossDamageMultiplier < 1);
  }
  assert.deepEqual(CLASS_DEFS.leader.skills.map((skill) => skill.id), [
    'ember_slash', 'life_aura', 'rally', 'oathguard', 'sunbolt',
  ]);
});

test('Challenge unlocks at five, taunts minions toward the vanguard, and gives bounded bastion reduction', () => {
  const setup = fixture('vanguard');
  const { state, combat, leader, actor } = setup;
  Object.assign(leader, { x: 200, y: 135 });
  Object.assign(actor, { x: 220, y: 135, armor: 0, guard: 0, ward: 0 });
  const minion = makeEnemy('minion', 190, 180);
  const second = makeEnemy('second', 210, 180);
  const boss = makeEnemy('boss', 230, 180, { kind: 'boss', hp: 500, maxHp: 500 });
  combat.enemies = [minion, second, boss];
  primeCapstone(setup, 'challenge');
  assert.equal(minion.taunt, 0);

  step(setup);
  assert.ok(actor.skillTimers.challenge > 0);
  assert.equal(minion.tauntTargetId, actor.id);
  assert.equal(second.tauntTargetId, actor.id);
  assert.equal(boss.taunt, 0, 'bosses resist Challenge');
  assert.equal(boss.tauntTargetId, null);
  assert.ok(actor.bastion > 0);

  const beforeX = minion.x;
  minion.speed = 20;
  step(setup);
  assert.ok(minion.x > beforeX, 'the taunted minion moves toward the vanguard instead of the closer leader');

  const hpBefore = actor.hp;
  combat.zones.push({ x: actor.x, y: actor.y, r: 1, t: 0.001, max: 0.001, damage: 100, hostile: true });
  step(setup);
  assert.ok(Math.abs((hpBefore - actor.hp) - 70) < 1e-8, 'Bastion reduces this hit by 30%');
  assert.equal(state.phase, 'action');
});

test('Chain Mend caps scaling, chains only through wounded living allies, and never revives or overheals', () => {
  const setup = fixture('mender', ['mender', 'vanguard', 'ranger', 'rogue']);
  const { combat, leader, actor } = setup;
  const [, mender, vanguard, ranger, rogue] = combat.party;
  Object.assign(leader, { x: 200, y: 135, maxHp: 100, hp: 54 });
  Object.assign(mender, { x: 200, y: 135, healPower: 999, skillPower: 99 });
  Object.assign(vanguard, { x: 220, y: 135, maxHp: 100, hp: 100 });
  Object.assign(ranger, { x: 240, y: 135, maxHp: 100, hp: 54 });
  Object.assign(rogue, { x: 260, y: 135, maxHp: 100, hp: 0, down: true });
  primeCapstone(setup, 'chain_mend');

  step(setup);
  assert.equal(leader.hp, 74, 'the first jump is capped at 20 HP despite huge healing stats');
  assert.equal(ranger.hp, 67, 'the second jump uses the 65% falloff and 13 HP cap');
  assert.equal(vanguard.hp, 100, 'a full ally is not overhealed');
  assert.equal(rogue.hp, 0);
  assert.equal(rogue.down, true, 'a downed ally is not revived');
  assert.equal(mender.skillTimers.chain_mend, 12);
  const effect = combat.effects.find((entry) => entry.skill === 'chain_mend');
  assert.ok(effect);
  assert.equal(effect.chain.length, 2);

  leader.hp = 54;
  ranger.hp = ranger.maxHp;
  mender.skillTimers.chain_mend = 0;
  step(setup);
  assert.equal(mender.skillTimers.chain_mend, 0, 'one wounded ally does not meet the two-ally condition');
  assert.equal(leader.hp, 54);
  assert.equal(actor.classId, 'mender');
});

test('Star Snare requires a cluster, caps damage, and gives bosses shorter weaker slows', () => {
  const setup = fixture('arcanist');
  const { combat, leader, actor } = setup;
  Object.assign(leader, { x: 180, y: 135 });
  Object.assign(actor, { x: 200, y: 135, damage: 999, skillPower: 99, crit: 0 });
  const first = makeEnemy('first', 240, 135);
  const second = makeEnemy('second', 250, 135);
  combat.enemies = [first, second];
  primeCapstone(setup, 'star_snare');

  step(setup);
  assert.equal(actor.skillTimers.star_snare, 0, 'two enemies are not a cluster');
  assert.equal(first.hp, 1000);
  assert.equal(second.hp, 1000);

  const boss = makeEnemy('boss', 240, 145, { kind: 'boss', hp: 200, maxHp: 200 });
  combat.enemies.push(boss);
  first.speed = 20;
  second.speed = 20;
  step(setup);
  assert.ok(actor.skillTimers.star_snare > 0);
  assert.equal(first.hp, 968, 'normal damage is capped at 32');
  assert.equal(second.hp, 968);
  assert.equal(boss.hp, 190, 'boss damage is also limited to 5% of max HP');
  assert.ok(first.snare > 1.9);
  assert.equal(first.snareFactor, 0.55);
  assert.ok(boss.snare > 0 && boss.snare <= 0.8);
  assert.equal(boss.snareFactor, 0.85);
  assert.ok(combat.effects.some((entry) => entry.skill === 'star_snare'));
});

test('Piercing Shot sweeps the shared line and stops at its projected range', () => {
  const setup = fixture('ranger');
  const { combat, leader, actor } = setup;
  primeCapstone(setup, 'piercing_shot');
  Object.assign(leader, { x: 130, y: 135 });
  Object.assign(actor, { x: 150, y: 135, damage: 20, skillPower: 1, crit: 0 });
  const first = makeEnemy('first', 190, 135);
  const second = makeEnemy('second', 320, 149);
  const third = makeEnemy('third', 365, 135);
  const behind = makeEnemy('behind', 140, 135);
  Object.assign(first, { hp: 200, maxHp: 200 });
  Object.assign(second, { r: 8, hp: 200, maxHp: 200 });
  Object.assign(third, { hp: 200, maxHp: 200 });
  Object.assign(behind, { hp: 200, maxHp: 200 });
  first.mark = 4;
  combat.enemies = [third, behind, second, first];

  step(setup);
  const projectile = combat.projectiles[0];
  assert.ok(projectile);
  for (let index = 0; index < 40 && projectile.life > 0; index += 1) step(setup);

  assert.deepEqual(projectile.hit, ['first', 'second']);
  assert.ok(first.hp < 200);
  assert.ok(second.hp < 200);
  assert.equal(third.hp, 200, 'a center beyond 170px must not be hit');
  assert.equal(behind.hp, 200, 'a center behind the caster must not be hit');
});

test('Piercing Shot orders simultaneous swept hits nearest first', () => {
  const setup = fixture('ranger');
  const { combat, leader, actor } = setup;
  primeCapstone(setup, 'piercing_shot');
  Object.assign(leader, { x: 130, y: 135 });
  Object.assign(actor, { x: 150, y: 135, damage: 20, skillPower: 1, crit: 0 });
  const first = makeEnemy('first', 190, 135);
  const second = makeEnemy('second', 192, 135);
  const third = makeEnemy('third', 194, 135);
  const fourth = makeEnemy('fourth', 196, 135);
  [first, second, third, fourth].forEach((enemy) => Object.assign(enemy, { hp: 200, maxHp: 200 }));
  first.mark = 4;
  combat.enemies = [fourth, third, second, first];

  step(setup);
  const projectile = combat.projectiles[0];
  assert.ok(projectile);
  projectile.vx = 3200;
  step(setup);

  assert.deepEqual(projectile.hit, ['first', 'second', 'third']);
  assert.equal(fourth.hp, 200);
});

test('Piercing Shot needs Hunter’s Mark and a line, hits at most three, and caps boss damage', () => {
  const setup = fixture('ranger');
  const { combat, leader, actor } = setup;
  Object.assign(leader, { x: 80, y: 135 });
  Object.assign(actor, { x: 100, y: 135, damage: 999, skillPower: 99, crit: 0 });
  const first = makeEnemy('first', 140, 135);
  const second = makeEnemy('second', 180, 135);
  const boss = makeEnemy('boss', 220, 135, { kind: 'boss', hp: 200, maxHp: 200 });
  const fourth = makeEnemy('fourth', 260, 135);
  const line = [first, second, boss, fourth];
  combat.enemies = [...line];
  primeCapstone(setup, 'piercing_shot');

  step(setup);
  assert.equal(actor.skillTimers.piercing_shot, 0, 'an unmarked line does not trigger the capstone');
  assert.equal(combat.projectiles.length, 0);

  first.mark = 4;
  combat.enemies = [first];
  step(setup);
  assert.equal(actor.skillTimers.piercing_shot, 0, 'a marked target without a second lined-up enemy does not trigger');
  assert.equal(combat.projectiles.length, 0);

  combat.enemies = [...line];
  step(setup);
  assert.ok(actor.skillTimers.piercing_shot > 0);
  assert.equal(combat.projectiles.length, 1);
  assert.equal(combat.projectiles[0].pierce, 3);

  for (let index = 0; index < 40 && combat.projectiles.length > 0; index += 1) step(setup);
  assert.equal(first.hp, 964, 'mark and critical multipliers cannot bypass the 36 damage cap');
  assert.equal(second.hp, 964);
  assert.equal(boss.hp, 188, 'the boss takes at most 6% of max HP from the piercing hit');
  assert.equal(fourth.hp, 1000, 'the fourth lined-up enemy is outside the three-target limit');
});

test('Piercing Shot hits exact diagonal range and width boundaries but not 0.01px beyond', () => {
  const setup = fixture('ranger');
  const { combat, leader, actor } = setup;
  primeCapstone(setup, 'piercing_shot');
  Object.assign(leader, { x: 130, y: 135 });
  Object.assign(actor, { x: 150, y: 135, damage: 20, skillPower: 1, crit: 0 });
  const angle = -0.5;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const place = (enemy, along, across) => {
    Object.assign(enemy, {
      x: actor.x + along * cos - across * sin,
      y: actor.y + along * sin + across * cos,
    });
  };
  const first = makeEnemy('first', 0, 0);
  const tangent = makeEnemy('tangent', 0, 0);
  const beyond = makeEnemy('beyond', 0, 0);
  place(first, 40, 0);
  place(tangent, 170, 14);
  place(beyond, 170.01, 0);
  Object.assign(first, { hp: 200, maxHp: 200 });
  Object.assign(tangent, { r: 8, hp: 200, maxHp: 200 });
  Object.assign(beyond, { hp: 200, maxHp: 200 });
  first.mark = 4;
  combat.enemies = [beyond, tangent, first];

  step(setup);
  const projectile = combat.projectiles[0];
  assert.ok(projectile);
  for (let index = 0; index < 40 && projectile.life > 0; index += 1) step(setup);

  assert.deepEqual(projectile.hit, ['first', 'tangent']);
  assert.ok(first.hp < 200);
  assert.ok(tangent.hp < 200, 'an exact diagonal range and width boundary still hits');
  assert.equal(beyond.hp, 200, 'a center 0.01px beyond the 170px range must not be hit');
});

test('Knife Fan waits for three surrounders, caps each hit, and grants brief invulnerability', () => {
  const setup = fixture('rogue');
  const { combat, leader, actor } = setup;
  Object.assign(leader, { x: 180, y: 135 });
  Object.assign(actor, { x: 200, y: 135, damage: 999, skillPower: 99, crit: 0 });
  const first = makeEnemy('first', 220, 135);
  const second = makeEnemy('second', 200, 155);
  combat.enemies = [first, second];
  primeCapstone(setup, 'knife_fan');

  step(setup);
  assert.equal(actor.skillTimers.knife_fan, 0, 'two enemies do not surround the rogue');
  assert.equal(actor.invulnerability, 0);

  const boss = makeEnemy('boss', 180, 155, { kind: 'boss', hp: 200, maxHp: 200 });
  combat.enemies.push(boss);
  step(setup);
  assert.ok(actor.skillTimers.knife_fan > 0);
  assert.equal(first.hp, 970, 'each normal target takes at most 30 damage');
  assert.equal(second.hp, 970);
  assert.equal(boss.hp, 190, 'the boss takes at most 5% of max HP');
  assert.ok(actor.invulnerability > 0);
  assert.ok(combat.effects.some((entry) => entry.skill === 'knife_fan'));
});
