import { describe, expect, it, vi } from 'vitest';
import { mayFrame, okUrl, publicIp } from '../supabase/functions/cs-embed/frame';
vi.stubGlobal('window', {}); vi.stubGlobal('location', new URL('https://martin-j-stark.github.io/x/classroom/'));
const { locked, webUrl } = await import('../src/lib/weburl');

describe('Webseite einbetten', () => {
  const t: [string, string][] = [
    ['<iframe width="5" src="https://a.ch/x?a=1&amp;b=2"></iframe>', 'https://a.ch/x?a=1&b=2'], ['http://example.ch/a', 'https://example.ch/a'], ['www.srf.ch/news', 'https://www.srf.ch/news'],
    ['https://www.youtube.com/watch?app=desktop&v=abcDEF12345&t=1m5s', 'https://www.youtube-nocookie.com/embed/abcDEF12345?start=65'], ['https://youtu.be/abcDEF12345?si=xx&t=30', 'https://www.youtube-nocookie.com/embed/abcDEF12345?start=30'],
    ['https://docs.google.com/document/d/1AbC_d/edit?usp=sharing', 'https://docs.google.com/document/d/1AbC_d/preview'], ['https://docs.google.com/forms/d/e/1Fa-x/viewform?usp=sf_link', 'https://docs.google.com/forms/d/e/1Fa-x/viewform?embedded=true'],
    ['https://www.google.com/maps/place/S%C3%A4ntis/@47.249,9.343,14z/data=x', 'https://www.google.com/maps?q=S%C3%A4ntis&ll=47.249,9.343&z=14&output=embed'], ['https://map.geo.admin.ch/#/map?lang=de&z=8', 'https://map.geo.admin.ch/#/embed?lang=de&z=8'],
    ['https://phet.colorado.edu/de/simulations/density', 'https://phet.colorado.edu/sims/html/density/latest/density_all.html?locale=de'], ['https://learningapps.org/123456', 'https://learningapps.org/watch?app=123456'], ['https://padlet.com/stark/meine-wand-ab12cd34ef56', 'https://padlet.com/embed/ab12cd34ef56'],
    ['https://www.srf.ch/play/tv/x/video/y?urn=urn:srf:video:1-2', 'https://www.srf.ch/play/embed?urn=urn:srf:video:1-2'], ['javascript:alert(1)', ''], ['', '']
  ];
  it.each(t)('%s', (a, b) => expect(webUrl(a)).toBe(b));
  it('kennt gesperrte Seiten', () => { for (const x of ['google.ch', 'https://www.google.com/search?q=a', 'https://github.com/a', 'https://www.x.com/a']) expect(locked(webUrl(x)), x).toBe(true); for (const x of ['https://www.google.com/maps/place/S%C3%A4ntis/', 'https://docs.google.com/document/d/1AbC_d/edit', 'https://phex.com/a', 'https://martin-j-stark.github.io/x/', 'https://de.wikipedia.org/wiki/S']) expect(locked(webUrl(x)), x).toBe(false); });
  const me = 'https://martin-j-stark.github.io';
  it('liest Sperren wie der Browser', () => {
    expect(mayFrame(null, null, me)).toBe(true); expect(mayFrame('SAMEORIGIN', null, me)).toBe(false); expect(mayFrame('DENY', 'frame-ancestors *', me)).toBe(true);
    expect(mayFrame(null, "default-src 'self'; frame-ancestors 'self' https://*.github.io", me)).toBe(true); expect(mayFrame(null, "frame-ancestors 'none'", me)).toBe(false); expect(mayFrame(null, 'frame-ancestors *, frame-ancestors https://a.ch', me)).toBe(false);
  });
  it('lässt nur öffentliche Adressen zu', () => {
    for (const x of ['10.0.0.1', '127.0.0.1', '169.254.169.254', '192.168.1.1', '172.20.0.1', '::1', 'fd00::1', '::ffff:10.0.0.1']) expect(publicIp(x)).toBe(false); expect(publicIp('185.199.108.153')).toBe(true); expect(publicIp('2a00:1450:400a::1')).toBe(true);
    for (const x of ['http://a.ch', 'https://127.0.0.1/', 'https://localhost/', 'https://a.ch:8443/', 'https://u:p@a.ch/', 'https://x.internal/']) expect(okUrl(x)).toBe(null); expect(okUrl('https://a.ch/x')?.href).toBe('https://a.ch/x');
  });
});
