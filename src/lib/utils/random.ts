/* Gerador pseudo-aleatório determinístico (mulberry32) para dados mock reprodutíveis. */
export function createRng(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (min: number, max: number) => Math.floor(next() * (max - min + 1)) + min,
    pick: <T,>(arr: readonly T[]): T => arr[Math.floor(next() * arr.length)],
    weighted: <T,>(items: readonly (readonly [T, number])[]): T => {
      const total = items.reduce((s, [, w]) => s + w, 0);
      let r = next() * total;
      for (const [v, w] of items) {
        r -= w;
        if (r <= 0) return v;
      }
      return items[items.length - 1][0];
    },
    chance: (p: number) => next() < p,
    shuffle: <T,>(arr: readonly T[]): T[] => {
      const out = [...arr];
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
    sample: <T,>(arr: readonly T[], n: number): T[] => {
      const out = [...arr];
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out.slice(0, n);
    },
  };
}
export type Rng = ReturnType<typeof createRng>;

let counter = 0;
/** Identificadores para entidades criadas durante a sessão. */
export function uid(prefix = "id"): string {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${counter.toString(36)}`;
}

/** Código de validação fictício (ex.: A5-7K2Q-9XPM). */
export function validationCode(seed?: number): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const rng = createRng(seed ?? Math.floor(Math.random() * 1e9));
  const block = () => Array.from({ length: 4 }, () => chars[rng.int(0, chars.length - 1)]).join("");
  return `A5-${block()}-${block()}`;
}
