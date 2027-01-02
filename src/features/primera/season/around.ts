/*
 * Los otros torneos: lo que pasa en las demás ligas mientras se juega la propia. No se guarda ningún resultado: salen
 * de la semilla de la temporada, partido por partido, así que la misma fecha da siempre lo mismo. Puro.
 */
import { createRng, hashSeed } from '../../career/engine/random.ts';
import { LEAGUES, type CupForm, type Fmt, type KoForm, type RealLeague } from '../data/leagues.ts';
import type { Conf } from '../data/eras.ts';
import { emptyBracket, type Stage } from './bracket.ts';
import { isInner, landZone } from '../data/within.ts';
import type { Gender, Sport } from '../data/model.ts';
import type { Region } from '../data/regions.ts';
import type { Zone } from './zones.ts';
import { fixture, quick, quick7, seeded, splitRounds, table, winnerOf, type Result, type Row } from './league.ts';

/** La tabla de una liga con conferencias: los primeros de cada una van arriba y después el resto, por puntos. */
export function leadersUp(rows: Row[], of: string[][]): Row[] { const lead = new Set(of.map((z) => rows.find((r) => z.includes(r.id))?.id)); return [...rows.filter((r) => lead.has(r.id)), ...rows.filter((r) => !lead.has(r.id))]; }
/** La tabla con conferencias, según cómo se eligió ordenarla. Los primeros son siempre los que clasifican: con una tabla por conferencia van los punteros, los segundos y así. */
export function sortConf(rows: Row[], q: Pick<Conf, 'of' | 'mode'>): Row[] {
    if (q.mode === 'general') return rows;
    if (q.mode !== 'grupos') return leadersUp(rows, q.of);
    const place = new Map(q.of.flatMap((z) => rows.filter((r) => z.includes(r.id)).map((r, i): [string, number] => [r.id, i])));
    return rows.slice().sort((a, b) => place.get(a.id)! - place.get(b.id)!);
}
/** Dónde va cada clasificado en el cuadro, de arriba hacia abajo. */
const SLOTS: Record<number, number[]> = { 2: [0, 1], 4: [0, 3, 1, 2], 6: [0, 3, 4, 1, 2, 5], 8: [0, 7, 3, 4, 1, 6, 2, 5], 16: [0, 15, 7, 8, 3, 12, 4, 11, 1, 14, 6, 9, 2, 13, 5, 10] };
/** Las maneras de armar el cuadro que entran con ese corte. Las que miran las conferencias, solo con una tabla para cada una y si pasan los mismos de todas. */
export function koForms(cut: number, q?: Pick<Conf, 'of' | 'mode'> | null): (KoForm | '')[] {
    const k = q?.mode === 'grupos' ? q.of.length : 0, each = k ? cut / k : 0;
    return [...(cut > 1 ? ['' as const] : []), ...(cut > 2 ? ['sorteo' as const] : []), ...(k === 2 && cut > 2 && Number.isInteger(each) ? ['cruce' as const] : []), ...(cut > 2 && (each === 2 || each === 4 || (each === 3 && k === 2)) ? ['conf' as const] : [])];
}
/** Los clasificados en el orden en que se arma el cuadro. `ids`, como quedaron en la tabla. Con seis, los dos que esperan en la semifinal no se sortean. */
export function koSeeds(ids: string[], ko: KoForm | null | undefined, q: Pick<Conf, 'of' | 'mode'> | null | undefined, seed: number): string[] {
    const n = ids.length; if (!ko || !koForms(n, q).includes(ko)) return ids;
    if (ko === 'sorteo') { const rng = createRng(hashSeed(`cuadro:${seed}`)), top = n === 6 ? 2 : 0, l = ids.slice(top).sort(); for (let i = l.length - 1; i > 0; i--) { const j = rng.int(0, i); [l[i], l[j]] = [l[j], l[i]]; } return [...ids.slice(0, top), ...l]; }
    const by = q!.of.map((z) => ids.filter((id) => z.includes(id))).sort((a, b) => ids.indexOf(a[0]) - ids.indexOf(b[0])), each = n / by.length;
    if (by.some((l) => l.length !== each)) return ids;
    if (ko === 'cruce') return Array.from({ length: each }, (_, i) => by.map((l) => l[i])).flat();
    const out: string[] = []; by.forEach((l, i) => SLOTS[n].slice(i * each, (i + 1) * each).sort((a, b) => a - b).forEach((at, j) => { out[at] = l[j]; }));
    return out;
}
/** Una liga antes de jugarse. */
/** El cuadro antes de que haya tabla: en lugar de clubes, el puesto de cada uno. */
export function blankBracket(cut: number, q?: Pick<Conf, 'of' | 'names' | 'mode'> | null, form?: KoForm | null, /** Los primeros que no lo juegan. */ desde = 0): Stage[] {
    if (desde) return emptyBracket(cut, (n) => `${n + desde}.º de la tabla`);
    if (!form || !koForms(cut, q).includes(form)) return q?.mode === 'grupos' && cut >= q.of.length ? emptyBracket(cut, (n) => (n <= q.of.length ? `${n}.º entre los punteros` : `${n}.º clasificado`)) : emptyBracket(cut);
    if (form === 'sorteo') return emptyBracket(cut, (n) => (cut === 6 && n < 3 ? `${n}.º de la tabla` : 'Por sorteo'));
    const of = q!.names.map((name) => Array.from({ length: cut / q!.of.length }, (_, i) => `${i + 1}.º de ${name}`)), l = koSeeds(of[0].flatMap((_, i) => of.map((z) => z[i])), form, { of, mode: 'grupos' }, 0);
    return emptyBracket(cut, (n) => l[n - 1]);
}
/** Cuántos juegan un partido de acceso por subir y por no bajar. */
export interface Lados { sube: number; baja: number }
export interface Tour {
    id: string; name: string; zone: string; group: 'tuya' | 'copa' | 'pais' | 'mundo'; /** Qué división de la carrera es, o -1. */ tier: number;
    ids: string[]; rounds: [string, string][][]; /** Mata-mata desde el principio: `ids` va del más fuerte al más flojo. */ knockout?: boolean;
    /** Cuántos juegan los playoffs, suben y bajan, y a dónde. */ cut: number; up: number; down: number; to?: string; /** Cuántos de los que suben y de los que bajan juegan antes un partido de acceso. */ po?: Lados; /** Cómo se sube, donde hay playoffs. */ sube?: Fmt['sube']; /** Una liga de abajo tiene `n` lugares propios acá: quiénes son los suyos. */ propios?: { ids: string[]; n: number; m: number };
    /** Los que juegan otra rueda después de la primera. */ top?: number; /** El bonus ofensivo es por tres tries de diferencia. */ gap?: boolean; /** Los puntos descontados. */ menos?: Record<string, number>; /** Qué da cada puesto, si no sale de la liga. */ zones?: (Zone | null)[];
    /** De qué región es, en Mi Club. */ region?: Region; /** La división a la que pertenece, si es uno de sus grupos. */ sub?: string; /** Se jugó antes que el torneo propio, en la primera etapa del año. */ past?: boolean;
    /** Las conferencias, y cómo se llaman. */ conf?: Omit<Conf, 'cross'>; /** Cómo se arma el cuadro. */ form?: KoForm; /** El formato de una copa entre varias ligas. */ cup?: CupForm; /** Con qué liga cruza los playoffs. `cut` cuenta a los de las dos. */ mix?: string; /** Juega Apertura y Clausura. */ dos?: boolean; /** Es de seven. */ siete?: true;
}
export interface Around extends Tour {
    /** Fechas jugadas. */ now: number; results: Result[]; rows: Row[];
    /** Los cruces por el título, de la primera ronda a la final. */ ko: Result[][];
    /** Recién cuando termina. */ champion: string | null; /** Los clasificados, del primero al último, si no salen solo de esta tabla. */ seeds?: string[]; /** El Apertura, si ya tiene campeón, y la tabla del torneo que se juega ahora. */ ape?: { ko: Result[][]; champion: string; rows: Row[] }; torneo?: Row[]; /** Cuántos de los partidos son del Apertura. */ corte?: number; /** Los grupos, donde los hay, y cuántos pasan. */ tables?: Row[][]; pass?: number;
}
/** Un cuadro en marcha: los cruces que siguen y los que esperan en la ronda de después. */
export interface Ko { pairs: [string, string][]; byes: string[] }
/** Arma un mata-mata. Si no son 8, 16 o 32, los más flojos juegan una ronda antes. */
export function openKo(ids: string[]): Ko {
    let size = 2; while (size * 2 <= ids.length) size *= 2;
    const extra = ids.length - size;
    if (!extra) return { pairs: seeded(ids), byes: [] };
    const low = ids.slice(size - extra);
    return { pairs: low.slice(0, extra).map((h, i) => [h, low[low.length - 1 - i]]), byes: ids.slice(0, size - extra) };
}
/** La ronda siguiente. Con un solo equipo, terminó: queda en `byes`. */
export function stepKo(k: Ko, day: Result[]): Ko {
    const won = day.map(winnerOf);
    if (k.byes.length) return { pairs: seeded([...k.byes, ...won]), byes: [] };
    if (won.length === 1) return { pairs: [], byes: won };
    return { pairs: won.flatMap((_, i) => (i % 2 ? [] : [[won[i], won[i + 1]] as [string, string]])), byes: [] };
}
/** Cuántas fechas lleva un mata-mata de `n`. */
export const koDays = (n: number) => Math.ceil(Math.log2(n));
/** Cuántas fechas tienen los playoffs de una liga en la que clasifican `cut`. */
export const cutDays = (cut: number) => (cut < 2 ? 0 : koDays(cut));
/** Los playoffs de una liga, hasta `days` fechas. Con seis, los dos primeros esperan en la semifinal. */
export function playKo(seeds: string[], days: number, game: (key: string, h: string, a: string) => Result): { ko: Result[][]; left: string[] } {
    const ko: Result[][] = []; let left = seeds;
    if (seeds.length === 6 && days > 0) { days--; const first = [[left[3], left[4]], [left[2], left[5]]].map(([h, a]) => game('ko6', h, a)); ko.push(first); left = [left[0], winnerOf(first[0]), left[1], winnerOf(first[1])]; }
    else if (seeds.length >= 2 && seeds.length !== 6) left = seeded(left).flat();
    while (left.length > 1 && days-- > 0) { const day: Result[] = []; for (let i = 0; i < left.length; i += 2) day.push(game(`ko${left.length}`, left[i], left[i + 1])); ko.push(day); left = day.map(winnerOf); }
    return { ko, left };
}
/** Una liga jugada hasta donde va el año. `done`: de 0 a 1. Los playoffs también llevan su tiempo: nadie es campeón antes de que `done` llegue a 1. */
export function playTour(sport: Sport, t: Tour, seed: number, level: (id: string) => number, done: number): Around {
    const all = t.rounds.length + (t.knockout || t.mix ? 0 : cutDays(t.cut)), at = done >= 1 ? all : Math.min(all - 1, Math.round(all * done)), now = Math.min(t.rounds.length, at), lv = new Map(t.ids.map((id) => [id, level(id)]));
    const game = (key: string, h: string, a: string, knockout = false) => (t.siete ? quick7(h, a, lv.get(h)!, lv.get(a)!, createRng(hashSeed(`${seed}:${t.id}:${key}:${h}:${a}`)), knockout) : quick(sport, h, a, lv.get(h)!, lv.get(a)!, createRng(hashSeed(`${seed}:${t.id}:${key}:${h}:${a}`)), knockout));
    const play = (rs: [string, string][][], from: number) => rs.slice(from, now).flatMap((l, r) => l.map(([h, a]) => game(String(from + r), h, a)));
    if (t.dos && t.cut > 1) {
        // Primero el Apertura con sus playoffs y después el Clausura. La tabla de siempre es la anual.
        const R = t.rounds.length, h = Math.ceil(R / 2), K = cutDays(t.cut), whole = R + K * 2, day = done >= 1 ? whole : Math.min(whole - 1, Math.round(whole * done)), a = Math.min(day, h), k1 = Math.max(0, Math.min(K, day - h)), b = Math.max(0, Math.min(R - h, day - h - K)), k2 = Math.max(0, day - R - K);
        const halves = [[0, a], [h, h + b]].map(([from, to]) => t.rounds.slice(from, to).flatMap((l, r) => l.map(([x, y]) => game(String(from + r), x, y)))), order = (l: Result[], q: { menos?: Record<string, number> } = {}) => { const o = table(sport, t.ids, l, false, t.gap, q); return t.conf ? sortConf(o, t.conf) : o; };
        const cup = (l: Result[], days: number, key: string) => { const s = koSeeds(order(l).slice(0, t.cut).map((r) => r.id), t.form, t.conf, hashSeed(`${seed}:${t.id}:${key}`)); return { s, ...playKo(s, days, (k, x, y) => game(`${key}:${k}`, x, y, true)) }; };
        const one = cup(halves[0], k1, 'ape'), ya = k1 === K, two = ya ? cup(halves[1], k2, 'cla') : null, all = halves.flat();
        return { ...t, now: a + b, results: all, corte: halves[0].length, rows: order(all, { menos: t.menos }), torneo: order(ya ? halves[1] : halves[0]), ko: two ? two.ko : one.ko, seeds: ya && !b ? [] : (two ?? one).s, champion: two && k2 === K ? two.left[0] : null, ...(ya ? { ape: { ko: one.ko, champion: one.left[0], rows: order(halves[0]) } } : {}) };
    }
    let results = play(t.rounds, 0);
    if (t.top) { t = { ...t, rounds: splitRounds(sport, t.ids, results, t.top, t.gap, t.menos) }; results = [...results, ...play(t.rounds, fixture(t.ids, false).length)]; }
    const flat = table(sport, t.ids, results, false, t.gap, { menos: t.menos }), rows = t.conf ? sortConf(flat, t.conf) : flat, ko: Result[][] = [];
    let champion: string | null = null;
    if (t.knockout) {
        let next = openKo(t.ids);
        for (let left = done >= 1 ? 9 : Math.min(koDays(t.ids.length) - 1, Math.floor(koDays(t.ids.length) * done + 0.2)); left > 0 && next.pairs.length; left--) { const day = next.pairs.map(([h, a]) => game(`copa${next.pairs.length}${next.byes.length}`, h, a, true)); ko.push(day); next = stepKo(next, day); }
        if (!next.pairs.length) champion = next.byes[0];
        return { ...t, now: ko.length, results, rows: [], ko, champion };
    }
    // Los playoffs cruzados se juegan aparte, cuando terminan las dos ligas.
    if (t.mix) return { ...t, now, results, rows, ko, champion };
    const desde = Number(t.sube === 'espera'), seeds = koSeeds(rows.slice(desde, desde + t.cut).map((r) => r.id), t.form, t.conf, hashSeed(`${seed}:${t.id}`));
    if (now === t.rounds.length && rows.length) {
        const q = playKo(seeds, at - now, (key, h, a) => game(key, h, a, true)), left = q.left; ko.push(...q.ko);
        // Hasta la final no hay campeón. Sin playoffs, es el primero de la tabla.
        if (left.length < 2) champion = desde ? rows[0].id : left[0] ?? rows[0].id;
    }
    return { ...t, now, results, rows, ko, champion, ...((t.form || desde) && now ? { seeds } : {}) };
}
/** Las ligas más altas de las otras zonas, sin las que ya están en la pirámide propia. Los circuitos de adentro de un país se siguen solo desde ese país. */
export function elsewhere(sport: Sport, gender: Gender, mine: string[]) {
    // Una liga armada con clubes que ya juegan en otra es otro formato: no se suma al mundo de las demás carreras.
    const real = new Set(LEAGUES[sport].filter((l) => !l.own).flatMap((l) => l.clubs)), home = new Set(LEAGUES[sport].filter((l) => mine.includes(l.id)).map((l) => landZone(l.zone)));
    return LEAGUES[sport].filter((l) => !l.up && l.gender === gender && !mine.includes(l.id) && !(l.own && l.clubs.some((id) => real.has(id))) && (!isInner(l.zone) || home.has(landZone(l.zone))));
}
/** Las divisiones de abajo de esas ligas, cada una después de la que tiene arriba. */
export function debajo(sport: Sport, arriba: readonly { id: string }[]) {
    const kids = new Map<string, RealLeague[]>(); for (const l of LEAGUES[sport]) if (l.up && !l.own) kids.set(l.up, [...(kids.get(l.up) ?? []), l]);
    const out: RealLeague[] = [], van = new Set(arriba.map((l) => l.id)); let fila = arriba.map((l) => l.id);
    for (let n = 0; n < 12 && fila.length; n++) { const sigue = fila.flatMap((id) => kids.get(id) ?? []).filter((l) => !van.has(l.id)).sort((a, b) => a.zone.localeCompare(b.zone, 'es') || a.name.localeCompare(b.name, 'es', { numeric: true }) || a.id.localeCompare(b.id)); sigue.forEach((l) => van.add(l.id)); out.push(...sigue); fila = sigue.map((l) => l.id); }
    return out;
}
/** Cuántos bajan de una liga que no es de la pirámide propia. */
export const relegated = (sport: Sport, id: string, n: number) => Math.min(Math.max(1, Math.floor(n / 4)), LEAGUES[sport].filter((l) => l.up === id).reduce((v, l) => v + l.swap + (l.ac ?? 0), 0));
