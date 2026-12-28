<script lang="ts">
  /** Rahmen eines Werkzeugs: verschieben, Grösse ändern, Einstellungen. Der Inhalt bleibt dabei immer bestehen. */
  import Icon from '../lib/Icon.svelte'; import type { Widget } from '../lib/types'; import { TOOLS } from '../widgets/registry'; import { leftOf, rt } from '../lib/runtime.svelte'; import { ui } from '../lib/ui.svelte'; import { visible } from '../lib/model.svelte'; import { removeWidget, select } from '../lib/actions'; import { widgetSettings } from './dialogs'; import { clamp, r1, report } from '../lib/util';
  let { w, guide }: { w: Widget; guide: (v: number | null, h: number | null) => void } = $props(); const r = rt(w.id); let el: HTMLElement; let drag = $state(false);
  const t = $derived(TOOLS[w.type]), Comp = $derived(t?.comp), dur = $derived(w.type === 'timer' ? w.data.dur : 0), left = $derived(dur ? leftOf(r, dur) : 0);
  const near = (vals: number[], T: number[], thr: number) => { let b: { d: number; t: number } | null = null; for (const v of vals) for (const x of T) { const d = x - v; if (Math.abs(d) <= thr && (!b || Math.abs(d) < Math.abs(b.d))) b = { d, t: x }; } return b; };
  function grab(e: PointerEvent, mode: 'move' | 'size') {
    e.preventDefault(); e.stopPropagation(); select(w); drag = ui.dragging = true; const st = el.parentElement!.getBoundingClientRect(), o = { x: w.x, y: w.y, w: w.w, h: w.h }, sx = e.clientX, sy = e.clientY, TX = [0, 50, 100], TY = [0, 50, 100];
    for (const q of visible()) if (q.id !== w.id) { TX.push(q.x, q.x + q.w / 2, q.x + q.w); TY.push(q.y, q.y + q.h / 2, q.y + q.h); }
    const mv = (ev: PointerEvent) => {
      const dx = ((ev.clientX - sx) / st.width) * 100, dy = ((ev.clientY - sy) / st.height) * 100, tx = 700 / st.width, ty = 700 / st.height; let bx, by;
      if (mode === 'move') { let x = clamp(o.x + dx, 6 - o.w, 94), y = clamp(o.y + dy, -2, 94); if (!ev.altKey) { bx = near([x, x + w.w / 2, x + w.w], TX, tx); by = near([y, y + w.h / 2, y + w.h], TY, ty); } w.x = x + (bx?.d ?? 0); w.y = y + (by?.d ?? 0); }
      else { let a = clamp(o.w + dx, 5, 100), b = clamp(o.h + dy, 5, 100); if (!ev.altKey) { bx = near([w.x + a], TX, tx); by = near([w.y + b], TY, ty); } w.w = a + (bx?.d ?? 0); w.h = b + (by?.d ?? 0); }
      guide(bx?.t ?? null, by?.t ?? null);
    };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); drag = ui.dragging = false; guide(null, null); w.x = r1(w.x); w.y = r1(w.y); w.w = r1(w.w); w.h = r1(w.h); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
</script>
{#if t}<section class={[`w ${!w.style || w.style === 'kn' ? 'card kn' : w.style} t-${w.type}`, { sel: ui.sel === w.id, pulse: ui.pulse === w.id, dragging: drag }]} data-id={w.id} aria-label={t.label} {@attach (x) => { el = x as HTMLElement; }} style:left="{w.x}%" style:top="{w.y}%" style:width="{w.w}%" style:height="{w.h}%" style:z-index={w.z || 1} onpointerdowncapture={() => select(w)}>
  <div class={['wb', { running: r.running, alarm: w.type === 'timer' && r.done, low: !!dur && left > 0 && left < dur * 200 }]}>
    <svelte:boundary onerror={(e) => report(t.label, e)}><Comp {w} />{#snippet failed(_, reset)}<div class="msg">Dieses Werkzeug hat ein Problem.<br /><button class="wbtn" onclick={reset}>Neu laden</button></div>{/snippet}</svelte:boundary>
  </div>
  {#if !ui.board}<div class="wmove" title="Ziehen zum Verschieben, Doppelklick: Einstellungen" role="presentation" onpointerdown={(e) => grab(e, 'move')} ondblclick={() => widgetSettings(w)}><span></span></div>
    <button class="wgear wdel" title="Entfernen" aria-label="Entfernen" onclick={() => removeWidget(w)}><Icon n="x" /></button><button class="wgear" title="Einstellungen" aria-label="Einstellungen" onclick={() => widgetSettings(w)}><Icon n="settings" /></button><div class="rz" title="Grösse ändern" role="presentation" onpointerdown={(e) => grab(e, 'size')}></div>{/if}
</section>{/if}
