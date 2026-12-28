<script lang="ts">
  /** Zeigt den Dialog von LL Live (Neu, Bearbeiten, Personen) in einem Fenster des Classrooms. */
  import { onMount } from 'svelte'; import { closeModal } from '../lib/ui.svelte'; import { visible, lessonClass } from '../lib/model.svelte'; import { frameUrl, listen, roomFor } from '../lib/live.svelte';
  let { id, mode = 'neu', done }: { id: string; mode?: string; done?: () => void } = $props(); let frame = $state<HTMLIFrameElement>(), src = $state(''), err = $state(''), room: any = null; const w = $derived(visible().find((x) => x.id === id));
  onMount(() => {
    (async () => { try { if (mode !== 'neu') { src = frameUrl(w!.data.room, w!.data.act, mode); return; } room = await roomFor(lessonClass()); src = frameUrl(room.id, 'neu', w!.data.kind); } catch (e) { err = (e as Error).message; } })();
    return listen(() => frame, (m) => { if (m.k === 'saved' && w && mode === 'neu') Object.assign(w.data, { room: room.id, code: room.code, act: m.id, kind: m.type }); if (m.k === 'saved') done?.(); if (m.k === 'close') closeModal(); });
  });
</script>
{#if err}<p class="note-p">{err}</p>{:else if src}<iframe class="lv-ed" bind:this={frame} {src} title="LL Live"></iframe>{:else}<p class="note-p">Raum wird geöffnet …</p>{/if}
