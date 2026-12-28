/** Bilder: im Zustand steht nur «csblob:…», das Bild selbst liegt lokal (IndexedDB) und auf dem Server. */
import { SvelteMap } from 'svelte/reactivity';
import * as idb from './idb';
import { report } from './util';

interface Rec { d: string; up: boolean }
type Rpc = (fn: string, a?: Record<string, unknown>) => Promise<any>;
const urls = new SvelteMap<string, string>();
const loading = new Set<string>();
let rpc: Rpc | null = null;
export function setBlobServer(r: Rpc | null) { rpc = r; if (r) for (const h of [...loading]) { loading.delete(h); void load(h); } }

async function sha1(s: string) { const b = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join(''); }
function toUrl(d: string): string {
  const m = /^data:([^;,]+)(;base64)?,(.*)$/s.exec(d); if (!m) return d;
  try { const raw = m[2] ? atob(m[3]) : decodeURIComponent(m[3]), a = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) a[i] = raw.charCodeAt(i); return URL.createObjectURL(new Blob([a], { type: m[1] })); } catch (e) { report('Bild', e); return d; }
}
export async function putBlob(dataUrl: string): Promise<string> {
  const h = await sha1(dataUrl);
  if (!(await idb.get<Rec>('blobs', h))) await idb.put('blobs', [[h, { d: dataUrl, up: false }]]);
  if (!urls.has(h)) urls.set(h, toUrl(dataUrl));
  return 'csblob:' + h;
}
async function load(h: string) {
  if (loading.has(h)) return; loading.add(h);
  try {
    let r = await idb.get<Rec>('blobs', h);
    if (!r && rpc) { const got = await rpc('cs_blobs', { p_h: [h] }); if (got?.[h]) { r = { d: got[h], up: true }; await idb.put('blobs', [[h, r]]); } }
    if (r) { urls.set(h, toUrl(r.d)); loading.delete(h); }
    else if (rpc) setTimeout(() => { loading.delete(h); if (asked.has(h) && !urls.has(h)) void load(h); }, 8000);
  } catch (e) { report('Bild laden', e); setTimeout(() => loading.delete(h), 8000); }
}
const asked = new Set<string>();
/** Liefert die Adresse zum Anzeigen; '' solange das Bild noch geladen wird (der Verweis bleibt immer erhalten). */
export function src(ref: string | undefined): string {
  if (!ref) return ''; if (!ref.startsWith('csblob:')) return ref;
  const h = ref.slice(7), u = urls.get(h);
  if (!u && !asked.has(h)) { asked.add(h); queueMicrotask(() => load(h)); }
  return u ?? '';
}
export const refsIn = (text: string) => [...new Set([...text.matchAll(/csblob:([0-9a-f]{40})/g)].map((m) => m[1]))];
/** Lädt neue Bilder hoch, bevor Dokumente mit Verweisen darauf gespeichert werden. */
export async function uploadBlobs(hashes: string[]) {
  for (const h of hashes) { const r = await idb.get<Rec>('blobs', h); if (r && !r.up && rpc) { await rpc('cs_blob_put', { p_h: h, p_d: r.d }); await idb.put('blobs', [[h, { d: r.d, up: true }]]); } }
}
export async function blobData(h: string): Promise<string | null> {
  const r = await idb.get<Rec>('blobs', h); if (r) return r.d;
  try { return (await rpc?.('cs_blobs', { p_h: [h] }))?.[h] ?? null; } catch (e) { report('Bild laden', e); return null; }
}
/** Ersetzt eingebettete Bilder (data:…) in alten Ständen und Backups durch Verweise. */
export async function extractBlobs<T>(o: T): Promise<T> {
  const big = new Set<string>(); JSON.stringify(o, (_, v) => { if (typeof v === 'string' && v.length > 2000 && v.startsWith('data:')) big.add(v); return v; });
  const map = new Map<string, string>(); for (const d of big) map.set(d, await putBlob(d));
  return JSON.parse(JSON.stringify(o, (_, v) => (typeof v === 'string' && map.has(v) ? map.get(v) : v)));
}
/** Verkleinert ein Bild und legt es ab. PNG mit Transparenz bleibt PNG. */
export async function fileToRef(file: File, max: number, q = 0.85): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode().catch(() => { throw new Error('Bild konnte nicht gelesen werden'); });
    const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
    const g = c.getContext('2d')!, png = file.type === 'image/png' && file.size < 400000;
    if (!png) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); }
    g.drawImage(img, 0, 0, c.width, c.height);
    return await putBlob(c.toDataURL(png ? 'image/png' : 'image/jpeg', q));
  } finally { URL.revokeObjectURL(url); }
}
