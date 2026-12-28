<script lang="ts">
  import Icon from '../lib/Icon.svelte'; let { t, n, c }: { t: string; n: string; c: string } = $props();
</script>
<div class="wh" style:color={c}><span class="wh-i"><Icon {n} /></span><span>{t}</span></div>
