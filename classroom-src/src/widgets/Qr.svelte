<script lang="ts">
  import qrcode from 'qrcode-generator'; let { w } = $props();
  const q = $derived.by(() => { try { const c = qrcode(0, 'M'); c.addData(unescape(encodeURIComponent(w.data.text || ' ')), 'Byte'); c.make(); const n = c.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (c.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`; return { n, d }; } catch { return null; } });
</script>
<div class="qr"><div class="qr-code">{#if q}<svg viewBox="0 0 {q.n} {q.n}" shape-rendering="crispEdges" role="img" aria-label="QR-Code"><path d={q.d} fill="#000" /></svg>{:else}Text zu lang{/if}</div><div class="qr-cap">{w.data.cap || w.data.text}</div></div>
