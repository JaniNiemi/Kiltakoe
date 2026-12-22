import test from 'node:test';
import assert from 'node:assert/strict';

import { createRun, act, tick, getPartyCap, getActorStats } from '../src/game/engine.js';
import { generateAdventurer, generateItem, generateQuest, selectQuestScene } from '../src/game/generator.js';
import {
  BOSS_SCENE_IDS,
  RUN,
  STORY_DEFS,
  STORY_IDS,
  dojoCost,
  isBossUnlocked,
  isMainQuest,
  mainQuestsRequired,
  rerollCost,
} from '../src/game/config.js';

function makeRun(seed = 123, questlineId = 'dragon') {
  return createRun({ questlineId, seed });
}

function assertBoardInvariant(state, board = state.questBoard) {
  assert.ok(board.length === 2 || board.length === 3);
  assert.equal(board[0].main, true);
  assert.equal(board[0].story, state.story);
  assert.equal(board.filter((quest) => quest.main).length, 1);
  assert.equal(isMainQuest(state, board[0]), true);
  for (const side of board.slice(1)) {
    assert.equal(side.main, false);
    assert.notEqual(side.story, state.story);
    assert.equal(isMainQuest(state, side), false);
    assert.equal(side.milestone, null);
  }
}

function runSnapshot(state) {
  const snapshot = structuredClone(state);
  // Every act call records a revision and message, including rejections.
  delete snapshot.revision;
  delete snapshot.message;
  return snapshot;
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

test('a new run locks its questline and starts with separate main, total, and Peril progress', () => {
  const state = makeRun(123, 'necromancer');
  assert.equal(state.phase, 'guild');
  assert.equal(state.gold, 60);
  assert.equal(state.fame, 0);
  assert.equal(state.playerLevel, 1);
  assert.equal(state.party.length, 2);
  assert.equal(getPartyCap(state), 2);
  assert.equal(state.party[0].classId, 'leader');
  assert.equal(state.story, 'necromancer');
  assert.equal(state.mainProgress, 0);
  assert.equal(state.questIndex, 0);
  assert.equal(state.peril, 0);
  assert.equal(state.defeatReason, null);
  assert.equal(mainQuestsRequired(state), STORY_DEFS.necromancer.requiredQuests);
  assert.equal(isBossUnlocked(state), false);
  assert.equal(state.questsBeforeBoss, undefined);
  assert.equal(state.storyWeights, undefined);
  assert.equal(state.storyRevealed, undefined);
  assertBoardInvariant(state);
  assert.equal(state.hireOffers.length, 3);
  assert.equal(state.shop.length, 4);
  assert.equal(Object.keys(state.party[0].equipment).length, 8);
});

test('New Game creates one complete fresh run from an explicit questline selection', () => {
  const state = { phase: 'menu' };
  const reference = state;
  const input = { questlineId: 'cult', seed: 12345 };
  assert.ok(act(state, 'newRun', input).ok);
  const expected = createRun(input);
  assert.equal(state, reference);
  assert.deepEqual(state, { ...expected, revision: 1, message: state.message });
  assert.equal(state.story, 'cult');
  assertBoardInvariant(state);
});

test('createRun rejects missing and invalid questlines before reading a seed or creating RNG', () => {
  assert.throws(() => createRun(), /Choose a valid main questline/);
  for (const questlineId of [undefined, '', 'not-a-questline', null]) {
    let seedReads = 0;
    const options = {
      get seed() {
        seedReads += 1;
        return 123;
      },
    };
    if (questlineId !== undefined) options.questlineId = questlineId;
    assert.throws(() => createRun(options), /Choose a valid main questline/);
    assert.equal(seedReads, 0, `seed was read for ${String(questlineId)}`);
  }
});

test('invalid newRun payloads preserve the same run, board, RNG, and IDs', () => {
  for (const payload of [{}, { questlineId: '' }, { questlineId: 'invalid' }, null]) {
    const state = makeRun(4242, 'necromancer');
    const reference = state;
    const rng = state.rng;
    const board = state.questBoard;
    state.gold = 17;
    state.questIndex = 8;
    state.mainProgress = 3;
    state.peril = 2;
    const before = runSnapshot(state);
    const revision = state.revision;

    const result = act(state, 'newRun', payload);
    assert.equal(result.ok, false);
    assert.match(result.message, /Choose a valid main questline/);
    assert.equal(state, reference);
    assert.equal(state.rng, rng);
    assert.equal(state.questBoard, board);
    assert.deepEqual(runSnapshot(state), before);
    assert.equal(state.rng.state, before.rng.state);
    assert.equal(state.nextId, before.nextId);
    assert.equal(state.revision, revision + 1);
  }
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

test('initial, rerolled, and continued boards guarantee exactly one locked-line main offer', () => {
  for (const [index, questlineId] of STORY_IDS.entries()) {
    const state = makeRun(5000 + index, questlineId);
    assertBoardInvariant(state);

    state.gold = 999;
    for (let reroll = 0; reroll < 3; reroll += 1) {
      assert.equal(act(state, 'rerollBoard', {}).ok, true);
      assertBoardInvariant(state);
      assert.equal(state.story, questlineId);
    }

    state.phase = 'result';
    state.mainProgress = 1;
    state.questIndex = 4;
    state.lastReward = { leaderDowned: false };
    assert.equal(act(state, 'continue', {}).ok, true);
    assert.equal(state.phase, 'guild');
    assertBoardInvariant(state);
    assert.equal(state.story, questlineId);
  }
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

test('the final boss contract unlocked by mainProgress cannot be rerolled into farmable normal quests', () => {
  const state = makeRun(458, 'cult');
  state.phase = 'result';
  state.mainProgress = mainQuestsRequired(state);
  state.questIndex = state.mainProgress + 7;
  assert.equal(isBossUnlocked(state), true);
  assert.equal(act(state, 'continue', {}).ok, true);
  assert.equal(state.questBoard.length, 1);
  assert.equal(state.questBoard[0].finalBoss, true);
  assert.equal(state.questBoard[0].story, 'cult');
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

test('newRun resets the existing state object for Vue reactivity with a valid payload', () => {
  const state = makeRun(192021, 'dragon');
  const reference = state;
  state.gold = 0;
  state.questIndex = 4;
  state.mainProgress = 3;
  state.peril = 2;
  assert.equal(act(state, 'newRun', { questlineId: 'cult', seed: 192021 }).ok, true);
  assert.equal(state, reference);
  assert.equal(state.phase, 'guild');
  assert.equal(state.gold, 60);
  assert.equal(state.questIndex, 0);
  assert.equal(state.mainProgress, 0);
  assert.equal(state.peril, 0);
  assert.equal(state.story, 'cult');
  assert.equal(state.party.length, 2);
  assertBoardInvariant(state);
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

test('main and side completion pay exact rewards once and update only their own progression', () => {
  const state = makeRun(252627, 'dragon');
  const first = withExactReward(generateQuest(state, {
    type: 'clear', index: 0, difficulty: 1, main: true, story: 'cult',
  }), -4, 1);
  assert.equal(first.target, 10);
  assert.match(first.description, /Target: 10\./);
  assert.equal(first.main, true);
  assert.equal(first.story, 'dragon', 'the locked line overrides a conflicting main-story fixture');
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
  assert.equal(state.mainProgress, 1);
  assert.equal(state.peril, 0);
  assert.equal(state.story, 'dragon');
  assert.equal(state.lastReward.contractKind, 'main');
  assert.equal(state.lastReward.mainProgressBefore, 0);
  assert.equal(state.lastReward.mainProgressAfter, 1);
  assert.equal(state.lastReward.requiredMain, mainQuestsRequired(state));
  assert.equal(state.lastReward.perilDelta, 0);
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
  assertBoardInvariant(state);

  const second = withExactReward(generateQuest(state, {
    type: 'clear', index: 1, difficulty: 1, main: false, story: 'necromancer',
  }), 4, -1);
  assert.equal(second.main, false);
  assert.equal(second.story, 'necromancer');
  state.questBoard = [second];
  goldBefore = state.gold;
  fameBefore = state.fame;
  assert.equal(act(state, 'startQuest', { questId: second.id }).ok, true);
  state.combat.kills = second.target;
  state.combat.enemies = [];
  tick(state, 1 / 60, new Set());
  assert.equal(state.phase, 'result');
  assertExactPayout(state, second, goldBefore, fameBefore);
  assert.equal(state.questIndex, 2);
  assert.equal(state.mainProgress, 1);
  assert.equal(state.peril, 1);
  assert.equal(state.story, 'dragon');
  assert.equal(state.lastReward.contractKind, 'side');
  assert.equal(state.lastReward.mainProgressAfter, 1);
  assert.equal(state.lastReward.perilBefore, 0);
  assert.equal(state.lastReward.perilAfter, 1);
  assert.equal(state.lastReward.perilDelta, 1);
  assert.equal(isBossUnlocked(state), false);

  const sidePaidGold = state.gold;
  const sidePaidFame = state.fame;
  tick(state, 1 / 60, new Set());
  assert.equal(state.gold, sidePaidGold);
  assert.equal(state.fame, sidePaidFame);
  assert.equal(state.peril, 1);
  assert.equal(act(state, 'continue', {}).ok, true);
  assert.equal(state.questBoard.some((quest) => quest.finalBoss), false);
  assertBoardInvariant(state);
});

test('side contracts never unlock the boss even when total questIndex exceeds the main requirement', () => {
  const state = makeRun(252629, 'dragon');
  const required = mainQuestsRequired(state);
  state.mainProgress = required - 1;
  state.questIndex = required + 4;
  const previousQuestIndex = state.questIndex;
  const side = generateQuest(state, {
    type: 'clear',
    index: state.questIndex,
    difficulty: 1,
    main: false,
    story: 'cult',
  });
  state.questBoard = [side];
  assert.equal(act(state, 'startQuest', { questId: side.id }).ok, true);
  state.combat.kills = side.target;
  state.combat.enemies = [];
  tick(state, 1 / 60, new Set());

  assert.equal(state.phase, 'result');
  assert.equal(state.lastReward.contractKind, 'side');
  assert.equal(state.questIndex, previousQuestIndex + 1);
  assert.equal(state.mainProgress, required - 1);
  assert.equal(state.peril, 1);
  assert.equal(isBossUnlocked(state), false);
  assert.equal(act(state, 'continue', {}).ok, true);
  assert.equal(state.questBoard.some((quest) => quest.finalBoss), false);
  assertBoardInvariant(state);
});

test('older reward fixtures use only the deterministic reader base fallback', () => {
  const state = makeRun(252628);
  const quest = generateQuest(state, {
    type: 'clear', index: 0, difficulty: 1, main: true, story: 'dragon',
  });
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

test('the mainProgress-gated final boss pays once and leads to locked-line Hero victory', () => {
  const state = makeRun(282930, 'cult');
  state.mainProgress = mainQuestsRequired(state) - 1;
  const normal = withExactReward(generateQuest(state, {
    type: 'clear', index: 0, difficulty: 1, main: true, story: 'dragon',
  }), -2, 1);
  assert.equal(normal.story, 'cult');
  state.questBoard = [normal];
  let goldBefore = state.gold;
  let fameBefore = state.fame;
  assert.equal(act(state, 'startQuest', { questId: normal.id }).ok, true);
  state.combat.kills = normal.target;
  state.combat.enemies = [];
  tick(state, 1 / 60, new Set());
  assertExactPayout(state, normal, goldBefore, fameBefore);
  assert.equal(state.mainProgress, mainQuestsRequired(state));
  assert.equal(state.questIndex, 1);
  assert.equal(state.peril, 0);
  assert.equal(isBossUnlocked(state), true);

  assert.equal(act(state, 'continue', {}).ok, true);
  assert.equal(state.questBoard.length, 1);
  assert.equal(state.questBoard[0].finalBoss, true);
  assert.equal(state.questBoard[0].main, true);
  assert.equal(state.questBoard[0].story, 'cult');
  const boss = withExactReward(state.questBoard[0], -3, 2);
  goldBefore = state.gold;
  fameBefore = state.fame;
  assert.equal(act(state, 'startQuest', { questId: boss.id }).ok, true);
  assert.equal(state.activeQuest.sceneId, BOSS_SCENE_IDS[state.story]);
  assert.equal(state.combat.sceneId, BOSS_SCENE_IDS[state.story]);
  state.combat.objectiveProgress = 1;
  state.combat.enemies = [];
  tick(state, 1 / 60, new Set());
  assert.equal(state.phase, 'victory');
  assert.equal(state.lastReward.finalBoss, true);
  assert.equal(state.lastReward.ending, 'hero');
  assert.equal(state.lastReward.heroTitle, STORY_DEFS.cult.heroTitle);
  assert.equal(state.lastReward.epilogue, STORY_DEFS.cult.epilogue);
  assert.equal(state.lastReward.partySnapshot.length, state.party.length);
  assert.equal(state.questIndex, 1);
  assert.equal(state.mainProgress, mainQuestsRequired(state));
  assert.equal(state.peril, 0);
  assertExactPayout(state, boss, goldBefore, fameBefore);

  const paidGold = state.gold;
  const paidFame = state.fame;
  tick(state, 1 / 60, new Set());
  assert.equal(state.gold, paidGold);
  assert.equal(state.fame, paidFame);
  const terminalBoard = state.questBoard;
  assert.equal(act(state, 'continue', {}).ok, false);
  assert.equal(state.phase, 'victory');
  assert.equal(state.questBoard, terminalBoard);
});

test('questlineSelection returns terminal runs to menu without creating a replacement run', () => {
  for (const [index, terminalPhase] of ['victory', 'defeat'].entries()) {
    const state = makeRun(8800 + index, STORY_IDS[index]);
    const reference = state;
    state.phase = terminalPhase;
    state.defeatReason = terminalPhase === 'defeat' ? 'kingdom-falls' : null;
    state.lastReward = { ending: terminalPhase === 'victory' ? 'hero' : 'kingdom-falls' };

    const result = act(state, 'questlineSelection');
    assert.equal(result.ok, true);
    assert.equal(state, reference);
    assert.equal(state.phase, 'menu');
    assert.equal(state.revision, 1);
    assert.equal(state.message, 'Choose a main questline.');
    assert.deepEqual(Object.keys(state).sort(), ['message', 'phase', 'revision']);
    assert.equal(state.rng, undefined);
    assert.equal(state.party, undefined);
    assert.equal(state.questBoard, undefined);
    assert.equal(state.story, undefined);

    const questlineId = STORY_IDS[(index + 1) % STORY_IDS.length];
    assert.equal(act(state, 'newRun', { questlineId, seed: 8900 + index }).ok, true);
    assert.equal(state, reference);
    assert.equal(state.phase, 'guild');
    assert.equal(state.story, questlineId);
    assert.equal(state.mainProgress, 0);
    assert.equal(state.peril, 0);
    assertBoardInvariant(state);
  }
});

test('startQuest assigns one stable scene while selection preserves gameplay RNG and exact rewards', () => {
  const state = makeRun(741852, 'dragon');
  const quest = withExactReward(generateQuest(state, {
    type: 'collect', difficulty: 2, index: 0, main: false, story: 'necromancer',
  }), -1, 1);
  assert.equal(quest.main, false);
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

  tick(state, 1 / 60, new Set());
  assert.equal(state.story, 'dragon');
  assert.equal(state.storyRevealed, undefined);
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
  assert.equal(state.lastReward.contractKind, 'side');
  assert.equal(state.mainProgress, 0);
  assert.equal(state.peril, 1);
  assertExactPayout(state, state.activeQuest, goldBefore, fameBefore);
  assert.equal(JSON.stringify(state.activeQuest.reward), rewardSnapshot);

  assert.equal(act(state, 'continue', {}).ok, true);
  assert.equal(state.activeQuest, null);
  assert.equal(state.combat, null);
  assertBoardInvariant(state);
  assert.equal(act(state, 'newRun', { questlineId: 'necromancer', seed: 741852 }).ok, true);
  assert.equal(state.phase, 'guild');
  assert.equal(state.story, 'necromancer');
  assert.equal(state.activeQuest, null);
  assert.equal(state.combat, null);
  assertBoardInvariant(state);
  assert.ok(state.questBoard.every((offer) => offer.sceneId === undefined));
});

test('collect quests hide queued relics without changing the original RNG or enemy spawn sequence', () => {
  const state = makeRun(990077, 'dragon');
  const quest = generateQuest(state, {
    type: 'collect', difficulty: 1, index: 0, main: true, story: 'dragon',
  });
  quest.target = 3;
  state.questBoard = [quest];
  assert.equal(state.rng.state, 1688426035);
  assert.equal(state.nextId, 13);
  assert.equal(act(state, 'startQuest', { questId: quest.id }).ok, true);

  const expectedPositions = [
    { x: 385.83830067142844, y: 210.4642382110469 },
    { x: 120.38204930722713, y: 154.54058869043365 },
    { x: 218.02429846301675, y: 84.27189225470647 },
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
    { id: 'enemy-16', kind: 'shooter', variant: 'dragon', x: 458, y: 59.30492180492729, hp: 28, maxHp: 28, attackTimer: 0.5312360806623474 },
    { id: 'enemy-17', kind: 'grunt', variant: 'dragon', x: 22, y: 36.87114528659731, hp: 34, maxHp: 34, attackTimer: 0.41207861781585964 },
    { id: 'enemy-18', kind: 'grunt', variant: 'dragon', x: 63.95067389123142, y: 248, hp: 34, maxHp: 34, attackTimer: 0.1871381171280518 },
  ]);
  assert.equal(state.rng.state, 319013997);
  assert.equal(state.nextId, 18);
});

test('level-unlocked class skills trigger automatically during combat', () => {
  const state = makeRun(313233);
  state.party[0].level = 3;
  const quest = generateQuest(state, {
    type: 'clear', index: 0, difficulty: 1, main: true, story: 'dragon',
  });
  state.questBoard = [quest];
  assert.equal(act(state, 'startQuest', { questId: quest.id }).ok, true);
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
