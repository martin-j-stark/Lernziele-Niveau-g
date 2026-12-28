<script lang="ts">
  import Icon from '../lib/Icon.svelte'; import { closeModal, toast } from '../lib/ui.svelte'; import { lessonClass, visible } from '../lib/model.svelte'; import { KINDS, listActs, listRooms, type LiveAct, type LiveRoom } from '../lib/live.svelte'; import { LIVE_URL } from '../lib/weburl';
  let { id }: { id: string } = $props(); const w = $derived(visible().find((x) => x.id === id)); let rooms = $state<LiveRoom[]>([]), rid = $state(''), acts = $state<LiveAct[] | null>(null), err = $state('');
  const load = async (r: string) => { rid = r; acts = null; try { acts = r ? await listActs(r) : []; } catch (e) { err = (e as Error).message; } };
  listRooms().then((l) => { rooms = l; const c = lessonClass(); void load((l.find((r) => r.id === w?.data.room) ?? l.find((r) => r.id === c?.liveRoom) ?? l.find((r) => r.title === c?.name) ?? l[0])?.id ?? ''); }).catch((e) => (err = e.message));
  const take = (a: LiveAct) => { if (!w) return; const r = rooms.find((x) => x.id === rid)!; Object.assign(w.data, { room: r.id, code: r.code, act: a.id, kind: a.type, qr: false }); closeModal(); toast(`«${a.title}» eingesetzt`); };
</script>
{#if err}<p class="note-p">{err}</p>{:else}
  <div class="form"><label class="fld"><span>Raum</span><select value={rid} onchange={(e) => load(e.currentTarget.value)}>{#each rooms as r}<option value={r.id}>{r.title} · {r.code}</option>{:else}<option value="">Noch kein Raum</option>{/each}</select></label></div>
  {#if acts === null}<p class="note-p">Lädt …</p>{:else}{#each acts as a}<div class="hist"><Icon n={KINDS[a.type]?.lc ?? 'star'} /><div><b>{a.title}</b><small>{KINDS[a.type]?.n}{a.hidden ? ' · versteckt' : ''}</small></div><button class="btn" onclick={() => take(a)}>Einsetzen</button></div>{:else}<p class="note-p">In diesem Raum gibt es noch keine Aktivität.</p>{/each}{/if}
  <p class="note-p" style="margin-top:12px"><a href={LIVE_URL + '#lehrer'} target="_blank" rel="noopener">Alle Räume in LL Live verwalten ↗</a></p>{/if}
