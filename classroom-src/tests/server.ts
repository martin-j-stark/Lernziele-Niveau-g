/** Nachbau der Datenbankfunktionen (gleiche Regeln wie die SQL-Migration, inkl. umsortierter Felder). */
export const jsonb = (o: any): any => Array.isArray(o) ? o.map(jsonb) : o && typeof o === 'object' ? Object.fromEntries(Object.keys(o).sort((a, b) => a.length - b.length || (a < b ? -1 : 1)).map((k) => [k, jsonb(o[k])])) : o;
export class FakeServer {
  docs = new Map<string, { v: any; r: number; d: boolean }>(); hist: any[] = []; blobs: Record<string, string> = {}; seq = 0; down = false; legacy: any = null;
  rpc = async (fn: string, a: any = {}): Promise<any> => {
    await Promise.resolve(); if (this.down) throw Object.assign(new Error('netz'), { code: 'netz' });
    a = JSON.parse(JSON.stringify(a));
    if (fn === 'cs2_pull') return { uid: 'u', rev: Math.max(0, ...[...this.docs.values()].map((x) => x.r)), docs: [...this.docs].filter(([, x]) => x.r > (a.p_since || 0) && (a.p_since > 0 || !x.d)).map(([i, x]) => ({ i, r: x.r, d: x.d, v: x.d ? null : jsonb(x.v) })) };
    if (fn === 'cs2_push') {
      const ok: any[] = [], conflict: any[] = [];
      for (const e of a.p_docs) {
        const c = this.docs.get(e.i);
        if (c && c.r !== (e.b || 0)) { conflict.push({ i: e.i, r: c.r, d: c.d, v: c.d ? null : jsonb(c.v) }); continue; }
        if (c && !c.d) this.hist.push({ i: e.i, r: c.r, v: c.v });
        this.docs.set(e.i, { v: e.d ? (c?.v ?? {}) : e.v, r: ++this.seq, d: !!e.d }); ok.push({ i: e.i, r: this.seq });
      }
      return { ok, conflict };
    }
    if (fn === 'cs_blob_put') { this.blobs[a.p_h] = a.p_d; return null; }
    if (fn === 'cs_blobs') return Object.fromEntries(a.p_h.filter((h: string) => this.blobs[h]).map((h: string) => [h, this.blobs[h]]));
    if (fn === 'cs_load') return { uid: 'u', state: this.legacy, rev: 1, blobs: [] };
    return null;
  };
}
