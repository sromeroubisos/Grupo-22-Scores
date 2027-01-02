/*
 * La firma, en el Modo carrera profesional. Con el precio cerrado falta convencer al jugador: compara el sueldo, la liga y
 * cuánto va a jugar con lo que le ofrecen otros clubes. Lo que se le promete de minutos queda escrito: si no se cumple, a
 * fin de año se paga una multa. En un préstamo, lo exige su club. Quién compite sale de la semilla. Puro.
 */
import { createRng, hashSeed } from '../../career/engine/random.ts';
import { clamp, findClub, nameOf, ovr, slotsOf, type Player } from '../data/model.ts';
import { ligaConContrato } from '../data/profesional.ts';
import { toWorld } from '../data/scale.ts';
import { CONTRATOS_SRA, mediaDe, redondo } from '../data/sueldos.ts';
import { alzaDe, amateurs, clubOf, conContrato, enSra, hasMarket, ligaMia, ME, planillaDe, porCredito, promedioDe, sueldoMes, topeDe, type Career } from './club.ts';
import { sueldoEn } from './salarios.ts';
import { baseDe, enRanking, ligaDe, puntos } from './ligas.ts';
import { landOf } from '../data/regions.ts';
import { nivelSeleccion, puedeIr } from './windows.ts';
import type { Bio } from './legacy.ts';
import { cinco } from './trato.ts';

/** Lo que se le promete: nada, jugar seguido o ser titular. */
export type Rol = 0 | 1 | 2;
/** Qué parte de los partidos tiene que jugar. */
export const PARTE = [0, 0.35, 0.65] as const;
/** `x`: cuánto más que el sueldo de siempre. `mes`: el contrato, en el Super Rugby Américas. */
export interface Terminos { rol: Rol; x?: number; mes?: number }
/** La cláusula: la parte que tiene que jugar, lo que lleva, de cuántos, y la multa. `av`: ya se avisó que no llega. */
export interface Clausula { n: number; v: number; t: number; m: number; av?: 1 }
export interface Rival { club: string; name: string; liga: string; pts: number; /** Dólares por mes. */ usd: number; rol: Rol }

export const hayFirma = (c: Career): boolean => c.sport === 'rugby' && !!c.real && hasMarket(c) && !c.am && conContrato(c);
const mundial = (c: Career, v: number) => (amateurs(c) ? toWorld(v) : v);
const ptsMia = (c: Career) => { const l = ligaMia(c); return l ? puntos(c.sport, c.rk, l) : 70; };
/** Duplicar el sueldo pesa como doce puntos de liga, y cada escalón de minutos, como diez. */
const gusto = (usd: number, pts: number, rol: number) => 10 * Math.log2(Math.max(1, usd)) + 0.8 * pts + 8 * rol;
/** Cuántos del plantel le ganan el puesto y cuántos lugares hay. */
export function competencia(c: Career, p: Player): { mejores: number; lugares: number } {
    return { mejores: c.squad.filter((q) => q.id !== p.id && q.pos === p.pos && ovr(q) >= ovr(p)).length, lugares: Math.max(1, slotsOf(c.sport, c.tactics.formation).filter((s) => s.pos === p.pos).length) };
}
/** Lo que pide jugar, según quién tenga adelante. */
export function exige(c: Career, p: Player): Rol { const { mejores: m, lugares: n } = competencia(c, p); return m < n ? 2 : m < n + 1 || p.age <= 21 ? 1 : 0; }
/** Lo que pagaría una liga por uno de ese nivel, en dólares por mes. */
function paga(c: Career, id: string, v: number): number {
    const l = enRanking(c.sport, c.gender).find((q) => q.id === id)!, pts = puntos(c.sport, c.rk, l), k = clamp(1.07 ** (v - pts), 0.5, 3), alza = sueldoEn(c.rk, l.id);
    return redondo((l.id === 'sra' ? CONTRATOS_SRA[k > 1.15 ? 2 : k > 0.85 ? 1 : 0] : (mediaDe(l.id, baseDe(c.sport, l)) / 12) * k) * alza);
}
/** Cuánto pagó de más el club en lo que firmó este año, de 0 a 1: tres sueldos al doble ya calientan todo el mercado. */
export function calorDe(c: Career, year = c.season): number {
    let v = 0; for (const p of c.squad) { const b = c.files[p.id]; if (b && !b.pr && b.since === year && (b.x || b.mes)) v += Math.max(0, (b.x ?? b.mes! / Math.max(1, sueldoMes(c, p, true, {}))) - 1); }
    return clamp(v / 3, 0, 1);
}
/** Lo que sube lo que piden y lo que ofrecen los demás mientras dura ese año. */
const caliente = (c: Career) => 1 + 0.08 * calorDe(c, c.season + (c.closed ? 1 : 0));
/** Los otros clubes que lo quieren hoy: ninguno, uno o dos, de ligas parecidas a la tuya. */
export function rivales(c: Career, p: Player, de: string | null): Rival[] {
    if (!hayFirma(c)) return [];
    const rng = createRng(hashSeed(`firma:${c.open?.seed ?? 0}:${c.season}:${de ?? 'libre'}:${nameOf(p)}`)), suerte = rng.next(), n = suerte < 0.4 ? 0 : suerte < 0.8 ? 1 : 2, v = mundial(c, ovr(p)), mia = ptsMia(c), calor = caliente(c), out: Rival[] = [];
    const l = enRanking(c.sport, c.gender).filter((q) => ligaConContrato(c.sport, q.id, q.clubs) && Math.abs(puntos(c.sport, c.rk, q) - mia) <= 10);
    for (let i = 0; i < n && l.length; i++) {
        const q = rng.weighted(l, (x) => 1 / (1 + ((puntos(c.sport, c.rk, x) - mia) / 4) ** 2)), pts = puntos(c.sport, c.rk, q), libres = q.clubs.filter((id) => id !== de && id !== ME && id !== c.from && !out.some((o) => o.club === id)), var1 = rng.float(0.85, 1.15), at = rng.next();
        if (!libres.length) continue;
        const club = libres[rng.int(0, libres.length - 1)], usd = paga(c, q.id, v), lejos = v - (findClub(c.sport, club)?.level ?? pts);
        out.push({ club, name: clubOf(c, club).name, liga: q.name, pts, usd: redondo(usd * (q.id === 'sra' ? 1 : var1) * calor), rol: (lejos > 2 ? (at < 0.7 ? 2 : 1) : lejos > -5 ? (at < 0.6 ? 1 : 0) : 0) as Rol });
    }
    return out;
}
/** De bastante menos que lo que le toca a tres veces, de a un 5%. */
const MENOS = 12, MAS = 60;
/** Lo que se le puede ofrecer de sueldo, del más bajo al más alto. */
export function sueldos(c: Career, p: Player): { t: Pick<Terminos, 'x' | 'mes'>; usd: number }[] {
    // En el Super Rugby Américas, desde el contrato más bajo hasta la mitad más que el más alto.
    if (enSra(c)) { const lo = redondo(CONTRATOS_SRA[0] * alzaDe(c)), hi = CONTRATOS_SRA[2] * alzaDe(c) * 1.5; return Array.from({ length: Math.floor((hi - lo) / 50) + 1 }, (_, i) => lo + i * 50).map((mes) => ({ t: { mes }, usd: mes })); }
    const out: { t: Pick<Terminos, 'x' | 'mes'>; usd: number }[] = [];
    for (let i = MENOS; i <= MAS; i++) { const x = i / 20, usd = sueldoMes(c, p, true, { x }); if (x === 1) { while (out.length && out[out.length - 1].usd >= usd) out.pop(); } if (!out.some((q) => q.usd >= usd)) out.push({ t: x === 1 ? {} : { x }, usd }); }
    return out;
}
/** La selección que dejaría de citarlo si viene a tu club, por la regla de su unión. Null si no cambia nada. */
export function pierdeSel(c: Career, p: Player, de: string | null, casa = c.real?.land ?? ''): string | null {
    const land = p.from ?? c.real?.land ?? '', hoy = de ? landOf(de) : land; return land !== casa && nivelSeleccion(p, land) >= -2 && puedeIr(p, land, hoy, c.real?.reglas) && !puedeIr(p, land, casa, c.real?.reglas) ? land : null;
}
/** Lo que le pesa quedarse sin su selección. */
const DUELE = 9;
const mes = (c: Career, p: Player, t: Terminos) => sueldoMes(c, p, true, t);
/** Si acepta. Cuando no, `gana` es el club que prefiere, o null si lo que no alcanza es lo que se le ofrece. */
export function acepta(c: Career, p: Player, de: string | null, t: Terminos, prestamo = false): { ok: boolean; gana: Rival | null } {
    if (!hayFirma(c)) return { ok: true, gana: null };
    const pts = ptsMia(c), x = t.x ?? 1, mio = (prestamo ? gusto(1000 * x, pts, t.rol) : gusto(mes(c, p, t), pts, t.rol)) - (pierdeSel(c, p, de) ? DUELE : 0), piso = prestamo ? gusto(1000, pts, exige(c, p)) : gusto(mes(c, p, { rol: 0, ...base(c, p) }) * caliente(c), pts, exige(c, p));
    const l = rivales(c, p, de).map((r) => ({ r, v: prestamo ? gusto(1000, r.pts, r.rol) : gusto(r.usd, r.pts, r.rol) })).map((q) => ({ ...q, v: q.v - (pierdeSel(c, p, de, landOf(q.r.club)) ? DUELE : 0) })).sort((a, b) => b.v - a.v)[0];
    if (l && l.v > mio + 1e-6 && l.v >= piso) return { ok: false, gana: l.r };
    return { ok: mio >= piso - 1e-6, gana: null };
}
/** Si con ese sueldo el plantel pasa el tope de la liga. Al que cobra menos que el promedio se lo puede fichar igual: nadie se queda sin completar el plantel. */
export function pasaTope(c: Career, p: Player, t: Terminos): boolean {
    const tope = hayFirma(c) ? topeDe(c) : null; if (!tope) return false;
    const v = mes(c, p, t); return v > promedioDe(c) && planillaDe(c) + v * 12 > tope;
}
/** El contrato que le toca por nivel, sin mejorarlo. */
export const base = (c: Career, p: Player): Pick<Terminos, 'x' | 'mes'> => (enSra(c) ? { mes: sueldoMes(c, p, true, {}) } : {});
/** La multa por no cumplir: un cuarto del sueldo del año, y en un préstamo, también la mitad de lo que costó traerlo. */
export function multaDe(c: Career, p: Player, t: Terminos, cargo = 0): number { return t.rol ? cinco((mes(c, p, t) * 12 * 0.25) / porCredito(c) + cargo / 2) : 0; }
/** Lo que queda escrito en la ficha. */
export function pactado(c: Career, p: Player, t: Terminos, prestamo = false, cargo = 0): Pick<Bio, 'x' | 'mes' | 'cl'> {
    return { ...(!prestamo && t.x && t.x !== 1 ? { x: t.x } : {}), ...(!prestamo && t.mes ? { mes: t.mes } : {}), ...(t.rol ? { cl: { n: PARTE[t.rol], v: 0, t: 0, m: multaDe(c, p, t, cargo) } } : {}) };
}
/** Un partido más: cuenta para los que podían jugar. */
export function cuentaMinutos(c: Career, mins: Record<string, number>, sin: Set<string>): void {
    for (const p of c.squad) {
        const q = c.files[p.id]?.cl; if (!q || (sin.has(p.id) && !mins[p.id])) continue;
        q.t++; q.v = Math.round((q.v + (mins[p.id] ? 1 : 0)) * 100) / 100;
        if (!q.av && q.t >= 5 && q.v / q.t < q.n - 0.12) { q.av = 1; c.news.push(`${nameOf(p)} jugó ${q.v} de ${q.t}. El acuerdo pide el ${Math.round(q.n * 100)}%. Si no llega, la multa es de ${q.m} créditos.`); }
    }
}
/** Fin de año: el que no jugó lo prometido cobra la multa y queda con ganas de irse. */
export function cobraMultas(c: Career): void {
    for (const p of c.squad) {
        const b = c.files[p.id], q = b?.cl; if (!b || !q) continue;
        if (q.t >= 4 && q.v / q.t < q.n - 0.02) { c.credits -= q.m; if (!b.pr) b.sour = true; c.news.push(`No cumpliste lo que le prometiste a ${nameOf(p)}: jugó ${q.v} de ${q.t}. Pagaste una multa de ${q.m} créditos.`); }
        q.v = 0; q.t = 0; delete q.av;
    }
}
/** Uno tuyo ante una oferta: la liga que lo busca, lo que cobraría allá y cuántas de cada cien veces queda enojado si le decís que no. */
export function tienta(c: Career, p: Player, club: string): { liga: string; usd: number; enojo: number } | null {
    const id = hayFirma(c) ? ligaDe(c.sport, c.gender, club) : null, l = id ? enRanking(c.sport, c.gender).find((q) => q.id === id) : undefined; if (!l || !ligaConContrato(c.sport, l.id, l.clubs)) return null;
    const pts = puntos(c.sport, c.rk, l), mia = ligaMia(c)?.id === l.id, aca = sueldoMes(c, p), usd = mia ? (enSra(c) ? aca : redondo(aca * 1.1)) : paga(c, l.id, mundial(c, ovr(p))), d = gusto(usd, pts, 0) - gusto(aca, ptsMia(c), 0);
    return { liga: l.name, usd, enojo: d > 5 ? 75 : d < -5 ? 30 : 55 };
}
export const soundFirma = (b: Bio): boolean => { const n = (v: unknown, hi: number) => v === undefined || (Number.isFinite(v) && (v as number) >= 0 && (v as number) <= hi), q = b.cl; return n(b.x, 3) && n(b.mes, 99000) && (q === undefined || (!!q && [q.n, q.v, q.t, q.m].every((v) => Number.isFinite(v) && v >= 0) && q.n <= 1)); };
