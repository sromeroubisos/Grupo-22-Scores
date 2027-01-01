/*
 * Cómo quedaron las tablas y los cuadros de la liga propia en cada temporada. Va en números y con los clubes una sola
 * vez: la partida que se guarda en la cuenta tiene un tope. No sabe de la carrera. Puro y determinista.
 */
import type { Conf } from '../data/eras.ts';
import { marcha, type Stage } from './bracket.ts';
import type { Result, Row } from './league.ts';

/** `n`: el torneo, si hay más de uno. `f`: la tabla, del primero al último. `k`: las rondas del cuadro. */
export interface Parte { n?: string; f?: number[][]; k?: number[][][] }
export interface Foto { ids: string[]; p: Parte[]; conf?: { names: string[]; of: number[][]; mode?: Conf['mode'] } }
/** De cuántas temporadas se guarda. */
export const KEEP_FOTOS = 10;

export function sacar(parts: { n?: string; rows?: Row[]; ko?: Result[][] }[], conf?: Pick<Conf, 'names' | 'of' | 'mode'> | null): Foto {
    const ids: string[] = [], at = (id: string) => { const i = ids.indexOf(id); return i < 0 ? ids.push(id) - 1 : i; };
    const p = parts.map(({ n, rows, ko }): Parte => ({
        ...(n ? { n } : {}), ...(rows ? { f: rows.map((r) => [at(r.id), r.g, r.e, r.p, r.pf, r.pc, r.bonus, r.pts, ...(r.menos ? [r.menos] : [])]) } : {}),
        ...(ko?.length ? { k: ko.map((d) => d.map((r) => [at(r.h), at(r.a), r.hs, r.as, ...(r.w === undefined ? [] : [r.w])])) } : {}),
    }));
    return { ids, p, ...(conf ? { conf: { names: conf.names, of: conf.of.map((z) => z.map(at)), ...(conf.mode ? { mode: conf.mode } : {}) } } : {}) };
}
export const filas = (q: Foto, p: Parte): Row[] => (p.f ?? []).map(([i, g, e, l, pf, pc, bonus, pts, menos]) => ({ id: q.ids[i], pj: g + e + l, g, e, p: l, pf, pc, bonus, pts, ...(menos ? { menos } : {}), form: [] }));
export const confDe = (q: Foto): Pick<Conf, 'names' | 'of' | 'mode'> | null => (q.conf ? { ...q.conf, of: q.conf.of.map((z) => z.map((i) => q.ids[i])) } : null);
/** El cuadro de un mata-mata que ya terminó. Si no entraron justos, los primeros esperaron en la segunda ronda. */
export const jugado = (ko: Result[][]): Stage[] => marcha(ko, [], [], ko[1] && ko[0].length !== ko[1].length * 2 ? (ko[0].length === 2 ? 'Cuartos de final' : 'Primera ronda') : undefined);
export const rondas = (q: Foto, p: Parte): Stage[] => jugado((p.k ?? []).map((d) => d.map(([h, a, hs, as, w]): Result => ({ h: q.ids[h], a: q.ids[a], hs, as, ht: 0, at: 0, ...(w === undefined ? {} : { w: w as 0 | 1 }) }))));

/** Si lo guardado se puede mostrar: lo usa la copia de seguridad. */
export function soundFoto(q: Foto | undefined): boolean {
    if (q === undefined) return true;
    const id = (v: unknown) => Number.isInteger(v) && (v as number) >= 0 && (v as number) < q.ids.length, nums = (l: unknown, n: number) => Array.isArray(l) && l.length >= n && l.every((v) => Number.isFinite(v));
    return !!q && Array.isArray(q.ids) && q.ids.every((v) => typeof v === 'string') && Array.isArray(q.p) && q.p.every((p) => !!p && (p.n === undefined || typeof p.n === 'string')
        && (p.f === undefined || (Array.isArray(p.f) && p.f.every((r) => nums(r, 8) && id(r[0])))) && (p.k === undefined || (Array.isArray(p.k) && p.k.every((d) => Array.isArray(d) && d.every((r) => nums(r, 4) && id(r[0]) && id(r[1]))))))
        && (q.conf === undefined || (!!q.conf && Array.isArray(q.conf.names) && q.conf.names.every((v) => typeof v === 'string') && Array.isArray(q.conf.of) && q.conf.of.length === q.conf.names.length && q.conf.of.every((z) => Array.isArray(z) && z.every(id))));
}
