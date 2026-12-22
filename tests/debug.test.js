import test from 'node:test';
import assert from 'node:assert/strict';

import { createRun, act, tick } from '../src/game/engine.js';
import { generateQuest } from '../src/game/generator.js';
import {
  characterQuestXp,
  fameTierFor,
  mainQuestsRequired,
  playerQuestXp,
} from '../src/game/config.js';
import { DEBUG_FAME_GRANT, DEBUG_GOLD_GRANT } from '../src/game/debug.js';

function makeRun(options) {
  return createRun({ questlineId: 'dragon', ...options });
}

function debug(state, command, payload = {}) {
  return act(state, 'debug', { command, ...payload });
}

function startQuest(state, options = {}) {
  const { target, duration, ...generatorOptions } = options;
  const quest = generateQuest(state, {
    type: 'clear',
    difficulty: 1,
    index: state.questIndex,
    main: true,
    story: state.story,
    ...generatorOptions,
  });
  if (target !== undefined) quest.target = target;
  if (duration !== undefined) quest.duration = duration;
  state.questBoard = [quest];
  assert.equal(act(state, 'startQuest', { questId: quest.id }).ok, true);
  return quest;
}

function quietCombat(state) {
  const combat = state.combat;
  combat.spawnTimer = 999;
  combat.projectiles = [];
  combat.zones = [];
  for (const member of combat.party) {
    member.attackTimer = 999;
    for (const key of Object.keys(member.skillTimers)) member.skillTimers[key] = 999;
  }
  for (const enemy of combat.enemies) {
    enemy.speed = 0;
    enemy.damage = 0;
    enemy.attackTimer = 999;
    enemy.cooldowns.zone = 999;
    enemy.cooldowns.volley = 999;
    enemy.cooldowns.charge = 999;
    enemy.cooldowns.windup = 0;
    enemy.cooldowns.chargeTime = 0;
  }
  return combat;
}

function hostileProjectile(leader) {
  return {
    x: leader.x,
    y: leader.y,
    vx: 0,
    vy: 0,
    r: 20,
    damage: 50,
    hostile: true,
    life: 1,
    color: '#ffffff',
    kind: 'debug_test_shot',
  };
}

test('debug mode defaults off, validates commands, and resets on a valid new run', () => {
  const state = makeRun({ seed: 1 });
  const reference = state;
  assert.deepEqual(state.debug, { leaderAI: false, invulnerable: false });
  assert.equal(debug(state, 'notACommand').ok, false);
  assert.equal(debug(state, 'leaderAI', { enabled: true }).ok, true);
  assert.equal(debug(state, 'invulnerable', { enabled: true }).ok, true);
  assert.deepEqual(state.debug, { leaderAI: true, invulnerable: true });
  assert.equal(act(state, 'newRun', { questlineId: 'necromancer', seed: 1 }).ok, true);
  assert.equal(state, reference);
  assert.equal(state.story, 'necromancer');
  assert.deepEqual(state.debug, { leaderAI: false, invulnerable: false });
});

test('debug gold uses the shared grant, preserves RNG and IDs, and is guild-only', () => {
  const state = makeRun({ seed: 2 });
  const rngState = state.rng.state;
  const nextId = state.nextId;
  assert.equal(debug(state, 'addGold').ok, true);
  assert.equal(state.gold, 60 + DEBUG_GOLD_GRANT);
  assert.equal(state.rng.state, rngState);
  assert.equal(state.nextId, nextId);

  startQuest(state);
  const gold = state.gold;
  assert.equal(debug(state, 'addGold').ok, false);
  assert.equal(state.gold, gold);
});

test('debug fame advances tiers in the guild without rerolling offers or changing rewards', () => {
  const state = makeRun({ seed: 7 });
  const before = structuredClone(state);
  assert.ok(debug(state, 'addFame').ok);
  assert.equal(state.fame, before.fame + DEBUG_FAME_GRANT);
  assert.equal(fameTierFor(state.fame), 2);
  for (const key of ['rng', 'nextId', 'shop', 'questBoard', 'hireOffers', 'gold']) {
    assert.deepEqual(state[key], before[key]);
  }
  const quest = startQuest(state);
  const fame = state.fame;
  assert.equal(debug(state, 'addFame').ok, false);
  assert.equal(state.fame, fame);
  assert.ok(debug(state, 'completeQuest').ok);
  assert.equal(debug(state, 'addFame').ok, false);
  assert.equal(state.fame, fame + quest.reward.fame);
  assert.ok(act(state, 'newRun', { questlineId: 'dragon', seed: 7 }).ok);
  assert.equal(state.fame, 0);
  assert.equal(state.mainProgress, 0);
  assert.equal(state.peril, 0);
});

test('combat debug commands are rejected outside an active quest', () => {
  const state = makeRun({ seed: 3 });
  for (const command of ['reviveParty', 'downLeader', 'defeatEnemies', 'completeQuest']) {
    assert.equal(debug(state, command).ok, false, command);
  }
});

test('leader AI overrides manual movement only when enabled and consumes no RNG', () => {
  const manual = makeRun({ seed: 4 });
  startQuest(manual);
  const manualCombat = quietCombat(manual);
  manualCombat.enemies = [];
  const manualLeader = manualCombat.party[0];
  manualLeader.speed = 100;
  manualLeader.x = 240;
  manualLeader.y = 170;
  tick(manual, 0.05, new Set(['KeyD']));
  assert.ok(manualLeader.x > 240);

  const automated = makeRun({ seed: 4 });
  startQuest(automated);
  const combat = quietCombat(automated);
  combat.enemies = [];
  const leader = combat.party[0];
  leader.speed = 100;
  leader.x = 240;
  leader.y = 170;
  assert.equal(debug(automated, 'leaderAI', { enabled: true }).ok, true);
  const rngState = automated.rng.state;
  const nextId = automated.nextId;
  tick(automated, 0.05, new Set(['KeyD']));
  assert.equal(leader.x, 240, 'manual KeyD must be overridden');
  assert.ok(leader.y < 170, 'AI moves toward the arena center');
  assert.equal(automated.rng.state, rngState);
  assert.equal(automated.nextId, nextId);
});

test('leader AI triggers the ordinary defensive dash near an enemy', () => {
  const state = makeRun({ seed: 5 });
  startQuest(state);
  const combat = quietCombat(state);
  const leader = combat.party[0];
  const enemy = combat.enemies[0];
  combat.enemies = [enemy];
  enemy.x = leader.x + 20;
  enemy.y = leader.y;
  assert.equal(debug(state, 'leaderAI', { enabled: true }).ok, true);
  tick(state, 1 / 60, new Set());
  assert.ok(combat.dashCooldown > 0 || combat.dashTime > 0);
});

test('leader AI collects initial and delayed relics without keyboard input', () => {
  const state = makeRun({ seed: 6 });
  const quest = startQuest(state, { type: 'collect', target: 2 });
  const combat = quietCombat(state);
  combat.enemies = [];
  combat.party[0].speed = 120;
  combat.party[1].speed = 0;
  assert.equal(debug(state, 'leaderAI', { enabled: true }).ok, true);

  let steps = 0;
  while (state.phase === 'action' && steps < 3000) {
    tick(state, 1 / 60, new Set());
    steps += 1;
  }
  assert.equal(state.phase, 'result', `AI relic run timed out after ${steps} steps`);
  assert.equal(combat.collected, quest.target);
  assert.equal(combat.relics.length, 0);
});

test('debug invulnerability blocks party damage only while enabled', () => {
  const state = makeRun({ seed: 7 });
  startQuest(state);
  const combat = quietCombat(state);
  combat.enemies = [];
  const leader = combat.party[0];
  const maxHp = leader.hp;
  assert.equal(debug(state, 'invulnerable', { enabled: true }).ok, true);
  combat.projectiles = [hostileProjectile(leader)];
  tick(state, 1 / 60, new Set());
  assert.equal(leader.hp, maxHp);

  assert.equal(debug(state, 'invulnerable', { enabled: false }).ok, true);
  combat.projectiles = [hostileProjectile(leader)];
  tick(state, 1 / 60, new Set());
  assert.ok(leader.hp < maxHp);
});

test('down-leader and revive controls preserve whole-party wipe rules', () => {
  const state = makeRun({ seed: 8 });
  startQuest(state);
  const combat = quietCombat(state);
  combat.enemies = [];
  assert.equal(debug(state, 'downLeader').ok, true);
  assert.equal(combat.party[0].down, true);
  assert.equal(combat.leaderDown, true);
  tick(state, 1 / 60, new Set());
  assert.equal(state.phase, 'action', 'a living companion continues the quest');

  assert.equal(debug(state, 'reviveParty').ok, true);
  assert.ok(combat.party.every((member) => !member.down && member.hp === member.maxHp));
  assert.equal(combat.leaderDown, false);

  const solo = makeRun({ seed: 9 });
  solo.party = [solo.party[0]];
  startQuest(solo);
  quietCombat(solo).enemies = [];
  assert.equal(debug(solo, 'downLeader').ok, true);
  tick(solo, 1 / 60, new Set());
  assert.equal(solo.phase, 'defeat');
});

test('defeat-enemies uses normal kills and the boss victory path', () => {
  const state = makeRun({ seed: 10 });
  const quest = startQuest(state, { finalBoss: true });
  const combat = quietCombat(state);
  const living = combat.enemies.filter((enemy) => enemy.hp > 0).length;
  const goldBefore = state.gold;
  assert.equal(debug(state, 'defeatEnemies').ok, true);
  assert.equal(combat.kills, living);
  assert.ok(combat.enemies.every((enemy) => enemy.hp === 0));
  assert.equal(combat.objectiveProgress, 1);
  assert.equal(state.phase, 'action');

  tick(state, 1 / 60, new Set());
  assert.equal(state.phase, 'victory');
  assert.equal(state.lastReward.gold, quest.reward.gold);
  assert.equal(state.gold, goldBefore + quest.reward.gold);
});

test('complete-quest debug action pays exact main rewards and XP once for every objective', () => {
  for (const [index, type] of ['clear', 'collect', 'survive', 'boss'].entries()) {
    const state = makeRun({ seed: 20 + index });
    const finalBoss = type === 'boss';
    const quest = startQuest(state, finalBoss
      ? { finalBoss: true, main: true, story: state.story }
      : { type, main: true, story: state.story });
    quietCombat(state);
    const goldBefore = state.gold;
    const fameBefore = state.fame;
    const playerXpBefore = state.playerXp;
    const actorXpBefore = state.party.map((actor) => actor.xp);
    const questIndexBefore = state.questIndex;
    const mainProgressBefore = state.mainProgress;
    const perilBefore = state.peril;
    const expectedPlayerXp = playerQuestXp(quest.difficulty, finalBoss);
    const expectedCharacterXp = characterQuestXp(quest.difficulty, finalBoss);

    assert.equal(debug(state, 'completeQuest').ok, true, type);
    assert.equal(state.phase, finalBoss ? 'victory' : 'result', type);
    assert.equal(state.lastReward.gold, quest.reward.gold, type);
    assert.equal(state.lastReward.fame, quest.reward.fame, type);
    assert.equal(state.gold, goldBefore + quest.reward.gold, type);
    assert.equal(state.fame, fameBefore + quest.reward.fame, type);
    assert.equal(state.lastReward.xp, expectedPlayerXp, type);
    assert.equal(state.lastReward.characterXp, expectedCharacterXp, type);
    assert.equal(state.playerXp, playerXpBefore + expectedPlayerXp, type);
    state.party.forEach((actor, actorIndex) => {
      assert.equal(actor.xp, actorXpBefore[actorIndex] + expectedCharacterXp, `${type} actor ${actorIndex}`);
    });

    if (finalBoss) {
      assert.equal(state.lastReward.contractKind, 'boss', type);
      assert.equal(state.questIndex, questIndexBefore, type);
      assert.equal(state.mainProgress, mainProgressBefore, type);
      assert.equal(state.peril, perilBefore, type);
    } else {
      assert.equal(state.lastReward.contractKind, 'main', type);
      assert.equal(state.questIndex, questIndexBefore + 1, type);
      assert.equal(state.mainProgress, mainProgressBefore + 1, type);
      assert.equal(state.peril, perilBefore, type);
      assert.equal(state.lastReward.perilDelta, 0, type);
      assert.equal(state.lastReward.requiredMain, mainQuestsRequired(state), type);
    }

    const paid = {
      gold: state.gold,
      fame: state.fame,
      playerXp: state.playerXp,
      actorXp: state.party.map((actor) => actor.xp),
      questIndex: state.questIndex,
      mainProgress: state.mainProgress,
      peril: state.peril,
    };
    assert.equal(debug(state, 'completeQuest').ok, false, `${type} repeated completion`);
    assert.equal(state.gold, paid.gold, type);
    assert.equal(state.fame, paid.fame, type);
    assert.equal(state.playerXp, paid.playerXp, type);
    assert.deepEqual(state.party.map((actor) => actor.xp), paid.actorXp, type);
    assert.equal(state.questIndex, paid.questIndex, type);
    assert.equal(state.mainProgress, paid.mainProgress, type);
    assert.equal(state.peril, paid.peril, type);
  }
});

test('complete-quest debug side contracts pay normal rewards and XP once, add Peril, and preserve main progress', () => {
  const state = makeRun({ seed: 30, questlineId: 'dragon' });
  state.mainProgress = 2;
  state.questIndex = 4;
  state.peril = 2;
  const quest = startQuest(state, { type: 'clear', main: false, story: 'cult' });
  quietCombat(state);
  const goldBefore = state.gold;
  const fameBefore = state.fame;
  const playerXpBefore = state.playerXp;
  const actorXpBefore = state.party.map((actor) => actor.xp);
  const expectedPlayerXp = playerQuestXp(quest.difficulty, false);
  const expectedCharacterXp = characterQuestXp(quest.difficulty, false);

  assert.equal(quest.main, false);
  assert.equal(debug(state, 'completeQuest').ok, true);
  assert.equal(state.phase, 'result');
  assert.equal(state.lastReward.contractKind, 'side');
  assert.equal(state.lastReward.gold, quest.reward.gold);
  assert.equal(state.lastReward.fame, quest.reward.fame);
  assert.equal(state.gold, goldBefore + quest.reward.gold);
  assert.equal(state.fame, fameBefore + quest.reward.fame);
  assert.equal(state.playerXp, playerXpBefore + expectedPlayerXp);
  state.party.forEach((actor, index) => {
    assert.equal(actor.xp, actorXpBefore[index] + expectedCharacterXp);
  });
  assert.equal(state.questIndex, 5);
  assert.equal(state.mainProgress, 2);
  assert.equal(state.peril, 3);
  assert.equal(state.lastReward.mainProgressBefore, 2);
  assert.equal(state.lastReward.mainProgressAfter, 2);
  assert.equal(state.lastReward.perilBefore, 2);
  assert.equal(state.lastReward.perilAfter, 3);
  assert.equal(state.lastReward.perilDelta, 1);

  const paid = {
    gold: state.gold,
    fame: state.fame,
    playerXp: state.playerXp,
    actorXp: state.party.map((actor) => actor.xp),
    questIndex: state.questIndex,
    mainProgress: state.mainProgress,
    peril: state.peril,
  };
  assert.equal(debug(state, 'completeQuest').ok, false);
  assert.equal(state.gold, paid.gold);
  assert.equal(state.fame, paid.fame);
  assert.equal(state.playerXp, paid.playerXp);
  assert.deepEqual(state.party.map((actor) => actor.xp), paid.actorXp);
  assert.equal(state.questIndex, paid.questIndex);
  assert.equal(state.mainProgress, paid.mainProgress);
  assert.equal(state.peril, paid.peril);
});

test('leader AI completes a live main clear quest without keyboard input', () => {
  const state = makeRun({ seed: 4 });
  const quest = state.questBoard[0];
  assert.equal(quest.type, 'clear');
  assert.equal(quest.main, true);
  assert.equal(act(state, 'startQuest', { questId: quest.id }).ok, true);
  assert.equal(debug(state, 'leaderAI', { enabled: true }).ok, true);

  let steps = 0;
  while (state.phase === 'action' && steps < 18000) {
    tick(state, 1 / 60, new Set());
    steps += 1;
  }
  assert.equal(state.phase, 'result', `AI clear run ended in ${state.phase} after ${steps} steps`);
  assert.ok(state.combat.kills >= quest.target);
  assert.equal(state.lastReward.gold, quest.reward.gold);
  assert.equal(state.lastReward.contractKind, 'main');
  assert.equal(state.mainProgress, 1);
  assert.equal(state.peril, 0);
});
