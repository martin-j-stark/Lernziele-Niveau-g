/** Agenda-Werkzeug: Fälligkeit und Export als Kalenderdatei. */
import type { Found, Lesson, State, Subject, Widget } from './types';
import { parseItem } from './items';
import { addDays, fmtDue, pad, today } from './util';

export const CODES: Record<string, RegExp> = { ma: /^(mathe|ma\b)/i, nt: /^nt\b|^natur/i, rzg: /^rzg\b|^r(ä|ae)ume/i, erg: /^erg\b|^ethik/i, mi: /^mi\b|^medien/i, bo: /^bo\b|^berufs/i, il: /^il\b/i, ll: /^ll\b/i };
export const codeMatches = (code: string, name: string) => { code = (code || '').toLowerCase(); return !!code && (CODES[code] ?? new RegExp('^' + code.replace(/[^a-z0-9äöü]/gi, '') + '(?![a-zäöü])', 'i')).test(name || ''); };
export const codeOf = (name: string) => Object.keys(CODES).find((k) => CODES[k].test(name || '')) ?? '';
export type Times = Record<string, Record<string, string>>;
export const startTime = (sp: Times, date: string, subject: string) => sp?.[codeOf(subject)]?.[String(new Date(date + 'T12:00').getDay())] ?? '';

const dates = (S: Subject) => S.chapters.flatMap((c) => c.lessons.map((l) => l.date)).filter(Boolean).sort();
export function dueDate(w: Widget, f: { S: Subject; L: Pick<Lesson, 'date'> } | null): string {
  if (w.data.due) return w.data.due;
  const t = today(); let base = f?.L.date || t; if (base < t) base = t;
  const nx = f && dates(f.S).find((d) => d > base); if (nx) return nx;
  let d = addDays(base, 1); while ([0, 6].includes(new Date(d + 'T12:00').getDay())) d = addDays(d, 1); return d;
}

/** Datum am Zeilenanfang: «Mi. 9.9.26: …», «9.9. …». «5.1 lösen» ist eine Aufgabennummer, kein Datum. */
const DATE = /^\s*((?:mo|di|mi|do|fr|sa|so)(?:[a-z]*)\.?,?\s+)?(\d{1,2})\.\s?(\d{1,2})(\.?)\s?(\d{4}|\d{2}(?!\d))?\s*[:\-–]?\s*/i;
export function splitDate(t: string, lessonDate: string): { date: string; text: string; url?: string } | null {
  const url = parseItem(t).url, base = lessonDate || today(), m = DATE.exec(t);
  if (m && (m[1] || m[4]) && +m[3] >= 1 && +m[3] <= 12 && +m[2] >= 1 && +m[2] <= 31) {
    let y = m[5] ? (+m[5] < 100 ? 2000 + +m[5] : +m[5]) : 0;
    if (!y) { const by = +base.slice(0, 4), bm = +base.slice(5, 7); y = +m[3] < bm - 5 ? by + 1 : +m[3] > bm + 6 ? by - 1 : by; }
    const rest = t.slice(m[0].length).trim(); return rest ? { date: `${y}-${pad(+m[3])}-${pad(+m[2])}`, text: rest, url } : null;
  }
  const h = /^\s*(heute|morgen)\b\s*[:\-–]?\s*/i.exec(t);
  if (h) return { date: h[1].toLowerCase() === 'heute' ? base : addDays(base, 1), text: t.slice(h[0].length).trim(), url };
  return /^\s*jede woche/i.test(t) ? null : { date: '', text: t, url };
}
export interface Ev { date: string; subj: string; items: string[] }
export function eventsOf(w: Widget, L: { date: string } | null, subj: string, fallback: string): Ev[] {
  const out = new Map<string, Ev>(); let last = '';
  for (const it of w.data.items ?? []) {
    const x = splitDate(it.t, L?.date ?? ''); if (!x) { last = ''; continue; }
    if (x.date) last = x.date; const d = x.date || last || fallback; if (!d) continue;
    const p = parseItem(x.text), url = x.url || p.url, txt = p.text + (url ? ` (${url})` : '');
    const e = out.get(d) ?? { date: d, subj, items: [] }; out.set(d, e); if (!e.items.includes(txt)) e.items.push(txt);
  }
  return [...out.values()];
}
/** Alle Aufträge aller Fächer, auch aus Werkzeugen, die auf der ganzen Lektion liegen. */
export function allEvents(s: State, from: string): Ev[] {
  const map = new Map<string, Ev>();
  for (const S of s.subjects) { const ds = dates(S); for (const L of S.chapters.flatMap((c) => c.lessons)) for (const w of [...L.widgets, ...L.slides.flatMap((x) => x.widgets)]) {
    if (w.type !== 'hw') continue;
    for (const e of eventsOf(w, L, S.name, w.data.due || (L.date && ds.find((d) => d > L.date)) || '')) {
      if (from && e.date < from) continue; const k = e.date + '|' + e.subj, o = map.get(k) ?? { ...e, items: [] }; map.set(k, o);
      for (const t of e.items) if (!o.items.includes(t)) o.items.push(t);
    }
  } }
  return [...map.keys()].sort().map((k) => map.get(k)!);
}
const escI = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
/** Zeilen auf 75 Bytes umbrechen (RFC 5545), ohne Zeichen zu zerschneiden. */
function fold(l: string) { const out: string[] = []; let cur = '', n = 0; for (const c of l) { const b = new TextEncoder().encode(c).length; if (n + b > 74) { out.push(cur); cur = ' '; n = 1; } cur += c; n += b; } out.push(cur); return out.join('\r\n'); }
const plus30 = (t: string) => { const [h, m] = t.split(':').map(Number), x = Math.min(h * 60 + m + 30, 1439); return pad(Math.floor(x / 60)) + ':' + pad(x % 60); };
export function ics(evs: Ev[], time: string, sp: Times): string {
  const now = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z', hash = (s: string) => { let x = 5381; for (let i = 0; i < s.length; i++) x = ((x << 5) + x + s.charCodeAt(i)) >>> 0; return x.toString(36); };
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mein Classroom//Agenda//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const e of evs) {
    const ds = e.date.replace(/-/g, ''), tm = time || startTime(sp, e.date, e.subj);
    L.push('BEGIN:VEVENT', `UID:agenda-${hash(e.date + e.subj)}@classroomscreen`, 'DTSTAMP:' + now,
      ...(tm ? [`DTSTART:${ds}T${tm.replace(':', '')}00`, `DTEND:${ds}T${plus30(tm).replace(':', '')}00`] : [`DTSTART;VALUE=DATE:${ds}`, `DTEND;VALUE=DATE:${addDays(e.date, 1).replace(/-/g, '')}`]),
      'SUMMARY:' + escI(`Agenda ${e.subj}: ${e.items.map((x) => x.replace(/ \(https?:[^)]*\)$/, '')).join(', ')}`.slice(0, 250)),
      'DESCRIPTION:' + escI(`Aufträge (${e.subj}):\n${e.items.map((x) => '• ' + x).join('\n')}`), 'TRANSP:TRANSPARENT', 'END:VEVENT');
  }
  return [...L, 'END:VCALENDAR', ''].map(fold).join('\r\n');
}
export function outlookUrl(w: Widget, due: string, f: Found | null, cls: string, sp: Times): string {
  const items = (w.data.items ?? []).map((i: any) => parseItem(i.t)), subj = (f?.S.name ?? 'Agenda') + (cls ? ' · ' + cls : ''), tm = w.data.time || startTime(sp, due, f?.S.name ?? '');
  const q = new URLSearchParams({ rru: 'addevent', subject: `Agenda ${subj}: ${items.map((p: any) => p.text).join(', ') || '–'}`.slice(0, 250), body: `Aufträge für ${fmtDue(due)} (${subj}):\n${items.map((p: any) => '• ' + p.text + (p.url ? ` (${p.url})` : '')).join('\n')}`, startdt: due + 'T' + (tm || '00:00') + ':00', enddt: (tm ? due : addDays(due, 1)) + 'T' + (tm ? plus30(tm) : '00:00') + ':00', ...(tm ? {} : { allday: 'true' }) });
  return `https://${w.data.acct === 'live' ? 'outlook.live.com' : 'outlook.office.com'}/calendar/action/compose?${q}`;
}
