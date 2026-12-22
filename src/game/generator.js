import {
  CLASS_DEFS,
  COMPANION_CLASS_IDS,
  BOSS_SCENE_IDS,
  DEFAULT_STORY_ID,
  DIFFICULTY_NAMES,
  FAME_THRESHOLDS,
  PLAYER_LEVEL_THRESHOLDS,
  ITEM_SLOT_TYPES,
  QUEST_REQUIREMENTS_BY_DIFFICULTY,
  QUEST_TYPE_DEFS,
  RARITY_DEFS,
  RUN,
  SCENE_DEFS,
  STAT_KEYS,
  STORY_DEFS,
  STORY_IDS,
  characterQuestXp,
  clamp,
  createEmptyEquipment,
  fameTierFor,
  getQuestline,
  playerQuestXp,
} from './config.js';
import { nextId } from './id.js';
import { chance, createRng, pick, randomFloat, randomInt, shuffle } from './rng.js';

const ADVENTURER_FIRST_NAMES = Object.freeze([
  'Aela', 'Brann', 'Cael', 'Dara', 'Edan', 'Faye', 'Galen', 'Hala',
  'Ilya', 'Joren', 'Kael', 'Liora', 'Mira', 'Nyle', 'Orin', 'Pella',
  'Quin', 'Rhea', 'Soren', 'Tala', 'Ulric', 'Vesa', 'Wren', 'Yara', 'Zane',
]);

const ADVENTURER_LAST_NAMES = Object.freeze([
  'Ashford', 'Briar', 'Coppervein', 'Dusk', 'Emberfall', 'Farrow', 'Glimmer',
  'Holloway', 'Ironwood', 'Juniper', 'Kestrel', 'Larkspur', 'Moss', 'Nightingale',
  'Oakenshield', 'Pike', 'Quill', 'Raven', 'Stonebrook', 'Thorn', 'Vale',
  'Wilder', 'Yarrow',
]);

const NORMAL_QUEST_TYPES = Object.freeze(['clear', 'collect', 'survive']);
const RARITY_IDS = Object.freeze(Object.keys(RARITY_DEFS));
const CLASS_IDS = Object.freeze(Object.keys(CLASS_DEFS));

// Fame changes the availability of rarities, while player level gates requirements.
// The design does not prescribe exact content tables for each fame tier.
const RARITY_WEIGHTS_BY_TIER = Object.freeze([
  Object.freeze({ common: 70, uncommon: 25, rare: 5, epic: 0, legendary: 0 }),
  Object.freeze({ common: 34, uncommon: 35, rare: 20, epic: 5, legendary: 6 }),
  Object.freeze({ common: 15, uncommon: 30, rare: 35, epic: 10, legendary: 10 }),
  Object.freeze({ common: 8, uncommon: 20, rare: 37, epic: 20, legendary: 15 }),
]);

// Fixed bundles keep the high price tied to a reliable payoff, even at party level one.
const LEGENDARY_ITEMS = Object.freeze({
  weapon: { name: 'Oathbreaker', price: 300, affixes: { damage: 18, crit: 0.2, skillPower: 0.35 } },
  boots: { name: 'Wraithstep', price: 240, affixes: { speed: 24, haste: 0.32, maxHp: 36 } },
  chest: { name: 'Black Sun Plate', price: 290, affixes: { maxHp: 90, armor: 8, spirit: 5 } },
  gauntlets: { name: 'Titan Grips', price: 270, affixes: { might: 6, damage: 9, haste: 0.24 } },
  helmet: { name: 'Ashen Crown', price: 260, affixes: { maxHp: 60, intellect: 6, skillPower: 0.4 } },
  necklace: { name: 'Ember of Dawn', price: 250, affixes: { spirit: 7, skillPower: 0.45, haste: 0.22 } },
  ring: { name: 'Eclipse Signet', price: 280, affixes: { damage: 12, haste: 0.3, crit: 0.18 } },
});

const SLOT_BASE_PRICES = Object.freeze({
  weapon: 18,
  boots: 12,
  chest: 16,
  gauntlets: 10,
  helmet: 12,
  necklace: 14,
  ring: 10,
});

const ITEM_BASE_NAMES = Object.freeze({
  weapon: Object.freeze(['Ember Blade', 'Ashwood Staff', 'Guild Saber', 'Cinder Focus', 'Thorn Maul']),
  boots: Object.freeze(['Scout Boots', 'Dustwalkers', 'Swiftstep Boots', 'Moss Treads']),
  chest: Object.freeze(['Oathplate', 'Bramble Coat', 'Ironweave Vest', 'Ember Guard']),
  gauntlets: Object.freeze(['Stonefist Gauntlets', 'Duelist Grips', 'Ashgloves', 'Kestrel Claws']),
  helmet: Object.freeze(['Watchful Helm', 'Moonshadow Hood', 'Ironbrow Cap', 'Starfall Circlet']),
  necklace: Object.freeze(['Guild Torque', 'Amber Pendant', 'Whispering Chain', 'Dawnstone Necklace']),
  ring: Object.freeze(['Oath Ring', 'Ember Signet', 'Whisper Band', 'Thorn Circle', 'Wayfarer Ring']),
});

const ITEM_PREFIXES = Object.freeze(['Ashen', 'Dawn', 'Glimmer', 'Iron', 'Moon', 'Moss', 'Ember', 'Wayfarer']);
const ITEM_SUFFIXES = Object.freeze(['of the Oath', 'of Embers', 'of the Vale', 'of Quiet Stars', 'of the Wilds', 'of Returning']);

const AFFIX_POOLS = Object.freeze({
  weapon: Object.freeze([
    { key: 'damage', min: 2, max: 5 },
    { key: 'might', min: 1, max: 2 },
    { key: 'intellect', min: 1, max: 2 },
    { key: 'haste', min: 0.03, max: 0.08, fraction: true },
    { key: 'skillPower', min: 0.05, max: 0.12, fraction: true },
    { key: 'crit', min: 0.02, max: 0.06, fraction: true },
    { key: 'range', min: 2, max: 6 },
  ]),
  boots: Object.freeze([
    { key: 'speed', min: 3, max: 8 },
    { key: 'agility', min: 1, max: 2 },
    { key: 'haste', min: 0.02, max: 0.06, fraction: true },
    { key: 'armor', min: 1, max: 3 },
  ]),
  chest: Object.freeze([
    { key: 'maxHp', min: 6, max: 14 },
    { key: 'armor', min: 2, max: 5 },
    { key: 'spirit', min: 1, max: 2 },
    { key: 'heal', min: 1, max: 3 },
  ]),
  gauntlets: Object.freeze([
    { key: 'might', min: 1, max: 2 },
    { key: 'damage', min: 1, max: 4 },
    { key: 'armor', min: 1, max: 3 },
    { key: 'crit', min: 0.02, max: 0.05, fraction: true },
    { key: 'haste', min: 0.02, max: 0.05, fraction: true },
  ]),
  helmet: Object.freeze([
    { key: 'intellect', min: 1, max: 2 },
    { key: 'spirit', min: 1, max: 2 },
    { key: 'maxHp', min: 4, max: 10 },
    { key: 'armor', min: 1, max: 3 },
    { key: 'skillPower', min: 0.04, max: 0.1, fraction: true },
  ]),
  necklace: Object.freeze([
    { key: 'spirit', min: 1, max: 2 },
    { key: 'intellect', min: 1, max: 2 },
    { key: 'heal', min: 2, max: 5 },
    { key: 'skillPower', min: 0.05, max: 0.12, fraction: true },
    { key: 'range', min: 2, max: 5 },
  ]),
  ring: Object.freeze([
    { key: 'might', min: 1, max: 2 },
    { key: 'agility', min: 1, max: 2 },
    { key: 'spirit', min: 1, max: 2 },
    { key: 'intellect', min: 1, max: 2 },
    { key: 'maxHp', min: 3, max: 8 },
    { key: 'damage', min: 1, max: 3 },
    { key: 'haste', min: 0.02, max: 0.05, fraction: true },
    { key: 'heal', min: 1, max: 3 },
    { key: 'skillPower', min: 0.03, max: 0.08, fraction: true },
    { key: 'crit', min: 0.01, max: 0.04, fraction: true },
    { key: 'range', min: 1, max: 4 },
  ]),
});

const AFFIX_LABELS = Object.freeze({
  might: 'Might',
  agility: 'Agility',
  spirit: 'Spirit',
  intellect: 'Intellect',
  maxHp: 'Max HP',
  damage: 'Damage',
  speed: 'Speed',
  haste: 'Haste',
  armor: 'Armor',
  heal: 'Healing',
  skillPower: 'Skill power',
  crit: 'Crit',
  range: 'Range',
});

const AFFIX_KEYS = new Set(Object.keys(AFFIX_LABELS));

function asOptions(options) {
  return options && typeof options === 'object' ? options : {};
}

function hasOwn(record, key) {
  return typeof key === 'string' && Object.prototype.hasOwnProperty.call(record, key);
}

function numberOr(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function boundedInteger(value, min, max, fallback = min) {
  return clamp(Math.round(numberOr(value, fallback)), min, max);
}

function countOr(value, fallback) {
  return Math.max(0, Math.floor(numberOr(value, fallback)));
}

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim() ? value : null;
}

function fameTier(state, options) {
  const requestedTier = options.tier ?? options.fameTier;
  if (requestedTier !== undefined && requestedTier !== null) {
    return boundedInteger(requestedTier, 1, FAME_THRESHOLDS.length, 1);
  }
  return fameTierFor(numberOr(options.fame ?? (state && state.fame), 0));
}

function randomAdventurerName(rng) {
  return `${pick(rng, ADVENTURER_FIRST_NAMES)} ${pick(rng, ADVENTURER_LAST_NAMES)}`;
}

function adventurerLevel(state, options) {
  if (options.level !== undefined && options.level !== null) {
    return boundedInteger(options.level, 1, RUN.MAX_CHARACTER_LEVEL, 1);
  }
  const first = boundedInteger(options.minLevel, 1, RUN.MAX_CHARACTER_LEVEL, 1);
  const second = boundedInteger(options.maxLevel ?? options.levelCap, 1, RUN.MAX_CHARACTER_LEVEL, RUN.MAX_CHARACTER_LEVEL);
  let min = Math.min(first, second);
  let max = Math.max(first, second);
  const playerLevel = options.playerLevel ?? (state && state.playerLevel);
  if (playerLevel !== undefined && playerLevel !== null) {
    max = Math.min(max, boundedInteger(playerLevel, 1, RUN.MAX_CHARACTER_LEVEL, 1));
  }
  const hasFameTier = options.fame !== undefined
    || options.fameTier !== undefined
    || options.tier !== undefined
    || (state && state.fame !== undefined);
  if (hasFameTier) {
    // Higher fame opens higher hire levels; player level remains a separate gate.
    max = Math.min(max, Math.min(RUN.MAX_CHARACTER_LEVEL, fameTier(state, options) + 1));
  }
  max = Math.max(1, max);
  min = Math.min(min, max);
  return randomInt(state.rng, min, max);
}

export function generateAdventurer(state, options = {}) {
  const opts = asOptions(options);
  const requestedClass = opts.classId ?? opts.class;
  const classId = hasOwn(CLASS_DEFS, requestedClass) ? requestedClass : pick(state.rng, COMPANION_CLASS_IDS);
  const definition = CLASS_DEFS[classId];
  const level = adventurerLevel(state, opts);
  const stats = {};

  for (const key of STAT_KEYS) {
    const base = numberOr(definition.baseStats[key], 1);
    stats[key] = opts.stats && opts.stats[key] !== undefined
      ? boundedInteger(opts.stats[key], 1, 5, base)
      : clamp(base + randomInt(state.rng, -1, 1), 1, 5);
  }

  const totalStats = STAT_KEYS.reduce((total, key) => total + stats[key], 0);
  const name = nonEmptyString(opts.name) || randomAdventurerName(state.rng);

  return {
    id: nextId(state, 'actor'),
    name,
    classId,
    level,
    xp: 0,
    stats,
    equipment: createEmptyEquipment(),
    price: 35 + 25 * level + 3 * totalStats,
  };
}

export function generateHireOffers(state, options = {}) {
  const opts = typeof options === 'number' ? { count: options } : asOptions(options);
  const count = countOr(opts.count ?? opts.offerCount ?? opts.limit, RUN.HIRE_OFFERS);
  const actorOptions = { ...opts };
  delete actorOptions.count;
  delete actorOptions.offerCount;
  delete actorOptions.limit;

  // Each offer is independent: duplicates are allowed and no class is forced.
  return Array.from({ length: count }, () => generateAdventurer(state, actorOptions));
}

function itemSlot(rng, options) {
  const requested = options.slot ?? options.slotType;
  if (requested === 'ring1' || requested === 'ring2') return 'ring';
  return ITEM_SLOT_TYPES.includes(requested) ? requested : pick(rng, ITEM_SLOT_TYPES);
}

function itemRarity(rng, options, tier) {
  if (hasOwn(RARITY_DEFS, options.rarity)) return options.rarity;
  const weights = RARITY_WEIGHTS_BY_TIER[clamp(tier - 1, 0, RARITY_WEIGHTS_BY_TIER.length - 1)];
  const total = RARITY_IDS.reduce((sum, id) => sum + (weights[id] || 0), 0);
  if (total <= 0) return pick(rng, RARITY_IDS);
  let roll = randomInt(rng, 1, total);
  for (const id of RARITY_IDS) {
    roll -= weights[id] || 0;
    if (roll <= 0) return id;
  }
  return RARITY_IDS[RARITY_IDS.length - 1];
}

function itemLevelRequirement(state, options, defaultLevel) {
  const playerLevel = options.playerLevel ?? (state && state.playerLevel);
  const defaultMax = playerLevel === undefined || playerLevel === null
    ? PLAYER_LEVEL_THRESHOLDS.length
    : boundedInteger(playerLevel, 1, PLAYER_LEVEL_THRESHOLDS.length, 1);
  const max = boundedInteger(
    options.maxLevelRequirement ?? options.maxLevel ?? defaultMax,
    1,
    PLAYER_LEVEL_THRESHOLDS.length,
    defaultMax,
  );
  const min = boundedInteger(
    options.minLevelRequirement ?? options.minLevel ?? 1,
    1,
    max,
    1,
  );
  const requested = options.levelRequirement ?? options.itemLevel ?? options.requirement ?? options.level;
  if (requested !== undefined && requested !== null) {
    return boundedInteger(requested, min, max, min);
  }
  if (defaultLevel !== undefined) return boundedInteger(defaultLevel, min, max, min);
  return randomInt(state.rng, min, max);
}

function itemClassRestriction(rng, options) {
  const requested = options.classRestriction ?? options.classId ?? options.class;
  if (requested === 'any') return 'any';
  if (hasOwn(CLASS_DEFS, requested)) return requested;
  if (requested !== undefined && requested !== null) return 'any';
  if (options.restrictClass === false) return 'any';
  return chance(rng, 0.22) ? pick(rng, CLASS_IDS) : 'any';
}

function explicitAffixes(affixes) {
  if (!affixes || typeof affixes !== 'object' || Array.isArray(affixes)) return null;
  const result = {};
  for (const [key, value] of Object.entries(affixes)) {
    if (!AFFIX_KEYS.has(key) || value === null || value === undefined || value === '') continue;
    const numeric = Number(value);
    if (Number.isFinite(numeric)) result[key] = numeric;
  }
  return Object.keys(result).length ? result : null;
}

function itemAffixes(rng, options, slot, rarity, levelRequirement) {
  const explicit = explicitAffixes(options.affixes);
  if (explicit) return explicit;

  const pool = AFFIX_POOLS[slot];
  const rarityIndex = Math.max(0, RARITY_IDS.indexOf(rarity));
  const randomCount = 1 + (rarityIndex > 0 ? 1 : 0) + (chance(rng, 0.3) ? 1 : 0);
  const count = options.affixCount === undefined || options.affixCount === null
    ? Math.min(pool.length, randomCount)
    : boundedInteger(options.affixCount, 1, pool.length, 1);
  const scale = (1 + rarityIndex * 0.2 + (levelRequirement - 1) * 0.08) * (RARITY_DEFS[rarity].affixScale ?? 1);
  const result = {};

  for (const affix of shuffle(rng, pool).slice(0, count)) {
    const raw = affix.fraction
      ? randomFloat(rng, affix.min, affix.max) * scale
      : randomInt(rng, affix.min, affix.max) * scale;
    result[affix.key] = affix.fraction
      ? Math.max(0.01, Math.round(raw * 100) / 100)
      : Math.max(1, Math.round(raw));
  }
  return result;
}

function itemName(rng, options, slot) {
  const explicit = nonEmptyString(options.name);
  if (explicit) return explicit;
  const base = pick(rng, ITEM_BASE_NAMES[slot]);
  return chance(rng, 0.5)
    ? `${pick(rng, ITEM_PREFIXES)} ${base}`
    : `${base} ${pick(rng, ITEM_SUFFIXES)}`;
}

function affixDescription(affixes) {
  const entries = Object.entries(affixes);
  return entries.length
    ? entries.map(([key, value]) => `${AFFIX_LABELS[key] || key} +${value}`).join(', ')
    : 'No additional effects';
}

function itemDescription(options, rarity, slot, classRestriction, affixes) {
  const explicit = nonEmptyString(options.description);
  if (explicit) return explicit;
  const restriction = classRestriction === 'any'
    ? 'Usable by any class.'
    : `Class restriction: ${CLASS_DEFS[classRestriction].name}.`;
  return `${RARITY_DEFS[rarity].name} ${slot}. ${affixDescription(affixes)}. ${restriction}`;
}

function itemPrice(slot, rarity, levelRequirement, affixes) {
  const base = SLOT_BASE_PRICES[slot] + levelRequirement * 8;
  const affixCost = Object.values(affixes).reduce((total, value) => total + Math.abs(Number(value) || 0) * 2, 0);
  return Math.max(1, Math.round((base + affixCost) * RARITY_DEFS[rarity].multiplier));
}

function requestsArcanistStaff(options) {
  return options.arcanistStaff === true
    || options.forceArcanistStaff === true
    || options.forceStaff === true
    || options.includeStaff === true
    || options.staff === true
    || options.staff === 'arcanist'
    || options.staff === 'arcanistStaff'
    || options.special === 'arcanistStaff'
    || options.special === 'arcanist-staff'
    || options.item === 'arcanistStaff'
    || options.item === 'staff';
}

function createArcanistStaff(state, options) {
  const opts = asOptions(options);
  // The staff is a level-1 speculative purchase unless a caller sets a requirement.
  const levelRequirement = itemLevelRequirement(state, opts, 1);
  const affixes = { intellect: 4, damage: 14, skillPower: 0.25 };
  const name = nonEmptyString(opts.staffName) || nonEmptyString(opts.name) || 'INT Staff of Embers';
  const description = nonEmptyString(opts.staffDescription)
    || nonEmptyString(opts.description)
    || 'Rare Arcanist staff. Intellect +4, Damage +14, Skill power +0.25. Class restriction: Arcanist.';

  return {
    id: nextId(state, 'item'),
    name,
    slot: 'weapon',
    rarity: 'rare',
    levelRequirement,
    classRestriction: 'arcanist',
    affixes,
    price: itemPrice('weapon', 'rare', levelRequirement, affixes),
    description,
  };
}

export function generateItem(state, options = {}) {
  const opts = asOptions(options);
  if (requestsArcanistStaff(opts)) return createArcanistStaff(state, opts);

  const tier = fameTier(state, opts);
  const slot = itemSlot(state.rng, opts);
  const rarity = itemRarity(state.rng, opts, tier);
  const levelRequirement = itemLevelRequirement(state, opts);
  const classRestriction = itemClassRestriction(state.rng, opts);
  const legendary = rarity === 'legendary' ? LEGENDARY_ITEMS[slot] : null;
  const affixes = legendary ? { ...legendary.affixes } : itemAffixes(state.rng, opts, slot, rarity, levelRequirement);
  const name = legendary ? legendary.name : itemName(state.rng, opts, slot);
  const description = itemDescription(opts, rarity, slot, classRestriction, affixes);

  return {
    id: nextId(state, 'item'),
    name,
    slot,
    rarity,
    levelRequirement,
    classRestriction,
    affixes,
    price: legendary ? legendary.price : itemPrice(slot, rarity, levelRequirement, affixes),
    description,
  };
}

export function generateShop(state, options = {}) {
  const opts = typeof options === 'number' ? { count: options } : asOptions(options);
  const count = countOr(opts.count ?? opts.offerCount ?? opts.limit, RUN.SHOP_OFFERS);
  const forcedStaff = requestsArcanistStaff(opts) || opts.staffIndex !== undefined;
  const staffChance = clamp(numberOr(opts.staffChance, 0.12), 0, 1);
  const includeStaff = count > 0 && (forcedStaff || (staffChance > 0 && chance(state.rng, staffChance)));
  let staffIndex = -1;
  if (includeStaff) {
    staffIndex = opts.staffIndex === undefined || opts.staffIndex === null
      ? randomInt(state.rng, 0, count - 1)
      : boundedInteger(opts.staffIndex, 0, count - 1, 0);
  }

  const itemOptions = { ...opts };
  for (const key of [
    'count', 'offerCount', 'limit', 'staffChance', 'staffIndex', 'staffName',
    'staffDescription', 'arcanistStaff', 'forceArcanistStaff', 'forceStaff',
    'includeStaff', 'staff', 'special', 'item',
  ]) delete itemOptions[key];

  return Array.from({ length: count }, (_, index) => (
    index === staffIndex
      ? createArcanistStaff(state, { ...opts, name: opts.staffName, description: opts.staffDescription })
      : generateItem(state, itemOptions)
  ));
}

function storyKey(value) {
  const key = value && typeof value === 'object' ? value.id : value;
  return hasOwn(STORY_DEFS, key) ? key : null;
}

function lockedStory(state) {
  if (!state || typeof state !== 'object') return null;
  return storyKey(state.story ?? state.questlineId);
}

function selectedStory(state, options) {
  const locked = lockedStory(state);
  if (locked) return locked;
  const requested = options.questlineId ?? options.story;
  return storyKey(requested) || getQuestline(state).id || DEFAULT_STORY_ID;
}

function mainProgressFor(state) {
  return Math.max(0, Math.floor(numberOr(state && state.mainProgress, 0)));
}

function milestoneFor(story, position) {
  const milestones = STORY_DEFS[story] && STORY_DEFS[story].milestones;
  const definition = Array.isArray(milestones)
    ? milestones.find((entry) => entry && (entry.position === position || entry.at === position || entry.quest === position))
    : milestones && milestones[position];
  if (!definition) return null;
  return {
    position,
    title: definition.title,
    description: definition.description,
  };
}

function questDifficulty(rng, state, options, main, finalBoss) {
  if (options.difficulty !== undefined && options.difficulty !== null) {
    return boundedInteger(options.difficulty, 1, 3, 1);
  }
  if (main && !finalBoss) {
    const requestedLevel = options.playerLevel ?? (state && state.playerLevel) ?? 1;
    const levelBand = clamp(Math.floor(numberOr(requestedLevel, 1)), 1, 3);
    // Proposed main-offer tuning: one bounded seeded variation around the band.
    return clamp(levelBand + randomInt(rng, -1, 1), 1, 3);
  }
  return randomInt(rng, 1, 3);
}

function questIndex(state, options) {
  const requested = options.index ?? options.questIndex ?? (state && state.questIndex) ?? 0;
  return Math.max(0, Math.floor(numberOr(requested, 0)));
}

function questStory(rng, state, options, main, finalBoss) {
  const selected = selectedStory(state, options);
  if (main || finalBoss) return selected;
  const requested = storyKey(options.story);
  if (requested && requested !== selected) return requested;
  const pool = STORY_IDS.filter((id) => id !== selected);
  // The initial content has three lines; the fallback keeps future one-line
  // definitions total without ever inventing a story ID.
  return pick(rng, pool.length ? pool : [selected]);
}

function rewardBounds(base) {
  return {
    min: Math.max(1, Math.round(base * 0.8)),
    max: Math.max(1, Math.round(base * 1.2)),
  };
}

function baseQuestReward(difficulty, index) {
  const baseGold = Math.round((20 + 15 * difficulty + 2 * index) * RUN.GOLD_REWARD_MULTIPLIER);
  const baseFame = 3 + 2 * difficulty;
  const gold = rewardBounds(baseGold);
  const fame = rewardBounds(baseFame);
  return {
    baseGold,
    baseFame,
    goldMin: gold.min,
    goldMax: gold.max,
    fameMin: fame.min,
    fameMax: fame.max,
  };
}

function createQuestReward(state, difficulty, index) {
  const reward = baseQuestReward(difficulty, index);
  // Resolve each offer once, with independent gold-then-fame seeded draws.
  const gold = clamp(
    Math.max(1, Math.round(reward.baseGold * randomFloat(state.rng, 0.8, 1.2))),
    reward.goldMin,
    reward.goldMax,
  );
  const fame = clamp(
    Math.max(1, Math.round(reward.baseFame * randomFloat(state.rng, 0.8, 1.2))),
    reward.fameMin,
    reward.fameMax,
  );
  return {
    ...reward,
    gold,
    fame,
    goldVariance: gold - reward.baseGold,
    fameVariance: fame - reward.baseFame,
  };
}

function questText(type, story, difficulty, finalBoss, target, duration, milestone = null) {
  const typeDef = QUEST_TYPE_DEFS[type];
  const storyDef = STORY_DEFS[story];
  if (finalBoss) {
    return {
      title: `${storyDef.antagonist} - ${typeDef.name}`,
      description: `${typeDef.description} ${storyDef.antagonist} is the antagonist of ${storyDef.name}.`,
    };
  }
  const objective = type === 'survive'
    ? `${typeDef.description} Duration: ${duration} seconds.`
    : `${typeDef.description} Target: ${target}.`;
  const title = `${DIFFICULTY_NAMES[difficulty]} ${typeDef.name} - ${storyDef.name}`;
  const description = `${objective} Story: ${storyDef.name}.`;
  if (!milestone) return { title, description };
  // Milestone flavor is additive: the generated objective amount remains
  // visible and exactly matches the stored target/duration used by combat.
  return {
    title: `${title} - ${milestone.title}`,
    description: `${description} Milestone: ${milestone.title}. ${milestone.description}`,
  };
}

export function generateQuest(state, options = {}) {
  const opts = asOptions(options);
  const finalBoss = opts.finalBoss === true;
  const selected = selectedStory(state, opts);
  const requestedMain = opts.main === undefined || opts.main === null ? null : Boolean(opts.main);
  // Generic legacy calls without a flag remain side generation unless they
  // explicitly name the selected line. Boards always pass an explicit flag.
  const main = requestedMain === null
    ? (!finalBoss && storyKey(opts.story) === selected)
    : requestedMain;
  const requestedType = opts.type ?? opts.questType;
  const type = finalBoss
    ? 'boss'
    : (NORMAL_QUEST_TYPES.includes(requestedType) ? requestedType : pick(state.rng, NORMAL_QUEST_TYPES));
  const difficulty = questDifficulty(state.rng, state, opts, main, finalBoss);
  const index = questIndex(state, opts);
  const story = questStory(state.rng, state, opts, main, finalBoss);
  const typeDef = QUEST_TYPE_DEFS[type];
  const requirement = QUEST_REQUIREMENTS_BY_DIFFICULTY[difficulty]?.[type] || {};
  const target = numberOr(requirement.target, numberOr(typeDef.target, 0));
  const duration = numberOr(requirement.duration, numberOr(typeDef.duration, 0));
  const position = mainProgressFor(state) + 1;
  const milestone = main && !finalBoss ? milestoneFor(story, position) : null;
  const text = questText(type, story, difficulty, finalBoss, target, duration, milestone);

  return {
    id: nextId(state, 'quest'),
    type,
    title: nonEmptyString(opts.title) || text.title,
    description: nonEmptyString(opts.description) || text.description,
    difficulty,
    index,
    story,
    main,
    milestone,
    finalBoss,
    target,
    duration,
    reward: createQuestReward(state, difficulty, index),
  };
}

export function generateQuestBoard(state, options = {}) {
  const opts = asOptions(options);
  const requestedCount = opts.count ?? opts.offerCount;
  const count = requestedCount === undefined || requestedCount === null
    ? randomInt(state.rng, 2, 3)
    : clamp(countOr(requestedCount, 2), 2, 3);
  const selected = selectedStory(state, opts);
  const questOptions = { ...opts, finalBoss: false, questlineId: selected };
  for (const key of [
    'count', 'offerCount', 'story', 'main',
  ]) delete questOptions[key];

  // Position zero is always the locked line's main contract. Every later
  // offer is explicitly a side contract and draws from other lines only.
  const mainOptions = { ...questOptions, main: true, story: selected };
  const sideOptions = { ...questOptions, main: false };
  return [
    generateQuest(state, mainOptions),
    ...Array.from({ length: count - 1 }, () => generateQuest(state, sideOptions)),
  ];
}

function sceneWeight(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric > 0 ? numeric : 0;
}

function sceneHash(value) {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function selectQuestScene(state, quest) {
  if (!state || !quest || typeof quest !== 'object') return 'hallway';
  const hasSeed = state.seed !== undefined && state.seed !== null && state.seed !== ''
    && Number.isFinite(Number(state.seed));
  const hasId = (typeof quest.id === 'string' || typeof quest.id === 'number')
    && String(quest.id).length > 0;
  if (!hasSeed || !hasId) return 'hallway';

  const pickedStory = storyKey(quest.story);
  const hasSelection = ['questlineId', 'story']
    .some((key) => state[key] !== undefined && state[key] !== null && state[key] !== '');
  if (hasSelection && !lockedStory(state)) return 'hallway';
  if (!pickedStory) return 'hallway';
  // The run's selected line is locked from creation and controls scene weights.
  const activeStory = getQuestline(state).id;
  if (quest.finalBoss === true || quest.type === 'boss') {
    return BOSS_SCENE_IDS[activeStory] || 'hallway';
  }

  const difficulty = Number(quest.difficulty);
  if (!NORMAL_QUEST_TYPES.includes(quest.type)) return 'hallway';
  if (!Number.isInteger(difficulty) || difficulty < 1 || difficulty > 3) return 'hallway';

  const candidates = [];
  for (const [id, definition] of Object.entries(SCENE_DEFS)) {
    if (!definition || !Array.isArray(definition.types) || !Array.isArray(definition.tiers)) continue;
    if (!definition.types.includes(quest.type) || !definition.tiers.includes(difficulty)) continue;
    const weight = sceneWeight(definition.baseWeight)
      + sceneWeight(definition.questTagWeights && definition.questTagWeights[pickedStory])
      + (activeStory ? sceneWeight(definition.activeStoryWeights && definition.activeStoryWeights[activeStory]) : 0);
    if (weight > 0) candidates.push({ id, weight });
  }
  if (!candidates.length) return 'hallway';

  // Scene variation has its own deterministic stream and never touches run RNG/IDs.
  const localRng = createRng(sceneHash(`${String(state.seed)}:${String(quest.id)}`));
  const totalWeight = candidates.reduce((total, candidate) => total + candidate.weight, 0);
  let roll = randomFloat(localRng, 0, totalWeight);
  for (const candidate of candidates) {
    roll -= candidate.weight;
    if (roll <= 0) return candidate.id;
  }
  return candidates[candidates.length - 1].id;
}

function rewardRecord(quest) {
  const difficulty = boundedInteger(quest && quest.difficulty, 1, 3, 1);
  const index = Math.max(0, Math.floor(numberOr(quest && quest.index, 0)));
  const fallback = baseQuestReward(difficulty, index);
  const source = quest && quest.reward && typeof quest.reward === 'object' ? quest.reward : {};
  const baseGold = numberOr(source.baseGold, fallback.baseGold);
  const baseFame = numberOr(source.baseFame, fallback.baseFame);
  const goldMin = Math.max(1, Math.round(numberOr(source.goldMin, rewardBounds(baseGold).min)));
  const goldMax = Math.max(goldMin, Math.round(numberOr(source.goldMax, rewardBounds(baseGold).max)));
  const fameMin = Math.max(1, Math.round(numberOr(source.fameMin, rewardBounds(baseFame).min)));
  const fameMax = Math.max(fameMin, Math.round(numberOr(source.fameMax, rewardBounds(baseFame).max)));
  // Legacy range-only objects deterministically use their base values.
  const gold = numberOr(source.gold, baseGold);
  const fame = numberOr(source.fame, baseFame);
  const goldVariance = numberOr(source.goldVariance, gold - baseGold);
  const fameVariance = numberOr(source.fameVariance, fame - baseFame);
  return {
    baseGold, baseFame, goldMin, goldMax, fameMin, fameMax,
    gold, fame, goldVariance, fameVariance,
  };
}

export function rollQuestReward(state, quest) {
  // Keep the state parameter for engine compatibility; this reader never uses RNG.
  const reward = rewardRecord(quest);
  const difficulty = boundedInteger(quest && quest.difficulty, 1, 3, 1);
  const finalBoss = Boolean(quest && quest.finalBoss);

  return {
    gold: reward.gold,
    fame: reward.fame,
    baseGold: reward.baseGold,
    baseFame: reward.baseFame,
    goldVariance: reward.goldVariance,
    fameVariance: reward.fameVariance,
    xp: playerQuestXp(difficulty, finalBoss),
    characterXp: characterQuestXp(difficulty, finalBoss),
  };
}
