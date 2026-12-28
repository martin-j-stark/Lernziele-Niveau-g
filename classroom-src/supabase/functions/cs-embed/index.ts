/** Prüft für das Werkzeug «Webseite», ob sich eine Seite einbetten lässt. Liest nur Kopfzeilen, gibt keine Inhalte weiter. Nur für Lehrpersonen. */
import { mayFrame, okUrl, publicIp } from './frame.ts';

const HOME = 'https://martin-j-stark.github.io';
const head = { 'Access-Control-Allow-Origin': HOME, 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Content-Type': 'application/json', Vary: 'Origin' };
const out = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: head });

async function isTeacher(req: Request): Promise<boolean> {
  const auth = req.headers.get('authorization') ?? '', apikey = req.headers.get('apikey') ?? '';
  const r = await fetch(Deno.env.get('SUPABASE_URL') + '/rest/v1/rpc/live_teacher', { method: 'POST', headers: { authorization: auth, apikey, 'content-type': 'application/json' }, body: JSON.stringify({ p_room: null, p_op: 'rooms', p: {} }) });
  await r.body?.cancel(); return r.ok;
}
async function publicHost(h: string): Promise<boolean> {
  const l = (await Promise.all((['A', 'AAAA'] as const).map((t) => Deno.resolveDns(h, t).catch(() => [] as string[])))).flat();
  return l.length > 0 && l.every(publicIp);
}
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: head });
  try {
    if (req.method !== 'POST' || !(await isTeacher(req))) return out({ error: 'recht' }, 403);
    let u = okUrl(String((await req.json()).url ?? '').slice(0, 2000)); const end = AbortSignal.timeout(8000);
    for (let n = 0; n < 6; n++) {
      if (!u || !(await publicHost(u.hostname))) return out({ ok: null, why: 'adresse' });
      const r = await fetch(u, { redirect: 'manual', signal: end, headers: { 'user-agent': 'Mozilla/5.0 (compatible; MeinClassroom/3.0)', accept: 'text/html,*/*;q=0.8', 'accept-language': 'de-CH,de;q=0.9' } });
      await r.body?.cancel(); const loc = r.headers.get('location');
      if (r.status >= 300 && r.status < 400 && loc) { u = okUrl(new URL(loc, u).href); continue; }
      if (r.status >= 400) return out({ ok: null, status: r.status, url: u.href });
      return out({ ok: mayFrame(r.headers.get('x-frame-options'), r.headers.get('content-security-policy'), HOME), status: r.status, url: u.href });
    }
    return out({ ok: null, why: 'umleitung' });
  } catch { return out({ ok: null, why: 'netz' }); }
});
