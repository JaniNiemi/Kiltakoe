import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CHARACTER_LEVEL_THRESHOLDS,
  CLASS_DEFS,
  DEFAULT_STORY_ID,
  EQUIPMENT_SLOTS,
  FAME_THRESHOLDS,
  PERIL,
  PLAYER_LEVEL_THRESHOLDS,
  BOSS_SCENE_IDS,
  QUEST_REQUIREMENTS_BY_DIFFICULTY,
  QUEST_TYPE_DEFS,
  RUN,
  SCENE_DEFS,
  STAT_DEFS,
  STAT_KEYS,
  STORY_DEFS,
  STORY_IDS,
  activePerilModifierNames,
  characterLevelForXp,
  createEmptyEquipment,
  deriveCombatStats,
  dojoCost,
  fameTierFor,
  getQuestline,
  isBossUnlocked,
  isMainQuest,
  itemSellPrice,
  mainQuestsRequired,
  nextPerilModifier,
  partyCapForLevel,
  perilConsequenceFor,
  perilModifiersFor,
  playerLevelForXp,
  rerollCost,
} from '../src/game/config.js';
import { nextId } from '../src/game/id.js';
import { createRng, nextRandom, randomInt } from '../src/game/rng.js';

test('party cap follows the approved player-level curve and caps at five', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 20].map(partyCapForLevel), [2, 2, 3, 3, 4, 4, 5, 5]);
});

test('player and character level thresholds are cumulative and bounded', () => {
  assert.equal(playerLevelForXp(0), 1);
  assert.equal(playerLevelForXp(PLAYER_LEVEL_THRESHOLDS[1]), 2);
  assert.equal(playerLevelForXp(9999), PLAYER_LEVEL_THRESHOLDS.length);
  assert.equal(characterLevelForXp(0), 1);
  assert.equal(characterLevelForXp(CHARACTER_LEVEL_THRESHOLDS[1]), 2);
  assert.equal(characterLevelForXp(9999), 5);
});

test('fame tiers and economy helpers use the approved values', () => {
  assert.deepEqual(FAME_THRESHOLDS.map(fameTierFor), [1, 2, 3, 4]);
  assert.equal(dojoCost(1), 60);
  assert.equal(dojoCost(4), 240);
  assert.equal(rerollCost(0), 10);
  assert.equal(rerollCost(3), 40);
});

test('item resale uses the shared 40% rate with bounded minimum and zero-price handling', () => {
  assert.equal(RUN.ITEM_SELL_RATE, 0.4);
  assert.equal(itemSellPrice({ price: 100 }), 40);
  assert.equal(itemSellPrice({ price: 9 }), 3);
  assert.equal(itemSellPrice({ price: 3 }), 1);
  assert.equal(itemSellPrice({ price: 1 }), 1);
  assert.equal(itemSellPrice({ price: 0 }), 0);
  assert.equal(itemSellPrice({ price: -10 }), 0);
});

test('quest requirement tables and the public stat guide use the requested data', () => {
  assert.equal(RUN.GOLD_REWARD_MULTIPLIER, 1.25);
  assert.equal(QUEST_TYPE_DEFS.clear.target, 15);
  assert.equal(QUEST_TYPE_DEFS.collect.target, 5);
  assert.equal(QUEST_TYPE_DEFS.survive.duration, 25);
  assert.equal(QUEST_TYPE_DEFS.boss.target, 1);
  assert.deepEqual(QUEST_REQUIREMENTS_BY_DIFFICULTY, {
    1: {
      clear: { target: 10 },
      collect: { target: 3 },
      survive: { duration: 15 },
    },
    2: {
      clear: { target: 15 },
      collect: { target: 5 },
      survive: { duration: 25 },
    },
    3: {
      clear: { target: 25 },
      collect: { target: 8 },
      survive: { duration: 40 },
    },
  });
  assert.deepEqual(STAT_KEYS, ['might', 'agility', 'spirit', 'intellect']);
  assert.deepEqual(Object.keys(STAT_DEFS), STAT_KEYS);
  assert.deepEqual(STAT_DEFS, {
    might: {
      label: 'Might',
      damagePerPoint: 2,
      description: '+2 damage per point above 1.',
    },
    agility: {
      label: 'Agility',
      speedPerPoint: 4,
      attackSpeedPerPoint: 0.06,
      description: '+4 movement speed and +6% attack speed per point above 1.',
    },
    spirit: {
      label: 'Spirit',
      maxHpPerPoint: 8,
      healingPerPoint: 2,
      description: '+8 max HP and +2 healing power per point above 1.',
    },
    intellect: {
      label: 'Intellect',
      skillPowerPerPoint: 0.12,
      healingPerPoint: 1,
      description: '+12% skill power and +1 healing power per point above 1.',
    },
  });
});

test('equipment has eight independent slots including weapon and two rings', () => {
  const equipment = createEmptyEquipment();
  assert.equal(EQUIPMENT_SLOTS.length, 8);
  assert.deepEqual(Object.keys(equipment), ['weapon', 'boots', 'chest', 'gauntlets', 'helmet', 'necklace', 'ring1', 'ring2']);
  assert.equal(equipment.weapon, null);
  assert.equal(equipment.ring1, null);
  assert.equal(equipment.ring2, null);
});

test('derived stats use instance equipment and stack both rings', () => {
  const actor = {
    classId: 'leader',
    level: 1,
    stats: { ...CLASS_DEFS.leader.baseStats },
    equipment: createEmptyEquipment(),
  };
  const baseline = deriveCombatStats(actor);
  actor.equipment.ring1 = { affixes: { might: 1, damage: 2 } };
  actor.equipment.ring2 = { affixes: { might: 1, damage: 3 } };
  actor.equipment.weapon = { affixes: { intellect: 2, skillPower: 0.2 } };
  const equipped = deriveCombatStats(actor);
  assert.equal(equipped.stats.might, baseline.stats.might + 2);
  assert.equal(equipped.damage, baseline.damage + 9);
  assert.equal(equipped.stats.intellect, baseline.stats.intellect + 2);
  assert.ok(equipped.skillPower > baseline.skillPower);
});

test('STAT_DEFS coefficients preserve per-point combat deltas for all four stats', () => {
  const actorWithStats = (stats) => ({
    classId: 'leader',
    level: 1,
    stats: { might: 1, agility: 1, spirit: 1, intellect: 1, ...stats },
    equipment: createEmptyEquipment(),
  });
  const baseline = deriveCombatStats(actorWithStats({}));
  const might = deriveCombatStats(actorWithStats({ might: 2 }));
  const agility = deriveCombatStats(actorWithStats({ agility: 2 }));
  const spirit = deriveCombatStats(actorWithStats({ spirit: 2 }));
  const intellect = deriveCombatStats(actorWithStats({ intellect: 2 }));

  assert.equal(might.damage - baseline.damage, STAT_DEFS.might.damagePerPoint);
  assert.equal(agility.speed - baseline.speed, STAT_DEFS.agility.speedPerPoint);
  assert.ok(Math.abs(agility.attackInterval - baseline.attackInterval / (1 + STAT_DEFS.agility.attackSpeedPerPoint)) < 1e-12);
  assert.equal(spirit.maxHp - baseline.maxHp, STAT_DEFS.spirit.maxHpPerPoint);
  assert.equal(spirit.healPower - baseline.healPower, STAT_DEFS.spirit.healingPerPoint);
  assert.ok(Math.abs((intellect.skillPower - baseline.skillPower) - STAT_DEFS.intellect.skillPowerPerPoint) < 1e-12);
  assert.equal(intellect.healPower - baseline.healPower, STAT_DEFS.intellect.healingPerPoint);
});

test('seeded RNG is repeatable and IDs are unique', () => {
  const first = createRng(12345);
  const second = createRng(12345);
  const firstSequence = Array.from({ length: 8 }, () => nextRandom(first));
  const secondSequence = Array.from({ length: 8 }, () => nextRandom(second));
  assert.deepEqual(firstSequence, secondSequence);
  assert.equal(randomInt(createRng(7), 2, 4) >= 2, true);
  const state = { nextId: 0 };
  assert.equal(nextId(state, 'item'), 'item-1');
  assert.equal(nextId(state, 'item'), 'item-2');
  assert.equal(nextId(state, 'actor'), 'actor-3');
});

test('scene catalog has exactly twelve data-only IDs and fixed boss mappings', () => {
  const ids = [
    'sewer', 'cave', 'hallway', 'castle-hallway', 'dragon-den',
    'necromancer-main-room', 'cultist-ritual-room', 'forest', 'graveyard',
    'arcane-library', 'sunlit-ruins', 'mushroom-grotto',
  ];
  assert.deepEqual(Object.keys(SCENE_DEFS), ids);
  assert.deepEqual(BOSS_SCENE_IDS, {
    dragon: 'dragon-den',
    necromancer: 'necromancer-main-room',
    cult: 'cultist-ritual-room',
  });

  for (const id of ids) {
    const definition = SCENE_DEFS[id];
    assert.equal(definition.id, id);
    assert.ok(Array.isArray(definition.types) && definition.types.length > 0);
    assert.ok(definition.types.some((type) => type !== 'boss'), `${id} needs a normal pool`);
    assert.ok(definition.types.every((type) => ['clear', 'collect', 'survive', 'boss'].includes(type)));
    assert.ok(Array.isArray(definition.tiers) && definition.tiers.length > 0);
    assert.ok(definition.tiers.every((tier) => Number.isInteger(tier) && tier >= 1 && tier <= 3));
    assert.ok(Number.isFinite(definition.baseWeight) && definition.baseWeight > 0);
    for (const key of ['questTagWeights', 'activeStoryWeights']) {
      const weights = definition[key];
      assert.deepEqual(Object.keys(weights).sort(), ['cult', 'dragon', 'necromancer']);
      for (const value of Object.values(weights)) {
        assert.equal(typeof value, 'number');
        assert.ok(Number.isFinite(value) && value >= 0);
      }
    }
    assert.ok(Object.values(definition.questTagWeights).some((weight) => weight > 0));
  }
  for (const sceneId of Object.values(BOSS_SCENE_IDS)) assert.ok(SCENE_DEFS[sceneId]);
});

test('provisional class ranges preserve ranged classes and independent skill radii', () => {
  assert.equal(CLASS_DEFS.leader.base.range, 38);
  assert.equal(CLASS_DEFS.vanguard.base.range, 42);
  assert.equal(CLASS_DEFS.rogue.base.range, 30);
  assert.equal(CLASS_DEFS.rogue.base.projectile, true);
  assert.equal(CLASS_DEFS.rogue.base.projectileKind, 'dagger');
  assert.equal(CLASS_DEFS.rogue.role, 'melee');
  assert.deepEqual([
    CLASS_DEFS.mender.base.range,
    CLASS_DEFS.arcanist.base.range,
    CLASS_DEFS.ranger.base.range,
  ], [105, 125, 135]);
  assert.equal(CLASS_DEFS.leader.skills[0].radius, 38);
  assert.equal(CLASS_DEFS.vanguard.skills[0].radius, 30);
  assert.equal(CLASS_DEFS.rogue.skills[0].radius, 25);
  assert.equal(CLASS_DEFS.arcanist.skills[1].radius, 48);
  assert.equal(CLASS_DEFS.leader.skills[0].radiusFromRange, undefined);
});

test('equipment range affixes stack from leader 38 to 57 with +19', () => {
  const actor = {
    classId: 'leader',
    level: 1,
    stats: { ...CLASS_DEFS.leader.baseStats },
    equipment: createEmptyEquipment(),
  };
  assert.equal(deriveCombatStats(actor).range, 38);
  actor.equipment.weapon = { affixes: { range: 6 } };
  actor.equipment.necklace = { affixes: { range: 5 } };
  actor.equipment.ring1 = { affixes: { range: 4 } };
  actor.equipment.ring2 = { affixes: { range: 4 } };
  assert.equal(deriveCombatStats(actor).range, 57);
});

test('questline definitions are independent, data-driven, and include draft story content', () => {
  assert.deepEqual(STORY_IDS, ['dragon', 'necromancer', 'cult']);
  assert.equal(DEFAULT_STORY_ID, 'dragon');
  assert.equal(new Set(STORY_IDS.map((id) => STORY_DEFS[id].description)).size, STORY_IDS.length);
  assert.equal(new Set(STORY_IDS.map((id) => STORY_DEFS[id].heroTitle)).size, STORY_IDS.length);
  for (const id of STORY_IDS) {
    const definition = STORY_DEFS[id];
    assert.equal(definition.id, id);
    assert.equal(definition.requiredQuests, 10);
    assert.equal(BOSS_SCENE_IDS[id], definition.bossSceneId);
    assert.ok(definition.description.length > 0);
    assert.ok(definition.heroTitle.length > 0);
    assert.ok(definition.epilogue.length > 0);
    assert.deepEqual(Object.keys(definition.milestones), ['3', '6', '9', '10']);
    for (const position of [3, 6, 9, 10]) {
      assert.ok(definition.milestones[position].title.length > 0);
      assert.ok(definition.milestones[position].description.length > 0);
      assert.ok(Object.isFrozen(definition.milestones[position]));
    }
  }
});

test('questline helpers use the locked line and separate main progress from total quests', () => {
  const state = { story: 'necromancer', mainProgress: 9, questIndex: 99 };
  const snapshot = JSON.stringify(state);
  assert.equal(getQuestline(state), STORY_DEFS.necromancer);
  assert.equal(getQuestline({ questlineId: 'cult' }), STORY_DEFS.cult);
  assert.equal(getQuestline({}), STORY_DEFS[DEFAULT_STORY_ID]);
  assert.equal(mainQuestsRequired(state), 10);
  assert.equal(isBossUnlocked(state), false);
  assert.equal(isBossUnlocked({ ...state, mainProgress: 10 }), true);
  assert.equal(isBossUnlocked({ story: 'dragon', mainProgress: 0, questIndex: 100 }), false);
  assert.equal(isMainQuest(state, { story: 'necromancer' }), true);
  assert.equal(isMainQuest(state, { story: 'dragon' }), false);
  assert.equal(isMainQuest(state, { story: 'dragon', main: true }), true);
  assert.equal(isMainQuest(state, { story: 'necromancer', main: false }), false);
  assert.equal(isMainQuest(state, { story: 'necromancer', finalBoss: true }), false);
  assert.equal(isMainQuest(state, { story: 'necromancer', finalBoss: true, main: true }), false);
  assert.equal(JSON.stringify(state), snapshot);
});

test('Peril modifiers are frozen data, stack at 4 and 8, and expose the next threshold', () => {
  const neutral = { hpMultiplier: 1, damageMultiplier: 1, attackSpeedMultiplier: 1, speedMultiplier: 1 };
  assert.equal(PERIL.MAX, 10);
  assert.ok(Object.isFrozen(PERIL));
  assert.ok(Object.isFrozen(PERIL.MODIFIERS));
  assert.deepEqual(PERIL.MODIFIERS.map((modifier) => modifier.id), ['empowered', 'relentless']);
  assert.deepEqual(PERIL.MODIFIERS.map((modifier) => modifier.name), ['Empowered', 'Relentless']);
  assert.deepEqual(PERIL.MODIFIERS.map((modifier) => modifier.threshold), [4, 8]);
  for (const modifier of PERIL.MODIFIERS) assert.ok(Object.isFrozen(modifier));
  assert.deepEqual(perilModifiersFor(0), neutral);
  assert.deepEqual(perilModifiersFor(3), neutral);
  assert.deepEqual(perilModifiersFor(4), { ...neutral, hpMultiplier: 1.25, damageMultiplier: 1.15 });
  assert.deepEqual(perilModifiersFor(7), { ...neutral, hpMultiplier: 1.25, damageMultiplier: 1.15 });
  assert.deepEqual(perilModifiersFor(8), {
    hpMultiplier: 1.25,
    damageMultiplier: 1.15,
    attackSpeedMultiplier: 1.2,
    speedMultiplier: 1.1,
  });
  assert.deepEqual(perilModifiersFor(10), perilModifiersFor(8));
  assert.equal(nextPerilModifier(0).name, 'Empowered');
  assert.equal(nextPerilModifier(4).name, 'Relentless');
  assert.equal(nextPerilModifier(8), null);
  assert.equal(nextPerilModifier(10), null);
  assert.deepEqual(activePerilModifierNames(0), []);
  assert.deepEqual(activePerilModifierNames(4), ['Empowered']);
  assert.deepEqual(activePerilModifierNames(8), ['Empowered', 'Relentless']);
  assert.equal(perilConsequenceFor(0), '4 Peril: Final boss +25% maximum HP and +15% damage.');
  assert.equal(perilConsequenceFor(4), '8 Peril: Final boss +20% attack speed and +10% movement speed.');
  assert.equal(perilConsequenceFor(8), '10 Peril: the kingdom falls.');
  for (const modifier of PERIL.MODIFIERS) assert.ok(modifier.description.length > 0);
  const changed = perilModifiersFor(4);
  changed.hpMultiplier = 99;
  assert.equal(perilModifiersFor(4).hpMultiplier, 1.25);
});
