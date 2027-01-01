/*
 * «Tu liga»: juntar los clubes de las ligas que se quieran en un solo lugar y repartirlos en divisiones, de la más fuerte a la más
 * floja, con ascensos y descensos. Cada división es una de las armadas a mano: se guarda, se cambia y se vuelve a usar como esas. Puro.
 */
import { caben, LEAST, leagueById, MAX_TABLA, OWN_DIVISION, partOf, systemOf, type Fmt, type OwnDivision, type RealLeague } from '../data/leagues.ts';
import { findClub, type Gender, type Sport } from '../data/model.ts';
import { drawConf, fitConf } from './real.ts';

/** Cuántos clubes entran en una división con una sola tabla, y cuántas divisiones en una liga. */
export const POR_DIVISION = MAX_TABLA, DIVISIONES = 24;
/** Cuántas divisiones armadas a mano se guardan, entre todas las ligas. */
export const MAX_PROPIAS = 72;
const CORTES = [16, 8, 6, 4, 2, 0];
const ORDEN = ['Primera', 'Segunda', 'Tercera', 'Cuarta', 'Quinta', 'Sexta', 'Séptima', 'Octava', 'Novena', 'Décima'];
/** Cómo se llama la división `i`. */
export const nombreDe = (i: number) => ORDEN[i] ?? `División ${i + 1}`;
/** El formato sin los clubes: es lo que se vuelve a usar en otra liga. `conf` son cuántas conferencias, y `cross`, cuántos partidos contra cada una de las otras. */
export interface Molde { laps?: 1 | 2; cut?: number; dos?: boolean; ko?: Fmt['ko']; conf?: number; cross?: number; mode?: 'grupos' | 'general'; /** Cómo se sube, el punto bonus y las fechas de más. */ sube?: Fmt['sube']; bonus?: Fmt['bonus']; mas?: number; top?: number }
export const moldeDe = (f: Fmt | undefined): Molde => (f ? { ...(f.laps ? { laps: f.laps } : {}), ...(f.cut === undefined ? {} : { cut: f.cut }), ...(f.dos ? { dos: true } : {}), ...(f.ko ? { ko: f.ko } : {}), ...(f.sube ? { sube: f.sube } : {}), ...(f.bonus ? { bonus: f.bonus } : {}), ...(f.mas ? { mas: f.mas } : {}), ...(f.top ? { top: f.top } : {}), ...(f.conf ? { conf: f.conf.of.length, cross: f.conf.cross, ...(f.conf.mode ? { mode: f.conf.mode as 'grupos' | 'general' } : {}) } : {}) } : {});
/** Ese formato puesto en estos clubes: lo que no entra por la cantidad, se achica. */
export function conMolde(sport: Sport, q: Molde, clubs: string[], /** Con cuántos se va a jugar, si no son esos. */ size = clubs.length): Fmt | undefined {
    const n = q.conf && q.conf > 1 && q.conf * 3 <= size ? q.conf : 0, c = n ? drawConf(sport, clubs, n, Math.min(q.cross ?? 1, Math.floor(size / n))) : null;
    const f: Fmt = { ...(q.laps ? { laps: q.laps } : {}), ...(q.cut === undefined ? {} : { cut: CORTES.find((x) => x <= q.cut! && x <= size && (!x || !n || q.mode === 'general' || x >= n)) ?? 0 }), ...(q.dos ? { dos: true } : {}), ...(q.ko && (q.ko === 'sorteo' || n) ? { ko: q.ko } : {}), ...(q.sube && !q.dos ? { sube: q.sube } : {}), ...(q.bonus ? { bonus: q.bonus } : {}), ...(q.mas && !n ? { mas: q.mas } : {}), ...(q.top && q.top < size && !n ? { top: q.top } : {}), ...(c ? { conf: { ...c, ...(q.mode ? { mode: q.mode } : {}) } } : {}) };
    return Object.keys(f).length ? f : undefined;
}
/** Todos los clubes de esas ligas, con las divisiones que cuelgan de cada una, del más fuerte al más flojo. `mas` son otros que ya estaban. */
export function juntar(sport: Sport, ligas: string[], mas: string[] = []): string[] {
    const l = [...new Set([...ligas.flatMap((id) => systemOf(sport, id)).flatMap((q) => q.clubs), ...mas])].map((id) => findClub(sport, id)).filter((c) => !!c);
    return l.sort((a, b) => b!.level - a!.level || a!.id.localeCompare(b!.id)).map((c) => c!.id);
}
/** En cuántas divisiones conviene repartirlos: de unos catorce, sin que ninguna se pase. */
export const convienen = (clubs: number) => Math.max(1, Math.min(DIVISIONES, Math.ceil(clubs / 14)));
/** Reparte parejo, los más fuertes arriba. Con `por` van exactamente esos en cada una, y los que sobran, que son los más flojos, quedan afuera. */
export function repartir(clubs: string[], divisiones: number, por?: number): string[][] {
    const n = Math.max(1, Math.min(DIVISIONES, divisiones, Math.floor(clubs.length / LEAST) || 1)), size = por ? Math.min(por, POR_DIVISION) : 0, out: string[][] = []; let at = 0;
    for (let i = 0; i < n; i++) { const k = size || Math.min(POR_DIVISION, Math.floor(clubs.length / n) + Number(i < clubs.length % n)), g = clubs.slice(at, at + k); at += k; if (g.length >= LEAST) out.push(g); }
    return out;
}
/** Los más fuertes arriba, con cada división del tamaño que se le pidió. Nunca deja a una de las que siguen sin los clubes que le hacen falta. */
export function aMedida(clubs: string[], sizes: number[]): string[][] {
    let at = 0;
    return sizes.map((n, i) => { const k = Math.max(LEAST, Math.min(n, clubs.length - at - LEAST * (sizes.length - 1 - i))), g = clubs.slice(at, at + k); at += k; return g; });
}
/** Hasta cuántos clubes puede tener la división `i`, con las de arriba como están. */
export const hastaCuantos = (total: number, sizes: number[], i: number, f?: Fmt) => Math.min(caben(f), total - sizes.slice(0, i).reduce((v, n) => v + n, 0) - LEAST * (sizes.length - 1 - i));
/** El mismo formato con los clubes que hay hoy: los grupos se completan o se achican, y lo que no entra se saca. */
export function calzar(f: Fmt | undefined, clubs: string[]): Fmt | undefined {
    if (!f) return undefined;
    const { conf, menos, ...q } = structuredClone(f), z = conf && conf.of.length * 3 <= clubs.length ? fitConf(conf, clubs) : null, left = Object.entries(menos ?? {}).filter(([id]) => clubs.includes(id)), o: Fmt = { ...q, ...(z ? { conf: { ...z, cross: Math.min(z.cross, ...z.of.map((g) => g.length)) } } : {}), ...(left.length ? { menos: Object.fromEntries(left) } : {}) };
    if (o.cut) o.cut = CORTES.find((x) => x <= o.cut! && x <= clubs.length && (!x || !z || z.mode === 'general' || x >= z.of.length)) ?? 0;
    if (!z && o.ko && o.ko !== 'sorteo') delete o.ko;
    return Object.keys(o).length ? o : undefined;
}
/** Cómo es una división, aparte de sus clubes: cómo se juega y cuántos suben de ella, directo y por play-out. */
export interface Corte { fmt?: Fmt; swap: number; ac: number }
/** Cuántos pueden cambiar entre dos divisiones, sumando directos y play-out. */
export const cambian = (arriba: number, abajo: number) => Math.max(1, Math.min(4, Math.floor(arriba / 3), Math.floor(abajo / 3)));
/** Dónde queda en la lista de ligas: con las del lugar de donde viene la mayoría. */
function zona(sport: Sport, ligas: string[]): string {
    const n = new Map<string, number>(); for (const id of ligas) { const l = leagueById(sport, id); if (l) n.set(partOf(l.zone), (n.get(partOf(l.zone)) ?? 0) + 1); }
    return [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? 'Argentina';
}
/** Las divisiones listas para guardar, una colgada de la otra. `code` las distingue de las demás. */
export function armar(q: { sport: Sport; gender: Gender; name: string; ligas: string[]; divs: string[][]; swap: number; molde: Molde; code: string; /** Cómo es cada una, si no son todas iguales. */ cada?: Corte[] }): OwnDivision[] {
    const zone = zona(q.sport, q.ligas), id = (i: number) => `${OWN_DIVISION}${q.code}-${i}`;
    return q.divs.map((clubs, i) => { const x = q.cada?.[i], fmt = x ? calzar(x.fmt, clubs) : conMolde(q.sport, q.molde, clubs), most = i ? cambian(q.divs[i - 1].length, clubs.length) : 0, ac = x ? Math.min(x.ac, most) : 0, tope = Math.floor(Math.min(clubs.length, q.divs[i - 1]?.length ?? clubs.length) / 2); return { id: id(i), name: q.divs.length > 1 ? `${q.name}, ${nombreDe(i)}` : q.name, zone, gender: q.gender, up: i ? id(i - 1) : null, down: null, swap: x ? Math.min(x.swap, most - ac) : i ? Math.max(1, Math.min(q.swap, tope)) : 0, ...(ac ? { ac } : {}), clubs, ...(fmt ? { fmt } : {}) }; });
}
/** Al cambiar una liga con nombres propios o con dos ramas, cada división conserva el suyo y a cuál asciende. Si cambió la cantidad, queda una debajo de la otra. */
export function comoEstaba(nuevas: OwnDivision[], was: OwnDivision[]): OwnDivision[] {
    if (nuevas.length !== was.length) return nuevas;
    return nuevas.map((d, i) => { const w = was[i], at = was.findIndex((x) => x.id === w.up), fin = parteDe(w.name); return { ...d, ...(fin ? { name: `${d.name.split(', ')[0]}, ${fin}` } : {}), ...(i && at >= 0 && at < i ? { up: nuevas[at].id } : {}) }; });
}
/** El nombre de la división, sin el de la liga. */
export const parteDe = (name: string) => name.split(', ').slice(1).join(', ');
/** Suma un club a la división `to`, o lo saca si ya estaba. Si jugaba en otra de la liga, la deja; ninguna queda con menos de los que hacen falta. */
export function poner(divs: string[][], to: number, id: string, max = POR_DIVISION): string[][] {
    const at = divs.findIndex((d) => d.includes(id)); if (at >= 0 && divs[at].length <= LEAST) return divs; if (at !== to && divs[to].length >= max) return divs;
    return divs.map((d, i) => (i === at ? d.filter((x) => x !== id) : i === to ? [...d, id] : d));
}
/** Las ligas armadas a mano que no cuelgan de otra: las que se juegan enteras. */
export const tuyas = (l: RealLeague[], gender: Gender) => l.filter((q) => q.own && !q.up && q.gender === gender);
