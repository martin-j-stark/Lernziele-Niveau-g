<script lang="ts">
  import { webUrl } from '../lib/weburl'; let { w } = $props(); const u = $derived(webUrl(w.data.url)), z = $derived(Math.max(0.3, (+w.data.zoom || 100) / 100)); let k = $state(0);
</script>
{#if u}{#key k}<iframe class="web-f" src={u} title="Eingebettete Webseite" allow="fullscreen; autoplay; clipboard-write; encrypted-media; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" style:width="{100 / z}%" style:height="{100 / z}%" style:transform="scale({z})"></iframe>{/key}
  <div class="web-tb"><button title="Neu laden" onclick={() => k++}>⟳</button><a href={u} target="_blank" rel="noopener" title="In neuem Fenster öffnen">↗</a></div>
{:else}<div class="msg"><div>Webseite, Video oder Simulation zeigen</div><div style="font-size:.7em;opacity:.7;margin-top:.4em">Über das Zahnrad eine Adresse eintragen – oder «LL Live».</div></div>{/if}
