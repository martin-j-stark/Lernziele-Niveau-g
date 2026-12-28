/** Vergrössert die Schrift eines Elements, bis der Kasten voll ist (höchstens bis max em). */
export const fit = (cur: { min: number; max: number; dep?: unknown }) => (el: HTMLElement) => {
  const box = el.closest('.wb') as HTMLElement; let raf = 0;
  const run = () => { raf = 0; if (!el.isConnected) return; const outer = el.parentElement!; let lo = cur.min, hi = cur.max; const ok = (f: number) => { el.style.fontSize = f + 'em'; return outer.scrollHeight <= box.clientHeight + 1 && el.scrollHeight <= el.clientHeight + 6; }; if (ok(hi)) return; for (let i = 0; i < 6; i++) { const m = (lo + hi) / 2; ok(m) ? (lo = m) : (hi = m); } el.style.fontSize = lo + 'em'; };
  const plan = () => { raf ||= requestAnimationFrame(run); }, ro = new ResizeObserver(plan); ro.observe(box); plan();
  return () => { ro.disconnect(); cancelAnimationFrame(raf); };
};
