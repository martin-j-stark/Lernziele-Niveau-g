/** LL Live im Classroom: Räume (einer pro Klasse) und Aktivitäten, an denen die Lernenden am eigenen Gerät mitmachen. */
import type { SchoolClass } from './types';
import { app } from './app.svelte';
import { S } from './model.svelte';
import { LIVE_URL } from './weburl';

export interface LiveRoom { id: string; code: string; title: string; members: number }
export interface LiveAct { id: string; type: string; title: string; config: any; secret: any; state: any; hidden: boolean }
export const KINDS: Record<string, { n: string; lc: string; d: string; tint: [string, string] }> = {
  poll: { n: 'Abstimmung', lc: 'vote', d: 'Antwort antippen, Resultat live', tint: ['#7ab8ff', '#007aff'] },
  quiz: { n: 'Live-Quiz', lc: 'trophy', d: 'Fragen auf Zeit mit Rangliste', tint: ['#ffd426', '#ff9500'] },
  ideas: { n: 'Brainstorming', lc: 'lightbulb', d: 'Ideen schreiben, Herzen verteilen', tint: ['#ffe066', '#ffb800'] },
  board: { n: 'Pinnwand', lc: 'sticky-note', d: 'Karten mit Text, Bild oder PDF', tint: ['#ff8fab', '#ff375f'] },
  text: { n: 'Texte schreiben', lc: 'pen-line', d: 'Alle schreiben im eigenen Feld', tint: ['#c7a6ff', '#8e5cf7'] },
  table: { n: 'Tabelle', lc: 'table', d: 'Gemeinsam Zellen ausfüllen', tint: ['#66d4cf', '#30b0c7'] },
  draw: { n: 'Gemeinsam zeichnen', lc: 'palette', d: 'Alle auf demselben Blatt', tint: ['#7ee2a8', '#28b463'] }
};
const need = () => { if (!app.rpc) throw new Error('Dafür braucht es eine Internetverbindung.'); return app.rpc; };
const op = <T = any>(room: string | null, o: string, p: any = {}): Promise<T> => need()('live_teacher', { p_room: room, p_op: o, p });
export const listRooms = () => op<LiveRoom[]>(null, 'rooms');
/** Raum der Klasse: gemerkt, gleichnamig oder neu. */
export async function roomFor(c?: SchoolClass): Promise<LiveRoom> {
  const l = await listRooms(), title = c?.name ?? 'Classroom'; let r = l.find((x) => x.id === c?.liveRoom) ?? l.find((x) => x.title.trim().toLowerCase() === title.trim().toLowerCase());
  if (!r) { const n = await op<{ id: string; code: string }>(null, 'create', { title }); r = { ...n, title, members: 0 }; }
  const k = S.classes.find((x) => x.id === c?.id); if (k && k.liveRoom !== r.id) k.liveRoom = r.id; return r;
}
export const listActs = async (room: string): Promise<LiveAct[]> => (await need()('live_pull', { p_room: room, p_token: null, p_activity: null, p_since: 0, p_srev: null })).activities ?? [];
/** Zeigt die Aktivität und holt alle Lernenden im Raum dorthin. */
export async function startAct(room: string, id: string, hidden = true) { if (hidden) await op(room, 'act_upd', { id, hidden: false }); await op(room, 'room', { current: id }); }
export const setOpen = (room: string, id: string, open: boolean) => op(room, 'act_upd', { id, open });
/** Gleiche Aktivität ohne Beiträge, z. B. für die Parallelklasse. */
export async function copyAct(from: string, id: string, to: string): Promise<string> { const a = (await listActs(from)).find((x) => x.id === id); if (!a) throw new Error('Die Aktivität gibt es nicht mehr.'); return (await op(to, 'act_add', { type: a.type, title: a.title, config: a.config, secret: a.secret, state: a.type === 'poll' ? { show: a.state?.show } : {}, hidden: true })).id; }
export const joinUrl = (code: string) => LIVE_URL + '#' + code;
export const frameUrl = (...p: string[]) => LIVE_URL + '#tafel/' + p.join('/');
/** Meldungen eines eingebetteten LL-Live-Fensters empfangen. */
export function listen(frame: () => HTMLIFrameElement | undefined, on: (d: any) => void) { const f = (e: MessageEvent) => { if (e.origin === location.origin && e.data?.ll && e.source === frame()?.contentWindow) on(e.data); }; addEventListener('message', f); return () => removeEventListener('message', f); }
