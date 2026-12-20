export function createRng(seed = 0x51f15e) {
  const numericSeed = Number(seed);
  return { state: (Number.isFinite(numericSeed) ? numericSeed : 0x51f15e) >>> 0 };
}

export function nextRandom(rng) {
  if (!rng || !Number.isFinite(rng.state)) throw new Error('A seeded RNG state is required.');
  rng.state = (Math.imul(rng.state, 1664525) + 1013904223) >>> 0;
  return rng.state / 4294967296;
}

export function randomFloat(rng, min = 0, max = 1) {
  return min + nextRandom(rng) * (max - min);
}

export function randomInt(rng, min, max) {
  const low = Math.ceil(Math.min(min, max));
  const high = Math.floor(Math.max(min, max));
  return low + Math.floor(nextRandom(rng) * (high - low + 1));
}

export function pick(rng, values) {
  if (!Array.isArray(values) || values.length === 0) return undefined;
  return values[randomInt(rng, 0, values.length - 1)];
}

export function chance(rng, probability) {
  return nextRandom(rng) < probability;
}

export function shuffle(rng, values) {
  const result = values.slice();
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = randomInt(rng, 0, index);
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

export function makeSeed() {
  if (globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
    const values = new Uint32Array(1);
    globalThis.crypto.getRandomValues(values);
    return values[0] >>> 0;
  }
  return Date.now() >>> 0;
}
