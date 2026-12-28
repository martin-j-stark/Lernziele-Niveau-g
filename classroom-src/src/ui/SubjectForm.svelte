<script lang="ts">
  import Form from './Form.svelte'; import type { Subject } from '../lib/types'; import { COLORS } from '../lib/actions'; let { s }: { s: Subject } = $props();
  const ICONS = ['sigma', 'calculator', 'book-open', 'pen-line', 'languages', 'globe', 'flask-conical', 'atom', 'leaf', 'landmark', 'map', 'music', 'palette', 'scissors', 'hammer', 'dumbbell', 'laptop', 'cpu', 'heart-handshake', 'chef-hat', 'briefcase', 'users', 'graduation-cap', 'sparkles'];
</script>
<Form obj={s} fields={[{ label: 'Name', key: 'name' }, { label: 'Symbol', type: 'iconpick', key: 'icon', options: ICONS }, { label: 'Farbe', type: 'swatch', key: 'color', options: COLORS }]} />
