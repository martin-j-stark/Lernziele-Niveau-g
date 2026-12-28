<script lang="ts">
  import { rt } from '../lib/runtime.svelte'; import { spinner } from '../lib/spin.svelte'; import { clamp, rand } from '../lib/util';
  let { w } = $props(); const r = rt(w.id), n = $derived(clamp(+w.data.n || 1, 1, 6)), sp = spinner(() => r.spin), S6 = [1, 2, 3, 4, 5, 6];
  const PIPS: Record<number, number[][]> = { 1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[28, 28], [50, 50], [72, 72]], 4: [[28, 28], [72, 28], [28, 72], [72, 72]], 5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]], 6: [[28, 25], [72, 25], [28, 50], [72, 50], [28, 75], [72, 75]] };
  const vals = $derived(S6.slice(0, n).map((_, i) => (sp.on ? sp.pick(S6, i) : (r.vals?.[i] ?? 6)))), size = $derived(`min(60cqh,${Math.floor(84 / n)}cqw)`);
  const roll = () => { if (!sp.on) { r.vals = Array.from({ length: n }, () => 1 + rand(6)); r.spin = Date.now() + 700; } };
</script>
<button class={['dc', { roll: sp.on }]} title="Tippen zum Würfeln" onclick={roll}><div class="dc-row">{#each vals as v}<svg class="die" viewBox="0 0 100 100" style:width={size} style:height={size}><rect x="4" y="4" width="92" height="92" rx="18" />{#each PIPS[v] as [x, y]}<circle cx={x} cy={y} r="9" />{/each}</svg>{/each}</div>{#if n > 1}<div class="dc-sum">Summe: {vals.reduce((a, b) => a + b, 0)}</div>{/if}</button>
