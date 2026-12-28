/** Vergleichen, Zusammenführen und Einspielen von Dokumenten. */

/** Text mit sortierten Feldern: gleich, egal in welcher Reihenfolge die Datenbank die Felder liefert. */
export function canon(o: any): string {
  if (o === null || typeof o !== 'object') return JSON.stringify(o) ?? 'null';
  if (Array.isArray(o)) return '[' + o.map((x) => canon(x)).join(',') + ']';
  const k = Object.keys(o).filter((x) => o[x] !== undefined).sort();
  return '{' + k.map((x) => JSON.stringify(x) + ':' + canon(o[x])).join(',') + '}';
}
const same = (a: any, b: any) => a === b || canon(a) === canon(b);
const isObj = (o: any) => o !== null && typeof o === 'object' && !Array.isArray(o);
const idList = (a: any) => Array.isArray(a) && a.every((x) => isObj(x) && typeof x.id === 'string');

/**
 * Drei-Wege-Zusammenführung: base = letzter gemeinsamer Stand, theirs = Server, mine = hier.
 * Nur wenn beide dasselbe Feld geändert haben, gewinnt «mine» (der andere Stand bleibt im Verlauf).
 */
export function merge3(base: any, theirs: any, mine: any): any {
  if (same(mine, base)) return theirs;
  if (same(theirs, base) || same(theirs, mine)) return mine;
  if (isObj(theirs) && isObj(mine)) {
    const b = isObj(base) ? base : {}, r: any = {};
    for (const k of new Set([...Object.keys(theirs), ...Object.keys(mine)])) {
      const inT = k in theirs, inM = k in mine, inB = k in b;
      if (inT && inM) r[k] = merge3(b[k], theirs[k], mine[k]);
      else if (inT) { if (!inB || !same(theirs[k], b[k])) r[k] = theirs[k]; }
      else if (!inB || !same(mine[k], b[k])) r[k] = mine[k];
    }
    return r;
  }
  if (idList(theirs) && idList(mine) && (theirs.length || mine.length)) {
    const b = idList(base) ? base : [], by = (l: any[]) => new Map<string, any>(l.map((x) => [x.id, x]));
    const B = by(b), T = by(theirs), M = by(mine);
    const orderMine = !same(b.map((x: any) => x.id).filter((i: string) => M.has(i)), mine.map((x: any) => x.id).filter((i: string) => B.has(i)));
    const [first, second] = orderMine ? [mine, theirs] : [theirs, mine];
    const out: any[] = [];
    const take = (id: string) => {
      const t = T.get(id), m = M.get(id), o = B.get(id);
      if (t && m) return merge3(o, t, m);
      if (!o) return t ?? m;
      const rest = t ?? m;
      return rest && !same(rest, o) ? rest : undefined; // gelöscht, aber auf der anderen Seite bearbeitet: behalten
    };
    for (const x of first) { const v = take(x.id); if (v) out.push(v); }
    second.forEach((x: any, i: number) => {
      if (out.some((y) => y.id === x.id) || first.some((y: any) => y.id === x.id)) return;
      const v = take(x.id); if (!v) return;
      const prev = second.slice(0, i).reverse().find((y: any) => out.some((o) => o.id === y.id));
      out.splice(prev ? out.findIndex((o) => o.id === prev.id) + 1 : 0, 0, v);
    });
    return out;
  }
  return mine;
}

/** Überträgt source in target, ohne unveränderte Teile anzufassen (Videos und Eingaben bleiben stehen). */
export function patch(target: any, source: any) {
  for (const k of Object.keys(target)) if (!(k in source)) delete target[k];
  for (const k of Object.keys(source)) {
    const a = target[k], b = source[k];
    if (isObj(a) && isObj(b)) patch(a, b);
    else if (idList(a) && idList(b) && b.length) patchList(a, b);
    else if (!same(a, b)) target[k] = b;
  }
}
export function patchList(t: any[], s: any[]) {
  const have = new Map(t.map((x) => [x.id, x]));
  const next = s.map((x) => { const o = have.get(x.id); if (o) { patch(o, x); return o; } return x; });
  if (next.length !== t.length || next.some((x, i) => t[i]?.id !== x.id)) t.splice(0, t.length, ...next);
}

/** Reihenfolge über Positionszahlen: Verschieben ändert nur das verschobene Element. */
export function placeAt<T extends { pos: number }>(list: T[], item: T, i: number) {
  const j = list.indexOf(item); if (j >= 0) list.splice(j, 1);
  i = Math.max(0, Math.min(list.length, i));
  const a = list[i - 1]?.pos, b = list[i]?.pos;
  item.pos = a === undefined ? (b === undefined ? 1 : b - 1) : b === undefined ? a + 1 : (a + b) / 2;
  list.splice(i, 0, item);
  if (b !== undefined && a !== undefined && !(item.pos > a && item.pos < b)) list.forEach((x, k) => (x.pos = k + 1));
}
export const byPos = (a: { pos: number; id: string }, b: { pos: number; id: string }) => a.pos - b.pos || (a.id < b.id ? -1 : 1);
