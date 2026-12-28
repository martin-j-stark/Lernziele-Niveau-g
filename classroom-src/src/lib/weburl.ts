export const LIVE_URL = new URL((window as any).CS_CFG?.live ?? '../live/', location.href).href;
type Rule = [RegExp, (m: RegExpExecArray, u: URL) => string | null];
const yt = (id: string, u: URL) => { const t = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(u.searchParams.get('t') ?? u.searchParams.get('start') ?? ''), s = t ? +(t[1] ?? 0) * 3600 + +(t[2] ?? 0) * 60 + +(t[3] ?? 0) : 0; return `https://www.youtube-nocookie.com/embed/${id}${s ? '?start=' + s : ''}`; };
/** Bekannte Dienste: aus dem normalen Link wird die offizielle Einbett-Adresse. */
const RULES: Rule[] = [
  [/^(?:www\.|m\.|music\.)?youtube\.com\/watch/, (_, u) => (u.searchParams.get('v') ? yt(u.searchParams.get('v')!, u) : null)],
  [/^(?:www\.|m\.)?youtube\.com\/(?:shorts|live)\/([\w-]{6,})/, (m, u) => yt(m[1], u)],
  [/^youtu\.be\/([\w-]{6,})/, (m, u) => yt(m[1], u)],
  [/^(?:www\.|m\.)?youtube\.com\/playlist/, (_, u) => (u.searchParams.get('list') ? 'https://www.youtube-nocookie.com/embed/videoseries?list=' + u.searchParams.get('list') : null)],
  [/^(?:www\.)?vimeo\.com\/(\d+)(?:\/(\w+))?/, (m) => 'https://player.vimeo.com/video/' + m[1] + (m[2] ? '?h=' + m[2] : '')],
  [/^(?:www\.)?srf\.ch\/play\//, (_, u) => { const n = u.searchParams.get('urn'); return n ? 'https://www.srf.ch/play/embed?urn=' + n : null; }],
  [/^docs\.google\.com\/(document|spreadsheets|presentation)\/d\/(?!e\/)([\w-]+)/, (m) => `https://docs.google.com/${m[1]}/d/${m[2]}/${m[1] === 'presentation' ? 'embed' : 'preview'}`],
  [/^docs\.google\.com\/presentation\/d\/e\/([\w-]+)\/pub/, (m) => `https://docs.google.com/presentation/d/e/${m[1]}/embed`],
  [/^docs\.google\.com\/forms\/d\/(e\/)?([\w-]+)/, (m) => `https://docs.google.com/forms/d/${m[1] ?? ''}${m[2]}/viewform?embedded=true`],
  [/^drive\.google\.com\/file\/d\/([\w-]+)/, (m) => `https://drive.google.com/file/d/${m[1]}/preview`],
  [/^(?:www\.|maps\.)?google\.[a-z.]+\/maps\/(?:place|search)\/([^/]+)(?:\/@(-?[\d.]+),(-?[\d.]+),([\d.]+)z)?/, (m) => `https://www.google.com/maps?q=${m[1]}${m[2] ? `&ll=${m[2]},${m[3]}&z=${Math.round(+m[4])}` : ''}&output=embed`],
  [/^(?:www\.|maps\.)?google\.[a-z.]+\/maps\/@(-?[\d.]+),(-?[\d.]+),([\d.]+)z/, (m) => `https://www.google.com/maps?ll=${m[1]},${m[2]}&z=${Math.round(+m[3])}&output=embed`],
  [/^map\.geo\.admin\.ch\//, (_, u) => (/^#\/map\?/.test(u.hash) ? 'https://map.geo.admin.ch/' + u.hash.replace('#/map?', '#/embed?') : null)],
  [/^(?:www\.)?canva\.com\/design\/([\w-]+)\/([\w-]{8,})\/(?:view|watch|edit)/, (m) => `https://www.canva.com/design/${m[1]}/${m[2]}/view?embed`],
  [/^(?:www\.)?padlet\.com\/(?!embed\/)[\w.-]+\/(?:[\w%-]*-)?([a-z0-9]{10,})\/?$/, (m) => 'https://padlet.com/embed/' + m[1]],
  [/^(?:www\.)?desmos\.com\/(calculator|geometry|3d)\/(\w+)/, (m) => `https://www.desmos.com/${m[1]}/${m[2]}?embed`],
  [/^scratch\.mit\.edu\/projects\/(\d+)/, (m) => `https://scratch.mit.edu/projects/${m[1]}/embed`],
  [/^(?:www\.)?learningapps\.org\/(?:view|display\?v=|)(\w*\d\w*)$/, (m) => (/^\d+$/.test(m[1]) ? 'https://learningapps.org/watch?app=' + m[1] : 'https://learningapps.org/watch?v=' + m[1])],
  [/^phet\.colorado\.edu\/(?:([a-z]{2})(?:_[A-Z]{2})?\/)?simulations?\/(?!category|filter|browse)([a-z0-9-]+)\/?$/, (m) => `https://phet.colorado.edu/sims/html/${m[2]}/latest/${m[2]}_all.html?locale=${m[1] ?? 'de'}`],
  [/^forms\.(?:office|microsoft|cloud\.microsoft)(?:\.com)?\/.*responsepage\.aspx/i, (_, u) => { u.searchParams.set('embed', 'true'); return u.href; }],
  [/^(?:www\.)?ted\.com\/talks\/(\w+)/, (m) => 'https://embed.ted.com/talks/' + m[1]],
  [/^open\.spotify\.com\/(?:intl-\w+\/)?(track|album|playlist|episode|show)\/(\w+)/, (m) => `https://open.spotify.com/embed/${m[1]}/${m[2]}`]
];
/** Bereinigte Adresse, wie eingegeben: ohne Einbettcode, immer https. */
export function pageUrl(s: string): string {
  s = (s ?? '').trim(); const f = /<iframe[^>]*\ssrc\s*=\s*["']([^"']+)/i.exec(s); if (f) s = f[1].replace(/&amp;/g, '&').replace(/^\/\//, 'https://'); if (!s) return '';
  if (/^ll ?live$/i.test(s)) return LIVE_URL + '#lehrer'; if (/^\.\.?\//.test(s)) return s; if (!/^[a-z]+:/i.test(s)) s = 'https://' + s;
  return /^https?:\/\//i.test(s) ? s.replace(/^http:\/\/(?!localhost|127\.)/i, 'https://') : '';
}
/** Macht aus einer Eingabe eine einbettbare Adresse. */
export function webUrl(s: string): string {
  const p = pageUrl(s); if (!/^https:/i.test(p)) return p; let u: URL; try { u = new URL(p); } catch { return ''; }
  const k = u.host.toLowerCase() + u.pathname + u.search; for (const [re, f] of RULES) { const m = re.exec(k), r = m && f(m, u); if (r) return r; } return p;
}
/** Eigene Seiten und Videoplayer lassen sich sicher einbetten, alles andere wird geprüft. */
export const sure = (u: string) => !/^https:/i.test(u) || u.startsWith(location.origin + '/') || /^https:\/\/(www\.youtube-nocookie\.com|player\.vimeo\.com)\//.test(u);
/** Bekannte Seiten, die das Einbetten überall verbieten. */
const LOCKED = /^https:\/\/((www\.)?google\.[a-z.]+\/(?!maps\?.*output=embed)|(accounts|mail|classroom)\.google\.com\/|([\w-]+\.)?(facebook|instagram|twitter|x|linkedin|github|netflix|chatgpt|whatsapp)\.com\/|claude\.ai\/|(www\.)?youtube\.com\/)/i;
export const locked = (u: string) => LOCKED.test(u.replace(/^(https:\/\/[^/?#]+)$/, '$1/'));
export const hostOf = (u: string) => { try { return new URL(u, location.href).hostname.replace(/^www\./, ''); } catch { return u; } };
