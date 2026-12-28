<script lang="ts">
  import { S, applyDocs, findLesson } from '../lib/model.svelte'; import { closeModal, toast } from '../lib/ui.svelte'; import { app } from '../lib/app.svelte'; import { goLesson } from '../lib/actions';
  const list = $derived.by(() => app.rpc?.('cs2_trash') as Promise<{ i: string; t: string; v: any }[]> | undefined);
  const back = (i: string, v: any) => { applyDocs([[i, v]]); closeModal(); goLesson(i.slice(2)); toast(`«${v.title}» ist wieder da`); };
</script>
{#if !list}<p class="note-p">Dafür braucht es eine Internetverbindung.</p>{:else}{#await list}<p class="note-p">Lädt …</p>{:then l}{#each l.filter((x) => S.subjects && !findLesson(x.i.slice(2))) as h}<div class="hist"><div><b>{h.v.title || 'Ohne Titel'}</b><small>gelöscht am {new Date(h.t).toLocaleDateString('de-CH')}</small></div><button class="btn" onclick={() => back(h.i, h.v)}>Wiederherstellen</button></div>{:else}<p class="note-p">Keine gelöschten Lektionen in den letzten 180 Tagen.</p>{/each}{:catch e}<p class="note-p">Hat nicht geklappt: {e.message}</p>{/await}{/if}
