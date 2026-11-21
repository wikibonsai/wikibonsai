// copied from memory-den src/den/lib/util/rng.ts
/**
 * Stateless hash RNG — the house pattern for procedural decisions.
 * Every value is a pure function of (stable key, seed), never a draw from a
 * sequential stream: decorating cell N can never reshuffle cell M, so edits
 * stay local and golden-frame determinism survives refactors. Stable keys the
 * den already has: grid cells, file paths (via hashString), skin ids, semtree
 * node paths. Salt identity traits with a fixed constant and rerollable
 * details with a user seed (subSeed) to split "who it is" from "what it wears".
 * Long sequences (canvas texture strokes) keep a local stream, seeded FROM a
 * hash (streamFrom), so textures stay independent of each other.
 * Mixing constants are the standard public-domain avalanche set
 * (golden-ratio 0x9e3779b1 + murmur3/xxhash finalizers); sequential stream is
 * mulberry32. The older sequential prng() in skins/textures.ts stays for the
 * existing texture suite; new code reaches for this module.
 */

/** avalanche two u32s into one; keys/seeds are treated as 32-bit ints */
export function hashU32(a: number, b: number): number {
  let h: number = Math.imul(a ^ 0x9e3779b1, 0x85ebca6b) ^ Math.imul(b ^ 0x165667b1, 0xc2b2ae3d);
  h = Math.imul(h ^ (h >>> 15), 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 13), 0x165667b1);
  return (h ^ (h >>> 16)) >>> 0;
}

/** uniform [0,1) for (id, seed) */
export function hash01(id: number, seed: number): number {
  return hashU32(id, seed) / 4294967296;
}

/** uniform [min,max) for (id, seed) */
export function hashRange(min: number, max: number, id: number, seed: number): number {
  return min + (max - min) * hash01(id, seed);
}

/** true with probability p for (id, seed); p=0 never, p=1 always */
export function hashBool(p: number, id: number, seed: number): boolean {
  return hash01(id, seed) < p;
}

/** a stable member of arr for (id, seed); an empty arr is a caller bug */
export function hashPick<T>(arr: readonly T[], id: number, seed: number): T {
  if (arr.length === 0) { throw new Error('hashPick: empty array'); }
  return arr[Math.floor(hash01(id, seed) * arr.length)];
}

/** stable 32-bit key for strings (FNV-1a) — file paths, skin ids, keys */
export function hashString(s: string): number {
  let h: number = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** derive a child seed: one world seed, independent per-subsystem streams */
export function subSeed(key: number, seed: number): number {
  return hashU32(key, seed);
}

/** a sequential [0,1) stream (mulberry32) seeded from (key, seed) — for long
    in-texture runs; the stream is order-fragile INSIDE, independent OUTSIDE */
export function streamFrom(key: number, seed: number): () => number {
  let s: number = subSeed(key, seed);
  return (): number => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t: number = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
