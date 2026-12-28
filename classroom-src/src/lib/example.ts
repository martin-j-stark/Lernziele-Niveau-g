import type { State } from './types'; import { fromLegacy } from './model.svelte'; import { today, uid } from './util'; import { TOOLS } from '../widgets/registry';
const W = (type: string, x: number, y: number, w: number, h: number, data = {}) => ({ id: uid(), type, x, y, w, h, z: 1, style: TOOLS[type].style ?? 'kn', data: { ...TOOLS[type].init(), ...data } });
/** Beispiel für neue Konten. */
export function example(): State {
  const k = uid(), bg = { type: 'preset', key: 'aurora' };
  return fromLegacy({ classes: [{ id: k, name: '2a (Beispiel)', students: ['Alina', 'Ben', 'Chiara', 'David', 'Elif', 'Fabio', 'Gianna', 'Hannes'] }], globalWidgets: [W('clock', 83, 2.5, 15, 11)], subjects: [{ id: uid(), name: 'Mathematik', icon: 'sigma', color: '#007aff', chapters: [{ id: uid(), name: 'Funktionen', lessons: [{ id: uid(), title: 'Lineare Funktionen – Einstieg', date: today(), classId: k, lp21: 'MA.3.C', goal: 'Ich kann zu einer Sachsituation eine Wertetabelle erstellen und sie als Graph darstellen.', notes: '', widgets: [], slides: [{ id: uid(), name: 'Ankommen', bg, widgets: [W('goal', 4, 16, 48, 30), W('agenda', 4, 50, 48, 46), W('work', 58, 16, 38, 40, { mode: 'plenum' }), W('date', 58, 60, 38, 22)] }, { id: uid(), name: 'Abschluss', bg, widgets: [W('poll', 4, 16, 52, 76), W('names', 60, 16, 36, 44, { classId: k })] }] }] }] }] });
}
