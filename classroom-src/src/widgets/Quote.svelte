<script lang="ts">
  import Icon from '../lib/Icon.svelte'; import Head from './Head.svelte'; import { QUOTES, type Quote } from '../data/quotes'; import { quoteOfDay } from '../lib/quotes'; import { time } from '../lib/runtime.svelte'; import { dayNo, rand } from '../lib/util'; let { w } = $props();
  const own = $derived(String(w.data.own ?? '').split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((p) => p[0]).map((p) => ({ q: p[0], a: p[1] ?? '', c: 'own' }))), pool = $derived([...QUOTES.filter((x) => (w.data.cats ?? []).includes(x.c)), ...own] as Quote[]), day = $derived(dayNo(new Date(time.now)));
  const x = $derived(((w.data.mode === 'random' || w.data.day === day) && pool.find((q) => q.q === w.data.cur)) || quoteOfDay(pool, day));
  const next = () => { const o = pool.filter((q) => q.q !== x?.q); if (o.length) { w.data.cur = o[rand(o.length)].q; w.data.day = day; } };
</script>
<div class="qt" style:--fs={w.data.fs}><Head t="Zitat & Weisheit" n="scroll-text" c="#8e5cf7" /><div class="qt-t">{x?.q ?? 'Keine Zitate ausgewählt.'}</div>{#if x?.a}<div class="qt-a">{x.a}</div>{/if}<div class="qt-f"><button class="wbtn" onclick={next}><Icon n="shuffle" /> Anderes Zitat</button><span>{w.data.mode === 'daily' ? 'Zitat des Tages' : 'Zufall'}</span></div></div>
