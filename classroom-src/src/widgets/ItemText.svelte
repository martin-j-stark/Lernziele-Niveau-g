<script lang="ts">
  import Icon from '../lib/Icon.svelte'; import type { Parsed } from '../lib/items'; import { TOOLS } from './registry';
  let { p }: { p: Parsed } = $props(); const T = $derived(p.tool ? TOOLS[p.tool] : null);
</script>
{#if p.url}<a class="ag-t ag-a" href={p.url} target="_blank" rel="noopener">{p.text} <span class="ag-lk"><Icon n="external-link" /></span></a>
{:else}<span class="ag-t">{p.text}{#if p.slide}&nbsp;<span class="ag-lk"><Icon n="presentation" /> Slide {p.slide}</span>{/if}{#if T}&nbsp;<span class="ag-lk"><Icon n={T.lc} /> {T.label}</span>{/if}</span>{/if}
