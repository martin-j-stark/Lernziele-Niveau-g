/** Ablauf beim Start: zuerst der lokale Stand (sofort, auch offline), dann Anmeldung und Abgleich im Hintergrund. */
import { flushSync } from 'svelte';
import * as idb from './idb';
import { app } from './app.svelte';
import { engine, sync } from './sync.svelte';
import { S, allLessons, applyDocs, findLesson, flatten, fromLegacy, nav, replaceState } from './model.svelte';
import { extractBlobs, setBlobServer } from './blobs.svelte';
import { A, jump, pullFiles, restoreFiles, syncSeats } from './agenda.svelte';
import { restoreRt, saveRt, setTimerEnd, tick } from './runtime.svelte';
import { applyHash, ensureNav, focusTool, goLesson, goSlide, step, navInfo, openChapters, timerEnded, useState } from './actions';
import { onMessage, setNavHandler, setRemote, startRoom } from './room.svelte';
import { toast, ui } from './ui.svelte';
import { LS, report, sleep } from './util';
import { example } from './example';
import { confirm } from '../ui/dialogs';

type Cloud = typeof import('./cloud');
let cloud: Cloud | null = null, uid = '', running = false;

export async function start() {
  window.addEventListener('unhandledrejection', (e) => report('Unerwartet', e.reason));
  setInterval(tick, 200); setTimerEnd(timerEnded);
  setNavHandler((d) => { if (d.tool) focusTool(d.tool); else if (d.by) step(d.by); else goSlide(d.d); });
  app.retry = () => { app.phase = 'load'; void connect(); };
  app.login = async (e, p) => { const c = await getCloud(); const m = await c.signIn(e, p); if (m) return m; app.relogin = false; app.msg = ''; await connect(); return null; };
  app.signOut = signOut; app.importOld = importOld;
  void navigator.storage?.persist?.();
  if (ui.board) { document.title = 'Leinwand – Mein Classroom'; app.phase = 'ready'; startRoom(); void connect(); return; }
  try {
    uid = (await idb.get<string>('meta', 'uid')) ?? ''; app.email = (await idb.get<string>('meta', 'email')) ?? '';
    if (uid && (await engine.loadLocal())) { await restoreFiles(); ready(); }
  } catch (e) { report('Lokaler Speicher', e); }
  await connect();
}
async function getCloud() { return (cloud ??= await import('./cloud')); }

function ready() {
  if (app.phase === 'ready') return;
  restoreRt(); const n = LS.get<any>('cs2-nav'); if (n && findLesson(n.lessonId)) { nav.lessonId = n.lessonId; nav.slideIdx = n.slideIdx ?? 0; } ensureNav(); openChapters(nav.lessonId);
  app.phase = 'ready'; flushSync(); if (/^#[ld]-/i.test(location.hash)) applyHash();
  if (running) return; running = true;
  const g = jump(); lastJump = Math.max(LS.get<number>('cs2-goto') ?? 0, g && Date.now() - g.ts > 30000 ? g.ts : 0);
  addEventListener('hashchange', () => applyHash());
  setInterval(() => { const ids = new Set<string>(S.globalWidgets.map((w) => w.id)); for (const l of S.subjects.flatMap(allLessons)) for (const w of [...l.widgets, ...l.slides.flatMap((s) => s.widgets)]) ids.add(w.id); saveRt(ids); }, 5000);
  const leave = () => { flushSync(); void engine.flushLocal(); void engine.push(); };
  addEventListener('pagehide', leave); document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); else void wake(); });
  addEventListener('online', () => void wake()); addEventListener('focus', () => void wake());
  startRoom();
}

let connecting = false;
async function connect() {
  if (connecting) return; connecting = true;
  try {
    const c = await getCloud(), s = await c.session();
    if (!s) { if (app.phase === 'ready' && !ui.board) { if (navigator.onLine) { sync.phase = 'login'; sync.msg = 'Bitte neu anmelden, damit weiter gespeichert wird.'; } else { sync.phase = 'offline'; sync.msg = 'Offline – Änderungen liegen sicher auf diesem Gerät.'; } } else app.phase = 'login'; return; }
    app.email = s.email;
    if (ui.board) { const r = await c.rpc('cs2_pull', { p_since: 9e15 }); app.phase = 'ready'; online(c, r.uid); return; }
    const first = await c.rpc('cs2_pull', { p_since: engine.since });
    if (uid && uid !== first.uid) { await wipeLocal(); location.reload(); return; }
    if (!uid) { uid = first.uid; await idb.put('meta', [['uid', uid], ['email', s.email]]); }
    engine.rpc = c.rpc; setBlobServer(c.rpc);
    if (app.phase !== 'ready') { if (!first.rev) await firstRun(c); else if (!(await engine.pull())) throw new Error(sync.msg); await pullFiles(c.rpc).catch((e) => report('Agenda', e)); ready(); }
    online(c, uid); await engine.sync(); ensureNav(); void restoreNav(c); void agenda(true);
  } catch (e: any) {
    if (e?.code === 'lehrer') { await cloud?.signOut(); app.msg = 'Dieses Konto ist nicht als Lehrperson eingetragen.'; app.phase = 'login'; }
    else if (app.phase === 'ready') { if (!ui.board) { sync.phase = 'offline'; sync.msg = 'Offline – Änderungen liegen sicher auf diesem Gerät.'; } setTimeout(() => void connect(), 8000); }
    else { report('Start', e); app.msg = 'Der Classroom konnte nicht geladen werden. Prüfe die Internetverbindung.'; app.phase = 'error'; }
  } finally { connecting = false; }
}
/** Allererster Start: Stand aus dem alten Classroom übernehmen (dieser bleibt unverändert), sonst Beispiel. */
async function firstRun(c: Cloud) {
  app.msg = 'Dein Classroom wird übernommen …'; const old = await c.rpc('cs_load');
  const st = old.state ? fromLegacy(await extractBlobs(old.state)) : example(); if (LS.get('cs-bg-ios') === 'photo') st.prefs.bgMode = 'photo';
  applyDocs(Object.entries(flatten(st))); app.msg = '';
  if (old.state) setTimeout(() => toast('Alles aus dem alten Classroom ist da. Der alte bleibt unverändert.'), 800);
}
async function importOld() {
  if (!cloud) return toast('Dafür braucht es eine Internetverbindung.'); if (!(await confirm('Der Inhalt hier wird durch den Stand aus dem alten Classroom ersetzt. Frühere Versionen bleiben auf dem Server.', 'Ersetzen'))) return;
  try { const old = await cloud.rpc('cs_load'); if (!old.state) return toast('Im alten Classroom ist nichts gespeichert.'); const st = fromLegacy(await extractBlobs(old.state)); st.prefs = { ...S.prefs }; useState(st); toast('Stand aus dem alten Classroom übernommen'); } catch (e) { toast('Hat nicht geklappt: ' + (e as Error).message); }
}

let wired = false, tDocs: any, tFiles: any;
function online(c: Cloud, id: string) {
  app.rpc = c.rpc; if ((window as any).CS_CFG?.probe) app.probe = c.probe; setBlobServer(c.rpc); if (wired) return; wired = true;
  let ch: any; const later = (f: () => void, t: any) => { clearTimeout(t); return setTimeout(f, 120); };
  ch = c.channel(id, (ev, p) => { if (ev === 'b') onMessage(p); else if (ui.board) return; else if (ev === 'cs-docs') tDocs = later(() => void engine.pull(), tDocs); else if (ev === 'cs-files') tFiles = later(() => void agenda(), tFiles); },
    (ok) => { setRemote(ok ? (event, payload) => void ch.send({ type: 'broadcast', event, payload }).catch((e: unknown) => report('Leinwand senden', e)) : null); if (ok && !ui.board) void engine.pull(); });
  if (ui.board) return;
  navInfo.save = (n) => { if (n === 'now') { flushSync(); void engine.push().then(() => { if (sync.phase === 'saved') toast('Gespeichert'); else toast(sync.msg || 'Wird gespeichert …'); }); return; } c.rpc('cs_kv_set', { p_k: 'nav', p_v: n }).catch((e) => report('Position', e)); };
  const loop = async () => { for (;;) { await sleep(document.hidden ? 20000 : 10000); await agenda(); } }; void loop();
  setInterval(() => { if (!document.hidden) void engine.pull(); }, 60000);
}
async function restoreNav(c: Cloud) { if (navInfo.moved || /^#[ld]-/i.test(location.hash)) return; try { const n = await c.rpc('cs_kv_get', { p_k: 'nav' }); if (navInfo.moved || !n?.lessonId || (n.at ?? 0) <= navInfo.at || n.lessonId === nav.lessonId || !findLesson(n.lessonId)) return; goLesson(n.lessonId, n.slideIdx ?? 0); toast('Zuletzt geöffnete Lektion wiederhergestellt'); } catch (e) { report('Position', e); } }
async function wake() { if (!engine.rpc) return connect(); await engine.sync(); void agenda(); }

let lastJump = 0, seatSig = '', busyA = false;
async function agenda(force = false) {
  if (!cloud || !engine.rpc || busyA) return; busyA = true;
  try {
    const n = await pullFiles(cloud.rpc), g = jump();
    if (g && g.ts > lastJump && !document.hidden) { lastJump = g.ts; LS.set('cs2-goto', g.ts); if (Date.now() - g.ts < 5 * 60000) applyHash(g.hash); }
    const sig = Object.values(S.seatPlans).map((p) => p[0]?.date).join();
    if (force || n.includes('sitz.json') || sig !== seatSig) { const got = await syncSeats(cloud.rpc); seatSig = Object.values(S.seatPlans).map((p) => p[0]?.date).join(); if (got.length) toast('Sitzplan aus der Agenda übernommen: ' + got.join(', ')); }
  } catch (e: any) { if (e?.code !== 'netz') report('Agenda', e); } finally { busyA = false; }
}
async function wipeLocal() { await idb.wipe(); for (const k of Object.keys(localStorage)) if (k.startsWith('cs2-') || k.startsWith('cs-draft') || k === 'cs-rt' || k === 'cs-abs-ov') localStorage.removeItem(k); try { await caches.delete('cs-blobs-v1'); } catch (e) { report('Aufräumen', e); } sessionStorage.removeItem('cs2-ctl'); }
async function signOut() {
  flushSync(); await engine.sync(); if (engine.dirty().length && !(await confirm(`${engine.dirty().length} Änderung(en) sind noch nicht auf dem Server und gehen beim Abmelden verloren.`, 'Trotzdem abmelden'))) return;
  engine.rpc = null; await cloud?.signOut().catch((e) => report('Abmelden', e)); await wipeLocal(); location.replace(location.pathname);
}
export { A, replaceState };
