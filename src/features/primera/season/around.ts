/*
 * Los otros torneos: lo que pasa en las demás ligas mientras se juega la propia. No se guarda ningún resultado: salen
 * de la semilla de la temporada, partido por partido, así que la misma fecha da siempre lo mismo. Puro.
 */
import { createRng, hashSeed } from '../../career/engine/random.ts';
import { LEAGUES } from '../data/leagues.ts';
import { isInner, landZone } from '../data/within.ts';
import type { Gender, Sport } from '../data/model.ts';
import type { Region } from '../data/regions.ts';
import type { Zone } from './zones.ts';
import { quick, seeded, splitRounds, table, winnerOf, type Result, type Row } from './league.ts';

/** La tabla de una liga con conferencias: los primeros de cada una van arriba y después el resto, por puntos. */
export function leadersUp(rows: Row[], of: string[][]): Row[] { const lead = new Set(of.map((z) => rows.find((r) => z.includes(r.id))?.id)); return [...rows.filter((r) => lead.has(r.id)), ...rows.filter((r) => !lead.has(r.id))]; }
/** Una liga antes de jugarse. */
export interface Tour {
    id: string; name: string; zone: string; group: 'tuya' | 'copa' | 'pais' | 'mundo'; /** Qué división de la carrera es, o -1. */ tier: number;
    ids: string[]; rounds: [string, string][][]; /** Mata-mata desde el principio: `ids` va del más fuerte al más flojo. */ knockout?: boolean;
    /** Cuántos juegan los playoffs, suben y bajan, y a dónde. */ cut: number; up: number; down: number; to?: string;
    /** Los que juegan otra rueda después de la primera. */ top?: number; /** El bonus ofensivo es por tres tries de diferencia. */ gap?: boolean; /** Qué da cada puesto, si no sale de la liga. */ zones?: (Zone | null)[];
    /** De qué región es, en Mi Club. */ region?: Region; /** La división a la que pertenece, si es uno de sus grupos. */ sub?: string; /** Se jugó antes que el torneo propio, en la primera etapa del año. */ past?: boolean;
    /** Las conferencias, y cómo se llaman. */ conf?: { names: string[]; of: string[][] }; /** Con qué liga cruza los playoffs. `cut` cuenta a los de las dos. */ mix?: string;
}
export interface Around extends Tour {
    /** Fechas jugadas. */ now: number; results: Result[]; rows: Row[];
    /** Los cruces por el título, de la primera ronda a la final. */ ko: Result[][];
    /** Recién cuando termina. */ champion: string | null; /** Los clasificados, del primero al último, si no salen solo de esta tabla. */ seeds?: string[];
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
    const game = (key: string, h: string, a: string, knockout = false) => quick(sport, h, a, lv.get(h)!, lv.get(a)!, createRng(hashSeed(`${seed}:${t.id}:${key}:${h}:${a}`)), knockout);
    const play = (rs: [string, string][][], from: number) => rs.slice(from, now).flatMap((l, r) => l.map(([h, a]) => game(String(from + r), h, a)));
    let results = play(t.rounds, 0);
    if (t.top) { t = { ...t, rounds: splitRounds(sport, t.ids, results, t.top, t.gap) }; results = [...results, ...play(t.rounds, t.rounds.length - t.top + 1)]; }
    const flat = table(sport, t.ids, results, false, t.gap), rows = t.conf ? leadersUp(flat, t.conf.of) : flat, ko: Result[][] = [];
    let champion: string | null = null;
    if (t.knockout) {
        let next = openKo(t.ids);
        for (let left = done >= 1 ? 9 : Math.min(koDays(t.ids.length) - 1, Math.floor(koDays(t.ids.length) * done + 0.2)); left > 0 && next.pairs.length; left--) { const day = next.pairs.map(([h, a]) => game(`copa${next.pairs.length}${next.byes.length}`, h, a, true)); ko.push(day); next = stepKo(next, day); }
        if (!next.pairs.length) champion = next.byes[0];
        return { ...t, now: ko.length, results, rows: [], ko, champion };
    }
    // Los playoffs cruzados se juegan aparte, cuando terminan las dos ligas.
    if (t.mix) return { ...t, now, results, rows, ko, champion };
    if (now === t.rounds.length && rows.length) {
        const q = playKo(rows.slice(0, t.cut).map((r) => r.id), at - now, (key, h, a) => game(key, h, a, true)), left = q.left; ko.push(...q.ko);
        // Hasta la final no hay campeón. Sin playoffs, es el primero de la tabla.
        if (left.length < 2) champion = left[0] ?? rows[0].id;
    }
    return { ...t, now, results, rows, ko, champion };
}
/** Las ligas más altas de las otras zonas, sin las que ya están en la pirámide propia. Los circuitos de adentro de un país se siguen solo desde ese país. */
export function elsewhere(sport: Sport, gender: Gender, mine: string[]) {
    const home = new Set(LEAGUES[sport].filter((l) => mine.includes(l.id)).map((l) => landZone(l.zone)));
    return LEAGUES[sport].filter((l) => !l.up && l.gender === gender && !mine.includes(l.id) && (!isInner(l.zone) || home.has(landZone(l.zone))));
}
/** Cuántos bajan de una liga que no es de la pirámide propia. */
export const relegated = (sport: Sport, id: string, n: number) => Math.min(Math.max(1, Math.floor(n / 4)), LEAGUES[sport].filter((l) => l.up === id).reduce((v, l) => v + l.swap, 0));
