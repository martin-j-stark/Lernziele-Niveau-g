<script lang="ts">
  import Head from './Head.svelte'; import { lesson } from '../lib/model.svelte'; import { fit } from '../lib/fit'; import { editLesson } from '../ui/dialogs';
  let { w } = $props(); const L = $derived(lesson());
  const goals = $derived((L?.goal ?? '').split(/\n+/).map((t) => t.replace(/^\s*([-•*–]|\d+[.)])\s*/, '').trim()).filter(Boolean)), codes = $derived((L?.lp21 ?? '').split(/[,;]\s*/).filter(Boolean)), many = $derived(goals.length > 3);
</script>
<div class={['gl', { 'gl-many': many }]} style:--fs={w.data.fs} ondblclick={editLesson} role="presentation">
  <Head t={goals.length > 1 ? 'Lernziele' : 'Lernziel'} n="target" c="#ff9500" />
  {#if goals.length > 1}<ol class="gl-l" {@attach fit({ min: 0.6, max: 2, dep: `${L?.goal}|${w.data.fs}` })}>{#each goals as g, i}<li><span class="gl-n">{i + 1}</span><span class="gl-x">{g}</span></li>{/each}</ol>
  {:else}<div class="gl-t">{#if goals.length}{goals[0]}{:else}<i style="opacity:.55">Lernziel in den Lektions-Einstellungen eintragen (Doppelklick)</i>{/if}</div>{/if}
  {#if codes.length}<div class="gl-lp">{#each codes as c}<span>LP21 {c}</span>{/each}</div>{/if}
</div>
