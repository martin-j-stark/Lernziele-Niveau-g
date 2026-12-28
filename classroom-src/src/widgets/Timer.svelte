<script lang="ts">
  import Icon from '../lib/Icon.svelte'; import { addMinutes, leftOf, pauseTimer, resetTimer, rt, startTimer, unlockAudio } from '../lib/runtime.svelte'; import { clamp, fmtTime } from '../lib/util';
  let { w } = $props(); const r = rt(w.id);
  const left = $derived(leftOf(r, w.data.dur)), txt = $derived(fmtTime(Math.ceil(left / 1000))), pct = $derived(clamp(left / (w.data.dur * 10), 0, 100));
  const toggle = () => { unlockAudio(); r.running ? pauseTimer(r) : startTimer(r, w.data.dur); };
  const step = (n: number) => { const d = addMinutes(r, n, w.data.dur); if (d !== w.data.dur) w.data.dur = d; };
  const preset = (m: number) => { w.data.dur = m * 60; resetTimer(r, w.data.dur); };
</script>
<div class="tm">
  {#if w.data.label}<div class="tm-label">{w.data.label}</div>{/if}
  <div class="tm-ring"><svg viewBox="0 0 100 100"><circle class="trk" cx="50" cy="50" r="45" /><circle class="prg" cx="50" cy="50" r="45" pathLength="100" transform="rotate(-90 50 50)" style:stroke-dashoffset={100 - pct} /></svg><div class={['tm-time', { long: txt.length > 5 }]}>{txt}</div></div>
  <div class="tm-ctl"><button title="Kürzer" onclick={() => step(-1)}><Icon n="minus" />1</button><button class="pri" title={r.running ? 'Pause' : 'Start'} onclick={toggle}><Icon n={r.running ? 'pause' : 'play'} /></button><button title="Zurücksetzen" onclick={() => resetTimer(r, w.data.dur)}><Icon n="rotate-ccw" /></button><button title="1 Minute mehr" onclick={() => step(1)}><Icon n="plus" />1</button></div>
  <div class="tm-pre">{#each [1, 2, 3, 5, 10, 15, 20, 30] as m}<button title="{m} Minuten" onclick={() => preset(m)}>{m}</button>{/each}<span>Min</span></div>
</div>
