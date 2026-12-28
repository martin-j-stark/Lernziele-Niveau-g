<script lang="ts">
  import Icon from '../lib/Icon.svelte'; import { fileToRef, src } from '../lib/blobs.svelte'; import { pickFile } from '../lib/actions'; import { toast } from '../lib/ui.svelte'; let { w } = $props(); const u = $derived(src(w.data.src));
  const choose = async () => { const [f] = await pickFile('image/*', false); if (f) try { w.data.src = await fileToRef(f, 1400); } catch (e) { toast((e as Error).message); } };
</script>
{#if u}<img class="im" src={u} alt="" style:object-fit={w.data.fit} draggable="false" />{:else if w.data.src}<div class="msg">Bild wird geladen …</div>{:else}<div class="msg"><button class="wbtn pri" onclick={choose}><Icon n="image-plus" /> Bild wählen</button></div>{/if}
