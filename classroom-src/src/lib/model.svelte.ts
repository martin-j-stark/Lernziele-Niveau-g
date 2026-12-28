/** Der Zustand der App und seine Aufteilung in einzelne Dokumente (eines pro Lektion, Klasse, Raum …). */
import type { Bg, Chapter, Found, Lesson, Level, SchoolClass, Slide, State, Subject, Widget } from './types';
import { byPos, patch, patchList } from './merge';
import { clone, uid } from './util';

export const DEFAULT_FAV = ['timer', 'agenda', 'goal', 'hw', 'text', 'work', 'names', 'groups', 'move', 'seat'];
const empty = (): State => ({ subjects: [], classes: [], rooms: [], seatPlans: {}, globalWidgets: [], assets: {}, absOv: { d: '', m: {} }, prefs: { fav: [...DEFAULT_FAV], bgMode: 'ios' } });
export const S: State = $state(empty());
export const nav = $state({ lessonId: '' as string, slideIdx: 0 });
export function resetState() { patch(S, empty()); nav.lessonId = ''; nav.slideIdx = 0; }

/* ---------- Dokumente ---------- */
export type DocMap = Record<string, any>;
/** Assets heissen nach Namen; als Kennung dient der Name in Hex-Form (Umlaute, Leerschläge). */
export const assetId = (n: string) => { let h1 = 5381, h2 = 52711; for (const c of n) { const x = c.codePointAt(0)!; h1 = (h1 * 33) ^ x; h2 = (h2 * 33) ^ x; } return 'a:' + (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36); };
const omit = (o: any, k: string) => { const { [k]: _, ...r } = o; return r; };

export const docOf = {
  subject: (s: Subject) => omit(s, 'chapters'),
  chapter: (c: Chapter, s: Subject) => ({ ...omit(c, 'lessons'), s: s.id }),
  lesson: (l: Lesson, c: Chapter) => ({ ...l, c: c.id })
};
export function flatten(s: State): DocMap {
  const d: DocMap = {};
  for (const x of s.subjects) { d['s:' + x.id] = docOf.subject(x); for (const c of x.chapters) { d['c:' + c.id] = docOf.chapter(c, x); for (const l of c.lessons) d['l:' + l.id] = docOf.lesson(l, c); } }
  for (const c of s.classes) d['k:' + c.id] = c;
  for (const r of s.rooms) d['r:' + r.id] = r;
  for (const [k, l] of Object.entries(s.seatPlans)) d['p:' + k] = { l };
  for (const [n, src] of Object.entries(s.assets)) d[assetId(n)] = { n, src };
  d.g = { w: s.globalWidgets }; d.abs = s.absOv; d.prefs = s.prefs;
  return d;
}

const ORDER = ['s', 'c', 'k', 'r', 'p', 'a', 'g', 'abs', 'prefs', 'l'];
const kind = (id: string) => id.split(':')[0];
/** Spielt Dokumente in den Zustand ein (null = gelöscht). Nur betroffene Teile werden angefasst. */
export function applyDocs(docs: [string, any | null][], s: State = S) {
  const sorted = docs.slice().sort((a, b) => ORDER.indexOf(kind(a[0])) - ORDER.indexOf(kind(b[0])));
  for (const [id, v] of sorted) if (v !== null) applyOne(id, v, s);
  // Gelöschtes am Schluss, damit bereits verschobene Lektionen nicht mitgelöscht werden
  for (const [id, v] of sorted.slice().reverse()) if (v === null) applyOne(id, null, s);
}
function upsert<T extends { id: string; pos: number }>(list: T[], v: T): T {
  const o = list.find((x) => x.id === v.id);
  if (o) patch(o, v); else list.push(v);
  sortPos(list);
  return list.find((x) => x.id === v.id)!;
}
function sortPos(list: { id: string; pos: number }[]) { if (list.some((x, i) => i && byPos(list[i - 1], x) > 0)) list.sort(byPos); }
const dropFrom = (list: { id: string }[], id: string) => { const i = list.findIndex((x) => x.id === id); if (i >= 0) list.splice(i, 1); };

function applyOne(id: string, v: any, s: State) {
  const k = kind(id), key = id.slice(id.indexOf(':') + 1);
  if (k === 's') { const o = s.subjects.find((x) => x.id === key); if (!v) return dropFrom(s.subjects, key); if (o) { patch(o, { ...v, chapters: o.chapters }); sortPos(s.subjects); } else upsert(s.subjects, { ...v, chapters: [] }); return; }
  if (k === 'c') {
    const from = s.subjects.find((x) => x.chapters.some((c) => c.id === key)), o = from?.chapters.find((c) => c.id === key);
    if (!v) { if (from) dropFrom(from.chapters, key); return; }
    const { s: sid, ...c } = v, to = s.subjects.find((x) => x.id === sid) ?? rescueSubject(s);
    if (o && from !== to) { dropFrom(from!.chapters, key); }
    upsert(to.chapters, { ...c, lessons: o?.lessons ?? [] });
    return;
  }
  if (k === 'l') {
    const f = findLesson(key, s);
    if (!v) { if (f) dropFrom(f.C.lessons, key); return; }
    const { c: cid, ...l } = v, to = s.subjects.flatMap((x) => x.chapters).find((c) => c.id === cid) ?? rescueChapter(s);
    if (f && f.C !== to) { dropFrom(f.C.lessons, key); }
    upsert(to.lessons, fixLesson(l));
    return;
  }
  if (k === 'k') return v ? void upsert(s.classes, v) : dropFrom(s.classes, key);
  if (k === 'r') return v ? void upsert(s.rooms, v) : dropFrom(s.rooms, key);
  if (k === 'p') { if (v) s.seatPlans[key] = v.l; else delete s.seatPlans[key]; return; }
  if (k === 'a') { if (v) s.assets[v.n] = v.src; else for (const n of Object.keys(s.assets)) if (assetId(n) === id) delete s.assets[n]; return; }
  if (id === 'g') return void patchList(s.globalWidgets, v?.w ?? []);
  if (id === 'abs' && v) return patch(s.absOv, v);
  if (id === 'prefs' && v) return patch(s.prefs, { ...empty().prefs, ...v });
}
/* Lektionen, deren Kapitel auf einem anderen Gerät gelöscht wurde, gehen nie verloren. */
function rescueSubject(s: State): Subject { if (!s.subjects.length) s.subjects.push({ id: 'rettung', pos: 1, name: 'Wiederhergestellt', icon: 'folder', color: '#8e8e93', chapters: [] }); return s.subjects[0]; }
function rescueChapter(s: State): Chapter {
  const S0 = rescueSubject(s); let c = S0.chapters.find((x) => x.id === 'rettung');
  if (!c) { S0.chapters.push({ id: 'rettung', pos: (S0.chapters.at(-1)?.pos ?? 0) + 1, name: 'Wiederhergestellt', lessons: [] }); c = S0.chapters.at(-1)!; }
  return c;
}

export const DEFAULT_BG: Bg = { type: 'preset', key: 'aurora' };
export function fixLesson(l: any): Lesson {
  const r = { pos: 1, title: '', date: '', classId: '', lp21: '', goal: '', notes: '', ...l };
  r.widgets = r.widgets ?? [];
  r.slides = r.slides?.length ? r.slides : [newSlide()];
  for (const x of r.slides) { x.widgets = x.widgets ?? []; x.bg = x.bg ?? clone(DEFAULT_BG); x.name = x.name ?? ''; }
  return r;
}
export const newSlide = (bg?: Bg | null): Slide => ({ id: uid(), name: '', bg: clone(bg ?? DEFAULT_BG), widgets: [] });

/** Alter Stand (ein grosser Block oder Backup-Datei) → neue Form mit Positionen. Einmal-Umbauten des alten Classrooms entfallen. */
export function fromLegacy(d: any): State {
  const s = empty(), num = (l: any[]) => (l ?? []).map((x, i) => ({ ...x, pos: x.pos ?? i + 1 }));
  s.subjects = num(d.subjects).map((x) => {
    const chapters = x.chapters ?? [{ id: uid(), name: 'Allgemein', lessons: x.lessons ?? [] }]; const { lessons: _, ...rest } = x;
    return { ...rest, chapters: num(chapters).map((c) => ({ ...c, lessons: num(c.lessons).map(fixLesson) })) };
  });
  s.classes = num(d.classes); s.rooms = num(d.rooms); s.seatPlans = d.seatPlans ?? {}; s.globalWidgets = d.globalWidgets ?? [];
  s.assets = d.assets ?? {}; if (d.prefs) s.prefs = { ...s.prefs, ...d.prefs };
  return JSON.parse(JSON.stringify(s, (_, v) => (typeof v === 'string' && v.startsWith('wp/') ? '../classroom/' + v : v))) as State;
}
export function replaceState(n: State) {
  const cur = flatten(S), next = flatten(n);
  applyDocs([...Object.keys(cur).filter((k) => !(k in next) && k !== 'abs' && k !== 'prefs').map((k) => [k, null] as [string, null]), ...Object.entries(next)]);
}

/* ---------- Zugriff ---------- */
export function findLesson(id: string, s: State = S): Found | null {
  for (const X of s.subjects) for (const C of X.chapters) for (const L of C.lessons) if (L.id === id) return { S: X, C, L };
  return null;
}
export const allLessons = (s: Subject) => s.chapters.flatMap((c) => c.lessons);
export const here = () => findLesson(nav.lessonId);
export const lesson = () => here()?.L ?? null;
export const slide = () => { const L = lesson(); return L ? (L.slides[nav.slideIdx] ?? L.slides[0]) : null; };
export const getClass = (id?: string): SchoolClass | undefined => S.classes.find((c) => c.id === id);
export const lessonClass = () => getClass(lesson()?.classId);

export const listOf = (lv: Level): Widget[] => (lv === 'global' ? S.globalWidgets : lv === 'lesson' ? lesson()!.widgets : slide()!.widgets);
export const levelOf = (w: Widget): Level => (S.globalWidgets.some((x) => x.id === w.id) ? 'global' : lesson()?.widgets.some((x) => x.id === w.id) ? 'lesson' : 'slide');
export function visible(): Widget[] { const L = lesson(), s = slide(); return L && s ? [...S.globalWidgets, ...L.widgets, ...s.widgets] : []; }
export function reIds(L: Lesson): Lesson { L.id = uid(); for (const w of L.widgets) w.id = uid(); for (const s of L.slides) { s.id = uid(); for (const w of s.widgets) w.id = uid(); } return L; }
