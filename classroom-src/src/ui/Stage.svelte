<script lang="ts">
  import { S, here, lesson, slide } from '../lib/model.svelte'; import { ui } from '../lib/ui.svelte'; import { bgCss, isDark, stageBg } from '../lib/backgrounds'; import Frame from './Frame.svelte'; import Presenter from './Presenter.svelte';
  let W = $state(800), H = $state(450), v = $state<number | null>(null), h = $state<number | null>(null);
  const L = $derived(lesson()), s = $derived(slide()), bg = $derived(stageBg(s?.bg)), css = $derived(bgCss(bg)), dark = $derived(isDark(bg)), full = $derived(ui.present || ui.board);
  const box = $derived.by(() => { const pd = full ? 0 : 56, aw = W - pd - (ui.presenter && !full ? 330 : 0), ah = H - pd; if (full && ui.fill) return { w: aw, h: ah, u: Math.min(aw / 1280, ah / 720) }; const w = Math.max(200, Math.min(aw, (ah * 16) / 9)); return { w, h: (w * 9) / 16, u: w / 1280 }; });
  const guide = (a: number | null, b: number | null) => { v = a; h = b; }, f = $derived(here()), widgets = $derived(L && s ? [...S.globalWidgets, ...L.widgets, ...s.widgets] : []);
</script>
<div class="stage-wrap" role="presentation" onpointerdowncapture={() => (ui.group = '')} bind:clientWidth={W} bind:clientHeight={H} style:background={full && L ? css : ''}>
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class={['stage', { 'bg-photo': dark, 'bg-light': !dark, noptr: ui.dragging }]} style:width="{box.w}px" style:height="{box.h}px" style:--u={box.u} style:background={L ? css : '#fff'} onpointerdown={(e) => { if (e.target === e.currentTarget) ui.sel = ''; }}>
    {#if !L}<div class="empty"><div><b>Willkommen!</b>Wähle links eine Lektion oder lege ein Fach an.</div></div>
    {:else}{#each widgets as w (w.id)}<Frame {w} {guide} />{/each}
      {#if !full && !widgets.some((w) => !S.globalWidgets.includes(w)) && s?.bg.type !== 'image'}<div class="hint"><div class="hint-h">Leere Slide.</div><div class="hint-s">Füge unten Werkzeuge hinzu – oder importiere Folien-Bilder.</div></div>{/if}
      {#if v !== null}<div class="snap-l v" style:left="{v}%"></div>{/if}{#if h !== null}<div class="snap-l hz" style:top="{h}%"></div>{/if}{/if}
  </div>
  {#if ui.presenter && !full && f}<Presenter />{/if}
</div>
