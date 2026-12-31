/*
 * Un torneo de franquicias a medida: las de siempre más todas las que se quieran crear, repartidas en las divisiones que se
 * quieran. Cada franquicia tiene su región y su plantel sale de los clubes de ahí, de los que quedan libres. El torneo se guarda
 * como una liga armada a mano: el del juego no cambia. Puro.
 */
import { createRng, hashSeed } from '../../career/engine/random.ts';
import { inventClub } from '../data/invent.ts';
import { LEAGUES, LEAST, leagueById, type OwnDivision } from '../data/leagues.ts';
import { clubTactics, findClub, ovr, rearrange, teamLevel, type Club, type Player } from '../data/model.ts';
import { aMedida, armar, juntar, type Corte } from './mi-liga.ts';
import { at, complete, fullName, roundOut, zoneById } from './plantel.ts';
import { mundo } from './zonas.ts';

/** Lo que da un plantel de una región fuerte de clubes, con el que se comparan las demás. */
const FUERTE = 67;
const LUGAR: Record<string, string> = { 'super-rugby': 'NZL AUS FIJ SAM TGA JPN', 'currie-premier': 'RSA NAM ZIM KEN', urc: 'IRL WAL SCO ITA', 'us-mlr': 'USA CAN' };
/** Con cuánto juega la mayoría de los equipos de ese torneo. */
export const nivelDe = (torneo: string) => { const l = leagueById('rugby', torneo)?.clubs ?? []; return l.length ? l.reduce((v, id) => v + (findClub('rugby', id)?.level ?? 60), 0) / l.length : 60; };

/** El torneo de franquicias en el que juega ese equipo, o el de su región si todavía no entró a ninguno. */
export const torneoCon = (club: string, zona: string) => LEAGUES.rugby.find((l) => l.fran && l.clubs.includes(club))?.fran ?? (mundo().some((z) => z.id === zona) ? Object.entries(LUGAR).find(([, l]) => l.includes(zoneById(zona)!.land))?.[0] ?? 'supercopa' : 'sra');

/** Cuarenta jugadores de los clubes de esa región que no estén en `ocupados`, que son otros equipos. Las regiones con más nivel arman mejores equipos. */
export function plantelDe(q: { seed: string; zona: string; torneo: string; ocupados: string[]; /** Nombres que ya salieron en otra. */ fuera?: ReadonlySet<string> }): Player[] {
    const z = zoneById(q.zona)!, n = hashSeed(`franquicia:${q.seed}:${q.zona}`), libres = complete(n, q.zona, [], q.ocupados, q.fuera).map((x) => x.p), medio = libres.length ? libres.reduce((v, p) => v + ovr(p), 0) / libres.length : FUERTE - 5;
    // Con muchas franquicias de la misma región se acaba la gente de los clubes: los lugares que faltan son inventados.
    const all = rearrange('rugby', roundOut(q.seed, libres, Math.round(medio), z.land), 'xv'), base = teamLevel('rugby', all, 'xv');
    const want = Math.round(nivelDe(q.torneo) - 2 + Math.max(-8, Math.min(2, (base - FUERTE) / 2)));
    // Al nivel del torneo: todos se mueven lo mismo, y las diferencias entre ellos quedan.
    let l = all; for (let k = 0; k < 4 && Math.abs(want - teamLevel('rugby', l, 'xv')) >= 0.5; k++) { const by = want - teamLevel('rugby', l, 'xv'); l = l.map((p) => at(p, ovr(p) + by, p.pot + by)); }
    return l.map((p, i) => ({ ...p, id: `fr-${n.toString(36)}-${i}`, ...(z.land === 'ARG' ? {} : { from: p.from ?? z.land }) }));
}
/** Una franquicia nueva, con nombre, camiseta y plantel. `ocupados`: los equipos a los que no se les saca a nadie. */
export function crearFranquicia(q: { seed: string; torneo: string; zona: string; ocupados: string[]; nombres: string[]; /** Los que se sugieren primero. */ sugeridos?: string[]; fuera?: ReadonlySet<string> }): Club {
    const z = zoneById(q.zona)!, c = inventClub('rugby', 'm', z.land, 60, `fran:${q.seed}`, q.nombres), libres = (q.sugeridos ?? []).filter((n) => !q.nombres.includes(n)), name = libres.length ? createRng(hashSeed(`nombre:${q.seed}`)).pick(libres) : c.name;
    const squad = plantelDe(q), tactics = { ...clubTactics('rugby', c), formation: 'xv' };
    return { ...c, name, short: name.replace(/[^\p{L}]/gu, '').slice(0, 3).toUpperCase(), zona: q.zona, tactics, squad, level: Math.round(teamLevel('rugby', squad, 'xv')) };
}
/** Varias de una vez, una por región de la lista, dando la vuelta. Nadie juega en dos. */
export function crearVarias(q: { seed: string; torneo: string; zonas: string[]; cuantas: number; ocupados: string[]; nombres: string[]; sugeridos?: string[] }): Club[] {
    const out: Club[] = [], usados = new Set<string>();
    for (let i = 0; i < q.cuantas; i++) {
        const c = crearFranquicia({ ...q, seed: `${q.seed}-${i}`, zona: q.zonas[i % q.zonas.length], nombres: [...q.nombres, ...out.map((x) => x.name)], fuera: usados });
        for (const p of c.squad!) usados.add(fullName(p)); out.push(c);
    }
    return out;
}
export const ocupadosDe = (torneo: string, creadas: string[]) => [...(leagueById('rugby', torneo)?.clubs ?? []), ...creadas];
/** Los clubes del torneo en `n` divisiones, los más fuertes arriba. */
export function enDivisiones(ids: string[], n: number): string[][] {
    const l = juntar('rugby', [], ids), k = Math.max(1, Math.min(n, Math.floor(l.length / LEAST)));
    return aMedida(l, Array.from({ length: k }, (_, i) => Math.floor(l.length / k) + Number(i < l.length % k)));
}
/** El torneo listo para guardar. */
export const armarTorneo = (q: { torneo: string; name: string; divs: string[][]; code: string; cada: Corte[] }): OwnDivision[] =>
    armar({ sport: 'rugby', gender: 'm', name: q.name, ligas: [q.torneo], divs: q.divs, swap: 2, molde: {}, cada: q.cada, code: q.code }).map((d) => ({ ...d, fran: q.torneo }));
