/** Laufzeit der Werkzeuge (Timer, gezogene Namen …). Wird pro Gerät 6 Stunden gemerkt, aber nicht als Inhalt gespeichert. */
import { LS } from './util';
export const RT: Record<string, any> = $state({});
export const time = $state({ now: Date.now(), skew: 0 });
export const rt = (id: string) => (RT[id] ??= {});
const KEY = 'cs2-rt';
export function restoreRt() { const s = LS.get<{ t: number; rt: any }>(KEY); if (s && Date.now() - s.t < 6 * 36e5) for (const [k, v] of Object.entries(s.rt)) RT[k] = { ...(v as any), spin: 0 }; }
let last = '';
export function saveRt(known: Set<string>) { const o = Object.fromEntries(Object.entries(RT).filter(([k, v]) => known.has(k) && Object.keys(v).length)), s = JSON.stringify(o); if (s !== last) { last = s; LS.set(KEY, { t: Date.now(), rt: o }); } }

/* ---------- Timer ---------- */
export interface TimerRt { running?: boolean; endAt?: number; left?: number; done?: boolean }
export const leftOf = (r: TimerRt, dur: number) => (r.running ? Math.max(0, r.endAt! - time.now) : (r.left ?? dur * 1000));
export function startTimer(r: TimerRt, dur: number) { const l = r.left && r.left > 0 ? r.left : dur * 1000; r.endAt = Date.now() + l; r.left = l; r.running = true; r.done = false; }
export function pauseTimer(r: TimerRt) { r.left = Math.max(0, r.endAt! - Date.now()); r.running = false; }
export function resetTimer(r: TimerRt, dur: number) { r.running = false; r.done = false; r.left = dur * 1000; }
/** ±1 Minute. Unter einer Minute geht «−1» auf 10 Sekunden, nie nach oben. */
export function addMinutes(r: TimerRt, n: number, dur: number) {
  const step = (l: number) => (n > 0 ? l + n * 60000 : l > 60000 ? l + n * 60000 : Math.min(l, 10000));
  if (r.running) { r.endAt = Date.now() + step(r.endAt! - Date.now()); return dur; }
  r.left = step(r.left ?? dur * 1000); r.done = false; return Math.round(r.left / 1000);
}
let onEnd: (id: string) => void = () => {};
export const setTimerEnd = (f: (id: string) => void) => (onEnd = f);
export function tick() {
  time.now = Date.now();
  for (const [id, r] of Object.entries(RT)) if (r.running && r.endAt && time.now >= r.endAt) { r.running = false; r.left = 0; r.done = true; onEnd(id); }
}

/* ---------- Ton ---------- */
let ctx: AudioContext | null = null;
export function unlockAudio() { try { ctx ??= new AudioContext(); if (ctx.state === 'suspended') void ctx.resume(); } catch { /* Gerät ohne Ton */ } return ctx; }
export function gong() {
  const a = unlockAudio(); if (!a) return; const t0 = a.currentTime;
  [660, 880, 1320].forEach((f, i) => { const o = a.createOscillator(), g = a.createGain(), t = t0 + i * 0.35; o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 1.4); });
}
