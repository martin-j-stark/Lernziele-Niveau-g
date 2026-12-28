/**
 * Leinwand: zweites Fenster oder zweites Gerät am Smartboard.
 * Genau ein Gerät steuert. Gleicher Browser: direkt (BroadcastChannel, auch offline), sonst über Supabase.
 */
import { S, here, nav, slide, findLesson } from './model.svelte';
import { canon, merge3, patch, patchList } from './merge';
import { RT, rt as rtOf, time } from './runtime.svelte';
import { ui } from './ui.svelte';
import { A } from './agenda.svelte';
import { clone, report, uid } from './util';

export const room = $state({ ctl: sessionStorage.getItem('cs2-ctl') === '1', on: false, has: false, ended: false });
const me = uid(), bc = 'BroadcastChannel' in window ? new BroadcastChannel('cs2-board') : null;
let remote: ((event: string, payload: any) => void) | null = null, seen = 0, seeks = 0, onNav: (d: any) => void = () => {};
export function setRemote(f: typeof remote) { remote = f; if (ui.board) say('hello'); }
export const setNavHandler = (f: (d: any) => void) => (onNav = f);
interface Msg { id: string; from: string; k: string; t: number; d?: any; seen?: string; n?: number; i?: number; s?: string; g?: string }

const PART = 180000;
function say(k: string, d?: any, extra: Partial<Msg> = {}) {
  const m: Msg = { id: uid(), from: me, k, t: Date.now(), d, ...extra };
  bc?.postMessage(m);
  if (remote) {
    const s = JSON.stringify(m);
    if (s.length < PART) remote('b', m);
    else { const n = Math.ceil(s.length / PART); for (let i = 0; i < n; i++) remote('b', { id: uid(), g: m.id, from: me, k: 'part', t: m.t, n, i, s: s.slice(i * PART, (i + 1) * PART) }); }
  }
  return m.id;
}
export function takeControl() { room.ctl = true; room.ended = false; sessionStorage.setItem('cs2-ctl', '1'); last = ''; say('claim'); }
function release() { room.ctl = false; sessionStorage.removeItem('cs2-ctl'); }
export function endBoard() { say('end'); }
export const sendNav = (d: any) => say('nav', d);

/* ---------- Ausschnitt, den die Leinwand zeigt ---------- */
function view(): any {
  const f = here(), s = slide(); if (!f || !s) return null;
  const ws = [...S.globalWidgets, ...f.L.widgets, ...s.widgets], rt: any = {}, plans: any = {};
  for (const w of ws) { if (RT[w.id] && Object.keys(RT[w.id]).length) rt[w.id] = RT[w.id]; if (w.type === 'seat') { const c = w.data.classId || f.L.classId || (S.classes.length === 1 ? S.classes[0].id : ''); if (S.seatPlans[c]) plans[c] = S.seatPlans[c]; } }
  const { chapters, ...subj } = f.S, { lessons, ...chap } = f.C, bg = s.bg;
  return {
    subj, chap, L: { ...f.L, slides: [] }, slide: s, g: S.globalWidgets, rt, plans, classes: S.classes, rooms: S.rooms, abs: { l: A.abs.l, stand: A.abs.stand }, ov: S.absOv, auf: A.auf, sp: A.sp, swap: ui.swap, mode: S.prefs.bgMode,
    assets: bg.type === 'asset' && S.assets[bg.key] ? { [bg.key]: S.assets[bg.key] } : {}, dates: chapters.flatMap((c) => c.lessons).map((l) => l.date).filter(Boolean).sort().slice(-80), fill: ui.fill
  };
}
function show(v: any) {
  const L = { ...v.L, slides: [v.slide] }, st = { subjects: [{ ...v.subj, chapters: [{ ...v.chap, lessons: [L] }, { id: 'termine', pos: 1e6, name: '', lessons: v.dates.map((d: string, i: number) => ({ id: 'd' + i, pos: i, date: d, title: '', widgets: [], slides: [], classId: '', goal: '', lp21: '', notes: '' })) }] }], classes: v.classes, rooms: v.rooms, seatPlans: v.plans, globalWidgets: v.g, assets: v.assets, absOv: v.ov, prefs: { ...S.prefs, bgMode: v.mode } };
  patch(S, clone(st)); nav.lessonId = v.L.id; nav.slideIdx = 0; for (const [k, r] of Object.entries<any>(v.rt)) patch(rtOf(k), r); A.abs.l = v.abs.l; A.abs.stand = v.abs.stand; A.auf = v.auf; A.sp = v.sp; ui.swap = v.swap; ui.fill = v.fill; room.has = true; room.ended = false;
}
/** Rückmeldung der Leinwand in den richtigen Datensatz übernehmen. */
function absorb(v: any) {
  const L = findLesson(v.L.id)?.L; if (!L) return; const s = L.slides.find((x) => x.id === v.slide.id);
  if (s) patchList(s.widgets, v.slide.widgets); patchList(L.widgets, v.L.widgets); patchList(S.globalWidgets, v.g);
  for (const [k, p] of Object.entries(v.plans)) if (canon(S.seatPlans[k]) !== canon(p)) S.seatPlans[k] = p as any;
  patchList(S.classes, v.classes); patch(S.absOv, v.ov); ui.swap = v.swap;
  for (const [k, r] of Object.entries(v.rt)) RT[k] ? patch(RT[k], r) : (RT[k] = r);
}

/* ---------- Senden und Empfangen mit Zusammenführung ---------- */
let last = '', seenId = '', tSend: any = 0; const sent = new Map<string, string>();
function flush() { tSend = 0; const c = canon(view()); if (c === last || c === 'null') return; last = c; const id = say('view', JSON.parse(c), { seen: seenId }); sent.set(id, c); if (sent.size > 30) sent.delete(sent.keys().next().value!); }
export const sharing = () => (ui.board ? room.has : room.ctl && room.on);
/** In einem $effect aufrufen: liest alles, was die Leinwand betrifft, und sendet Änderungen. */
export function watchView() { if (!sharing()) return; if (canon(view()) !== last && !tSend) tSend = setTimeout(flush, 40); }

function receive(m: Msg, local: boolean) {
  let v = m.d; const off = local ? 0 : Date.now() - m.t, shift = Math.abs(off) > 2000 ? off : 0;
  if (shift) for (const r of Object.values<any>(v.rt)) for (const k of ['endAt', 'start', 'spin']) if (typeof r[k] === 'number' && r[k]) r[k] += shift;
  if (ui.board) time.skew = shift;
  const cur = view(), theirs = canon(v);
  if (cur && last && cur.slide.id === v.slide.id) { const base = m.seen && sent.has(m.seen) ? sent.get(m.seen)! : last; if (canon(cur) !== base) v = merge3(JSON.parse(base), v, JSON.parse(canon(cur))); }
  else if (!ui.board && cur && cur.slide.id !== v.slide.id) { absorb(v); return; }
  last = theirs; seenId = m.id; ui.board ? show(v) : absorb(v);
}
const done = new Set<string>(), parts = new Map<string, string[]>();
export function onMessage(m: Msg, local = false) {
  if (!m || m.from === me || done.has(m.id)) return; done.add(m.id); if (done.size > 400) done.delete(done.values().next().value!);
  if (m.k === 'part') { const p = parts.get(m.g!) ?? []; p[m.i!] = m.s!; parts.set(m.g!, p); if (parts.size > 8) parts.delete(parts.keys().next().value!); if (p.filter((x) => x != null).length === m.n) { parts.delete(m.g!); onMessage(JSON.parse(p.join(''))); } return; }
  try {
    if (ui.board) { if (m.k === 'view') receive(m, local); else if (m.k === 'end') room.ended = true; else if (m.k === 'claim') { say('hello'); } return; }
    if (m.k === 'claim') { if (room.ctl) { release(); } seeks = 0; return; }
    if (m.k === 'hello' || m.k === 'alive') {
      seen = Date.now(); const fresh = !room.on; room.on = true;
      if (room.ctl) { if (m.k === 'hello' || fresh) { last = ''; flush(); } }
      else if (m.k === 'hello' && ++seeks >= 2 && !document.hidden) { const s = seeks; setTimeout(() => { if (seeks === s) takeControl(); }, Math.random() * 700); }
    } else if (m.k === 'bye') { seen = 0; room.on = false; }
    else if (room.ctl && m.k === 'view') receive(m, local);
    else if (room.ctl && m.k === 'nav') onNav(m.d);
  } catch (e) { report('Leinwand', e); }
}
if (bc) bc.onmessage = (e) => onMessage(e.data, true);
export function startRoom() {
  if (ui.board) {
    say('hello'); setInterval(() => say(room.has ? 'alive' : 'hello'), 2500);
    addEventListener('pagehide', () => say('bye'));
  } else { setInterval(() => { if (room.on && Date.now() - seen > 12000) room.on = false; }, 2000); if (room.ctl) say('claim'); }
}
