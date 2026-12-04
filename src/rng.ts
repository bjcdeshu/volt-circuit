export interface Rng {
  /** Deterministic float in [0, 1). */
  next(): number;
  /** Deterministic integer in [min, maxInclusive]. */
  nextInt(min: number, maxInclusive: number): number;
  /** Deterministically pick one element from a non-empty array. */
  pick<T>(arr: readonly T[]): T;
  /** Return a deterministically shuffled copy (Fisher-Yates) without mutating input. */
  shuffle<T>(arr: readonly T[]): T[];
}

export function xmur3(str: string): () => number {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  };
}

export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createRng(seed: string): Rng {
  const seedGen = xmur3(seed);
  const rand = mulberry32(seedGen());

  const next = (): number => rand();

  const nextInt = (min: number, maxInclusive: number): number => {
    const lo = Math.ceil(Math.min(min, maxInclusive));
    const hi = Math.floor(Math.max(min, maxInclusive));
    if (hi <= lo) return lo;
    return Math.floor(next() * (hi - lo + 1)) + lo;
  };

  const pick = <T>(arr: readonly T[]): T => {
    if (arr.length === 0) {
      throw new Error("Cannot pick from an empty array");
    }
    return arr[nextInt(0, arr.length - 1)]!;
  };

  const shuffle = <T>(arr: readonly T[]): T[] => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = nextInt(0, i);
      const tmp = copy[i]!;
      copy[i] = copy[j]!;
      copy[j] = tmp;
    }
    return copy;
  };

  return { next, nextInt, pick, shuffle };
}
