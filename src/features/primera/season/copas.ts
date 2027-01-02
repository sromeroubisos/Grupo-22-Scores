/*
 * Las copas del mundo que se juegan mientras tanto: los torneos de selecciones y las copas de clubes de cada continente y
 * de cada país. No se guarda nada: salen de la semilla del año, como las otras ligas. Y dónde va cada torneo para
 * encontrarlo: los de tu pirámide, los mundiales, los internacionales y los de cada país. Puro.
 */
import { createRng, hashSeed } from '../../career/engine/random.ts';
import { LEAGUES } from '../data/leagues.ts';
import { CLUBS, type Gender, type Sport } from '../data/model.ts';
import { countryOf } from '../data/names.ts';
import { ENTRE } from '../data/paises.ts';
import { landOf } from '../data/regions.ts';
import { koDays, playTour, type Around, type Tour } from './around.ts';
import { clubCups, FINAL } from './clubcups.ts';
import { compsFor, nations } from './cups.ts';
import { SIDE_NAME, yearCups, type Cupos, type Played } from './cupos.ts';
import { EURO_NAME, EURO_SIDES, euroYear, type Euro } from './eurocopas.ts';
import { levelInYouth } from './m20.ts';
import type { League } from './custom.ts';
import { fixture, quick, quick7, seeded, table, winnerOf, type Result, type Row } from './league.ts';
import { sietesDe } from './mundo-siete.ts';
import { codeOf, CYCLE } from './world.ts';

/** Una copa con grupos. `tables`: cómo van; `pass`: cuántos pasan de cada uno. */
export interface Copa extends Around { sel?: boolean; /** De juveniles. */ juv?: boolean; /** Uno que armó el usuario, con su cuadro. */ mia?: League; hint?: string; groups?: string[][]; tables?: Row[][]; pass?: number; /** Los nombres de las etapas, en un circuito. */ etapas?: string[]; /** Espera a que terminen las ligas. */ espera?: true }
interface Forma { siete?: true; id: string; name: string; zone: string; hint: string; teams: string[]; groups: number; legs?: 1 | 2; advance: number; thirds?: number; cross?: boolean; sel?: boolean; juv?: boolean }
/** Qué es y qué se necesita del año en marcha. */
export interface Ano { sport: Sport; gender: Gender; /** El número de temporada. */ season: number; seed: number; /** Cuánto pasó del año, de 0 a 1. */ done: number; level: (id: string) => number; /** El club real que dirige el usuario: ya está jugando con él. */ off?: string; /** Las copas que reparten lugares, que se juegan una sola vez para todo, y su semilla. */ cupos?: Cupos; euro?: Euro; key?: string }

/** Los grupos en zigzag, para que queden parejos. */
const split = (ids: string[], n: number) => { const g: string[][] = Array.from({ length: n }, () => []); ids.forEach((id, i) => { const r = Math.floor(i / n), k = i % n; g[r % 2 ? n - 1 - k : k].push(id); }); return g; };
/** Las fechas: todos contra todos adentro del grupo o, si se cruzan, cada uno contra los del otro. */
function roundsOf(g: string[][], q: Forma): [string, string][][] {
    if (q.cross && g.length === 2) { const n = Math.min(g[0].length, g[1].length); return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_x, i): [string, string] => (r % 2 ? [g[1][(i + r) % n], g[0][i]] : [g[0][i], g[1][(i + r) % n]]))); }
    const l = g.map((ids) => fixture(ids, q.legs === 2)); return Array.from({ length: Math.max(...l.map((r) => r.length)) }, (_, r) => l.flatMap((x) => x[r] ?? []));
}
export function playCopa(q: Forma, y: Ano): Copa {
    const lv = new Map(q.teams.map((id) => [id, q.juv ? levelInYouth(q.id, y.sport, id, y.level(id)) : y.level(id)])), ids = q.teams.slice().sort((a, b) => lv.get(b)! - lv.get(a)! || a.localeCompare(b)), of = (id: string) => lv.get(id)!;
    const base: Tour = { id: `copa-${q.id}`, name: q.name, zone: q.zone, group: 'copa', tier: -1, ids, rounds: [], cut: 0, up: 0, down: 0 }, more = { hint: q.hint, ...(q.sel ? { sel: true } : {}), ...(q.juv ? { juv: true } : {}), ...(q.siete ? { siete: true as const } : {}) };
    if (!q.groups) return { ...playTour(y.sport, { ...base, knockout: true }, y.seed, of, y.done), ...more };
    const g = split(ids, q.groups), rounds = roundsOf(g, q);
    // Con un solo grupo, o cuando gana el que más suma entre todos, alcanza con una tabla.
    if (q.groups === 1 || !q.advance) return { ...playTour(y.sport, { ...base, rounds, cut: q.advance }, y.seed, of, y.done), ...more };
    const size = q.advance * q.groups + (q.thirds ?? 0), all = rounds.length + koDays(size), at = y.done >= 1 ? all : Math.min(all - 1, Math.round(all * y.done)), now = Math.min(rounds.length, at);
    const game = (key: string, h: string, a: string, ko = false) => { const r = createRng(hashSeed(`${y.seed}:${base.id}:${key}:${h}:${a}`)); return q.siete ? quick7(h, a, of(h), of(a), r, ko) : quick(y.sport, h, a, of(h), of(a), r, ko); };
    const results = rounds.slice(0, now).flatMap((l, r) => l.map(([h, a]) => game(String(r), h, a))), tables = g.map((x) => table(y.sport, x, results)), ko: Result[][] = []; let champion: string | null = null;
    if (now === rounds.length) {
        const best = (n: number) => tables.flatMap((t) => t[n] ?? []).sort((a, b) => b.pts - a.pts || b.pf - b.pc - (a.pf - a.pc) || a.id.localeCompare(b.id)).map((r) => r.id);
        let left = seeded([...Array.from({ length: q.advance }, (_, n) => best(n)).flat(), ...best(q.advance).slice(0, q.thirds ?? 0)]).flat();
        for (let days = at - now; left.length > 1 && days > 0; days--) { const day: Result[] = []; for (let i = 0; i < left.length; i += 2) day.push(game(`ko${left.length}`, left[i], left[i + 1], true)); ko.push(day); left = day.map(winnerOf); }
        if (left.length === 1) champion = left[0];
    }
    return { ...base, ...more, rounds, cut: size, now, results, rows: [], ko, champion, groups: g, tables, pass: q.advance };
}

/** Una copa que ya se jugó entera, mostrada hasta donde va el año. */
function verCopa(q: Forma, y: Ano, p: Played): Copa {
    const ko = p.ko.flat().length, n = p.groups.reduce((a, g) => a + (g.length * (g.length - 1)) / 2, 0), by = p.groups.map((g) => fixture(g, p.results.length - ko > n)), rounds = Array.from({ length: Math.max(...by.map((r) => r.length)) }, (_, r) => by.flatMap((x) => x[r] ?? [])), all = rounds.length + p.ko.length, at = y.done >= 1 ? all : Math.min(all - 1, Math.round(all * y.done)), now = Math.min(rounds.length, at);
    const games = new Map(p.results.slice(0, p.results.length - p.ko.flat().length).map((r) => [`${r.h}|${r.a}`, r])), results = rounds.slice(0, now).flatMap((l) => l.map(([h, a]) => games.get(`${h}|${a}`)!));
    return { id: `copa-${q.id}`, name: q.name, zone: q.zone, group: 'copa', tier: -1, up: 0, down: 0, hint: q.hint, ids: p.groups.flat(), rounds, cut: p.ko[0].length * 2, now, results, rows: [], ko: p.ko.slice(0, at - now), champion: at === all ? p.champion : null, groups: p.groups, tables: p.groups.map((g) => table(y.sport, g, results)), pass: q.advance };
}
/** El Mundial de selecciones y el de Clubes. */
const aparte = (q: Forma) => (q.sel ? q.id.endsWith('mundial') && !q.juv : q.name === WORLD);
/** En cuántas temporadas vuelve el Mundial de selecciones: cero si es este año. La primera temporada es la de 2027. */
export function mundialIn(sport: Sport, gender: Gender, season: number): number { let n = 0; while ((2026 + season + n) % 4 !== CYCLE[sport][gender].mod) n++; return n; }
/** Los torneos de selecciones mayores de este año, sin las copas de clubes ni el seven. */
export const seleccionesDe = (y: Ano): Copa[] => copasDe({ ...y, cupos: undefined, euro: undefined }, undefined, true).filter((t) => t.sel && !t.juv);
/** Los torneos de selecciones y las copas de clubes de este año. `skip`: las que juega tu club, que ya se ven en Copas. */
export function copasDe(y: Ano, skip: (name: string) => boolean = () => false, solo = false): Copa[] {
    const sels = nations(y.sport, y.gender), by = new Map(sels.map((c) => [codeOf(c.id), c.id])), has = new Set(CLUBS[y.sport].map((c) => c.id)), leagues = new Set(LEAGUES[y.sport].filter((l) => l.gender === y.gender).map((l) => l.name));
    const world = !mundialIn(y.sport, y.gender, y.season), year = 2026 + y.season;
    const paises = compsFor(y.sport, y.gender).filter((q) => (!q.id.endsWith('mundial') || world) && (!q.cada || year % q.cada[0] === q.cada[1])).map((q): Forma => ({ ...q, name: q.id.endsWith('mundial') ? 'Mundial de selecciones' : q.name, zone: q.zone ?? '', sel: true, teams: q.teams.length ? q.teams.flatMap((t) => by.get(t) ?? []) : sels.slice(0, q.size).map((c) => c.id) }));
    const clubes = (solo ? [] : clubCups(y.sport, y.gender)).filter((q) => !leagues.has(q.name) && !skip(q.name)).map((q): Forma => ({ ...q, zone: q.zone ?? '', teams: [...new Set(q.teams)].filter((id) => has.has(id) && id !== y.off) }));
    const lib = y.cupos && yearCups(y.cupos, y.season, y.key ?? '', y.off), eu = y.euro && euroYear(y.euro, y.season, y.key ?? '', y.off).cups;
    const hecha = new Map<string, Played>([...(lib ? (['lib', 'sud'] as const).map((k): [string, Played] => [SIDE_NAME[k], lib[k]]) : []), ...(eu ? EURO_SIDES.map((k): [string, Played] => [EURO_NAME[k], eu[k]]) : [])]);
    return [...paises, ...clubes].filter((q) => q.teams.length >= Math.max(q.sel ? 3 : 4, q.groups * 2)).map((q) => { const p = q.sel ? undefined : hecha.get(q.name); if (!aparte(q)) return p ? verCopa(q, y, p) : playCopa(q, y);
        // Los dos Mundiales van aparte: no empiezan hasta que terminan las ligas.
        const fin = y.done >= 1, t = playCopa(q, { ...y, done: fin ? 1 : 0 }); return fin ? t : { ...t, espera: true as const, hint: 'Se juega en seis semanas, cuando terminan las ligas.' };
    }).concat(solo ? [] : sietesDe(y));
}

/** Un lugar donde buscar: adentro, los torneos por grupo. `code`: el del país, para la bandera. */
export interface Lugar { id: string; name: string; kind: 'tuya' | 'mundial' | 'mundo' | 'propios' | 'pais'; code?: string; parts: { title: string; l: Copa[] }[]; /** Por qué no hay nada para ver. */ off?: string }
const WORLD = 'Mundial de Clubes';
/** El país de una liga: el de la mayoría de sus clubes. */
function landIn(t: { ids: string[] }): string { const n = new Map<string, number>(); for (const id of t.ids) { const k = landOf(id); n.set(k, (n.get(k) ?? 0) + 1); } return [...n.keys()].sort((a, b) => n.get(b)! - n.get(a)! || a.localeCompare(b))[0] ?? 'ARG'; }
/** Dónde se busca la copa que juega tu club, que no está en la lista porque la lleva la carrera: lo internacional, o el país si es de uno solo. Null: una que no es de las del juego. */
export function lugarDe(sport: Sport, gender: Gender, name: string): string | null {
    if (name === FINAL) return 'internacional';
    const q = clubCups(sport, gender).find((k) => k.name === name); if (!q) return null;
    const lands = new Set(q.teams.map(landOf)); return q.zone === 'De un país' || lands.size === 1 ? landIn({ ids: q.teams }) : 'internacional';
}
/** Dónde se busca la liga que juega tu club: en su país, o en lo internacional si es de varios. */
export const lugarDeLiga = (id: string, ids: string[]) => (ENTRE.includes(id) ? 'internacional' : landIn({ ids }));
/** En qué parte de ese lugar va. */
export const parteDe = (lugar: string) => (lugar === 'internacional' ? 'Copas de clubes' : 'Copas');
/** Las ligas de un país. Si son muchas y de varias regiones, de a una región, con las nacionales primero. */
function porZona(l: Copa[]): [string, Copa[]][] {
    const z = [...new Set(l.map((t) => t.zone))]; if (l.length < 15 || z.length < 2 || z.length > 9) return [['Ligas', z.flatMap((k) => l.filter((t) => t.zone === k))]];
    return z.map((k) => [k, l.filter((t) => t.zone === k)]);
}
/** Todo ordenado: tu pirámide, los mundiales, lo internacional y después país por país, con la Argentina primero. */
export function lugares(sport: Sport, gender: Gender, season: number, list: Copa[]): Lugar[] {
    const parts = (...l: [string, Copa[]][]) => l.filter(([, q]) => q.length).map(([title, q]) => ({ title, l: q })), out: Lugar[] = [], used = new Set<Copa>(), take = (f: (t: Copa) => boolean) => { const l = list.filter((t) => !used.has(t) && f(t)); l.forEach((t) => used.add(t)); return l; };
    const mias = take((t) => !!t.mia);
    const sel = take((t) => t.id.endsWith('mundial') && !!t.sel), wait = mundialIn(sport, gender, season), clubs = take((t) => t.name === WORLD && !t.sel);
    const tuya = take((t) => t.group === 'tuya' && !t.past), past = take((t) => !!t.past), copas = take((t) => t.group === 'copa' && t.tier >= 0);
    out.push({ id: 'tuya', name: 'Tu pirámide', kind: 'tuya', parts: parts(['Las otras divisiones', tuya.filter((t) => !t.sub)], ...[...new Set(tuya.flatMap((t) => t.sub ?? []))].map((g): [string, Copa[]] => [g, tuya.filter((t) => t.sub === g)]), ['La primera etapa: ya terminó', past], ['Copas de las otras divisiones', copas]) });
    if (mias.length) out.push({ id: 'propios', name: 'Tus campeonatos', kind: 'propios', parts: parts(['', mias]) });
    out.push({ id: 'mundial-sel', name: 'Mundial de selecciones', kind: 'mundial', parts: parts(['', sel]), ...(sel.length ? {} : { off: wait === 1 ? 'Se juega la temporada que viene' : `Se juega en ${wait} temporadas` }) });
    if (clubs.length) out.push({ id: 'mundial-clubes', name: WORLD, kind: 'mundial', parts: parts(['', clubs]) });
    const siete = take((t) => !!t.siete), deA = (f: (t: Copa) => boolean) => siete.filter(f), PRO7 = /siete-(india|ultimate|eeuu)$/;
    if (siete.length) out.push({ id: 'seven', name: 'Seven', kind: 'mundo', parts: parts(['Selecciones', deA((t) => !PRO7.test(t.id))], ['Ligas profesionales', deA((t) => PRO7.test(t.id))]) });
    const juveniles = take((t) => !!t.juv), paises = take((t) => !!t.sel), ligas = take((t) => ENTRE.includes(t.id)).sort((a, b) => ENTRE.indexOf(a.id) - ENTRE.indexOf(b.id)), entre = take((t) => t.id.startsWith('copa-') && t.zone !== 'De un país');
    if (juveniles.length + paises.length + ligas.length + entre.length) out.push({ id: 'internacional', name: 'Internacional', kind: 'mundo', parts: parts(['Ligas de varios países', ligas], ['Copas de clubes', entre], ['Selecciones', paises], ['Juveniles', juveniles]) });
    const lands = new Map<string, Copa[]>(), names = new Map(nations(sport, gender).concat(CLUBS[sport].filter((c) => c.group === 'sel')).map((c) => [countryOf(c.id, 'sel'), c.name]));
    // En Mi Club las ligas del mundo son de una región, que puede juntar varios países.
    for (const t of take(() => true)) { const k = t.region ? `r:${t.zone}` : landIn(t); lands.set(k, [...(lands.get(k) ?? []), t]); }
    // Las divisiones de tu pirámide van también en su país, primeras: si no, ahí parece que faltan.
    const delPais = new Map<string, Copa[]>(); for (const t of tuya) { const k = landIn(t); if (!t.region && LEAGUES[sport].some((l) => l.id === t.id && !l.own)) delPais.set(k, [...(delPais.get(k) ?? []), t]); }
    for (const [k, l] of delPais) lands.set(k, [...l.sort((x, y) => x.tier - y.tier), ...(lands.get(k) ?? [])]);
    const force = new Map(CLUBS[sport].filter((c) => c.group === 'sel' && c.gender === gender).map((c) => [countryOf(c.id, 'sel'), c.level])), rank = (k: string) => (k === 'ARG' ? Infinity : force.get(k.startsWith('r:') ? landIn(lands.get(k)![0]) : k) ?? 0);
    for (const k of [...lands.keys()].sort((a, b) => rank(b) - rank(a) || a.localeCompare(b))) {
        const l = lands.get(k)!, region = k.startsWith('r:'), code = region ? landIn(l[0]) : k, cup = (t: Copa) => t.id.startsWith('copa-');
        out.push({ id: k, name: region ? l[0].zone : names.get(k) ?? l[0].zone, kind: 'pais', code, parts: parts(...porZona(l.filter((t) => !cup(t))), ['Copas', l.filter(cup)]) });
    }
    return out;
}
