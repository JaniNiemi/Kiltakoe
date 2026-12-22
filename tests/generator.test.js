import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CLASS_DEFS,
  COMPANION_CLASS_IDS,
  EQUIPMENT_SLOTS,
  ITEM_SLOT_TYPES,
  RARITY_DEFS,
  RUN,
  STORY_DEFS,
  BOSS_SCENE_IDS,
  SCENE_DEFS,
  createEmptyEquipment,
} from '../src/game/config.js';
import { createRng, randomFloat } from '../src/game/rng.js';
import {
  generateAdventurer,
  generateHireOffers,
  generateItem,
  generateQuest,
  generateQuestBoard,
  generateShop,
  selectQuestScene,
  rollQuestReward,
} from '../src/game/generator.js';

function generationState(seed = 42) {
  return { seed, rng: createRng(seed), nextId: 0 };
}

const SCENE_IDS = [
  'sewer', 'cave', 'hallway', 'castle-hallway', 'dragon-den',
  'necromancer-main-room', 'cultist-ritual-room', 'forest', 'graveyard',
  'arcane-library', 'sunlit-ruins', 'mushroom-grotto',
];
const SCENE_STORY_IDS = ['dragon', 'necromancer', 'cult'];
const SCENE_TYPES = ['clear', 'collect', 'survive'];

function sceneState(seed = 123, story = null, storyRevealed = false) {
  return { ...generationState(seed), story, storyRevealed };
}

function sceneQuest(id, type = 'clear', difficulty = 1, story = 'dragon', finalBoss = false) {
  return {
    id,
    type,
    difficulty,
    story,
    finalBoss,
    reward: {
      baseGold: 35,
      baseFame: 5,
      gold: 31,
      fame: 6,
      goldVariance: -4,
      fameVariance: 1,
    },
  };
}

function sampleSceneIds(state, prefix, type, difficulty, story, count = 40) {
  return Array.from({ length: count }, (_, index) => (
    selectQuestScene(state, sceneQuest(`${prefix}-${index}`, type, difficulty, story))
  ));
}

test('generated adventurers have unique IDs, valid classes, stats, prices, and eight slots', () => {
  const state = generationState();
  const offers = generateHireOffers(state, { count: 3, playerLevel: 1, fameTier: 1 });
  assert.equal(offers.length, 3);
  assert.equal(new Set(offers.map((actor) => actor.id)).size, 3);
  for (const actor of offers) {
    assert.ok(COMPANION_CLASS_IDS.includes(actor.classId));
    assert.ok(actor.name.length > 0);
    assert.ok(actor.level >= 1);
    assert.ok(actor.price > 0);
    assert.deepEqual(Object.keys(actor.equipment), Object.keys(createEmptyEquipment()));
    assert.equal(Object.keys(actor.equipment).length, EQUIPMENT_SLOTS.length);
    for (const value of Object.values(actor.stats)) {
      assert.ok(Number.isInteger(value));
      assert.ok(value >= 1 && value <= 5);
    }
  }
});

test('generated items use instance data and the forced staff uses the weapon slot', () => {
  const state = generationState(7);
  const items = generateShop(state, { count: 4, playerLevel: 2, fameTier: 2 });
  assert.equal(items.length, 4);
  assert.equal(new Set(items.map((item) => item.id)).size, 4);
  for (const item of items) {
    assert.ok(ITEM_SLOT_TYPES.includes(item.slot));
    assert.ok(RARITY_DEFS[item.rarity]);
    assert.ok(item.levelRequirement >= 1);
    assert.ok(item.price > 0);
    assert.equal(typeof item.affixes, 'object');
    assert.ok(item.name.length > 0);
  }
  const staff = generateItem(state, { forceStaff: true, playerLevel: 2, tier: 2 });
  assert.equal(staff.slot, 'weapon');
  assert.equal(staff.classRestriction, 'arcanist');
  assert.ok(staff.affixes.intellect > 0);
  assert.ok(staff.affixes.damage > 0);
});

test('quest requirements and objective text scale with difficulty', () => {
  const expected = {
    1: { clear: 10, collect: 3, survive: 15 },
    2: { clear: 15, collect: 5, survive: 25 },
    3: { clear: 25, collect: 8, survive: 40 },
  };
  for (const difficulty of [1, 2, 3]) {
    for (const type of ['clear', 'collect', 'survive']) {
      const quest = generateQuest(generationState(31), { type, difficulty, index: 0, story: 'dragon' });
      const requirement = expected[difficulty][type];
      if (type === 'survive') {
        assert.equal(quest.duration, requirement);
        assert.equal(quest.target, 0);
        assert.ok(quest.description.includes(`Duration: ${requirement} seconds.`));
      } else {
        assert.equal(quest.target, requirement);
        assert.equal(quest.duration, 0);
        assert.ok(quest.description.includes(`Target: ${requirement}.`));
      }
    }
  }

  const boss = generateQuest(generationState(99), { finalBoss: true, difficulty: 3, index: 5, story: 'necromancer' });
  assert.equal(boss.target, 1);
  assert.equal(boss.duration, 0);
});

test('quest boards contain two or three valid generated quests with exact offer rewards', () => {
  const state = generationState(99);
  const board = generateQuestBoard(state, { index: 0, playerLevel: 1 });
  assert.ok(board.length === 2 || board.length === 3);
  for (const quest of board) {
    assert.ok(['clear', 'collect', 'survive'].includes(quest.type));
    assert.ok(quest.difficulty >= 1 && quest.difficulty <= 3);
    assert.ok(STORY_DEFS[quest.story]);
    assert.equal(quest.finalBoss, false);
    assert.equal(quest.reward.baseGold, Math.round((20 + 15 * quest.difficulty + 2 * quest.index) * RUN.GOLD_REWARD_MULTIPLIER));
    assert.equal(quest.reward.baseFame, 3 + 2 * quest.difficulty);
    assert.ok(quest.reward.goldMin >= 1);
    assert.ok(quest.reward.goldMin <= quest.reward.baseGold);
    assert.ok(quest.reward.goldMax >= quest.reward.baseGold);
    assert.ok(quest.reward.fameMin >= 1);
    assert.ok(quest.reward.fameMax >= quest.reward.baseFame);
    assert.ok(Number.isInteger(quest.reward.gold));
    assert.ok(Number.isInteger(quest.reward.fame));
    assert.ok(quest.reward.gold >= quest.reward.goldMin && quest.reward.gold <= quest.reward.goldMax);
    assert.ok(quest.reward.fame >= quest.reward.fameMin && quest.reward.fame <= quest.reward.fameMax);
    assert.equal(quest.reward.goldVariance, quest.reward.gold - quest.reward.baseGold);
    assert.equal(quest.reward.fameVariance, quest.reward.fame - quest.reward.baseFame);
  }
});

test('reward reader returns exact offer values without consuming RNG', () => {
  const state = generationState(1234);
  const quest = generateQuest(state, { index: 2, playerLevel: 2 });
  const rngState = state.rng.state;
  const first = rollQuestReward(state, quest);
  for (let index = 0; index < 20; index += 1) {
    const reward = rollQuestReward(state, quest);
    assert.deepEqual(reward, first);
    assert.equal(reward.gold, quest.reward.gold);
    assert.equal(reward.fame, quest.reward.fame);
    assert.equal(reward.baseGold, quest.reward.baseGold);
    assert.equal(reward.baseFame, quest.reward.baseFame);
    assert.equal(reward.goldVariance, quest.reward.goldVariance);
    assert.equal(reward.fameVariance, quest.reward.fameVariance);
    assert.ok(reward.xp > 0);
    assert.ok(reward.characterXp > 0);
  }
  assert.equal(state.rng.state, rngState);
});

test('quest offer rewards use the 1.25 base and gold then fame seeded draws', () => {
  const state = generationState(2024);
  const expectedRng = createRng(2024);
  const quest = generateQuest(state, { type: 'clear', difficulty: 2, index: 4, story: 'dragon' });
  const expectedBaseGold = Math.round((20 + 15 * 2 + 2 * 4) * RUN.GOLD_REWARD_MULTIPLIER);
  const expectedBaseFame = 3 + 2 * 2;
  assert.equal(quest.reward.baseGold, expectedBaseGold);
  assert.equal(quest.reward.baseFame, expectedBaseFame);
  const expectedGold = Math.max(1, Math.round(expectedBaseGold * randomFloat(expectedRng, 0.8, 1.2)));
  const expectedFame = Math.max(1, Math.round(expectedBaseFame * randomFloat(expectedRng, 0.8, 1.2)));
  assert.equal(quest.reward.gold, Math.max(quest.reward.goldMin, Math.min(quest.reward.goldMax, expectedGold)));
  assert.equal(quest.reward.fame, Math.max(quest.reward.fameMin, Math.min(quest.reward.fameMax, expectedFame)));
});

test('explicit legacy base values remain stored during deterministic fallback', () => {
  const state = generationState(4321);
  const quest = {
    difficulty: 2,
    index: 3,
    finalBoss: false,
    reward: {
      baseGold: 56,
      baseFame: 7,
      goldMin: 45,
      goldMax: 67,
      fameMin: 6,
      fameMax: 8,
    },
  };
  const rngState = state.rng.state;
  const first = rollQuestReward(state, quest);
  const second = rollQuestReward(state, quest);
  assert.equal(first.baseGold, 56);
  assert.equal(first.gold, 56);
  assert.equal(first.baseFame, 7);
  assert.equal(first.fame, 7);
  assert.equal(first.goldVariance, 0);
  assert.equal(first.fameVariance, 0);
  assert.deepEqual(second, first);
  assert.equal(state.rng.state, rngState);
  assert.equal(quest.reward.gold, undefined);
  assert.equal(quest.reward.fame, undefined);
});

test('formula-derived legacy fallback uses the 1.25 multiplier without RNG', () => {
  const state = generationState(4322);
  const quest = {
    difficulty: 2,
    index: 3,
    finalBoss: false,
    reward: { goldMin: 45, goldMax: 67, fameMin: 6, fameMax: 8 },
  };
  const expectedBaseGold = Math.round((20 + 15 * 2 + 2 * 3) * RUN.GOLD_REWARD_MULTIPLIER);
  const rngState = state.rng.state;
  const reward = rollQuestReward(state, quest);
  assert.equal(reward.baseGold, expectedBaseGold);
  assert.equal(reward.gold, expectedBaseGold);
  assert.equal(reward.baseFame, 7);
  assert.equal(reward.fame, 7);
  assert.equal(reward.goldVariance, 0);
  assert.equal(reward.fameVariance, 0);
  assert.equal(state.rng.state, rngState);
});

test('explicit exact legacy rewards remain stored without recalculation', () => {
  const state = generationState(4323);
  const quest = {
    difficulty: 2,
    index: 3,
    finalBoss: false,
    reward: {
      baseGold: 56,
      baseFame: 7,
      goldMin: 45,
      goldMax: 67,
      fameMin: 6,
      fameMax: 8,
      gold: 51,
      fame: 6,
      goldVariance: -5,
      fameVariance: -1,
    },
  };
  const snapshot = JSON.stringify(quest.reward);
  const rngState = state.rng.state;
  const reward = rollQuestReward(state, quest);
  assert.equal(reward.baseGold, 56);
  assert.equal(reward.gold, 51);
  assert.equal(reward.baseFame, 7);
  assert.equal(reward.fame, 6);
  assert.equal(reward.goldVariance, -5);
  assert.equal(reward.fameVariance, -1);
  assert.equal(JSON.stringify(quest.reward), snapshot);
  assert.equal(state.rng.state, rngState);
});

test('final boss generation uses the selected story', () => {
  const state = generationState(5);
  const quest = generateQuest(state, { index: 5, playerLevel: 3, finalBoss: true, story: 'necromancer' });
  assert.equal(quest.type, 'boss');
  assert.equal(quest.finalBoss, true);
  assert.equal(quest.story, 'necromancer');
  assert.ok(quest.title.includes(STORY_DEFS.necromancer.antagonist) || quest.description.includes(STORY_DEFS.necromancer.antagonist));
});

test('generation is deterministic for the same seed', () => {
  const first = generateAdventurer(generationState(777), { classId: 'ranger', level: 2, tier: 1 });
  const second = generateAdventurer(generationState(777), { classId: 'ranger', level: 2, tier: 1 });
  assert.deepEqual(first, second);
  assert.ok(CLASS_DEFS[first.classId]);
});

test('item requirements can scale through all seven player levels', () => {
  const state = generationState(888);
  const item = generateItem(state, { playerLevel: 7, tier: 4, minLevelRequirement: 7, maxLevelRequirement: 7 });
  assert.equal(item.levelRequirement, 7);
});

test('scene selection is deterministic and varies across stable quest seeds', () => {
  const state = sceneState(12345);
  const quest = sceneQuest('quest-stable', 'clear', 2, 'dragon');
  const first = selectQuestScene(state, quest);
  assert.ok(SCENE_DEFS[first]);
  for (let index = 0; index < 20; index += 1) assert.equal(selectQuestScene(state, quest), first);

  const variations = new Set();
  for (let index = 0; index < 100; index += 1) {
    variations.add(selectQuestScene(state, sceneQuest(`quest-${index}`, 'clear', 2, 'dragon')));
  }
  assert.ok(variations.size > 1);
  for (const id of variations) assert.ok(SCENE_DEFS[id]);
});

test('scene selection honors type, tier, picked tag, and revealed active story', () => {
  for (const type of SCENE_TYPES) {
    for (const difficulty of [1, 2, 3]) {
      for (const story of SCENE_STORY_IDS) {
        const state = sceneState(500 + difficulty);
        for (let index = 0; index < 8; index += 1) {
          const id = selectQuestScene(state, sceneQuest(`${type}-${difficulty}-${story}-${index}`, type, difficulty, story));
          assert.ok(SCENE_DEFS[id].types.includes(type));
          assert.ok(SCENE_DEFS[id].tiers.includes(difficulty));
        }
      }
    }
  }

  const typeSamples = SCENE_TYPES.map((type) => sampleSceneIds(sceneState(777), 'type', type, 2, 'dragon').join(','));
  assert.ok(new Set(typeSamples).size > 1);
  const tierSamples = [1, 2, 3].map((difficulty) => sampleSceneIds(sceneState(777), 'tier', 'clear', difficulty, 'dragon').join(','));
  assert.ok(new Set(tierSamples).size > 1);
  const tagSamples = SCENE_STORY_IDS.map((story) => sampleSceneIds(sceneState(777), 'tag', 'clear', 2, story).join(','));
  assert.ok(new Set(tagSamples).size > 1);

  const hiddenDragon = sampleSceneIds(sceneState(777, 'dragon', false), 'story', 'clear', 3, 'cult');
  const hiddenNecromancer = sampleSceneIds(sceneState(777, 'necromancer', false), 'story', 'clear', 3, 'cult');
  assert.deepEqual(hiddenNecromancer, hiddenDragon, 'unrevealed active story must be ignored');
  const revealedDragon = sampleSceneIds(sceneState(777, 'dragon', true), 'story', 'clear', 3, 'cult');
  const revealedNecromancer = sampleSceneIds(sceneState(777, 'necromancer', true), 'story', 'clear', 3, 'cult');
  assert.notDeepEqual(revealedNecromancer, revealedDragon);
  assert.notDeepEqual(revealedNecromancer, hiddenNecromancer);
});

test('all twelve scenes are reachable and final bosses use fixed rooms', () => {
  const normalReachable = new Set();
  const allReachable = new Set();
  for (let seed = 1; seed <= 40; seed += 1) {
    const state = sceneState(seed);
    for (const type of SCENE_TYPES) {
      for (const difficulty of [1, 2, 3]) {
        for (const story of SCENE_STORY_IDS) {
          const id = selectQuestScene(state, sceneQuest(`${seed}-${type}-${difficulty}-${story}`, type, difficulty, story));
          normalReachable.add(id);
          allReachable.add(id);
        }
      }
    }
  }
  for (const story of SCENE_STORY_IDS) {
    for (const seed of [1, 99, 100000]) {
      const id = selectQuestScene(sceneState(seed), sceneQuest(`boss-${story}`, 'boss', 3, story, true));
      assert.equal(id, BOSS_SCENE_IDS[story]);
      allReachable.add(id);
    }
  }

  assert.deepEqual([...allReachable].sort(), [...SCENE_IDS].sort());
  for (const id of ['graveyard', 'arcane-library', 'sunlit-ruins', 'mushroom-grotto']) {
    assert.ok(normalReachable.has(id), `${id} must be reachable in normal selection`);
  }
  assert.equal(selectQuestScene(sceneState(1), { id: 'boss-minimal', type: 'boss', story: 'dragon' }), 'dragon-den');
});

test('invalid scene inputs fall back to hallway', () => {
  assert.equal(selectQuestScene(null, null), 'hallway');
  assert.equal(selectQuestScene({}, { id: 'boss', type: 'boss', story: 'dragon' }), 'hallway');
  assert.equal(selectQuestScene(sceneState(1), sceneQuest('', 'clear', 1, 'dragon')), 'hallway');
  assert.equal(selectQuestScene({ ...sceneState(1), seed: null }, sceneQuest('quest', 'clear', 1, 'dragon')), 'hallway');
  assert.equal(selectQuestScene(sceneState(1), sceneQuest('quest', 'invalid', 1, 'dragon')), 'hallway');
  assert.equal(selectQuestScene(sceneState(1), sceneQuest('quest', 'clear', 0, 'dragon')), 'hallway');
  assert.equal(selectQuestScene(sceneState(1), sceneQuest('quest', 'clear', 4, 'dragon')), 'hallway');
  assert.equal(selectQuestScene(sceneState(1), sceneQuest('quest', 'clear', 1.5, 'dragon')), 'hallway');
  assert.equal(selectQuestScene(sceneState(1), sceneQuest('quest', 'clear', 1, 'invalid')), 'hallway');
  assert.equal(selectQuestScene(sceneState(1, 'invalid', true), sceneQuest('quest', 'clear', 1, 'dragon')), 'hallway');
  assert.equal(selectQuestScene(sceneState(1, 'dragon', true), sceneQuest('boss', 'boss', 3, 'invalid', true)), 'hallway');
});

test('scene selection leaves gameplay RNG, IDs, and exact reward draws untouched', () => {
  const first = generationState(2025);
  const second = generationState(2025);
  const options = { type: 'clear', difficulty: 2, index: 4, story: 'dragon' };
  const firstQuest = generateQuest(first, options);
  const secondQuest = generateQuest(second, options);
  assert.deepEqual(firstQuest.reward, secondQuest.reward);

  const firstRng = first.rng.state;
  const secondRng = second.rng.state;
  const firstNextId = first.nextId;
  const secondNextId = second.nextId;
  const rewardSnapshot = JSON.stringify(firstQuest.reward);
  const firstScene = selectQuestScene(first, firstQuest);
  const secondScene = selectQuestScene(second, secondQuest);
  assert.equal(firstScene, secondScene);
  assert.equal(first.rng.state, firstRng);
  assert.equal(second.rng.state, secondRng);
  assert.equal(first.nextId, firstNextId);
  assert.equal(second.nextId, secondNextId);
  assert.equal(JSON.stringify(firstQuest.reward), rewardSnapshot);

  const nextFirst = generateQuest(first, options);
  const nextSecond = generateQuest(second, options);
  assert.deepEqual(nextFirst, nextSecond);
  assert.equal(first.rng.state, second.rng.state);
  assert.equal(first.nextId, second.nextId);
});

test('legendary offers unlock at 15 fame with seeded, increasingly frequent drops', () => {
  function sample(fame) {
    const state = { ...generationState(739), fame };
    return Array.from({ length: 500 }, () => generateShop(state)).flat()
      .filter((item) => item.rarity === 'legendary');
  }
  assert.equal(sample(14).length, 0);
  const unlocked = sample(15);
  assert.deepEqual(unlocked, sample(15));
  const later = sample(35);
  assert.ok(unlocked.length > 0 && later.length > unlocked.length && sample(60).length > later.length);
  assert.deepEqual(new Set(unlocked.map((item) => item.slot)), new Set(ITEM_SLOT_TYPES));
  for (const item of unlocked) {
    assert.ok(item.price >= 240 && item.price <= 300);
    assert.equal(Object.keys(item.affixes).length, 3);
    assert.ok(Object.values(item.affixes).every((bonus) => bonus > 0));
  }
  const twin = unlocked.find((item) => item !== unlocked[0] && item.slot === unlocked[0].slot);
  assert.notEqual(twin.id, unlocked[0].id);
  assert.notEqual(twin.affixes, unlocked[0].affixes);
});

test('Common gear gives small positive bonuses and discounts the final price without extra draws', () => {
  const common = generationState(217);
  const uncommon = generationState(217);
  for (const slot of ITEM_SLOT_TYPES) {
    for (let i = 0; i < 30; i += 1) {
      const options = { slot, affixCount: 2, levelRequirement: 1 };
      const basic = generateItem(common, { ...options, rarity: 'common' });
      const upgrade = generateItem(uncommon, { ...options, rarity: 'uncommon' });
      assert.equal(common.rng.state, uncommon.rng.state);
      assert.deepEqual(Object.keys(basic.affixes), Object.keys(upgrade.affixes));
      for (const [key, value] of Object.entries(basic.affixes)) {
        assert.ok(value > 0 && value <= upgrade.affixes[key]);
        if (['might', 'agility', 'spirit', 'intellect'].includes(key)) assert.equal(value, 1);
      }
      assert.ok(basic.price < upgrade.price);
    }
  }
  const ring = generateItem(common, { slot: 'ring', rarity: 'common', levelRequirement: 1, affixes: { might: 1 } });
  assert.equal(ring.price, 16);
});
