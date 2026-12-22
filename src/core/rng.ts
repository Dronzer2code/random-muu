// file: src/core/rng.ts
export interface Rng {
  /** 0 <= x < 1 */
  next(): number;
  /** Whole number, both ends included. */
  int(min: number, max: number): number;
  chance(p: number): boolean;
  pick<T>(list: readonly T[]): T;
  /** New array, the input is not changed. */
  shuffle<T>(list: readonly T[]): T[];
  /** Independent stream, the same whatever was drawn from this one before. */
  fork(label: string): Rng;
}

/** xmur3 */
function hash(str: string): number {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}

export function createRng(seed: string): Rng {
  let a = hash(seed);
  /** mulberry32 */
  const next = (): number => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (min: number, max: number): number => min + Math.floor(next() * (max - min + 1));
  return {
    next,
    int,
    chance: (p) => next() < p,
    pick: (list) => list[int(0, list.length - 1)],
    shuffle: (list) => {
      const r = [...list];
      for (let i = r.length - 1; i > 0; i--) {
        const j = int(0, i);
        [r[i], r[j]] = [r[j], r[i]];
      }
      return r;
    },
    fork: (label) => createRng(seed + '/' + label),
  };
}
