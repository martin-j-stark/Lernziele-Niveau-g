import { LS } from './util';
/** Welche Fächer und Kapitel in der Seitenleiste aufgeklappt sind. */
export const openSet: Record<string, boolean> = $state(Object.fromEntries(Object.keys(LS.get<Record<string, number>>('cs2-open') ?? {}).map((k) => [k, true])));
