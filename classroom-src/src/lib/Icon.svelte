<script lang="ts">
  import { ICONS } from './icons';
  let { n, cls = '' }: { n: string; cls?: string } = $props();
  const nodes = $derived(ICONS[n] ?? ICONS.star);
</script>
<svg class="lucide {cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{#each nodes as [tag, a]}<svelte:element this={tag} {...a} />{/each}</svg>
