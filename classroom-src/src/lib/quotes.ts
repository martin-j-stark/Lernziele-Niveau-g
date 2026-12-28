/** Jeden Tag ein anderes Zitat: läuft in gemischter, aber fester Reihenfolge durch den ganzen Vorrat. */
export function quoteOfDay<T extends { q: string }>(pool: T[], day: number): T | null {
  if (!pool.length) return null; const h = (s: string) => { let x = 7; for (let i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) >>> 0; return x; };
  return pool.slice().sort((a, b) => h(a.q) - h(b.q))[day % pool.length];
}
