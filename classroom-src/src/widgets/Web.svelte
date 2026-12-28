<script lang="ts">
  import Icon from '../lib/Icon.svelte'; import QrSvg from './QrSvg.svelte'; import { hostOf, locked, pageUrl, sure, webUrl } from '../lib/weburl'; import { app } from '../lib/app.svelte'; import { ui } from '../lib/ui.svelte'; import { openSite } from '../lib/actions';
  let { w } = $props(); let k = $state(0);
  /* w.data.chk: Ergebnis der Prüfung zur Adresse u (ok = einbettbar, to = Ziel eines Kurzlinks). Die Leinwand liest es nur. */
  const page = $derived(pageUrl(w.data.url)), chk = $derived(w.data.chk?.u === w.data.url ? w.data.chk : null), u = $derived(webUrl(chk?.to || w.data.url)), z = $derived(Math.max(0.3, (+w.data.zoom || 100) / 100)), no = $derived((chk?.ok === false || locked(u) || w.data.card === w.data.url) && w.data.force !== w.data.url);
  $effect(() => {
    const url = w.data.url, a = webUrl(url); if (!a || chk || ui.board || !app.probe || sure(a) || locked(a)) return; let off = false;
    const t = setTimeout(async () => { let r = await app.probe!(a), to = r?.url && webUrl(r.url) !== r.url && webUrl(r.url) !== a ? r.url : ''; if (to && !off) r = sure(webUrl(to)) ? { ok: true } : await app.probe!(webUrl(to)); if (!off && r && w.data.url === url) w.data.chk = { u: url, ok: r.ok ?? null, to, st: r.status ?? 0 }; }, 700);
    return () => { off = true; clearTimeout(t); };
  });
  const again = () => { if (!ui.board) w.data.chk = null; k++; };
  const card = (on: boolean) => { w.data.card = on ? w.data.url : ''; w.data.force = on ? '' : w.data.url; };
</script>
{#if u && no}
  <div class="msg web-no">
    {#if w.data.qr}<button class="web-qr" title="Schliessen" onclick={() => (w.data.qr = false)}><QrSvg text={page} /></button><b>{hostOf(page)}</b>
    {:else}<span class="web-ic"><Icon n="globe" /></span><b>{hostOf(page)}</b><div class="lv-sub">Diese Website lässt sich nicht hier drin anzeigen.</div>{/if}
    <div class="lv-row"><button class="wbtn pri" onclick={() => openSite(page)}><Icon n="monitor" /> {ui.board ? 'Öffnen' : 'Am Beamer öffnen'}</button><button class="wbtn" onclick={() => (w.data.qr = !w.data.qr)}><Icon n="qr-code" /> {w.data.qr ? 'QR-Code schliessen' : 'QR-Code für alle'}</button>{#if !ui.board && !ui.present}<button class="wbtn" onclick={() => card(false)}>Trotzdem versuchen</button>{/if}</div></div>
{:else if u}{#key k}<iframe class="web-f" src={u} title="Eingebettete Webseite" allow="fullscreen; autoplay; clipboard-write; encrypted-media; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" style:width="{100 / z}%" style:height="{100 / z}%" style:transform="scale({z})"></iframe>{/key}
  <div class="web-tb"><button title="Neu laden" onclick={again}>⟳</button>{#if !ui.board && !sure(u)}<button class="web-e" title="Fenster leer oder «Verbindung abgelehnt»? Dann verbietet die Website das Einbetten." onclick={() => card(true)}>Bleibt leer?</button>{/if}<button title="In eigenem Fenster öffnen, wenn möglich am Beamer" onclick={() => openSite(page)}>↗</button></div>
{:else}<div class="msg"><div>Webseite, Video oder Simulation zeigen</div><div style="font-size:.7em;opacity:.7;margin-top:.4em">Über das Zahnrad eine Adresse oder einen Einbettcode eintragen</div></div>{/if}
