import { CLASS_DEFS } from '../game/config.js';

const SKILL_NAMES = new Set(
  Object.values(CLASS_DEFS).flatMap((definition) => definition.skills.map((skill) => skill.name)),
);

export function createAudioSnapshot(state) {
  const combat = state.combat || null;
  return {
    phase: state.phase,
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
  const dashed = current.dashTime > previous.dashTime || newEffects.some((effect) => effect.text === 'DASH');
  const skilled = newEffects.some((effect) => SKILL_NAMES.has(effect.text));
  const healed = partyHealed || newEffects.some((effect) => effect.text.startsWith('+'));
  const relic = current.collected > previous.collected || newEffects.some((effect) => effect.text.startsWith('RELIC'));

  if (enemyHit) events.add('hit');
  if (partyDamage) events.add('damage');
  if (dashed) events.add('dash');
  if (skilled) events.add('skill');
  if (healed && !skilled) events.add('heal');
  if (relic) events.add('relic');
  return [...events];
}
