import { CLASS_DEFS } from '../game/config.js';

const SKILL_CUES = {
  quick_shot: 'ranger', ember_bolt: 'arcanist', backstab: 'rogue', shield_bash: 'vanguard',
};

export function createAudioSnapshot(state) {
  const combat = state.combat || null;
  return {
    phase: state.phase,
    boss: Boolean(combat?.quest?.finalBoss || combat?.quest?.type === 'boss'),
    sceneId: combat?.sceneId || state.activeQuest?.sceneId || 'guild',
    questId: state.activeQuest?.id || null,
    party: combat ? combat.party.map((actor) => ({ id: actor.id, hp: actor.hp })) : [],
    enemies: combat ? combat.enemies.map((enemy) => ({ id: enemy.id, hp: enemy.hp })) : [],
    effects: combat ? [...combat.effects] : [],
    kills: combat?.kills || 0,
    collected: combat?.collected || 0,
    dashTime: combat?.dashTime || 0,
  };
}

function changedHp(previous, current, direction) {
  const before = new Map(previous.map((actor) => [actor.id, actor.hp]));
  return current.some((actor) => {
    if (!before.has(actor.id)) return false;
    return direction < 0 ? actor.hp < before.get(actor.id) : actor.hp > before.get(actor.id);
  });
}

export function deriveAudioEvents(previous, current) {
  if (!previous || !current) return [];
  if (previous.phase !== current.phase) {
    if (current.phase === 'action') return ['quest'];
    if (current.phase === 'result') return ['complete'];
    if (current.phase === 'victory') return ['victory'];
    if (current.phase === 'defeat') return ['defeat'];
    return [];
  }
  if (current.phase !== 'action') return [];

  const events = new Set();
  const previousEffects = previous.effects || [];
  const newEffects = (current.effects || []).filter((effect) => !previousEffects.includes(effect));
  const enemyHit = current.kills > previous.kills || changedHp(previous.enemies || [], current.enemies || [], -1);
  const partyDamage = changedHp(previous.party || [], current.party || [], -1);
  const partyHealed = changedHp(previous.party || [], current.party || [], 1);
  const dashed = current.dashTime > previous.dashTime || newEffects.some(e => e.kind === 'dash');
  const skill = newEffects.find(e => e.kind === 'skill');
  const attack = newEffects.find(e => e.kind === 'attack');
  const critical = newEffects.some(e => e.critical);
  const healed = partyHealed || newEffects.some(e => e.healing);
  const relic = current.collected > previous.collected;

  // Movement and objectives take precedence over a cluster of simultaneous attacks.
  if (relic) events.add('relic');
  if (dashed) events.add('dash');
  if (partyDamage) events.add('damage');
  if (healed) events.add('heal');
  if (critical) events.add('critical');
  else if (skill && !healed) events.add(SKILL_CUES[skill.skill] || 'skill');
  else if (attack && CLASS_DEFS[attack.classId]) events.add(attack.classId);
  else if (enemyHit) events.add('hit');
  return [...events].slice(0, 2);
}
