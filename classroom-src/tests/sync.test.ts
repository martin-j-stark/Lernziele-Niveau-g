import 'fake-indexeddb/auto';
import { beforeEach, expect, test } from 'vitest';
import { FakeServer } from './server';
import { Engine } from '../src/lib/sync.svelte';
import { canon } from '../src/lib/merge';
import { applyDocs, flatten, fromLegacy, assetId } from '../src/lib/model.svelte';
import * as idb from '../src/lib/idb';
class Dev { st = new Map<string, any>(); e: Engine; constructor(s: FakeServer) { this.e = new Engine((d) => d.forEach(([i, v]) => (v === null ? this.st.delete(i) : this.st.set(i, v)))); this.e.rpc = s.rpc; }
  put(i: string, v: any) { this.st.set(i, v); this.e.set(i, canon(v)); } del(i: string) { this.st.delete(i); this.e.set(i, null); } }
let s: FakeServer; beforeEach(async () => { await idb.wipe(); s = new FakeServer(); });
const L = (o = {}) => ({ id: 'x', title: 'T', notes: 'n', slides: [], ...o });
test('Offline bearbeitet, anderes Gerät speichert inzwischen: beides bleibt', async () => {
  const a = new Dev(s), b = new Dev(s); a.put('l:x', L()); await a.e.sync(); await b.e.sync();
  s.down = true; a.put('l:x', L({ notes: 'von A' })); await a.e.push(); s.down = false;
  b.put('l:x', { ...b.st.get('l:x'), title: 'von B' }); await b.e.sync(); await a.e.sync(); await b.e.sync();
  expect(a.st.get('l:x')).toMatchObject({ title: 'von B', notes: 'von A' }); expect(canon(b.st.get('l:x'))).toBe(canon(a.st.get('l:x')));
});
test('Änderung während des Speicherns wird nachgereicht', async () => {
  const a = new Dev(s); a.put('l:x', L({ title: '1' })); const p = a.e.push(); a.put('l:x', L({ title: '2' })); await p; await a.e.push(); expect(s.docs.get('l:x')!.v.title).toBe('2'); expect(a.e.dirty()).toEqual([]);
});
test('Löschen gegen Bearbeiten: Bearbeitung überlebt, beide Richtungen', async () => {
  for (const first of ['del', 'edit']) { s = new FakeServer(); await idb.wipe(); const a = new Dev(s), b = new Dev(s); a.put('l:x', L()); await a.e.sync(); await b.e.sync();
    if (first === 'del') { a.del('l:x'); await a.e.sync(); b.put('l:x', L({ notes: 'viel' })); await b.e.sync(); await a.e.sync(); } else { b.put('l:x', L({ notes: 'viel' })); await b.e.sync(); a.del('l:x'); await a.e.sync(); }
    expect(a.st.get('l:x')?.notes, first).toBe('viel'); expect(s.docs.get('l:x')!.d).toBe(false); }
});
test('reines Löschen kommt an und bleibt gelöscht', async () => { const a = new Dev(s), b = new Dev(s); a.put('l:x', L()); await a.e.sync(); await b.e.sync(); a.del('l:x'); await a.e.sync(); await b.e.sync(); expect(b.st.has('l:x')).toBe(false); expect(b.e.dirty()).toEqual([]); });
test('Neustart: ungesendete Änderung liegt lokal', async () => {
  const a = new Dev(s); s.down = true; a.put('l:x', L({ notes: 'wichtig' })); await a.e.flushLocal();
  const a2 = new Dev(s); expect(await a2.e.loadLocal()).toBe(true); expect(a2.st.get('l:x').notes).toBe('wichtig'); s.down = false; await a2.e.sync(); expect(s.docs.get('l:x')!.v.notes).toBe('wichtig');
});
test('Zwei Geräte übernehmen gleichzeitig denselben alten Stand', async () => { const a = new Dev(s), b = new Dev(s); a.put('l:x', L()); b.put('l:x', L()); await a.e.push(); await b.e.push(); expect(b.e.dirty()).toEqual([]); expect(s.docs.size).toBe(1); });
test('Zufallstest: drei Geräte laufen immer zusammen', async () => {
  for (let run = 0; run < 25; run++) { s = new FakeServer(); await idb.wipe(); const D = [new Dev(s), new Dev(s), new Dev(s)]; let n = 0;
    for (let k = 0; k < 40; k++) { const d = D[Math.floor(Math.random() * 3)], id = 'l:' + Math.floor(Math.random() * 3), q = Math.random();
      if (q < .55) { const o = d.st.get(id) ? JSON.parse(JSON.stringify(d.st.get(id))) : { id, slides: [] }; if (Math.random() < .5) o['f' + (k % 3)] = ++n; else o.slides.push({ id: 's' + ++n, v: n }); d.put(id, o); } else if (q < .62 && d.st.get(id)) d.del(id); else await d.e.sync(); }
    for (let k = 0; k < 3; k++) for (const d of D) await d.e.sync();
    const t = D.map((d) => canon(Object.fromEntries(d.st))); expect(t[1]).toBe(t[0]); expect(t[2]).toBe(t[0]); for (const d of D) expect(d.e.dirty()).toEqual([]); }
});
test('Zerlegen und Zusammensetzen ist verlustfrei', () => {
  const st = fromLegacy({ subjects: [{ id: 's1', name: 'M', color: '#000', chapters: [{ id: 'c1', name: 'K', lessons: [{ id: 'l1', title: 'A' }, { id: 'l2', title: 'B' }] }] }], classes: [{ id: 'k', name: '2a', students: ['X'] }], assets: { 'Alpen Bahn': 'wp/A.jpg' }, seatPlans: { k: [] } });
  const e = fromLegacy({ subjects: [] }); applyDocs(Object.entries(flatten(st)).reverse() as any, e); expect(canon(e)).toBe(canon(st)); expect(st.assets['Alpen Bahn']).toBe('../classroom/wp/A.jpg'); expect(assetId('Ä b')).toMatch(/^a:[a-z0-9]+$/);
});
test('Kapitel dort gelöscht, Lektion hier bearbeitet: Lektion wird gerettet', () => { const e = fromLegacy({ subjects: [{ id: 's1', name: 'M', chapters: [] }] }); applyDocs([['l:q', { id: 'q', title: 'Rette mich', c: 'weg', pos: 1 }]], e); expect(e.subjects[0].chapters[0].lessons[0].title).toBe('Rette mich'); });
