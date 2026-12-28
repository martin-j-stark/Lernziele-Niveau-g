import { expect, test } from 'vitest';
import { canon, merge3, patch, placeAt } from '../src/lib/merge';
const c = (o: any) => JSON.parse(JSON.stringify(o));
test('Feldreihenfolge spielt keine Rolle', () => expect(canon({ b: 1, a: { d: 1, c: 2 } })).toBe(canon({ a: { c: 2, d: 1 }, b: 1 })));
test('beide Seiten ändern verschiedene Felder', () => {
  const b = { t: 'x', n: 'y', slides: [{ id: 'a', w: [{ id: '1', v: 1 }, { id: '2', v: 1 }] }] }, t = c(b), m = c(b);
  t.n = 'server'; t.slides[0].w[0].v = 5; m.t = 'hier'; m.slides[0].w[1].v = 7; m.slides.push({ id: 'neu', w: [] });
  expect(merge3(b, t, m)).toEqual({ t: 'hier', n: 'server', slides: [{ id: 'a', w: [{ id: '1', v: 5 }, { id: '2', v: 7 }] }, { id: 'neu', w: [] }] });
});
test('gelöscht und bearbeitet: Bearbeitung bleibt', () => {
  const b = [{ id: 'a', v: 1 }, { id: 'b', v: 1 }];
  expect(merge3(b, [{ id: 'a', v: 1 }, { id: 'b', v: 2 }], [{ id: 'a', v: 1 }])).toEqual([{ id: 'a', v: 1 }, { id: 'b', v: 2 }]);
  expect(merge3(b, b, [{ id: 'a', v: 1 }])).toEqual([{ id: 'a', v: 1 }]);
});
test('Umsortieren hier, Bearbeiten dort', () => {
  const b = [{ id: 'a', v: 1 }, { id: 'b', v: 1 }, { id: 'c', v: 1 }];
  expect(merge3(b, [{ id: 'a', v: 9 }, { id: 'b', v: 1 }, { id: 'c', v: 1 }], [b[2], b[0], b[1]]).map((x: any) => x.id + x.v)).toEqual(['c1', 'a9', 'b1']);
});
test('patch behält unveränderte Objekte', () => {
  const t: any = { l: [{ id: 'a', d: { x: 1 } }, { id: 'b', d: { x: 1 } }] }, a = t.l[0], b = t.l[1];
  patch(t, { l: [{ id: 'b', d: { x: 2 } }, { id: 'a', d: { x: 1 } }] });
  expect(t.l[1]).toBe(a); expect(t.l[0]).toBe(b); expect(b.d.x).toBe(2);
});
test('Verschieben ändert nur eine Position', () => {
  const l = [1, 2, 3, 4].map((p) => ({ id: 'x' + p, pos: p })); placeAt(l, l[3], 0);
  expect(l.map((x) => x.id)).toEqual(['x4', 'x1', 'x2', 'x3']); expect(l.map((x) => x.pos)).toEqual([0, 1, 2, 3]);
});
