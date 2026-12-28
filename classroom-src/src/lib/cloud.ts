/** Verbindung zu Supabase. Wird erst nach dem ersten Bild geladen, damit der Start schnell ist. */
import { createClient, type SupabaseClient, type RealtimeChannel } from '@supabase/supabase-js';

const CFG = (window as any).CS_CFG as { url: string; key: string };
const make = (window as any).__sbMock ? (window as any).__sbMock : () => createClient(CFG.url, CFG.key, { auth: { storageKey: 'cs-web-auth', persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
export const sb: SupabaseClient = make();

export class CloudError extends Error { constructor(public code: string, msg?: string) { super(msg ?? code); } }
export async function rpc<T = any>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  let r;
  try { r = await sb.rpc(fn, args); } catch { throw new CloudError('netz', 'Keine Verbindung zum Server'); }
  if (r.error) {
    const m = r.error.message || 'Fehler';
    if (/fetch|network|load failed/i.test(m)) throw new CloudError('netz', 'Keine Verbindung zum Server');
    throw new CloudError(/jwt|not authenticated|permission denied/i.test(m) ? 'anmelden' : m, m);
  }
  return r.data as T;
}
export async function probe(url: string) { try { const { data, error } = await sb.functions.invoke('cs-embed', { body: { url } }); return error ? null : data; } catch { return null; } }
export async function session(): Promise<{ email: string } | null> { const { data } = await sb.auth.getSession(); return data.session ? { email: data.session.user.email ?? '' } : null; }
export async function signIn(email: string, password: string): Promise<string | null> {
  const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
  return !error ? null : /invalid/i.test(error.message) ? 'E-Mail oder Passwort stimmt nicht.' : 'Anmelden hat nicht geklappt: ' + error.message;
}
export const signOut = () => sb.auth.signOut();
export function channel(uid: string, on: (event: string, payload: any) => void, status: (ok: boolean) => void): RealtimeChannel {
  const c = sb.channel('cs2:' + uid, { config: { private: true, broadcast: { self: false, ack: false } } });
  c.on('broadcast', { event: '*' }, (p: any) => on(p.event, p.payload)).subscribe((s: string) => status(s === 'SUBSCRIBED'));
  return c;
}
