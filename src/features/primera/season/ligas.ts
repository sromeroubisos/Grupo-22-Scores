/*
 * El ranking de ligas: cuánto vale cada una hoy, en puntos de la escala mundial. Arranca con el nivel de sus clubes y su
 * peso real, y cambia de a poco cada año. De acá salen la plata que se mueve, lo que cuesta un jugador que viene de
 * ahí, hasta dónde llegan sus juveniles y quiénes pasan a una liga mejor. No sabe de la carrera. Puro y determinista.
 */
import { createRng, hashSeed, type Rng } from '../../career/engine/random.ts';
import { clamp, findClub, makePlayer, nameOf, POSITIONS, type Gender, type Pos, type Sport } from '../data/model.ts';
import { LEAGUES, leagueById, type RealLeague as League } from '../data/leagues.ts';
import { ligaConContrato } from '../data/profesional.ts';
import { mediaDe, redondo } from '../data/sueldos.ts';
import { landOf } from '../data/regions.ts';
import { isAmateur } from '../data/scale.ts';
import { soundSal, sueldoEn, topeAnual, type Sal } from './salarios.ts';

/** Uno que pasó a una liga mejor. `v`: hasta dónde puede llegar. */
export interface Salto { n: string; pos: Pos; age: number; v: number; de: string; a: string }
export interface Rk { /** Cuánto cambió cada liga desde el principio. */ d: Record<string, number>; /** En qué puesto estaba el año anterior. */ p: Record<string, number>; /** Cuántos se fueron de cada una en el último año. */ s: Record<string, number>; /** Los más destacados de esos. */ l: Salto[]; /** Cómo vienen los sueldos, los patrocinadores y el tope de cada una. */ sal?: Sal }
export interface Puesto { id: string; name: string; zone: string; pts: number; pos: number; /** Puestos que subió. */ sube: number; pro: boolean; /** Lo que cobra un titular por partido, en créditos. */ sueldo: number; /** Lo que cobra por mes en promedio, en dólares. */ mes: number; /** Lo que puede gastar un club por año, en dólares. */ tope?: number; /** Cuántos jugadores se le fueron. */ salen: number }

/** Las que pesan más de lo que dice el nivel de sus clubes: por los contratos que pagan y los seleccionados que tienen. */
const PESO: Record<string, number> = { top14: 92, prem: 88.2, prod2: 88, urc: 87.8, 'super-rugby': 87.6, 'jpn-d1': 85, 'nz-npc': 79, 'en-challenger-union': 77, 'currie-premier': 76, sra: 75, 'us-mlr': 72 };
/** Hasta cuánto puede mejorar o caer una liga. */
export const MEJORA = 12, CAE = -6, TOPE = 97;
/** Cuántos destacados se recuerdan. */
export const SALTOS = 8;

const listas = new Map<string, League[]>(), bases = new WeakMap<League, number>();
/** Las que entran: la división más alta de cada país y las profesionales de abajo. Lo armado a mano no compite. */
export function enRanking(sport: Sport, gender: Gender): League[] {
    const k = `${sport}:${gender}:${LEAGUES[sport].length}`; let l = listas.get(k);
    if (!l) { l = LEAGUES[sport].filter((q) => !q.own && q.gender === gender && q.clubs.length > 3 && (!q.up || q.id in PESO)).sort((a, b) => a.id.localeCompare(b.id)); listas.set(k, l); }
    return l;
}
/** Lo que vale al empezar. */
export function baseDe(sport: Sport, l: League): number {
    if (PESO[l.id] !== undefined) return PESO[l.id];
    let v = bases.get(l); if (v === undefined) { v = l.clubs.reduce((a, id) => a + (findClub(sport, id)?.level ?? 50), 0) / Math.max(1, l.clubs.length); bases.set(l, v); }
    return v;
}
/** La liga del ranking a la que responde una división: ella misma o la que tiene arriba. */
export function raizDe(sport: Sport, id: string): League | null {
    let l = leagueById(sport, id) ?? null;
    for (let i = 0; l && i < 12; i++) { if (l.own) return null; if (!l.up || l.id in PESO) return l; l = leagueById(sport, l.up) ?? null; }
    return l;
}
export const cambio = (rk: Rk | undefined, id: string) => rk?.d[id] ?? 0;
export const puntos = (sport: Sport, rk: Rk | undefined, l: League) => clamp(baseDe(sport, l) + cambio(rk, l.id), 10, TOPE);

/** La plata que mueve una liga, contra la de una del montón. Una amateur mueve más solo cuando mejora. */
export const plataDe = (pts: number, pro: boolean, d = 0) => (pro ? clamp(1 + (pts - 78) / 40, 0.7, 1.35) : clamp(1 + d / 40, 0.9, 1.3));
/** Lo que se paga de más o de menos por uno que viene de esa liga. */
export const precioDe = (pts: number) => clamp(1 + (pts - 72) / 60, 0.8, 1.35);
/** Lo que le suma al techo de un juvenil haber salido de ahí. */
export const techoDe = (pts: number) => clamp(Math.round((pts - 60) / 6), -3, 5);
/** Lo que mejoran los juveniles de una liga cuando la liga mejora. */
export const cantera = (d: number) => clamp(Math.round(d / 2), -2, 5);

/** El ranking de hoy, del primero al último. */
export function ranking(sport: Sport, gender: Gender, rk: Rk | undefined, titulares: number): Puesto[] {
    return enRanking(sport, gender).map((l) => {
        const pts = puntos(sport, rk, l), pro = ligaConContrato(sport, l.id, l.clubs), abajo = l.up ? 1 : 0;
        return { id: l.id, name: l.name, zone: l.zone, pts, pro, pos: 0, sube: 0, salen: rk?.s[l.id] ?? 0, mes: pro ? redondo((mediaDe(l.id, baseDe(sport, l)) * plataDe(pts, true) * sueldoEn(rk, l.id)) / plataDe(baseDe(sport, l), true) / 12) : 0, ...(pro ? { tope: topeAnual(mediaDe(l.id, baseDe(sport, l)), titulares, rk, l.id) } : {}), sueldo: pro ? Math.round(((80 + (6 - abajo) * 40) * 4.5 * plataDe(pts, true)) / titulares) / 10 : 0 };
    }).sort((a, b) => b.pts - a.pts || a.id.localeCompare(b.id)).map((q, i) => ({ ...q, pos: i + 1, sube: rk?.p[q.id] ? rk.p[q.id] - (i + 1) : 0 }));
}
/** A qué liga pasa uno que sale de `de`: a una profesional mejor, y casi nunca a una que le queda lejísimos. */
export function destino(sport: Sport, rk: Rk | undefined, de: League, rng: Rng): League | null {
    const at = puntos(sport, rk, de), l = enRanking(sport, de.gender).filter((q) => q.id !== de.id && ligaConContrato(sport, q.id, q.clubs) && puntos(sport, rk, q) > at + 3);
    return l.length ? rng.weighted(l, (q) => 1 / (1 + ((puntos(sport, rk, q) - at - 10) / 10) ** 2)) : null;
}
/** Un año más en el mundo. `mia`: lo que creció la liga en la que juega el club; `campeones`: los que ganaron una copa entre países. */
export function otroAnio(sport: Sport, gender: Gender, prev: Rk | undefined, seed: string, mia: { id: string; by: number } | null, campeones: readonly string[], titulares: number): Rk {
    const all = enRanking(sport, gender), rng = createRng(hashSeed(`ligas:${seed}`)), o: Rk = { d: {}, p: Object.fromEntries(ranking(sport, gender, prev, titulares).map((q) => [q.id, q.pos])), s: {}, l: [] }, llegan: Record<string, number> = {}, saltos: { s: Salto; from: League }[] = [];
    for (const l of all) {
        const at = puntos(sport, prev, l), pro = ligaConContrato(sport, l.id, l.clubs), n = Math.max(0, Math.round((at - 42) / (pro ? 14 : 7) + rng.normal(0, 1)));
        for (let i = 0; i < n; i++) {
            const a = destino(sport, prev, l, rng); if (!a) break;
            o.s[l.id] = (o.s[l.id] ?? 0) + 1; llegan[a.id] = (llegan[a.id] ?? 0) + 1;
            if (i === 0) saltos.push({ from: l, s: { n: '', pos: rng.pick(POSITIONS[sport]), age: rng.int(19, 24), v: Math.round(clamp(62 + (at - 50) * 0.75 + cantera(cambio(prev, l.id)) + rng.normal(0, 3), 40, 95)), de: l.id, a: a.id } });
        }
    }
    for (const l of all) {
        const was = cambio(prev, l.id), pro = ligaConContrato(sport, l.id, l.clubs), copas = campeones.filter((id) => l.clubs.includes(id)).length;
        // Las amateurs tienen más para mejorar. Las que pierden gente crecen un poco menos, y las que la reciben, un poco más.
        const by = (pro ? 0.1 : 0.45) - was * 0.06 + rng.normal(0, 0.5) + copas * 0.8 + (mia?.id === l.id ? clamp(mia.by, -1, 1) : 0) - Math.min(0.2, (o.s[l.id] ?? 0) * 0.03) + Math.min(0.2, (llegan[l.id] ?? 0) * 0.02);
        o.d[l.id] = Math.round(clamp(was + by, CAE, MEJORA) * 100) / 100 || 0;
    }
    o.l = saltos.sort((x, y) => y.s.v - x.s.v || x.s.de.localeCompare(y.s.de)).slice(0, SALTOS).map(({ s, from }, i) => ({ ...s, n: nameOf(makePlayer(rng, `salto-${i}`, s.pos, 50, gender, s.age, landOf(from.clubs[i % from.clubs.length]))) }));
    return o;
}
/** La liga de un club, para saber cuánto cambió. */
const dondes = new Map<string, Map<string, string>>();
export function ligaDe(sport: Sport, gender: Gender, club: string): string | undefined {
    const k = `${sport}:${gender}:${LEAGUES[sport].length}`; let m = dondes.get(k);
    if (!m) { m = new Map(); for (const l of LEAGUES[sport]) if (!l.own && l.gender === gender) { const r = raizDe(sport, l.id); if (r) for (const id of l.clubs) if (!m.has(id) || l.id === r.id) m.set(id, r.id); } dondes.set(k, m); }
    return m.get(club);
}
/** De dónde viene uno del mercado: una liga de su país o, si no hay, cualquiera que valga parecido. */
export function origen(sport: Sport, gender: Gender, rk: Rk | undefined, land: string | null, near: number, rng: Rng): League | null {
    const all = enRanking(sport, gender), suyas = land ? all.filter((l) => l.clubs.some((id) => landOf(id) === land)) : [], l = suyas.length ? suyas : all;
    return l.length ? rng.weighted(l, (q) => 1 / (1 + ((puntos(sport, rk, q) - near) / 8) ** 2)) : null;
}
/** Lo que cobra el club por haberlo formado, en fechas de ingresos: más años en casa y una liga más grande pagan más. */
export const formacion = (anios: number, pts: number) => clamp(0.5 + Math.min(6, anios) * 0.35 + (pts - 70) / 20, 0.5, 4);
/** Si la liga es amateur de las cargadas en la escala local. */
export const esLocal = (sport: Sport, l: League) => l.clubs.some((id) => isAmateur(sport, id));

const num = (v: unknown, lo: number, hi: number) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi, txt = (v: unknown) => typeof v === 'string' && v.length < 80, obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
/** Si viene bien en una copia de seguridad. */
export const soundRk = (r: unknown): boolean => r === undefined || (obj(r) && soundSal(r.sal) && obj(r.d) && obj(r.p) && obj(r.s) && [[r.d, CAE, MEJORA], [r.p, 1, 999], [r.s, 0, 99]].every(([q, lo, hi]) => { const v = Object.values(q as Record<string, unknown>); return v.length < 900 && v.every((x) => num(x, lo as number, hi as number)); })
    && Array.isArray(r.l) && r.l.length <= SALTOS && r.l.every((s) => obj(s) && [s.n, s.pos, s.de, s.a].every(txt) && num(s.age, 15, 45) && num(s.v, 1, 99)));
