<script lang="ts">
  import { S } from '../lib/model.svelte'; import { addClass, remove } from '../lib/actions'; import { confirm } from './dialogs';
  const lines = (v: string) => v.split('\n').map((s) => s.trim()).filter(Boolean);
</script>
<p class="note-p" style="margin-bottom:10px">Ein Name pro Zeile. Datenschutz: nur Vornamen verwenden. Bei gleichen Vornamen hilft der erste Buchstabe des Nachnamens («Mia S.»).</p>
{#each S.classes as c (c.id)}<div class="cls-item"><div class="r"><input type="text" bind:value={c.name} aria-label="Klassenname" /><button class="btn danger" onclick={async () => { if (await confirm(`Klasse «${c.name}» löschen?`)) remove(S.classes, c, 'Klasse'); }}>Löschen</button></div><textarea placeholder={'Anna\nBen\nChiara …'} value={c.students.join('\n')} oninput={(e) => { const v = lines(e.currentTarget.value); if (v.join('\n') !== c.students.join('\n')) c.students = v; }} onblur={(e) => (e.currentTarget.value = c.students.join('\n'))}></textarea><small class="note-p">{c.students.length} Lernende{new Set(c.students).size < c.students.length ? ' · ⚠️ Ein Name kommt doppelt vor' : ''}</small></div>{/each}
<button class="btn pri" onclick={addClass}>+ Klasse</button>
