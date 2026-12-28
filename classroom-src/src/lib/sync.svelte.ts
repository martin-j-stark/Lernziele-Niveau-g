/**
 * Speichern und Abgleich.
 * 1. Jede Änderung liegt nach 0,2 s lokal (IndexedDB) und übersteht Absturz und Offline-Betrieb.
 * 2. Nach gut 1 s geht sie auf den Server, einzeln pro Lektion.
 * 3. Änderungen anderer Geräte kommen laufend herein und werden feldweise zusammengeführt.
 */
import * as idb from './idb';
import { applyDocs } from './model.svelte';
import { canon, merge3 } from './merge';
import { refsIn, uploadBlobs } from './blobs.svelte';
import { report } from './util';

interface Rec { cur: string | null; rev: number; base: string | null }
type Rpc = (fn: string, a?: Record<string, unknown>) => Promise<any>;
export type Phase = 'saved' | 'pending' | 'saving' | 'offline' | 'login' | 'error';

export const sync = $state({ phase: 'saved' as Phase, pending: 0, msg: '', last: 0 });

export class Engine {
  recs = new Map<string, Rec>();
  since = 0;
  private touched = new Set<string>();
  private tLocal: any; private tPush: any; private tRetry: any;
  private busy: Promise<void> | null = null; private again = false; private wait = 4000;
  rpc: Rpc | null = null;
  constructor(private apply: (d: [string, any | null][]) => void = applyDocs) {}

  /** Lädt den lokalen Stand. Liefert false, wenn auf diesem Gerät noch nichts liegt. */
  async loadLocal(): Promise<boolean> {
    for (const [id, r] of await idb.all<Rec>('docs')) this.recs.set(id, r);
    this.since = (await idb.get<number>('meta', 'since')) ?? 0;
    this.apply([...this.recs].filter(([, r]) => r.cur !== null).map(([id, r]) => [id, JSON.parse(r.cur!)]));
    this.count();
    return this.recs.size > 0;
  }
  dirty() { return [...this.recs].filter(([, r]) => r.cur !== r.base).map(([id]) => id); }
  private count() { sync.pending = this.dirty().length; if (sync.phase === 'saved' && sync.pending) sync.phase = 'pending'; }

  /** Meldung aus der Oberfläche: Dokument hat neuen Inhalt (null = entfernt). */
  set(id: string, cur: string | null) {
    const r = this.recs.get(id);
    if (r ? r.cur === cur : cur === null) return;
    if (r) r.cur = cur; else this.recs.set(id, { cur, rev: 0, base: null });
    this.mark(id); this.count();
    if (sync.phase === 'saved') sync.phase = 'pending';
    clearTimeout(this.tPush); this.tPush = setTimeout(() => void this.push(), 1200);
  }
  private mark(id: string) { this.touched.add(id); clearTimeout(this.tLocal); this.tLocal = setTimeout(() => void this.flushLocal(), 200); }
  async flushLocal() {
    clearTimeout(this.tLocal); if (!this.touched.size) return;
    const ids = [...this.touched]; this.touched.clear();
    try { await idb.put('docs', ids.map((id) => { const r = this.recs.get(id); return [id, r ? { ...r } : undefined]; })); }
    catch (e) { ids.forEach((i) => this.touched.add(i)); report('Lokal speichern', e); sync.phase = 'error'; sync.msg = 'Der Speicher dieses Geräts ist voll. Bitte online bleiben, bis «Gespeichert» erscheint.'; }
  }

  private fail(e: any) {
    if (e?.code === 'netz') { sync.phase = 'offline'; sync.msg = 'Offline – Änderungen liegen sicher auf diesem Gerät.'; }
    else if (e?.code === 'anmelden' || e?.code === 'lehrer') { sync.phase = 'login'; sync.msg = 'Bitte neu anmelden, damit weiter gespeichert wird.'; return; }
    else { sync.phase = 'error'; sync.msg = 'Speichern fehlgeschlagen: ' + (e?.message ?? e); report('Abgleich', e); }
    clearTimeout(this.tRetry); this.tRetry = setTimeout(() => void this.sync(), this.wait); this.wait = Math.min(this.wait * 1.7, 60000);
  }
  private done() { this.wait = 4000; this.count(); if (!sync.pending) { sync.phase = 'saved'; sync.last = Date.now(); } else sync.phase = 'pending'; sync.msg = ''; }

  /** Ganzer Abgleich: zuerst holen, dann senden. */
  async sync() { if (await this.pull()) await this.push(); }

  push(): Promise<void> {
    if (!this.rpc) return Promise.resolve();
    if (this.busy) { this.again = true; return this.busy; }
    this.busy = this.doPush().catch((e) => this.fail(e)).finally(() => { this.busy = null; if (this.again) { this.again = false; void this.push(); } });
    return this.busy;
  }
  private async doPush() {
    clearTimeout(this.tPush);
    for (let round = 0; round < 40; round++) {
      const ids: string[] = []; let size = 0;
      for (const id of this.dirty()) { const n = this.recs.get(id)!.cur?.length ?? 0; if (ids.length && (size + n > 1500000 || ids.length >= 300)) break; ids.push(id); size += n; }
      if (!ids.length) return this.done();
      sync.phase = 'saving';
      const sent = new Map(ids.map((id) => [id, this.recs.get(id)!.cur]));
      await uploadBlobs(refsIn([...sent.values()].join('\n')));
      const res = await this.rpc!('cs2_push', { p_docs: ids.map((id) => { const c = sent.get(id)!; return { i: id, v: c === null ? null : JSON.parse(c), b: this.recs.get(id)!.rev, d: c === null }; }) });
      for (const { i, r } of res.ok) { const x = this.recs.get(i); if (!x) continue; x.rev = r; x.base = sent.get(i)!; if (x.cur === null && x.base === null) this.recs.delete(i); this.mark(i); }
      this.integrate(res.conflict);
    }
    this.count();
  }

  async pull(): Promise<boolean> {
    if (!this.rpc) return false;
    try {
      const r = await this.rpc('cs2_pull', { p_since: this.since });
      this.integrate(r.docs);
      if (r.rev !== this.since) { await this.flushLocal(); this.since = r.rev; await idb.put('meta', [['since', r.rev]]); }
      if (!this.busy) this.done();
      return true;
    } catch (e) { this.fail(e); return false; }
  }

  /** Übernimmt Serverstände und führt sie mit offenen Änderungen zusammen. */
  private integrate(docs: { i: string; r: number; d?: boolean; v: any }[]) {
    const out: [string, any | null][] = [];
    for (const { i, r, d, v } of docs ?? []) {
      const theirs = d || v == null ? null : canon(v), x = this.recs.get(i);
      if (x && x.rev >= r) continue;
      let cur: string | null;
      if (!x || x.cur === x.base) cur = theirs;
      else if (x.cur === null) cur = theirs;            // hier gelöscht, dort bearbeitet: behalten
      else if (theirs === null) cur = x.cur;            // dort gelöscht, hier bearbeitet: behalten
      else cur = canon(merge3(x.base ? JSON.parse(x.base) : undefined, JSON.parse(theirs), JSON.parse(x.cur)));
      if (cur !== (x?.cur ?? null)) out.push([i, cur === null ? null : JSON.parse(cur)]);
      if (cur === null && theirs === null) this.recs.delete(i); else this.recs.set(i, { cur, rev: r, base: theirs });
      this.mark(i);
    }
    if (out.length) this.apply(out);
    this.count();
  }
}
export const engine = new Engine();
