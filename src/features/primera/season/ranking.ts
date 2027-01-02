/*
 * El ranking mundial de clubes y el de jugadores, y los fichajes que se recomiendan a partir de ahí. Un club vale por su
 * nivel, por la liga en la que juega y por lo que ganó en los últimos tres años. Un jugador, por su valoración, su liga
 * y su club. Todo en la escala mundial. Sale de la carrera: no guarda nada, salvo los puestos del año anterior. Puro.
 */
import { createRng, hashSeed } from '../../career/engine/random.ts';
import { clamp, findClub, nameOf, ovr, slotsOf, BENCH, STARTERS, type Player, type Pos } from '../data/model.ts';
import { isOwn, LEAGUES, leagueById } from '../data/leagues.ts';
import { ligaConContrato } from '../data/profesional.ts';
import { mediaDe, redondo } from '../data/sueldos.ts';
import { sueldoEn, topeAnual } from './salarios.ts';
import { toWorld } from '../data/scale.ts';
import { price } from './carta.ts';
import { amateurs, clubOf, conContrato, divisionName, esLibre, tratoDe, hasMarket, leagueOf, levelOf, ligaMia, ME, rankingDe, rivalLevel, teamFor, type Career } from './club.ts';
import { baseDe, CAE, ligaDe, MEJORA, plataDe, puntos, TOPE, type Puesto } from './ligas.ts';
import { eyeId, REACH } from './ojeo.ts';
import { cinco } from './trato.ts';

export interface ClubRk { id: string; pts: number; pos: number; /** Puestos que subió desde el año anterior. */ sube: number; liga: string; /** Títulos de las últimas tres temporadas. */ titulos: number }
export interface JugadorRk { p: Player; club: string; liga: string; /** Su valoración, en la escala mundial. */ v: number; pts: number; pos: number }
export interface Recomendado { p: Player; /** El club con el que hay que negociar. Sin club, es un agente libre y firma directo. */ club: string | null; /** Lo que le suma al titular de su puesto. */ mejora: number; joven: boolean; /** Lo que pedirían, más o menos. */ cuesta: number; alcanza: boolean }
/** Cuántos clubes se recuerdan de un año a otro, de cuántos se miran los jugadores y cuántos se muestran. */
const RECUERDA = 200, CLUBES = 150;
export const MUESTRA = 100, RECOMIENDA = 8;
/** De los que hoy no se pueden pagar entran pocos, y nunca uno carísimo. El que apenas suma también sirve si alcanza: es un suplente mejor. */
const CAROS = 3, LEJOS = 3, LIBRES = 3, POCOS = 6;

const mundial = (c: Career, v: number) => (amateurs(c) ? toWorld(v) : v);
const clubes = new WeakMap<Career, ClubRk[]>(), jugadores = new WeakMap<Career, JugadorRk[]>();
/** Con una liga armada a mano, la que comparten más rivales: el club propio se mide con la misma vara que ellos. */
function deVecinos(c: Career) {
    const n = new Map<string, number>(); for (const id of leagueOf(c)) { const q = id === ME ? null : ligaDe(c.sport, c.gender, id); if (q) n.set(q, (n.get(q) ?? 0) + 1); }
    const top = [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]; return top ? leagueById(c.sport, top[0]) : null;
}
/** La división más alta de la pirámide propia, si la armó el usuario: su lugar en la carrera. Si no, -1. */
function armada(c: Career): number {
    if (!c.real) return -1; let i = c.div; for (let n = 0; n < 12 && c.real.tiers[i]?.up >= 0; n++) i = c.real.tiers[i].up;
    return c.real.tiers[i] && isOwn(c.real.tiers[i].id) ? i : -1;
}
/** Con qué nombre se muestra la liga de un club: en una pirámide armada a mano, el de su división. */
export function nombreLiga(c: Career, id: string, liga: string): string {
    const i = armada(c) < 0 ? -1 : c.divs.findIndex((l) => l.includes(id)); return i < 0 ? leagueById(c.sport, liga)?.name ?? '' : divisionName(i, c);
}
/** Los clubes de una división. En el lugar del propio va el que se eligió al empezar. */
const suyosDe = (c: Career, k: number) => (c.divs[k] ?? []).flatMap((id) => (id === ME ? c.from ?? [] : id));
/** La liga del catálogo de la que salió una armada a mano: la que pone más de la mitad de los clubes. */
function original(c: Career, k: number): string | undefined {
    const ids = suyosDe(c, k), de = new Map<string, number>(); for (const id of ids) { const q = ligaDe(c.sport, c.gender, id); if (q) de.set(q, (de.get(q) ?? 0) + 1); }
    const top = [...de].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]; return top && top[1] * 2 > ids.length ? top[0] : undefined;
}
/** Cuánto más o menos valen estos clubes que aquellos. */
const mezcla = (c: Career, ids: readonly string[], de: readonly string[]) => Math.round((promedio(c, [...ids].sort()) - promedio(c, [...de].sort())) * 100) / 100;
/** Lo que vale una liga que no está en el catálogo: el nivel promedio de sus clubes. */
const promedio = (c: Career, ids: readonly string[]) => { const l = ids.flatMap((id) => findClub(c.sport, id)?.level ?? []); return l.length ? l.reduce((a, b) => a + b, 0) / l.length : 50; };
/**
 * El ranking de ligas como se ve en esta carrera: las del catálogo y las armadas a mano. La propia entra con su nombre y deja
 * afuera a la original de la que salió, así los mismos clubes no cuentan dos veces. `mia`: en la que juega el club.
 */
export function rankingLigas(c: Career): (Puesto & { mia?: true })[] {
    const base = rankingDe(c); if (!base.length || !c.real) return base;
    // Lo que crecieron sus clubes, y si juegan otros, cuánto más o menos valen que los de la original.
    const valor = (id: string, ids: readonly string[], o?: Puesto) => { const d = c.rk?.d[id], l = o && leagueById(c.sport, o.id); return clamp(l ? (d === undefined ? o.pts : baseDe(c.sport, l) + d) + mezcla(c, ids, l.clubs) : promedio(c, ids) + (d ?? 0), 10, TOPE); };
    const suma = (id: string, name: string, zone: string, ids: readonly string[], pro: boolean, o?: Puesto): Puesto => { const v = valor(id, ids, o); return { id, name, zone, pts: v, pos: 0, sube: o?.sube ?? 0, pro, sueldo: o?.sueldo ?? 0, mes: pro ? o?.mes ? redondo((o.mes * plataDe(v, true)) / plataDe(o.pts, true)) : redondo((mediaDe(o?.id ?? id, v) * sueldoEn(c.rk, id)) / 12) : 0, ...(pro ? { tope: o?.tope && ids.length ? o.tope : topeAnual(mediaDe(o?.id ?? id, v), STARTERS[c.sport] + BENCH[c.sport], c.rk, id) } : {}), salen: o?.salen ?? 0 }; };
    const tiers = c.real.tiers, k = armada(c), suyos = new Set(c.divs.flat()), nombres = new Map(tiers.map((t) => [t.id, t.name]));
    let l = base.map((q) => ({ ...q, name: nombres.get(q.id) ?? q.name }));
    if (k >= 0) {
        const ids = suyosDe(c, k), og = original(c, k), o = og ? base.find((q) => q.id === og) : undefined;
        l = l.filter((q) => { if (nombres.has(q.id)) return true; const cl = leagueById(c.sport, q.id)?.clubs ?? []; return cl.filter((id) => suyos.has(id)).length * 2 <= cl.length; });
        l.push(suma(tiers[k].id, tiers[k].name, c.real.zone, ids, k === c.div ? conContrato(c) : ligaConContrato(c.sport, tiers[k].id, ids), o));
    }
    // Las otras armadas a mano, salvo las que repiten clubes que ya juegan en otra: esas son otro formato de la misma.
    const reales = new Set([...suyos, ...LEAGUES[c.sport].filter((q) => !q.own).flatMap((q) => q.clubs)]);
    for (const q of LEAGUES[c.sport]) if (q.own && !q.up && q.gender === c.gender && !nombres.has(q.id) && q.clubs.length > 3 && !q.clubs.some((id) => reales.has(id))) l.push(suma(q.id, q.name, q.zone, q.clubs, ligaConContrato(c.sport, q.id, q.clubs)));
    const esta = new Set(l.map((q) => q.id)); let i = c.div; for (let n = 0; n < 12 && tiers[i] && !esta.has(tiers[i].id) && tiers[i].up >= 0; n++) i = tiers[i].up;
    return l.sort((a, b) => b.pts - a.pts || a.id.localeCompare(b.id)).map((q, n) => ({ ...q, pos: n + 1, ...(k >= 0 && c.rk?.p[tiers[k].id] ? { sube: c.rk.p[q.id] ? c.rk.p[q.id] - n - 1 : 0 } : {}), ...(q.id === tiers[i]?.id ? { mia: true as const } : {}) }));
}
/** Un año más en las ligas armadas a mano: la propia se mueve con lo que mejoró cada uno de sus clubes, y las demás, como las del catálogo. */
export function crecenArmadas(prev: Career, c: Career, seed: string): void {
    if (!prev.real || !c.real || !c.rk) return; const k = armada(prev), d = c.rk.d, antes = prev.rk?.d ?? {}, pone = (id: string, v: number) => { d[id] = Math.round(clamp(v, CAE, MEJORA) * 100) / 100 || 0; };
    const rng = createRng(hashSeed(`armadas:${seed}`)), propias = new Set(prev.real.tiers.map((t) => t.id));
    for (const q of [...LEAGUES[c.sport]].sort((a, b) => a.id.localeCompare(b.id))) if (q.own && !q.up && q.gender === c.gender && !propias.has(q.id)) { const was = antes[q.id] ?? 0; pone(q.id, was + (ligaConContrato(c.sport, q.id, q.clubs) ? 0.1 : 0.45) - was * 0.06 + rng.normal(0, 0.5)); }
    if (k < 0) return;
    const id = prev.real.tiers[k].id, og = original(prev, k), juegan = new Set(c.divs[k] ?? []), l = (prev.divs[k] ?? []).filter((q) => juegan.has(q)), was = antes[id] ?? (og ? antes[og] : 0) ?? 0,
        // El club propio cuenta por lo que le saca a los demás: su plantel cambia todo el año, no en el cierre.
        by = l.length ? l.reduce((a, q) => a + (q === ME ? (levelOf(c, ME) - rivalLevel(prev)) * 0.08 : mundial(c, levelOf(c, q)) - mundial(prev, levelOf(prev, q))), 0) / l.length : 0;
    pone(id, was - was * 0.06 + clamp(by * 0.6, -1.5, 1.5));
    Object.assign(c.rk.p, Object.fromEntries(rankingLigas(prev).map((q) => [q.id, q.pos])));
}
/** La liga del club y lo que vale hoy. */
function ligaDeClub(c: Career, id: string): { id: string; pts: number } {
    const l = id === ME ? ligaMia(c) ?? deVecinos(c) : leagueById(c.sport, ligaDe(c.sport, c.gender, id) ?? ''); return l ? { id: l.id, pts: puntos(c.sport, c.rk, l) } : { id: '', pts: 50 };
}
/** Lo que ganó cada club en los últimos tres años. Lo más nuevo pesa más. */
function ganados(c: Career, ids: readonly string[]): Map<string, { n: number; v: number }> {
    const o = new Map<string, { n: number; v: number }>(), porNombre = new Map<string, string | null>(), suma = (id: string | null | undefined, v: number) => { if (!id) return; const q = o.get(id) ?? { n: 0, v: 0 }; o.set(id, { n: q.n + 1, v: q.v + v }); };
    const l = [...c.history, ...(c.closed ? [c.closed] : [])].slice(-3).reverse(); if (!l.length) return o;
    // Dos clubes con el mismo nombre no se pueden distinguir: a esos no se les suma.
    for (const id of ids) { const n = clubOf(c, id).name; porNombre.set(n, porNombre.has(n) ? null : id); }
    l.forEach(({ rec }, i) => { if (!rec) return; const v = 1.5 - i * 0.5; suma(rec.liga.w[0], v); for (const q of rec.copas) suma(q.w[0], v); for (const [, w] of rec.otros) suma(porNombre.get(w), v); });
    return o;
}
/** Todos los clubes del mundo, del primero al último. */
export function rankingClubes(c: Career): ClubRk[] {
    let l = clubes.get(c); if (l) return l;
    const ids = new Set<string>([ME, ...c.divs.flat(), ...c.cont]); for (const q of LEAGUES[c.sport]) if (!q.own && q.gender === c.gender) for (const id of q.clubs) ids.add(id);
    if (c.from) ids.delete(c.from);
    const all = [...ids].sort(), gano = ganados(c, all);
    l = all.map((id) => { const liga = ligaDeClub(c, id), g = gano.get(id); return { id, liga: liga.id, titulos: g?.n ?? 0, pos: 0, sube: 0, pts: mundial(c, levelOf(c, id)) * 0.75 + liga.pts * 0.25 + Math.min(5, g?.v ?? 0) }; })
        .sort((a, b) => b.pts - a.pts || a.id.localeCompare(b.id)).map((q, i) => ({ ...q, pos: i + 1, sube: c.rkc?.[q.id] ? c.rkc[q.id] - (i + 1) : 0 }));
    clubes.set(c, l); return l;
}
/** Los puestos de hoy, para saber el año que viene quién subió. */
export const puestosDeHoy = (c: Career): Record<string, number> => Object.fromEntries(rankingClubes(c).filter((q) => q.pos <= RECUERDA || q.id === ME || leagueOf(c).includes(q.id)).map((q) => [q.id, q.pos]));
/** Los jugadores de los mejores clubes y de la división propia, del primero al último. */
export function rankingJugadores(c: Career): JugadorRk[] {
    let l = jugadores.get(c); if (l) return l;
    const all = rankingClubes(c), mia = new Set([ME, ...leagueOf(c)]), vistos = new Set<string>(), out: JugadorRk[] = [];
    for (const q of all.filter((x) => x.pos <= CLUBES || mia.has(x.id))) {
        const liga = ligaDeClub(c, q.id).pts;
        for (const p of q.id === ME ? c.squad : teamFor(c, q.id).players) { const v = mundial(c, ovr(p)); out.push({ p, club: q.id, liga: q.liga, v: Math.round(v), pts: v * 0.8 + liga * 0.12 + q.pts * 0.08, pos: 0 }); }
    }
    // El que juega en una franquicia y en su club aparece una sola vez.
    l = out.sort((a, b) => b.pts - a.pts || a.club.localeCompare(b.club) || a.p.id.localeCompare(b.p.id)).filter(({ p }) => { const k = `${p.first}|${p.last}|${p.pos}|${p.age}`; return !vistos.has(k) && !!vistos.add(k); }).map((q, i) => ({ ...q, pos: i + 1 }));
    jugadores.set(c, l); return l;
}
/** Lo que vale el que hoy sería el último titular de ese puesto. Con `mas`, el suplente. */
function titular(c: Career, pos: Pos, mas = 0): number {
    const n = Math.max(1, slotsOf(c.sport, c.tactics.formation).filter((s) => s.pos === pos).length) + mas; return c.squad.filter((p) => p.pos === pos).map(ovr).sort((a, b) => b - a)[n - 1] ?? 0;
}
/** A quién conviene ir a buscar: los que mejoran un puesto o tienen mucho por crecer, querrían venir y se pueden pagar. */
export function recomendados(c: Career): Recomendado[] {
    if (!hasMarket(c) || c.am || c.closed || !ligaMia(c)) return [];
    const techo = Math.max(levelOf(c, ME), rivalLevel(c)) + REACH, medio = rivalLevel(c), ya = new Set((c.eyes ?? []).map((q) => q.id)), base = new Map<Pos, number>(), de = (pos: Pos) => { if (!base.has(pos)) base.set(pos, titular(c, pos)); return base.get(pos)!; }, suple = new Map<Pos, number>(), banco = (pos: Pos) => { if (!suple.has(pos)) suple.set(pos, titular(c, pos, 1)); return suple.get(pos)!; };
    const cerca = rankingClubes(c).filter((q) => q.id !== ME).map((q) => ({ q, lejos: Math.abs(levelOf(c, q.id) - medio - 1) })).filter((x) => x.lejos <= 9).sort((a, b) => a.lejos - b.lejos || a.q.pos - b.q.pos).slice(0, CLUBES);
    const all = cerca.flatMap(({ q }) => teamFor(c, q.id).players.flatMap((p, i) => {
        const v = ovr(p), mejora = v - de(p.pos), crece = p.pot - v, joven = p.age <= 22 && p.pot >= de(p.pos) + 4 && mejora >= -6; if (v > techo || ya.has(eyeId(q.id, p)) || p.age > 33 || mejora < -6) return [];
        const cuesta = cinco(price(p) * (i < STARTERS[c.sport] ? 1.3 : 1.1)), alcanza = cuesta <= c.credits; if ((mejora < 1 && !joven && !(alcanza && v > banco(p.pos))) || cuesta > c.credits * LEJOS) return [];
        return [{ p, club: q.id, mejora, joven: joven && mejora < 1, cuesta, alcanza, pts: Math.min(8, mejora) * (mejora < 0 ? 1 : 2) + (p.age <= 24 ? clamp(crece, 0, 12) * 0.6 : 0) + (alcanza ? 8 : -Math.min(12, (cuesta / Math.max(1, c.credits) - 1) * 4)) + (medio - de(p.pos)) * 0.4 - Math.max(0, p.age - 29) * 1.5 + q.pts * 0.05 }];
    })).sort((a, b) => b.pts - a.pts || a.p.id.localeCompare(b.p.id) || a.club.localeCompare(b.club));
    const out: Recomendado[] = [], por: Partial<Record<Pos, number>> = {}, clubs = new Set<string>(), nombres = new Set<string>();
    for (const p of c.market.filter((q) => esLibre(c, q.id)).sort((a, b) => ovr(b) - ovr(a) || a.id.localeCompare(b.id))) { const v = ovr(p), cuesta = tratoDe(c, p).pide; if (v > banco(p.pos) && out.length < LIBRES) { out.push({ p, club: null, mejora: v - de(p.pos), joven: false, cuesta, alcanza: cuesta <= c.credits }); nombres.add(nameOf(p)); } }
    // Primero los que se pueden pagar, con algunos caros en el medio. Si no alcanza para casi nadie, se completa con los que hay que juntar para traer.
    for (const tope of [CAROS, POCOS]) for (const { p, club, mejora, joven, cuesta, alcanza } of all) {
        const n = nameOf(p); if (out.length >= (tope === CAROS ? RECOMIENDA : POCOS)) break;
        if ((!alcanza && out.filter((q) => !q.alcanza).length >= tope) || (por[p.pos] ?? 0) >= 2 || clubs.has(club) || nombres.has(n)) continue;
        por[p.pos] = (por[p.pos] ?? 0) + 1; clubs.add(club); nombres.add(n); out.push({ p, club, mejora, joven, cuesta, alcanza });
    }
    return out;
}
