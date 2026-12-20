export function nextId(state, kind) {
  if (!state || !Number.isFinite(state.nextId)) throw new Error('A run ID counter is required.');
  state.nextId += 1;
  return `${kind}-${state.nextId}`;
}
