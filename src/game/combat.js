import {
  WORLD,
  PARTY_HIT_SECONDS,
  BRUTE_CHARGE,
  RUN,
  CLASS_DEFS,
  STORY_DEFS,
  QUEST_TYPE_DEFS,
  PALETTE,
  clamp,
  partyCapForLevel,
  playerLevelForXp,
  characterLevelForXp,
  playerQuestXp,
  characterQuestXp,
  deriveCombatStats,
  STORY_IDS,
  PERIL,
  getQuestline,
  mainQuestsRequired,
  isMainQuest,
  perilModifiersFor,
} from './config.js';
import {
  randomFloat,
  randomInt,
  pick,
  chance,
} from './rng.js';
import { nextId } from './id.js';
import { rollQuestReward } from './generator.js';

const TAU = Math.PI * 2;
const DASH_TIME = 0.18;
const DASH_COOLDOWN = 1.8;
const DASH_INVULNERABILITY = 0.28;
const MAX_STEP = 0.05;
const FORMATION_TEMPLATES = Object.freeze({
  tank: Object.freeze([
    Object.freeze({ forward: 26, side: 0 }),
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
    Object.freeze({ forward: -20, side: -20 }),
    Object.freeze({ forward: -20, side: 20 }),
    Object.freeze({ forward: -38, side: -11 }),
    Object.freeze({ forward: -38, side: 11 }),
  ]),
});
const COMPANION_COMBAT_TUNING = Object.freeze({
  circleRadius: 40,
  rangeRatio: 0.82,
  minFrontlineRange: 16,
  tankNoticeRange: 180,
  meleeNoticeRange: 120,
  minBacklineSafeRange: 64,
  maxBacklineSafeRange: 112,
  backlineMaxOffset: 40,
});
const RELIC_RESPAWN_DELAY = 2;

function finite(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

export function recoverCombatParty(state) {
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
    member.ward = 0;
    member.bastion = 0;
    member.bastionReduction = 0;
    member.invulnerability = 0;
    member.attackTimer = 0;
    for (const key of Object.keys(member.skillTimers)) member.skillTimers[key] = 0;
  }
  combat.leaderDown = false;
  combat.dashCooldown = 0;
  combat.dashTime = 0;
  combat.invulnerability = 0;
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
  const spread = index === 0 ? 0 : Math.min(30 + index * 5, COMPANION_COMBAT_TUNING.circleRadius);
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
    ward: 0,
    bastion: 0,
    bastionReduction: 0,
    healPower: derived.healPower,
    skillPower: derived.skillPower,
    armor: derived.armor,
    crit: derived.crit,
    guardReduction: 0,
    invulnerability: 0,
  };
}

export function createCombat(state, quest) {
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
    perilModifiers: type === 'boss'
      ? PERIL.MODIFIERS.filter((modifier) => finite(state.peril, 0) >= modifier.threshold).map((modifier) => modifier.name)
      : [],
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
    const openingGrunt = spawnEnemy(state, combat, 'grunt');
    openingGrunt.x = 232;
    openingGrunt.y = 110;
    const openingShooter = spawnEnemy(state, combat, 'shooter');
    openingShooter.x = 263;
    openingShooter.y = 100;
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
  const mainProgress = Math.max(0, finite(state.mainProgress, 0));
  const scale = 1 + (difficulty - 1) * 0.22 + mainProgress * 0.035;
  const bases = {
    grunt: { r: 9, hp: 34, speed: 48, damage: 9, range: 18, interval: 1.05 },
    shooter: { r: 8, hp: 28, speed: 42, damage: 8, range: 145, interval: 1.8 },
    brute: { r: 13, hp: 82, speed: 34, damage: 15, range: 24, interval: 1.45 },
    boss: { r: 25, hp: 520, speed: 38, damage: 20, range: 34, interval: 1.15 },
  };
  const base = bases[kind] || bases.grunt;
  const bossModified = kind === 'boss' && questType(quest) === 'boss';
  const multipliers = bossModified ? perilModifiersFor(state.peril) : {
    hpMultiplier: 1,
    damageMultiplier: 1,
    attackSpeedMultiplier: 1,
    speedMultiplier: 1,
  };
  const { hpMultiplier, damageMultiplier, attackSpeedMultiplier, speedMultiplier } = multipliers;
  const modifierIds = bossModified
    ? PERIL.MODIFIERS.filter((modifier) => finite(state.peril, 0) >= modifier.threshold).map((modifier) => modifier.name)
    : [];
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
  const maxHp = Math.round(base.hp * scale * (kind === 'boss' ? 1 + state.party.length * 0.12 : 1) * hpMultiplier);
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
    speed: base.speed * (1 + (difficulty - 1) * 0.05) * speedMultiplier,
    damage: Math.round(base.damage * (1 + (difficulty - 1) * 0.18 + mainProgress * 0.025) * damageMultiplier * 10) / 10,
    range: base.range,
    attackInterval: base.interval / attackSpeedMultiplier,
    attackSpeed: attackSpeedMultiplier,
    perilModifiers: modifierIds,
    attackTimer: randomFloat(state.rng, 0.15, 0.65),
    cooldowns: {
      zone: kind === 'boss' ? 1.8 / attackSpeedMultiplier : 0,
      volley: kind === 'boss' ? 3.2 / attackSpeedMultiplier : 0,
      charge: kind === 'brute' ? randomFloat(state.rng, 1.2, 2.4) : 0,
      windup: 0,
      chargeTime: 0,
      endX: 0,
      endY: 0,
      hit: [],
    },
    flash: 0,
    mark: 0,
    markPower: 1,
    taunt: 0,
    tauntTargetId: null,
    snare: 0,
    snareFactor: 1,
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

function nearestEnemy(combat, source, maxDistance = Infinity, leaderReach = Infinity) {
  let best = null;
  let bestDistance = maxDistance;
  for (const enemy of combat.enemies) {
    if (!livingEnemy(enemy)) continue;
    if (leaderReach !== Infinity && distance(combat.party[0], enemy) > leaderReach) continue;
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
  if (finite(source.taunt, 0) > 0 && source.tauntTargetId) {
    const taunter = combat.party.find((actor) => actor.id === source.tauntTargetId && livingCombatant(actor));
    if (taunter) return taunter;
  }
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

function addEffect(combat, x, y, text, color = PALETTE.text, duration = 0.65, details = {}) {
  combat.effects.push({ x, y, text, color, t: duration, max: duration, ...details });
  if (combat.effects.length > 80) combat.effects.splice(0, combat.effects.length - 80);
}

function addProjectile(combat, source, target, options) {
  const dx = target.x - source.x;
  const dy = target.y - source.y;
  const length = Math.hypot(dx, dy) || 1;
  const speed = options.speed || 240;
  const geometry = options.pierceGeometry;
  combat.projectiles.push({
    x: source.x,
    y: source.y,
    vx: geometry ? geometry.dirX * speed : dx / length * speed,
    vy: geometry ? geometry.dirY * speed : dy / length * speed,
    r: options.r || 4,
    damage: options.damage || 0,
    critical: Boolean(options.critical),
    hostile: Boolean(options.hostile),
    life: options.life || 4,
    color: options.color || PALETTE.text,
    kind: options.kind || 'shot',
    ...(options.pierce ? {
      pierce: Math.max(1, Math.floor(options.pierce)),
      hit: [],
      capstone: Boolean(options.capstone),
      damageCap: Number.isFinite(options.damageCap) ? options.damageCap : Infinity,
      bossDamageMultiplier: Number.isFinite(options.bossDamageMultiplier) ? options.bossDamageMultiplier : 1,
      bossHpFraction: Number.isFinite(options.bossHpFraction) ? options.bossHpFraction : 1,
      ...(geometry ? { pierceGeometry: geometry, traveled: 0 } : {}),
    } : {}),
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
  const critical = combatant.crit > 0 && chance(state.rng, combatant.crit);
  return { damage: critical ? amount * 1.75 : amount, critical };
}

function damageEnemy(state, combat, enemy, amount, critical = false, maxDamage = Infinity) {
  if (!livingEnemy(enemy) || combat.over) return;
  const marked = enemy.mark > 0 ? (enemy.markPower || 1.35) : 1;
  const dealt = Math.min(Math.max(1, amount * marked), Math.max(1, finite(maxDamage, Infinity)));
  enemy.hp -= dealt;
  enemy.flash = 0.12;
  addEffect(combat, enemy.x, enemy.y - enemy.r, String(Math.round(dealt)),
    critical ? PALETTE.gold : PALETTE.text, 0.48,
    { kind: 'number', critical, heavy: critical && dealt >= 25 });
  if (enemy.hp > 0) return;

  enemy.hp = 0;
  combat.kills += 1;
  addEffect(combat, enemy.x, enemy.y, '', PALETTE.gold, 0.35, { kind: 'ash' });
  if (enemy.kind === 'boss') combat.objectiveProgress = 1;
}

function hurtCombatant(state, combat, target, amount) {
  if (!livingCombatant(target) || combat.over) return;
  if (state.debug && state.debug.invulnerable) return;
  if (target.classId === 'leader' && combat.invulnerability > 0) return;
  if (target.invulnerability > 0 || amount <= 0) return;
  if (target.ward > 0) {
    target.ward = 0;
    addEffect(combat, target.x, target.y, '', '#8ceaff', 0.2, { kind: 'burst' });
    return;
  }

  let dealt = Math.max(1, amount - Math.max(0, target.armor || 0));
  if (target.guard > 0) dealt *= 1 - clamp(target.guardReduction || 0.35, 0, 0.75);
  if (target.bastion > 0) dealt *= 1 - clamp(target.bastionReduction || 0, 0, 0.5);
  const guardian = combat.party.find((actor) => (
    livingCombatant(actor) && actor !== target && actor.classId === 'vanguard' &&
    actor.guard > 0 && distance(actor, target) <= 62
  ));
  if (guardian) dealt *= 1 - clamp(guardian.guardReduction || 0.35, 0, 0.75);

  target.hp -= Math.max(1, dealt);
  target.flash = PARTY_HIT_SECONDS;
  addEffect(combat, target.x, target.y - target.r, '-' + Math.round(Math.max(1, dealt)),
    PALETTE.danger, 0.48, { kind: 'number', party: true, heavy: dealt >= 16 });
  if (target.hp > 0) return;
  target.hp = 0;
  target.down = true;
  target.guard = 0;
  target.bastion = 0;
  target.bastionReduction = 0;
  for (const enemy of combat.enemies) {
    if (enemy.tauntTargetId === target.id) {
      enemy.taunt = 0;
      enemy.tauntTargetId = null;
    }
  }
  if (target.classId === 'leader' || combat.party[0] === target) {
    combat.leaderDown = true;
    addEffect(combat, target.x, target.y - 20, 'LEADER DOWN', PALETTE.danger, 1.2);
  } else {
    addEffect(combat, target.x, target.y - 20, 'DOWN', PALETTE.danger, 0.9);
  }
}

function healCombatant(combat, target, amount) {
  if (!livingCombatant(target)) return 0;
  const healed = Math.min(target.maxHp - target.hp, Math.max(0, amount));
  if (healed <= 0) return 0;
  target.hp += healed;
  addEffect(combat, target.x, target.y - target.r, '+' + Math.round(healed), PALETTE.heal,
    0.58, { kind: 'number', party: true, healing: true });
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

function leaderAIKeys(combat) {
  const keys = new Set();
  const leader = combat.party[0];
  if (!livingCombatant(leader)) return keys;
  const type = questType(combat.quest);
  const boss = type === 'boss'
    ? combat.enemies.find((enemy) => livingEnemy(enemy) && enemy.kind === 'boss')
    : null;
  const enemy = boss || nearestEnemy(combat, leader);
  const enemyDistance = enemy ? distance(leader, enemy) : Infinity;
  const strafeSign = Math.floor(combat.time / 3) % 2 === 0 ? 1 : -1;
  let dx = 0;
  let dy = 0;

  if (type === 'collect' && combat.relics.length) {
    const relic = combat.relics[0];
    dx = relic.x - leader.x;
    dy = relic.y - leader.y;
    if (enemy && enemyDistance < 42) {
      dx += (leader.x - enemy.x) / (enemyDistance || 1) * 1.4;
      dy += (leader.y - enemy.y) / (enemyDistance || 1) * 1.4;
    }
  } else if (enemy && type === 'survive') {
    if (enemyDistance < 100) {
      dx = leader.x - enemy.x;
      dy = leader.y - enemy.y;
    } else {
      dx = WORLD.WIDTH / 2 - leader.x;
      dy = WORLD.HEIGHT / 2 - leader.y;
    }
  } else if (enemy && type === 'boss') {
    const phase = combat.time % 5;
    if (phase < 1.25 && enemyDistance > 36) {
      dx = enemy.x - leader.x;
      dy = enemy.y - leader.y;
    } else if (phase < 1.25 && enemyDistance < 28) {
      dx = leader.x - enemy.x;
      dy = leader.y - enemy.y;
    } else if (phase >= 1.25 && enemyDistance < 86) {
      dx = leader.x - enemy.x;
      dy = leader.y - enemy.y;
    } else {
      dx = -(enemy.y - leader.y) * strafeSign;
      dy = (enemy.x - leader.x) * strafeSign;
    }
  } else if (enemy) {
    const desired = 34;
    if (enemyDistance > desired + 8) {
      dx = enemy.x - leader.x;
      dy = enemy.y - leader.y;
    } else if (enemyDistance < desired - 6) {
      dx = leader.x - enemy.x;
      dy = leader.y - enemy.y;
    } else {
      dx = -(enemy.y - leader.y) * strafeSign;
      dy = (enemy.x - leader.x) * strafeSign;
    }
  } else {
    dx = WORLD.WIDTH / 2 - leader.x;
    dy = WORLD.HEIGHT / 2 - leader.y;
  }

  const margin = 24;
  if (leader.x < margin) dx += 2;
  if (leader.x > WORLD.WIDTH - margin) dx -= 2;
  if (leader.y < margin) dy += 2;
  if (leader.y > WORLD.HEIGHT - margin) dy -= 2;
  const length = Math.hypot(dx, dy) || 1;
  dx /= length;
  dy /= length;
  if (dx > 0.25) keys.add('KeyD');
  else if (dx < -0.25) keys.add('KeyA');
  if (dy > 0.25) keys.add('KeyS');
  else if (dy < -0.25) keys.add('KeyW');
  const dashRange = type === 'boss' ? 62 : 40;
  if (enemy && enemyDistance < dashRange && combat.dashCooldown <= 0 && combat.dashTime <= 0) {
    keys.add('Space');
  }
  return keys;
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
    addEffect(combat, leader.x, leader.y, '', PALETTE.gold, 0.24, { kind: 'dash' });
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
  const enemy = nearestEnemy(combat, actor, noticeRange, tuning.circleRadius + attackRange);
  if (!enemy) return anchor;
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
      healCombatant(combat, wounded, Math.round(actor.healPower * definition.base.basicHealFactor));
      actor.attackTimer = actor.attackInterval;
      return;
    }
  }

  const target = nearestEnemy(combat, actor, actor.range);
  if (!target) return;
  actor.faceX = (target.x - actor.x) / (distance(actor, target) || 1);
  actor.faceY = (target.y - actor.y) / (distance(actor, target) || 1);
  const { damage, critical } = rolledDamage(state, actor, actor.damage);
  addEffect(combat, actor.x, actor.y, '', definition.accent, 0.14,
    { kind: 'attack', classId: actor.classId });
  if (definition.base.projectile) {
    addProjectile(combat, actor, target, {
      speed: definition.role === 'ranged' ? 290 : 235,
      damage, critical,
      color: definition.accent,
      kind: definition.base.projectileKind || `${actor.classId}_attack`,
      r: definition.role === 'caster' ? 6 : 4,
    });
  } else {
    damageEnemy(state, combat, target, damage, critical);
  }
  actor.attackTimer = actor.attackInterval;
}

function lowestWounded(combat, source, threshold = 1) {
  return combat.party
    .filter((ally) => livingCombatant(ally) && ally.hp / ally.maxHp < threshold && distance(source, ally) <= Math.max(120, source.range))
    .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0] || null;
}

function boundedSkillPower(actor, skill) {
  const cap = Math.max(0.1, finite(skill.skillPowerCap, 1.6));
  return clamp(finite(actor.skillPower, 1), 0, cap);
}

function capstoneAmount(actor, skill) {
  return Math.max(0, finite(actor.damage, 0) * finite(skill.power, 1) * boundedSkillPower(actor, skill));
}

function capstoneDamageCap(skill, enemy) {
  const absolute = Math.max(1, finite(skill.damageCap, Infinity));
  if (enemy.kind !== 'boss') return absolute;
  const fraction = clamp(finite(skill.bossHpFraction, 0.08), 0.01, 1);
  const maximum = Math.max(1, finite(enemy.maxHp, finite(enemy.hp, 1)));
  return Math.min(absolute, Math.max(1, maximum * fraction));
}

function capstoneBossMultiplier(skill, enemy) {
  return enemy.kind === 'boss' ? clamp(finite(skill.bossDamageMultiplier, 0.5), 0, 1) : 1;
}

function hitCapstone(state, combat, actor, skill, enemy) {
  if (!livingEnemy(enemy)) return;
  const amount = capstoneAmount(actor, skill) * capstoneBossMultiplier(skill, enemy);
  const hit = rolledDamage(state, actor, amount);
  damageEnemy(state, combat, enemy, hit.damage, hit.critical, capstoneDamageCap(skill, enemy));
}

function hitCapstoneProjectile(state, combat, projectile, enemy) {
  const amount = finite(projectile.damage, 0) * capstoneBossMultiplier(projectile, enemy);
  damageEnemy(state, combat, enemy, amount, projectile.critical, capstoneDamageCap(projectile, enemy));
}

function clusteredTarget(combat, actor, skill) {
  const radius = Math.max(1, finite(skill.radius, 46));
  const castRange = Math.max(1, finite(skill.castRange, 150));
  const required = Math.max(1, Math.floor(finite(skill.triggerCount, 3)));
  let best = null;
  for (const center of combat.enemies) {
    if (!livingEnemy(center) || distance(actor, center) > castRange) continue;
    const targets = combat.enemies.filter((enemy) => (
      livingEnemy(enemy) && distance(center, enemy) <= radius + finite(enemy.r, 0)
    ));
    if (targets.length < required) continue;
    if (!best || targets.length > best.targets.length || (
      targets.length === best.targets.length && distance(actor, center) < distance(actor, best.center)
    )) best = { center, targets };
  }
  return best;
}

const PIERCING_EPSILON = 1e-8;

function piercingShotGeometry(actor, target, skill) {
  const dx = target.x - actor.x;
  const dy = target.y - actor.y;
  const length = Math.hypot(dx, dy);
  if (length <= 0.0001) return null;
  return {
    originX: actor.x,
    originY: actor.y,
    dirX: dx / length,
    dirY: dy / length,
    range: Math.max(1, finite(skill.castRange, 170)),
    halfWidth: Math.max(0, finite(skill.lineWidth, 6)),
  };
}

function piercingShotOffset(geometry, x, y) {
  const offsetX = x - geometry.originX;
  const offsetY = y - geometry.originY;
  return {
    along: offsetX * geometry.dirX + offsetY * geometry.dirY,
    across: Math.abs(offsetX * geometry.dirY - offsetY * geometry.dirX),
  };
}

function piercingTarget(combat, actor, skill) {
  const required = Math.max(2, Math.floor(finite(skill.minTargets, 2)));
  const candidates = combat.enemies
    .filter((enemy) => livingEnemy(enemy) && finite(enemy.mark, 0) > 0)
    .map((enemy) => ({ enemy, geometry: piercingShotGeometry(actor, enemy, skill) }))
    .filter((candidate) => candidate.geometry
      && piercingShotOffset(candidate.geometry, candidate.enemy.x, candidate.enemy.y).along <= candidate.geometry.range + PIERCING_EPSILON)
    .sort((a, b) => distance(actor, a.enemy) - distance(actor, b.enemy));
  for (const { enemy: target, geometry } of candidates) {
    const lined = combat.enemies.filter((enemy) => {
      if (!livingEnemy(enemy)) return false;
      const offset = piercingShotOffset(geometry, enemy.x, enemy.y);
      if (offset.along <= 0 || offset.along > geometry.range + PIERCING_EPSILON) return false;
      return offset.across <= geometry.halfWidth + finite(enemy.r, 0) + PIERCING_EPSILON;
    });
    if (lined.length >= required) return { target, targets: lined, geometry };
  }
  return null;
}

function triggerSkill(state, combat, actor, skill) {
  const definition = CLASS_DEFS[actor.classId] || CLASS_DEFS.leader;
  const power = skill.power || 1;
  const amount = actor.damage * power * actor.skillPower;
  function skillEffect(center, radius = 12, details = {}) {
    addEffect(combat, center.x, center.y, '', definition.accent, 0.34,
      { kind: 'skill', skill: skill.id, radius, ...details });
  }
  if (skill.kind === 'taunt') {
    const radius = Math.max(1, finite(skill.radius, 58));
    const nearby = combat.enemies.filter((enemy) => (
      livingEnemy(enemy) && distance(actor, enemy) <= radius + finite(enemy.r, 0)
    ));
    if (nearby.length < Math.max(1, Math.floor(finite(skill.triggerCount, 2)))) return false;
    const duration = Math.max(0, finite(skill.duration, 2.5));
    actor.bastion = Math.max(finite(actor.bastion, 0), Math.max(0, finite(skill.guardDuration, 3)));
    actor.bastionReduction = Math.max(finite(actor.bastionReduction, 0), clamp(finite(skill.power, 0.3), 0, 0.5));
    for (const enemy of nearby) {
      if (enemy.kind === 'boss') continue;
      enemy.taunt = Math.max(finite(enemy.taunt, 0), duration);
      enemy.tauntTargetId = actor.id;
    }
    skillEffect(actor, radius);
    return true;
  }
  if (skill.kind === 'chainHeal') {
    const radius = Math.max(1, finite(skill.radius, 64));
    const threshold = clamp(finite(skill.threshold, 0.55), 0, 1);
    const minimum = Math.max(1, Math.floor(finite(skill.minTargets, 2)));
    const maximum = Math.max(minimum, Math.floor(finite(skill.maxTargets, 3)));
    const remaining = combat.party.filter((ally) => (
      livingCombatant(ally) && ally.hp < ally.maxHp && ally.hp / ally.maxHp < threshold
    ));
    if (remaining.length < minimum) return false;
    const targets = [];
    let source = actor;
    while (targets.length < maximum && remaining.length > 0) {
      let bestIndex = -1;
      let bestFraction = Infinity;
      let bestDistance = Infinity;
      for (let index = 0; index < remaining.length; index += 1) {
        const candidate = remaining[index];
        const currentDistance = distance(source, candidate);
        if (currentDistance > radius) continue;
        const fraction = candidate.hp / candidate.maxHp;
        if (fraction < bestFraction || (fraction === bestFraction && currentDistance < bestDistance)) {
          bestIndex = index;
          bestFraction = fraction;
          bestDistance = currentDistance;
        }
      }
      if (bestIndex < 0) break;
      const [next] = remaining.splice(bestIndex, 1);
      targets.push(next);
      source = next;
    }
    if (targets.length < minimum) return false;
    const falloff = clamp(finite(skill.falloff, 0.65), 0.1, 1);
    const healCap = Math.max(0, finite(skill.maxHeal, 20));
    let restored = 0;
    for (let index = 0; index < targets.length; index += 1) {
      const scale = Math.pow(falloff, index);
      const amount = Math.min(
        finite(actor.healPower, 0) * power * boundedSkillPower(actor, skill) * scale,
        healCap * scale,
      );
      restored += healCombatant(combat, targets[index], amount);
    }
    if (restored <= 0) return false;
    skillEffect(actor, radius, { chain: targets.map((target) => ({ x: target.x, y: target.y })) });
    return true;
  }
  if (skill.kind === 'snare') {
    const cluster = clusteredTarget(combat, actor, skill);
    if (!cluster) return false;
    for (const enemy of cluster.targets) {
      const boss = enemy.kind === 'boss';
      const duration = Math.max(0, boss ? finite(skill.bossDuration, 0.8) : finite(skill.duration, 2));
      const factor = clamp(boss ? finite(skill.bossSlowFactor, 0.85) : finite(skill.slowFactor, 0.55), 0.1, 1);
      if (finite(enemy.snare, 0) <= 0 || factor < finite(enemy.snareFactor, 1)) enemy.snareFactor = factor;
      enemy.snare = Math.max(finite(enemy.snare, 0), duration);
      hitCapstone(state, combat, actor, skill, enemy);
    }
    skillEffect(cluster.center, finite(skill.radius, 46));
    return true;
  }
  if (skill.kind === 'pierce') {
    const line = piercingTarget(combat, actor, skill);
    if (!line) return false;
    const hit = rolledDamage(state, actor, capstoneAmount(actor, skill));
    const geometry = line.geometry;
    addProjectile(combat, actor, line.target, {
      speed: 320,
      damage: hit.damage,
      critical: hit.critical,
      color: definition.accent,
      kind: skill.id,
      r: 5,
      life: 4,
      pierce: Math.max(1, Math.floor(finite(skill.maxTargets, 3))),
      capstone: true,
      damageCap: skill.damageCap,
      bossDamageMultiplier: skill.bossDamageMultiplier,
      bossHpFraction: skill.bossHpFraction,
      pierceGeometry: geometry,
    });
    skillEffect(actor, 14, {
      dirX: geometry.dirX,
      dirY: geometry.dirY,
    });
    return true;
  }
  if (skill.kind === 'flurry') {
    const radius = Math.max(1, finite(skill.radius, 42));
    const nearby = combat.enemies.filter((enemy) => (
      livingEnemy(enemy) && distance(actor, enemy) <= radius + finite(enemy.r, 0)
    ));
    if (nearby.length < Math.max(1, Math.floor(finite(skill.triggerCount, 3)))) return false;
    actor.invulnerability = Math.max(finite(actor.invulnerability, 0), Math.max(0, finite(skill.invulnerability, 0.35)));
    for (const enemy of nearby) hitCapstone(state, combat, actor, skill, enemy);
    skillEffect(actor, radius);
    return true;
  }
  if (skill.kind === 'aoe') {
    const radius = skill.radius || 30;
    let center = actor;
    if (skill.id === 'backstab') {
      const target = nearestEnemy(combat, actor, Math.max(actor.range, radius));
      if (!target) return false;
      center = target;
    } else if (!combat.enemies.some((enemy) => livingEnemy(enemy) && distance(actor, enemy) <= radius + enemy.r)) {
      return false;
    }
    for (const enemy of combat.enemies) {
      if (livingEnemy(enemy) && distance(center, enemy) <= radius + enemy.r) {
        const hit = rolledDamage(state, actor, amount);
        damageEnemy(state, combat, enemy, hit.damage, hit.critical);
      }
    }
    skillEffect(center, radius);
    return true;
  }
  if (skill.kind === 'projectile') {
    const target = nearestEnemy(combat, actor, Math.max(actor.range, 150));
    if (!target) return false;
    addProjectile(combat, actor, target, {
      speed: 275,
      ...rolledDamage(state, actor, amount),
      color: definition.accent,
      kind: skill.id,
      r: 6,
      life: 4,
    });
    skillEffect(actor);
    return true;
  }
  if (skill.kind === 'aura') {
    let restored = 0;
    for (const ally of combat.party) {
      if (livingCombatant(ally) && distance(actor, ally) <= skill.radius) {
        restored += healCombatant(combat, ally, power);
      }
    }
    if (restored) skillEffect(actor, skill.radius);
    return true;
  }
  if (skill.kind === 'heal') {
    const target = lowestWounded(combat, actor);
    if (!target) return false;
    const healing = actor.healPower * power * Math.min(actor.skillPower, 1.6);
    healCombatant(combat, target, healing);
    skillEffect(target);
    return true;
  }
  if (skill.kind === 'ward') {
    const nearby = combat.party.filter(ally => livingCombatant(ally) && distance(actor, ally) <= skill.radius);
    if (!nearby.some(ally => ally.hp <= ally.maxHp * skill.threshold)) return false;
    for (const ally of nearby) ally.ward = skill.duration;
    skillEffect(actor, skill.radius);
    return true;
  }
  if (skill.kind === 'healAll') {
    const threshold = skill.threshold || 0.65;
    if (!combat.party.some((ally) => livingCombatant(ally) && ally.hp / ally.maxHp <= threshold)) return false;
    const healing = actor.healPower * power * Math.min(actor.skillPower, 1.6);
    skillEffect(actor);
    for (const ally of combat.party) healCombatant(combat, ally, healing);
    return true;
  }
  if (skill.kind === 'guard') {
    const threshold = skill.threshold || 0.6;
    const protectedActors = skill.id === 'oathguard' ? [actor] : combat.party;
    if (!protectedActors.some((ally) => livingCombatant(ally) && ally.hp / ally.maxHp <= threshold)) return false;
    actor.guard = 2.5;
    actor.guardReduction = power;
    skillEffect(actor);
    return true;
  }
  if (skill.kind === 'mark') {
    const target = nearestEnemy(combat, actor, actor.range);
    if (!target) return false;
    target.mark = 4;
    target.markPower = power;
    actor.mark = 4;
    skillEffect(target);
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
    skillEffect(actor);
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
  // Age all wards before anyone casts so every recipient gets the same duration.
  for (const ally of combat.party) ally.ward = Math.max(0, (ally.ward || 0) - dt);
  updateLeader(state, combat, dt, keys);
  for (let index = 0; index < combat.party.length; index += 1) {
    const actor = combat.party[index];
    actor.flash = Math.max(0, actor.flash - dt);
    actor.mark = Math.max(0, actor.mark - dt);
    actor.guard = Math.max(0, actor.guard - dt);
    actor.bastion = Math.max(0, finite(actor.bastion, 0) - dt);
    if (actor.bastion <= 0) actor.bastionReduction = 0;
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
    enemy.taunt = Math.max(0, finite(enemy.taunt, 0) - dt);
    if (enemy.taunt <= 0) enemy.tauntTargetId = null;
    enemy.snare = Math.max(0, finite(enemy.snare, 0) - dt);
    enemy.cooldowns.zone = Math.max(0, enemy.cooldowns.zone - dt);
    enemy.cooldowns.volley = Math.max(0, enemy.cooldowns.volley - dt);
    enemy.cooldowns.charge = Math.max(0, enemy.cooldowns.charge - dt);
    const target = nearestParty(combat, enemy);
    if (!target) continue;
    const current = distance(enemy, target);
    const color = STORY_DEFS[enemy.variant] ? STORY_DEFS[enemy.variant].color : PALETTE.danger;
    const movementSpeed = finite(enemy.speed, 0) * (finite(enemy.snare, 0) > 0
      ? clamp(finite(enemy.snareFactor, 1), 0.1, 1)
      : 1);

    if (enemy.kind === 'boss') {
      if (current > enemy.range) moveToward(enemy, target.x, target.y, dt, movementSpeed);
      if (current <= enemy.range && enemy.attackTimer <= 0) {
        hurtCombatant(state, combat, target, enemy.damage);
        enemy.attackTimer = enemy.attackInterval;
      }
      if (enemy.cooldowns.zone <= 0) {
        const radius = enemy.variant === 'dragon' ? 58 : 46;
        addZone(combat, target.x, target.y, radius, 1.1, enemy.damage * 1.15, true);
        enemy.cooldowns.zone = (enemy.variant === 'cult' ? 2.5 : 3.4) / enemy.attackSpeed;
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
        enemy.cooldowns.volley = 4.2 / enemy.attackSpeed;
      }
    } else if (enemy.kind === 'shooter') {
      if (current > enemy.range * 0.85) moveToward(enemy, target.x, target.y, dt, movementSpeed);
      else if (current < 68) moveAway(enemy, target.x, target.y, dt, movementSpeed);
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
        if (cooldowns.windup <= 0) cooldowns.chargeTime = BRUTE_CHARGE.duration;
      } else if (cooldowns.chargeTime > 0) {
        const step = Math.min(1, dt / cooldowns.chargeTime);
        enemy.x += (cooldowns.endX - enemy.x) * step;
        enemy.y += (cooldowns.endY - enemy.y) * step;
        cooldowns.chargeTime = Math.max(0, cooldowns.chargeTime - dt);
        const arrived = cooldowns.chargeTime === 0;
        for (const ally of combat.party) {
          if (!livingCombatant(ally) || cooldowns.hit.includes(ally.id)) continue;
          const hitRange = arrived ? BRUTE_CHARGE.radius : enemy.r + ally.r;
          if (distance(enemy, ally) <= hitRange) {
            hurtCombatant(state, combat, ally, enemy.damage * 1.25);
            cooldowns.hit.push(ally.id);
          }
        }
        if (arrived) {
          enemy.attackTimer = 0.8;
          addEffect(combat, enemy.x, enemy.y, '', PALETTE.danger, 0.22, { kind: 'burst' });
        }
      } else {
        if (cooldowns.charge <= 0 && current > 55 && current <= BRUTE_CHARGE.maxDistance) {
          cooldowns.windup = BRUTE_CHARGE.windup;
          cooldowns.charge = 4;
          cooldowns.endX = clamp(target.x, enemy.r, WORLD.WIDTH - enemy.r);
          cooldowns.endY = clamp(target.y, enemy.r, WORLD.HEIGHT - enemy.r);
          cooldowns.hit = [];
        } else if (current > enemy.range) {
          moveToward(enemy, target.x, target.y, dt, movementSpeed);
        }
        if (current <= enemy.range && enemy.attackTimer <= 0) {
          hurtCombatant(state, combat, target, enemy.damage);
          enemy.attackTimer = 1.45;
        }
      }
    } else {
      if (current > enemy.range) moveToward(enemy, target.x, target.y, dt, movementSpeed);
      if (current <= enemy.range && enemy.attackTimer <= 0) {
        hurtCombatant(state, combat, target, enemy.damage);
        enemy.attackTimer = 1.05;
      }
    }
    if (combat.over) return;
  }
}

function updatePiercingShotProjectile(state, combat, projectile, dt) {
  const geometry = projectile.pierceGeometry;
  const speed = Math.hypot(projectile.vx, projectile.vy);
  const step = Math.max(0, speed * dt);
  const traveled = finite(projectile.traveled, 0);
  const remaining = Math.max(0, geometry.range - traveled);
  const travel = Math.min(step, remaining);
  const nextTraveled = travel === remaining ? geometry.range : traveled + travel;
  projectile.traveled = nextTraveled;
  projectile.x = geometry.originX + geometry.dirX * nextTraveled;
  projectile.y = geometry.originY + geometry.dirY * nextTraveled;
  projectile.life -= dt;
  if (projectile.life <= 0 || projectile.x < -40 || projectile.x > WORLD.WIDTH + 40 || projectile.y < -40 || projectile.y > WORLD.HEIGHT + 40) {
    projectile.life = 0;
    return;
  }

  const startAlong = traveled;
  const endAlong = projectile.traveled;
  const firstAlong = Math.min(startAlong, endAlong);
  const lastAlong = Math.max(startAlong, endAlong);
  const hits = [];
  if (!Array.isArray(projectile.hit)) projectile.hit = [];
  for (const enemy of combat.enemies) {
    if (!livingEnemy(enemy) || projectile.hit.includes(enemy.id)) continue;
    const offset = piercingShotOffset(geometry, enemy.x, enemy.y);
    if (offset.along <= 0 || offset.along > geometry.range + PIERCING_EPSILON) continue;
    if (offset.across > geometry.halfWidth + finite(enemy.r, 0) + PIERCING_EPSILON) continue;
    if (offset.along < firstAlong - PIERCING_EPSILON || offset.along > lastAlong + PIERCING_EPSILON) continue;
    hits.push({ enemy, along: offset.along });
  }
  hits.sort((a, b) => a.along - b.along);
  for (const hit of hits) {
    hitCapstoneProjectile(state, combat, projectile, hit.enemy);
    projectile.hit.push(hit.enemy.id);
    projectile.pierce -= 1;
    if (projectile.pierce <= 0) {
      projectile.life = 0;
      break;
    }
  }
  if (projectile.traveled >= geometry.range) projectile.life = 0;
}

function updateProjectiles(state, combat, dt) {
  for (const projectile of combat.projectiles) {
    if (projectile.pierceGeometry) {
      updatePiercingShotProjectile(state, combat, projectile, dt);
      if (combat.over) return;
      continue;
    }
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
      if (projectile.pierce && !Array.isArray(projectile.hit)) projectile.hit = [];
      for (const enemy of combat.enemies) {
        if (!livingEnemy(enemy) || (projectile.hit || []).includes(enemy.id)) continue;
        if (distance(projectile, enemy) > projectile.r + enemy.r) continue;
        if (projectile.capstone) hitCapstoneProjectile(state, combat, projectile, enemy);
        else damageEnemy(state, combat, enemy, projectile.damage, projectile.critical);
        if (projectile.pierce) {
          projectile.hit.push(enemy.id);
          projectile.pierce -= 1;
          if (projectile.pierce <= 0) projectile.life = 0;
        } else {
          projectile.life = 0;
        }
        if (projectile.life <= 0) break;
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
    addEffect(combat, zone.x, zone.y, '', PALETTE.danger, 0.22, { kind: 'burst' });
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

function syncLeaderDown(combat) {
  const leader = combat.party[0];
  if (!leader || livingCombatant(leader)) return;
  leader.hp = 0;
  leader.down = true;
  combat.leaderDown = true;
}

function snapshotParty(state, combat) {
  const roster = new Map((state.party || []).map((actor) => [actor.id, actor]));
  return combat.party.map((member) => {
    const actor = roster.get(member.actorId);
    return {
      actorId: member.actorId,
      name: member.name,
      classId: member.classId,
      level: actor?.level ?? member.level,
      down: Boolean(member.down),
      hp: Math.max(0, finite(member.hp, 0)),
      maxHp: finite(member.maxHp, 0),
    };
  });
}

function completeQuest(state) {
  const combat = state.combat;
  if (!combat || combat.over) return;
  syncLeaderDown(combat);
  const leaderDowned = Boolean(combat.leaderDown);
  combat.over = true;
  const quest = combat.quest;
  const finalBoss = questType(quest) === 'boss';
  const mainContract = !finalBoss && isMainQuest(state, quest);
  const previousMainProgress = Math.max(0, finite(state.mainProgress, 0));
  const previousPeril = Math.max(0, finite(state.peril, 0));
  const questline = getQuestline(state);
  const difficulty = questDifficulty(quest);
  const reward = rollQuestReward(state, quest);
  const oldPlayerLevel = state.playerLevel;
  const oldPartyCap = partyCapForLevel(state && state.playerLevel);
  const playerXp = playerQuestXp(difficulty, finalBoss);
  const characterXp = characterQuestXp(difficulty, finalBoss);
  const characterLevels = [];

  state.gold += reward.gold;
  state.fame += reward.fame;
  state.playerXp += playerXp;
  state.playerLevel = playerLevelForXp(state.playerXp);
  state.partyCap = partyCapForLevel(state && state.playerLevel);
  for (const actor of state.party) {
    const oldLevel = actor.level;
    actor.xp = Math.max(0, finite(actor.xp, 0)) + characterXp;
    actor.level = Math.min(RUN.MAX_CHARACTER_LEVEL, Math.max(actor.level, characterLevelForXp(actor.xp)));
    if (actor.level > oldLevel) characterLevels.push({ actorId: actor.id, from: oldLevel, to: actor.level });
  }

  let kingdomFalls = false;
  let milestone = null;
  if (finalBoss) {
    state.phase = 'victory';
    state.defeatReason = null;
  } else {
    state.questIndex = Math.max(0, finite(state.questIndex, 0)) + 1;
    if (mainContract) {
      state.mainProgress = Math.min(mainQuestsRequired(state), previousMainProgress + 1);
      milestone = quest.milestone || questline.milestones?.[state.mainProgress] || null;
      state.phase = 'result';
      state.defeatReason = null;
    } else {
      state.peril = Math.min(PERIL.MAX, previousPeril + 1);
      kingdomFalls = state.peril >= PERIL.MAX;
      state.phase = kingdomFalls ? 'defeat' : 'result';
      state.defeatReason = kingdomFalls ? 'kingdom-falls' : null;
    }
  }
  state.rerolls = 0;
  state.selectedQuestId = null;
  const baseGold = finite(reward.baseGold, 0);
  const baseFame = finite(reward.baseFame, 0);
  const mainProgressAfter = Math.max(0, finite(state.mainProgress, 0));
  const perilAfter = Math.max(0, finite(state.peril, 0));
  state.lastReward = {
    ...reward,
    questId: quest.id,
    questTitle: quest.title || quest.name || QUEST_TYPE_DEFS[questType(quest)].name,
    finalBoss,
    contractKind: finalBoss ? 'boss' : mainContract ? 'main' : 'side',
    ending: finalBoss ? 'hero' : kingdomFalls ? 'kingdom-falls' : 'result',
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
    questlineName: questline.name,
    mainProgressBefore: previousMainProgress,
    mainProgressAfter,
    requiredMain: mainQuestsRequired(state),
    perilBefore: previousPeril,
    perilAfter,
    perilDelta: perilAfter - previousPeril,
    perilMax: PERIL.MAX,
    milestone,
    defeatReason: state.defeatReason || null,
    heroTitle: finalBoss ? questline.heroTitle : null,
    epilogue: finalBoss ? questline.epilogue : '',
    partySnapshot: snapshotParty(state, combat),
  };
  state.message = finalBoss
    ? `Victory! Earned ${reward.gold} gold and ${reward.fame} fame.`
    : kingdomFalls
      ? 'The kingdom has fallen.'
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

export function reviveDebugParty(state) {
  const combat = state.combat;
  if (!combat || combat.over) return false;
  for (const member of combat.party) {
    member.hp = member.maxHp;
    member.down = false;
    member.flash = 0;
    member.guard = 0;
    member.ward = 0;
    member.bastion = 0;
    member.bastionReduction = 0;
  }
  combat.leaderDown = false;
  return true;
}

export function downDebugLeader(state) {
  const combat = state.combat;
  if (!combat || combat.over) return false;
  const leader = combat.party[0];
  if (!livingCombatant(leader)) return false;
  leader.hp = 0;
  leader.down = true;
  leader.guard = 0;
  leader.ward = 0;
  leader.bastion = 0;
  leader.bastionReduction = 0;
  for (const enemy of combat.enemies) {
    if (enemy.tauntTargetId === leader.id) {
      enemy.taunt = 0;
      enemy.tauntTargetId = null;
    }
  }
  combat.leaderDown = true;
  addEffect(combat, leader.x, leader.y - 20, 'LEADER DOWN', PALETTE.danger, 1.2);
  return true;
}

export function defeatDebugEnemies(state) {
  const combat = state.combat;
  if (!combat || combat.over) return 0;
  let count = 0;
  for (const enemy of combat.enemies) {
    if (!livingEnemy(enemy)) continue;
    damageEnemy(state, combat, enemy, enemy.hp + enemy.maxHp + 1);
    count += 1;
  }
  return count;
}

export function completeDebugQuest(state) {
  const combat = state.combat;
  if (!combat || combat.over) return false;
  const type = questType(combat.quest);
  if (type === 'clear') {
    combat.kills = questTarget(combat.quest, type);
  } else if (type === 'collect') {
    combat.collected = questTarget(combat.quest, type);
    combat.relics = [];
  } else if (type === 'survive') {
    combat.time = Math.max(combat.time, questDuration(combat.quest));
  } else {
    combat.objectiveProgress = 1;
  }
  checkObjective(state, combat);
  return combat.over;
}

function resolveCombatOutcome(state, combat) {
  if (combat.over) return true;
  syncLeaderDown(combat);
  checkObjective(state, combat);
  if (combat.over) return true;
  if (combat.party.some(livingCombatant)) return false;

  combat.over = true;
  state.phase = 'defeat';
  state.defeatReason = 'party-wipe';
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
    const input = state.debug && state.debug.leaderAI ? leaderAIKeys(state.combat) : keys;
    updateCombat(state, state.combat, step, input);
    remaining -= step;
  }
  return state;
}
