<script lang="ts">let { w } = $props();</script>
<div class="tl">{#each [['red', 'Rot'], ['yellow', 'Gelb'], ['green', 'Grün']] as [c, n]}<button class={[`tl-l ${c}`, { on: w.data.state === c }]} aria-label={n} aria-pressed={w.data.state === c} onclick={() => (w.data.state = c)}></button>{/each}</div>
