/** Alles, was man tun kann: blättern, anlegen, löschen, importieren. */
import type { Chapter, Lesson, Level, Room, SchoolClass, State, Subject, Widget } from './types';
import { DEFAULT_BG, S, allLessons, findLesson, fromLegacy, getClass, here, lesson, levelOf, listOf, nav, newSlide, reIds, replaceState, slide, visible, applyDocs, docOf } from './model.svelte';
import { placeAt } from './merge';
import { TOOLS } from '../widgets/registry';
import { layers, toast, ui, closeModal } from './ui.svelte';
import { RT, gong, rt, startTimer, unlockAudio } from './runtime.svelte';
import { room, sendNav, takeControl, endBoard } from './room.svelte';
import { LS, clamp, clone, isoDate, report, today, uid } from './util';
import { CODES } from './homework';
import { liveEditor } from '../ui/dialogs';
import { openSet } from './open.svelte';
import { blobData, extractBlobs, fileToRef, refsIn } from './blobs.svelte';

/* ---------- Navigation ---------- */
export const navInfo = { at: LS.get<any>('cs2-nav')?.at ?? 0, moved: false, save: (_: any) => {} };
let tNav: any;
function remember() { if (ui.board) return; navInfo.at = Date.now(); const f = here(); const n = { lessonId: nav.lessonId, slideIdx: nav.slideIdx, lt: f?.L.title ?? '', ct: f?.C.name ?? '', st: f?.S.name ?? '', at: navInfo.at }; LS.set('cs2-nav', n); clearTimeout(tNav); tNav = setTimeout(() => navInfo.save(n), 3000); }
export function openChapters(id: string) { const f = findLesson(id); if (f) { ui.group = ''; opened(f.S.id, true); opened(f.C.id, true); } }
export function opened(id: string, on: boolean) { const o = LS.get<Record<string, number>>('cs2-open') ?? {}; if (on) o[id] = 1; else delete o[id]; LS.set('cs2-open', o); openSet[id] = on; }
export function goLesson(id: string, i = 0) { if (!findLesson(id)) return; nav.lessonId = id; nav.slideIdx = i; ui.sel = ''; navInfo.moved = true; openChapters(id); if (innerWidth <= 860) ui.side = false; remember(); }
/** Stellt sicher, dass eine gültige Lektion offen ist. */
export function ensureNav() { const L = lesson(); if (L) { nav.slideIdx = clamp(nav.slideIdx, 0, L.slides.length - 1); return; } const first = S.subjects.flatMap(allLessons)[0]; nav.lessonId = first?.id ?? ''; nav.slideIdx = 0; if (first) openChapters(first.id); }
/** Blättern, auch von der Leinwand aus (dort steuert das Gerät mit der Bedienung). */
export function step(n: number) { if (ui.board) sendNav({ by: n }); else goSlide(nav.slideIdx + n); }
export function goSlide(i: number) {
  if (ui.board) { sendNav({ d: i }); return; }
  const f = here(); if (!f) return; navInfo.moved = true; ui.sel = '';
  if (i < 0 || i >= f.L.slides.length) {
    const ls = f.C.lessons, n = ls[ls.indexOf(f.L) + (i < 0 ? -1 : 1)]; if (!n) return;
    nav.lessonId = n.id; nav.slideIdx = i < 0 ? n.slides.length - 1 : 0; toast(n.title);
  } else nav.slideIdx = i;
  remember();
}
/** Werkzeug hervorheben, notfalls auf der passenden Slide. Der Timer startet dabei. */
export function focusTool(type: string) {
  if (ui.board) { sendNav({ tool: type }); return; }
  let w = visible().find((x) => x.type === type);
  if (!w) { const i = lesson()?.slides.findIndex((s) => s.widgets.some((x) => x.type === type)) ?? -1; if (i >= 0) { goSlide(i); w = visible().find((x) => x.type === type); } }
  if (!w) return toast(`${TOOLS[type]?.label ?? 'Werkzeug'} ist in dieser Lektion nicht vorhanden`);
  pulse(w); const r = rt(w.id);
  if (type === 'timer' && !r.running) { unlockAudio(); startTimer(r, w.data.dur); }
  if (type === 'stopwatch' && !r.running) { r.start = Date.now(); r.running = true; }
}
function pulse(w: Widget) { ui.pulse = ''; setTimeout(() => (ui.pulse = w.id), 20); setTimeout(() => { if (ui.pulse === w.id) ui.pulse = ''; }, 3200); }

/* Adressen aus der Agenda: #l-Kennung oder #d-JJJJMMTT-fach-nr */
const lessonNr = (L: Lesson): [number, number] | null => { const m = /lektion\s*(\d+)(?:\s*[+&/-]\s*(\d+))?/i.exec(L.title || ''); return m ? [+m[1], m[2] ? +m[2] : +m[1]] : null; };
const schoolYear = (d: string) => +d.slice(0, 4) - (+d.slice(5, 7) < 8 ? 1 : 0);
export function resolveHash(h: string): { id: string; note?: string } | { error: string } | null {
  h = h.replace(/^#/, ''); let m = /^l-([\w-]+)$/i.exec(h);
  if (m) return findLesson(m[1]) ? { id: m[1] } : { error: 'Diese Lektion gibt es nicht mehr.' };
  m = /^d-(\d{4})(\d{2})(\d{2})-([a-z]+)(?:-(\d+))?$/i.exec(h); if (!m) return null;
  const date = `${m[1]}-${m[2]}-${m[3]}`, code = m[4].toLowerCase(), nr = m[5] ? +m[5] : 0, rx = CODES[code] ?? new RegExp('^' + code + '\\b', 'i'), hasNr = (l: Lesson) => { const n = lessonNr(l); return !!n && nr >= n[0] && nr <= n[1]; };
  const sc = (s: Subject) => { const d = allLessons(s).map((l) => l.date).filter(Boolean); return !d.length ? 0.5 : d.some((x) => schoolYear(x) === schoolYear(date)) ? 1 : 0; };
  for (const s of S.subjects.filter((x) => rx.test(x.name)).sort((a, b) => sc(b) - sc(a))) {
    const ls = allLessons(s), same = ls.filter((l) => l.date === date); if (same.length) return { id: ((nr && same.find(hasNr)) || same[0]).id };
    const dated = ls.filter((l) => l.date);
    if (dated.length) { const best = dated.slice().sort((a, b) => Math.abs(Date.parse(a.date) - Date.parse(date)) - Math.abs(Date.parse(b.date) - Date.parse(date)))[0]; if (Math.abs(Date.parse(best.date) - Date.parse(date)) <= 7 * 864e5) return { id: best.id, note: `Für ${m[3]}.${m[2]}. ist in «${s.name}» keine Lektion geplant – nächstgelegene («${best.title}») geöffnet.` }; continue; }
    if (nr) { const y = ls.find(hasNr) ?? (ls.some(lessonNr) ? undefined : ls[nr - 1]); if (y) return { id: y.id }; }
  }
  return { error: `Für ${m[3]}.${m[2]}. ist in «${code.toUpperCase()}» noch keine Lektion geplant.` };
}
export function applyHash(h = location.hash): boolean { const r = resolveHash(h); if (!r) return false; if ('error' in r) { toast(r.error); return false; } goLesson(r.id); if (r.note) toast(r.note); return true; }

/* ---------- Präsentieren ---------- */
const full = (on: boolean) => { try { if (on) void document.documentElement.requestFullscreen?.()?.catch(() => {}); else if (document.fullscreenElement) void document.exitFullscreen(); } catch { /* Vollbild nicht erlaubt */ } };
export function present(on: boolean) { if (on && !lesson()) return; ui.present = on; ui.sel = ''; ui.dockOpen = false; full(on); }
export function openBoardWindow() { takeControl(); openAway(location.origin + location.pathname + '#leinwand', 'cs2-leinwand', 'Das Leinwand-Fenster'); }
/** Fremde Website in eigenem Fenster, wenn möglich auf dem zweiten Bildschirm. */
export const openSite = (url: string) => openAway(url, 'cs2-web', 'Das Fenster', true);
function openAway(url: string, name: string, what: string, foreign = false) {
  const w = Math.round(screen.availWidth * 0.6), h = Math.round(screen.availHeight * 0.6), plain = `popup,width=${w},height=${h},left=${Math.round(screen.availWidth * 0.2)},top=${Math.round(screen.availHeight * 0.2)}`;
  const go = (f: string) => { const x = window.open(foreign ? '' : url, name, f); if (!x) return toast(what + ' wurde blockiert. Bitte Pop-ups für diese Seite erlauben.'); if (foreign) { try { x.opener = null; } catch { /* zeigt schon eine andere Seite */ } x.location.replace(url); x.focus(); } };
  const gs = (window as any).getScreenDetails; if (!gs) return go(plain);
  let done = false; const once = (f: string) => { if (!done) { done = true; go(f); } }; setTimeout(() => once(plain), 1200);
  gs.call(window).then((sd: any) => { const o = sd.screens.find((x: any) => x !== sd.currentScreen); once(o ? `popup,left=${o.availLeft},top=${o.availTop},width=${o.availWidth},height=${o.availHeight}` : plain); }).catch(() => once(plain));
}
export function presenter(on: boolean) { if (on) { if (!lesson()) return; if (!room.on) openBoardWindow(); else takeControl(); ui.prStart = Date.now(); ui.side = false; } else { endBoard(); ui.side = innerWidth > 860; } ui.presenter = on; }

/* ---------- Werkzeuge ---------- */
export function addWidget(type: string) {
  const s = slide(), L = lesson(); if (!s || !L) return toast('Zuerst eine Lektion wählen'); const t = TOOLS[type], n = s.widgets.length, off = (n % 5) * 2.5;
  const w: Widget = { id: uid(), type: t.of ?? type, x: clamp(50 - t.size[0] / 2 + off, 0, 95), y: clamp(52 - t.size[1] / 2 + off, 0, 95), w: t.size[0], h: t.size[1], z: top() + 1, style: t.style ?? 'kn', data: t.init() };
  if (type === 'names' || type === 'groups') w.data.classId = (getClass(L.classId) ?? S.classes[0])?.id ?? '';
  s.widgets.push(w); ui.sel = w.id; ui.dockOpen = false; ui.group = ''; if (w.type === 'live') liveEditor(w.id);
}
export const top = () => Math.max(0, ...visible().map((w) => w.z || 1));
export function select(w: Widget) { if (ui.sel === w.id) return; ui.sel = w.id; if (ui.present) return; const others = visible().filter((x) => x.id !== w.id), mx = Math.max(0, ...others.map((x) => x.z || 1)); if (others.length && (w.z || 1) <= mx) w.z = mx + 1; }
export function duplicate(w: Widget) { const c: Widget = clone(w); c.id = uid(); c.x = clamp(c.x + 3, 0, 94); c.y = clamp(c.y + 3, 0, 94); listOf(levelOf(w)).push(c); ui.sel = c.id; }
export function removeWidget(w: Widget) { const l = listOf(levelOf(w)), i = l.findIndex((x) => x.id === w.id); if (i < 0) return; const c = clone(w); l.splice(i, 1); delete RT[w.id]; ui.sel = ''; toast(`${TOOLS[w.type]?.label ?? 'Werkzeug'} entfernt`, 'Rückgängig', () => l.splice(i, 0, c)); }
export function setLevel(w: Widget, lv: Level) { const from = listOf(levelOf(w)), i = from.findIndex((x) => x.id === w.id); if (i < 0) return; const c = clone(w); from.splice(i, 1); listOf(lv).push(c); }
export function toggleClock() { const i = S.globalWidgets.findIndex((w) => w.type === 'clock'); if (i >= 0) S.globalWidgets.splice(i, 1); else S.globalWidgets.push({ id: uid(), type: 'clock', x: 83, y: 2.5, w: 15, h: 11, z: 1, style: 'kn', data: TOOLS.clock.init() }); }

/* ---------- Slides ---------- */
export function addSlide() { const L = lesson(); if (!L) return; const b = slide()?.bg; L.slides.splice(nav.slideIdx + 1, 0, newSlide(b && b.type !== 'image' ? b : DEFAULT_BG)); nav.slideIdx++; remember(); }
export function dupSlide(i: number) { const L = lesson()!, c = clone(L.slides[i]); c.id = uid(); for (const w of c.widgets) w.id = uid(); L.slides.splice(i + 1, 0, c); nav.slideIdx = i + 1; remember(); }
export function moveSlide(i: number, d: number) { const L = lesson()!, j = i + d; if (j < 0 || j >= L.slides.length) return; L.slides.splice(j, 0, L.slides.splice(i, 1)[0]); nav.slideIdx = j; }
export function delSlide(i: number) { const L = lesson()!, id = L.id, s = clone(L.slides[i]), only = L.slides.length === 1; L.slides.splice(i, 1, ...(only ? [newSlide(s.bg)] : [])); nav.slideIdx = clamp(nav.slideIdx > i ? nav.slideIdx - 1 : nav.slideIdx, 0, L.slides.length - 1); toast('Slide gelöscht', 'Rückgängig', () => { const x = findLesson(id)?.L; if (x) { x.slides.splice(i, only ? 1 : 0, s); if (nav.lessonId === id) nav.slideIdx = i; } }); }

/* ---------- Fächer, Kapitel, Lektionen ---------- */
export const COLORS = ['#007aff', '#ff3b30', '#34c759', '#ff9500', '#af52de', '#30b0c7', '#ff2d55', '#5856d6', '#8e8e93', '#a2845e'];
const add = <T extends { pos: number }>(l: T[], x: T, i = l.length) => { placeAt(l, x, i); return l[l.length > i ? i : l.length - 1]; };
export function addSubject() { const s = add(S.subjects, { id: uid(), pos: 0, name: 'Neues Fach', icon: 'graduation-cap', color: COLORS[S.subjects.length % COLORS.length], chapters: [] } as Subject); add(s.chapters, { id: uid(), pos: 0, name: 'Kapitel 1', lessons: [] }); opened(s.id, true); return s; }
export function addChapter(s: Subject, name: string) { opened(s.id, true); return add(s.chapters, { id: uid(), pos: 0, name: name || 'Neues Kapitel', lessons: [] }); }
export function addLesson(s: Subject, c: Chapter) { const L: Lesson = { id: uid(), pos: 0, title: 'Neue Lektion', date: today(), classId: lesson()?.classId ?? S.classes[0]?.id ?? '', lp21: '', goal: '', notes: '', widgets: [], slides: [newSlide(s.bgAsset && S.assets[s.bgAsset] ? { type: 'asset', key: s.bgAsset, fit: 'cover' } : null)] }; add(c.lessons, L); goLesson(L.id); }
export function dupLesson(c: Chapter, L: Lesson) { const n = reIds(clone(L)); n.title += ' (Kopie)'; add(c.lessons, n, c.lessons.findIndex((x) => x.id === L.id) + 1); goLesson(n.id); }
export function move<T extends { pos: number }>(l: T[], x: T, d: number) { const i = l.indexOf(x), j = i + d; if (i >= 0 && j >= 0 && j < l.length) placeAt(l, x, j); }
export function moveLesson(from: Chapter, L: Lesson, to: Chapter) { const c = clone(L); from.lessons.splice(from.lessons.findIndex((x) => x.id === L.id), 1); add(to.lessons, c); openChapters(c.id); }
export function moveChapter(from: Subject, C: Chapter, to: Subject) { const c = clone(C); from.chapters.splice(from.chapters.findIndex((x) => x.id === C.id), 1); add(to.chapters, c); opened(to.id, true); }
export function remove<T extends { id: string; pos: number }>(l: T[], x: T, what: string) { const i = l.findIndex((y) => y.id === x.id); if (i < 0) return; const c = clone(x); l.splice(i, 1); ensureNav(); toast(what + ' gelöscht', 'Rückgängig', () => { if (!l.some((y) => y.id === c.id)) l.splice(Math.min(i, l.length), 0, c); }); }
export const addClass = () => add(S.classes, { id: uid(), pos: 0, name: 'Neue Klasse', students: [] } as SchoolClass);
export const addRoom = () => add(S.rooms, { id: uid(), pos: 0, name: 'Neuer Raum', pult: 'top', layout: 'xx.xx.xx\n\nxx.xx.xx\n\nxx.xx.xx' } as Room);
export { docOf, applyDocs };

/* ---------- Dateien ---------- */
export function pickFile(accept: string, multiple: boolean): Promise<File[]> { return new Promise((res) => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.multiple = multiple; i.style.display = 'none'; i.onchange = () => { res([...(i.files ?? [])]); i.remove(); }; i.oncancel = () => { res([]); i.remove(); }; document.body.append(i); i.click(); }); }
export function download(name: string, data: string, type: string) { const u = URL.createObjectURL(new Blob([data], { type })), a = document.createElement('a'); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 10000); }
export async function importSlides() {
  const L = lesson(); if (!L) return toast('Zuerst eine Lektion wählen'); const files = (await pickFile('image/*', true)).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })); if (!files.length) return;
  toast(`${files.length} Bild(er) werden importiert …`); const empty = L.slides.length === 1 && !L.slides[0].widgets.length && L.slides[0].bg.type !== 'image'; let n = 0; const start = empty ? 0 : L.slides.length;
  for (const f of files) try { L.slides.push({ id: uid(), name: f.name.replace(/\.[^.]+$/, ''), bg: { type: 'image', value: await fileToRef(f, 1600, 0.82), fit: 'contain', color: '#000' }, widgets: [] }); n++; } catch (e) { toast(`${f.name}: ${(e as Error).message}`); }
  if (empty && n) L.slides.shift(); if (nav.lessonId === L.id && n) nav.slideIdx = start; toast(`${n} Slide(s) importiert`);
}
export async function exportBackup() {
  const st = clone(S) as any, blobs: Record<string, string> = {}, txt = JSON.stringify(st); let miss = 0;
  for (const h of refsIn(txt)) { const d = await blobData(h); if (d) blobs[h] = d; else miss++; }
  download(`classroom-backup-${isoDate(new Date())}.json`, JSON.stringify({ version: 2, ...st, blobs }), 'application/json'); toast(miss ? `Backup gespeichert, ${miss} Bild(er) waren nicht erreichbar.` : 'Backup gespeichert');
}
export async function readBackup(file: File): Promise<State | null> {
  try {
    const d = JSON.parse(await file.text()); if (!Array.isArray(d?.subjects)) return null; const { blobs = {}, ...rest } = d;
    return fromLegacy(await extractBlobs(JSON.parse(JSON.stringify(rest, (_, v) => (typeof v === 'string' && v.startsWith('csblob:') && blobs[v.slice(7)] ? blobs[v.slice(7)] : v)))));
  } catch (e) { report('Backup lesen', e); return null; }
}
/** Backup dazunehmen: neue Kennungen, Fachbilder, Räume und Sitzpläne kommen mit. */
export function addState(n: State) {
  for (const [k, v] of Object.entries(n.assets)) S.assets[k] ??= v;
  for (const r of n.rooms) if (!S.rooms.some((x) => x.id === r.id)) add(S.rooms, r);
  for (const c of n.classes) if (!getClass(c.id)) { add(S.classes, c); if (n.seatPlans[c.id]) S.seatPlans[c.id] = n.seatPlans[c.id]; }
  for (const s of n.subjects) { s.id = uid(); for (const c of s.chapters) { c.id = uid(); c.lessons.forEach(reIds); } add(S.subjects, s); }
}
export function useState(n: State) { replaceState(n); ensureNav(); }

/* ---------- Timer-Ende ---------- */
export function timerEnded(id: string) {
  const all = [...S.globalWidgets, ...S.subjects.flatMap(allLessons).flatMap((l) => [...l.widgets, ...l.slides.flatMap((s) => s.widgets)])], w = all.find((x) => x.id === id); if (!w) return;
  const sound = w.type === 'timer' ? w.data.sound !== false : true; if (sound && !ui.board) gong();
  if (!visible().some((x) => x.id === id)) { const L = S.subjects.flatMap(allLessons).find((l) => l.slides.some((s) => s.widgets.some((x) => x.id === id)) || l.widgets.some((x) => x.id === id)); toast(`Zeit ist um${w.data.label ? ': ' + w.data.label : ''}`, 'Zeigen', () => { if (L) goLesson(L.id, Math.max(0, L.slides.findIndex((s) => s.widgets.some((x) => x.id === id)))); }); }
}
export function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape' && layers.menu) { layers.menu = null; return; }
  const t = e.target as HTMLElement, typing = t?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t?.tagName ?? '');
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') { e.preventDefault(); navInfo.save('now'); return; }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (layers.modals.length) { if (e.key === 'Escape') closeModal(); return; }
  if (typing) { if (e.key === 'Escape') t.blur(); return; }
  const k = e.key; if (ui.board && !/^(Arrow(Left|Right)|Page(Up|Down))$/.test(k)) return;
  if (k === 'ArrowRight' || k === 'PageDown' || (ui.present && k === ' ')) { e.preventDefault(); step(1); }
  else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); step(-1); }
  else if (k === 'Escape') { if (ui.group) ui.group = ''; else if (ui.present) present(false); else if (ui.presenter) presenter(false); }
  else if (/^p$/i.test(k)) { e.preventDefault(); present(!ui.present); }
  else if (/^f$/i.test(k) && ui.present) { ui.fill = !ui.fill; LS.set('cs2-fill', ui.fill); }
  else if ((k === 'Delete' || k === 'Backspace') && ui.sel && !ui.present) { const w = visible().find((x) => x.id === ui.sel); if (w) { e.preventDefault(); removeWidget(w); } }
}
