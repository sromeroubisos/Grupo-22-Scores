/*
 * El mundo de «Tu jugador»: las cuatro divisiones de su liga, las otras ligas y las copas de cada año, y el plantel de
 * cualquiera. No se guarda nada: sale de la semilla, y va a la altura del año en la que está él. Puro y determinista.
 */
import { createRng, hashSeed } from '../../career/engine/random.ts';
import { leagueById, systemOf, type RealLeague } from '../data/leagues.ts';
import { findClub, toMatchTeam, type MatchTeam, type Sport } from '../data/model.ts';
import { debajo, elsewhere, playTour, type Around, type Tour } from './around.ts';
import { copasDe, type Copa } from './copas.ts';
import { confRounds } from './club.ts';
import { cuts } from '../data/past.ts';
import { fechas as fechasDe, siguen } from './formato.ts';
import type { Result } from './league.ts';
import { M20, youthLevel, youthSquad } from './m20.ts';
import { fitConf } from './real.ts';
import { HECHOS, shareOut, works, type Tally } from './scorers.ts';
import { clubDe, divisiones, enFranquicia, equipoDe, fechas, ids, ligaDe, llave, tabla, termino, una, vecoDe, type Escalon, type Yo } from './yo.ts';
import { VECO } from './veco.ts';

/** Las divisiones que se juegan en su liga: con una franquicia, una sola. */
export const escalones = (y: Yo): Escalon[] => (enFranquicia(y.club) ? [3] : [0, 1, 2, 3]);
export const claveDiv = (d: Escalon) => `division-${d}`;
/** El torneo de una de las divisiones de su club, hasta donde se jugó. */
export function division(y: Yo, d: Escalon): Copa {
    const f = fechas(y), n = f.length, l = ids(y), now = Math.min(y.k, n), liga = ligaDe(y.club)!, cut = l.length < 6 ? 0 : 4, ll = llave(y, d), ko: Result[][] = [];
    if (cut && ll && y.k > n) ko.push(ll.semis.map(([h, a]) => una(y, d, n, h, a, true)));
    if (cut && ll?.final && y.k > n + 1) ko.push([una(y, d, n + 1, ll.final[0], ll.final[1], true)]);
    const rows = tabla(y, d);
    return {
        id: claveDiv(d), name: d === 3 ? liga.name : `${divisiones(clubDe(y))[d]} · ${liga.name}`, zone: liga.zone, group: 'tuya', tier: 3 - d, ids: l, rounds: f, cut, up: 0, down: 0,
        zones: rows.map((_, i) => (i < cut ? { kind: 'playoff' as const, label: 'Semifinales' } : null)), now, results: f.slice(0, now).flatMap((r, k) => r.map(([h, a]) => una(y, d, k, h, a))), rows, ko, champion: ll?.campeon ?? null,
    };
}
/** Los números de sus partidos con los suyos adentro: lo de él va como lo hizo, y el resto se reparte entre los compañeros. */
export function conPlanilla(y: Yo, t: Copa, d: Escalon): Copa {
    const n = fechas(y).length, solos = equipoDe(y, y.club, d), cache = new Map<string, MatchTeam>([[y.club, solos]]), de = (id: string) => { let q = cache.get(id); if (!q) cache.set(id, q = equipoDe(y, id, d)); return q; };
    const arma = (r: Result, k: number): Result => {
        if (r.h !== y.club && r.a !== y.club) return r;
        const s = r.h === y.club ? 0 : 1, h = y.hechos?.[`${d}:${k}`] ?? [0, 0], total = s ? r.as : r.hs, tries = s ? r.at : r.ht;
        const hoja = shareOut('rugby', solos, Math.max(0, total - h[1]), Math.max(0, tries - h[0]), createRng(hashSeed(`yo:${y.seed}:${y.year}:${d}:${k}:tantos`)));
        if (h[1] > 0) hoja.push([y.p.id, [y.p.first, y.p.last].filter(Boolean).join(' '), h[0], h[1]]);
        const nu: Tally = { s, l: works('rugby', [r], de, y.seed).filter((q) => q.team === y.club).map((q) => [q.id, ...HECHOS.map((x) => q[x])]) };
        if (h.length > 2) nu.l.push([y.p.id, ...h.slice(2)]);
        return { ...r, sc: s ? [null, hoja] : [hoja, null], nu };
    };
    const per = t.rounds.map((q) => q.length), en: number[] = []; per.forEach((c, k) => { for (let i = 0; i < c; i++) en.push(k); });
    return { ...t, results: t.results.map((r, i) => arma(r, en[i])), ko: t.ko.map((day, i) => day.map((r) => arma(r, n + i))) };
}

/** Cuánto pasó del año, de 0 a 1. Si jugó el torneo de la franquicia, esa es la primera parte. */
export function avance(y: Yo): number {
    const p = Math.min(1, y.k / Math.max(1, fechas(y).length + 2)), sra = y.hist.some((h) => h.year === y.year && enFranquicia(h.club));
    if (!y.casa && (termino(y) || y.fin)) return 1;
    return Math.min(0.99, y.casa ? p * 0.4 : sra ? 0.4 + p * 0.6 : p);
}
const semilla = (y: Yo, year: number) => hashSeed(`yo:${y.seed}:${year}:mundo`), nivel = (id: string) => findClub('rugby', id)?.level ?? 50;
/** Las otras ligas: las que rodean a la suya y las más altas de cada zona. */
function ligas(y: Yo): { l: RealLeague; cerca: boolean }[] {
    const mia = ligaDe(y.club)!, g = clubDe(y).gender, sys = systemOf('rugby', mia.id), jugo = new Set(y.hist.filter((h) => h.year === y.year).map((h) => ligaDe(h.club)?.id));
    const lejos = elsewhere('rugby', g, sys.map((l) => l.id)), cerca = new Set(sys.map((l) => l.id));
    return [...sys.filter((l) => l.id !== mia.id).map((l) => ({ l, cerca: true })), ...[...lejos, ...debajo('rugby', lejos)].filter((l) => !cerca.has(l.id)).map((l) => ({ l, cerca: false }))].filter((q) => q.l.gender === g && !jugo.has(q.l.id));
}
/** Una liga del catálogo, lista para jugarse. */
export function torneo(l: RealLeague, cerca: boolean, sport: Sport = 'rugby'): Tour {
    const mios = l.clubs.filter((id) => findClub(sport, id)), conf = l.fmt?.conf ? fitConf(l.fmt.conf, mios) : null, n = l.fmt?.laps ?? (mios.length < 10 ? 2 : 1), si = conf && conf.of.length > 1 ? conf : null;
    return {
        id: l.id, name: l.name, zone: l.zone, group: cerca ? 'tuya' : /^a[rf]-/.test(l.id) ? 'pais' : 'mundo', tier: -1, ids: mios, rounds: si ? confRounds(si, n) : fechasDe(sport, mios, n, l.fmt), ...(!si && siguen(l.fmt, mios.length, n) ? { top: siguen(l.fmt, mios.length, n) } : {}), ...(si ? { conf: { names: si.names, of: si.of, ...(si.mode ? { mode: si.mode } : {}) } } : {}),
        cut: l.fmt?.cut !== undefined ? l.fmt.cut && Math.min(l.fmt.cut, ...cuts(mios.length).slice(-1)) : mios.length >= 6 ? 4 : 0, ...(l.fmt?.ko ? { form: l.fmt.ko } : {}), up: 0, down: 0,
    };
}
const copas = (y: Yo, year: number, done: number) => copasDe({ sport: 'rugby', gender: clubDe(y).gender, season: year + 1, seed: semilla(y, year), done, level: nivel });
export const CLAVE_VECO = 'veco';
/** El Veco Villegas, cuando ya terminó la liga. */
function veco(y: Yo): Copa[] {
    const v = vecoDe(y); if (!v) return [];
    return [{ id: CLAVE_VECO, name: VECO, zone: 'Argentina', group: 'tuya', tier: -1, ids: v.zonas.flat(), rounds: v.rounds, cut: 2, up: 0, down: 0, now: v.results.length / 4, results: v.results, rows: [], ko: v.jugada ? [[v.jugada]] : [], champion: v.campeon, groups: v.zonas, tables: v.tables, pass: 1, hint: 'Los campeones M19 de cada región, y uno más del NOA. Los primeros de cada zona juegan la final.' }];
}
/** Todo lo que se juega este año, menos su división. */
export function mundo(y: Yo): Copa[] {
    const done = avance(y);
    return [...veco(y), ...escalones(y).filter((d) => d !== y.div).reverse().map((d) => division(y, d)), ...ligas(y).map(({ l, cerca }) => torneo(l, cerca)).filter((t) => t.ids.length > 2).map((t): Around => playTour('rugby', t, semilla(y, y.year), nivel, done)),
        // Si está jugando el Mundial M20, el suyo es ese.
        ...copas(y, y.year, done).filter((t) => !(t.juv && y.sel && !y.sel.mayor))];
}
/** Quién ganó ese torneo cada año, del último al primero. Los años que él jugó en esa liga no están: el suyo va en su carrera. */
export function campeones(y: Yo, t: Copa): { year: number; id: string }[] {
    const l = leagueById('rugby', t.id), out: { year: number; id: string }[] = t.champion ? [{ year: y.year, id: t.champion }] : [];
    for (let i = y.year - 1; i >= 0; i--) {
        if (l && y.hist.some((h) => h.year === i && ligaDe(h.club)?.id === l.id)) continue;
        const id = l ? playTour('rugby', torneo(l, false), semilla(y, i), nivel, 1).champion : copas(y, i, 1).find((q) => q.id === t.id)?.champion; if (id) out.push({ year: i, id });
    }
    return out;
}
/** El plantel de cualquiera en ese torneo. En su división, con él adentro. */
export function plantelDe(y: Yo, t: Copa, id: string): MatchTeam {
    const d = escalones(y).find((q) => claveDiv(q) === t.id); if (d !== undefined) {
        // Lo que hizo ahí antes de subir o de bajar sigue siendo suyo.
        const q = equipoDe(y, id, d, true); return id === y.club && d !== y.div && Object.keys(y.hechos ?? {}).some((k) => k.startsWith(`${d}:`)) ? { ...q, players: [...q.players, y.p] } : q;
    }
    if (t.id === CLAVE_VECO) return equipoDe(y, id, 0, true);
    const c = findClub('rugby', id)!, base = toMatchTeam('rugby', c); return t.juv && c.group === 'sel' ? { ...base, players: youthSquad(M20, 'rugby', c.gender, id, 2026 + y.year, youthLevel(id), base.tactics.formation) } : base;
}
