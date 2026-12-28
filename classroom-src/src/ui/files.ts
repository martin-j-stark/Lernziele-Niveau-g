import { addState, exportBackup, pickFile, readBackup, useState } from '../lib/actions';
import { choose } from './dialogs'; import { toast } from '../lib/ui.svelte';
export { exportBackup };
export async function importBackup() {
  const [f] = await pickFile('.json,application/json,text/plain', false); if (!f) return;
  const n = await readBackup(f); if (!n) return toast('Keine gültige Backup-Datei');
  const c = await choose('Backup laden', `${n.subjects.length} Fächer und ${n.classes.length} Klassen gefunden. Was möchtest du tun?`, [{ v: 'add', l: 'Dazunehmen' }, { v: 'replace', l: 'Alles ersetzen', cls: 'danger' }]);
  if (c === 'add') addState(n); else if (c === 'replace') useState(n); else return; toast('Backup geladen');
}
