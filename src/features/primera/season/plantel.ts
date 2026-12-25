/*
 * De dónde sale la gente de una franquicia: los clubes de cada región, sin los que ya juegan en otra. La mayoría tiene
 * que ser de tu región y un cupo, los comodines, puede venir de cualquier lado: cuantos menos clubes tiene la tuya, más
 * grande es el cupo. También arma el plantel solo, variado, y en qué valoración entra cada uno al profesionalismo. Puro.
 */
import { createRng, hashSeed } from '../../career/engine/random.ts';
import { leagueById, systemOf } from '../data/leagues.ts';
import { clamp, findClub, makePlayer, ovr, ovrIn, rawTeam, rearrange, SKILL_KEYS, type Player, type Pos } from '../data/model.ts';
import { clubOfKnown, squadOf } from '../data/squads.ts';

export interface Zone { id: string; label: string; land: string; /** La liga más alta de cada sistema. Sin ligas, salen de las universidades. */ leagues: string[] }
export const ZONES: Zone[] = [
    { id: 'ar-bsas', label: 'Buenos Aires', land: 'ARG', leagues: ['ar-urba-top14'] },
    { id: 'ar-cordoba', label: 'Córdoba', land: 'ARG', leagues: ['ar-centro-top10'] },
    { id: 'ar-litoral', label: 'Litoral', land: 'ARG', leagues: ['ar-litoral-top10'] },
    { id: 'ar-cuyo', label: 'Cuyo', land: 'ARG', leagues: ['ar-oeste-oro'] },
    { id: 'ar-noa', label: 'Noroeste', land: 'ARG', leagues: ['ar-noa-a', 'ar-noa-andina'] },
    { id: 'ar-nea', label: 'Nordeste', land: 'ARG', leagues: ['ar-nea-a'] },
    { id: 'ar-pampeana', label: 'Pampeana', land: 'ARG', leagues: ['ar-pampeana-a'] },
    { id: 'ar-patagonia', label: 'Patagonia', land: 'ARG', leagues: ['ar-patagonia-regional'] },
    { id: 'uru', label: 'Uruguay', land: 'URU', leagues: ['uy-primera'] },
    { id: 'chi', label: 'Chile', land: 'CHI', leagues: ['cl-top10'] },
    { id: 'par', label: 'Paraguay', land: 'PAR', leagues: ['py-primera'] },
    { id: 'bra', label: 'Brasil', land: 'BRA', leagues: ['br-super12'] },
    { id: 'per', label: 'Perú', land: 'PER', leagues: ['pe-liga'] },
    { id: 'col', label: 'Colombia', land: 'COL', leagues: ['co-liga', 'co-liga-bogota'] },
    { id: 'usa', label: 'Estados Unidos', land: 'USA', leagues: [] },
    { id: 'can', label: 'Canadá', land: 'CAN', leagues: [] },
];
export const zoneById = (id: string) => ZONES.find((z) => z.id === id);
export const zonesIn = (land: string) => ZONES.filter((z) => z.land === land);
/** De qué región son los equipos del Super Rugby Américas de antes: Ceibos es de Córdoba; Jaguares XV, de Buenos Aires. */
export const HOME_ZONE: Record<string, string> = { 'club-ceibos': 'ar-cordoba', 'club-jaguares-xv': 'ar-bsas', 'club-olimpia-lions': 'par', 'club-cobras-brasil': 'bra', 'club-corinthians': 'bra', 'club-cafeteros-pro': 'col' };

/** Un jugador que se puede elegir. `club` es null si sale de una universidad. */
export interface Cand { p: Player; club: string | null; zone: string }
/** Cuántos van por puesto: treinta en total. */
export const NEED: [Pos, number][] = [['PI', 5], ['HO', 3], ['SL', 4], ['TL', 5], ['MS', 3], ['AP', 2], ['CE', 4], ['WI', 3], ['FB', 1]];
export const SIZE = NEED.reduce((v, [, n]) => v + n, 0);
export const clubsOfZone = (z: Zone) => [...new Set(z.leagues.flatMap((id) => systemOf('rugby', id).flatMap((l) => l.clubs)))];
/** Cuántos comodines entran: uno de cada cuatro en las regiones grandes y hasta cuatro de cada diez en las chicas. */
export function wildcards(zone: string): number {
    const z = zoneById(zone), n = z?.leagues.length ? clubsOfZone(z).length : 99;
    return Math.round(SIZE * (n >= 40 ? 0.25 : n >= 20 ? 0.3 : n >= 10 ? 0.35 : 0.4));
}
/** Con cuánto entra al Super Rugby Américas uno de los clubes, que están en la escala local (`data/scale.ts`): el mejor de Buenos Aires, con 73; uno bueno de Paraguay, con 56. */
export const proLevel = (v: number) => 36.4 + v * 0.4;
/** El mismo jugador, con otra valoración. */
export function at(p: Player, want: number, pot: number): Player {
    const sk = { ...p.sk };
    for (let k = 0; k < 3; k++) { const by = want - ovrIn(sk, p.pos); for (const s of SKILL_KEYS) sk[s] = clamp(sk[s] + by, 12, 99); }
    for (const s of SKILL_KEYS) sk[s] = Math.round(sk[s]);
    const now = Math.round(ovrIn(sk, p.pos));
    return { ...p, sk, pot: clamp(Math.round(pot), now, 98) };
}
/** Cómo entra a una franquicia: los más chicos llegan con mucho por crecer. */
export const turnPro = (p: Player): Player => { const now = proLevel(ovr(p)); return at(p, now, Math.max(proLevel(p.pot), now + (p.age <= 20 ? 14 : p.age <= 22 ? 10 : p.age <= 24 ? 6 : p.age <= 27 ? 3 : 0))); };
export const fullName = (p: Pick<Player, 'first' | 'last'>) => `${p.first} ${p.last}`;
const byLevel = (a: Cand, b: Cand) => ovr(b.p) - ovr(a.p) || a.p.id.localeCompare(b.p.id);

const pools = new Map<string, Cand[]>();
/** Todos los que juegan en los clubes de la región y no están en un equipo profesional, del mejor al peor. */
function everyone(zone: string): Cand[] {
    const was = pools.get(zone); if (was) return was;
    const z = zoneById(zone)!, out: Cand[] = [], used = new Set<string>();
    for (const id of clubsOfZone(z)) {
        const c = findClub('rugby', id); if (!c) continue;
        for (const p of rawTeam('rugby', { ...c, squad: undefined }).players) {
            const far = clubOfKnown(p.first, p.last); if (used.has(fullName(p)) || (far && findClub('rugby', far)?.group === 'pro')) continue;
            used.add(fullName(p)); out.push({ p, club: id, zone });
        }
    }
    // Donde no hay liga de clubes, la gente sale de las universidades.
    if (!z.leagues.length) {
        const rng = createRng(hashSeed(`universidades:${zone}`));
        for (const [pos, n] of NEED) for (let i = 0; i < n * 5; i++) { const p = { ...makePlayer(rng, `uni-${zone}-${pos}-${i}`, pos, 62 - i * 0.6, 'm', rng.int(20, 25), z.land), from: z.land }; if (!used.has(fullName(p))) { used.add(fullName(p)); out.push({ p, club: null, zone }); } }
    }
    out.sort(byLevel); pools.set(zone, out);
    return out;
}
/** Los que se pueden elegir. `rivals`: los otros equipos del torneo; a los suyos no los presta nadie. `pro`: con la valoración que tendrían en una franquicia. */
export function poolOf(zone: string, rivals: string[] = [], pro = true): Cand[] {
    const busy = new Set(rivals.flatMap((id) => Object.values(squadOf(id) ?? {}).flat().map(fullName)));
    return everyone(zone).filter((q) => !busy.has(fullName(q.p))).map((q) => (pro ? { ...q, p: turnPro(q.p) } : q));
}
export const countIn = (l: Cand[], pos: Pos) => l.filter((q) => q.p.pos === pos).length;
export const wildUsed = (l: Cand[], zone: string) => l.filter((q) => q.zone !== zone).length;
/** Por qué no se puede sumar a ese, o null. */
export function pickBlock(l: Cand[], q: Cand, zone: string): string | null {
    const max = NEED.find(([p]) => p === q.p.pos)?.[1] ?? 0;
    if (countIn(l, q.p.pos) >= max) return 'Ese puesto ya está completo';
    if (q.zone !== zone && wildUsed(l, zone) >= wildcards(zone)) return 'Ya usaste todos los comodines';
    return l.some((x) => fullName(x.p) === fullName(q.p)) ? 'Ya hay uno con ese nombre' : null;
}
/** Completa el plantel: gente de muchos clubes, con algún comodín donde de verdad hace diferencia. */
export function complete(seed: number, zone: string, had: Cand[], rivals: string[] = []): Cand[] {
    const rng = createRng(hashSeed(`plantel:${seed}:${zone}`)), l = had.slice(), home = poolOf(zone, rivals), z = zoneById(zone)!, top = z.leagues.length ? Math.max(2, Math.ceil(SIZE / clubsOfZone(z).length) + 1) : 99;
    const away = ZONES.filter((q) => q.id !== zone && (q.land === z.land || z.leagues.length > 0) && q.leagues.length > 0).flatMap((q) => poolOf(q.id, rivals).slice(0, 40)).sort(byLevel);
    const full = (q: Cand) => q.club !== null && l.filter((x) => x.club === q.club).length >= top;
    for (const [pos, n] of NEED) while (countIn(l, pos) < n) {
        const own = home.filter((q) => q.p.pos === pos && !pickBlock(l, q, zone)), near = own.filter((q) => !full(q)), from = (near.length ? near : own).slice(0, 14);
        const far = away.find((q) => q.p.pos === pos && !full(q) && !pickBlock(l, q, zone));
        // El comodín entra si es bastante mejor que lo que hay en casa, y no siempre.
        const wild = far && (!from.length || (wildUsed(l, zone) < Math.ceil(wildcards(zone) / 2) && ovr(far.p) > ovr(from[0].p) + 2 && rng.chance(0.5)));
        const q = wild ? far : from.length ? rng.weighted(from, (x) => 1 / (from.indexOf(x) + 2.5)) : null;
        if (!q) break;
        l.push(q);
    }
    return l;
}
/** Los treinta en orden de cancha: los mejores quince, el banco y el resto. */
export const lineUp = (l: Cand[], formation = 'xv'): Player[] => rearrange('rugby', l.map((q) => q.p), formation);
/** Los que ya están en un equipo del torneo. */
export const rivalsIn = (league: string, past: string[] = []) => [...(leagueById('rugby', league)?.clubs ?? []), ...past];
