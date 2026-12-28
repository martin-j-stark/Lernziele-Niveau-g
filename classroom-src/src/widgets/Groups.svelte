<script lang="ts">
  import Icon from '../lib/Icon.svelte'; import ClassGate from './ClassGate.svelte'; import AbsBar from './AbsBar.svelte'; import type { SchoolClass } from '../lib/types'; import { presentOf } from '../lib/agenda.svelte'; import { shuffle } from '../lib/util'; import { experts, makePuzzle, type Puzzle } from '../lib/seating';
  let { w } = $props(); const COL = ['#007aff', '#ff9500', '#34c759', '#af52de', '#30b0c7', '#ff2d55', '#5856d6', '#a2845e'], col = (i: number) => COL[i % COL.length], L = (t: number) => String.fromCharCode(65 + t);
  const puzzle = $derived(w.data.mode === 'puzzle'), pz = $derived(w.data.pz as Puzzle | null), topics = $derived.by(() => { const t = String(w.data.topics ?? '').split('\n').map((x) => x.trim()).filter(Boolean); return t.length ? t : Array.from({ length: Math.max(2, +w.data.n || 3) }, (_, i) => 'Thema ' + L(i)); });
  function make(c: SchoolClass) {
    if (puzzle) { w.data.pz = makePuzzle(presentOf(c), topics); return; }
    const s = shuffle(presentOf(c)), n = Math.max(1, +w.data.n || 1), k = w.data.mode === 'count' ? Math.min(n, Math.max(1, s.length)) : Math.max(1, Math.round(s.length / n)), g: string[][] = Array.from({ length: k }, () => []); s.forEach((x, i) => g[i % k].push(x)); w.data.groups = g;
  }
  const HINT = ['Verteilt die Expertenthemen: Jede Person ist für einen Buchstaben zuständig.', 'Erarbeitet euer Thema gemeinsam, damit jede Person es in der Stammgruppe erklären kann.', 'Erklärt euch gegenseitig eure Expertenthemen.'];
</script>
{#snippet tag(t: number)}<i class="pz-t" style:--tc={col(t)}>{L(t)}</i>{/snippet}
<ClassGate {w}>{#snippet children(c)}
  {#if puzzle && pz}
    <div class="gr pz" style:--fs={w.data.fs}><div class="pz-tabs">{#each ['Stammgruppen', 'Expertenrunde', 'Zurück in die Stammgruppe'] as t, i}<button class={['pz-tab', { on: pz.phase === i + 1 }]} onclick={() => (w.data.pz.phase = i + 1)}><em>{i + 1}</em>{t}</button>{/each}</div>
      <div class="pz-hint">{HINT[pz.phase - 1]}</div>{#if pz.phase !== 2}<div class="pz-leg">{#each pz.topics as t, i}<span>{@render tag(i)}{t}</span>{/each}</div>{/if}
      <div class="gr-grid">{#if pz.phase === 2}{#each experts(pz, +w.data.emax || 5) as e}<div class="gr-card pz-ex" style:--gc={col(e.t)}><b>{@render tag(e.t)}{pz.topics[e.t]}{e.part ? ' · ' + e.part : ''}</b>{#each e.names as n}<span>{n}</span>{/each}</div>{/each}{:else}{#each pz.st as g, i}<div class="gr-card" style:--gc={col(i)}><b>Stammgruppe {i + 1}</b>{#each g as x}<span class="pz-m">{@render tag(x.t)}{x.n}</span>{/each}</div>{/each}{/if}</div>
      <div class="gr-f"><AbsBar {c} /><button class="wbtn" onclick={() => make(c)}><Icon n="shuffle" /> Neu mischen</button>{#if pz.phase < 3}<button class="wbtn pri" onclick={() => w.data.pz.phase++}>Weiter: Runde {pz.phase + 1} ▶</button>{/if}</div></div>
  {:else if !puzzle && w.data.groups}
    <div class="gr" style:--fs={w.data.fs}><div class="gr-grid">{#each w.data.groups as g, i}<div class="gr-card" style:--gc={col(i)}><b>Gruppe {i + 1}</b>{#each g as n}<span>{n}</span>{/each}</div>{/each}</div><div class="gr-f"><AbsBar {c} /><button class="wbtn" onclick={() => make(c)}><Icon n="shuffle" /> Neu mischen</button></div></div>
  {:else}<div class="msg">{puzzle ? 'Gruppenpuzzle · ' : ''}Klasse {c.name} · {presentOf(c).length} von {c.students.length} anwesend<br />{#if puzzle}{topics.length} Expertenthemen: {topics.join(', ')}<br />{/if}<button class="wbtn pri" onclick={() => make(c)}><Icon n={puzzle ? 'puzzle' : 'shuffle'} /> {puzzle ? 'Gruppenpuzzle bilden' : 'Gruppen bilden'}</button><br /><AbsBar {c} /></div>{/if}
{/snippet}</ClassGate>
