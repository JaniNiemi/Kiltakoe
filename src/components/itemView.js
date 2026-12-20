import { CLASS_DEFS, EQUIPMENT_SLOTS, RARITY_DEFS } from '../game/config.js';

const AFFIX_LABELS = Object.freeze({
  might: 'Might',
  agility: 'Agility',
  spirit: 'Spirit',
  intellect: 'Intellect',
  maxHp: 'Max HP',
  damage: 'Damage',
  speed: 'Speed',
  range: 'Range',
  heal: 'Healing',
  haste: 'Haste',
  skillPower: 'Skill power',
  armor: 'Armor',
  crit: 'Critical chance',
});

const PERCENT_AFFIXES = new Set(['haste', 'skillPower', 'crit']);

export function itemSlotLabel(slot) {
  if (slot === 'ring') return 'Ring';
  return EQUIPMENT_SLOTS.find((entry) => entry.id === slot || entry.accepts === slot)?.label || slot;
}

export function rarityName(item) {
  return RARITY_DEFS[item?.rarity]?.name || item?.rarity || 'Common';
}

export function rarityColor(item) {
  return RARITY_DEFS[item?.rarity]?.color || RARITY_DEFS.common.color;
}

export function restrictionText(item) {
  const requirements = [];
  if (item?.classRestriction && item.classRestriction !== 'any') {
    requirements.push(CLASS_DEFS[item.classRestriction]?.name || item.classRestriction);
  }
  if (item?.levelRequirement > 1) requirements.push(`Guild level ${item.levelRequirement}`);
  return requirements.length ? requirements.join(' | ') : 'No class or level restriction';
}

export function affixEntries(item) {
  return Object.entries(item?.affixes || {})
    .filter(([, value]) => Number(value) !== 0)
    .map(([key, value]) => ({
      key,
      label: AFFIX_LABELS[key] || key.replace(/([A-Z])/g, ' $1').replace(/^./, (letter) => letter.toUpperCase()),
      value: PERCENT_AFFIXES.has(key) ? `${Math.round(Number(value) * 100)}%` : `${Number(value) > 0 ? '+' : ''}${Number(value)}`,
    }));
}

export function fitsEquipmentSlot(item, slotId) {
  const slot = EQUIPMENT_SLOTS.find((entry) => entry.id === slotId);
  return Boolean(slot && item && item.slot === slot.accepts);
}

export function equipmentItem(actor, slotId) {
  return actor?.equipment?.[slotId] || null;
}
