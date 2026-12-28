<script lang="ts">import QrSvg from './QrSvg.svelte'; let { w } = $props();</script>
<div class="qr"><div class="qr-code"><QrSvg text={w.data.text} /></div><div class="qr-cap">{w.data.cap || w.data.text}</div></div>
