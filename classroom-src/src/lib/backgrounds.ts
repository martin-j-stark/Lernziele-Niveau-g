import list from '../data/backgrounds.json';
import type { Bg } from './types';
import { S } from './model.svelte';
import { src } from './blobs.svelte';
export const PRESETS = list as { k: string; n: string; c: string; v: string }[];
export const CATS: [string, string][] = [['mesh', 'Sanfte Farbwolken'], ['studio', 'Ruhig'], ['land', 'Landschaften'], ['deko', 'Muster'], ['grad', 'Verläufe'], ['color', 'Farben']];
const by = new Map(PRESETS.map((p) => [p.k, p.v]));
const DARK = new Set(['tafel', 'mitternacht', 'glownacht', 'graphit', 'schwarz', 'ozean', 'nordlicht']);
export const IOS_BG = by.get('aurora')!;
const pic = (u: string, fit = 'cover', col = 'transparent') => (u ? `${fit === 'contain' ? col : ''} center / ${fit} no-repeat url("${u}")` : '#e9eaf0');
export function bgCss(b: Bg | undefined): string {
  if (!b) return IOS_BG;
  if (b.type === 'preset') return by.get(b.key) ?? IOS_BG;
  if (b.type === 'asset') return S.assets[b.key] ? pic(src(S.assets[b.key]), b.fit) : IOS_BG;
  if (b.type === 'image') return pic(src(b.value), b.fit, b.color ?? '#000');
  return /^(#[0-9a-f]{3,8}|(linear|radial)-gradient\([^;{}]*\)|rgba?\([\d.,% ]+\))$/i.test(b.value) ? b.value : '#f1f3f5';
}
export const isDark = (b: Bg | undefined) => !!b && (b.type === 'asset' || b.type === 'image' || (b.type === 'preset' && DARK.has(b.key)));
/** Was die Bühne zeigt: im Modus «iOS» für Farb- und Fachbilder den ruhigen Standard, importierte Folien immer. */
export const stageBg = (b: Bg | undefined): Bg => (S.prefs.bgMode === 'ios' && b?.type !== 'image' ? { type: 'preset', key: 'aurora' } : (b ?? { type: 'preset', key: 'aurora' }));
