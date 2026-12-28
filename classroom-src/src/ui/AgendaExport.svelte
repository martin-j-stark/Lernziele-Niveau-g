<script lang="ts">
  import Icon from '../lib/Icon.svelte'; import { S } from '../lib/model.svelte'; import { A } from '../lib/agenda.svelte'; import { allEvents, ics } from '../lib/homework'; import { fmtDue, today } from '../lib/util'; import { download } from '../lib/actions'; import { toast } from '../lib/ui.svelte'; import { icsHelp } from './dialogs';
  let from = $state(today()); const ev = $derived(allEvents(S, from));
  const go = () => { if (!ev.length) return toast('Keine Termine ab diesem Datum'); download(`Agenda-LL-Blau-ab-${from}.ics`, ics(ev, '', A.sp), 'text/calendar'); icsHelp(ev.length); };
</script>
<p class="note-p" style="margin-bottom:10px">Sammelt alle Aufträge aus den Agenda-Werkzeugen aller Fächer in einer Kalenderdatei. Steht im Auftrag ein Datum («Mi. 9.9.: …»), gilt dieser Tag, sonst die nächste Lektion. Die Uhrzeit kommt aus dem Stundenplan, sonst entsteht ein ganztägiger Termin. «Jede Woche …» wird ausgelassen.</p>
<div class="form"><label class="fld"><span>Ab Datum</span><input type="date" bind:value={from} /></label></div><p class="note-p" style="margin:10px 4px"><b>{ev.length}</b> Termine{ev.length ? ': ' + ev.slice(0, 6).map((e) => fmtDue(e.date) + ' · ' + e.subj).join(', ') + (ev.length > 6 ? ' …' : '') : ''}</p><button class="btn pri" onclick={go}><Icon n="download" /> Kalenderdatei herunterladen</button>
