/*
 * Las copas que arma el usuario: completar los equipos, el sorteo de los grupos o de los cruces y las ediciones. El resto
 * es una liga propia (`custom.ts`). Puro y determinista: el azar entra por la semilla.
 */
import type { Club } from '../data/model.ts';
import { createRng } from '../../career/engine/random.ts';
import { clubIn, newLeague, type Edicion, type League, type Sorteo } from './custom.ts';
import { slots, splitZones, type Area } from './formato.ts';
import { winnerOf } from './league.ts';

const mix = <T,>(l: T[], seed: number): T[] => { const rng = createRng(seed), o = l.slice(); for (let i = o.length - 1; i > 0; i--) { const j = rng.int(0, i); [o[i], o[j]] = [o[j], o[i]]; } return o; };

/** Con quiénes se completa una copa. */
export type Relleno = 'nivel' | 'mejores' | 'zona' | 'azar';
/** Suma equipos del mismo tipo que los elegidos hasta llegar a `n`. Los elegidos quedan. */
export function completar(all: Club[], picked: Club[], n: number, how: Relleno, zone: (id: string) => string, seed: number): Club[] {
    const one = picked[0], on = new Set(picked.map((c) => c.id)), kind = one?.group === 'propio' ? 'club' : one?.group ?? 'sel', mid = picked.length ? picked.reduce((v, c) => v + c.level, 0) / picked.length : 0;
    const pool = all.filter((c) => c.group === kind && !on.has(c.id)).sort((a, b) => a.id.localeCompare(b.id)), best = (l: Club[]) => l.sort((a, b) => b.level - a.level), near = (l: Club[]) => l.sort((a, b) => Math.abs(a.level - mid) - Math.abs(b.level - mid));
    const l = how === 'azar' ? mix(pool, seed) : how === 'mejores' || !one ? best(pool) : how === 'nivel' ? near(pool) : [...near(pool.filter((c) => zone(c.id) === zone(one.id))), ...near(pool.filter((c) => zone(c.id) !== zone(one.id)))];
    return [...picked, ...l.slice(0, Math.max(0, n - picked.length))];
}

/** El orden de los equipos en una copa directa: de ahí sale quién se cruza con quién. */
export const sortear = (ids: string[], how: Sorteo, level: (id: string) => number, seed: number): string[] => how === 'azar' ? mix(ids.slice().sort(), seed) : how === 'mano' ? ids : ids.slice().sort((a, b) => level(b) - level(a) || a.localeCompare(b));
/** Los grupos ya sorteados. */
export function sortearZonas(ids: string[], n: number, how: Sorteo, level: (id: string) => number, seed: number): Area[] {
    const at = new Map(sortear(ids, how === 'azar' ? 'azar' : 'nivel', level, seed).map((id, i) => [id, -i]));
    return splitZones(ids, n, (id) => at.get(id)!);
}
/** Los cruces de la primera ronda, para moverlos a mano. El que está solo pasa directo. */
export const cruces = (ids: string[]): Area[] => { let k = 0; return slots(ids.length).map((d) => ({ name: d.length > 1 ? `Cruce ${++k}` : 'Pasa directo', ids: d.map((i) => ids[i]) })); };
/** El orden que da esos cruces. */
export const deCruces = (l: Area[]): string[] => { const out: string[] = []; slots(l.reduce((n, a) => n + a.ids.length, 0)).forEach((d, i) => d.forEach((s, j) => { out[s] = l[i].ids[j]; })); return out; };

/** Cómo terminó esta edición. */
export function edicion(l: League, own: Club[]): Edicion | null {
    if (!l.champion) return null;
    const f = l.ko.at(-1)?.results[0], home = f && winnerOf(f) === f.h, name = (id: string) => clubIn(l, id, own)?.name ?? 'Equipo borrado';
    return { champ: l.champion, name: name(l.champion), ...(f ? { runner: name(home ? f.a : f.h), score: home ? `${f.hs}-${f.as}` : `${f.as}-${f.hs}` } : {}) };
}
/** La edición que sigue: los mismos equipos y el mismo formato, con otro sorteo si no se armó a mano. */
export function otraEdicion(l: League, own: Club[], seed: number): League {
    const { rng: _r, results: _q, ko: _k, champion: _c, cheered: _f, side: _s, third: _t, second: _2, ...base } = l; void [_r, _q, _k, _c, _f, _s, _t, _2];
    const now = edicion(l, own), how = l.copa?.draw ?? 'mano', level = (id: string) => clubIn(l, id, own)?.level ?? 50, z = l.shape?.zones;
    const shape = z && how !== 'mano' ? { ...l.shape, zones: sortearZonas(l.teams, z.length, how, level, seed).map((a, i) => ({ ...a, name: z[i].name })) } : l.shape;
    return newLeague({ ...base, teams: sortear(l.teams, how, level, seed), ...(shape ? { shape } : {}), past: [...(l.past ?? []), ...(now ? [now] : [])] }, seed);
}
