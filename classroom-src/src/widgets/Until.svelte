<script lang="ts">
  import Icon from '../lib/Icon.svelte'; import { time } from '../lib/runtime.svelte'; import { fmtTime } from '../lib/util';
  let { w } = $props();
  const s = $derived.by(() => { const n = time.now - time.skew, [h, m] = (w.data.time || '00:00').split(':').map(Number), t = new Date(n); t.setHours(h || 0, m || 0, 0, 0); return Math.ceil((+t - n) / 1000); });
</script>
<div class="un"><div class="un-time">{#if s > 0}{fmtTime(s)}{:else}<Icon n="circle-check" />{/if}</div><div class="un-label">{s > 0 ? 'noch ' + (w.data.label || '') : `Zeit ist um (${w.data.time})`}</div></div>
