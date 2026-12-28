/** Sitzplan: Raumplan lesen und Sitzordnung nach Regeln auslosen. */
import type { Room, SchoolClass, SeatPlan } from './types';
import { rand, shuffle } from './util';
export interface Seat { i: number; r: number; c: number; row: number; desk: number; depth: number }
export function parseRoom(R: Room) {
  const lines = (R.layout || '').replace(/\r/g, '').split('\n'), X = /[xX]/; while (lines.length && !lines[0].trim()) lines.shift(); while (lines.length && !lines.at(-1)!.trim()) lines.pop();
  const W = Math.max(0, ...lines.map((l) => l.trimEnd().length)), seats: Seat[] = [], desks: { id: number; seats: number[]; depth: number }[] = []; let row = 0;
  const rows = lines.map((l, r) => {
    if (!X.test(l)) return 'g';
    for (let x = 0; x < W; ) { if (!X.test(l[x] ?? '')) { x++; continue; } const s = x; while (X.test(l[x] ?? '')) x++; for (let k = s; k < x; k += 2) { const d = { id: desks.length, seats: [] as number[], depth: 0 }; desks.push(d); for (let j = k; j < Math.min(k + 2, x); j++) { d.seats.push(seats.length); seats.push({ i: seats.length, r, c: j, row, desk: d.id, depth: 0 }); } } }
    row++; return 's';
  });
  const used = Array.from({ length: W }, (_, c) => lines.some((l) => X.test(l[c] ?? ''))), cols = used.flatMap((u, i) => (u ? [i] : []));
  for (const s of seats) s.depth = R.pult === 'left' ? cols.indexOf(s.c) / Math.max(1, cols.length - 1) : s.row / Math.max(1, row - 1);
  for (const d of desks) d.depth = Math.min(...d.seats.map((i) => seats[i].depth));
  return { W, rows, seats, desks, used };
}
const words = (s: string, rx: RegExp) => (s || '').split(rx).map((x) => x.trim().toLowerCase()).filter(Boolean);
export function generatePlan(c: SchoolClass, R: Room, prev?: SeatPlan): { plan?: SeatPlan; left: number; err?: string } {
  const P = parseRoom(R), O = c.seatOpts ?? { alone: false, flip: false, newNb: true }, names = c.students.slice(), n = names.length;
  if (!P.seats.length) return { left: n, err: 'Der Raum hat keine Plätze.' };
  const desks = shuffle(P.desks).sort((a, b) => a.depth - b.depth), place: number[] = [];
  if (O.alone) for (const d of desks) if (place.length < n) place.push(d.seats[rand(d.seats.length)]);
  for (const d of desks) for (const s of d.seats) if (place.length < n && !place.includes(s)) place.push(s);
  const pSeat = new Map<string, Seat>(), pMate = new Map<string, string>();
  if (prev?.roomId === R.id) prev.seats.forEach((nm, i) => { const s = P.seats[i]; if (!nm || !s) return; pSeat.set(nm, s); const m = P.desks[s.desk].seats.map((j) => (j !== i ? prev.seats[j] : null)).find(Boolean); if (m) pMate.set(nm, m); });
  const front = new Set(words(c.seatRules?.front ?? '', /[,;\n]/)), low = new Map(names.map((x) => [x.toLowerCase(), x]));
  const apart = (c.seatRules?.apart ?? '').split('\n').map((l) => words(l, /\+|&|,|\//).map((x) => low.get(x)).filter(Boolean) as string[]).filter((g) => g.length > 1);
  const score = (a: string[]) => {
    let sc = 0; const at = new Map<string, Seat>(), who = new Map<number, string>(); a.forEach((nm, k) => { at.set(nm, P.seats[place[k]]); who.set(place[k], nm); });
    for (const [nm, s] of at) {
      if (front.has(nm.toLowerCase()) && s.depth > 0.34) sc += 15 + s.depth * 10;
      const ps = pSeat.get(nm); if (O.flip && ps) { if (ps.depth >= 0.5 && s.depth >= 0.5) sc += 4; if (ps.depth < 0.5 && s.depth < 0.5) sc += 2; }
      if (O.newNb) { if (ps?.i === s.i) sc += 3; const m = pMate.get(nm); if (m && P.desks[s.desk].seats.some((j) => j !== s.i && who.get(j) === m)) sc += 6; }
    }
    for (const g of apart) for (let x = 0; x < g.length; x++) for (let y = x + 1; y < g.length; y++) { const A = at.get(g[x]), B = at.get(g[y]); if (A && B) sc += A.desk === B.desk ? 40 : A.r === B.r && Math.abs(A.c - B.c) <= 3 ? 6 : 0; }
    return sc;
  };
  let best: string[] = [], bs = Infinity;
  for (let t = 0; t < 40 && bs > 0; t++) { const a = shuffle(names).slice(0, place.length); let s = score(a); for (let k = 0; k < 300 && s > 0; k++) { const i = rand(a.length), j = rand(a.length); if (i === j) continue; [a[i], a[j]] = [a[j], a[i]]; const z = score(a); if (z <= s) s = z; else [a[i], a[j]] = [a[j], a[i]]; } if (s < bs) { bs = s; best = a; } }
  const seats: (string | null)[] = P.seats.map(() => null); place.forEach((si, k) => (seats[si] = best[k] ?? null));
  return { plan: { date: new Date().toISOString(), roomId: R.id, seats, src: 'gen' }, left: Math.max(0, n - place.length) };
}
/** Gruppenpuzzle: Stammgruppen mit Expertenthemen. */
export interface Puzzle { st: { n: string; t: number }[][]; topics: string[]; phase: number }
export function makePuzzle(names: string[], topics: string[]): Puzzle { const s = shuffle(names), k = topics.length, G = Math.max(1, Math.floor(s.length / k)), st: Puzzle['st'] = Array.from({ length: G }, () => []); s.forEach((n, i) => st[i % G].push({ n, t: i < G * k ? Math.floor(i / G) : (i - G * k) % k })); st.forEach((g) => g.sort((a, b) => a.t - b.t)); return { st, topics, phase: 1 }; }
export function experts(p: Puzzle, max: number) { return p.topics.flatMap((_, t) => { const m = p.st.flat().filter((x) => x.t === t).map((x) => x.n), c = Math.ceil(m.length / Math.max(2, max || 5)); return Array.from({ length: c }, (_, j) => ({ t, part: c > 1 ? `${j + 1}/${c}` : '', names: m.filter((_, i) => i % c === j) })); }); }
