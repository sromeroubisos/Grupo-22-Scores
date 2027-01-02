/*
 * El ranking de selecciones, masculino y femenino. Arranca de lo que vale cada una y se mueve con los partidos de cada
 * año: la que gana le saca puntos a la que pierde, más si le gana a una mejor, si golea o si es en el Mundial. Lo de antes
 * va pesando menos. No guarda nada: sale de los mismos torneos que se ven en la carrera. Puro y determinista.
 */
import { clamp, CLUBS, type Gender } from '../data/model.ts';
import { cuna, openYear, yearOf, type Career } from './club.ts';
import { seleccionesDe, type Ano, type Copa } from './copas.ts';
import { otroGenero, seleccionesRama, type Rama } from './rama.ts';

export interface SeleccionRk { id: string; name: string; pts: number; pos: number; /** Puestos que subió desde que terminó el año anterior. */ sube: number; /** Títulos de las últimas tres temporadas. */ titulos: number }
/** Cuántos años atrás se cuentan, cuánto queda de lo ganado al pasar el año y en cuántos años se cuentan los títulos. */
const ATRAS = 5, QUEDA = 0.7, TITULOS = 3;

/** La otra rama, a la altura de esta carrera. Solo en Modo carrera. */
export const ramaDe = (c: Career | null): Rama | null => (c?.real ? { sport: c.sport, gender: otroGenero(c.gender), season: c.season, done: yearOf(c).done, key: cuna(c), casa: c.real.tiers.map((t) => t.id) } : null);

/** Lo que cambia de manos en un partido, para el local. `doble`: en el Mundial. */
function cambio(a: number, b: number, hs: number, as: number, w: 0 | 1 | undefined, doble: boolean): number {
    const gap = clamp(a - b, -10, 10) / 10, gano = hs > as ? 1 : hs < as ? -1 : w === 0 ? 1 : w === 1 ? -1 : 0;
    return (gano - gap) * (gano && Math.abs(hs - as) > 15 ? 1.5 : 1) * (doble ? 2 : 1) / 2;
}
const hechas = new WeakMap<Career, Partial<Record<Gender, SeleccionRk[]>>>();
/** De la primera a la última. */
export function rankingSelecciones(c: Career, gender: Gender): SeleccionRk[] {
    const ya = hechas.get(c) ?? {}; if (ya[gender]) return ya[gender];
    const sels = CLUBS[c.sport].filter((q) => q.group === 'sel' && q.gender === gender), base = new Map(sels.map((q) => [q.id, q.level])), pts = new Map(base), titulos = new Map<string, number>();
    const rama = ramaDe(c), del = (s: number, done: number): Copa[] => (gender === c.gender ? seleccionesDe({ ...(s === c.season ? yearOf(c) : openYear(c, s)), done } as Ano) : rama ? seleccionesRama(rama, s, done) : []);
    const orden = () => [...pts].sort((a, b) => b[1] - a[1] || base.get(b[0])! - base.get(a[0])! || a[0].localeCompare(b[0])).map(([id]) => id);
    let antes = new Map(orden().map((id, i) => [id, i + 1])); const hoy = yearOf(c).done;
    for (let s = Math.max(1, c.season - ATRAS); s <= c.season; s++) {
        if (s === c.season) antes = new Map(orden().map((id, i) => [id, i + 1]));
        for (const [id, v] of pts) pts.set(id, base.get(id)! + (v - base.get(id)!) * QUEDA);
        for (const t of del(s, s === c.season ? hoy : 1)) {
            for (const r of [...t.results, ...t.ko.flat()]) { const a = pts.get(r.h), b = pts.get(r.a); if (a === undefined || b === undefined) continue; const d = cambio(a, b, r.hs, r.as, r.w, t.id.endsWith('mundial')); pts.set(r.h, a + d); pts.set(r.a, b - d); }
            if (t.champion && s > c.season - TITULOS) titulos.set(t.champion, (titulos.get(t.champion) ?? 0) + 1);
        }
    }
    const name = new Map(sels.map((q) => [q.id, q.name])), l = orden().map((id, i) => ({ id, name: name.get(id)!, pts: pts.get(id)!, pos: i + 1, sube: antes.get(id)! - i - 1, titulos: titulos.get(id) ?? 0 }));
    hechas.set(c, { ...ya, [gender]: l }); return l;
}
