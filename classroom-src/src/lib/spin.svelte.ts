/** Kurze Auslose-Animation: läuft auf Gerät und Leinwand gleichzeitig, das Ergebnis steht von Anfang an fest. */
export function spinner(until: () => number | undefined) {
  let n = $state(0), on = $state(false);
  $effect(() => { const u = until() ?? 0; if (u <= Date.now()) { on = false; return; } on = true; const t = setInterval(() => { n = Math.random(); if (Date.now() >= u) { on = false; clearInterval(t); } }, 65); return () => clearInterval(t); });
  return { get on() { return on; }, pick<T>(l: T[], i = 0): T { return l[Math.floor(((n * (i * 7.3 + 1)) % 1) * l.length)]; } };
}
