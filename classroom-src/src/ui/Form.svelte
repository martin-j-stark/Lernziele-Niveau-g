<script lang="ts">
  import type { Field } from '../widgets/registry'; import { TOOLS } from '../widgets/registry'; import Icon from '../lib/Icon.svelte'; import { S } from '../lib/model.svelte'; import { openClasses } from './dialogs'; import { toast } from '../lib/ui.svelte';
  let { fields, obj }: { fields: Field[]; obj: any } = $props();
  const get = (f: Field) => (f.get ? f.get(obj) : obj[f.key!]);
  const set = (f: Field, v: any) => { if (f.set) f.set(obj, v); else obj[f.key!] = v; f.after?.(); };
  /** Textfelder behalten den getippten Text, auch wenn die Daten ihn aufräumen (Leerzeilen, Einrückung). */
  const raw = (f: Field) => (el: HTMLInputElement | HTMLTextAreaElement) => { const sync = () => { if (document.activeElement !== el) { const v = String(get(f) ?? ''); if (el.value !== v) el.value = v; } }; $effect(() => { get(f); sync(); }); const b = () => sync(); el.addEventListener('blur', b); return () => el.removeEventListener('blur', b); };
  let ltext = $state(''), lkind = $state('url'), lval = $state('');
  function link() {
    let v = lval.trim(); if (!v) return toast(lkind === 'url' ? 'Bitte eine Webadresse eingeben' : lkind === 'slide' ? 'Bitte eine Slide-Nummer eingeben' : 'Bitte ein Werkzeug wählen');
    if (lkind === 'url' && !/^(https?:\/\/|www\.)/i.test(v)) v = 'https://' + v; if (lkind === 'slide') v = 'Slide ' + v;
    const t = ltext.trim() || (lkind === 'url' ? v.replace(/^https?:\/\//, '').split('/')[0] : v); obj.items = [...(obj.items ?? []), { t: `${t} | ${v}` }]; ltext = lval = ''; toast('Link eingefügt');
  }
</script>
<div class="form">
  {#each fields as f}
    {#if f.type === 'info'}<p class="note-p">{@html f.html}</p>
    {:else if f.type === 'button'}<div class="fld"><span>{f.label}</span><button class="btn" type="button" onclick={f.fn}>{f.text}</button></div>
    {:else if f.type === 'checkbox'}<label class="fld chk"><input type="checkbox" checked={!!get(f)} onchange={(e) => set(f, e.currentTarget.checked)} />{f.label}</label>
    {:else if f.type === 'linker'}<div class="fld"><span>{f.label}</span><div class="lnk-b"><input type="text" placeholder="Text, z. B. Lernvideo" bind:value={ltext} /><select bind:value={lkind} onchange={() => (lval = lkind === 'tool' ? TOOLS.timer.label : '')}><option value="url">Webseite</option><option value="slide">Slide</option><option value="tool">Werkzeug</option></select>{#if lkind === 'tool'}<select bind:value={lval}>{#each Object.values(TOOLS).filter((t) => !t.of) as t}<option>{t.label}</option>{/each}</select>{:else}<input type={lkind === 'slide' ? 'number' : 'text'} placeholder={lkind === 'slide' ? 'Nummer, z. B. 2' : 'https://…'} bind:value={lval} />{/if}<button class="btn pri" type="button" onclick={link}>Einfügen</button></div></div>
    {:else if f.type === 'iconpick'}<div class="fld"><span>{f.label}</span><div class="icpick">{#each f.options as string[] as n}<button type="button" class={{ on: get(f) === n }} title={n} onclick={() => set(f, n)}><Icon {n} /></button>{/each}</div></div>
    {:else if f.type === 'swatch'}<div class="fld"><span>{f.label}</span><div class="swatches">{#each f.options as string[] as c}<button type="button" class={{ on: get(f) === c }} style:background={c} aria-label="Farbe {c}" onclick={() => set(f, c)}></button>{/each}</div></div>
    {:else}<label class="fld"><span>{f.label}</span>
      {#if f.type === 'select'}<select value={String(get(f) ?? '')} onchange={(e) => set(f, e.currentTarget.value)}>{#each f.options as [any, string][] as [v, l]}<option value={String(v)}>{l}</option>{/each}</select>
      {:else if f.type === 'class'}<select value={get(f) ?? ''} onchange={(e) => set(f, e.currentTarget.value)}><option value="">— keine —</option>{#each S.classes as c}<option value={c.id}>{c.name} ({c.students.length})</option>{/each}</select><small><button type="button" class="lnk" onclick={openClasses}>Klassenlisten verwalten</button></small>
      {:else if f.type === 'range'}<div class="rng"><input type="range" min={f.min} max={f.max} step={f.step ?? 1} value={get(f)} oninput={(e) => set(f, +e.currentTarget.value)} /><b>{get(f)}</b></div>
      {:else if f.type === 'number'}<input type="number" min={f.min} max={f.max} step={f.step ?? 1} {@attach raw(f)} oninput={(e) => { const v = e.currentTarget.valueAsNumber; if (!isNaN(v)) set(f, Math.min(f.max ?? v, Math.max(f.min ?? v, v))); }} />
      {:else if f.type === 'textarea'}<textarea rows={f.rows ?? 3} placeholder={f.placeholder} {@attach raw(f)} oninput={(e) => set(f, e.currentTarget.value)}></textarea>
      {:else}<input type={f.type ?? 'text'} placeholder={f.placeholder} {@attach raw(f)} oninput={(e) => set(f, e.currentTarget.value)} />{/if}
      {#if f.hint}<small>{@html f.hint}</small>{/if}</label>{/if}
  {/each}
</div>
