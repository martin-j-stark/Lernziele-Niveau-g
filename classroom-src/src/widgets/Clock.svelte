<script lang="ts">
  import { time } from '../lib/runtime.svelte'; import { pad } from '../lib/util';
  let { w } = $props();
  const d = $derived(new Date(Math.floor((time.now - time.skew) / 1000) * 1000)), s = $derived(d.getSeconds()), m = $derived(d.getMinutes() + s / 60), h = $derived((d.getHours() % 12) + m / 60);
</script>
{#if w.data.mode === 'analog'}
  <svg class="analog" viewBox="0 0 100 100"><circle class="face" cx="50" cy="50" r="47" />
    {#each { length: 60 } as _, i}<line class={['tk', { b: i % 5 === 0 }]} x1="50" y1={i % 5 ? 8.5 : 7} x2="50" y2={i % 5 ? 11 : 14} transform="rotate({i * 6} 50 50)" />{/each}
    <line class="hh" x1="50" y1="54" x2="50" y2="27" transform="rotate({h * 30} 50 50)" /><line class="mh" x1="50" y1="56" x2="50" y2="15" transform="rotate({m * 6} 50 50)" /><line class="sh" x1="50" y1="60" x2="50" y2="12" transform="rotate({s * 6} 50 50)" /><circle cx="50" cy="50" r="3" fill="#e03131" /></svg>
{:else}<div class={['digi', { s: w.data.sec }]}><span class="t">{pad(d.getHours())}:{pad(d.getMinutes())}</span><span class="s">{w.data.sec ? ':' + pad(s) : ''}</span></div>{/if}
