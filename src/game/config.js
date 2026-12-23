export const WORLD = Object.freeze({ WIDTH: 480, HEIGHT: 270, TILE: 16 });

export const BRUTE_CHARGE = Object.freeze({ duration: 0.32, maxDistance: 96, windup: 0.55, radius: 24 });

export const PARTY_HIT_SECONDS = 0.16;

export const RUN = Object.freeze({
  START_GOLD: 60,
  GOLD_REWARD_MULTIPLIER: 1.25,
  START_PARTY: 2,
  MAX_PARTY: 5,
  INVENTORY_LIMIT: 12,
  ITEM_SELL_RATE: 0.4,
  HIRE_OFFERS: 3,
  SHOP_OFFERS: 4,
  REROLL_BASE: 10,
  REROLL_STEP: 10,
  DOJO_COST_MULTIPLIER: 60,
  MAX_CHARACTER_LEVEL: 5,
});

export const PLAYER_LEVEL_THRESHOLDS = Object.freeze([0, 25, 60, 110, 175, 255, 350]);
export const CHARACTER_LEVEL_THRESHOLDS = Object.freeze([0, 20, 50, 90, 140]);
export const FAME_THRESHOLDS = Object.freeze([0, 15, 35, 60]);
export const STAT_KEYS = Object.freeze(['might', 'agility', 'spirit', 'intellect']);
export const STAT_DEFS = Object.freeze({
  might: Object.freeze({
    label: 'Might',
    damagePerPoint: 2,
    description: '+2 damage per point above 1.',
  }),
  agility: Object.freeze({
    label: 'Agility',
    speedPerPoint: 4,
    attackSpeedPerPoint: 0.06,
    description: '+4 movement speed and +6% attack speed per point above 1.',
  }),
  spirit: Object.freeze({
    label: 'Spirit',
    maxHpPerPoint: 8,
    healingPerPoint: 2,
    description: '+8 max HP and +2 healing power per point above 1.',
  }),
  intellect: Object.freeze({
    label: 'Intellect',
    skillPowerPerPoint: 0.12,
    healingPerPoint: 1,
    description: '+12% skill power and +1 healing power per point above 1.',
  }),
});

export const EQUIPMENT_SLOTS = Object.freeze([
  { id: 'weapon', label: 'Weapon', accepts: 'weapon' },
  { id: 'boots', label: 'Boots', accepts: 'boots' },
  { id: 'chest', label: 'Chest', accepts: 'chest' },
  { id: 'gauntlets', label: 'Gauntlets', accepts: 'gauntlets' },
  { id: 'helmet', label: 'Helmet', accepts: 'helmet' },
  { id: 'necklace', label: 'Necklace', accepts: 'necklace' },
  { id: 'ring1', label: 'Ring I', accepts: 'ring' },
  { id: 'ring2', label: 'Ring II', accepts: 'ring' },
]);

export const ITEM_SLOT_TYPES = Object.freeze(['weapon', 'boots', 'chest', 'gauntlets', 'helmet', 'necklace', 'ring']);

export const RARITY_DEFS = Object.freeze({
  common: { name: 'Common', multiplier: 0.8, affixScale: 0.7, color: '#b8c4cc' },
  uncommon: { name: 'Uncommon', multiplier: 1.35, color: '#78d69b' },
  rare: { name: 'Rare', multiplier: 1.8, color: '#75b9ff' },
  epic: { name: 'Epic', multiplier: 2.5, color: '#d99aff' },
  legendary: { name: 'Legendary', color: '#ffac48' },
});

export const CLASS_DEFS = Object.freeze({
  leader: {
    id: 'leader', name: 'Oathleader', role: 'leader', color: '#f6c85f', accent: '#fff0b3',
    description: 'A balanced leader who fights automatically and rallies the guild.',
    baseStats: { might: 3, agility: 3, spirit: 3, intellect: 3 },
    base: { hp: 130, damage: 14, speed: 78, range: 38, interval: 0.72, projectile: false, heal: 0 },
    skills: [
      { id: 'ember_slash', name: 'Ember Slash', unlockLevel: 1, cooldown: 5, kind: 'aoe', power: 1.1, radius: 38,
        description: 'Damage enemies within 38 px every 5s.' },
      { id: 'life_aura', name: 'Life Aura', unlockLevel: 2, cooldown: 3, kind: 'aura', radius: 32, power: 3,
        description: 'Every 3s restore up to 3 HP to each living ally within 32 px, including yourself.' },
      { id: 'rally', name: 'Rally Ward', unlockLevel: 3, cooldown: 14, kind: 'ward', duration: 3, radius: 36, threshold: 0.65,
        description: 'When anyone within 36 px reaches 65% HP or less, each nearby ally and you block one hit for 3s. Cooldown 14s.' },
      { id: 'oathguard', name: 'Oathguard', unlockLevel: 4, cooldown: 14, kind: 'guard', power: 0.25, threshold: 0.5,
        description: 'At half health or less, take 25% less damage for 2.5s. Cooldown 14s.' },
      { id: 'sunbolt', name: 'Sunbolt', unlockLevel: 5, cooldown: 8, kind: 'projectile', power: 1.6,
        description: 'Fire a golden bolt at a nearby enemy every 8s.' },
    ],
  },
  vanguard: {
    id: 'vanguard', name: 'Vanguard', role: 'tank', color: '#7aa7d9', accent: '#d7e6ff',
    description: 'A durable front-line fighter who protects nearby allies.',
    baseStats: { might: 4, agility: 2, spirit: 4, intellect: 1 },
    base: { hp: 190, damage: 11, speed: 62, range: 42, interval: 0.95, projectile: false, heal: 0 },
    skills: [
      { id: 'shield_bash', name: 'Shield Bash', unlockLevel: 1, cooldown: 4, kind: 'aoe', power: 1.25, radius: 30,
        description: 'Strike enemies within 30 px every 4s.' },
      { id: 'guardian', name: 'Guardian', unlockLevel: 3, cooldown: 10, kind: 'guard', power: 0.35, threshold: 0.6,
        description: 'At 60% HP or less on you or an ally, gain 35% damage reduction for 2.5s; nearby allies also benefit. Cooldown 10s.' },
      { id: 'challenge', name: 'Challenge', unlockLevel: 5, cooldown: 12, kind: 'taunt', radius: 58, triggerCount: 2,
        duration: 2.5, guardDuration: 3, power: 0.3,
        description: 'When 2+ enemies are within 58 px, taunt nearby minions for 2.5s and gain 30% damage reduction for 3s. Bosses resist taunt. Cooldown 12s.' },
    ],
  },
  mender: {
    id: 'mender', name: 'Mender', role: 'healer', color: '#78d69b', accent: '#d8ffe5',
    description: 'A support adventurer who restores wounded companions automatically.',
    baseStats: { might: 1, agility: 3, spirit: 5, intellect: 3 },
    base: { hp: 95, damage: 5, speed: 68, range: 105, interval: 1.6, projectile: true, heal: 7, basicHealFactor: 0.55 },
    skills: [
      { id: 'mend', name: 'Mend', unlockLevel: 1, cooldown: 6, kind: 'heal', power: 0.9,
        description: 'Heal the lowest-health living ally in range every 6s.' },
      { id: 'sanctuary', name: 'Sanctuary', unlockLevel: 3, cooldown: 16, kind: 'healAll', power: 0.65, threshold: 0.55,
        description: 'Emergency heal when any living ally is at 55% HP or less; heal all living allies. Cooldown 16s.' },
      { id: 'chain_mend', name: 'Chain Mend', unlockLevel: 5, cooldown: 12, kind: 'chainHeal', power: 0.8,
        radius: 64, threshold: 0.72, minTargets: 2, maxTargets: 3, falloff: 0.65, maxHeal: 20, skillPowerCap: 1.6,
        description: 'When 2+ living allies are below 72% HP, chain capped healing through up to 3 wounded allies within 64 px. Each jump heals 65% as much; no revival or overheal. Sanctuary remains the 55% emergency heal. Cooldown 12s.' },
    ],
  },
  arcanist: {
    id: 'arcanist', name: 'Arcanist', role: 'caster', color: '#c48be8', accent: '#f0d4ff',
    description: 'A ranged spellcaster with area damage and a powerful staff affinity.',
    baseStats: { might: 2, agility: 2, spirit: 2, intellect: 5 },
    base: { hp: 85, damage: 11, speed: 62, range: 125, interval: 1.45, projectile: true, heal: 0 },
    skills: [
      { id: 'ember_bolt', name: 'Ember Bolt', unlockLevel: 1, cooldown: 1.8, kind: 'projectile', power: 1.35,
        description: 'Fire a bonus arcane bolt at a nearby enemy every 1.8s.' },
      { id: 'flame_nova', name: 'Flame Nova', unlockLevel: 3, cooldown: 7, kind: 'aoe', power: 1.5, radius: 48,
        description: 'When an enemy is within 48 px, damage enemies around you. Cooldown 7s.' },
      { id: 'star_snare', name: 'Star Snare', unlockLevel: 5, cooldown: 12, kind: 'snare', power: 0.9,
        radius: 46, castRange: 150, triggerCount: 3, duration: 2, slowFactor: 0.55,
        bossDuration: 0.8, bossSlowFactor: 0.85, damageCap: 32, bossDamageMultiplier: 0.35,
        bossHpFraction: 0.05, skillPowerCap: 1.5,
        description: 'When 3+ enemies cluster within 46 px, deal capped damage and slow their movement for 2s. Bosses take reduced damage and resist the slow. Cooldown 12s.' },
    ],
  },
  ranger: {
    id: 'ranger', name: 'Ranger', role: 'ranged', color: '#d4e157', accent: '#f3ffb0',
    description: 'A mobile marksman who weakens priority targets for the party.',
    baseStats: { might: 3, agility: 5, spirit: 2, intellect: 2 },
    base: { hp: 100, damage: 10, speed: 78, range: 135, interval: 0.9, projectile: true, heal: 0 },
    skills: [
      { id: 'quick_shot', name: 'Quick Shot', unlockLevel: 1, cooldown: 1.1, kind: 'projectile', power: 1.1,
        description: 'Fire a fast bonus arrow at a nearby enemy every 1.1s.' },
      { id: 'hunters_mark', name: "Hunter's Mark", unlockLevel: 3, cooldown: 8, kind: 'mark', power: 1.35,
        description: 'Mark a nearby enemy for 4s, increasing damage it takes by 35%. Cooldown 8s.' },
      { id: 'piercing_shot', name: 'Piercing Shot', unlockLevel: 5, cooldown: 10, kind: 'pierce', power: 1.15,
        castRange: 170, lineWidth: 6, minTargets: 2, maxTargets: 3, damageCap: 36,
        bossDamageMultiplier: 0.45, bossHpFraction: 0.06, skillPowerCap: 1.6,
        description: "With Hunter's Mark on a target lined up with another enemy, fire through up to 3 enemies along a 170px line with a 6px half-width plus enemy radius. Damage is capped; bosses take reduced damage. Cooldown 10s." },
    ],
  },
  rogue: {
    id: 'rogue', name: 'Rogue', role: 'melee', color: '#e58b6f', accent: '#ffd0b5',
    description: 'A fast melee adventurer who punishes isolated enemies and escapes danger.',
    baseStats: { might: 4, agility: 5, spirit: 1, intellect: 2 },
    base: { hp: 125, damage: 15, speed: 88, range: 30, interval: 0.65, projectile: true, projectileKind: 'dagger', heal: 0 },
    skills: [
      { id: 'backstab', name: 'Backstab', unlockLevel: 1, cooldown: 2.5, kind: 'aoe', power: 1.5, radius: 25,
        description: 'Strike a nearby target and enemies around it every 2.5s.' },
      { id: 'smoke_step', name: 'Smoke Step', unlockLevel: 3, cooldown: 8, kind: 'dash', power: 1,
        description: 'When threatened or below half HP, dash away and gain brief invulnerability. Cooldown 8s.' },
      { id: 'knife_fan', name: 'Knife Fan', unlockLevel: 5, cooldown: 10, kind: 'flurry', power: 0.9,
        radius: 42, triggerCount: 3, invulnerability: 0.35, damageCap: 30,
        bossDamageMultiplier: 0.4, bossHpFraction: 0.05, skillPowerCap: 1.5,
        description: 'When 3+ enemies surround you within 42 px, strike each once and gain 0.35s invulnerability. Damage is capped; cooldown 10s.' },
    ],
  },
});

export const COMPANION_CLASS_IDS = Object.freeze(['vanguard', 'mender', 'arcanist', 'ranger', 'rogue']);

// Draft Proposed story writing is kept here so the owner can review it without
// changing generation or combat rules. The three villains are independent.
export const STORY_DEFS = Object.freeze({
  dragon: Object.freeze({
    id: 'dragon',
    name: "The Dragon's Shadow",
    antagonist: 'Ashwing the Dragon',
    bossKind: 'dragon',
    bossSceneId: 'dragon-den',
    color: '#e56b5d',
    requiredQuests: 10,
    description: 'Ashwing\'s fire threatens the vale; track the dragon and break its hold on the kingdom.',
    heroTitle: 'Dragonbane',
    epilogue: 'With Ashwing fallen, the vale sees a dawn without fire. The party returns together, and the Oathleader\'s oath is remembered as the oath that saved the kingdom.',
    milestones: Object.freeze({
      3: Object.freeze({
        title: 'Ashes on the Wind',
        description: 'The party follows Ashwing\'s trail through burning settlements and learns how far the dragon\'s shadow reaches.',
      }),
      6: Object.freeze({
        title: 'The Burning Road',
        description: 'Beyond the ruined road, the party finds the dragon\'s supply lines and cuts them before Ashwing can strike again.',
      }),
      9: Object.freeze({
        title: 'Ashwing\'s Lair',
        description: 'The trail ends beneath the mountains, where the party prepares to face the dragon in its own domain.',
      }),
      10: Object.freeze({
        title: 'The Last Flame',
        description: 'With the lair open and the party united, the final hunt for Ashwing begins.',
      }),
    }),
  }),
  necromancer: Object.freeze({
    id: 'necromancer',
    name: 'The Hollow Crown',
    antagonist: 'The Hollow Necromancer',
    bossKind: 'necromancer',
    bossSceneId: 'necromancer-main-room',
    color: '#9b8bd9',
    requiredQuests: 10,
    description: 'The Hollow Necromancer raises an army beneath the capital; destroy the crown\'s hold before the dead overrun the kingdom.',
    heroTitle: 'Gravewarden',
    epilogue: 'The Hollow Crown is broken and the restless dead lie still. The party returns together, with the Oathleader\'s name carved among the kingdom\'s defenders.',
    milestones: Object.freeze({
      3: Object.freeze({
        title: 'Whispers in the Graveyard',
        description: 'Fresh whispers lead the party through the graveyard and reveal the necromancer\'s growing army.',
      }),
      6: Object.freeze({
        title: 'The Hollow Procession',
        description: 'The party interrupts a procession of the dead and follows its banners toward the hidden crypt.',
      }),
      9: Object.freeze({
        title: 'The Crown\'s Crypt',
        description: 'Beneath the capital, the party finds the crown\'s crypt and prepares to sever its hold over the dead.',
      }),
      10: Object.freeze({
        title: 'The Last Coronation',
        description: 'The necromancer begins the final rite, and the party stands between the crown and the kingdom.',
      }),
    }),
  }),
  cult: Object.freeze({
    id: 'cult',
    name: 'The Ember Cult',
    antagonist: 'The Cult Hierophant',
    bossKind: 'cultist',
    bossSceneId: 'cultist-ritual-room',
    color: '#e58b6f',
    requiredQuests: 10,
    description: 'The Ember Cult prepares a demon gate beneath the capital; stop the Hierophant\'s ritual before it consumes the kingdom.',
    heroTitle: 'Emberward',
    epilogue: 'The demon gate collapses and the Ember Cult is scattered. The party returns together, and the Oathleader\'s vigil becomes a legend of the restored kingdom.',
    milestones: Object.freeze({
      3: Object.freeze({
        title: 'Embers in the Dark',
        description: 'The party follows concealed embers to a cult cell and uncovers the first signs of the ritual.',
      }),
      6: Object.freeze({
        title: 'The Crimson Procession',
        description: 'A crimson procession reveals the cult\'s route to the gate, and the party moves to cut it off.',
      }),
      9: Object.freeze({
        title: 'The Demon Gate',
        description: 'At the threshold of the demon gate, the party gathers its strength for the Hierophant\'s final ritual.',
      }),
      10: Object.freeze({
        title: 'The Final Ritual',
        description: 'The Hierophant opens the gate, and the party makes its last stand against the Ember Cult.',
      }),
    }),
  }),
});

export const STORY_IDS = Object.freeze(Object.keys(STORY_DEFS));
export const DEFAULT_STORY_ID = 'dragon';

const PERIL_MODIFIERS = Object.freeze([
  Object.freeze({
    id: 'empowered',
    threshold: 4,
    name: 'Empowered',
    description: 'Final boss +25% maximum HP and +15% damage.',
    hpMultiplier: 1.25,
    damageMultiplier: 1.15,
    attackSpeedMultiplier: 1,
    speedMultiplier: 1,
  }),
  Object.freeze({
    id: 'relentless',
    threshold: 8,
    name: 'Relentless',
    description: 'Final boss +20% attack speed and +10% movement speed.',
    hpMultiplier: 1,
    damageMultiplier: 1,
    attackSpeedMultiplier: 1.2,
    speedMultiplier: 1.1,
  }),
]);

export const PERIL = Object.freeze({
  MAX: 10,
  MODIFIERS: PERIL_MODIFIERS,
});

function storyKey(value) {
  const key = value && typeof value === 'object' ? value.id : value;
  return typeof key === 'string' && Object.prototype.hasOwnProperty.call(STORY_DEFS, key) ? key : null;
}

function selectedStoryKey(state) {
  if (!state || typeof state !== 'object') return storyKey(state);
  return storyKey(state.story ?? state.questlineId);
}

function mainProgressValue(state) {
  const numeric = Number(state && state.mainProgress);
  return Number.isFinite(numeric) ? Math.max(0, Math.floor(numeric)) : 0;
}

function perilValue(value) {
  const requested = value && typeof value === 'object' ? value.peril : value;
  const numeric = Number(requested);
  return Number.isFinite(numeric) ? Math.max(0, Math.floor(numeric)) : 0;
}

export function getQuestline(state) {
  return STORY_DEFS[selectedStoryKey(state) || DEFAULT_STORY_ID];
}

export function mainQuestsRequired(state) {
  const required = Number(getQuestline(state).requiredQuests);
  return Number.isFinite(required) && required > 0 ? Math.floor(required) : 10;
}

export function isMainQuest(state, quest) {
  if (!quest || typeof quest !== 'object') return false;
  if (quest.finalBoss === true || quest.type === 'boss') return false;
  if (quest.main !== undefined && quest.main !== null) return Boolean(quest.main);
  // Only legacy fixtures infer main status from the selected story.
  return storyKey(quest.story) === getQuestline(state).id;
}

export function isBossUnlocked(state) {
  return mainProgressValue(state) >= mainQuestsRequired(state);
}

export function perilModifiersFor(value) {
  const peril = perilValue(value);
  const result = {
    hpMultiplier: 1,
    damageMultiplier: 1,
    attackSpeedMultiplier: 1,
    speedMultiplier: 1,
  };
  for (const modifier of PERIL.MODIFIERS) {
    if (peril < modifier.threshold) continue;
    for (const key of Object.keys(result)) result[key] *= modifier[key] ?? 1;
  }
  return result;
}

export function nextPerilModifier(value) {
  const peril = perilValue(value);
  return PERIL.MODIFIERS.find((modifier) => peril < modifier.threshold) || null;
}

export function activePerilModifierNames(value) {
  const peril = perilValue(value);
  return PERIL.MODIFIERS.filter((modifier) => peril >= modifier.threshold).map((modifier) => modifier.name);
}

export function perilConsequenceFor(value) {
  const peril = perilValue(value);
  const next = nextPerilModifier(peril);
  return next
    ? `${next.threshold} Peril: ${next.description}`
    : `${PERIL.MAX} Peril: the kingdom falls.`;
}

export const QUEST_TYPE_DEFS = Object.freeze({
  clear: { id: 'clear', name: 'Clear', description: 'Defeat the enemy warband.', target: 15 },
  collect: { id: 'collect', name: 'Recover', description: 'Recover the scattered relics.', target: 5 },
  survive: { id: 'survive', name: 'Survive', description: 'Hold out until the guild escapes.', duration: 25 },
  boss: { id: 'boss', name: 'Final boss', description: 'Defeat the antagonist shaping this run.', target: 1 },
});

// Normal quest objectives scale by tier; final boss requirements stay in QUEST_TYPE_DEFS.
export const QUEST_REQUIREMENTS_BY_DIFFICULTY = Object.freeze({
  1: Object.freeze({
    clear: Object.freeze({ target: 10 }),
    collect: Object.freeze({ target: 3 }),
    survive: Object.freeze({ duration: 15 }),
  }),
  2: Object.freeze({
    clear: Object.freeze({ target: 15 }),
    collect: Object.freeze({ target: 5 }),
    survive: Object.freeze({ duration: 25 }),
  }),
  3: Object.freeze({
    clear: Object.freeze({ target: 25 }),
    collect: Object.freeze({ target: 8 }),
    survive: Object.freeze({ duration: 40 }),
  }),
});

// Data-only scene selection content. Weights are provisional pending playtest;
// visual definitions intentionally live outside the simulation modules.
export const SCENE_DEFS = Object.freeze({
  sewer: Object.freeze({
    id: 'sewer',
    types: Object.freeze(['collect', 'survive']),
    tiers: Object.freeze([1, 2]),
    baseWeight: 4,
    questTagWeights: Object.freeze({ dragon: 1, necromancer: 5, cult: 3 }),
    activeStoryWeights: Object.freeze({ dragon: 1, necromancer: 5, cult: 3 }),
  }),
  cave: Object.freeze({
    id: 'cave',
    types: Object.freeze(['clear', 'collect']),
    tiers: Object.freeze([1, 2, 3]),
    baseWeight: 4,
    questTagWeights: Object.freeze({ dragon: 5, necromancer: 4, cult: 2 }),
    activeStoryWeights: Object.freeze({ dragon: 5, necromancer: 4, cult: 2 }),
  }),
  hallway: Object.freeze({
    id: 'hallway',
    types: Object.freeze(['clear', 'collect', 'survive']),
    tiers: Object.freeze([1, 2, 3]),
    baseWeight: 3,
    questTagWeights: Object.freeze({ dragon: 1, necromancer: 1, cult: 1 }),
    activeStoryWeights: Object.freeze({ dragon: 1, necromancer: 1, cult: 1 }),
  }),
  'castle-hallway': Object.freeze({
    id: 'castle-hallway',
    types: Object.freeze(['clear', 'survive']),
    tiers: Object.freeze([2, 3]),
    baseWeight: 3,
    questTagWeights: Object.freeze({ dragon: 4, necromancer: 2, cult: 4 }),
    activeStoryWeights: Object.freeze({ dragon: 4, necromancer: 2, cult: 4 }),
  }),
  'dragon-den': Object.freeze({
    id: 'dragon-den',
    types: Object.freeze(['clear', 'collect', 'boss']),
    tiers: Object.freeze([3]),
    baseWeight: 1,
    questTagWeights: Object.freeze({ dragon: 8, necromancer: 1, cult: 1 }),
    activeStoryWeights: Object.freeze({ dragon: 8, necromancer: 1, cult: 1 }),
  }),
  'necromancer-main-room': Object.freeze({
    id: 'necromancer-main-room',
    types: Object.freeze(['collect', 'survive', 'boss']),
    tiers: Object.freeze([3]),
    baseWeight: 1,
    questTagWeights: Object.freeze({ dragon: 1, necromancer: 8, cult: 1 }),
    activeStoryWeights: Object.freeze({ dragon: 1, necromancer: 8, cult: 1 }),
  }),
  'cultist-ritual-room': Object.freeze({
    id: 'cultist-ritual-room',
    types: Object.freeze(['clear', 'survive', 'boss']),
    tiers: Object.freeze([3]),
    baseWeight: 1,
    questTagWeights: Object.freeze({ dragon: 1, necromancer: 1, cult: 8 }),
    activeStoryWeights: Object.freeze({ dragon: 1, necromancer: 1, cult: 8 }),
  }),
  forest: Object.freeze({
    id: 'forest',
    types: Object.freeze(['clear', 'collect', 'survive']),
    tiers: Object.freeze([1, 2]),
    baseWeight: 5,
    questTagWeights: Object.freeze({ dragon: 3, necromancer: 2, cult: 3 }),
    activeStoryWeights: Object.freeze({ dragon: 2, necromancer: 1, cult: 2 }),
  }),
  graveyard: Object.freeze({
    id: 'graveyard',
    types: Object.freeze(['collect', 'survive']),
    tiers: Object.freeze([1, 2, 3]),
    baseWeight: 3,
    questTagWeights: Object.freeze({ dragon: 2, necromancer: 6, cult: 4 }),
    activeStoryWeights: Object.freeze({ dragon: 1, necromancer: 6, cult: 4 }),
  }),
  'arcane-library': Object.freeze({
    id: 'arcane-library',
    types: Object.freeze(['clear', 'collect', 'survive']),
    tiers: Object.freeze([2, 3]),
    baseWeight: 3,
    questTagWeights: Object.freeze({ dragon: 2, necromancer: 4, cult: 3 }),
    activeStoryWeights: Object.freeze({ dragon: 4, necromancer: 2, cult: 5 }),
  }),
  'sunlit-ruins': Object.freeze({
    id: 'sunlit-ruins',
    types: Object.freeze(['clear', 'collect']),
    tiers: Object.freeze([1, 2, 3]),
    baseWeight: 4,
    questTagWeights: Object.freeze({ dragon: 4, necromancer: 2, cult: 3 }),
    activeStoryWeights: Object.freeze({ dragon: 3, necromancer: 1, cult: 4 }),
  }),
  'mushroom-grotto': Object.freeze({
    id: 'mushroom-grotto',
    types: Object.freeze(['clear', 'collect', 'survive']),
    tiers: Object.freeze([1, 2]),
    baseWeight: 2,
    questTagWeights: Object.freeze({ dragon: 2, necromancer: 3, cult: 5 }),
    activeStoryWeights: Object.freeze({ dragon: 1, necromancer: 4, cult: 2 }),
  }),
});

export const BOSS_SCENE_IDS = Object.freeze(Object.fromEntries(
  STORY_IDS.map((id) => [id, STORY_DEFS[id].bossSceneId]),
));

export const DIFFICULTY_NAMES = Object.freeze(['', 'Recruit', 'Veteran', 'Elite']);

export const PALETTE = Object.freeze({
  ink: '#10131f', deep: '#171b2d', panel: '#20263b', panelLight: '#2d3550',
  text: '#f4e8c1', muted: '#a7a9b8', gold: '#f6c85f', ember: '#e56b5d',
  grass: '#315b4d', grassLight: '#47765a', stone: '#3c4658', stoneLight: '#596579',
  water: '#275b78', danger: '#e56b5d', heal: '#78d69b', magic: '#c48be8',
});

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function partyCapForLevel(level) {
  const safeLevel = Math.max(1, Math.floor(Number(level) || 1));
  return Math.min(RUN.MAX_PARTY, RUN.START_PARTY + Math.floor((safeLevel - 1) / 2));
}

export function playerLevelForXp(xp) {
  const value = Math.max(0, Number(xp) || 0);
  let level = 1;
  for (let index = 1; index < PLAYER_LEVEL_THRESHOLDS.length; index += 1) {
    if (value >= PLAYER_LEVEL_THRESHOLDS[index]) level = index + 1;
  }
  return level;
}

export function characterLevelForXp(xp) {
  const value = Math.max(0, Number(xp) || 0);
  let level = 1;
  for (let index = 1; index < CHARACTER_LEVEL_THRESHOLDS.length; index += 1) {
    if (value >= CHARACTER_LEVEL_THRESHOLDS[index]) level = index + 1;
  }
  return Math.min(RUN.MAX_CHARACTER_LEVEL, level);
}

export function fameTierFor(fame) {
  const value = Math.max(0, Number(fame) || 0);
  let tier = 1;
  for (let index = 1; index < FAME_THRESHOLDS.length; index += 1) {
    if (value >= FAME_THRESHOLDS[index]) tier = index + 1;
  }
  return tier;
}

export function dojoCost(level) {
  return RUN.DOJO_COST_MULTIPLIER * Math.max(1, Math.floor(Number(level) || 1));
}

export function rerollCost(previousRerolls) {
  return RUN.REROLL_BASE + RUN.REROLL_STEP * Math.max(0, Math.floor(Number(previousRerolls) || 0));
}

export function itemSellPrice(item) {
  const numeric = Number(item && item.price);
  const price = Number.isFinite(numeric) ? Math.max(0, Math.floor(numeric)) : 0;
  if (price <= 0) return 0;
  return Math.min(price, Math.max(1, Math.floor(price * RUN.ITEM_SELL_RATE)));
}

export function playerQuestXp(difficulty = 1, finalBoss = false) {
  return finalBoss ? 50 : 15 + Math.max(1, difficulty) * 5;
}

export function characterQuestXp(difficulty = 1, finalBoss = false) {
  return finalBoss ? 40 : 10 + Math.max(1, difficulty) * 5;
}

export function createEmptyEquipment() {
  return Object.fromEntries(EQUIPMENT_SLOTS.map((slot) => [slot.id, null]));
}

export function equipmentBonus(actor, key) {
  const items = Object.values(actor && actor.equipment ? actor.equipment : {});
  return items.reduce((total, item) => total + (item && item.affixes && Number(item.affixes[key]) ? Number(item.affixes[key]) : 0), 0);
}

export function effectiveStats(actor) {
  const definition = CLASS_DEFS[actor && actor.classId] || CLASS_DEFS.leader;
  const base = actor && actor.stats ? actor.stats : definition.baseStats;
  const result = Object.fromEntries(STAT_KEYS.map((key) => [key, Number(base[key]) || 1]));
  for (const key of STAT_KEYS) result[key] = clamp(result[key] + equipmentBonus(actor, key), 1, 10);
  return result;
}

export function deriveCombatStats(actor) {
  const definition = CLASS_DEFS[actor && actor.classId] || CLASS_DEFS.leader;
  const base = definition.base;
  const stats = effectiveStats(actor);
  const level = Math.max(1, Number(actor && actor.level) || 1);
  const bonus = (key) => equipmentBonus(actor, key);
  return {
    maxHp: Math.round(base.hp + (stats.spirit - 1) * STAT_DEFS.spirit.maxHpPerPoint + (level - 1) * 12 + bonus('maxHp')),
    damage: Math.round((base.damage + (stats.might - 1) * STAT_DEFS.might.damagePerPoint + (level - 1) * 1.5 + bonus('damage')) * 10) / 10,
    speed: Math.round(base.speed + (stats.agility - 1) * STAT_DEFS.agility.speedPerPoint + bonus('speed')),
    attackInterval: Math.max(0.25, base.interval / (1 + (stats.agility - 1) * STAT_DEFS.agility.attackSpeedPerPoint + bonus('haste'))),
    range: base.range + bonus('range'),
    healPower: Math.round((base.heal || 0) + (stats.spirit - 1) * STAT_DEFS.spirit.healingPerPoint + (stats.intellect - 1) * STAT_DEFS.intellect.healingPerPoint + (level - 1) + bonus('heal')),
    skillPower: Math.round((1 + (stats.intellect - 1) * STAT_DEFS.intellect.skillPowerPerPoint + (level - 1) * 0.06 + bonus('skillPower')) * 100) / 100,
    armor: bonus('armor'),
    crit: clamp(bonus('crit'), 0, 0.5),
    stats,
  };
}
