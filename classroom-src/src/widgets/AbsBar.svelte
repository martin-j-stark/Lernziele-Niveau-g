<script lang="ts">
  import type { SchoolClass } from '../lib/types'; import { A, absentOf } from '../lib/agenda.svelte'; import { openAbsences } from '../ui/dialogs';
  let { c }: { c: SchoolClass } = $props(); const ab = $derived(absentOf(c));
</script>
<button class={['abs-bar', { none: !ab.length }]} title={'Anwesenheit heute anpassen' + (A.abs.stand ? ' · KLAPP-Stand: ' + A.abs.stand : '')} onclick={() => openAbsences(c)}>🟢 {ab.length ? 'Abwesend: ' + ab.join(', ') : 'Alle anwesend'}</button>
