/*
 * Los clubes que llaman al manager cuando termina el año: mejores que el suyo si le fue bien, bastante peores si lo despidieron.
 * Salen de la semilla de la temporada, así que recargar no los cambia y no hace falta guardarlos.
 */
import { createRng, hashSeed } from '../../career/engine/random.ts';
import { LEAGUES, leagueById } from '../data/leagues.ts';
import { findClub, levelAs, type Club } from '../data/model.ts';
import { countryOf } from '../data/names.ts';
import { toWorld } from '../data/scale.ts';
import { advance, amateurs, asumir, autoLineup, nextMatch, simulateMine, levelOf, ME, semilla, trophies, type Career } from './club.ts';

import { sealMios } from './campeonatos.ts';
import { sealNational } from './nacional.ts';
import { pasarDeAnio } from './palmares.ts';

export interface Oferta { club: string; /** La liga en la que juega hoy. */ league: string; /** En la escala mundial. */ level: number; /** Es de la misma pirámide. */ same: boolean }
/** Al despedido lo llaman de clubes que valen al menos esto menos. */
export const PEOR = 5;

const mundial = (c: Career, id: string) => (amateurs(c) ? toWorld(levelOf(c, id)) : levelOf(c, id));
/** El nivel del club que se dirige, como se muestra. */
export const nivelMio = (c: Career) => mundial(c, ME);
function posibles(c: Career): (Oferta & { land: string })[] {
    const out = new Map<string, Oferta & { land: string }>(), land = (q: Club) => countryOf(q.id, q.group);
    const suma = (id: string, league: string, same: boolean) => {
        if (id === ME || id === c.from || out.has(id)) return;
        const q = findClub(c.sport, id); if (!q || q.gender !== c.gender || q.group === 'sel') return;
        out.set(id, { club: id, league, level: same ? mundial(c, id) : levelAs(c.sport, q, false), same, land: land(q) });
    };
    // En el NOA el año tiene dos torneos: de ahí se sale, pero la partida no se muda adentro.
    if (!c.real!.noa) c.divs.forEach((d, i) => d.forEach((id) => suma(id, c.real!.tiers[i].id, true)));
    const mias = new Set(c.real!.tiers.map((t) => t.id));
    for (const l of LEAGUES[c.sport]) if (l.gender === c.gender && !mias.has(l.id) && l.clubs.length >= 4) for (const id of l.clubs) suma(id, l.id, false);
    return [...out.values()].sort((a, b) => a.club.localeCompare(b.club));
}
const hechas = new WeakMap<Career, Oferta[]>();
/** Quiénes llaman. Solo con la temporada cerrada. */
export function ofertasDe(c: Career): Oferta[] {
    if (!c.closed || !c.dt || !c.real) return [];
    let l = hechas.get(c); if (!l) hechas.set(c, l = buscar(c)); return l;
}
function buscar(c: Career): Oferta[] {
    const m = c.dt!, y = c.closed!, rng = createRng(hashSeed(`ofertas:${semilla(c)}:${c.season}`)), mio = nivelMio(c), pais = c.from ? countryOf(c.from, findClub(c.sport, c.from)?.group ?? 'club') : c.real!.land;
    const champion = y.pos === 1 || y.cup === 'Campeón' || y.move < 0, bien = m.ult !== undefined && m.ult >= 12;
    if (!m.fuera && !(bien && (champion || rng.chance(0.6)))) return [];
    const all = posibles(c), meta = m.fuera ? mio - PEOR - 4 : mio + 4 + m.fama / 25;
    let l = all.filter((q) => (m.fuera ? q.level <= mio - PEOR && q.level >= mio - 25 : q.level > mio + 1 && q.level <= mio + 11));
    // El que dirigía a uno de los más flojos no tiene mucho para abajo: lo llaman de los últimos que haya.
    if (m.fuera && l.length < 3) l = [...l, ...all.filter((q) => !l.includes(q)).sort((a, b) => a.level - b.level || a.club.localeCompare(b.club)).slice(0, 3 - l.length)];
    const n = m.fuera ? 3 : 1 + Number(champion) + Number(m.fama >= 60);
    return l.map((q) => ({ q, v: Math.abs(q.level - meta) + (q.same ? 0 : q.land === pais ? 2 : 7) + rng.float(0, 4) })).sort((a, b) => a.v - b.v || a.q.club.localeCompare(b.q.club)).slice(0, n)
        .map(({ q: { land: _l, ...q } }) => { void _l; return q; }).sort((a, b) => b.level - a.level || a.club.localeCompare(b.club));
}
/** Lo despidieron con el año empezado: el club lo termina sin él. */
export function terminarSinVos(prev: Career): Career {
    let c = prev;
    for (let n = 0; c.dt?.fuera && !c.closed && n < 400; n++) {
        c = { ...c, ask: null, bid: null, offers: [], party: [] };
        if (nextMatch(c)) { c = autoLineup(c); const s = simulateMine(c); c = advance({ ...c, rng: s.rng }, s.played); } else { const q = advance(c, null); if (q === c) break; c = q; }
    }
    return { ...c, ask: null, bid: null, party: [] };
}
export const ligaDe = (c: Career, o: Oferta) => (o.same ? c.real!.tiers.find((t) => t.id === o.league)?.name : leagueById(c.sport, o.league)?.name) ?? '';
/** Acepta: pasa el año con todo lo que pasó en las ligas y el manager arranca en el club nuevo. */
export function aceptar(prev: Career, o: Oferta): Career {
    if (!ofertasDe(prev).some((q) => q.club === o.club)) return prev;
    const { fuera, en: _en, won: antes, ...dt } = prev.dt!, won = antes ?? trophies(prev).length; void _en;
    const next = pasarDeAnio(sealMios(sealNational({ ...prev, dt })));
    return asumir(prev, next, o.club, o.same ? null : o.league, { ...dt, since: next.season, clubes: [...dt.clubes, { name: prev.you.name, kit: prev.you.kit, from: dt.since, to: prev.season, won, ...(fuera ? { out: 1 as const } : {}) }].slice(-12) });
}

