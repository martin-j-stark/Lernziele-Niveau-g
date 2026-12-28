<script lang="ts">
  /** Beobachtet jedes Dokument einzeln: Wird eine Lektion geändert, wird genau diese Lektion gespeichert. */
  import { S, assetId, docOf } from '../lib/model.svelte'; import Watch from './Watch.svelte';
</script>
{#each S.subjects as s (s.id)}<Watch id="s:{s.id}" get={() => docOf.subject(s)} />{#each s.chapters as c (c.id)}<Watch id="c:{c.id}" get={() => docOf.chapter(c, s)} />{#each c.lessons as l (l.id)}<Watch id="l:{l.id}" get={() => docOf.lesson(l, c)} />{/each}{/each}{/each}
{#each S.classes as c (c.id)}<Watch id="k:{c.id}" get={() => c} />{/each}{#each S.rooms as r (r.id)}<Watch id="r:{r.id}" get={() => r} />{/each}
{#each Object.keys(S.seatPlans) as k (k)}<Watch id="p:{k}" get={() => ({ l: S.seatPlans[k] })} />{/each}{#each Object.keys(S.assets) as n (n)}<Watch id={assetId(n)} get={() => ({ n, src: S.assets[n] })} />{/each}
<Watch id="g" get={() => ({ w: S.globalWidgets })} /><Watch id="abs" get={() => S.absOv} /><Watch id="prefs" get={() => S.prefs} />
