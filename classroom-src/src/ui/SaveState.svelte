<script lang="ts">
  import Icon from '../lib/Icon.svelte'; import { sync, engine } from '../lib/sync.svelte'; import { app } from '../lib/app.svelte'; import { openAccount } from './dialogs';
  const V = { saved: ['check', 'Gespeichert'], pending: ['loader', 'Speichert …'], saving: ['loader', 'Speichert …'], offline: ['cloud-off', 'Offline'], login: ['key-round', 'Anmelden'], error: ['triangle-alert', 'Nicht gespeichert'] } as const;
  const click = () => { if (sync.phase === 'login') app.relogin = true; else if (sync.phase === 'saved') openAccount(); else void engine.sync(); };
</script>
<button class="save {sync.phase}" title={sync.msg || (sync.last ? 'Zuletzt gespeichert um ' + new Date(sync.last).toLocaleTimeString('de-CH', { timeStyle: 'short' }) : 'Wird automatisch gespeichert')} onclick={click}><span class={{ spin: sync.phase === 'saving' }}><Icon n={V[sync.phase][0]} /></span><span class="tl-t">{V[sync.phase][1]}</span></button>
