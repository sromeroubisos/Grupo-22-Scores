/*
 * «Tu jugador»: la carrera de uno solo. Arranca con 18 años en la M19 de su club, pelea el puesto con lo que hace en la cancha,
 * sube hasta la Primera y puede llegar al seleccionado. Los torneos no se guardan: salen de la semilla, y encima van los partidos
 * que jugó. De acá al Mundial M20 se llega por una lista de cincuenta que se corta en treinta, y a Europa, sobre todo, por el Super
 * Rugby Américas: ese torneo se juega primero, con la franquicia, y después se vuelve al club. Puro y determinista.
 */
import { createRng, hashSeed, type Rng } from '../../career/engine/random.ts';
import { clamp, clubTactics, CLUBS, conPuesto, findClub, genericSquad, makePlayer, makeSquad, nameOf, ovr, ovrAt, pasaA, porAprender, POSITIONS, SKILL_KEYS, slotsOf, toMatchTeam, type Club, type MatchTeam, type Player, type Pos, type SkillKey } from '../data/model.ts';
import { perfil } from '../data/creado.ts';
import { countryOf } from '../data/names.ts';
import { leagueById, LEAGUES, partOf, type RealLeague } from '../data/leagues.ts';
import { isAmateur } from '../data/scale.ts';
import type { Planilla } from '../match/core.ts';
import { divisionsOf, lift } from './inferiores.ts';
import { fixture, quick, table, type Result, type Row } from './league.ts';
import { HECHOS } from './scorers.ts';
import { jugarVeco, vaAlVeco, zonasVeco, type Veco } from './veco.ts';
import { M20, M20_TEAMS, youthLevel, youthSquad } from './m20.ts';

/** De la M19 a la Primera. */
export type Escalon = 0 | 1 | 2 | 3;
export type Rol = 'titular' | 'suplente' | 'afuera';
/** Un partido que jugó: el marcador y los tries, de cada lado. */
export type Jugado = [hs: number, as: number, ht: number, at: number, w?: 0 | 1];
export interface Total { pj: number; tit: number; tries: number; pts: number; tackles: number; metros: number; /** Suma de los puntajes. */ nota: number }
export interface Temporada extends Total { year: number; club: string; div: Escalon; /** Salió campeón con esa división. */ campeon?: true; /** Y ganó el Veco Villegas. */ veco?: true }
/** Lo que le dejó el último partido, para contarlo una vez. */
export interface Ultimo { rival: string; mio: number; suyo: number; nota: number | null; rol: Rol; dif: number; /** Subió o bajó de división, o ganó un punto de valoración. */ paso?: 1 | -1; ovr?: number; /** Lo que le dejó el entrenamiento. */ entreno?: SkillKey; aprendio?: Pos; /** Perdió un punto de valoración. */ baja?: number; /** Lo que le habían pedido, y si lo hizo. */ metas?: Meta[]; fuera?: number; campeon?: true; /** El que pelea por su puesto y qué puntaje sacó, si jugó. */ el?: { name: string; nota: number }; /** Le ganó el puesto, o lo perdió. */ puesto?: 1 | -1; /** Se cerró la lista del Mundial M20: en qué puesto quedó, o cero si no estaba. */ corte?: number }
/** El que pelea por el mismo puesto. `de`: en qué año, club y división. `v`: cuánto confía en él el entrenador. */
export interface Pelea { de: string; v: number; /** Partidos y suma de puntajes. */ pj: number; s: number }
/** La ventana del seleccionado, cuando termina el torneo. */
export interface Llamado { mayor: boolean; rivales: string[]; k: number }
export interface Yo {
    v: 1; seed: number; club: string; p: Player; year: number;
    /** La fecha que viene. */ k: number; div: Escalon;
    /** Cuánto confía en él su entrenador, de 0 a 100: con `TITULAR` arranca, con `SUBE` lo miran de arriba. */ conf: number;
    /** Lo que lleva juntado para el próximo punto. */ prog: number; /** Qué entrena de más. */ foco: SkillKey | null; /** O el puesto que está aprendiendo. */ apr?: Pos; /** Entrena doble turno. */ doble?: true; /** Fechas que lleva entrenando lo mismo. */ av?: number;
    /** Partidos en esta división, y fechas que le faltan para volver. */ en: number; fuera: number;
    mios: Record<string, Jugado>; /** Lo que hizo en cada partido de su club: tries, puntos y los números, en el orden de `HECHOS`. */ hechos?: Record<string, number[]>; t: Total; hist: Temporada[]; caps: number; juv: number; sel?: Llamado | null; /** Salió campeón con la M19 y juega el Veco Villegas: cuántas fechas van. */ veco?: { k: number }; ult?: Ultimo; /** Está con la franquicia: `club` es la franquicia, y esto, lo que dejó en su club. */ casa?: { club: string; div: Escalon; conf: number };
    /** El que pelea por su puesto. */ riv?: Pelea; /** Colgó los botines. */ fin?: true; /** Hay un partido empezado. */ vivo?: true;
}
export const TITULAR = 50, SUBE = 80, BAJA = 10, EDAD = 18, RETIRO = 40, DESDE = 30;
/** Cuánto menos que la Primera vale cada división, y cuántos partidos hay que jugar antes de que lo suban. */
const MENOS = [14, 9, 5, 0], ANTES = 3;
/** Con menos de este puntaje, un partido lo hace empeorar. */
export const FLOJO = 4.8;
/** Lo que crece en un año entero jugando bien, a los 18. */
const CRECE = 3;
/** El entrenador lo saca, con la pelota parada: en rojo desde los 50 minutos, en naranja bajo desde los 60, o si no le da más el físico. `aire`: de 0 a 1. */
export const loSacan = (minuto: number, nota: number, aire: number, desde = 0): 'mal' | 'cansado' | null => (minuto < Math.max(50, desde + 15) ? null : nota < 4 || (minuto >= 60 && nota < 4.5) ? 'mal' : minuto >= 55 && aire < CANSADO - (nota >= 7.5 ? 0.18 : nota >= 6.5 ? 0.09 : 0) ? 'cansado' : null); // al que la está rompiendo lo aguanta más
export const CANSADO = 0.56;
const NADA: Total = { pj: 0, tit: 0, tries: 0, pts: 0, tackles: 0, metros: 0, nota: 0 };
const azar = (y: Yo, ...at: (string | number)[]) => createRng(hashSeed(`yo:${y.seed}:${y.year}${y.casa ? 's' : ''}:${at.join(':')}`));

/* ---------- el club y su torneo ---------- */
/** Las ligas donde se puede empezar, y la de un club. */
export const ligas = (): RealLeague[] => LEAGUES.rugby.filter((l) => l.clubs.length >= 4);
export const ligaDe = (club: string): RealLeague | undefined => ligas().find((l) => l.clubs.includes(club));
export const clubDe = (y: Yo): Club => findClub('rugby', y.club)!;
/** El Super Rugby Américas: no es un club donde se empieza, es a donde lo llaman desde el suyo. */
const SRA = 'sra';
export const franquicias = (): string[] => (leagueById('rugby', SRA)?.clubs ?? []).filter((id) => findClub('rugby', id));
export const enFranquicia = (id: string) => franquicias().includes(id);
/** Los que tienen torneo: son los que se pueden elegir. */
export const elegibles = (): string[] => { const on = new Set(ligas().filter((l) => l.id !== SRA).flatMap((l) => l.clubs)), no = new Set(franquicias()); return CLUBS.rugby.filter((c) => on.has(c.id) && !no.has(c.id) && c.group !== 'sel').map((c) => c.id); };
const cerca = (club: Club) => ['ARG', 'URU'].includes(countryOf(club.id, club.group));
export const divisiones = (club: Club): string[] => { const l = divisionsOf('rugby', cerca(club)), de = (id: string) => l.find((d) => d.id === id)!.label; return [de('m19'), de('pre'), de('int'), 'Primera']; };
export const ids = (y: Yo) => (ligaDe(y.club)?.clubs ?? [y.club]).filter((id) => findClub('rugby', id));
/** Las fechas del torneo. Si son pocos clubes, ida y vuelta. */
export const fechas = (y: Yo): [string, string][][] => { const l = ids(y).slice().sort((a, b) => hashSeed(`${y.seed}:${y.year}:${a}`) - hashSeed(`${y.seed}:${y.year}:${b}`) || a.localeCompare(b)); return fixture(l, l.length < 10); };
/** Lo que vale la división `div` de un club ese año: no todos tienen inferiores igual de buenas. */
function nivel(y: Yo, id: string, div: Escalon): number {
    const c = findClub('rugby', id)!; return clamp(c.level - MENOS[div] + (div === 3 ? 0 : azar(y, 'nivel', id, div).normal(0, 2, -4, 4)), 14, 99);
}
export const una = (y: Yo, div: Escalon, k: number, h: string, a: string, ko = false): Result => {
    const q = y.mios[`${div}:${k}`];
    if (q && (h === y.club || a === y.club)) return { h, a, hs: q[0], as: q[1], ht: q[2], at: q[3], ...(q[4] === undefined ? {} : { w: q[4] }) };
    return quick('rugby', h, a, nivel(y, h, div), nivel(y, a, div), azar(y, 'r', div, k, h, a) as Rng, ko);
};
export const tabla = (y: Yo, div: Escalon = y.div): Row[] => { const f = fechas(y); return table('rugby', ids(y), f.slice(0, Math.min(y.k, f.length)).flatMap((r, k) => r.map(([h, a]) => una(y, div, k, h, a)))); };
const gana = (r: Result) => (r.w === 1 || (r.w === undefined && r.as > r.hs) ? r.a : r.h);
/** Las semifinales y la final de su división: los cuatro primeros. */
export function llave(y: Yo, div: Escalon = y.div): { semis: [string, string][]; final: [string, string] | null; campeon: string | null } | null {
    const n = fechas(y).length, l = ids(y); if (y.k < n) return null;
    const t = tabla(y, div).map((r) => r.id); if (l.length < 6) return { semis: [], final: null, campeon: t[0] };
    const semis: [string, string][] = [[t[0], t[3]], [t[1], t[2]]]; if (y.k === n) return { semis, final: null, campeon: null };
    const g = semis.map(([h, a]) => gana(una(y, div, n, h, a, true))), final = [g[0], g[1]] as [string, string];
    return { semis, final, campeon: y.k > n + 1 ? gana(una(y, div, n + 1, final[0], final[1], true)) : null };
}

/* ---------- el Veco Villegas ---------- */
/** El Veco de este año, entero o hasta donde lo va jugando. Null si su país no lo juega o si todavía no terminó su liga. */
export function vecoDe(y: Yo): Veco | null {
    const c = clubDe(y), n = fechas(y).length; if (y.casa || c.gender !== 'm' || !enArgentina(y.club) || y.k < n + (ids(y).length < 6 ? 0 : 2)) return null;
    const liga = ligaDe(y.club)!.id, gano = llave(y, 0)?.campeon;
    return jugarVeco(zonasVeco(hashSeed(`yo:${y.seed}:${y.year}`), gano && vaAlVeco(liga) ? { liga, id: gano } : undefined), y.veco ? y.veco.k : 4, (k, h, a, ko) => {
        const q = y.mios[`v:${k}`]; if (q && (h === y.club || a === y.club)) return { h, a, hs: q[0], as: q[1], ht: q[2], at: q[3], ...(q[4] === undefined ? {} : { w: q[4] }) };
        return quick('rugby', h, a, nivel(y, h, 0), nivel(y, a, 0), azar(y, 'veco', k, h, a) as Rng, ko);
    });
}
function citaVeco(y: Yo): Cita | null {
    if (!y.veco || y.veco.k > 3) return null; const k = y.veco.k, v = vecoDe(y); if (!v) return null;
    const g = k < 3 ? v.rounds[k].find((q) => q.includes(y.club)) : v.final?.includes(y.club) ? v.final : undefined;
    return g ? { h: g[0], a: g[1], clave: `v:${k}`, ko: k === 3, etapa: 'veco', n: k + 1, de: 3, rol: rolDe(y) } : null;
}
export const ganoVeco = (y: Yo) => !!y.veco && vecoDe(y)?.campeon === y.club;

/* ---------- lo que viene ---------- */
export interface Cita { h: string; a: string; /** Dónde se guarda. */ clave: string; ko: boolean; etapa: 'fecha' | 'semi' | 'final' | 'veco' | 'juvenil' | 'seleccion'; n: number; de: number; rol: Rol }
/** Lo que tiene que valer para que lo suban a la división de arriba. */
export const hace = (y: Yo) => Math.round(nivel(y, y.club, Math.min(3, y.div + 1) as Escalon)) - 6;
const enPelea = (y: Yo) => `${y.year}:${y.club}:${y.div}`;
const peleaDe = (y: Yo): Pelea => (y.riv?.de === enPelea(y) ? y.riv : { de: enPelea(y), v: TITULAR, pj: 0, s: 0 });
/** Con cuánta confianza arranca de titular: la que el entrenador le tiene al otro. En la selección no pelea con él. */
export const marca = (y: Yo): number => (y.sel ? TITULAR : Math.round(peleaDe(y).v));
/** El que juega en su puesto cuando él no está. */
export function peleaCon(y: Yo): { p: Player; v: number; prom: number | null } | null {
    if (y.fin) return null;
    const t = base(y, { h: y.club, a: y.club, clave: '', ko: false, etapa: 'fecha', n: 1, de: 1, rol: 'titular' }, y.club), k = lugar(t, y.p, 'titular'), q = peleaDe(y);
    return k === undefined ? null : { p: t.players[k], v: marca(y), prom: q.pj ? q.s / q.pj : null };
}
export const rolDe = (y: Yo): Rol => (y.fuera > 0 ? 'afuera' : y.conf >= marca(y) ? 'titular' : 'suplente');
export function proxima(y: Yo): Cita | null {
    if (y.fin) return null;
    const v = citaVeco(y); if (v) return v;
    if (y.sel) { const { rivales, k, mayor } = y.sel, yo = seleccion(y); return k < rivales.length && yo ? { h: k % 2 ? rivales[k] : yo.id, a: k % 2 ? yo.id : rivales[k], clave: `s:${k}`, ko: false, etapa: mayor ? 'seleccion' : 'juvenil', n: k + 1, de: rivales.length, rol: rolDe(y) } : null; }
    const f = fechas(y), n = f.length, cita = (g: [string, string] | undefined, etapa: Cita['etapa'], ko: boolean): Cita | null => (g ? { h: g[0], a: g[1], clave: `${y.div}:${y.k}`, ko, etapa, n: y.k + 1, de: n, rol: rolDe(y) } : null);
    if (y.k < n) return cita(f[y.k].find((g) => g.includes(y.club)), 'fecha', false);
    const ll = llave(y)!; if (y.k === n) return cita(ll.semis.find((g) => g.includes(y.club)), 'semi', true);
    return y.k === n + 1 ? cita(ll.final?.includes(y.club) ? ll.final : undefined, 'final', true) : null;
}
/** Si esa fecha su club queda libre: se pasa sola. */
export const libre = (y: Yo) => !y.fin && !y.sel && y.k < fechas(y).length && !proxima(y);
/** El torneo terminó y no hay seleccionado por jugar: queda cerrar el año. */
export const termino = (y: Yo) => !y.fin && !libre(y) && !proxima(y);

/* ---------- el seleccionado ---------- */
const pais = (y: Yo) => y.p.from ?? countryOf(clubDe(y).id, clubDe(y).group);
export const seleccion = (y: Yo): Club | undefined => findClub('rugby', `${clubDe(y).gender === 'f' ? 'natf' : 'nat'}-${pais(y).toLowerCase()}`);
/** La lista del Mundial M20: empieza el año con cincuenta y al terminar el torneo quedan treinta. */
export const LISTA = 50, CORTE = 30;
export interface Citado { id: string; name: string; pos: Pos; yo?: true }
/** Si tiene edad y su país lo juega. */
export const enEdad = (y: Yo) => !y.fin && !y.casa && y.p.age <= 20 && clubDe(y).gender === 'm' && M20_TEAMS.includes(pais(y)) && !!seleccion(y);
/** Los cincuenta de hoy, en orden, y en qué puesto va: cero si no está. Cuentan lo que vale, cómo viene jugando y lo que confía en él su entrenador. */
export function lista(y: Yo): { l: Citado[]; puesto: number } | null {
    if (!enEdad(y)) return null;
    const s = seleccion(y)!, L = youthLevel(s.id), form = clubTactics('rugby', s).formation, sem = `yo:${y.seed}:${y.year}:m20`;
    // Los treinta del plantel van arriba, y los otros, atrás: el que se mete deja afuera al último.
    const los = youthSquad(M20, 'rugby', 'm', s.id, 2026 + y.year, L, form).slice(0, CORTE), ya = new Set(los.map(nameOf)), mas = ['', 'b'].flatMap((q) => makeSquad('rugby', sem + q, L - 8, 'm', form, 0, pais(y)).map((p) => ({ ...p, id: p.id + q }))).filter((p) => !ya.has(nameOf(p)) && !!ya.add(nameOf(p))).slice(0, LISTA - los.length);
    const va = (p: Player, i: number, lo: number, hi: number) => ({ id: p.id, name: nameOf(p), pos: p.pos, v: clamp(L + 4 - i * 0.55 + createRng(hashSeed(`${sem}:${y.k}:${p.id}`)).normal(0, 1, -2, 2), lo, hi) });
    const otros = [...los.map((p, i) => va(p, i, L - 12, 99)), ...mas.map((p, i) => va(p, los.length + i, 0, L - 12.01))], nota = y.t.pj ? y.t.nota / y.t.pj : 5.9;
    const yo = { id: y.p.id, name: nameOf(y.p), pos: y.p.pos, yo: true as const, v: ovr(y.p) + (y.conf - TITULAR) * 0.1 + clamp((nota - 5.9) * 2.5, -4, 5) };
    const l = [...otros, yo].sort((a, b) => b.v - a.v || a.id.localeCompare(b.id)).slice(0, LISTA), k = l.findIndex((q) => q.id === y.p.id);
    return { l: l.map(({ v: _v, ...q }) => { void _v; return q; }), puesto: k + 1 };
}
/** Si lo llaman al terminar el torneo. A la mayor se llega desde la Primera, y más fácil si jugó en la franquicia; al Mundial M20, si quedó entre los treinta. */
function llaman(y: Yo, puesto: number): Llamado | null {
    const s = seleccion(y); if (!s || y.casa) return null;
    const v = ovr(y.p), c = clubDe(y), rng = azar(y, 'sel'), tres = (l: string[]) => { const pool = l.filter((id) => id !== s.id && findClub('rugby', id)).sort(), out: string[] = []; while (out.length < 3 && pool.length) out.push(pool.splice(rng.int(0, pool.length - 1), 1)[0]); return out; };
    if (y.div === 3 && v >= s.level - (pasoPorSra(y) ? 7 : 4) && y.conf >= TITULAR) return { mayor: true, k: 0, rivales: tres(CLUBS.rugby.filter((q) => q.group === 'sel' && q.gender === c.gender && q.id !== s.id && Math.abs(q.level - s.level) <= 12).map((q) => q.id)) };
    return puesto > 0 && puesto <= CORTE ? { mayor: false, k: 0, rivales: tres(M20_TEAMS.map((q) => `nat-${q.toLowerCase()}`)) } : null;
}

/* ---------- los equipos ---------- */
function base(y: Yo, q: Cita, id: string): MatchTeam {
    const c = findClub('rugby', id)!, t = toMatchTeam('rugby', c), form = clubTactics('rugby', c).formation;
    if (q.etapa === 'juvenil') return { ...t, players: youthSquad(M20, 'rugby', c.gender, id, 2026 + y.year, youthLevel(id), form) };
    if (q.etapa === 'seleccion' || y.div === 3) return t;
    // En las inferiores juega gente inventada, y nadie tiene menos de 18.
    const sem = `yo:${y.seed}:${y.year}:${id}:${y.div}`, l = genericSquad('rugby', sem, nivel(y, id, y.div), c.gender, form, countryOf(c.id, c.group)).slice(0, 23);
    return { ...t, players: y.div ? l : l.map((p, i) => ({ ...p, age: 18 + (hashSeed(`${sem}:${i}`) % 2) })) };
}
/** Qué lugar le toca: de titular, el del más flojo de su puesto; de suplente, el del banco que más se le parece. */
function lugar(t: MatchTeam, p: Player, rol: 'titular' | 'suplente'): number | undefined {
    const l = t.players, slots = slotsOf('rugby', t.tactics.formation), n = slots.length;
    const lugares = l.map((_, i) => i).filter((i) => (rol === 'titular' ? i < n && slots[i].pos === p.pos : i >= n)), flojo = (i: number) => (rol === 'titular' ? ovrAt(l[i], p.pos) : (l[i].pos === p.pos ? -1000 : 0) - ovrAt(l[i], p.pos));
    return lugares.sort((a, b) => flojo(a) - flojo(b) || a - b)[0];
}
/** Lo pone en su lugar. Si arranca de titular, el que le pelea el puesto va al banco. */
function conEl(t: MatchTeam, p: Player, rol: Rol): MatchTeam {
    if (rol === 'afuera') return t;
    const k = lugar(t, p, rol); if (k === undefined) return t;
    const l = t.players.slice(), otro = l[k], b = rol === 'titular' ? lugar(t, p, 'suplente') : undefined; l[k] = { ...p, inj: 0 }; if (b !== undefined) l[b] = otro;
    return { ...t, players: l };
}
/** El equipo de un club en una división, como se ve en los menús. Con `el`, lo pone en su lugar si es el suyo; si está lesionado, igual figura. */
export function equipoDe(y: Yo, id: string, div: Escalon, el = false): MatchTeam {
    const t = base({ ...y, div }, { h: id, a: id, clave: '', ko: false, etapa: 'fecha', n: 1, de: 1, rol: 'titular' }, id); return el && id === y.club && div === y.div && !y.fin ? conEl(t, y.p, y.conf >= marca(y) ? 'titular' : 'suplente') : t;
}
/** Los dos equipos de esa fecha, con él adentro, y de qué lado está. */
export function equipos(y: Yo, q: Cita): { home: MatchTeam; away: MatchTeam; lado: 0 | 1 } {
    const yo = q.etapa === 'juvenil' || q.etapa === 'seleccion' ? seleccion(y)!.id : y.club, lado = q.h === yo ? 0 : 1, t = [base(y, q, q.h), base(y, q, q.a)]; t[lado] = conEl(t[lado], { ...y.p, energy: energia(y) }, q.rol);
    return { home: t[0], away: t[1], lado };
}

/* ---------- lo que le piden ---------- */
export type MetaId = 'tackles' | 'metros' | 'quiebres' | 'pases' | 'robos' | 'try' | 'limpio';
export interface Meta { id: MetaId; n: number; ok?: boolean }
/** Lo que se le puede pedir a cada puesto en seis minutos. Sale de medir partidos enteros: un poco más de lo que hace la máquina. */
const PIDEN: Record<string, [MetaId, number][]> = {
    adelante: [['tackles', 4], ['metros', 25], ['quiebres', 2], ['robos', 1], ['limpio', 1]],
    tercera: [['tackles', 5], ['metros', 35], ['quiebres', 3], ['robos', 1], ['limpio', 1]],
    MS: [['pases', 16], ['tackles', 3], ['metros', 12], ['limpio', 1]],
    AP: [['pases', 7], ['metros', 25], ['tackles', 3], ['quiebres', 1], ['limpio', 1]],
    CE: [['metros', 25], ['tackles', 2], ['quiebres', 1], ['pases', 2], ['try', 1]],
    WI: [['metros', 30], ['try', 1], ['quiebres', 1], ['tackles', 1], ['limpio', 1]],
    FB: [['metros', 25], ['tackles', 2], ['quiebres', 1], ['pases', 3], ['try', 1]],
};
/** Los seis minutos con los que se midió, y cuánto más o menos se hace en uno más largo o más corto. */
const SEIS = 360, largo = (seg: number) => clamp(seg / SEIS, 0.7, 1.6);
/** Los tres objetivos del próximo partido, según el puesto, lo que dura y si arranca de titular. */
export function metas(y: Yo, seg = SEIS): Meta[] {
    const q = proxima(y); if (!q || q.rol === 'afuera') return [];
    const l = PIDEN[y.p.pos] ?? PIDEN[y.p.pos === 'TL' ? 'tercera' : 'adelante'], rng = azar(y, 'metas', q.clave), pool = l.slice(), k = largo(seg) * (q.rol === 'titular' ? 1 : 0.5), out: Meta[] = [];
    while (out.length < 3 && pool.length) { const [id, n] = pool.splice(rng.int(0, pool.length - 1), 1)[0]; out.push({ id, n: n < 2 ? n : Math.max(1, id === 'metros' ? Math.round((n * k) / 5) * 5 : Math.round(n * k)) }); }
    return out.sort((a, b) => l.findIndex((x) => x[0] === a.id) - l.findIndex((x) => x[0] === b.id));
}
/** Cuánto lleva de un objetivo. Jugar limpio cuenta si además hizo algo: esconderse no es jugar limpio. */
export const lleva = (m: Meta, q: Planilla, tries: number) => (m.id === 'try' ? tries : m.id === 'limpio' ? (q.penales + q.perdidas === 0 && q.tackles + q.pases + q.quiebres >= 3 ? 1 : 0) : Math.floor(q[m.id]));
export const cumple = (m: Meta, q: Planilla, tries: number) => lleva(m, q, tries) >= m.n;

/* ---------- lo que entrena ---------- */
/** La gente que se suma a ayudarlo, a medida que junta partidos. */
export const AYUDAS = [{ id: 'preparador', pj: 10 }, { id: 'kinesiologo', pj: 25 }, { id: 'mentor', pj: 50 }] as const;
export type Ayuda = (typeof AYUDAS)[number]['id'];
export const ayuda = (y: Yo, id: Ayuda) => total(y).pj >= AYUDAS.find((q) => q.id === id)!.pj;
/** Cada cuántas fechas rinde lo que entrena. Con doble turno, antes; de grande o ya muy bueno, más despacio. */
export const cadaCuanto = (y: Yo) => Math.max(2, Math.round((y.apr ? 10 : 8) * (y.doble ? 0.65 : 1) * (y.p.age >= 29 || ovr(y.p) >= 80 ? 1.5 : 1) * (ayuda(y, 'mentor') ? 0.8 : 1)));
/** Con cuánta energía llega al partido: el doble turno se paga en las piernas. */
export const energia = (y: Yo) => (y.doble && (y.foco || y.apr) ? (ayuda(y, 'preparador') ? 95 : 90) : 100);
/** Si todavía le sirve entrenar eso: nunca pasa de su techo. */
export const sirve = (p: Player, k: SkillKey) => p.sk[k] < 99 && ovr({ ...p, sk: { ...p.sk, [k]: p.sk[k] + 1 } }) <= Math.max(p.pot, ovr(p));
/** Elige qué entrenar: una habilidad, un puesto o nada. Cambiar de idea empieza de nuevo. */
export function entrenar(y: Yo, que: { foco?: SkillKey | null; apr?: Pos; doble?: boolean }): Yo {
    const n: Yo = { ...y }; if (que.doble !== undefined) { if (que.doble) n.doble = true; else delete n.doble; return n; }
    delete n.apr; n.foco = que.foco ?? null; if (que.apr && porAprender(y.p).includes(que.apr)) { n.apr = que.apr; n.foco = null; }
    if (n.apr !== y.apr || n.foco !== y.foco) n.av = 0; return n;
}
/** Pasa a jugar de otro de sus puestos: ahí hay que pelearle el lugar a otro. */
export function cambiaPuesto(y: Yo, pos: Pos): Yo { const p = pasaA(y.p, pos); if (p === y.p) return y; const n: Yo = { ...y, p }; delete n.riv; if (n.apr && !porAprender(p).includes(n.apr)) { delete n.apr; n.av = 0; } return n; }
/** Una fecha de entrenamiento. */
function entrena(n: Yo, u: Ultimo) {
    if (!n.foco && !n.apr) return; const cada = cadaCuanto(n); n.av = (n.av ?? 0) + 1; if (n.av < cada) return; n.av = 0;
    if (n.apr) { u.aprendio = n.apr; n.p = conPuesto(n.p, n.apr); delete n.apr; }
    else if (n.foco && sirve(n.p, n.foco)) { n.p = { ...n.p, sk: { ...n.p.sk, [n.foco]: n.p.sk[n.foco] + 1 } }; u.entreno = n.foco; }
}

/* ---------- después del partido ---------- */
/** Lo que suma o resta cada cosa que hace. */
export const VALE = { tackles: 0.15, metros: 0.018, quiebres: 0.28, robos: 0.5, pases: 0.03, errados: -0.16, perdidas: -0.35, penales: -0.35, enseguida: -0.12, try: 0.8, meta: 0.3, asistencias: 0.7, erradas: -0.12 };
/** Dos tries, o los pases de dos, ya son un buen partido aunque lo demás haya salido flojo: de ahí no baja. Con uno solo no hay piso. */
const piso = (tantos: number, asistencias = 0, erradas = 0) => (tantos + asistencias >= 2 ? Math.min(9, 5.6 + 0.75 * (tantos + asistencias)) - 0.2 * erradas : 1);
/** Del 8 para arriba cada décima cuesta más: un 9 es un partidazo. */
const freno = (v: number) => (v > 8 ? 8 + (v - 8) * 0.6 : v);
/** El puntaje de lo que hizo. Se mira por lo que jugó: el que entró veinte minutos no tiene que hacer lo mismo que un titular. */
export function notaDe(q: Planilla, mins: number, tries: number, pts: number, gano: boolean, /** Las veces que lo bajaron donde la recibió, los objetivos que cumplió y lo que dura el partido. */ { enseguida = 0, metas = 0, seg = SEIS }: { enseguida?: number; metas?: number; seg?: number } = {}): number {
    const v = VALE, erradas = (q.tiros ?? 0) - (q.palos ?? 0), suma = Math.min(q.tackles, 11) * v.tackles + q.metros * v.metros + q.quiebres * v.quiebres + q.robos * v.robos + q.pases * v.pases + tries * v.try + Math.max(0, pts - tries * 5) * 0.09 + (q.asistencias ?? 0) * v.asistencias + erradas * v.erradas + q.errados * v.errados + q.perdidas * v.perdidas + q.penales * v.penales + Math.min(enseguida, 6) * v.enseguida;
    return Math.round(clamp(freno(Math.max(piso(tries, q.asistencias, erradas), 4.5 + suma / (clamp(mins * 1.1, 0.45, 1) * largo(seg))) + metas * v.meta + (gano ? 0.4 : 0)), 1, 10) * 10) / 10;
}
/** Lo que lleva hecho en el partido que se está jugando. */
export interface Lleva { q: Planilla; tries: number; pts: number; enseguida: number }
const HOJA: Planilla = { tackles: 0, errados: 0, metros: 0, quiebres: 0, pases: 0, robos: 0, perdidas: 0, penales: 0, asistencias: 0, palos: 0, tiros: 0 };
export const llevaDe = (m: { planilla: Record<string, Planilla>; enseguida: Record<string, number>; scores: { pid: string; kind: string; points: number }[] }, id: string): Lleva => { const l = m.scores.filter((g) => g.pid === id); return { q: { ...(m.planilla[id] ?? HOJA) }, tries: l.filter((g) => g.kind.startsWith('Try')).length, pts: l.reduce((v, g) => v + g.points, 0), enseguida: m.enseguida[id] ?? 0 }; };
/** Lo que ya no se le puede ir: jugar limpio recién se sabe al final. */
const cerrada = (m: Meta, c: Lleva) => m.id !== 'limpio' && cumple(m, c.q, c.tries);
/** Lo que va a jugar: el partido entero, o desde que entra. */
const espera = (entra?: number) => (entra ? 1 - entra / 80 : 1);
/** El puntaje que lleva. Al terminar se suman la victoria y haber jugado limpio. */
export const notaVivo = (c: Lleva, l: Meta[], seg: number, entra?: number) => notaDe(c.q, espera(entra), c.tries, c.pts, false, { enseguida: c.enseguida, seg, metas: l.filter((m) => cerrada(m, c)).length });
export type Jugada = 'try' | 'asistencias' | 'robos' | 'quiebres' | 'tackles' | 'penales' | 'perdidas' | 'errados' | 'enseguida' | 'meta';
/** Qué hizo entre `a` y `b` que valga la pena contar, y cuánto sumó o restó cada cosa. */
export function jugadas(a: Lleva, b: Lleva, l: Meta[], seg: number, entra?: number): { id: Jugada; v: number }[] {
    const por = 1 / (clamp(espera(entra) * 1.1, 0.45, 1) * largo(seg)), out: { id: Jugada; v: number }[] = [], suma = (id: Exclude<Jugada, 'meta'>, n: number) => { if (n > 0) out.push({ id, v: VALE[id] * n * por }); };
    suma('try', b.tries - a.tries); suma('asistencias', (b.q.asistencias ?? 0) - (a.q.asistencias ?? 0)); for (const k of ['robos', 'quiebres', 'tackles', 'penales', 'perdidas', 'errados'] as const) suma(k, b.q[k] - a.q[k]); suma('enseguida', b.enseguida - a.enseguida);
    const n = l.filter((m) => cerrada(m, b) && !cerrada(m, a)).length; if (n) out.push({ id: 'meta', v: VALE.meta * n }); return out;
}
export interface Hecho { score: [number, number]; ht: number; at: number; w?: 0 | 1; q?: Planilla; mins: number; tries: number; pts: number; lesion?: boolean; fechas?: number; /** Las veces que lo bajaron donde la recibió, y lo que duró el partido, en segundos. */ enseguida?: number; seg?: number }
/** Si a su club no le queda nada por jugar, el torneo se termina sin él y se fija si lo llaman. */
function cierraTorneo(n: Yo): Yo {
    const f = fechas(n).length; if (n.k >= f && !proxima(n)) { const m = lista(n); n.k = Math.max(n.k, f + (ids(n).length < 6 ? 0 : 2)); n.sel = llaman(n, m?.puesto ?? 0); if (n.div === 0 && llave(n)?.campeon === n.club && vaAlVeco(ligaDe(n.club)?.id) && !n.casa && clubDe(n).gender === 'm') n.veco = { k: 0 }; if (m && n.ult) n.ult.corte = m.puesto; }
    return n;
}
/** Cierra la fecha. `r`: lo que pasó si la jugó; sin eso, se simula. */
export function cerrar(y: Yo, r?: Hecho): Yo {
    const q = proxima(y); if (!q) return libre(y) ? cierraTorneo({ ...structuredClone(y), k: y.k + 1, fuera: Math.max(0, y.fuera - 1), ult: undefined }) : y;
    const n: Yo = { ...structuredClone(y), ult: undefined, vivo: undefined }, rng = azar(y, 'cierre', q.clave), sel = q.etapa === 'juvenil' || q.etapa === 'seleccion', yo = sel ? seleccion(y)!.id : y.club, lado = q.h === yo ? 0 : 1;
    const en = (id: string) => (q.etapa === 'juvenil' ? youthLevel(id) : findClub('rugby', id)!.level);
    const res: Result = r ? { h: q.h, a: q.a, hs: r.score[0], as: r.score[1], ht: r.ht, at: r.at, w: r.w } : sel ? quick('rugby', q.h, q.a, en(q.h), en(q.a), azar(y, 'sel', q.n) as Rng) : q.etapa === 'veco' ? quick('rugby', q.h, q.a, nivel(y, q.h, 0), nivel(y, q.a, 0), azar(y, 'veco', q.n - 1, q.h, q.a) as Rng, q.ko) : una(y, y.div, y.k, q.h, q.a, q.ko);
    if (r && !sel) n.mios[q.clave] = [res.hs, res.as, res.ht, res.at, ...(r.w === undefined ? [] : [r.w])] as unknown as Jugado;
    const mio = lado ? res.as : res.hs, suyo = lado ? res.hs : res.as, gano = gana(res) === yo && (mio !== suyo || q.ko), jugo = q.rol !== 'afuera' && (!r || r.mins > 0.02), mins = r?.mins ?? (q.rol === 'titular' ? 1 : 0.3);
    // Simular rinde un poco menos que jugarlo: lo que hace la diferencia es estar en la cancha.
    const pedido = r?.q && jugo ? metas(y, r.seg).map((m) => ({ ...m, ok: cumple(m, r.q!, r.tries) })) : [];
    const vale = sel ? en(yo) : nivel(y, y.club, y.div), nota = !jugo ? null : r?.q ? notaDe(r.q, mins, r.tries, r.pts, gano, { enseguida: r.enseguida, seg: r.seg, metas: pedido.filter((m) => m.ok).length }) : Math.round(clamp(rng.normal(5.9 + (ovr(y.p) - vale) * 0.07 + (gano ? 0.3 : 0), 0.7, 3, 9), 1, 10) * 10) / 10;
    const u: Ultimo = { rival: lado ? q.h : q.a, mio, suyo, nota, rol: q.rol, dif: 0, ...(pedido.length ? { metas: pedido } : {}) };
    if (nota !== null) {
        const de = r?.q, tries = r ? r.tries : 0, tackles = de ? de.tackles : Math.round(rng.int(3, 9) * mins), metros = Math.round(de ? de.metros : rng.int(8, 45) * mins);
        if (!sel) n.hechos = { ...n.hechos, [q.clave]: [tries, r?.pts ?? 0, ...HECHOS.map((k) => (k === 'tackles' ? tackles : k === 'metros' ? metros : Math.round(de?.[k] ?? 0)))] };
        n.t = { pj: n.t.pj + 1, tit: n.t.tit + (q.rol === 'titular' ? 1 : 0), tries: n.t.tries + tries, pts: n.t.pts + (r?.pts ?? 0), tackles: n.t.tackles + tackles, metros: n.t.metros + metros, nota: Math.round((n.t.nota + nota) * 10) / 10 };
        if (sel) { if (q.etapa === 'seleccion') n.caps++; else n.juv++; } else n.en++;
        const conf = clamp(Math.round(n.conf + clamp((nota - 5.7) * 7 + clamp((ovr(y.p) - vale) * 0.4, -3, 4), -14, 18)), 0, 100); u.dif = conf - n.conf; n.conf = conf;
        // Crece jugando, y más de joven. Un año muy bueno son unos tres puntos y medio, uno regular, uno y medio, y con la franquicia, uno más.
        const edad = y.p.age <= 19 ? 1 : y.p.age <= 22 ? 0.75 : y.p.age <= 25 ? 0.55 : y.p.age <= 28 ? 0.4 : 0; n.prog += (y.casa ? 0.18 : CRECE / Math.max(10, fechas(y).length)) * edad * clamp((nota - 4.6) / 2.6, 0, 1.45) * (0.55 + 0.45 * mins);
        const was = ovr(n.p); while (n.prog >= 1) { n.prog--; if (ovr(n.p) < n.p.pot) lift(n.p, 1); } if (ovr(n.p) > was) u.ovr = ovr(n.p);
        // Y jugando mal, empeora. Lo que se simula no le saca nada: ahí no fue su culpa.
        if (de && nota < FLOJO) { n.prog -= (4.6 / Math.max(10, fechas(y).length)) * ((FLOJO - nota) / 2) * (0.55 + 0.45 * mins); while (n.prog <= -1) { n.prog++; lift(n.p, -1); } if (ovr(n.p) < was) u.baja = ovr(n.p); }
    }
    if (!y.fuera) entrena(n, u);
    // El otro también suma o resta: juega entero si él no arrancó, y un rato si lo sacaron.
    const con = sel ? null : peleaCon(y);
    if (con) {
        const pe = peleaDe(y), rato = q.rol !== 'titular' ? 1 : r?.q ? clamp(1 - mins, 0, 1) : 0; let v = pe.v, { pj, s } = pe;
        if (rato > 0.12) { const suya = Math.round(clamp(azar(y, 'pelea', q.clave).normal(5.8 + (ovr(con.p) - vale) * 0.06 + (gano ? 0.3 : 0), 0.8, 3.5, 8.5), 1, 10) * 10) / 10; v += (suya - 5.8) * 5 * rato; pj++; s = Math.round((s + suya) * 10) / 10; u.el = { name: nameOf(con.p), nota: suya }; }
        n.riv = { de: pe.de, v: clamp(v + (TITULAR - v) * 0.2, 40, 62), pj, s };
    }
    n.fuera = Math.max(0, n.fuera - 1); const cae = (r?.lesion ? Math.max(1, rng.int(1, 4) - Number(ayuda(y, 'kinesiologo'))) : 0) + (r?.fechas ?? 0); if (cae) { n.fuera += cae; u.fuera = n.fuera; }
    if (sel) n.sel = { ...n.sel!, k: n.sel!.k + 1 }; else if (q.etapa === 'veco') { n.veco = { k: y.veco!.k + 1 }; if (ganoVeco(n)) u.campeon = true; } else {
        n.k++;
        // Solo se cambia de división durante el torneo: los playoffs se juegan con la que se llegó.
        if (n.k < fechas(n).length && nota !== null) {
            const d = n.div; if (d < 3 && n.conf >= SUBE && n.en >= ANTES && ovr(n.p) >= hace(n)) { n.div = (d + 1) as Escalon; n.conf = 42; n.en = 0; u.paso = 1; }
            else if (d > 0 && !n.casa && n.conf <= BAJA && n.en >= ANTES && !(d === 1 && n.p.age > 19)) { n.div = (d - 1) as Escalon; n.conf = 55; n.en = 0; u.paso = -1; }
        }
        // Quién se quedó con el puesto, si los dos siguen en la misma división.
        if (con && n.div === y.div && nota !== null) { const era = y.conf >= marca(y), es = n.conf >= marca(n); if (era !== es) { u.puesto = es ? 1 : -1; u.el ??= { name: nameOf(con.p), nota: 0 }; } }
        n.ult = u; cierraTorneo(n); if (n.k >= fechas(n).length && llave(n)?.campeon === n.club) u.campeon = true;
    }
    n.ult = u; return n;
}

/* ---------- el fin de año ---------- */
/** Lo que jugó este año con la franquicia, si jugó. */
export const pasoPorSra = (y: Yo): Temporada | undefined => y.hist.find((h) => h.year === y.year && h.pj > 0 && enFranquicia(h.club));
const promedio = (t: Total) => (t.pj ? t.nota / t.pj : 0);
const tierra = (id: string) => { const c = findClub('rugby', id)!; return countryOf(c.id, c.group); };
/** La franquicia de su país que lo quiere para el año que viene: la misma, si le fue bien, o la que le toque. Se mira la Primera de su club. */
export function franquicia(y: Yo): string | null {
    const c = clubDe(y); if (y.casa || y.fin || c.gender !== 'm' || y.div < 3 || y.t.pj < 5) return null;
    const v = ovr(y.p), ya = pasoPorSra(y), l = franquicias().filter((id) => tierra(id) === tierra(y.club) && v >= findClub('rugby', id)!.level - (promedio(y.t) >= 6.3 ? 11 : 8)).sort(); if (!l.length) return null;
    if (ya && l.includes(ya.club) && promedio(ya) >= 5.2) return ya.club;
    return l[azar(y, 'franquicia').int(0, l.length - 1)];
}
/** Se terminó el torneo de la franquicia: vuelve a su club, a donde estaba. */
export const vuelve = (y: Yo) => !!y.casa && termino(y);
/** Los clubes que lo quieren: mejores que el suyo y a su altura. Al que viene de un país con franquicias, afuera lo miran si jugó el Super Rugby Américas; desde la Primera de su club, le tiene que haber ido muy bien y llega a un club más chico. */
export function ofertas(y: Yo): string[] {
    const c = clubDe(y), v = ovr(y.p), aca = countryOf(c.id, c.group), rng = azar(y, 'pase'); if (y.casa || y.div < 3 || y.t.pj < 5) return [];
    const hay = c.gender === 'm' && franquicias().some((id) => tierra(id) === aca), sra = pasoPorSra(y), tope = !hay ? v + 4 : sra ? v + (promedio(sra) >= 6 ? 6 : 3) : promedio(y.t) >= 6.6 ? v - 4 : 0;
    // De grande, el club donde empezó siempre lo espera.
    const cuna = y.hist[0]?.club, casa = y.p.age >= DESDE && cuna && cuna !== y.club && findClub('rugby', cuna) && !enFranquicia(cuna) ? [cuna] : [];
    const l = elegibles().map((id) => findClub('rugby', id)!).filter((q) => q.id !== c.id && q.gender === c.gender && q.level >= c.level + 3 && !casa.includes(q.id) && (countryOf(q.id, q.group) === aca ? q.level <= v + 4 : q.level <= tope && !isAmateur('rugby', q.id) && y.p.age >= 20)).sort((a, b) => b.level - a.level || a.id.localeCompare(b.id)).slice(0, 14);
    const out: string[] = []; while (out.length + casa.length < 3 && l.length) out.push(l.splice(rng.int(0, l.length - 1), 1)[0].id); return [...out, ...casa];
}
/** Pasa el torneo que terminó a la historia y deja todo listo para el que sigue. */
function anota(y: Yo): Yo {
    const n = structuredClone(y); n.hist = [...n.hist, { ...n.t, year: y.year, club: y.club, div: y.div, ...(llave(y)?.campeon === y.club ? { campeon: true as const } : {}), ...(ganoVeco(y) ? { veco: true as const } : {}) }].slice(-50);
    n.t = { ...NADA }; n.mios = {}; delete n.hechos; delete n.veco; n.k = 0; n.sel = null; n.ult = undefined; n.en = 0; n.fuera = Math.max(0, n.fuera - 2); return n;
}
export const puedeRetirarse = (y: Yo) => !y.casa && y.p.age >= DESDE;
/** Cierra la temporada y arranca la otra, en el mismo club o en `club`. Si es la franquicia, primero se juega ese torneo y después se vuelve. */
export function otroAnio(y: Yo, club = y.club, basta = false): Yo {
    if (!termino(y)) return y;
    if (y.casa) { const { club: id, div, conf } = y.casa, n = anota(y), bien = clamp(Math.round((promedio(y.t) - 5.4) * 8), -6, 12); delete n.casa; return { ...n, club: id, div, conf: clamp(conf + bien, 25, 90) }; }
    if (!basta && club !== y.club && club === franquicia(y)) { const n = otroAnio(y); return n.fin ? n : { ...n, casa: { club: y.club, div: n.div, conf: n.conf }, club, div: 3, conf: 46 }; }
    const n = anota(y), va = club !== y.club && ofertas(y).includes(club) ? club : y.club;
    n.year++; n.fuera = 0; n.p.age++; n.club = va;
    // Desde los 31 el físico afloja, de a poco.
    if (n.p.age > 30) lift(n.p, n.p.age > 35 ? -2 : -1);
    // A los 20 se termina la M19. En un club nuevo hay que ganarse el lugar.
    if (n.div === 0 && n.p.age > 19) { n.div = 1; n.conf = 40; } else n.conf = va === y.club ? clamp(Math.round(40 + (n.conf - 40) * 0.6), 25, 70) : 42;
    if (basta || n.p.age >= RETIRO) n.fin = true;
    return n;
}

/* ---------- empezar y guardar ---------- */
export function nacer(club: Club, d: { first: string; last: string; pos: Pos; look?: Player['look']; from?: string }, seed: number): Yo {
    const land = d.from ?? countryOf(club.id, club.group), v = clamp(Math.round(club.level - MENOS[0] + 1), 18, 80), p = makePlayer(createRng(hashSeed(`yo:${seed}`)), `yo-${seed.toString(36)}`, d.pos, v, club.gender, EDAD, land);
    return { v: 1, seed, club: club.id, year: 0, k: 0, div: 0, conf: 42, prog: 0, foco: null, en: 0, fuera: 0, mios: {}, t: { ...NADA }, hist: [], caps: 0, juv: 0, p: { ...p, first: d.first, last: d.last, from: land, sk: perfil(d.pos, v), pot: clamp(Math.max(v + 28, club.level + 18), v, 97), ...(d.look ? { look: d.look } : {}) } };
}
/** Se puede cambiar de país mientras no jugó con ninguna selección. */
export const eligePais = (y: Yo) => !y.fin && !y.caps && !y.juv && !y.sel;
export const conPais = (y: Yo, from: string): Yo => (eligePais(y) ? { ...y, p: { ...y.p, from } } : y);
/** Si lo guardado se puede seguir jugando. */
export function soundYo(y: unknown): y is Yo {
    const q = y as Yo; if (!q || typeof q !== 'object' || q.v !== 1 || !q.p || !q.p.sk || !q.p.look || !q.t || !q.mios || !Array.isArray(q.hist)) return false;
    if ((q.av !== undefined && !Number.isFinite(q.av)) || (q.apr !== undefined && !POSITIONS.rugby.includes(q.apr)) || (q.foco && !SKILL_KEYS.includes(q.foco))) return false;
    return [q.seed, q.year, q.k, q.conf, q.prog, q.en, q.fuera, q.caps, q.juv, q.p.age, ...Object.values(q.t), ...SKILL_KEYS.map((k) => q.p.sk[k])].every(Number.isFinite) && [0, 1, 2, 3].includes(q.div) && (!q.casa || (!!findClub('rugby', q.casa.club) && !!ligaDe(q.casa.club) && [0, 1, 2, 3].includes(q.casa.div) && Number.isFinite(q.casa.conf))) && !!findClub('rugby', q.club) && !!ligaDe(q.club) && (!q.veco || Number.isFinite(q.veco.k)) && (!q.riv || [q.riv.v, q.riv.pj, q.riv.s].every(Number.isFinite)) && (!q.sel || (Array.isArray(q.sel.rivales) && q.sel.rivales.every((id) => !!findClub('rugby', id))));
}
/** Todo lo que lleva jugado, con el año en curso. */
export const total = (y: Yo): Total => [...y.hist, y.t].reduce<Total>((a, b) => ({ pj: a.pj + b.pj, tit: a.tit + b.tit, tries: a.tries + b.tries, pts: a.pts + b.pts, tackles: a.tackles + b.tackles, metros: a.metros + b.metros, nota: a.nota + b.nota }), NADA);
export const enArgentina = (club: string) => partOf(ligaDe(club)?.zone ?? '') === 'Argentina';
