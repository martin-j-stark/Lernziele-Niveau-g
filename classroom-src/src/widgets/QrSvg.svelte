<script lang="ts">
  import qrcode from 'qrcode-generator'; let { text }: { text: string } = $props();
  const q = $derived.by(() => { try { const c = qrcode(0, 'M'); c.addData(unescape(encodeURIComponent(text || ' ')), 'Byte'); c.make(); const n = c.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (c.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`; return { n, d }; } catch { return null; } });
</script>
{#if q}<svg viewBox="-2 -2 {q.n + 4} {q.n + 4}" shape-rendering="crispEdges" role="img" aria-label="QR-Code"><rect x="-2" y="-2" width={q.n + 4} height={q.n + 4} fill="#fff" /><path d={q.d} fill="#000" /></svg>{:else}Text zu lang{/if}
