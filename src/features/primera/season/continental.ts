/*
 * La liga internacional, arriba de Primera: diez clubes, cuatro de la región y seis de afuera. En la Argentina se llama
 * Liga Continental y los de afuera son inventados; en las demás regiones es la Intercontinental y son clubes reales.
 * Cada región maneja sus lugares: los dos peores de los cuatro bajan y suben los dos mejores de Primera.
 */
import type { Gender, Kit, Sport } from '../data/model.ts';

export const HOME_PLACES = 4;
export interface Foreign { id: string; name: string; short: string; code: string; kit: Kit; /** Contra el nivel base de la liga. */ by: number }
const f = (id: string, name: string, short: string, code: string, a: string, b: string, pattern: Kit['pattern'], by: number): Foreign => ({ id: `cont-${id}`, name, short, code, kit: { a, b, shorts: a, pattern }, by });
export const FOREIGN: Foreign[] = [
    f('uru', 'Costa Oriental', 'COR', 'URU', '#5aa5d6', '#ffffff', 'aros', 4),
    f('chi', 'Cóndores del Maipo', 'CMA', 'CHI', '#a51c2b', '#ffffff', 'banda', 3),
    f('bra', 'Litoral Paulista', 'LPA', 'BRA', '#0f6b3c', '#ffd23f', 'mitades', 1),
    f('usa', 'Bahía del Oeste', 'BOE', 'USA', '#1d2d5c', '#d9402f', 'bastones', 0),
    f('par', 'Ribera Guaraní', 'RGU', 'PAR', '#ffffff', '#b3202c', 'bastones', -2),
    f('can', 'Puerto Pacífico', 'PPA', 'CAN', '#20242b', '#e8772e', 'aros', -3),
];
const INDEX = new Map(FOREIGN.map((q) => [q.id, q]));
export const foreignOf = (id: string) => INDEX.get(id);
/** Un escalón arriba de Primera en cada rama, en la Argentina. Donde Primera es otra, la partida guarda el suyo. */
const BASE: Record<Sport, Record<Gender, number>> = { rugby: { m: 88, f: 72 }, hockey: { f: 87, m: 86 } };
export const contBase = (sport: Sport, gender: Gender) => BASE[sport][gender];
