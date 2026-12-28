/*
 * Quién ganó cada torneo, año por año: las ligas y las copas de todos lados, las que jugó el club y las que no. Las copas del
 * mundo salen de la semilla y no se guardan, así que al cerrar la temporada se anota el campeón de cada una. Es chico: por
 * torneo, los clubes que lo ganaron una sola vez y a cuál le tocó cada año. Puro y determinista.
 */
import { closedYear, contiName, copy, divisionName, extraName, leagueName, ME, nextSeason, others, yearOf, type Career } from './club.ts';
import { clubCups } from './clubcups.ts';
import { propiosDe } from './campeonatos.ts';
import { anotarVidas } from './vida.ts';
import { copasDe, lugares, type Copa } from './copas.ts';
import { CLUBS } from '../data/model.ts';
import { countryOf } from '../data/names.ts';
import { alDia } from '../data/nombres.ts';
import { nombreDePais } from '../data/paises.ts';

/** `l`: dónde se busca, `p`: con qué va junto ahí adentro. `z` y `t`: zona y división, para el emblema. `c`: los que lo ganaron. `y`: de a dos, la temporada y cuál de ellos. */
export interface Torneo { n: string; l: string; p: string; z?: string; t?: number; c: string[]; y: number[] }
export type Palmares = Record<string, Torneo>;
/** De cuántas temporadas se guarda. */
export const KEEP_PALMARES = 40;
type Meta = Pick<Torneo, 'n' | 'l' | 'p' | 'z' | 't'>;

/** Con qué nombre se anota un torneo. Las copas de la pirámide propia, por cómo se llaman: su número cambia si se edita la liga. */
export const claveDe = (t: Pick<Copa, 'id' | 'group' | 'tier' | 'name'>) => (t.group === 'copa' && t.tier >= 0 ? `c:${t.name}` : t.id);
/** Un grupo que da lugar a un playoff: el primero no es campeón de nada. */
export const soloGrupo = (t: Copa) => !!t.sub && !t.cut && !t.knockout;
const COPAS = 'Copas de clubes';
const ligaPropia = (c: Career) => (c.real ? c.real.tiers[c.div]?.id : c.div === c.reg ? 'ascenso' : c.div < 0 ? 'continental' : undefined) ?? `division-${c.div}`;

/** Los torneos de este año con el lugar de cada uno, y el campeón de los que ya terminaron. */
function delCatalogo(c: Career): Map<string, { m: Meta; w: string | null }> {
    const out = new Map<string, { m: Meta; w: string | null }>();
    for (const q of lugares(c.sport, c.gender, c.season, [...others(c), ...copasDe(yearOf(c)), ...propiosDe(c)])) for (const { title, l } of q.parts) for (const t of l) {
        if (soloGrupo(t)) continue;
        out.set(claveDe(t), { m: { n: t.name, l: q.id, p: title, ...(t.zone ? { z: t.zone } : {}), ...(t.tier > 0 ? { t: t.tier } : {}) }, w: t.champion });
    }
    return out;
}
/** De qué club es un nombre anotado, aunque hoy se llame distinto. */
function buscador(c: Career) {
    const all = CLUBS[c.sport].filter((q) => q.gender === c.gender), by = new Map(all.map((q) => [q.name, q.id]));
    return (name: string) => (name === c.you.name ? ME : by.get(name) ?? all.find((q) => alDia(c.sport, q.id, name))?.id);
}
function sumar(p: Palmares, key: string, m: Meta, season: number, w: string) {
    const t = (p[key] ??= { ...m, c: [], y: [] }); Object.assign(t, m);
    for (let i = 0; i < t.y.length; i += 2) if (t.y[i] === season) return;
    let k = t.c.indexOf(w); if (k < 0) k = t.c.push(w) - 1; t.y.push(season, k);
}
/** Las temporadas de antes de que se anotara todo: lo que quedó en cada resumen, por nombre. */
function deAntes(c: Career, cat: Map<string, { m: Meta }>, find: (name: string) => string | undefined): Palmares {
    const p: Palmares = {}, by = new Map([...cat].map(([key, { m }]) => [m.n, { key, m }]));
    for (const h of c.history) if (h.rec) {
        const put = (t: string, w: string | undefined) => { const q = by.get(t) ?? { key: `c:${t}`, m: { n: t, l: 'tuya', p: 'Copas' } }; if (w) sumar(p, q.key, q.m, h.n, w); };
        put(h.rec.liga.t, h.rec.liga.w[0]); for (const q of h.rec.copas) put(q.t, q.w[0]); for (const [t, w] of h.rec.otros) put(t, find(w));
    }
    return p;
}
/** El registro completo: lo anotado y, si la temporada está cerrada, también la de este año. Una partida no se cambia en el lugar, así que se calcula una vez por cada una. */
export function palmaresDe(c: Career): Palmares { let p = hechos.get(c); if (!p) hechos.set(c, p = calcular(c)); return p; }
const hechos = new WeakMap<Career, Palmares>();
function calcular(c: Career): Palmares {
    if (c.palm && !c.closed) return c.palm;
    const cat = delCatalogo(c), find = buscador(c), p: Palmares = c.palm ? JSON.parse(JSON.stringify(c.palm)) : deAntes(c, cat, find), rec = closedYear(c); if (!rec) return p;
    const year = c.season, by = new Map([...cat].map(([key, { m }]) => [m.n, { key, m }])), mundo = new Set([...clubCups(c.sport, c.gender).map((q) => q.name), ...(c.done ?? []).map((q) => q.t), contiName(c), ...(c.champs ? [extraName(c)] : [])]);
    const own = c.div === c.reg ? leagueName(c) : divisionName(c.div, c), copa = (t: string) => by.get(t) ?? { key: `c:${t}`, m: mundo.has(t) ? { n: t, l: 'internacional', p: COPAS } : { n: t, l: 'tuya', p: 'Copas' } };
    sumar(p, ligaPropia(c), { n: own, l: 'tuya', p: 'Tu liga', ...(c.real ? { z: c.real.zone } : {}), ...(c.div > 0 ? { t: c.div } : {}) }, year, rec.liga.w[0]);
    // Lo que jugó el club manda sobre lo que se simuló aparte.
    for (const q of rec.copas) { const { key, m } = copa(q.t); sumar(p, key, m, year, q.w[0]); }
    for (const [key, { m, w }] of cat) if (w) sumar(p, key, m, year, w);
    for (const [t, name] of rec.otros) if (!by.has(t)) { const id = find(name), { key, m } = copa(t); if (id) sumar(p, key, m, year, id); }
    const from = year - KEEP_PALMARES; if (from > 0) for (const [key, t] of Object.entries(p)) if (t.y.some((v, i) => i % 2 === 0 && v <= from)) {
        const l = historial(t).reverse().filter((q) => q.n > from); if (!l.length) { delete p[key]; continue; }
        t.c = []; t.y = []; for (const q of l) sumar(p, key, t, q.n, q.w);
    }
    return p;
}
/** Empieza otro año, con los campeones del que termina ya anotados. */
export function pasarDeAnio(prev: Career): Career { if (!prev.closed) return prev; const c = copy(prev); c.palm = palmaresDe(prev); c.vidas = anotarVidas(prev); return nextSeason(c); }

/** Los campeones de un torneo, el último primero. */
export function historial(t: Torneo): { n: number; w: string }[] { const out: { n: number; w: string }[] = []; for (let i = 0; i < t.y.length; i += 2) out.push({ n: t.y[i], w: t.c[t.y[i + 1]] }); return out.sort((a, b) => b.n - a.n); }
/** Los que más veces lo ganaron. */
export function masGanadores(t: Torneo): { w: string; n: number }[] { const by = new Map<string, number>(); for (const q of historial(t)) by.set(q.w, (by.get(q.w) ?? 0) + 1); return [...by].map(([w, n]) => ({ w, n })).sort((a, b) => b.n - a.n); }
/** Las temporadas anotadas, la última primero. */
export const temporadas = (p: Palmares): number[] => [...new Set(Object.values(p).flatMap((t) => t.y.filter((_, i) => i % 2 === 0)))].sort((a, b) => b - a);

export type Sitio = 'mundo' | 'tuya' | 'paises';
export interface Ganador { key: string; t: Torneo; w: string }
/** Un país, o un grupo de torneos. `code`: el del país, para la bandera. */
export interface Grupo { id: string; name: string; code?: string; l: Ganador[] }
const MIOS = 'Tus campeonatos', ORDEN = ['Selecciones', 'Juveniles', COPAS, 'Ligas de varios países', MIOS];
/** Los campeones de una temporada, ordenados para encontrarlos: lo internacional, la pirámide propia y país por país. */
export function delAnio(c: Career, p: Palmares, season: number): Record<Sitio, Grupo[]> {
    const out: Record<Sitio, Grupo[]> = { mundo: [], tuya: [], paises: [] }, force = new Map(CLUBS[c.sport].filter((q) => q.group === 'sel' && q.gender === c.gender).map((q) => [countryOf(q.id, 'sel'), q.level]));
    for (const [key, t] of Object.entries(p)) {
        const w = historial(t).find((q) => q.n === season)?.w; if (!w) continue;
        const at: Sitio = t.l === 'tuya' ? 'tuya' : /^(internacional|mundial-|propios)/.test(t.l) ? 'mundo' : 'paises', region = t.l.startsWith('r:');
        const name = at === 'mundo' ? (t.l === 'mundial-sel' ? 'Selecciones' : t.l === 'mundial-clubes' ? COPAS : t.l === 'propios' ? MIOS : t.p) : at === 'tuya' ? (/opas/.test(t.p) ? 'Copas' : 'Ligas') : region ? t.l.slice(2) : nombreDePais(t.l), id = at === 'paises' ? t.l : name;
        let g = out[at].find((q) => q.id === id); if (!g) out[at].push(g = { id, name, ...(at === 'paises' && !region ? { code: t.l } : {}), l: [] });
        g.l.push({ key, t, w });
    }
    const first = (q: Ganador) => (q.t.p === 'Tu liga' && at(q) === 0 ? 0 : 1), at = (q: Ganador) => q.t.t ?? 0, copa = (q: Ganador) => Number(/opas/.test(q.t.p)), mundial = (q: Ganador) => Number(!q.t.l.startsWith('mundial-'));
    for (const l of Object.values(out)) for (const g of l) g.l = g.l.map((q, i) => ({ q, i })).sort((a, b) => mundial(a.q) - mundial(b.q) || copa(a.q) - copa(b.q) || at(a.q) - at(b.q) || first(a.q) - first(b.q) || a.i - b.i).map(({ q }) => q);
    out.mundo.sort((a, b) => ORDEN.indexOf(a.id) - ORDEN.indexOf(b.id)); out.tuya.sort((a, b) => Number(a.id === 'Copas') - Number(b.id === 'Copas'));
    const rank = (g: Grupo) => (g.id === 'ARG' ? Infinity : force.get(g.id) ?? 0); out.paises.sort((a, b) => rank(b) - rank(a) || a.name.localeCompare(b.name));
    return out;
}
/** Los torneos que más se miran, para el resumen: los mundiales y las copas grandes de clubes. */
const GRANDES = ['Mundial de selecciones', 'Mundial de Clubes', 'Libertadores', 'Liga de Campeones', 'Champions Cup', 'Rugby Championship', 'Seis Naciones', 'Sudamericana'];
export const grandes = (q: Record<Sitio, Grupo[]>, skip: readonly string[] = []): Ganador[] => { const all = q.mundo.flatMap((g) => g.l).filter((x) => !skip.includes(x.t.n)), top = GRANDES.flatMap((n) => all.find((x) => x.t.n === n) ?? []); return [...top, ...all.filter((x) => !top.includes(x))].slice(0, 4); };
/** Si lo guardado se puede mostrar: lo usa la copia de seguridad. */
export const soundPalmares = (p: unknown): boolean => p === undefined || (!!p && typeof p === 'object' && !Array.isArray(p) && Object.values(p as Palmares).every((t) => !!t && [t.n, t.l, t.p].every((v) => typeof v === 'string' && v.length < 200) && (t.z === undefined || typeof t.z === 'string') && (t.t === undefined || typeof t.t === 'number') && Array.isArray(t.c) && t.c.every((v) => typeof v === 'string' && v.length < 200) && Array.isArray(t.y) && t.y.length % 2 === 0 && t.y.every((v, i) => Number.isInteger(v) && (i % 2 === 0 || !!t.c[v]))));
