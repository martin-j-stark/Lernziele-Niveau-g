<script lang="ts">
  import type { Room, SeatPlan } from '../lib/types'; import { parseRoom } from '../lib/seating';
  let { room, plan = null, sel = null, onseat }: { room: Room; plan?: SeatPlan | null; sel?: number | null; onseat?: (i: number) => void } = $props();
  const P = $derived(parseRoom(room)), left = $derived(room.pult === 'left'), gap = $derived(P.used.indexOf(false)), span = $derived(Math.max(2, gap > 0 ? gap : Math.min(2, P.W)));
  const cols = $derived([...(left ? ['.55fr', '.3fr'] : []), ...P.used.map((u) => (u ? 'minmax(0,1fr)' : 'minmax(0,.45fr)'))].join(' ')), rows = $derived([...(left ? [] : ['minmax(0,.9fr)', 'minmax(0,.35fr)']), ...P.rows.map((r) => (r === 's' ? 'minmax(0,1fr)' : 'minmax(0,.45fr)'))].join(' '));
</script>
<div class="st-grid" style:grid-template-columns={cols} style:grid-template-rows={rows}>
  <div class={['st-pult', { v: left }]} style:grid-column={left ? '1' : `1 / span ${span}`} style:grid-row={left ? `1 / span ${P.rows.length || 1}` : '1'}>Pult Lehrperson</div>
  {#each P.seats as s (s.i)}{const n = $derived(plan?.seats[s.i])}{#key n}<button class={['st-s mv', { e: !n, sel: sel === s.i }]} style:grid-column={s.c + 1 + (left ? 2 : 0)} style:grid-row={s.r + 1 + (left ? 0 : 2)} title={n || 'leer'} onclick={() => onseat?.(s.i)}>{n || '–'}</button>{/key}{/each}
</div>
