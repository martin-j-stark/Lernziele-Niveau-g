/** Verbindung zur Agenda-App: Aufträge, Absenzen, Sitzpläne und Sprung zur Lektion (gemeinsame Dateien auf dem Server). */
import type { Room, SchoolClass, SeatPlan } from './types';
import { S, here } from './model.svelte';
import { codeMatches, type Times } from './homework';
import * as idb from './idb';
import { isoDate, report, today } from './util';
import { time } from './runtime.svelte';

export interface Auftrag { id: string; f?: string; code: string; t: string; a: string; d: string; k: boolean }
export interface Absenz { n?: string; v?: string; nn?: string; k?: string; kl?: string[]; a: string; b?: string; z?: string; t?: string }
export const A = $state({ auf: [] as Auftrag[], sp: {} as Times, abs: { l: [] as Absenz[], stand: '', t: 0 }, names: [] as string[], since: null as string | null });
let files: Record<string, string> = {};
type Rpc = (fn: string, a?: Record<string, unknown>) => Promise<any>;

const json = (n: string) => { try { return JSON.parse(files[n] ?? 'null'); } catch (e) { report(n, e); return null; } };
function read(names: string[]) {
  if (names.includes('auftraege.json')) { const F = json('auftraege.json') ?? {}; A.auf = (F.l ?? []).map((e: any) => ({ id: e.id, f: e.f, code: String(e.code || '').toLowerCase(), t: e.t, a: e.a, d: e.d, k: !!e.k })); if (F.sp) A.sp = F.sp; }
  if (names.includes('absenzen.json')) { const F = json('absenzen.json') ?? {}; if (Array.isArray(F.l)) { A.abs.l = F.l; A.abs.stand = F.stand ?? ''; A.abs.t = F._t ?? 0; } }
  A.names = Object.keys(files);
}
export async function restoreFiles() { files = (await idb.get<Record<string, string>>('meta', 'files')) ?? {}; read(Object.keys(files)); }
let busy = false;
/** Holt neue Dateien. Liefert deren Namen. */
export async function pullFiles(rpc: Rpc): Promise<string[]> {
  if (busy) return []; busy = true;
  try { const r = await rpc('cs_files', { p_since: A.since }); A.since = r.now; const n = (r.files ?? []).filter((f: any) => files[f.n] !== f.b).map((f: any) => f.n); for (const f of r.files ?? []) files[f.n] = f.b; if (n.length) { read(n); await idb.put('meta', [['files', { ...files }]]); } return n; }
  finally { busy = false; }
}
export const jump = (): { hash: string; ts: number } | null => { const g = json('goto.json'); return g?.hash && g.ts ? g : null; };

/** Aufträge aus der Agenda für die offene Lektion. */
export function tasksHere(): Auftrag[] { const f = here(); if (!f) return []; const t = today(); return A.auf.filter((e) => codeMatches(e.code, f.S.name) && (f.L.date ? e.a === f.L.date : e.d >= t && !e.k)).sort((a, b) => (a.d < b.d ? -1 : 1)); }

/* ---------- Absenzen ---------- */
const norm = (x: unknown) => String(x ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const tok = (x: unknown) => norm(x).replace(/\b(blau|gelb|rot|sek|klasse)\b/g, ' ').split(' ').filter(Boolean);
const now = () => new Date(time.now - time.skew);
export function absActive(e: Absenz, d: Date): boolean {
  const t = isoDate(d), range = !!e.b && e.b !== e.a; if (!(e.a === t || (e.b && e.a <= t && t <= e.b))) return false;
  const z = (e.z ?? '').trim(), m = d.getHours() * 60 + d.getMinutes(); if (!z || z === 'HT' || range) return true;
  if (z === 'VM') return m < 735; if (z === 'NM') return m >= 705;
  const r = /(\d{1,2})[:.](\d{2})\s*[-–]\s*(\d{1,2})[:.](\d{2})/.exec(z); return !r || (m >= +r[1] * 60 + +r[2] - 15 && m <= +r[3] * 60 + +r[4]);
}
function classOk(e: Absenz, c: SchoolClass) { const ct = tok(c.name); if (e.kl?.length) return e.kl.some((k) => { const kt = tok(k); return !!ct.length && (ct.every((t) => kt.includes(t)) || kt.every((t) => ct.includes(t))); }); const codes = ct.filter((t) => /^\d[a-z]$/.test(t)); return !codes.length || codes.includes(norm(e.k)); }
export function nameMatch(e: Absenz, s: string): boolean {
  const m = /^(.*?)\s+(\S)\.$/.exec(s.trim()), base = norm(m ? m[1] : s), ini = m ? norm(m[2]) : ''; if (!base) return false;
  if (e.v && norm(e.v) === base && (!ini || !e.nn || norm(e.nn)[0] === ini)) return true;
  const t = (e.n ?? '').trim().split(/\s+/); for (let i = 1; i < t.length; i++) { const first = norm(t.slice(i).join(' ')), lastN = norm(t.slice(0, i).join(' ')); if ((first === base && (!ini || lastN[0] === ini)) || `${first} ${lastN}` === norm(s)) return true; } return false;
}
const minute = $derived.by(() => Math.floor((time.now - time.skew) / 60000));
export function absOf(c: SchoolClass, s: string): Absenz | undefined { void minute; const d = now(); return A.abs.l.find((e) => absActive(e, d) && classOk(e, c) && nameMatch(e, s)); }
const ovKey = (c: SchoolClass, s: string) => c.id + '|' + s;
const ov = () => (S.absOv.d === isoDate(new Date()) ? S.absOv.m : {});
export const isAbsent = (c: SchoolClass, s: string) => { const o = ov()[ovKey(c, s)]; return o === 1 ? false : o === 2 || !!absOf(c, s); };
export const absentOf = (c?: SchoolClass) => c?.students.filter((s) => isAbsent(c, s)) ?? [];
export const presentOf = (c?: SchoolClass) => c?.students.filter((s) => !isAbsent(c, s)) ?? [];
/** Von Hand umschalten, gilt nur heute, auf allen Geräten. */
export function toggleAbsent(c: SchoolClass, s: string) { const want = !isAbsent(c, s), d = isoDate(new Date()), m = { ...ov() }; if (want === !!absOf(c, s)) delete m[ovKey(c, s)]; else m[ovKey(c, s)] = want ? 2 : 1; S.absOv.d = d; S.absOv.m = m; }

/* ---------- Sitzpläne mit der Agenda abgleichen ---------- */
const first = (n: string | null) => (n ?? '').replace(/\s+\S\.$/, '').trim();
export function seatKey(n: string) { const m = /Sek\s*(\d\w)/i.exec(n); if (m) return m[1].toLowerCase(); const t = n.replace(/^blau\s+/i, '').trim().split(/\s+/); return (t[0] + ' ' + (t[1] ?? '')).trim().toUpperCase(); }
const sameSeats = (a: (string | null)[], b: (string | null)[]) => JSON.stringify(a.map(first)) === JSON.stringify(b.map(first));
const layoutId = (l: string, p: string) => { let h = 5381; for (const c of p + l) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0; return 'room-ag' + h.toString(36); };
export async function syncSeats(rpc: Rpc): Promise<string[]> {
  const F: any = json('sitz.json') ?? { v: 1, k: {} }; F.k ??= {}; let out = false; const got: string[] = [];
  for (const c of S.classes) {
    const key = seatKey(c.name), e = F.k[key], p: SeatPlan | undefined = S.seatPlans[c.id]?.[0], R = S.rooms.find((r) => r.id === p?.roomId);
    if (e?.seats && (!p || e.date > p.date)) {
      if (p && R && sameSeats(e.seats, p.seats) && (e.layout ?? '') === R.layout) continue;
      let r = S.rooms.find((x) => x.layout === (e.layout ?? '') && x.pult === (e.pult ?? 'top'));
      if (!r) { const n: Room = { id: layoutId(e.layout ?? '', e.pult ?? 'top'), pos: (S.rooms.at(-1)?.pos ?? 0) + 1, name: 'Agenda ' + c.name, pult: e.pult ?? 'top', layout: e.layout ?? '' }; S.rooms.push(n); r = n; }
      const map = (n: string | null) => { if (!n) return null; const f = first(n); return c.students.find((x) => x === f) ?? c.students.find((x) => x.split(' ')[0] === f.split(' ')[0]) ?? f; };
      S.seatPlans[c.id] = [{ date: e.date, roomId: r.id, seats: e.seats.map(map), src: 'agenda' }, ...(S.seatPlans[c.id] ?? [])].slice(0, 12); c.roomId = r.id; got.push(c.name);
    } else if (p && (!e || p.date > e.date)) { F.k[key] = { date: p.date, layout: R?.layout ?? '', pult: R?.pult ?? 'top', seats: p.seats.map((x) => (x ? first(x) : null)), from: 'classroom' }; out = true; }
  }
  if (out) { F.t = Date.now(); files['sitz.json'] = JSON.stringify(F); await rpc('cs_file_put', { p_name: 'sitz.json', p_body: files['sitz.json'] }); }
  return got;
}
