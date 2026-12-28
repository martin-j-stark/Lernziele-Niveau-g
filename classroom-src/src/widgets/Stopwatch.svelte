<script lang="ts">
  import Icon from '../lib/Icon.svelte'; import { rt, time } from '../lib/runtime.svelte'; import { fmtTime } from '../lib/util';
  let { w } = $props(); const r = rt(w.id);
  const ms = $derived((r.acc || 0) + (r.running ? Math.max(0, time.now - r.start) : 0));
  const toggle = () => { if (r.running) { r.acc = (r.acc || 0) + Date.now() - r.start; r.running = false; } else { r.start = Date.now(); r.running = true; } };
</script>
<div class="sw2"><div class="sw-time">{fmtTime(Math.floor(ms / 1000))}<small>,{Math.floor((ms % 1000) / 100)}</small></div><div class="tm-ctl"><button class="pri" title={r.running ? 'Pause' : 'Start'} onclick={toggle}><Icon n={r.running ? 'pause' : 'play'} /></button><button title="Zurücksetzen" onclick={() => { r.running = false; r.acc = 0; }}><Icon n="rotate-ccw" /></button></div></div>
