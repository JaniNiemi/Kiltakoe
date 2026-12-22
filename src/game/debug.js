import {
  completeDebugQuest,
  defeatDebugEnemies,
  downDebugLeader,
  reviveDebugParty,
} from './combat.js';

export const DEBUG_GOLD_GRANT = 100;
export const DEBUG_FAME_GRANT = 15;

export function createDebugState() {
  return {
    leaderAI: false,
    invulnerable: false,
  };
}

function ok(message) {
  return { ok: true, message };
}

function reject(message) {
  return { ok: false, message };
}

function normalizeDebug(state) {
  state.debug = { ...createDebugState(), ...(state.debug || {}) };
  return state.debug;
}

function combatProblem(state) {
  if (state.phase !== 'action' || !state.combat || state.combat.over) {
    return 'Debug combat actions are only available during an active quest.';
  }
  return '';
}

function setToggle(state, key, enabled, label) {
  const debug = normalizeDebug(state);
  debug[key] = enabled === undefined ? !debug[key] : Boolean(enabled);
  return ok(`Debug ${label} ${debug[key] ? 'enabled' : 'disabled'}.`);
}

export function applyDebugAction(state, payload = {}) {
  const input = payload && typeof payload === 'object' ? payload : {};
  const problem = combatProblem(state);

  switch (input.command) {
    case 'leaderAI':
      return setToggle(state, 'leaderAI', input.enabled, 'leader AI');
    case 'invulnerable':
      return setToggle(state, 'invulnerable', input.enabled, 'invulnerability');
    case 'addGold': {
      if (state.phase !== 'guild') return reject('Debug gold can only be added in the guild.');
      state.gold += DEBUG_GOLD_GRANT;
      return ok(`Debug: added ${DEBUG_GOLD_GRANT} gold.`);
    }
    case 'addFame': {
      if (state.phase !== 'guild') return reject('Debug fame can only be added in the guild.');
      state.fame += DEBUG_FAME_GRANT;
      return ok(`Debug: added ${DEBUG_FAME_GRANT} fame.`);
    }
    case 'reviveParty':
      if (problem) return reject(problem);
      return reviveDebugParty(state)
        ? ok('Debug: party revived at full HP.')
        : reject('The party could not be revived.');
    case 'downLeader':
      if (problem) return reject(problem);
      return downDebugLeader(state)
        ? ok('Debug: leader downed.')
        : reject('The leader is already down.');
    case 'defeatEnemies': {
      if (problem) return reject(problem);
      const count = defeatDebugEnemies(state);
      return ok(`Debug: defeated ${count} ${count === 1 ? 'enemy' : 'enemies'}.`);
    }
    case 'completeQuest':
      if (problem) return reject(problem);
      return completeDebugQuest(state)
        ? ok(state.message)
        : reject('The quest could not be completed.');
    default:
      return reject(`Unknown debug command: ${input.command || '(missing)'}.`);
  }
}
