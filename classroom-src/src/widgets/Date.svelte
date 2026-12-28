<script lang="ts">
  import { time } from '../lib/runtime.svelte'; import { isoWeek } from '../lib/util';
  let { w } = $props();
  const day = $derived(new Date(time.now - time.skew).toDateString()), d = $derived(new Date(day));
</script>
<div class="dt"><div class="dt-w">{d.toLocaleDateString('de-CH', { weekday: 'long' })}</div><div class="dt-d">{d.toLocaleDateString('de-CH', { day: 'numeric', month: 'long', year: 'numeric' })}</div><div class="dt-k">{w.data.kw ? 'KW ' + isoWeek(d) : ''}</div></div>
