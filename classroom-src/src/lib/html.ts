/** Lässt in Textfeldern nur einfache Formatierungen zu (Schutz bei fremden Backups). */
const OK = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'S', 'BR', 'DIV', 'P', 'SPAN', 'UL', 'OL', 'LI', 'H1', 'H2', 'H3', 'SUB', 'SUP', 'FONT', 'MARK']), DROP = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'TEMPLATE', 'SVG', 'MATH']);
const CSS = /^(color|background-color|font-weight|font-style|text-decoration(-line)?|text-align|font-size)$/;
export function cleanHtml(h: string): string {
  if (!/[<&]/.test(h ?? '')) return h ?? '';
  const d = new DOMParser().parseFromString(h, 'text/html');
  const walk = (n: Element) => { for (const c of [...n.children]) { if (DROP.has(c.tagName.toUpperCase())) { c.remove(); continue; } walk(c); if (!OK.has(c.tagName)) { c.replaceWith(...c.childNodes); continue; } const st = (c as HTMLElement).style, keep = [...st].filter((k) => CSS.test(k) && !/url|expression/i.test(st.getPropertyValue(k))).map((k) => `${k}:${st.getPropertyValue(k)}`).join(';'), col = c.getAttribute('color'); for (const a of [...c.attributes]) c.removeAttribute(a.name); if (keep) c.setAttribute('style', keep); if (col) c.setAttribute('color', col); } };
  walk(d.body); return d.body.innerHTML;
}
