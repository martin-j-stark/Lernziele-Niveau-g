<script lang="ts">
  import Icon from '../lib/Icon.svelte'; import QrSvg from './QrSvg.svelte'; import { KINDS, copyAct, frameUrl, joinUrl, listen, roomFor, setOpen, startAct } from '../lib/live.svelte'; import { S, lessonClass } from '../lib/model.svelte'; import { app } from '../lib/app.svelte'; import { room } from '../lib/room.svelte'; import { toast, ui } from '../lib/ui.svelte'; import { liveEditor, livePicker } from '../ui/dialogs'; import { onMount, untrack } from 'svelte';
  let { w } = $props(); let frame = $state<HTMLIFrameElement>(), st = $state<any>(null), busy = $state(false), n = $state(0), started = '';
  const d = $derived(w.data), k = $derived(KINDS[d.kind] ?? KINDS.poll), c = $derived(lessonClass()), edit = $derived(!ui.board && !ui.present), z = $derived(Math.max(0.4, (+d.zoom || 100) / 100));
  const owner = $derived(S.classes.find((x) => x.liveRoom && x.liveRoom === d.room)), foreign = $derived(!!d.act && !!c && !!owner && owner.id !== c.id), show = $derived(!ui.board && (ui.present || ui.presenter || (room.ctl && room.on)));
  onMount(() => listen(() => frame, (m) => { if (m.k === 'state') { st = m; if (m.code && m.code !== d.code && !ui.board) d.code = m.code; } }));
  $effect(() => { const key = d.act; if (!show) { started = ''; return; } if (key && st && !st.missing && app.rpc && started !== key) { started = key; if (st.hidden || !st.current) untrack(start); } });
  async function run(f: () => Promise<unknown>) { if (busy) return; busy = true; try { await f(); } catch (e) { toast((e as Error).message === 'weg' ? 'Diese Aktivität gibt es nicht mehr.' : 'Hat nicht geklappt: ' + (e as Error).message); } finally { busy = false; } }
  const start = () => run(async () => { await startAct(d.room, d.act, st?.hidden !== false); if (st) st = { ...st, hidden: false, current: true }; });
  const toggle = () => run(async () => { const o = !st.open; await setOpen(d.room, d.act, o); st = { ...st, open: o }; });
  const copy = () => run(async () => { const r = await roomFor(c), id = await copyAct(d.room, d.act, r.id); Object.assign(w.data, { room: r.id, code: r.code, act: id, qr: false }); st = null; toast(`Leere Kopie für «${r.title}» angelegt`); });
</script>
{#if !d.act}
  <div class="msg lv-new"><span class="lv-ic" style:background="linear-gradient(180deg,{k.tint[0]},{k.tint[1]})"><Icon n={k.lc} /></span><b>{k.n}</b>
    {#if ui.board}<div class="lv-sub">Wird vorbereitet …</div>{:else}<div class="lv-sub">{k.d}{c ? ` · Raum «${c.name}»` : ''}</div><div class="lv-row"><button class="wbtn pri" onclick={() => liveEditor(w.id)}><Icon n="plus" /> Erstellen</button><button class="wbtn" onclick={() => livePicker(w.id)}>Bestehende wählen</button></div>{/if}</div>
{:else}
  <div class="lv">
    {#if foreign && edit}<div class="lv-note">Gehört zur Klasse «{owner?.name}». <button class="wbtn" disabled={busy} onclick={copy}>Leere Kopie für «{c?.name}»</button></div>{/if}
    <div class="lv-f">{#key d.act + n}<iframe bind:this={frame} src={ui.board ? frameUrl(d.room, d.act, 'b') : frameUrl(d.room, d.act)} title="LL Live: {k.n}" style:--z={z}></iframe>{/key}
      {#if d.qr && d.code}<button class="lv-qr" title="Schliessen" onclick={() => (w.data.qr = false)}><span class="lv-q"><QrSvg text={joinUrl(d.code)} /></span><span class="lv-qt"><span>QR-Code scannen<br />oder im Browser öffnen:</span><b class="lv-url">{joinUrl('').replace(/^https?:\/\//, '').replace(/#$/, '')}</b><span>und Code eingeben:</span><b class="lv-code">{d.code}</b></span></button>{/if}</div>
    <div class="lv-bar"><button class={["wbtn", d.qr && "pri"]} title="QR-Code und Code gross zeigen" onclick={() => (w.data.qr = !d.qr)}><Icon n="qr-code" /> <b class="lv-c">{d.code || '…'}</b></button><span class="lv-on">{st ? `${st.online ?? 0} online` : ''}</span><span class="lv-sp"></span>
      {#if st?.missing}<button class="wbtn" onclick={() => { w.data.act = ''; st = null; }}>Neu anlegen</button>
      {:else if st && !ui.board}{#if st.hidden || !st.current}<button class="wbtn pri" disabled={busy} title="Auf allen Geräten der Lernenden zeigen" onclick={start}><Icon n="play" /> Für alle starten</button>{:else}<button class="wbtn" disabled={busy} title={st.open ? 'Niemand kann mehr antworten' : 'Antworten wieder erlauben'} onclick={toggle}><Icon n={st.open ? 'lock' : 'lock-open'} /> {st.open ? 'Beenden' : 'Wieder öffnen'}</button>{/if}
        {#if edit}<button class="wbtn" title="Frage oder Einstellungen ändern" onclick={() => liveEditor(w.id, 'edit', () => n++)}><Icon n="pencil" /></button><button class="wbtn" title="Personen und Gruppen" onclick={() => liveEditor(w.id, 'personen')}><Icon n="users" /></button>{/if}{/if}</div>
  </div>{/if}
