<script lang="ts">
  import Icon from '../lib/Icon.svelte'; import { WORK } from './registry'; let { w } = $props(); const m = $derived(WORK[w.data.mode] ?? WORK.still);
  const next = () => { const k = Object.keys(WORK); w.data.mode = k[(k.indexOf(w.data.mode) + 1) % k.length]; };
</script>
<button class="wk" style:background="linear-gradient(135deg,{m.c},{m.c2})" title="Tippen zum Wechseln" onclick={next}><div class="wk-e"><Icon n={m.lc} /></div><div class="wk-l">{m.l}</div></button>
