/*
 * Los planteles de los torneos de época. Los nombres, los puestos y las edades son los de las listas de cada torneo o,
 * donde no hubo una lista, los de la gente que por su carrera estaba ese año en ese club (`scripts/primera/epoca.mts`).
 * Las valoraciones son una estimación nuestra, repartida alrededor del nivel que el torneo le da a cada equipo. Los
 * lugares que nadie conocido ocupa quedan con jugadores inventados. Puro.
 */
import { createRng, hashSeed } from '../../career/engine/random.ts';
import { makePlayer, makeSquad, named, POSITIONS, starPlayer, type Club, type Player, type Pos, type Sport } from './model.ts';
import { EPOCA_SQUADS } from './squads.epoca.generated.ts';
import { readRows, RUGBY_ROWS, type RealSquad } from './squads.ts';

/** El orden de los puestos en una lista de hockey. */
export const HOCKEY_ROWS: Pos[] = ['AR', 'DF', 'VO', 'DL'];
/** La gente que de verdad estaba en ese equipo ese año. Sin lista, no hay. */
export function epocaOf(sport: Sport, torneo: string, id: string): RealSquad | undefined {
    const t = Object.hasOwn(EPOCA_SQUADS, torneo) ? EPOCA_SQUADS[torneo] : undefined;
    return t && Object.hasOwn(t, id) ? readRows(t[id], sport === 'rugby' ? RUGBY_ROWS : HOCKEY_ROWS) : undefined;
}
/** Cuántos de los que se conocen hay en el plantel de un equipo. */
export const epocaCount = (sport: Sport, torneo: string, id: string) => Object.values(epocaOf(sport, torneo, id) ?? {}).reduce((n, l) => n + l.length, 0);

/** El equipo de un torneo de época: los del partido y, aparte, los demás del plantel que se conocen. */
export function epocaSquad(sport: Sport, torneo: string, club: Club, level: number, formation: string, land: string, seven = false): { team: Player[]; rest: Player[] } {
    const seed = `epoca:${torneo}:${club.id}`, main = makeSquad(sport, seed, level, club.gender, formation, 0, land), l = epocaOf(sport, torneo, club.id);
    if (!l) return { team: main, rest: [] };
    const others = (from: Partial<Record<Pos, number>>) => POSITIONS[sport].flatMap((pos) => (l[pos] ?? []).slice(from[pos] ?? 0).map((q, n) => woman(starPlayer(`${seed}-r${pos}${n}`, pos, q, land), club)));
    if (seven) {
        // En un seven son diez o doce: juegan ellos, y solo se completa lo que falte.
        const all = others({}), rng = createRng(hashSeed(`relleno:${seed}`)), fill: Pos[] = ['TL', 'WI', 'MS', 'CE', 'HO', 'AP', 'TL', 'WI', 'CE', 'PI', 'MS', 'FB'];
        for (let i = 0; all.length < 12; i++) all.push(makePlayer(rng, `${seed}-x${i}`, fill[i], level - 9, club.gender, undefined, land));
        return { team: all, rest: [] };
    }
    const at: Partial<Record<Pos, number>> = {}; for (const p of main) at[p.pos] = (at[p.pos] ?? 0) + 1;
    return { team: named(main, l, land), rest: others(at) };
}
/** Las jugadoras llevan el pelo de las jugadoras. */
const woman = (p: Player, club: Club): Player => (club.gender === 'f' ? { ...p, look: { ...p.look, style: 3 } } : p);
