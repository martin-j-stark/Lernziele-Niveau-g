<script lang="ts">
  import type { Snippet } from 'svelte'; import type { SchoolClass } from '../lib/types'; import Icon from '../lib/Icon.svelte'; import { getClass } from '../lib/model.svelte'; import { openClasses, widgetSettings } from '../ui/dialogs';
  let { w, children }: { w: any; children: Snippet<[SchoolClass]> } = $props(); const c = $derived(getClass(w.data.classId));
</script>
{#if c?.students.length}{@render children(c)}{:else}<div class="msg">{c ? `Die Klasse «${c.name}» hat noch keine Namen.` : 'Noch keine Klasse gewählt.'}<br /><button class="wbtn pri" onclick={() => (c ? openClasses() : widgetSettings(w))}><Icon n={c ? 'users' : 'settings'} /> {c ? 'Namen eintragen' : 'Klasse wählen'}</button></div>{/if}
