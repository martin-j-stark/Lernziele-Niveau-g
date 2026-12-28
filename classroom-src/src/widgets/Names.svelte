<script lang="ts">
  import Icon from '../lib/Icon.svelte'; import ClassGate from './ClassGate.svelte'; import AbsBar from './AbsBar.svelte'; import { rt } from '../lib/runtime.svelte'; import { getClass } from '../lib/model.svelte'; import { presentOf } from '../lib/agenda.svelte'; import { spinner } from '../lib/spin.svelte'; import { rand } from '../lib/util'; import { toast } from '../lib/ui.svelte';
  let { w } = $props(); const r = rt(w.id), sp = spinner(() => r.spin);
  const p = $derived(presentOf(getClass(w.data.classId))), pool = $derived(((r.pool ?? p) as string[]).filter((x) => p.includes(x)));
  function draw() { if (sp.on) return; if (!p.length) return toast('Alle Lernenden sind als abwesend markiert'); const from = w.data.noRepeat ? (pool.length ? pool : p) : p, i = rand(from.length); r.last = from[i]; if (w.data.noRepeat) r.pool = from.filter((_: string, k: number) => k !== i); r.spin = Date.now() + 900; }
</script>
<ClassGate {w}>{#snippet children(c)}
  <div class="nmz">{#key sp.on}<div class={['nmz-name', { pop: !sp.on && r.last }]}>{sp.on ? sp.pick(p) : r.last || '?'}</div>{/key}
    <div class="nmz-ctl"><button class="wbtn pri" onclick={draw}><Icon n="dices" /> Ziehen</button><button class="wbtn" title="Alle zurück in den Topf" onclick={() => { r.pool = null; r.last = ''; r.spin = 0; }}><Icon n="rotate-ccw" /></button><span class="nmz-info">{w.data.noRepeat ? `${pool.length} von ${p.length} im Topf` : c.name}</span></div><AbsBar {c} /></div>
{/snippet}</ClassGate>
