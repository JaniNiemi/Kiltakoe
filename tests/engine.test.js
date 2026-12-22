import test from 'node:test';
import assert from 'node:assert/strict';

import { createRun, act, tick, getPartyCap, getActorStats } from '../src/game/engine.js';
import { generateAdventurer, generateItem, generateQuest, selectQuestScene } from '../src/game/generator.js';
import { BOSS_SCENE_IDS, RUN, dojoCost, rerollCost } from '../src/game/config.js';

function makeRun(seed = 123) {
  return createRun({ seed });
}

function withExactReward(quest, goldVariance, fameVariance) {
  quest.reward.goldVariance = goldVariance;
  quest.reward.fameVariance = fameVariance;
  quest.reward.gold = quest.reward.baseGold + goldVariance;
  quest.reward.fame = quest.reward.baseFame + fameVariance;
  return quest;
}

function assertExactPayout(state, quest, goldBefore, fameBefore) {
  assert.equal(state.lastReward.gold, quest.reward.gold);
  assert.equal(state.lastReward.fame, quest.reward.fame);
  assert.equal(state.lastReward.baseGold, quest.reward.baseGold);
  assert.equal(state.lastReward.baseFame, quest.reward.baseFame);
  assert.equal(state.lastReward.goldVariance, quest.reward.goldVariance);
  assert.equal(state.lastReward.fameVariance, quest.reward.fameVariance);
  assert.equal(state.lastReward.gold, state.lastReward.baseGold + state.lastReward.goldVariance);
  assert.equal(state.lastReward.fame, state.lastReward.baseFame + state.lastReward.fameVariance);
  assert.equal(state.gold, goldBefore + quest.reward.gold);
  assert.equal(state.fame, fameBefore + quest.reward.fame);
}

test('a new run starts in the guild with the approved resources and generated offers', () => {
  const state = makeRun();
  assert.equal(state.phase, 'guild');
  assert.equal(state.gold, 60);
  assert.equal(state.fame, 0);
  assert.equal(state.playerLevel, 1);
  assert.equal(state.party.length, 2);
  assert.equal(getPartyCap(state), 2);
  assert.equal(state.party[0].classId, 'leader');
  assert.ok(state.questsBeforeBoss >= 5 && state.questsBeforeBoss <= 8);
  assert.ok(state.questBoard.length === 2 || state.questBoard.length === 3);
  assert.equal(state.hireOffers.length, 3);
  assert.equal(state.shop.length, 4);
  assert.equal(Object.keys(state.party[0].equipment).length, 8);
});

test('New Game initializes the menu state with one complete fresh run', () => {
  const state = { phase: 'menu' };
  assert.ok(act(state, 'newRun').ok);
  const expected = createRun({ seed: state.seed });
  assert.deepEqual(state, { ...expected, revision: 1, message: state.message });
});

test('board and shop rerolls share an escalating hub price', () => {
  const state = makeRun(456);
  const firstCost = rerollCost(state.rerolls);
  const first = act(state, 'rerollBoard', {});
  assert.equal(first.ok, true);
  assert.equal(state.gold, 60 - firstCost);
  assert.equal(state.rerolls, 1);
  const secondCost = rerollCost(state.rerolls);
  const second = act(state, 'rerollShop', {});
  assert.equal(second.ok, true);
  assert.equal(secondCost, 20);
  assert.equal(state.gold, 60 - firstCost - secondCost);
  assert.equal(state.rerolls, 2);
});

test('an emptied shop can be rerolled for fresh stock', () => {
  const state = makeRun(457);
  state.shop = [];
  const result = act(state, 'rerollShop', {});
  assert.equal(result.ok, true);
  assert.equal(state.shop.length, 4);
  assert.equal(state.gold, 60 - rerollCost(0));
  assert.equal(state.rerolls, 1);
});

test('the final boss contract cannot be rerolled into farmable normal quests', () => {
  const state = makeRun(458);
  state.phase = 'result';
  state.questIndex = state.questsBeforeBoss;
  assert.equal(act(state, 'continue', {}).ok, true);
  assert.equal(state.questBoard[0].finalBoss, true);
  const board = state.questBoard;
  const gold = state.gold;
  const rerolls = state.rerolls;
  const result = act(state, 'rerollBoard', {});
  assert.equal(result.ok, false);
  assert.match(result.message, /final boss/i);
  assert.equal(state.questBoard, board);
  assert.equal(state.gold, gold);
  assert.equal(state.rerolls, rerolls);
});

test('dismissal and hiring respect the leader and party cap', () => {
  const state = makeRun(789);
  state.gold = 999;
  const leader = state.party[0];
  const companion = state.party[1];
  assert.equal(act(state, 'hire', { offerId: state.hireOffers[0].id }).ok, false);
  assert.equal(act(state, 'dismiss', { actorId: leader.id }).ok, false);
  assert.equal(act(state, 'dismiss', { actorId: companion.id }).ok, true);
  assert.equal(state.party.length, 1);
  const offer = state.hireOffers[0];
  assert.equal(act(state, 'hire', { offerId: offer.id }).ok, true);
  assert.equal(state.party.length, 2);
  assert.equal(state.party.some((actor) => actor.id === offer.id), true);
});

test('class-restricted weapons can be bought speculatively but only equipped by a compatible adventurer', () => {
  const state = makeRun(101112);
  state.gold = 999;
  const staff = generateItem(state, { forceStaff: true, playerLevel: 2, tier: 2 });
  state.shop.push(staff);
  assert.equal(act(state, 'buy', { itemId: staff.id }).ok, true);
  assert.equal(state.inventory.some((item) => item.id === staff.id), true);
  const leader = state.party[0];
  assert.equal(act(state, 'equip', { actorId: leader.id, itemId: staff.id, slotId: 'weapon' }).ok, false);
  const arcanist = generateAdventurer(state, { classId: 'arcanist', level: 2, tier: 1 });
  state.party.push(arcanist);
  state.partyCap = 3;
  assert.equal(act(state, 'equip', { actorId: arcanist.id, itemId: staff.id, slotId: 'weapon' }).ok, true);
  assert.equal(arcanist.equipment.weapon.id, staff.id);
  assert.equal(state.inventory.some((item) => item.id === staff.id), false);
  assert.ok(getActorStats(arcanist).skillPower > 1);
});

test('dojo training charges gold and enforces the character level cap', () => {
  const state = makeRun(131415);
  state.gold = 999;
  const actor = state.party[1];
  const before = state.gold;
  assert.equal(act(state, 'train', { actorId: actor.id }).ok, true);
  assert.equal(actor.level, 2);
  assert.equal(state.gold, before - dojoCost(1));
  actor.level = 5;
  assert.equal(act(state, 'train', { actorId: actor.id }).ok, false);
});

test('action mode moves the leader and triggers only the defensive dash input', () => {
  const state = makeRun(161718);
  const quest = state.questBoard[0];
  assert.equal(act(state, 'selectQuest', { questId: quest.id }).ok, true);
  assert.equal(act(state, 'startQuest', { questId: quest.id }).ok, true);
  assert.equal(state.phase, 'action');
  const leader = state.combat.party.find((actor) => actor.classId === 'leader');
  const startX = leader.x;
  tick(state, 1 / 60, new Set(['KeyD']));
  assert.notEqual(leader.x, startX);
  tick(state, 1 / 60, new Set(['Space']));
  assert.ok(state.combat.dashCooldown > 0 || state.combat.dashTime > 0);
});

test('newRun resets the existing state object for Vue reactivity', () => {
  const state = makeRun(192021);
  const reference = state;
  state.gold = 0;
  state.questIndex = 4;
  assert.equal(act(state, 'newRun', {}).ok, true);
  assert.equal(state, reference);
  assert.equal(state.phase, 'guild');
  assert.equal(state.gold, 60);
  assert.equal(state.questIndex, 0);
  assert.equal(state.party.length, 2);
});

test('equipment requirements use party level rather than character level', () => {
  const state = makeRun(222324);
  state.gold = 999;
  const actor = state.party[1];
  actor.level = 1;
  const boots = generateItem(state, { slot: 'boots', levelRequirement: 3, classRestriction: 'any', playerLevel: 3 });
  state.inventory.push(boots);
  state.playerLevel = 3;
  assert.equal(act(state, 'equip', { actorId: actor.id, itemId: boots.id, slotId: 'boots' }).ok, true);
  const chest = generateItem(state, { slot: 'chest', levelRequirement: 3, classRestriction: 'any', playerLevel: 3 });
  state.inventory.push(chest);
  state.playerLevel = 1;
  assert.equal(act(state, 'equip', { actorId: actor.id, itemId: chest.id, slotId: 'chest' }).ok, false);
});

test('quest completion pays exact offer rewards once and shapes story after the first two quests', () => {
  const state = makeRun(252627);
  const first = withExactReward(generateQuest(state, { type: 'clear', index: 0, difficulty: 1, story: 'dragon' }), -4, 1);
  assert.equal(first.target, 10);
  assert.match(first.description, /Target: 10\./);
  state.questBoard = [first];
  let goldBefore = state.gold;
  let fameBefore = state.fame;
  assert.equal(act(state, 'startQuest', { questId: first.id }).ok, true);
  state.combat.kills = first.target;
  state.combat.enemies = [];
  tick(state, 1 / 60, new Set());
  assert.equal(state.phase, 'result');
  assert.equal(state.combat.objectiveProgress, first.target);
  assert.equal(state.questIndex, 1);
  assert.equal(state.storyWeights.dragon, 1);
  assert.equal(typeof state.lastReward.playerLevel, 'number');
  assert.equal(typeof state.lastReward.playerLevelBefore, 'number');
  assertExactPayout(state, first, goldBefore, fameBefore);

  const paidGold = state.gold;
  const paidFame = state.fame;
  tick(state, 1 / 60, new Set());
  assert.equal(state.gold, paidGold);
  assert.equal(state.fame, paidFame);
  assert.equal(act(state, 'continue', {}).ok, true);
  assert.equal(state.gold, paidGold);
  assert.equal(state.fame, paidFame);

  const second = withExactReward(generateQuest(state, { type: 'clear', index: 1, difficulty: 1, story: 'necromancer' }), 4, -1);
  state.questBoard = [second];
  goldBefore = state.gold;
  fameBefore = state.fame;
  assert.equal(act(state, 'startQuest', { questId: second.id }).ok, true);
  state.combat.kills = second.target;
  state.combat.enemies = [];
  tick(state, 1 / 60, new Set());
  assert.equal(state.phase, 'result');
  assertExactPayout(state, second, goldBefore, fameBefore);
  assert.equal(state.storyRevealed, true);
  assert.ok(['dragon', 'necromancer', 'cult'].includes(state.story));
  assert.equal(Object.values(state.storyWeights).reduce((sum, value) => sum + value, 0), 2);
});

test('older reward fixtures use only the deterministic reader base fallback', () => {
  const state = makeRun(252628);
  const quest = generateQuest(state, { type: 'clear', index: 0, difficulty: 1, story: 'dragon' });
  for (const key of ['gold', 'fame', 'goldVariance', 'fameVariance']) delete quest.reward[key];
  state.questBoard = [quest];
  const goldBefore = state.gold;
  const fameBefore = state.fame;
  assert.equal(act(state, 'startQuest', { questId: quest.id }).ok, true);
  state.combat.kills = quest.target;
  state.combat.enemies = [];
  tick(state, 1 / 60, new Set());

  assert.equal(state.phase, 'result');
  assert.equal(state.lastReward.gold, quest.reward.baseGold);
  assert.equal(state.lastReward.fame, quest.reward.baseFame);
  assert.equal(state.lastReward.goldVariance, 0);
  assert.equal(state.lastReward.fameVariance, 0);
  assert.equal(state.gold, goldBefore + quest.reward.baseGold);
  assert.equal(state.fame, fameBefore + quest.reward.baseFame);
});

test('the additional final boss pays its exact stored reward once and leads to victory', () => {
  const state = makeRun(282930);
  state.questsBeforeBoss = 1;
  const normal = withExactReward(generateQuest(state, { type: 'clear', index: 0, difficulty: 1, story: 'cult' }), -2, 1);
  state.questBoard = [normal];
  let goldBefore = state.gold;
  let fameBefore = state.fame;
  act(state, 'startQuest', { questId: normal.id });
  state.combat.kills = normal.target;
  state.combat.enemies = [];
  tick(state, 1 / 60, new Set());
  assertExactPayout(state, normal, goldBefore, fameBefore);

  assert.equal(act(state, 'continue', {}).ok, true);
  assert.equal(state.questBoard.length, 1);
  assert.equal(state.questBoard[0].finalBoss, true);
  const boss = withExactReward(state.questBoard[0], -3, 2);
  goldBefore = state.gold;
  fameBefore = state.fame;
  act(state, 'startQuest', { questId: boss.id });
  assert.equal(state.activeQuest.sceneId, BOSS_SCENE_IDS[boss.story]);
  assert.equal(state.combat.sceneId, BOSS_SCENE_IDS[boss.story]);
  state.combat.objectiveProgress = 1;
  state.combat.enemies = [];
  tick(state, 1 / 60, new Set());
  assert.equal(state.phase, 'victory');
  assert.equal(state.lastReward.finalBoss, true);
  assertExactPayout(state, boss, goldBefore, fameBefore);

  const paidGold = state.gold;
  const paidFame = state.fame;
  tick(state, 1 / 60, new Set());
  assert.equal(state.gold, paidGold);
  assert.equal(state.fame, paidFame);
});

test('startQuest assigns one stable scene while selection preserves gameplay RNG and exact rewards', () => {
  const state = makeRun(741852);
  const quest = withExactReward(generateQuest(state, { type: 'collect', difficulty: 2, index: 0, story: 'necromancer' }), -1, 1);
  state.questBoard = [quest];
  const expectedScene = selectQuestScene(state, quest);
  const rngState = state.rng.state;
  const nextId = state.nextId;
  const rewardSnapshot = JSON.stringify(quest.reward);
  assert.equal(selectQuestScene(state, quest), expectedScene);
  assert.equal(state.rng.state, rngState);
  assert.equal(state.nextId, nextId);

  assert.equal(act(state, 'startQuest', { questId: quest.id }).ok, true);
  assert.equal(state.activeQuest.sceneId, expectedScene);
  assert.equal(state.combat.sceneId, expectedScene);
  assert.equal(state.combat.quest.sceneId, expectedScene);
  assert.equal(JSON.stringify(state.activeQuest.reward), rewardSnapshot);

  state.story = 'dragon';
  state.storyRevealed = true;
  tick(state, 1 / 60, new Set());
  assert.equal(state.activeQuest.sceneId, expectedScene);
  assert.equal(state.combat.sceneId, expectedScene);
  assert.equal(JSON.stringify(state.activeQuest.reward), rewardSnapshot);

  const goldBefore = state.gold;
  const fameBefore = state.fame;
  state.combat.collected = quest.target;
  state.combat.relics = [];
  state.combat.enemies = [];
  tick(state, 1 / 60, new Set());
  assert.equal(state.phase, 'result');
  assert.equal(state.activeQuest.sceneId, expectedScene);
  assert.equal(state.combat.sceneId, expectedScene);
  assertExactPayout(state, state.activeQuest, goldBefore, fameBefore);
  assert.equal(JSON.stringify(state.activeQuest.reward), rewardSnapshot);

  assert.equal(act(state, 'continue', {}).ok, true);
  assert.equal(state.activeQuest, null);
  assert.equal(state.combat, null);
  assert.equal(act(state, 'newRun', {}).ok, true);
  assert.equal(state.phase, 'guild');
  assert.equal(state.activeQuest, null);
  assert.equal(state.combat, null);
  assert.ok(state.questBoard.every((offer) => offer.sceneId === undefined));
});

test('collect quests hide queued relics without changing the original RNG or enemy spawn sequence', () => {
  const state = makeRun(990077);
  const quest = generateQuest(state, { type: 'collect', difficulty: 1, index: 0, story: 'dragon' });
  quest.target = 3;
  state.questBoard = [quest];
  assert.equal(state.rng.state, 413249478);
  assert.equal(state.nextId, 12);
  assert.equal(act(state, 'startQuest', { questId: quest.id }).ok, true);

  const expectedPositions = [
    { x: 59.49312332458794, y: 217.36712634190917 },
    { x: 429.2007127162069, y: 147.3286029836163 },
    { x: 244.75484318472445, y: 58.002837324514985 },
  ];
  const combat = state.combat;
  assert.equal(combat.relics.length, 1);
  assert.deepEqual(combat.relics, [expectedPositions[0]]);
  assert.deepEqual(combat.relicQueue, expectedPositions.slice(1));
  assert.deepEqual([...combat.relics, ...combat.relicQueue], expectedPositions);
  assert.equal(combat.relicRespawnTimer, 0);
  assert.equal(combat.collected, 0);

  const enemySummary = combat.enemies.map(({ id, kind, variant, x, y, hp, maxHp, attackTimer }) => ({
    id, kind, variant, x, y, hp, maxHp, attackTimer,
  }));
  assert.deepEqual(enemySummary, [
    { id: 'enemy-15', kind: 'brute', variant: 'dragon', x: 389.3074746290222, y: 248, hp: 82, maxHp: 82, attackTimer: 0.42652810700237753 },
    { id: 'enemy-16', kind: 'grunt', variant: 'dragon', x: 22, y: 155.96199816651642, hp: 34, maxHp: 34, attackTimer: 0.1994457579916343 },
    { id: 'enemy-17', kind: 'shooter', variant: 'dragon', x: 76.72227784246206, y: 248, hp: 28, maxHp: 28, attackTimer: 0.37758183523546907 },
  ]);
  assert.equal(state.rng.state, 1954913079);
  assert.equal(state.nextId, 17);
});

test('level-unlocked class skills trigger automatically during combat', () => {
  const state = makeRun(313233);
  state.party[0].level = 3;
  const quest = generateQuest(state, { type: 'clear', index: 0, difficulty: 1, story: 'dragon' });
  state.questBoard = [quest];
  act(state, 'startQuest', { questId: quest.id });
  const leader = state.combat.party[0];
  const enemy = state.combat.enemies[0];
  enemy.x = leader.x + 8;
  enemy.y = leader.y;
  tick(state, 1 / 60, new Set());
  assert.ok(leader.skillTimers.ember_slash > 0 || state.combat.effects.some((effect) => effect.skill === 'ember_slash'));
});

test('selling inventory gear frees space, pays once, and excludes equipped items', () => {
  const state = makeRun(414243);
  state.gold = 0;
  state.inventory = Array.from({ length: RUN.INVENTORY_LIMIT }, () => generateItem(state, {
    slot: 'boots',
    levelRequirement: 1,
    classRestriction: 'any',
    playerLevel: 1,
  }));
  const item = state.inventory[0];
  item.price = 100;
  assert.equal(state.inventory.length, RUN.INVENTORY_LIMIT);

  const first = act(state, 'sell', { itemId: item.id });
  assert.equal(first.ok, true);
  assert.equal(first.message, `Sold ${item.name} for 40 gold.`);
  assert.equal(state.inventory.length, RUN.INVENTORY_LIMIT - 1);
  assert.equal(state.gold, 40);
  assert.equal(state.inventory.some((entry) => entry.id === item.id), false);

  const second = act(state, 'sell', { itemId: item.id });
  assert.equal(second.ok, false);
  assert.match(second.message, /not in inventory/);
  assert.equal(state.gold, 40);
  assert.equal(state.inventory.length, RUN.INVENTORY_LIMIT - 1);

  const replacement = generateItem(state, { slot: 'boots', levelRequirement: 1, classRestriction: 'any', playerLevel: 1 });
  replacement.price = 10;
  state.shop = [replacement];
  assert.equal(act(state, 'buy', { itemId: replacement.id }).ok, true);
  assert.equal(state.inventory.length, RUN.INVENTORY_LIMIT);
  assert.equal(state.gold, 30);

  const actor = state.party[1];
  assert.equal(act(state, 'equip', { actorId: actor.id, itemId: replacement.id, slotId: 'boots' }).ok, true);
  assert.equal(act(state, 'sell', { itemId: replacement.id }).ok, false);
  assert.equal(state.gold, 30);
  assert.equal(actor.equipment.boots.id, replacement.id);
});

test('a legendary weapon can consume all gold and applies its three bonuses on equip', () => {
  const state = makeRun();
  const leader = state.party[0];
  const before = getActorStats(leader);
  const weapon = generateItem(state, { slot: 'weapon', rarity: 'legendary', classRestriction: 'any' });
  state.shop = [weapon];
  state.gold = 299;
  assert.equal(act(state, 'buy', { itemId: weapon.id }).ok, false);
  assert.equal(state.gold, 299);
  state.gold = 300;
  assert.ok(act(state, 'buy', { itemId: weapon.id }).ok);
  assert.equal(state.gold, 0);
  assert.ok(act(state, 'equip', { actorId: leader.id, itemId: weapon.id, slotId: 'weapon' }).ok);
  const after = getActorStats(leader);
  assert.equal(after.damage, before.damage + 18);
  assert.equal(after.crit, 0.2);
  assert.ok(Math.abs(after.skillPower - before.skillPower - 0.35) < 1e-6);
});
