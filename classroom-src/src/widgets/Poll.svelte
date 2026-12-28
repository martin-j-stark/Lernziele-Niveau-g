<script lang="ts">
  import Icon from '../lib/Icon.svelte'; let { w } = $props();
  const FACE: Record<string, string> = { laugh: '#34c759', smile: '#8bc34a', meh: '#ff9f0a', frown: '#ff3b30', 'thumbs-up': '#2f9e44', 'thumbs-down': '#e03131', star: '#f59f00', check: '#2f9e44', x: '#e03131' };
  const o = $derived(w.data.opts as { e: string; c: number }[]), tot = $derived(o.reduce((a, x) => a + x.c, 0)), max = $derived(Math.max(1, ...o.map((x) => x.c)));
</script>
<div class="pl" style:--fs={w.data.fs}><div class="pl-q">{w.data.q}</div>
  <div class="pl-opts">{#each o as x}<button class="pl-o" style:--pc={FACE[x.e] ?? '#3b5bdb'} aria-label={x.e} onclick={() => x.c++}><span class="pl-c">{w.data.hide ? '' : x.c}</span><span class="pl-bar"><i style:height="{w.data.hide ? 0 : (x.c / max) * 100}%"></i></span><span class="pl-e">{#if FACE[x.e]}<span style:color={FACE[x.e]}><Icon n={x.e} /></span>{:else}{x.e}{/if}</span></button>{/each}</div>
  <div class="pl-f"><span>{tot} Stimme{tot === 1 ? '' : 'n'}</span><button class="wbtn" onclick={() => (w.data.hide = !w.data.hide)}><Icon n={w.data.hide ? 'eye' : 'eye-off'} /> {w.data.hide ? 'Zeigen' : 'Verbergen'}</button><button class="wbtn" onclick={() => o.forEach((x) => (x.c = 0))}><Icon n="rotate-ccw" /> Neu</button></div></div>
