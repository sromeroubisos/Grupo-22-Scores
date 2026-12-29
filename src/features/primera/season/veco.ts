/*
 * El «Veco» Villegas: el torneo de los campeones M19 de la Argentina. Ocho clubes, dos zonas de cuatro a una rueda y la
 * final entre los primeros, como en 2024 y 2025. Va uno por región y dos del NOA, que lo organiza. Puro y determinista.
 */
import { createRng, hashSeed } from '../../career/engine/random.ts';
import { leagueById } from '../data/leagues.ts';
import { findClub } from '../data/model.ts';
import { fixture, table, type Result, type Row } from './league.ts';

export const VECO = 'Veco Villegas';
const NOA = 'ar-noa-a', LIGAS = [NOA, 'ar-urba-top14', 'ar-centro-top10', 'ar-litoral-top10', 'ar-oeste-oro', 'ar-nea-a', 'ar-pampeana-a'];
/** Si el campeón M19 de esa liga va al torneo. */
export const vaAlVeco = (liga: string | undefined) => !!liga && LIGAS.includes(liga);
/** Las dos zonas del año. `mio`: el campeón de la liga propia, que ya se sabe. */
export function zonasVeco(seed: number, mio?: { liga: string; id: string }): [string[], string[]] {
    const out: [string[], string[]] = [[], []];
    const elige = (liga: string, no: string[]) => { const l = (leagueById('rugby', liga)?.clubs ?? []).filter((id) => findClub('rugby', id) && !no.includes(id)).slice(0, 8); return l[createRng(hashSeed(`${seed}:veco:${liga}:${no.length}`)).weighted(l.map((_, i) => i), (i) => 10 - i)]; };
    const van = LIGAS.map((l) => (mio?.liga === l ? mio.id : elige(l, []))), dos = elige(NOA, [van[0]]), rng = createRng(hashSeed(`${seed}:veco`));
    out[0].push(van[0]); out[1].push(dos);
    const resto = van.slice(1); while (resto.length) { const id = resto.splice(rng.int(0, resto.length - 1), 1)[0]; out[out[0].length <= out[1].length ? 0 : 1].push(id); }
    return out;
}
export interface Veco { zonas: [string[], string[]]; rounds: [string, string][][]; results: Result[]; tables: [Row[], Row[]]; /** Los primeros, cuando terminan las zonas. */ final: [string, string] | null; jugada: Result | null; campeon: string | null }
/** El torneo hasta la fecha `k`: tres de zona y la final. `juega`: cómo sale un partido. */
export function jugarVeco(zonas: [string[], string[]], k: number, juega: (k: number, h: string, a: string, ko: boolean) => Result): Veco {
    const by = zonas.map((z) => fixture(z, false)), rounds = by[0].map((r, i) => [...r, ...by[1][i]]), results = rounds.slice(0, k).flatMap((r, i) => r.map(([h, a]) => juega(i, h, a, false)));
    const tables = zonas.map((z) => table('rugby', z, results.filter((r) => z.includes(r.h)))) as [Row[], Row[]], final: [string, string] | null = k >= 3 ? [tables[0][0].id, tables[1][0].id] : null, jugada = final && k > 3 ? juega(3, final[0], final[1], true) : null;
    return { zonas, rounds, results, tables, final, jugada, campeon: jugada && (jugada.w === 1 || (jugada.w === undefined && jugada.as > jugada.hs) ? jugada.a : jugada.h) };
}
