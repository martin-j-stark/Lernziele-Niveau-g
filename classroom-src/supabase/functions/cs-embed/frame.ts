/** Liest aus den Antwort-Kopfzeilen, ob eine Seite sich auf `origin` einbetten lässt (wie es der Browser entscheidet). */
export function mayFrame(xfo: string | null, csp: string | null, origin: string): boolean {
  const me = new URL(origin), lists = (csp ?? '').split(',').map((p) => /(?:^|;)\s*frame-ancestors\s+([^;]*)/i.exec(p)?.[1]).filter((x): x is string => x !== undefined);
  if (lists.length) return lists.every((l) => l.trim().split(/\s+/).some((s) => allows(s, me)));
  const x = (xfo ?? '').toLowerCase().split(',').map((v) => v.trim()); return !x.includes('deny') && !x.includes('sameorigin');
}
function allows(s: string, me: URL): boolean {
  s = s.toLowerCase(); if (s === '*' || s === me.protocol) return true; if (s.startsWith("'")) return false;
  const m = /^(?:([a-z][a-z0-9+.-]*):\/\/)?(\*\.)?([^/:*]+)(?::(\d+|\*))?(?:\/.*)?$/.exec(s); if (!m) return false;
  if (m[1] && m[1] + ':' !== me.protocol && !(m[1] === 'http' && me.protocol === 'https:')) return false;
  if (m[4] && m[4] !== '*' && m[4] !== (me.port || (me.protocol === 'https:' ? '443' : '80'))) return false;
  return m[2] ? me.hostname.endsWith('.' + m[3]) : me.hostname === m[3];
}
/** Nur öffentliche Adressen: keine internen Netze, keine lokalen Rechner. */
export function publicIp(ip: string): boolean {
  if (ip.includes(':')) return /^[23][0-9a-f]{3}:/i.test(ip) && !/^(2001:0?:|2001:db8:|2002:)/i.test(ip);
  const p = ip.split('.').map(Number); if (p.length !== 4 || p.some((n) => !(n >= 0 && n <= 255))) return false; const [a, b, c] = p;
  return !(a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 192 && b === 0 && (c === 0 || c === 2)) || (a === 198 && (b === 18 || b === 19)));
}
/** Erlaubte Zieladresse: https, Standardport, richtiger Name statt IP, keine Zugangsdaten. */
export function okUrl(s: string): URL | null {
  try { const u = new URL(s); return u.protocol === 'https:' && !u.port && !u.username && !u.password && /^([a-z0-9_-]+\.)+[a-z][a-z0-9-]*$/i.test(u.hostname) && !/\.(local|internal|localhost|lan|home|arpa)$/i.test(u.hostname) ? u : null; } catch { return null; }
}
