<script lang="ts" module>
  /** Verschobene Lektionen werden kurz ab- und wieder angemeldet; gelöscht ist nur, was abgemeldet bleibt. */
  const live = new Map<string, symbol>();
</script>
<script lang="ts">
  import { engine } from '../lib/sync.svelte'; import { canon } from '../lib/merge'; let { id, get }: { id: string; get: () => any } = $props();
  $effect(() => { const me = Symbol(), k = id; live.set(k, me); return () => { if (live.get(k) === me) { live.delete(k); queueMicrotask(() => { if (!live.has(k)) engine.set(k, null); }); } }; });
  $effect(() => engine.set(id, canon(get())));
</script>
