/** Wandtafel-Spiele: Regeln und Aufgaben. */
import { rand, shuffle } from './util';
export const GAMES: [string, string][] = [['foot', '⚽ Wandtafel-Fussball'], ['tug', '🪢 Tauziehen'], ['ttt', '❌⭕ Tic-Tac-Toe'], ['word', '🎈 Wortraten'], ['score', '🏆 Punktetafel']];
export const GCOL = ['#ff3b30', '#007aff', '#34c759', '#ff9500', '#af52de', '#00b8d9'];
const NAMES = ['Rot', 'Blau', 'Grün', 'Orange', 'Violett', 'Türkis'];
export interface Team { name: string; m: string[]; sc: number; t: number }
export interface Task { q: string; a: string }
export const teamsNeeded = (d: any) => (d.game === 'score' ? +d.nTeams || 3 : d.game === 'word' ? 1 : 2);
export function makeTeams(d: any, present: string[], n: number) { const T: Team[] = Array.from({ length: n }, (_, k) => ({ name: n === 1 ? 'Klasse' : 'Team ' + NAMES[k], m: [], sc: 0, t: 0 })); shuffle(present).forEach((x, i) => T[i % n].m.push(x)); d.teams = T; d.cur = 0; }
export function resetGame(d: any) { d.pos = 0; d.board = Array(9).fill(''); d.place = false; d.win = ''; d.guess = []; }
/** Teams an die heutige Anwesenheit anpassen, Punkte bleiben. */
export function adjustTeams(d: any, present: string[]) { for (const t of d.teams as Team[]) { t.m = t.m.filter((x) => present.includes(x)); t.t = 0; } for (const p of present) if (!(d.teams as Team[]).some((t) => t.m.includes(p))) (d.teams as Team[]).slice().sort((a, b) => a.m.length - b.m.length)[0]?.m.push(p); }
export function nextTurn(d: any) { const T: Team = d.teams[d.cur]; if (T?.m.length) T.t = (T.t + 1) % T.m.length; d.cur = (d.cur + 1) % d.teams.length; }
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
export const tttWinner = (b: string[]) => LINES.map(([x, y, z]) => (b[x] && b[x] === b[y] && b[y] === b[z] ? b[x] : '')).find(Boolean) ?? (b.every(Boolean) ? 'draw' : '');
/** Richtige Antwort. Liefert eine Meldung, wenn ein Tor/Sieg gefallen ist. */
export function rightAnswer(d: any): string {
  const c = d.cur, T: Team = d.teams[c]; let msg = '';
  if (d.game === 'ttt') { d.place = true; return ''; }
  if (d.game === 'foot' || d.game === 'tug') {
    const right = d.game === 'foot' ? c === 0 : c === 1; d.pos += right ? 1 : -1;
    if (Math.abs(d.pos) >= 4) { const w = d.teams[d.game === 'foot' ? (d.pos > 0 ? 0 : 1) : d.pos < 0 ? 0 : 1]; w.sc++; d.pos = 0; msg = d.game === 'foot' ? `⚽ TOOOR für ${w.name}!` : `🪢 ${w.name} gewinnt das Tauziehen!`; }
  } else T.sc++;
  nextTurn(d); return msg;
}
export const isLetter = (c: string) => /\p{L}/u.test(c);
/** É zählt als E, Ä/Ö/Ü bleiben eigene Buchstaben. */
export const baseLetter = (c: string) => (/[ÄÖÜ]/.test(c) ? c : c.normalize('NFD').replace(/[\u0300-\u036f]/g, ''));

const between = (a: number, b: number) => a + rand(b - a + 1);
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a) || 1);
const fr = (n: number, d: number) => { const g = gcd(n, d); return d / g === 1 ? String(n / g) : `${n / g}/${d / g}`; };
type F = [number, number];
const frRand = (L: number): F => { const d = L === 1 ? between(2, 8) : L === 2 ? between(2, 12) : between(3, 15); return [between(1, L === 3 ? d * 2 : d - 1), d]; };
const show = (a: F) => (a[1] === 1 ? String(a[0]) : `${a[0]}/${a[1]}`);
function fraction(op: string, L: number): Task {
  let a: F, b: F;
  if (op === 'add' || op === 'sub') {
    if (L === 1) { const d = between(3, 10); a = [between(1, d - 1), d]; b = [between(1, d - 1), d]; } else { a = frRand(L); b = frRand(L); if (a[1] === b[1]) b[1]++; }
    const s = op === 'add' ? 1 : -1; if (s < 0 && a[0] * b[1] < b[0] * a[1]) [a, b] = [b, a];
    let n = a[0] * b[1] + s * b[0] * a[1], d = a[1] * b[1], q = `${show(a)} ${s > 0 ? '+' : '−'} ${show(b)}`;
    if (L === 3 && Math.random() < 0.5) { const c = frRand(2); q += ` + ${show(c)}`; n = n * c[1] + c[0] * d; d *= c[1]; }
    return { q: q + ' = ?', a: fr(n, d) };
  }
  a = frRand(L); b = L === 1 && Math.random() < 0.5 ? [between(2, 9), 1] : frRand(L);
  return op === 'mul' ? { q: `${show(b)} · ${show(a)} = ?`, a: fr(a[0] * b[0], a[1] * b[1]) } : { q: `${show(a)} : ${show(b)} = ?`, a: fr(a[0] * b[1], a[1] * b[0]) };
}
/** Mathe-Themen, die sofort erzeugt werden. Andere Themen liefern null. */
export function mathTasks(topic: string, L: number, n = 24): Task[] | null {
  const t = ' ' + topic.toLowerCase().replace(/ü/g, 'ue').replace(/ä/g, 'ae').replace(/ö/g, 'oe') + ' '; let f: (() => Task) | null = null;
  if (/[^a-z](bruech|bruch(rechn|term|zahl)|bruch[^a-z])/.test(t)) {
    const ops = [/add|plus|summ/.test(t) && 'add', /subtr|minus|differenz/.test(t) && 'sub', /multipl|[^a-z]mal[^a-z]|produkt/.test(t) && 'mul', /divi|geteilt|quotient/.test(t) && 'div'].filter(Boolean) as string[], o = ops.length ? ops : ['add', 'sub', 'mul', 'div'];
    f = () => fraction(o[rand(o.length)], L);
  } else if (/einmaleins|1 ?x ?1|malreihe/.test(t)) f = () => { const a = between(2, L === 1 ? 10 : L === 2 ? 12 : 20), b = between(2, L === 3 ? 20 : 10); return Math.random() < 0.5 ? { q: `${a} · ${b} = ?`, a: String(a * b) } : { q: `${a * b} : ${a} = ?`, a: String(b) }; };
  else if (/prozent/.test(t)) f = () => { const p = [10, 20, 25, 50, 75, 5, 15, 30, 40, 12.5][between(0, L === 1 ? 4 : 9)], g = between(1, L === 3 ? 40 : 20) * (L === 1 ? 10 : 20); return { q: `${p} % von ${g} = ?`, a: String(+((g * p) / 100).toFixed(2)) }; };
  else if (/gleichung/.test(t)) f = () => { const x = between(L === 1 ? 1 : -5, 12), a = between(2, L === 1 ? 5 : 9), b = between(1, 20) * (Math.random() < 0.5 && L > 1 ? -1 : 1); return { q: `${a}x ${b < 0 ? '− ' + -b : '+ ' + b} = ${a * x + b}   x = ?`, a: String(x).replace('-', '−') }; };
  else if (/kopfrechn|[^a-z](plus|minus)[^a-z]|[^a-z](addi|subtra)/.test(t)) f = () => { const m = L === 1 ? 100 : L === 2 ? 1000 : 10000, a = between(10, m), b = between(10, m); return Math.random() < 0.5 ? { q: `${a} + ${b} = ?`, a: String(a + b) } : { q: `${Math.max(a, b)} − ${Math.min(a, b)} = ?`, a: String(Math.abs(a - b)) }; };
  if (!f) return null;
  const out = new Map<string, Task>(); for (let i = 0; i < n * 4 && out.size < n; i++) { const x = f(); out.set(x.q, x); } return [...out.values()];
}
/** Eigene Fragen: «Frage | Antwort» pro Zeile oder JSON aus Claude. */
export function parseTasks(v: string): Task[] {
  const j = v.match(/\[[\s\S]*\]/); if (j) try { const a = JSON.parse(j[0]); if (Array.isArray(a) && a[0]?.q) return a.filter((x) => x?.q).map((x) => ({ q: String(x.q), a: String(x.a ?? '') })); } catch { /* kein JSON: zeilenweise lesen */ }
  return v.split('\n').map((l) => l.replace(/^\s*(\d+[.)]|[-•*])\s+/, '').split('|').map((x) => x.trim())).filter((p) => p[0]).map((p) => ({ q: p[0], a: p.slice(1).join(' | ') }));
}
export const taskPrompt = (topic: string, L: number) => `Erstelle 24 kurze Quizfragen für eine Wandtafel-Spielrunde in einer Schweizer Oberstufenklasse (Sekundarstufe I, Lehrplan 21). Thema: «${topic || '…'}». Schwierigkeit: ${['', 'leicht', 'mittel', 'schwer'][L]}. Jede Frage muss in 10–30 Sekunden mündlich beantwortbar sein, die Antwort kurz. Schweizer Rechtschreibung (ss statt ß). Gib nur die Fragen aus, eine pro Zeile, im Format: Frage | Antwort`;
