<script lang="ts">
  import Icon from '../lib/Icon.svelte'; import { mottoIdx } from './registry'; import { time } from '../lib/runtime.svelte'; import { dayNo, isoWeek } from '../lib/util'; let { w } = $props();
  const kw = $derived.by(() => { void dayNo(new Date(time.now)); return isoWeek(new Date(time.now)); }), i = $derived.by(() => { void kw; return mottoIdx(w.data); });
</script>
<div class="mo" style:--fs={w.data.fs}><div class="mo-h"><Icon n="quote" /> {w.data.title || 'Motto der Woche'} · KW {kw}</div><div class="mo-t">{#if i < 0}<i style="opacity:.55">Sprüche in den Einstellungen eintragen</i>{:else}{w.data.items[i]}{/if}</div></div>
