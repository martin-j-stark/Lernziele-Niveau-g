<script lang="ts">
  import Icon from '../lib/Icon.svelte'; import Head from './Head.svelte'; import ItemText from './ItemText.svelte'; import { parseAll, type Item } from '../lib/items'; import { tasksHere, A } from '../lib/agenda.svelte'; import { dueDate, eventsOf, ics, outlookUrl } from '../lib/homework'; import { getClass, here } from '../lib/model.svelte'; import { fmtDue } from '../lib/util'; import { ui, toast } from '../lib/ui.svelte'; import { download, focusTool, goSlide } from '../lib/actions'; import { icsHelp } from '../ui/dialogs';
  let { w } = $props(); let neu = $state('');
  const items = $derived((w.data.items ?? []) as Item[]), ps = $derived(parseAll(items)), ag = $derived(tasksHere()), due = $derived(ag[0]?.d ?? dueDate(w, here()));
  const add = (e: SubmitEvent) => { e.preventDefault(); const t = neu.trim(); if (t) { w.data.items = [...items, { t }]; neu = ''; } };
  const go = (e: MouseEvent, i: number) => { if ((e.target as Element).closest('a,button')) return; const p = ps[i]; if (p.slide) goSlide(p.slide - 1); else if (p.tool) focusTool(p.tool); };
  const outlook = () => { const f = here(); open(outlookUrl(w, due, f, getClass(f?.L.classId)?.name ?? '', A.sp), '_blank', 'noopener'); };
  const file = () => { const f = here(), ev = eventsOf(w, f?.L ?? null, f?.S.name ?? 'Agenda', due); if (!ev.length) return toast('Keine Aufträge zum Exportieren'); download(`Agenda-${due}.ics`, ics(ev, w.data.time, A.sp), 'text/calendar'); icsHelp(ev.length); };
</script>
<div class="hw" style:--fs={w.data.fs}>
  <Head t={w.data.title || 'Agenda'} n="notebook-pen" c="#ff9500" />
  <div class="hw-due"><Icon n="calendar-days" /> Für {fmtDue(due)}</div>
  <ul class="hw-l">
    {#each ag as e (e.id ?? e.t)}<li class="hw-ag" title="Aus der Agenda · Kontrolle {fmtDue(e.d)}"><span class="ag-i"><Icon n="notebook-pen" /></span><span class="ag-t">{e.t}{#if e.d !== due}&nbsp;<span class="ag-lk"><Icon n="calendar-days" /> bis {fmtDue(e.d)}</span>{/if}</span></li>{/each}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
    {#each items as it, i (it)}<li onclick={(e) => go(e, i)}><span class="ag-i">{#if ps[i].emoji}{ps[i].emoji}{:else if ps[i].lc}<Icon n={ps[i].lc} />{:else}•{/if}</span><ItemText p={ps[i]} />{#if !ui.present && !ui.board}<button class="hw-x" title="Entfernen" onclick={() => (w.data.items = items.filter((x) => x !== it))}><Icon n="x" /></button>{/if}</li>{/each}
    {#if !items.length && !ag.length}<li class="hw-empty">{ui.present || ui.board ? 'Keine Aufträge.' : 'Noch keine Aufträge – unten eintippen.'}</li>{/if}
  </ul>
  {#if !ui.present && !ui.board}<form class="hw-add" onsubmit={add}><input class="hw-in" placeholder="Neuer Auftrag, z. B. Arbeitsblatt S. 12 fertig" bind:value={neu} /><button type="button" class="wbtn" title="In Outlook eintragen" onclick={outlook}><Icon n="calendar-plus" /></button><button type="button" class="wbtn" title="Kalenderdatei (.ics)" onclick={file}><Icon n="download" /></button></form>{/if}
</div>
