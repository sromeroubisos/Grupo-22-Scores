/*
 * Las uniones argentinas que no tienen equipo en el Super Rugby Américas, como franquicias para sumar: cada una con la gente de
 * sus clubes y al nivel del torneo. No se guardan: salen siempre iguales del catálogo, así que no ocupan lugar ni se pueden
 * perder. Puro.
 */
import { conExtra, clubTactics, findClub, teamLevel, type Club, type Player, type Pos } from '../data/model.ts';
import { clubesDe, idDeUnion } from '../data/uniones.ts';
import { leagueById } from '../data/leagues.ts';
import { plantelDe } from './franquicias.ts';
import { conZona, fullName } from './plantel.ts';

/** Las que ya están, y con quién: el equipo del Litoral es de Rosario, Santa Fe y Entre Ríos. */
export const YA_ESTAN: Record<string, string> = { 'buenos-aires': 'club-pampas', cordoba: 'club-dogos-xv', tucuman: 'club-tarucas', rosario: 'club-capibaras-xv', 'santa-fe': 'club-capibaras-xv', 'entre-rios': 'club-capibaras-xv' };
/** Las que faltan, y la región grande que contiene a cada una. */
const FALTAN: Record<string, string> = {
    cuyo: 'ar-cuyo', salta: 'ar-noa', 'san-juan': 'ar-cuyo', 'mar-del-plata': 'ar-pampeana', noreste: 'ar-nea', sur: 'ar-pampeana', 'alto-valle': 'ar-patagonia', santiago: 'ar-noa', andina: 'ar-noa', misiones: 'ar-nea', formosa: 'ar-nea', jujuy: 'ar-noa',
    chubut: 'ar-patagonia', austral: 'ar-patagonia', oeste: 'ar-pampeana', 'tierra-del-fuego': 'ar-patagonia', 'santa-cruz': 'ar-patagonia', 'san-luis': 'ar-cuyo', 'lagos-del-sur': 'ar-patagonia',
};
const PRE = 'uxv-';
export const UNIONES_XV: readonly string[] = Object.keys(FALTAN).map((u) => PRE + u);
export const esUnionXV = (id: string) => !!id?.startsWith(PRE) && id.slice(PRE.length) in FALTAN;

conZona((id) => { const u = id.slice(PRE.length); return esUnionXV(id) ? { id, label: findClub('rugby', idDeUnion(u))?.name ?? u, land: 'ARG', leagues: [], de: FALTAN[u], clubs: clubesDe(u).map((q) => q.id), sola: true } : undefined; });
const hechas = new Map<string, Club>();
/** La franquicia de esa unión, con su camiseta de siempre. Se arma la primera vez que alguien la pide. */
function unionXV(id: string): Club | undefined {
    if (!esUnionXV(id)) return undefined;
    const was = hechas.get(id); if (was) return was;
    const base = findClub('rugby', idDeUnion(id.slice(PRE.length))); if (!base) return undefined;
    const squad = plantelDe({ seed: id, zona: id, torneo: 'sra', ocupados: leagueById('rugby', 'sra')?.clubs ?? [] }), tactics = { ...clubTactics('rugby', { id } as Club), formation: 'xv' as const };
    const c: Club = { ...base, id, group: 'pro', land: 'ARG', zona: id, tactics, squad, level: Math.round(teamLevel('rugby', squad, 'xv')) };
    hechas.set(id, c); return c;
}
conExtra(unionXV);
export const unionesXV = (): Club[] => UNIONES_XV.flatMap((id) => unionXV(id) ?? []);

/** Los puestos entre los que alguien se puede mover, como en `super-rugby.ts`. */
const LINE: Partial<Record<Pos, number>> = { PI: 1, HO: 1, SL: 2, TL: 2, MS: 3, AP: 3, CE: 3, WI: 3, FB: 3 };
const listas = new Map<string, Map<string, number | undefined>>();
/** En cuál de esas franquicias sumadas juega, o null. `club`: en qué club está. Los inventados para completar no cuentan. */
export function enSumada(p: Pick<Player, 'first' | 'last' | 'pos' | 'leg'>, club: string | undefined, sumadas: readonly string[]): string | null {
    if (p.leg) return null;
    for (const id of sumadas) {
        const c = findClub('rugby', id); if (!c?.squad || (esUnionXV(id) && club && !clubesDe(id.slice(PRE.length)).some((q) => q.id === club))) continue;
        const key = `${id}:${c.squad.length}:${c.squad[0]?.id}`; let l = listas.get(key); if (!l) listas.set(key, (l = new Map(c.squad.map((q) => [fullName(q), LINE[q.pos]]))));
        if (l.has(fullName(p)) && l.get(fullName(p)) === LINE[p.pos]) return id;
    }
    return null;
}
