<script lang="ts">
  import { applyDocs } from '../lib/model.svelte'; import { closeModal, toast } from '../lib/ui.svelte'; import { app } from '../lib/app.svelte'; let { id }: { id: string } = $props();
  const list = $derived.by(() => app.rpc?.('cs2_hist', { p_id: id }) as Promise<{ r: number; t: string; v: any }[]> | undefined);
  const info = (v: any) => `${v.slides?.length ?? 0} Slide(s), ${(v.slides ?? []).reduce((a: number, s: any) => a + s.widgets.length, 0)} Werkzeuge`;
  const back = (v: any) => { applyDocs([[id, v]]); closeModal(); closeModal(); toast('Frühere Version wiederhergestellt. Der bisherige Stand bleibt ebenfalls erhalten.'); };
</script>
<p class="note-p">Der Server merkt sich pro Lektion bis zu 40 frühere Stände (höchstens alle 10 Minuten einen).</p>
{#if !list}<p class="note-p">Dafür braucht es eine Internetverbindung.</p>{:else}{#await list}<p class="note-p">Lädt …</p>{:then l}{#each l as h}<div class="hist"><div><b>{new Date(h.t).toLocaleString('de-CH', { dateStyle: 'medium', timeStyle: 'short' })}</b><small>{h.v.title} · {info(h.v)}</small></div><button class="btn" onclick={() => back(h.v)}>Wiederherstellen</button></div>{:else}<p class="note-p">Noch keine früheren Versionen.</p>{/each}{:catch e}<p class="note-p">Hat nicht geklappt: {e.message}</p>{/await}{/if}
