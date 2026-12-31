const cache = new Map();
const CACHE_LIMIT = 4096;

export function isSlimeChunk(chunkX, chunkZ) {
  const key = `${chunkX},${chunkZ}`;
  const known = cache.get(key);
  if (known !== undefined) return known;

  let state = (Math.imul(chunkX, 0x1f1f1f1f) ^ chunkZ) >>> 0;
  const first = state;
  let second = 0;
  for (let i = 1; i < 398; i++) {
    state = (Math.imul(1812433253, state ^ (state >>> 30)) + i) >>> 0;
    if (i === 1) second = state;
  }

  const mixed = (first & 0x80000000) | (second & 0x7fffffff);
  let value = state ^ (mixed >>> 1) ^ (second & 1 ? 0x9908b0df : 0);
  value ^= value >>> 11;
  value ^= (value << 7) & 0x9d2c5680;
  value ^= (value << 15) & 0xefc60000;
  value ^= value >>> 18;

  const result = (value >>> 0) % 10 === 0;
  if (cache.size >= CACHE_LIMIT) cache.clear();
  cache.set(key, result);
  return result;
}