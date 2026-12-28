/** Kleiner Aufsatz auf IndexedDB (lokaler Speicher ohne die 5-MB-Grenze von localStorage). */
let dbp: Promise<IDBDatabase> | null = null;
export const DB_NAME = 'classroom2';
function open() {
  return (dbp ??= new Promise((res, rej) => {
    const q = indexedDB.open(DB_NAME, 1);
    q.onupgradeneeded = () => { for (const s of ['docs', 'blobs', 'meta']) q.result.createObjectStore(s); };
    q.onsuccess = () => { q.result.onversionchange = () => { q.result.close(); dbp = null; }; res(q.result); };
    q.onerror = () => { dbp = null; rej(q.error); };
  }));
}
type Store = 'docs' | 'blobs' | 'meta';
const wrap = <T>(q: IDBRequest<T>) => new Promise<T>((res, rej) => { q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
export async function get<T>(s: Store, k: string): Promise<T | undefined> { return wrap((await open()).transaction(s).objectStore(s).get(k)); }
export async function all<T>(s: Store): Promise<[string, T][]> {
  const o = (await open()).transaction(s).objectStore(s);
  const [k, v] = await Promise.all([wrap(o.getAllKeys()), wrap(o.getAll())]);
  return k.map((x, i) => [String(x), v[i] as T]);
}
export async function put(s: Store, entries: [string, unknown][]) {
  const t = (await open()).transaction(s, 'readwrite'), o = t.objectStore(s);
  for (const [k, v] of entries) v === undefined ? o.delete(k) : o.put(v, k);
  return new Promise<void>((res, rej) => { t.oncomplete = () => res(); t.onerror = t.onabort = () => rej(t.error); });
}
export async function wipe() {
  const db = await open(), t = db.transaction(['docs', 'blobs', 'meta'], 'readwrite');
  for (const s of ['docs', 'blobs', 'meta']) t.objectStore(s).clear();
  return new Promise<void>((res, rej) => { t.oncomplete = () => res(); t.onerror = () => rej(t.error); });
}
