/** Oberfläche: Fenster, Menüs, Meldungen. */
import type { Component } from 'svelte';
import { LS, uid } from './util';
export const ui = $state({
  board: /^#?leinwand$/i.test(location.hash), side: innerWidth > 860, present: false, presenter: false, prStart: 0, fill: LS.get('cs2-fill') === true,
  sel: '' as string, q: '', dockOpen: false, group: '' as string, pulse: '' as string, swap: null as number | null, dragging: false
});
export interface Modal { id: string; title: string; icon?: string; comp: Component<any>; props: Record<string, any>; wide?: boolean; bare?: boolean; onclose?: () => void }
export interface MenuItem { label: string; icon?: string; danger?: boolean; fn: () => void }
interface Toast { id: string; msg: string; label?: string; fn?: () => void }
class Layers { modals = $state.raw<Modal[]>([]); menu = $state.raw<{ rect: DOMRect; items: (MenuItem | '-')[] } | null>(null); toasts = $state.raw<Toast[]>([]); }
export const layers = new Layers();
export function openModal(comp: Component<any>, title: string, props: Record<string, any> = {}, o: Partial<Modal> = {}) { const m: Modal = { id: uid(), comp, title, props, ...o }; layers.modals = [...layers.modals, m]; return m.id; }
export function closeModal(id?: string) { const m = id ? layers.modals.find((x) => x.id === id) : layers.modals.at(-1); if (!m) return; layers.modals = layers.modals.filter((x) => x !== m); m.onclose?.(); }
export function openMenu(e: Event, items: (MenuItem | '-')[]) { e.stopPropagation(); layers.menu = { rect: (e.currentTarget as HTMLElement).getBoundingClientRect(), items }; }
export function toast(msg: string, label?: string, fn?: () => void) { const id = uid(); layers.toasts = [...layers.toasts.slice(-3), { id, msg, label, fn }]; setTimeout(() => dropToast(id), label ? 7000 : 3400); }
export const dropToast = (id: string) => (layers.toasts = layers.toasts.filter((t) => t.id !== id));
