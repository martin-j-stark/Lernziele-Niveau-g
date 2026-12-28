/** Öffnet die Fenster der App. */
import type { SchoolClass, Subject, Widget } from '../lib/types';
import { openModal, closeModal } from '../lib/ui.svelte';
import { lesson } from '../lib/model.svelte';
import { TOOLS } from '../widgets/registry';
import Ask from './Ask.svelte'; import WidgetSettings from './WidgetSettings.svelte'; import LessonForm from './LessonForm.svelte'; import SubjectForm from './SubjectForm.svelte'; import Classes from './Classes.svelte'; import Rooms from './Rooms.svelte'; import Absences from './Absences.svelte'; import Background from './Background.svelte'; import Account from './Account.svelte'; import Help from './Help.svelte'; import AgendaExport from './AgendaExport.svelte'; import IcsHelp from './IcsHelp.svelte'; import History from './History.svelte'; import Trash from './Trash.svelte'; import LiveEditor from './LiveEditor.svelte'; import LivePicker from './LivePicker.svelte';

type Btn = { v: string; l: string; cls?: string };
const dialog = (title: string, p: { msg?: string; input?: string; buttons: Btn[] }) => new Promise<{ v: string; text: string } | null>((res) => { let r: any = null; const id = openModal(Ask, title, { ...p, done: (x: any) => { r = x; closeModal(id); } }, { bare: true, onclose: () => res(r) }); });
export const confirm = async (msg: string, ok = 'Löschen') => (await dialog('Bist du sicher?', { msg, buttons: [{ v: 'ok', l: ok, cls: 'danger' }] }))?.v === 'ok';
export const choose = async (title: string, msg: string, buttons: Btn[]) => (await dialog(title, { msg, buttons }))?.v ?? null;
export const ask = async (title: string, label: string, val = '') => (await dialog(title, { msg: label, input: val, buttons: [{ v: 'ok', l: 'OK', cls: 'pri' }] }))?.text.trim() ?? null;

export const widgetSettings = (w: Widget) => openModal(WidgetSettings, TOOLS[w.type].label, { id: w.id }, { icon: TOOLS[w.type].lc });
export const editLesson = () => { if (lesson()) openModal(LessonForm, 'Lektion bearbeiten', {}, { wide: true }); };
export const editSubject = (s: Subject) => openModal(SubjectForm, 'Fach bearbeiten', { s });
export const openClasses = () => openModal(Classes, 'Klassenlisten', {}, { icon: 'users', wide: true });
export const openRooms = () => openModal(Rooms, 'Sitzplan: Räume & Regeln', {}, { icon: 'armchair', wide: true });
export const openAbsences = (c: SchoolClass) => openModal(Absences, `Anwesenheit heute · ${c.name}`, { id: c.id }, { icon: 'user-check' });
export const openBackground = () => { if (lesson()) openModal(Background, 'Hintergrund', {}, { icon: 'palette', wide: true }); };
export const openAccount = () => openModal(Account, 'Konto & Agenda', {}, { icon: 'cloud', wide: true });
export const openHelp = () => openModal(Help, 'So funktioniert’s', {}, { icon: 'circle-help', wide: true });
export const openAgendaExport = () => openModal(AgendaExport, 'Agenda → Kalender «LL Blau»', {}, { icon: 'calendar-plus' });
export const icsHelp = (n: number) => openModal(IcsHelp, 'In «LL Blau» importieren', { n }, { icon: 'calendar-plus' });
export const openHistory = (id: string) => openModal(History, 'Frühere Versionen', { id }, { icon: 'history', wide: true });
export const liveEditor = (id: string, mode = 'neu', done?: () => void) => openModal(LiveEditor, mode === 'personen' ? 'Personen und Gruppen' : mode === 'edit' ? 'Aktivität bearbeiten' : 'Neue Live-Aktivität', { id, mode, done }, { icon: 'radio', wide: true });
export const livePicker = (id: string) => openModal(LivePicker, 'Aktivität wählen', { id }, { icon: 'radio' });
export const openTrash = () => openModal(Trash, 'Gelöschte Lektionen', {}, { icon: 'archive-restore' });
