import {
  RUN,
  CLASS_DEFS,
  EQUIPMENT_SLOTS,
  clamp,
  partyCapForLevel,
  dojoCost,
  rerollCost,
  createEmptyEquipment,
  deriveCombatStats,
  itemSellPrice,
  STORY_DEFS,
  isBossUnlocked,
} from './config.js';
import {
  createRng,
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
} from './generator.js';
import { createCombat, recoverCombatParty } from './combat.js';
import { applyDebugAction, createDebugState } from './debug.js';

export { tick } from './combat.js';

const LEADER_REVIVED_MESSAGE = 'Leader revived. The run continues.';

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
  const questlineId = options.questlineId;
  if (!Object.hasOwn(STORY_DEFS, questlineId)) {
    throw new Error('Choose a valid main questline before creating a run.');
  }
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
    mainProgress: 0,
    peril: 0,
    story: questlineId,
    defeatReason: null,
    rerolls: 0,
    combat: null,
    debug: createDebugState(),
    lastReward: null,
    message: 'Choose a contract and lead your party.',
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
    return `${item.name} requires party level ${requiredLevel}.`;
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
  if (!state.party.length) return reject('The party needs a leader before starting a quest.');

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
  const finalBossPending = isBossUnlocked(state)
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
  return ok(`${actor.name} left the party. Their equipment returned to inventory.`);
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

function sell(state, payload) {
  const guildRejection = requireGuild(state);
  if (guildRejection) return guildRejection;
  const itemIndex = state.inventory.findIndex((item) => item.id === payload.itemId);
  if (itemIndex < 0) return reject('That item is not in inventory.');
  const item = state.inventory[itemIndex];
  const payout = itemSellPrice(item);
  state.inventory.splice(itemIndex, 1);
  state.gold += payout;
  return ok(`Sold ${item.name} for ${payout} gold.`);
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

function continueRun(state) {
  if (state.phase !== 'result') return reject('There is no completed quest to continue from.');
  const finalBoss = isBossUnlocked(state);
  const leaderDowned = Boolean(state.lastReward && state.lastReward.leaderDowned);
  recoverCombatParty(state);
  state.questBoard = finalBoss
    ? [generateQuest(state, { finalBoss: true, main: true, story: state.story, index: state.questIndex })]
    : Array.from(generateQuestBoard(state));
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
    : (finalBoss ? 'The final antagonist awaits.' : 'New contracts are ready at the guild.'));
}

function resetInPlace(state, fresh) {
  for (const key of Object.keys(state)) delete state[key];
  Object.assign(state, fresh);
}

function newRun(state, input) {
  if (!Object.hasOwn(STORY_DEFS, input.questlineId)) {
    return reject('Choose a valid main questline before creating a run.');
  }
  const fresh = createRun(input);
  resetInPlace(state, fresh);
  return ok(`${STORY_DEFS[input.questlineId].name} selected. A new run has begun.`);
}

function questlineSelection(state) {
  resetInPlace(state, { phase: 'menu' });
  return ok('Choose a main questline.');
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
    case 'sell': result = sell(state, input); break;
    case 'equip': result = equip(state, input); break;
    case 'unequip': result = unequip(state, input); break;
    case 'train': result = train(state, input); break;
    case 'continue': result = continueRun(state); break;
    case 'newRun': result = newRun(state, input); break;
    case 'questlineSelection': result = questlineSelection(state); break;
    case 'debug': result = applyDebugAction(state, input); break;
    default: result = reject(`Unknown action: ${action}.`);
  }
  state.revision = Math.max(0, finite(state.revision, 0)) + 1;
  state.message = result.message;
  return result;
}