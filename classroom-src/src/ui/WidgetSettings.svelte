<script lang="ts">
  import Form from './Form.svelte'; import Icon from '../lib/Icon.svelte'; import { LEVELS, STYLES, TOOLS, type Field } from '../widgets/registry'; import { levelOf, visible } from '../lib/model.svelte'; import { duplicate, removeWidget, setLevel } from '../lib/actions'; import { closeModal } from '../lib/ui.svelte';
  let { id }: { id: string } = $props(); const w = $derived(visible().find((x) => x.id === id));
  const more: Field[] = $derived(w ? [{ label: 'Stil', type: 'select', options: STYLES, get: () => w.style ?? 'kn', set: (_, v) => (w.style = v) }, { label: 'Anzeigen', type: 'select', options: LEVELS, get: () => levelOf(w), set: (_, v) => setLevel(w, v) }] : []);
</script>
{#if w}<Form fields={[...TOOLS[w.type].settings(w), ...more]} obj={w.data} /><div class="wset-acts"><button class="btn" onclick={() => { closeModal(); duplicate(w); }}><Icon n="copy" /> Duplizieren</button><button class="btn danger" onclick={() => { closeModal(); removeWidget(w); }}><Icon n="trash-2" /> Entfernen</button></div>{:else}<p class="note-p">Dieses Werkzeug gibt es nicht mehr.</p>{/if}
