/** Zeilen in Ablauf, Liste und Agenda: «Text | 10 | PA | Slide 3 | https://… | Timer». */
export interface Item { t: string; done?: boolean; sub?: boolean }
export interface Parsed { emoji: string; lc: string; text: string; min: number | ''; sf: '' | SF; url?: string; slide?: number; tool?: string }
export type SF = 'EA' | 'PA' | 'GA' | 'PL';

const ICON_RULES: [RegExp, string][] = [[/einstieg|start|ankommen|begrüss/, 'rocket'], [/tabelle|diagramm|graph/, 'trending-up'], [/input|erklär|theorie|instruktion/, 'lightbulb'], [/erarbeit|forsch|untersuch|entdeck|recherch/, 'search'], [/übung|üben|aufgabe|training|arbeitsblatt/, 'pencil'], [/lesen|lektüre|text/, 'book-open'], [/schreib|aufsatz|notier/, 'pen-line'], [/rechn|kopfrechn/, 'calculator'], [/gruppe|team/, 'users'], [/partner|zu zweit|austausch|besprech/, 'messages-square'], [/diskuss|gespräch|kreis|plenum/, 'message-circle'], [/präsent|vortrag|vorstell/, 'presentation'], [/video|film/, 'clapperboard'], [/musik|lied|sing/, 'music'], [/experiment|versuch|labor/, 'flask-conical'], [/spiel|quiz/, 'gamepad-2'], [/test|prüfung|lernkontrolle/, 'clipboard-check'], [/repetition|wiederhol/, 'repeat'], [/hausaufg|hausi/, 'house'], [/pause|znüni/, 'coffee'], [/feedback|stimmung|reflex|rückblick/, 'thumbs-up'], [/abschluss|fazit|zusammenfass|schluss/, 'flag'], [/aufräum|ordnung/, 'sparkles'], [/bewegung|turnen|sport/, 'person-standing'], [/zeichn|gestalt|malen/, 'palette'], [/computer|laptop|ipad|tablet|digital/, 'laptop'], [/heft/, 'notebook'], [/buch/, 'book'], [/etui|stift/, 'pencil'], [/geodreieck|lineal|zirkel/, 'ruler'], [/schere/, 'scissors'], [/leim|kleber/, 'paperclip'], [/kopfhörer/, 'headphones'], [/wasser|trink/, 'droplet'], [/schuh/, 'footprints'], [/mappe|ordner|dossier/, 'folder'], [/ziel/, 'target']];
const EMO = /^((?:\p{Extended_Pictographic}|\p{Regional_Indicator})(?:\uFE0F|\u20E3|\p{Emoji_Modifier}|\p{Regional_Indicator}|\u200D\p{Extended_Pictographic})*)\s*/u;
const TOOL_WORDS: [string, string][] = [['timer', 'timer'], ['stoppuhr', 'stopwatch'], ['namen', 'names'], ['gruppe', 'groups'], ['würfel', 'dice'], ['stimmung', 'poll'], ['umfrage', 'poll'], ['bewegung', 'move'], ['zitat', 'quote'], ['ampel', 'traffic'], ['zeichn', 'draw'], ['qr', 'qr'], ['web', 'web'], ['internet', 'web'], ['live', 'live'], ['abstimm', 'live'], ['quiz', 'live'], ['pinnwand', 'live'], ['motto', 'motto'], ['lernziel', 'goal'], ['uhr', 'clock'], ['bis', 'until'], ['sitzplan', 'seat'], ['spiel', 'game']];
export const SFS: Record<SF, { l: string; n: string; lc: string }> = { EA: { l: 'EA', n: 'Einzelarbeit', lc: 'user' }, PA: { l: 'PA', n: 'Partnerarbeit', lc: 'users' }, GA: { l: 'GA', n: 'Gruppenarbeit', lc: 'users-round' }, PL: { l: 'Plenum', n: 'Plenum / Klassengespräch', lc: 'messages-square' } };
const SF_ORDER: ('' | SF)[] = ['', 'EA', 'PA', 'GA', 'PL'];
const SF_RX = /\s*\((EA|PA|GA|KG|PL|Plenum)\)\s*$/i;
function sfKey(q: string): '' | SF { q = q.trim().toLowerCase(); return q === 'ea' || q === 'einzelarbeit' ? 'EA' : q === 'pa' || q === 'partnerarbeit' ? 'PA' : q === 'ga' || q === 'gruppenarbeit' ? 'GA' : ['pl', 'kg', 'plenum', 'klassengespräch', 'kreis'].includes(q) ? 'PL' : ''; }
const cut = (t: string) => t.split('|').map((x) => x.trim());

export function parseItem(t: string): Parsed {
  const o: Parsed = { emoji: '', lc: '', text: '', min: '', sf: '' }, parts = cut(t ?? '');
  o.text = parts.shift() ?? '';
  for (const q of parts) {
    const s = /^(?:slide|folie)\s*(\d+)$/i.exec(q);
    if (/^\d+\s*(min\.?|′|')?$/i.test(q)) o.min = parseInt(q, 10);
    else if (/^(https?:\/\/|www\.)/i.test(q)) o.url = /^www\./i.test(q) ? 'https://' + q : q;
    else if (s) o.slide = +s[1];
    else if (sfKey(q)) o.sf = sfKey(q);
    else { const w = TOOL_WORDS.find((x) => q.toLowerCase().startsWith(x[0])); if (w) o.tool = w[1]; }
  }
  const m = SF_RX.exec(o.text); if (m) { o.sf ||= sfKey(m[1]); o.text = o.text.slice(0, m.index).trim(); }
  const e = EMO.exec(o.text);
  if (e) { o.emoji = e[1]; o.text = o.text.slice(e[0].length); } else { const l = o.text.toLowerCase(); o.lc = ICON_RULES.find((r) => r[0].test(l))?.[1] ?? ''; }
  return o;
}
/** Nächste Sozialform für eine Zeile (–, EA, PA, GA, Plenum). */
export function nextSF(t: string): string {
  const cur = parseItem(t).sf, c = SF_ORDER[(SF_ORDER.indexOf(cur) + 1) % SF_ORDER.length], p = cut(t), head = (p.shift() ?? '').replace(SF_RX, '').trim();
  return [head, ...p.filter((q) => q && !sfKey(q)), ...(c ? [SFS[c].l] : [])].join(' | ');
}
/** Zeilen ↔ Einträge. «- » am Anfang = Unteraufgabe; Häkchen bleiben beim gleichen Text erhalten. */
export const toLines = (items: Item[]) => (items ?? []).map((i) => (i.sub ? '- ' : '') + i.t).join('\n');
export function fromLines(v: string, old: Item[], subs = true): Item[] {
  const pool = (old ?? []).slice();
  return v.split('\n').filter((x) => x.trim()).map((x, k) => {
    const sub = subs && k > 0 && /^(\s{2,}|\t|\s*[-–•*>]\s)/.test(x), t = sub ? x.replace(/^\s*([-–•*>]\s*)?/, '').trim() : x.trim();
    const j = pool.findIndex((y) => y.t === t), o = j >= 0 ? pool.splice(j, 1)[0] : null, it: Item = { t };
    if (o?.done) it.done = true; if (sub) it.sub = true; return it;
  });
}
/** Gleiche Symbole im selben Werkzeug werden unterscheidbar gemacht. */
const FUN = ['🚀', '🦄', '🐙', '🌈', '🔥', '🧠', '🦊', '🐝', '🎸', '🛸', '🧩', '🪄', '🦖', '🐳', '🍉', '🎨', '🏄', '🧪', '🦜', '🌋', '🎪', '🐢', '🪐', '🎲', '🏆', '⚡️', '🦒', '🍀', '🎈', '🧲', '🦉', '🐬', '🛹', '🎺', '🦋'];
export function parseAll(items: Item[]): Parsed[] {
  const used = new Set<string>();
  return (items ?? []).map((it, i) => {
    const p = parseItem(it.t); if (it.sub || !p.emoji) return p;
    if (used.has(p.emoji)) { const s = [...p.emoji].reduce((a, c) => a + c.codePointAt(0)!, 0); for (let n = 0; n < FUN.length; n++) { const c = FUN[(s + i + n) % FUN.length]; if (!used.has(c)) { p.emoji = c; break; } } }
    used.add(p.emoji); return p;
  });
}
