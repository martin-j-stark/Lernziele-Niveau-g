<script lang="ts">
  import { getClass } from '../lib/model.svelte'; import { A, absOf, isAbsent, presentOf, toggleAbsent } from '../lib/agenda.svelte'; let { id }: { id: string } = $props(); const c = $derived(getClass(id));
</script>
{#if c}<p class="note-p">Tippe auf einen Namen, um ihn nur für heute als anwesend oder abwesend zu markieren. Das gilt auf allen Geräten. {A.abs.stand ? `KLAPP-Stand: ${A.abs.stand}.` : 'Noch keine Absenzen aus KLAPP geladen.'}</p>
  <div class="abs-grid">{#each c.students as s}{const ab = $derived(isAbsent(c, s))}{const e = $derived(absOf(c, s))}<button class={['abs-chip', { ab }]} onclick={() => toggleAbsent(c, s)}><b>{ab ? '✗' : '✓'}</b> {s}{#if ab}<small>{e ? (e.t || 'Absenz') + (e.z ? ' ' + e.z : '') : 'von Hand'}</small>{/if}</button>{/each}</div>
  <p class="note-p">{c.students.length - presentOf(c).length} abwesend · {presentOf(c).length} anwesend</p>{/if}
