<script lang="ts">
  import Icon from '../lib/Icon.svelte'; import Head from './Head.svelte'; import ItemText from './ItemText.svelte'; import { SFS, nextSF, parseAll, type Item } from '../lib/items'; import { ui } from '../lib/ui.svelte'; import { focusTool, goSlide } from '../lib/actions';
  let { w } = $props(); let ul: HTMLUListElement, drag = $state<Item[]>([]);
  const check = $derived(w.type === 'agenda'), items = $derived((w.data.items ?? []) as Item[]), ps = $derived(parseAll(items)), cur = $derived(check ? items.findIndex((i) => !i.done) : -1), nums = $derived(w.data.icons === 'numbers'), edit = $derived(!ui.present && !ui.board);
  const no = $derived.by(() => { let n = 0; return items.map((i, k) => (i.sub && k ? n : ++n)); });
  const kidsOf = (i: number) => { let j = i + 1; if (!items[i].sub) while (items[j]?.sub) j++; return j - i; };
  function click(e: MouseEvent, i: number) {
    const t = e.target as Element, p = ps[i], it = items[i]; if (t.closest('.ag-g')) return;
    if (t.closest('.ag-ind')) { it.sub ? delete it.sub : (it.sub = true); return; }
    if (t.closest('.ag-sf')) { if (edit) it.t = nextSF(it.t); return; }
    if (check && (t.closest('.ag-i') || (!p.url && !p.slide && !p.tool))) { e.preventDefault(); const d = !it.done; for (let k = 0; k < (it.sub ? 1 : kidsOf(i)); k++) items[i + k].done = d; return; }
    if (p.url) return; if (p.slide) goSlide(p.slide - 1); else if (p.tool) focusTool(p.tool);
  }
  function grab(e: PointerEvent, i: number) {
    if (!edit) return; e.preventDefault(); e.stopPropagation(); const n = kidsOf(i), block = items.slice(i, i + n); drag = block;
    const mv = (ev: PointerEvent) => {
      const at = items.indexOf(block[0]), rest = items.filter((x) => !block.includes(x)), lis = [...ul.children].filter((_, k) => k < at || k >= at + n);
      let j = lis.findIndex((l) => { const r = l.getBoundingClientRect(); return ev.clientY < r.top + r.height / 2; }); if (j < 0) j = rest.length;
      if (j !== at) { rest.splice(j, 0, ...block); w.data.items = rest; }
    };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); drag = []; if (w.data.items[0]?.sub) delete w.data.items[0].sub; };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
</script>
<div class={['ag', { chk: check }]} style:--fs={w.data.fs}>
  <Head t={w.data.title || (check ? 'Ablauf' : 'Liste')} n={check ? 'list-checks' : 'list'} c={check ? '#0071e3' : '#30b0c7'} />
  <ul class={['ag-l', { dragging: drag.length }]} bind:this={ul}>
    {#each items as it, i (it)}{const p = $derived(ps[i])}{const sub = $derived(!!it.sub && i > 0)}{const done = $derived(!!it.done && check)}{const num = $derived(!sub && !done && (nums || (check && !p.emoji && !p.lc)))}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
      <li class={{ sub, par: items[i + 1]?.sub, done, cur: i === cur, lnk: p.url || p.slide || p.tool, drag: drag.includes(it) }} onclick={(e) => click(e, i)}>
        <span class={['ag-i', { num, 'ag-is': sub }]}>{#if done}<Icon n="check" />{:else if sub}{''}{:else if num}{no[i]}{:else if p.emoji}{p.emoji}{:else if p.lc}<Icon n={p.lc} />{:else}•{/if}</span>
        <ItemText {p} />
        {#if p.sf}<span class="ag-sf sf-{p.sf}" title={SFS[p.sf].n + (check && edit ? ' – tippen zum Ändern' : '')}><Icon n={SFS[p.sf].lc} /><b>{SFS[p.sf].l}</b></span>{:else if check}<span class="ag-sf ghost" title="Sozialform festlegen"><Icon n="users" /><b>+</b></span>{/if}
        {#if p.min}<span class="ag-d"><Icon n="clock-3" />{p.min} Min</span>{:else if check}<span class="ag-d ag-d0"></span>{/if}
        {#if i > 0}<span class="ag-ind" title={sub ? 'Ausrücken (wieder Hauptschritt)' : 'Einrücken (als Unteraufgabe)'}>{sub ? '⇤' : '⇥'}</span>{/if}
        <span class="ag-g" title="Ziehen zum Verschieben" role="presentation" onpointerdown={(e) => grab(e, i)}><Icon n="grip-vertical" /></span>
      </li>{/each}
  </ul>
</div>
