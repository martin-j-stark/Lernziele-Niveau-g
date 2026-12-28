export const uid = () => Math.random().toString(36).slice(2, 10);
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const r1 = (v: number) => Math.round(v * 10) / 10;
export const rand = (n: number) => Math.floor(Math.random() * n);
export const pad = (n: number) => String(n).padStart(2, '0');
export const clone = <T>(o: T): T => JSON.parse(JSON.stringify(o));
export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
export function shuffle<T>(a: T[]): T[] { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = rand(i + 1); [r[i], r[j]] = [r[j], r[i]]; } return r; }

/* ---------- Datum und Zeit ---------- */
export const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => isoDate(new Date());
export const fmtDate = (iso: string) => { const p = (iso || '').split('-'); return p.length === 3 ? `${+p[2]}.${+p[1]}.` : iso || ''; };
const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
export const fmtDue = (iso: string) => `${WD[new Date(iso + 'T12:00').getDay()]} ${fmtDate(iso)}`;
export function addDays(iso: string, n: number) { const p = iso.split('-'); return isoDate(new Date(+p[0], +p[1] - 1, +p[2] + n)); }
export function fmtTime(s: number) { s = Math.max(0, s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return h ? `${h}:${pad(m)}:${pad(x)}` : `${pad(m)}:${pad(x)}`; }
export function isoWeek(d0: Date) { const d = new Date(Date.UTC(d0.getFullYear(), d0.getMonth(), d0.getDate())); d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7)); const y = new Date(Date.UTC(d.getUTCFullYear(), 0, 1)); return Math.ceil(((+d - +y) / 864e5 + 1) / 7); }
/** Fortlaufende Tagesnummer (lokal, unabhängig von der Sommerzeit). */
export const dayNo = (d = new Date()) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);

/* ---------- Kleiner Browserspeicher (nur Anzeige-Einstellungen, nie Inhalte) ---------- */
export const LS = {
  get<T>(k: string): T | null { try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { return null; } },
  set(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { report('localStorage', e); } },
  del(k: string) { try { localStorage.removeItem(k); } catch (e) { report('localStorage', e); } }
};
/** Zentrale Stelle für Fehler, die den Unterricht nicht stören sollen: sichtbar in «Konto & Agenda» › Protokoll. */
export const log: { t: number; wo: string; was: string }[] = [];
export function report(wo: string, e: unknown) { const was = e instanceof Error ? e.message : String(e); console.warn(wo, e); log.unshift({ t: Date.now(), wo, was }); if (log.length > 50) log.length = 50; }
