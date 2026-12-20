import {
  WORLD,
  RUN,
  CLASS_DEFS,
  EQUIPMENT_SLOTS,
  STORY_DEFS,
  QUEST_TYPE_DEFS,
  PALETTE,
  clamp,
  partyCapForLevel,
  playerLevelForXp,
  characterLevelForXp,
  dojoCost,
  rerollCost,
  playerQuestXp,
  characterQuestXp,
  createEmptyEquipment,
  deriveCombatStats,
} from './config.js';
import {
  createRng,
  randomFloat,
  randomInt,
  pick,
  chance,
  makeSeed,
} from './rng.js';
import { nextId } from './id.js';
import {
  generateAdventurer,
  generateHireOffers,
  generateShop,
  generateQuest,
  generateQuestBoard,
  selectQuestScene,
  rollQuestReward,
} from './generator.js';

const TAU = Math.PI * 2;
const DASH_TIME = 0.18;
const DASH_COOLDOWN = 1.8;
const DASH_INVULNERABILITY = 0.28;
const MAX_STEP = 0.05;
const STORY_IDS = Object.freeze(['dragon', 'necromancer', 'cult']);
const FORMATION_TEMPLATES = Object.freeze({
  tank: Object.freeze([
    Object.freeze({ forward: 32, side: 0 }),
    Object.freeze({ forward: 24, side: -24 }),
    Object.freeze({ forward: 24, side: 24 }),
    Object.freeze({ forward: -24, side: 0 }),
  ]),
  melee: Object.freeze([
    Object.freeze({ forward: 15, side: -14 }),
    Object.freeze({ forward: 15, side: 14 }),
    Object.freeze({ forward: 4, side: -29 }),
    Object.freeze({ forward: 4, side: 29 }),
  ]),
  back: Object.freeze([
    Object.freeze({ forward: -24, side: -20 }),
    Object.freeze({ forward: -24, side: 20 }),
    Object.freeze({ forward: -42, side: -30 }),
    Object.freeze({ forward: -42, side: 30 }),
  ]),
});
const COMPANION_COMBAT_TUNING = Object.freeze({
  circleRadius: 64,
  rangeRatio: 0.82,
  minFrontlineRange: 16,
  tankNoticeRange: 180,
  meleeNoticeRange: 120,
  minBacklineSafeRange: 64,
  maxBacklineSafeRange: 112,
  backlineMaxOffset: 40,
});
const LEADER_REVIVED_MESSAGE = 'Leader revived. The run continues.';
const RELIC_RESPAWN_DELAY = 2;

function ok(message) {
  return { ok: true, message };
}

function reject(message) {
  return { ok: false, message };
}

function finite(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function normalizeActor(state, actor) {
  if (!actor || typeof actor !== 'object') throw new Error('A generated actor is required.');
  const classId = CLASS_DEFS[actor.classId] ? actor.classId : 'leader';
  const definition = CLASS_DEFS[classId];
  if (!actor.id) actor.id = nextId(state, 'actor');
  actor.name = actor.name || definition.name;
  actor.classId = classId;
  actor.level = clamp(Math.floor(finite(actor.level, 1)), 1, RUN.MAX_CHARACTER_LEVEL);
  actor.xp = Math.max(0, finite(actor.xp, 0));
  actor.stats = { ...definition.baseStats, ...(actor.stats || {}) };
  actor.equipment = { ...createEmptyEquipment(), ...(actor.equipment || {}) };
  actor.price = Math.max(0, finite(actor.price, 0));
  return actor;
}

function createLeader(state) {
  return normalizeActor(state, {
    id: nextId(state, 'actor'),
    name: CLASS_DEFS.leader.name,
    classId: 'leader',
    level: 1,
    xp: 0,
    stats: { ...CLASS_DEFS.leader.baseStats },
    equipment: createEmptyEquipment(),
    price: 0,
  });
}

export function createRun(options = {}) {
  const seed = options.seed === undefined ? makeSeed() : options.seed;
  const rng = createRng(seed);
  const state = {
    phase: 'guild',
    seed: rng.state,
    rng,
    nextId: 0,
    revision: 0,
    gold: RUN.START_GOLD,
    fame: 0,
    playerLevel: 1,
    playerXp: 0,
    partyCap: partyCapForLevel(1),
    party: [],
    hireOffers: [],
    shop: [],
    inventory: [],
    questBoard: [],
    selectedQuestId: null,
    activeQuest: null,
    questIndex: 0,
    questsBeforeBoss: randomInt(rng, RUN.MIN_QUESTS, RUN.MAX_QUESTS),
    storyWeights: { dragon: 0, necromancer: 0, cult: 0 },
    story: null,
    storyRevealed: false,
    rerolls: 0,
    combat: null,
    lastReward: null,
    message: 'Choose a contract and lead the guild.',
  };

  const leader = createLeader(state);
  const companion = normalizeActor(state, generateAdventurer(state, { level: 1 }));
  companion.level = 1;
  companion.xp = 0;
  state.party.push(leader, companion);
  state.hireOffers = Array.from(generateHireOffers(state), (actor) => normalizeActor(state, actor));
  state.shop = Array.from(generateShop(state));
  state.questBoard = Array.from(generateQuestBoard(state));
  return state;
}

export function getPartyCap(state) {
  return partyCapForLevel(state && state.playerLevel);
}

export function getActorStats(actor) {
  return deriveCombatStats(actor);
}

export function getQuestById(state, id) {
  if (!state) return undefined;
  if (state.activeQuest && state.activeQuest.id === id) return state.activeQuest;
  return (state.questBoard || []).find((quest) => quest.id === id);
}

function findById(values, id) {
  return (values || []).find((entry) => entry && entry.id === id);
}

function requireGuild(state) {
  return state.phase === 'guild' ? null : reject('This action is only available in the guild.');
}

function selectQuest(state, payload) {
  const guildRejection = requireGuild(state);
  if (guildRejection) return guildRejection;
  const quest = findById(state.questBoard, payload.questId);
  if (!quest) return reject('That quest is not on the current board.');
  state.selectedQuestId = quest.id;
  return ok(`${quest.title || quest.name || 'Quest'} selected.`);
}

function itemSlotDefinition(slotId) {
  return EQUIPMENT_SLOTS.find((slot) => slot.id === slotId);
}

function equipmentProblem(actor, item, slotId, playerLevel) {
  const slot = itemSlotDefinition(slotId);
  if (!slot) return 'Choose one of the eight equipment slots.';
  if (!item || item.slot !== slot.accepts) return `This item does not fit ${slot.label}.`;
  if (item.classRestriction && item.classRestriction !== 'any' && item.classRestriction !== actor.classId) {
    return `${actor.name} cannot use ${item.name}; it requires ${item.classRestriction}.`;
  }
  const requiredLevel = Math.max(1, Math.floor(finite(item.levelRequirement, 1)));
  if (requiredLevel > finite(playerLevel, 1)) {
    return `${item.name} requires guild level ${requiredLevel}.`;
  }
  return '';
}

function returnableItems(actor) {
  if (!actor || !actor.equipment) return [];
  return EQUIPMENT_SLOTS.map((slot) => actor.equipment[slot.id]).filter(Boolean);
}

function startQuest(state, payload) {
  const guildRejection = requireGuild(state);
  if (guildRejection) return guildRejection;
  const quest = findById(state.questBoard, payload.questId);
  if (!quest) return reject('Choose a quest from the current board first.');
  if (!state.party.length) return reject('The guild needs a leader before starting a quest.');

  const sceneId = selectQuestScene(state, quest);
  state.selectedQuestId = quest.id;
  state.activeQuest = { ...quest, sceneId };
  state.combat = createCombat(state, state.activeQuest);
  state.combat.sceneId = sceneId;
  state.phase = 'action';
  return ok(`${quest.title || quest.name || 'Quest'} started.`);
}

function rerollBoard(state) {
  const guildRejection = requireGuild(state);
  if (guildRejection) return guildRejection;
  const finalBossPending = state.questIndex >= state.questsBeforeBoss
    || state.questBoard.some((quest) => quest.finalBoss);
  if (finalBossPending) return reject('The final boss contract cannot be rerolled.');
  const cost = rerollCost(state.rerolls);
  if (state.gold < cost) return reject(`A board reroll costs ${cost} gold.`);
  state.gold -= cost;
  state.rerolls += 1;
  state.questBoard = Array.from(generateQuestBoard(state));
  state.selectedQuestId = null;
  return ok(`Board rerolled for ${cost} gold.`);
}

function rerollShop(state) {
  const guildRejection = requireGuild(state);
  if (guildRejection) return guildRejection;
  const cost = rerollCost(state.rerolls);
  if (state.gold < cost) return reject(`A shop reroll costs ${cost} gold.`);
  state.gold -= cost;
  state.rerolls += 1;
  state.shop = Array.from(generateShop(state));
  return ok(`Shop rerolled for ${cost} gold.`);
}

function hire(state, payload) {
  const guildRejection = requireGuild(state);
  if (guildRejection) return guildRejection;
  const offer = findById(state.hireOffers, payload.offerId);
  if (!offer) return reject('That hire offer is no longer available.');
  state.partyCap = getPartyCap(state);
  if (state.party.length >= state.partyCap) return reject(`Party cap is ${state.partyCap}.`);
  const price = Math.max(0, finite(offer.price, 0));
  if (state.gold < price) return reject(`Hiring ${offer.name} costs ${price} gold.`);

  state.gold -= price;
  state.party.push(normalizeActor(state, offer));
  state.hireOffers = state.hireOffers.filter((entry) => entry.id !== offer.id);
  return ok(`${offer.name} joined the party.`);
}

function dismiss(state, payload) {
  const guildRejection = requireGuild(state);
  if (guildRejection) return guildRejection;
  const actor = findById(state.party, payload.actorId);
  if (!actor) return reject('That adventurer is not in the party.');
  if (actor.classId === 'leader' || state.party[0] === actor) return reject('The fixed leader cannot be dismissed.');

  const returned = returnableItems(actor);
  if (state.inventory.length + returned.length > RUN.INVENTORY_LIMIT) {
    return reject('Make inventory space before dismissing this adventurer; their gear would be lost.');
  }
  state.party = state.party.filter((entry) => entry.id !== actor.id);
  state.inventory.push(...returned);
  for (const slot of EQUIPMENT_SLOTS) actor.equipment[slot.id] = null;
  return ok(`${actor.name} left the guild; their equipment returned to inventory.`);
}

function buy(state, payload) {
  const guildRejection = requireGuild(state);
  if (guildRejection) return guildRejection;
  const item = findById(state.shop, payload.itemId);
  if (!item) return reject('That item is no longer in the shop.');
  const price = Math.max(0, finite(item.price, 0));
  if (state.gold < price) return reject(`${item.name} costs ${price} gold.`);
  if (state.inventory.length >= RUN.INVENTORY_LIMIT) return reject(`Inventory is full (${RUN.INVENTORY_LIMIT} items).`);

  state.gold -= price;
  state.inventory.push(item);
  state.shop = state.shop.filter((entry) => entry.id !== item.id);

  const compatible = state.party.some((actor) => EQUIPMENT_SLOTS.some((slot) => (
    !equipmentProblem(actor, item, slot.id, state.playerLevel)
  )));
  if (!compatible) {
    return ok(`Bought ${item.name} for ${price} gold. Warning: no current party member can equip it yet.`);
  }
  return ok(`Bought ${item.name} for ${price} gold.`);
}

function equip(state, payload) {
  const guildRejection = requireGuild(state);
  if (guildRejection) return guildRejection;
  const actor = findById(state.party, payload.actorId);
  if (!actor) return reject('That adventurer is not in the party.');
  const itemIndex = state.inventory.findIndex((item) => item.id === payload.itemId);
  if (itemIndex < 0) return reject('That item is not in inventory.');
  const item = state.inventory[itemIndex];
  const problem = equipmentProblem(actor, item, payload.slotId, state.playerLevel);
  if (problem) return reject(problem);

  const previous = actor.equipment[payload.slotId] || null;
  const resultingSize = state.inventory.length - 1 + (previous ? 1 : 0);
  if (resultingSize > RUN.INVENTORY_LIMIT) {
    return reject('Not enough inventory space to return the replaced item.');
  }

  state.inventory.splice(itemIndex, 1);
  if (previous) state.inventory.push(previous);
  actor.equipment[payload.slotId] = item;
  return ok(`${item.name} equipped to ${actor.name}'s ${itemSlotDefinition(payload.slotId).label} slot.`);
}

function unequip(state, payload) {
  const guildRejection = requireGuild(state);
  if (guildRejection) return guildRejection;
  const actor = findById(state.party, payload.actorId);
  if (!actor) return reject('That adventurer is not in the party.');
  const slot = itemSlotDefinition(payload.slotId);
  if (!slot) return reject('Choose one of the eight equipment slots.');
  const item = actor.equipment[payload.slotId];
  if (!item) return reject(`${slot.label} is already empty.`);
  if (state.inventory.length >= RUN.INVENTORY_LIMIT) return reject('Inventory is full; the item was not unequipped.');

  actor.equipment[payload.slotId] = null;
  state.inventory.push(item);
  return ok(`${item.name} returned to inventory.`);
}

function train(state, payload) {
  const guildRejection = requireGuild(state);
  if (guildRejection) return guildRejection;
  const actor = findById(state.party, payload.actorId);
  if (!actor) return reject('That adventurer is not in the party.');
  if (actor.level >= RUN.MAX_CHARACTER_LEVEL) return reject(`${actor.name} is already level ${RUN.MAX_CHARACTER_LEVEL}.`);
  const cost = dojoCost(actor.level);
  if (state.gold < cost) return reject(`Dojo training costs ${cost} gold.`);

  state.gold -= cost;
  actor.level += 1;
  return ok(`${actor.name} trained to level ${actor.level} for ${cost} gold.`);
}

function recoverCombatParty(state) {
  const combat = state.combat;
  if (!combat) return;
  const roster = new Map(state.party.map((actor) => [actor.id, actor]));
  for (const member of combat.party) {
    const actor = roster.get(member.actorId);
    if (actor) {
      member.level = actor.level;
      member.maxHp = deriveCombatStats(actor).maxHp;
    }
    member.hp = member.maxHp;
    member.down = false;
    member.flash = 0;
    member.guard = 0;
    member.invulnerability = 0;
    member.attackTimer = 0;
    for (const key of Object.keys(member.skillTimers)) member.skillTimers[key] = 0;
  }
  combat.leaderDown = false;
  combat.dashCooldown = 0;
  combat.dashTime = 0;
  combat.invulnerability = 0;
}

function continueRun(state) {
  if (state.phase !== 'result') return reject('There is no completed quest to continue from.');
  const finalBoss = state.questIndex >= state.questsBeforeBoss;
  const leaderDowned = Boolean(state.lastReward && state.lastReward.leaderDowned);
  recoverCombatParty(state);
  state.questBoard = finalBoss ? [generateQuest(state, { finalBoss: true, story: state.story, index: state.questIndex })] : Array.from(generateQuestBoard(state));
  state.hireOffers = Array.from(generateHireOffers(state), (actor) => normalizeActor(state, actor));
  state.shop = Array.from(generateShop(state));
  state.selectedQuestId = null;
  state.activeQuest = null;
  state.combat = null;
  state.lastReward = null;
  state.rerolls = 0;
  state.partyCap = getPartyCap(state);
  state.phase = 'guild';
  return ok(leaderDowned
    ? LEADER_REVIVED_MESSAGE
    : (finalBoss ? 'The final antagonist awaits.' : 'A new guild hub and quest board are ready.'));
}

function resetInPlace(state) {
  const fresh = createRun();
  for (const key of Object.keys(state)) delete state[key];
  Object.assign(state, fresh);
}

function newRun(state) {
  resetInPlace(state);
  return ok('A new run has begun.');
}

export function act(state, action, payload = {}) {
  if (!state || typeof state !== 'object') return reject('Invalid run state.');
  const input = payload && typeof payload === 'object' ? payload : {};
  let result;
  switch (action) {
    case 'selectQuest': result = selectQuest(state, input); break;
    case 'startQuest': result = startQuest(state, input); break;
    case 'rerollBoard': result = rerollBoard(state); break;
    case 'rerollShop': result = rerollShop(state); break;
    case 'hire': result = hire(state, input); break;
    case 'dismiss': result = dismiss(state, input); break;
    case 'buy': result = buy(state, input); break;
    case 'equip': result = equip(state, input); break;
    case 'unequip': result = unequip(state, input); break;
    case 'train': result = train(state, input); break;
    case 'continue': result = continueRun(state); break;
    case 'newRun': result = newRun(state); break;
    default: result = reject(`Unknown action: ${action}.`);
  }
  state.revision = Math.max(0, finite(state.revision, 0)) + 1;
  state.message = result.message;
  return result;
}

function questType(quest) {
  return quest.type === 'boss' || quest.finalBoss ? 'boss' : (quest.type || 'clear');
}

function questTarget(quest, type) {
  const definition = QUEST_TYPE_DEFS[type] || QUEST_TYPE_DEFS.clear;
  return Math.max(1, Math.floor(finite(quest.target, definition.target || 1)));
}

function questDuration(quest) {
  return Math.max(1, finite(quest.duration, QUEST_TYPE_DEFS.survive.duration));
}

function questDifficulty(quest) {
  return clamp(Math.floor(finite(quest.difficulty, 1)), 1, 3);
}

function combatRadius(classId) {
  return { leader: 11, vanguard: 12, mender: 9, arcanist: 9, ranger: 10, rogue: 9 }[classId] || 10;
}

function createCombatant(state, actor, index) {
  const derived = deriveCombatStats(actor);
  const definition = CLASS_DEFS[actor.classId] || CLASS_DEFS.leader;
  const angle = (index / Math.max(1, state.party.length)) * TAU;
  const spread = index === 0 ? 0 : 30 + index * 5;
  const skillTimers = {};
  for (const skill of definition.skills) skillTimers[skill.id] = 0;
  return {
    id: nextId(state, 'combatant'),
    actorId: actor.id,
    name: actor.name,
    classId: actor.classId,
    level: actor.level,
    x: clamp(WORLD.WIDTH / 2 + Math.cos(angle) * spread, 20, WORLD.WIDTH - 20),
    y: clamp(WORLD.HEIGHT / 2 + 35 + Math.sin(angle) * spread, 20, WORLD.HEIGHT - 20),
    r: combatRadius(actor.classId),
    hp: derived.maxHp,
    maxHp: derived.maxHp,
    speed: derived.speed,
    damage: derived.damage,
    range: derived.range,
    attackInterval: derived.attackInterval,
    attackTimer: 0,
    skillTimers,
    down: false,
    flash: 0,
    faceX: index === 0 ? 1 : 0,
    faceY: index === 0 ? 0 : 1,
    mark: 0,
    guard: 0,
    healPower: derived.healPower,
    skillPower: derived.skillPower,
    armor: derived.armor,
    crit: derived.crit,
    guardReduction: 0,
    invulnerability: 0,
  };
}

function createCombat(state, quest) {
  const type = questType(quest);
  const combat = {
    quest,
    time: 0,
    party: state.party.map((actor, index) => createCombatant(state, actor, index)),
    enemies: [],
    projectiles: [],
    zones: [],
    relics: [],
    relicQueue: [],
    relicRespawnTimer: 0,
    effects: [],
    formationDirX: 1,
    formationDirY: 0,
    dashCooldown: 0,
    dashTime: 0,
    invulnerability: 0,
    spawnTimer: 0.8,
    kills: 0,
    collected: 0,
    objectiveProgress: 0,
    leaderDown: false,
    over: false,
  };
  const difficulty = questDifficulty(quest);

  if (type === 'collect') {
    const target = questTarget(quest, type);
    const positions = [];
    for (let index = 0; index < target; index += 1) {
      positions.push({
        x: randomFloat(state.rng, 28, WORLD.WIDTH - 28),
        y: randomFloat(state.rng, 28, WORLD.HEIGHT - 28),
      });
    }
    combat.relics = positions.slice(0, 1);
    combat.relicQueue = positions.slice(1);
    for (let index = 0; index < 2 + difficulty; index += 1) spawnEnemy(state, combat, randomEnemyKind(state));
  } else if (type === 'survive') {
    for (let index = 0; index < 3 + difficulty; index += 1) spawnEnemy(state, combat, randomEnemyKind(state));
  } else if (type === 'boss') {
    spawnEnemy(state, combat, 'boss', { x: WORLD.WIDTH / 2, y: 65 });
    spawnEnemy(state, combat, 'grunt');
    spawnEnemy(state, combat, 'shooter');
    combat.spawnTimer = 3;
  } else {
    const initial = Math.min(questTarget(quest, type), 3 + difficulty);
    for (let index = 0; index < initial; index += 1) spawnEnemy(state, combat, randomEnemyKind(state));
  }
  return combat;
}

function randomEnemyKind(state) {
  const roll = randomFloat(state.rng, 0, 1);
  if (roll < 0.58) return 'grunt';
  if (roll < 0.83) return 'shooter';
  return 'brute';
}

function enemyVariant(state, quest) {
  const requested = quest.story || state.story;
  return STORY_IDS.includes(requested) ? requested : pick(state.rng, STORY_IDS);
}

function spawnEnemy(state, combat, kind, position) {
  const quest = combat.quest;
  const difficulty = questDifficulty(quest);
  const scale = 1 + (difficulty - 1) * 0.22 + state.questIndex * 0.035;
  const bases = {
    grunt: { r: 9, hp: 34, speed: 48, damage: 9, range: 18, interval: 1.05 },
    shooter: { r: 8, hp: 28, speed: 42, damage: 8, range: 145, interval: 1.8 },
    brute: { r: 13, hp: 82, speed: 34, damage: 15, range: 24, interval: 1.45 },
    boss: { r: 25, hp: 520, speed: 38, damage: 20, range: 34, interval: 1.15 },
  };
  const base = bases[kind] || bases.grunt;
  let x = position && Number.isFinite(position.x) ? position.x : 0;
  let y = position && Number.isFinite(position.y) ? position.y : 0;
  if (!position) {
    const edge = randomInt(state.rng, 0, 3);
    const margin = 22;
    if (edge === 0) {
      x = margin;
      y = randomFloat(state.rng, margin, WORLD.HEIGHT - margin);
    } else if (edge === 1) {
      x = WORLD.WIDTH - margin;
      y = randomFloat(state.rng, margin, WORLD.HEIGHT - margin);
    } else if (edge === 2) {
      x = randomFloat(state.rng, margin, WORLD.WIDTH - margin);
      y = margin;
    } else {
      x = randomFloat(state.rng, margin, WORLD.WIDTH - margin);
      y = WORLD.HEIGHT - margin;
    }
  }
  const maxHp = Math.round(base.hp * scale * (kind === 'boss' ? 1 + state.party.length * 0.12 : 1));
  const variant = enemyVariant(state, quest);
  const enemy = {
    id: nextId(state, 'enemy'),
    kind: bases[kind] ? kind : 'grunt',
    variant,
    x,
    y,
    r: base.r,
    hp: maxHp,
    maxHp,
    speed: base.speed * (1 + (difficulty - 1) * 0.05),
    damage: Math.round(base.damage * (1 + (difficulty - 1) * 0.18 + state.questIndex * 0.025) * 10) / 10,
    range: base.range,
    attackTimer: randomFloat(state.rng, 0.15, 0.65),
    cooldowns: {
      zone: kind === 'boss' ? 1.8 : 0,
      volley: kind === 'boss' ? 3.2 : 0,
      charge: kind === 'brute' ? randomFloat(state.rng, 1.2, 2.4) : 0,
      windup: 0,
      chargeTime: 0,
      dirX: 0,
      dirY: 0,
    },
    flash: 0,
    mark: 0,
    markPower: 1,
  };
  combat.enemies.push(enemy);
  return enemy;
}

function held(keys, ...codes) {
  if (!keys) return false;
  return codes.some((code) => (
    (typeof keys.has === 'function' && keys.has(code)) || Boolean(keys[code])
  ));
}

function movementAxis(keys) {
  let x = 0;
  let y = 0;
  if (held(keys, 'KeyA', 'ArrowLeft', 'a', 'A')) x -= 1;
  if (held(keys, 'KeyD', 'ArrowRight', 'd', 'D')) x += 1;
  if (held(keys, 'KeyW', 'ArrowUp', 'w', 'W')) y -= 1;
  if (held(keys, 'KeyS', 'ArrowDown', 's', 'S')) y += 1;
  const length = Math.hypot(x, y);
  return length ? { x: x / length, y: y / length } : { x: 0, y: 0 };
}

function livingCombatant(actor) {
  return Boolean(actor && !actor.down && actor.hp > 0);
}

function livingEnemy(enemy) {
  return Boolean(enemy && enemy.hp > 0);
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function clampToWorld(entity) {
  entity.x = clamp(entity.x, entity.r, WORLD.WIDTH - entity.r);
  entity.y = clamp(entity.y, entity.r, WORLD.HEIGHT - entity.r);
}

function moveToward(entity, x, y, dt, speed) {
  const dx = x - entity.x;
  const dy = y - entity.y;
  const length = Math.hypot(dx, dy);
  if (length > 0.001) {
    const step = Math.min(length, speed * dt);
    entity.x += dx / length * step;
    entity.y += dy / length * step;
    if (entity.faceX !== undefined) {
      entity.faceX = dx / length;
      entity.faceY = dy / length;
    }
  }
  clampToWorld(entity);
}

function moveAway(entity, x, y, dt, speed) {
  const dx = entity.x - x;
  const dy = entity.y - y;
  const length = Math.hypot(dx, dy) || 1;
  entity.x += dx / length * speed * dt;
  entity.y += dy / length * speed * dt;
  clampToWorld(entity);
}

function nearestEnemy(combat, source, maxDistance = Infinity) {
  let best = null;
  let bestDistance = maxDistance;
  for (const enemy of combat.enemies) {
    if (!livingEnemy(enemy)) continue;
    const current = distance(source, enemy);
    if (current <= bestDistance) {
      best = enemy;
      bestDistance = current;
    }
  }
  return best;
}

function nearestRelic(combat, source) {
  let best = null;
  let bestDistance = Infinity;
  for (const relic of combat.relics) {
    const current = distance(source, relic);
    if (current < bestDistance) {
      best = relic;
      bestDistance = current;
    }
  }
  return best;
}

function nearestParty(combat, source) {
  let best = null;
  let bestDistance = Infinity;
  for (const actor of combat.party) {
    if (!livingCombatant(actor)) continue;
    let current = distance(source, actor);
    if (actor.classId === 'leader') current *= 0.9;
    if (current < bestDistance) {
      best = actor;
      bestDistance = current;
    }
  }
  return best;
}

function addEffect(combat, x, y, text, color = PALETTE.text, duration = 0.65) {
  combat.effects.push({ x, y, text, color, t: duration, max: duration });
  if (combat.effects.length > 80) combat.effects.splice(0, combat.effects.length - 80);
}

function addProjectile(combat, source, target, options) {
  const dx = target.x - source.x;
  const dy = target.y - source.y;
  const length = Math.hypot(dx, dy) || 1;
  const speed = options.speed || 240;
  combat.projectiles.push({
    x: source.x,
    y: source.y,
    vx: dx / length * speed,
    vy: dy / length * speed,
    r: options.r || 4,
    damage: options.damage || 0,
    hostile: Boolean(options.hostile),
    life: options.life || 4,
    color: options.color || PALETTE.text,
    kind: options.kind || 'shot',
  });
}

function addRadialProjectiles(state, combat, enemy, count, speed, damage, color, kind) {
  const offset = randomFloat(state.rng, 0, TAU);
  for (let index = 0; index < count; index += 1) {
    const angle = offset + index / count * TAU;
    combat.projectiles.push({
      x: enemy.x,
      y: enemy.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r: enemy.kind === 'boss' ? 6 : 5,
      damage,
      hostile: true,
      life: 5,
      color,
      kind,
    });
  }
}

function addZone(combat, x, y, radius, time, damage, hostile = true) {
  combat.zones.push({ x, y, r: radius, t: time, max: time, damage, hostile });
}

function rolledDamage(state, combatant, amount) {
  if (combatant && combatant.crit > 0 && chance(state.rng, combatant.crit)) return amount * 1.75;
  return amount;
}

function damageEnemy(state, combat, enemy, amount) {
  if (!livingEnemy(enemy) || combat.over) return;
  const marked = enemy.mark > 0 ? (enemy.markPower || 1.35) : 1;
  const dealt = Math.max(1, amount * marked);
  enemy.hp -= dealt;
  enemy.flash = 0.12;
  if (enemy.hp > 0) return;

  enemy.hp = 0;
  combat.kills += 1;
  addEffect(combat, enemy.x, enemy.y - enemy.r, enemy.kind === 'boss' ? 'FELLED' : 'DOWN', PALETTE.gold, 0.8);
  if (enemy.kind === 'boss') combat.objectiveProgress = 1;
}

function hurtCombatant(state, combat, target, amount) {
  if (!livingCombatant(target) || combat.over) return;
  if (target.classId === 'leader' && combat.invulnerability > 0) return;
  if (target.invulnerability > 0) return;

  let dealt = Math.max(1, amount - Math.max(0, target.armor || 0));
  if (target.guard > 0) dealt *= 1 - clamp(target.guardReduction || 0.35, 0, 0.75);
  const guardian = combat.party.find((actor) => (
    livingCombatant(actor) && actor !== target && actor.classId === 'vanguard' &&
    actor.guard > 0 && distance(actor, target) <= 62
  ));
  if (guardian) dealt *= 1 - clamp(guardian.guardReduction || 0.35, 0, 0.75);

  target.hp -= Math.max(1, dealt);
  target.flash = 0.16;
  if (target.hp > 0) return;
  target.hp = 0;
  target.down = true;
  target.guard = 0;
  if (target.classId === 'leader' || combat.party[0] === target) {
    combat.leaderDown = true;
    addEffect(combat, target.x, target.y - 20, 'LEADER DOWN', PALETTE.danger, 1.2);
  } else {
    addEffect(combat, target.x, target.y - 20, 'DOWN', PALETTE.danger, 0.9);
  }
}

function healCombatant(combat, target, amount, label) {
  if (!livingCombatant(target)) return 0;
  const healed = Math.min(target.maxHp - target.hp, Math.max(0, amount));
  if (healed <= 0) return 0;
  target.hp += healed;
  addEffect(combat, target.x, target.y - target.r, `+${Math.round(healed)}${label ? ` ${label}` : ''}`, PALETTE.heal, 0.7);
  return healed;
}

function setFormationDirection(combat, x, y) {
  const length = Math.hypot(x, y);
  if (length <= 0.0001) return;
  combat.formationDirX = x / length;
  combat.formationDirY = y / length;
}

function normalizeFormationDirection(combat) {
  const x = finite(combat.formationDirX, 1);
  const y = finite(combat.formationDirY, 0);
  const length = Math.hypot(x, y);
  if (length <= 0.0001) {
    combat.formationDirX = 1;
    combat.formationDirY = 0;
    return;
  }
  combat.formationDirX = x / length;
  combat.formationDirY = y / length;
}

function updateLeader(state, combat, dt, keys) {
  const leader = combat.party[0];
  if (!livingCombatant(leader)) return;
  normalizeFormationDirection(combat);
  combat.dashCooldown = Math.max(0, combat.dashCooldown - dt);
  combat.dashTime = Math.max(0, combat.dashTime - dt);
  combat.invulnerability = Math.max(0, combat.invulnerability - dt);

  const axis = movementAxis(keys);
  if (combat.dashTime > 0) {
    leader.faceX = combat.formationDirX;
    leader.faceY = combat.formationDirY;
  } else if (axis.x || axis.y) {
    leader.faceX = axis.x;
    leader.faceY = axis.y;
    setFormationDirection(combat, axis.x, axis.y);
  }
  if (held(keys, 'Space', ' ', 'Spacebar') && combat.dashCooldown <= 0 && combat.dashTime <= 0) {
    const length = Math.hypot(leader.faceX, leader.faceY);
    if (length <= 0.0001) {
      leader.faceX = combat.formationDirX;
      leader.faceY = combat.formationDirY;
    } else {
      leader.faceX /= length;
      leader.faceY /= length;
    }
    setFormationDirection(combat, leader.faceX, leader.faceY);
    combat.dashTime = DASH_TIME;
    combat.dashCooldown = DASH_COOLDOWN;
    combat.invulnerability = DASH_INVULNERABILITY;
    addEffect(combat, leader.x, leader.y - leader.r, 'DASH', PALETTE.gold, 0.35);
  }

  if (combat.dashTime > 0) {
    normalizeFormationDirection(combat);
    leader.faceX = combat.formationDirX;
    leader.faceY = combat.formationDirY;
    const speed = Math.max(300, leader.speed * 4);
    leader.x += combat.formationDirX * speed * dt;
    leader.y += combat.formationDirY * speed * dt;
    clampToWorld(leader);
  } else {
    leader.x += axis.x * leader.speed * dt;
    leader.y += axis.y * leader.speed * dt;
    clampToWorld(leader);
  }
}

function formationGroup(actor) {
  const definition = CLASS_DEFS[actor.classId] || CLASS_DEFS.leader;
  if (definition.role === 'tank') return 'tank';
  if (definition.role === 'melee') return 'melee';
  return 'back';
}

function formationRank(combat, index) {
  const group = formationGroup(combat.party[index]);
  let rank = 0;
  for (let current = 1; current < index; current += 1) {
    if (formationGroup(combat.party[current]) === group) rank += 1;
  }
  return rank;
}

function formationSlot(combat, index) {
  const group = formationGroup(combat.party[index]);
  const templates = FORMATION_TEMPLATES[group];
  const rank = formationRank(combat, index);
  return templates[Math.min(rank, templates.length - 1)];
}

function pointAtCombatRange(combat, enemy, anchor, range) {
  let dx = anchor.x - enemy.x;
  let dy = anchor.y - enemy.y;
  let length = Math.hypot(dx, dy);
  if (length <= 0.0001) {
    dx = -combat.formationDirX;
    dy = -combat.formationDirY;
    length = Math.hypot(dx, dy) || 1;
  }
  return {
    x: enemy.x + dx / length * range,
    y: enemy.y + dy / length * range,
  };
}

function combatPositionTarget(combat, actor, anchor) {
  const tuning = COMPANION_COMBAT_TUNING;
  const attackRange = Math.max(1, finite(actor.range, 1));
  const group = formationGroup(actor);

  if (group === 'back') {
    const safeRange = clamp(
      attackRange * tuning.rangeRatio,
      tuning.minBacklineSafeRange,
      tuning.maxBacklineSafeRange,
    );
    const enemy = nearestEnemy(combat, anchor, safeRange);
    if (!enemy) return anchor;
    const anchorDistance = distance(anchor, enemy);
    const push = Math.min(tuning.backlineMaxOffset, safeRange - anchorDistance);
    if (push <= 0) return anchor;
    return backlinePositionTarget(combat, actor, anchor, enemy, anchorDistance + push, push);
  }

  const noticeRange = group === 'tank' ? tuning.tankNoticeRange : tuning.meleeNoticeRange;
  const enemy = nearestEnemy(combat, actor, noticeRange);
  if (!enemy || distance(combat.party[0], enemy) > tuning.circleRadius + attackRange) return anchor;
  const preferredRange = Math.max(tuning.minFrontlineRange, attackRange * tuning.rangeRatio);
  if (distance(anchor, enemy) <= preferredRange) return anchor;
  return pointAtCombatRange(combat, enemy, anchor, preferredRange);
}

function constrainCompanionTarget(combat, actor, target) {
  const leader = combat.party[0];
  const minX = actor.r;
  const maxX = WORLD.WIDTH - actor.r;
  const minY = actor.r;
  const maxY = WORLD.HEIGHT - actor.r;
  const centerX = clamp(leader.x, minX, maxX);
  const centerY = clamp(leader.y, minY, maxY);
  const centerOffset = Math.hypot(centerX - leader.x, centerY - leader.y);
  const radius = Math.max(0, COMPANION_COMBAT_TUNING.circleRadius - centerOffset);
  const x = clamp(target.x, minX, maxX);
  const y = clamp(target.y, minY, maxY);
  const dx = x - centerX;
  const dy = y - centerY;
  const length = Math.hypot(dx, dy);
  if (length <= radius || length <= 0.0001) return { x, y };
  const scale = radius / length;
  return {
    x: clamp(centerX + dx * scale, minX, maxX),
    y: clamp(centerY + dy * scale, minY, maxY),
  };
}

function constrainCompanionActor(combat, actor) {
  const target = constrainCompanionTarget(combat, actor, actor);
  actor.x = target.x;
  actor.y = target.y;
}

function backlinePositionTarget(combat, actor, anchor, enemy, range, push) {
  const primary = pointAtCombatRange(combat, enemy, anchor, range);
  const constrainedAnchor = constrainCompanionTarget(combat, actor, anchor);
  const anchorClearance = distance(constrainedAnchor, enemy);
  const constrainedPrimary = constrainCompanionTarget(combat, actor, primary);
  if (distance(constrainedPrimary, enemy) > anchorClearance + 0.0001) return primary;

  let best = anchor;
  let bestClearance = anchorClearance;
  let bestAnchorDistance = 0;
  const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const [dx, dy] of directions) {
    const candidate = { x: anchor.x + dx * push, y: anchor.y + dy * push };
    const constrained = constrainCompanionTarget(combat, actor, candidate);
    const clearance = distance(constrained, enemy);
    const anchorDistance = distance(constrained, anchor);
    if (clearance > bestClearance + 0.0001 || (
      Math.abs(clearance - bestClearance) <= 0.0001 && anchorDistance < bestAnchorDistance
    )) {
      best = candidate;
      bestClearance = clearance;
      bestAnchorDistance = anchorDistance;
    }
  }
  return best;
}

function updateAutonomousMovement(combat, actor, dt) {
  const type = questType(combat.quest);
  if (type === 'collect') {
    const relic = nearestRelic(combat, actor);
    if (relic) {
      moveToward(actor, relic.x, relic.y, dt, actor.speed);
      return;
    }
  }

  const target = nearestEnemy(combat, actor);
  const definition = CLASS_DEFS[actor.classId] || CLASS_DEFS.leader;
  if (type === 'survive') {
    if (target && distance(actor, target) < Math.max(54, Math.min(96, actor.range * 0.72))) {
      moveAway(actor, target.x, target.y, dt, actor.speed);
      return;
    }
    if (definition.role === 'healer') {
      const wounded = combat.party
        .filter((ally) => livingCombatant(ally) && ally.hp < ally.maxHp)
        .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (wounded && distance(actor, wounded) > actor.range * 0.85) {
        moveToward(actor, wounded.x, wounded.y, dt, actor.speed);
      }
    }
    return;
  }

  if (!target) return;
  const current = distance(actor, target);
  const ranged = definition.role === 'ranged' || definition.role === 'caster' || definition.role === 'healer';
  if (current > Math.max(16, actor.range * 0.82)) {
    moveToward(actor, target.x, target.y, dt, actor.speed);
  } else if (ranged && current < Math.min(58, actor.range * 0.45)) {
    moveAway(actor, target.x, target.y, dt, actor.speed);
  }
}

function updateCompanionMovement(combat, actor, index, dt) {
  const leader = combat.party[0];
  if (!livingCombatant(leader)) {
    updateAutonomousMovement(combat, actor, dt);
    return;
  }

  // Ranks include downed party members so losing an ally never reshuffles slots.
  const slot = formationSlot(combat, index);
  const dirX = combat.formationDirX;
  const dirY = combat.formationDirY;
  const offsetX = dirX * slot.forward - dirY * slot.side;
  const offsetY = dirY * slot.forward + dirX * slot.side;
  const anchor = {
    x: clamp(leader.x + offsetX, actor.r, WORLD.WIDTH - actor.r),
    y: clamp(leader.y + offsetY, actor.r, WORLD.HEIGHT - actor.r),
  };
  const target = constrainCompanionTarget(combat, actor, combatPositionTarget(combat, actor, anchor));
  const x = target.x;
  const y = target.y;
  const slotDistance = Math.hypot(x - actor.x, y - actor.y);
  const multiplier = Math.min(4, 1.25 + Math.min(2.75, slotDistance / 32));
  const catchUpSpeed = actor.speed * multiplier;
  const speed = combat.dashTime > 0
    ? Math.max(catchUpSpeed, Math.max(300, leader.speed * 4) * 1.2)
    : catchUpSpeed;
  moveToward(actor, x, y, dt, speed);
}

function basicAttack(state, combat, actor) {
  if (actor.attackTimer > 0) return;
  const definition = CLASS_DEFS[actor.classId] || CLASS_DEFS.leader;
  if (definition.role === 'healer') {
    const wounded = combat.party
      .filter((ally) => livingCombatant(ally) && ally.hp < ally.maxHp && distance(actor, ally) <= actor.range)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (wounded) {
      healCombatant(combat, wounded, actor.healPower, '');
      actor.attackTimer = actor.attackInterval;
      return;
    }
  }

  const target = nearestEnemy(combat, actor, actor.range);
  if (!target) return;
  actor.faceX = (target.x - actor.x) / (distance(actor, target) || 1);
  actor.faceY = (target.y - actor.y) / (distance(actor, target) || 1);
  const damage = rolledDamage(state, actor, actor.damage);
  if (definition.base.projectile) {
    addProjectile(combat, actor, target, {
      speed: definition.role === 'ranged' ? 290 : 235,
      damage,
      color: definition.accent,
      kind: definition.base.projectileKind || `${actor.classId}_attack`,
      r: definition.role === 'caster' ? 6 : 4,
    });
  } else {
    damageEnemy(state, combat, target, damage);
    addEffect(combat, target.x, target.y - target.r, 'HIT', definition.accent, 0.3);
  }
  actor.attackTimer = actor.attackInterval;
}

function lowestWounded(combat, source, threshold = 1) {
  return combat.party
    .filter((ally) => livingCombatant(ally) && ally.hp / ally.maxHp < threshold && distance(source, ally) <= Math.max(120, source.range))
    .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0] || null;
}

function triggerSkill(state, combat, actor, skill) {
  const definition = CLASS_DEFS[actor.classId] || CLASS_DEFS.leader;
  const power = skill.power || 1;
  const amount = actor.damage * power * actor.skillPower;
  if (skill.kind === 'aoe') {
    const target = nearestEnemy(combat, actor, Math.max(actor.range, skill.radius || 30));
    if (!target) return false;
    const radius = skill.radius || 30;
    const center = skill.id === 'backstab' ? target : actor;
    for (const enemy of combat.enemies) {
      if (livingEnemy(enemy) && distance(center, enemy) <= radius + enemy.r) {
        damageEnemy(state, combat, enemy, rolledDamage(state, actor, amount));
      }
    }
    addEffect(combat, center.x, center.y - 15, skill.name, definition.accent, 0.55);
    return true;
  }
  if (skill.kind === 'projectile') {
    const target = nearestEnemy(combat, actor, Math.max(actor.range, 150));
    if (!target) return false;
    addProjectile(combat, actor, target, {
      speed: 275,
      damage: rolledDamage(state, actor, amount),
      color: definition.accent,
      kind: skill.id,
      r: 6,
      life: 4,
    });
    return true;
  }
  if (skill.kind === 'heal') {
    const target = lowestWounded(combat, actor);
    if (!target) return false;
    const healing = Math.max(8, actor.healPower * 1.5 + actor.damage) * power * actor.skillPower;
    healCombatant(combat, target, healing, skill.name);
    return true;
  }
  if (skill.kind === 'healAll') {
    const threshold = skill.threshold || 0.65;
    if (!combat.party.some((ally) => livingCombatant(ally) && ally.hp / ally.maxHp <= threshold)) return false;
    const healing = Math.max(8, actor.healPower * 1.5 + actor.damage) * power * actor.skillPower;
    for (const ally of combat.party) healCombatant(combat, ally, healing, skill.name);
    return true;
  }
  if (skill.kind === 'guard') {
    const threshold = skill.threshold || 0.6;
    if (!combat.party.some((ally) => livingCombatant(ally) && ally.hp / ally.maxHp <= threshold)) return false;
    actor.guard = 2.5;
    actor.guardReduction = power;
    addEffect(combat, actor.x, actor.y - actor.r, skill.name, definition.accent, 0.7);
    return true;
  }
  if (skill.kind === 'mark') {
    const target = nearestEnemy(combat, actor, actor.range);
    if (!target) return false;
    target.mark = 4;
    target.markPower = power;
    actor.mark = 4;
    addEffect(combat, target.x, target.y - target.r, skill.name, definition.accent, 0.7);
    return true;
  }
  if (skill.kind === 'dash') {
    const target = nearestEnemy(combat, actor, 58);
    if (!target && actor.hp / actor.maxHp > 0.5) return false;
    if (target) moveAway(actor, target.x, target.y, 0.28, 250);
    else {
      const leader = combat.party[0];
      moveAway(actor, leader.x, leader.y, 0.2, 220);
    }
    actor.invulnerability = DASH_INVULNERABILITY;
    addEffect(combat, actor.x, actor.y - actor.r, skill.name, definition.accent, 0.5);
    return true;
  }
  return false;
}

function updateSkills(state, combat, actor, dt) {
  for (const key of Object.keys(actor.skillTimers)) {
    actor.skillTimers[key] = Math.max(0, actor.skillTimers[key] - dt);
  }
  const definition = CLASS_DEFS[actor.classId] || CLASS_DEFS.leader;
  for (const skill of definition.skills) {
    if (actor.level < skill.unlockLevel || actor.skillTimers[skill.id] > 0) continue;
    if (triggerSkill(state, combat, actor, skill)) actor.skillTimers[skill.id] = skill.cooldown;
  }
}

function updateParty(state, combat, dt, keys) {
  updateLeader(state, combat, dt, keys);
  for (let index = 0; index < combat.party.length; index += 1) {
    const actor = combat.party[index];
    actor.flash = Math.max(0, actor.flash - dt);
    actor.mark = Math.max(0, actor.mark - dt);
    actor.guard = Math.max(0, actor.guard - dt);
    actor.invulnerability = Math.max(0, actor.invulnerability - dt);
    actor.attackTimer = Math.max(0, actor.attackTimer - dt);
    if (!livingCombatant(actor)) continue;
    const leaderAlive = livingCombatant(combat.party[0]);
    if (index > 0) {
      updateCompanionMovement(combat, actor, index, dt);
      if (leaderAlive) constrainCompanionActor(combat, actor);
    }
    basicAttack(state, combat, actor);
    updateSkills(state, combat, actor, dt);
    if (index > 0 && leaderAlive) constrainCompanionActor(combat, actor);
    if (combat.over) return;
  }
}

function updateSpawning(state, combat, dt) {
  combat.spawnTimer -= dt;
  if (combat.spawnTimer > 0) return;
  const type = questType(combat.quest);
  const difficulty = questDifficulty(combat.quest);
  const cap = type === 'survive' ? 9 + difficulty * 2 : 6 + difficulty * 2;
  let interval = randomFloat(state.rng, 0.65, 0.95);

  if (type === 'clear') {
    const target = questTarget(combat.quest, type);
    const spawned = combat.kills + combat.enemies.filter(livingEnemy).length;
    if (spawned < target && combat.enemies.filter(livingEnemy).length < cap) {
      spawnEnemy(state, combat, randomEnemyKind(state));
    } else {
      interval = 0.25;
    }
  } else if (type === 'boss') {
    if (combat.enemies.some((enemy) => livingEnemy(enemy) && enemy.kind === 'boss') && combat.enemies.filter(livingEnemy).length < 7) {
      spawnEnemy(state, combat, randomEnemyKind(state));
      interval = randomFloat(state.rng, 2.4, 3.4);
    } else {
      interval = 0.5;
    }
  } else if (combat.enemies.filter(livingEnemy).length < cap) {
    spawnEnemy(state, combat, randomEnemyKind(state));
    if (type === 'survive') interval = randomFloat(state.rng, 0.7, 1.05);
  } else {
    interval = 0.3;
  }
  combat.spawnTimer = interval;
}

function updateEnemies(state, combat, dt) {
  for (const enemy of combat.enemies) {
    if (!livingEnemy(enemy)) continue;
    enemy.attackTimer = Math.max(0, enemy.attackTimer - dt);
    enemy.flash = Math.max(0, enemy.flash - dt);
    enemy.mark = Math.max(0, enemy.mark - dt);
    enemy.cooldowns.zone = Math.max(0, enemy.cooldowns.zone - dt);
    enemy.cooldowns.volley = Math.max(0, enemy.cooldowns.volley - dt);
    enemy.cooldowns.charge = Math.max(0, enemy.cooldowns.charge - dt);
    const target = nearestParty(combat, enemy);
    if (!target) continue;
    const current = distance(enemy, target);
    const color = STORY_DEFS[enemy.variant] ? STORY_DEFS[enemy.variant].color : PALETTE.danger;

    if (enemy.kind === 'boss') {
      if (current > enemy.range) moveToward(enemy, target.x, target.y, dt, enemy.speed);
      if (current <= enemy.range && enemy.attackTimer <= 0) {
        hurtCombatant(state, combat, target, enemy.damage);
        enemy.attackTimer = 1.15;
      }
      if (enemy.cooldowns.zone <= 0) {
        const radius = enemy.variant === 'dragon' ? 58 : 46;
        addZone(combat, target.x, target.y, radius, 1.1, enemy.damage * 1.15, true);
        enemy.cooldowns.zone = enemy.variant === 'cult' ? 2.5 : 3.4;
      }
      if (enemy.cooldowns.volley <= 0) {
        if (enemy.variant === 'necromancer') {
          for (let index = -1; index <= 1; index += 1) {
            const angle = Math.atan2(target.y - enemy.y, target.x - enemy.x) + index * 0.18;
            combat.projectiles.push({
              x: enemy.x, y: enemy.y,
              vx: Math.cos(angle) * 155, vy: Math.sin(angle) * 155,
              r: 6, damage: enemy.damage * 0.65, hostile: true, life: 5,
              color, kind: 'necromancer_bolt',
            });
          }
        } else {
          addRadialProjectiles(state, combat, enemy, enemy.variant === 'cult' ? 12 : 9, 135, enemy.damage * 0.55, color, `${enemy.variant}_volley`);
        }
        enemy.cooldowns.volley = 4.2;
      }
    } else if (enemy.kind === 'shooter') {
      if (current > enemy.range * 0.85) moveToward(enemy, target.x, target.y, dt, enemy.speed);
      else if (current < 68) moveAway(enemy, target.x, target.y, dt, enemy.speed);
      if (current <= enemy.range && enemy.attackTimer <= 0) {
        addProjectile(combat, enemy, target, {
          speed: 165 + questDifficulty(combat.quest) * 8,
          damage: enemy.damage,
          hostile: true,
          color,
          kind: 'hostile_shot',
          r: 5,
          life: 5,
        });
        enemy.attackTimer = 1.8;
      }
    } else if (enemy.kind === 'brute') {
      const cooldowns = enemy.cooldowns;
      if (cooldowns.windup > 0) {
        cooldowns.windup -= dt;
        if (cooldowns.windup <= 0) cooldowns.chargeTime = 0.32;
      } else if (cooldowns.chargeTime > 0) {
        cooldowns.chargeTime -= dt;
        enemy.x += cooldowns.dirX * enemy.speed * 4.2 * dt;
        enemy.y += cooldowns.dirY * enemy.speed * 4.2 * dt;
        clampToWorld(enemy);
        if (distance(enemy, target) <= enemy.r + target.r + 5 && enemy.attackTimer <= 0) {
          hurtCombatant(state, combat, target, enemy.damage * 1.25);
          enemy.attackTimer = 0.8;
        }
      } else {
        if (cooldowns.charge <= 0 && current > 55 && current < 230) {
          cooldowns.windup = 0.55;
          cooldowns.charge = 4;
          cooldowns.dirX = (target.x - enemy.x) / (current || 1);
          cooldowns.dirY = (target.y - enemy.y) / (current || 1);
          addZone(combat, target.x, target.y, 30, 0.55, enemy.damage * 0.75, true);
        } else if (current > enemy.range) {
          moveToward(enemy, target.x, target.y, dt, enemy.speed);
        }
        if (current <= enemy.range && enemy.attackTimer <= 0) {
          hurtCombatant(state, combat, target, enemy.damage);
          enemy.attackTimer = 1.45;
        }
      }
    } else {
      if (current > enemy.range) moveToward(enemy, target.x, target.y, dt, enemy.speed);
      if (current <= enemy.range && enemy.attackTimer <= 0) {
        hurtCombatant(state, combat, target, enemy.damage);
        enemy.attackTimer = 1.05;
      }
    }
    if (combat.over) return;
  }
}

function updateProjectiles(state, combat, dt) {
  for (const projectile of combat.projectiles) {
    projectile.x += projectile.vx * dt;
    projectile.y += projectile.vy * dt;
    projectile.life -= dt;
    if (projectile.life <= 0 || projectile.x < -40 || projectile.x > WORLD.WIDTH + 40 || projectile.y < -40 || projectile.y > WORLD.HEIGHT + 40) {
      projectile.life = 0;
      continue;
    }
    if (projectile.hostile) {
      for (const actor of combat.party) {
        if (livingCombatant(actor) && distance(projectile, actor) <= projectile.r + actor.r) {
          hurtCombatant(state, combat, actor, projectile.damage);
          projectile.life = 0;
          break;
        }
      }
    } else {
      for (const enemy of combat.enemies) {
        if (livingEnemy(enemy) && distance(projectile, enemy) <= projectile.r + enemy.r) {
          damageEnemy(state, combat, enemy, projectile.damage);
          projectile.life = 0;
          break;
        }
      }
    }
    if (combat.over) return;
  }
  combat.projectiles = combat.projectiles.filter((projectile) => projectile.life > 0);
}

function updateZones(state, combat, dt) {
  for (const zone of combat.zones) {
    zone.t -= dt;
    if (zone.t > 0) continue;
    if (zone.hostile) {
      for (const actor of combat.party) {
        if (livingCombatant(actor) && distance(zone, actor) <= zone.r + actor.r) {
          hurtCombatant(state, combat, actor, zone.damage);
        }
      }
    } else {
      for (const enemy of combat.enemies) {
        if (livingEnemy(enemy) && distance(zone, enemy) <= zone.r + enemy.r) {
          damageEnemy(state, combat, enemy, zone.damage);
        }
      }
    }
    zone.t = 0;
    addEffect(combat, zone.x, zone.y, 'ERUPTION', PALETTE.danger, 0.45);
    if (combat.over) return;
  }
  combat.zones = combat.zones.filter((zone) => zone.t > 0);
}

function normalizeRelicState(combat) {
  if (questType(combat.quest) !== 'collect') return;
  if (!Array.isArray(combat.relics)) combat.relics = [];
  if (!Array.isArray(combat.relicQueue)) combat.relicQueue = [];
  combat.relicRespawnTimer = Math.max(0, finite(combat.relicRespawnTimer, 0));
  if (combat.relics.length > 1) {
    combat.relicQueue = combat.relics.slice(1).concat(combat.relicQueue);
    combat.relics = combat.relics.slice(0, 1);
  }
}

function updateRelicRespawn(combat, dt) {
  if (questType(combat.quest) !== 'collect') return;
  const target = questTarget(combat.quest, 'collect');
  if (combat.collected >= target) {
    combat.relicRespawnTimer = 0;
    return;
  }
  if (combat.relics.length > 0 || combat.relicQueue.length === 0) return;
  combat.relicRespawnTimer = Math.max(0, combat.relicRespawnTimer - dt);
  if (combat.relicRespawnTimer > 0) return;
  const relic = combat.relicQueue.shift();
  if (relic && combat.relics.length === 0 && combat.collected < target) combat.relics.push(relic);
}

function updateRelics(combat) {
  if (questType(combat.quest) !== 'collect') return;
  const relic = combat.relics[0];
  if (!relic) return;
  const collector = combat.party.find((actor) => (
    livingCombatant(actor) && distance(actor, relic) <= actor.r + 12
  ));
  if (!collector) return;
  combat.relics.shift();
  combat.collected += 1;
  combat.objectiveProgress = combat.collected;
  const target = questTarget(combat.quest, 'collect');
  combat.relicRespawnTimer = combat.collected < target && combat.relicQueue.length > 0
    ? RELIC_RESPAWN_DELAY
    : 0;
  addEffect(combat, relic.x, relic.y - 10, `RELIC ${combat.collected}/${target}`, PALETTE.gold, 0.8);
}

function revealStory(state) {
  const highest = Math.max(...STORY_IDS.map((id) => state.storyWeights[id]));
  const tied = STORY_IDS.filter((id) => state.storyWeights[id] === highest);
  state.story = tied.length === 1 ? tied[0] : pick(state.rng, tied);
  state.storyRevealed = true;
}

function applyStoryChoice(state, quest) {
  const index = state.questIndex;
  if (index < 2 && STORY_IDS.includes(quest.story)) state.storyWeights[quest.story] += 1;
  if (index === 1 && !state.storyRevealed) revealStory(state);
}

function syncLeaderDown(combat) {
  const leader = combat.party[0];
  if (!leader || livingCombatant(leader)) return;
  leader.hp = 0;
  leader.down = true;
  combat.leaderDown = true;
}

function completeQuest(state) {
  const combat = state.combat;
  if (!combat || combat.over) return;
  syncLeaderDown(combat);
  const leaderDowned = Boolean(combat.leaderDown);
  combat.over = true;
  const quest = combat.quest;
  const finalBoss = questType(quest) === 'boss';
  const difficulty = questDifficulty(quest);
  const reward = rollQuestReward(state, quest);
  const oldPlayerLevel = state.playerLevel;
  const oldPartyCap = getPartyCap(state);
  const playerXp = playerQuestXp(difficulty, finalBoss);
  const characterXp = characterQuestXp(difficulty, finalBoss);
  const characterLevels = [];

  state.gold += reward.gold;
  state.fame += reward.fame;
  state.playerXp += playerXp;
  state.playerLevel = playerLevelForXp(state.playerXp);
  state.partyCap = getPartyCap(state);
  for (const actor of state.party) {
    const oldLevel = actor.level;
    actor.xp = Math.max(0, finite(actor.xp, 0)) + characterXp;
    actor.level = Math.min(RUN.MAX_CHARACTER_LEVEL, Math.max(actor.level, characterLevelForXp(actor.xp)));
    if (actor.level > oldLevel) characterLevels.push({ actorId: actor.id, from: oldLevel, to: actor.level });
  }

  if (finalBoss) {
    state.phase = 'victory';
  } else {
    applyStoryChoice(state, quest);
    state.questIndex += 1;
    state.phase = 'result';
  }
  state.rerolls = 0;
  state.selectedQuestId = null;
  const baseGold = finite(reward.baseGold, 0);
  const baseFame = finite(reward.baseFame, 0);
  state.lastReward = {
    ...reward,
    questId: quest.id,
    questTitle: quest.title || quest.name || QUEST_TYPE_DEFS[questType(quest)].name,
    finalBoss,
    leaderDowned,
    gold: reward.gold,
    fame: reward.fame,
    baseGold,
    baseFame,
    goldVariance: finite(reward.goldVariance, reward.gold - baseGold),
    fameVariance: finite(reward.fameVariance, reward.fame - baseFame),
    xp: playerXp,
    playerXp,
    characterXp,
    leveledUp: state.playerLevel > oldPlayerLevel,
    playerLevel: state.playerLevel,
    playerLevelBefore: oldPlayerLevel,
    partyCap: state.partyCap,
    partyCapBefore: oldPartyCap,
    characterLevels,
    story: state.story,
  };
  state.message = finalBoss
    ? `Victory! Earned ${reward.gold} gold and ${reward.fame} fame.`
    : `Quest complete: +${reward.gold} gold, +${reward.fame} fame.`;
}

function checkObjective(state, combat) {
  if (combat.over) return;
  const type = questType(combat.quest);
  if (type === 'clear') {
    const target = questTarget(combat.quest, type);
    combat.objectiveProgress = Math.min(target, combat.kills);
    if (combat.kills >= target) completeQuest(state);
  } else if (type === 'collect') {
    const target = questTarget(combat.quest, type);
    combat.objectiveProgress = Math.min(target, combat.collected);
    if (combat.collected >= target) completeQuest(state);
  } else if (type === 'survive') {
    const duration = questDuration(combat.quest);
    combat.objectiveProgress = Math.min(duration, combat.time);
    if (combat.time >= duration) completeQuest(state);
  } else {
    const bossAlive = combat.enemies.some((enemy) => livingEnemy(enemy) && enemy.kind === 'boss');
    if (combat.objectiveProgress >= 1 || !bossAlive) {
      combat.objectiveProgress = 1;
      completeQuest(state);
    }
  }
}

function resolveCombatOutcome(state, combat) {
  if (combat.over) return true;
  syncLeaderDown(combat);
  checkObjective(state, combat);
  if (combat.over) return true;
  if (combat.party.some(livingCombatant)) return false;

  combat.over = true;
  state.phase = 'defeat';
  state.message = 'The whole party has fallen. The run is over.';
  const leader = combat.party[0];
  if (leader) addEffect(combat, leader.x, leader.y - 20, 'PARTY DOWN', PALETTE.danger, 1.2);
  return true;
}

function updateCombat(state, combat, dt, keys) {
  normalizeRelicState(combat);
  syncLeaderDown(combat);
  if (!combat.party.some(livingCombatant)) {
    resolveCombatOutcome(state, combat);
    return;
  }

  combat.time += dt;
  updateParty(state, combat, dt, keys);
  if (resolveCombatOutcome(state, combat)) return;
  updateRelicRespawn(combat, dt);
  updateRelics(combat);
  if (resolveCombatOutcome(state, combat)) return;
  updateSpawning(state, combat, dt);
  updateEnemies(state, combat, dt);
  if (resolveCombatOutcome(state, combat)) return;
  updateProjectiles(state, combat, dt);
  if (resolveCombatOutcome(state, combat)) return;
  updateZones(state, combat, dt);
  if (resolveCombatOutcome(state, combat)) return;
  combat.enemies = combat.enemies.filter(livingEnemy);
  for (const effect of combat.effects) effect.t -= dt;
  combat.effects = combat.effects.filter((effect) => effect.t > 0);
  resolveCombatOutcome(state, combat);
}

export function tick(state, dt, keys = new Set()) {
  if (!state || state.phase !== 'action' || !state.combat || state.combat.over) return state;
  let remaining = finite(dt, 0);
  if (remaining <= 0) return state;
  while (remaining > 0 && state.phase === 'action' && state.combat && !state.combat.over) {
    const step = Math.min(MAX_STEP, remaining);
    updateCombat(state, state.combat, step, keys);
    remaining -= step;
  }
  return state;
}
