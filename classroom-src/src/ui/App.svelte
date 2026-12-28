<script lang="ts">
  import { app } from '../lib/app.svelte'; import { layers, ui } from '../lib/ui.svelte'; import { nav, lesson } from '../lib/model.svelte'; import { room, watchView } from '../lib/room.svelte'; import { onKey, present, goSlide } from '../lib/actions'; import { LS } from '../lib/util'; import { unlockAudio } from '../lib/runtime.svelte';
  import Icon from '../lib/Icon.svelte'; import Login from './Login.svelte'; import Sidebar from './Sidebar.svelte'; import Topbar from './Topbar.svelte'; import Stage from './Stage.svelte'; import Dock from './Dock.svelte'; import Layers from './Layers.svelte'; import Persist from './Persist.svelte';
  const full = $derived(ui.present || ui.board); let fs = $state(!!document.fullscreenElement), tHide: any;
  $effect(() => watchView());
  const fsChange = () => { const on = !!document.fullscreenElement; if (fs && !on && ui.present) ui.present = false; fs = on; };
  const goFull = () => void document.documentElement.requestFullscreen?.()?.catch(() => {});
</script>
<svelte:window onkeydown={onKey} onpointerdowncapture={() => unlockAudio()} />
<svelte:document onfullscreenchange={fsChange} />
{#if app.phase === 'login'}<Login />
{:else if app.phase !== 'ready'}<div class="boot"><div class="bt-card"><div class="bt-logo">🧑‍🏫</div><h1>{app.phase === 'error' ? 'Keine Verbindung' : 'Lädt …'}</h1>{#if app.msg}<p class="bt-sub">{app.msg}</p>{/if}{#if app.phase === 'error'}<button class="bt-btn" onclick={() => app.retry()}>Nochmals versuchen</button>{/if}</div></div>
{:else if ui.board}
  <div class="board present"><Stage />{#if !room.has}<div class="boot"><div class="bt-card"><div class="bt-logo">🖥</div><h1>Leinwand bereit</h1><p class="bt-sub">Klicke am PC oder iPad im Classroom auf «Leinwand». Dann erscheinen die Slides hier.</p></div></div>{/if}{#if room.ended}<div class="board-end"></div>{/if}{#if !fs}<button class={['board-fs', { again: room.has }]} onclick={goFull}>⛶ Vollbild</button>{/if}</div><Layers />
{:else}
  <div id="app" class={{ 'no-side': !ui.side || full, present: full, presenter: ui.presenter, 'dock-open': ui.dockOpen }}>
    {#if ui.side && !full}<button class="side-veil" aria-label="Seitenleiste schliessen" onclick={() => (ui.side = false)}></button><Sidebar />{/if}
    <main>{#if !full}<Topbar />{/if}<Stage />{#if lesson()}<Dock />{/if}</main>
    {#if ui.present}<div class="dock-hot" role="presentation" onpointerenter={() => { clearTimeout(tHide); ui.dockOpen = true; }}></div>
      <div class="pres-ctl"><button title="Zurück (←)" onclick={() => goSlide(nav.slideIdx - 1)}><Icon n="chevron-left" /></button><span>{nav.slideIdx + 1} / {lesson()?.slides.length}</span><button title="Weiter (→)" onclick={() => goSlide(nav.slideIdx + 1)}><Icon n="chevron-right" /></button><button class={{ on: ui.fill }} title={ui.fill ? 'Zurück zu 16:9 (F)' : 'Bildschirm ganz füllen (F)'} onclick={() => { ui.fill = !ui.fill; LS.set('cs2-fill', ui.fill); }}><Icon n={ui.fill ? 'minimize' : 'maximize'} /></button><button class={{ on: ui.dockOpen }} title="Werkzeuge" onclick={() => { ui.dockOpen = !ui.dockOpen; ui.group = ''; }}><Icon n="layout-grid" /></button><button title="Beenden (Esc)" onclick={() => present(false)}><Icon n="x" /></button></div>{/if}
  </div><Persist /><Layers />{#if app.relogin}<Login again />{/if}
{/if}
