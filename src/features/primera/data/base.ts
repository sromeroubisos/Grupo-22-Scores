/*
 * UNA BASE DE DATOS: los clubes que alguien retocó (nombre, camiseta, plantel), los que creó y las divisiones que armó, en
 * un archivo para compartir. Puro. El archivo viene de afuera: se arma todo de nuevo con lo que se reconoce, y si algo no
 * es del juego no entra ninguna parte.
 */
import type { Apodos } from './apellidos.ts';
import { FIELDS, SHAPES, SYMBOLS, TONES, TOPS, type Badge } from './badges.ts';
import type { Ground, Hour } from './ground.ts';
import type { Conf } from './eras.ts';
import { COPAS, DE_FRANQUICIAS, MAX_GRUPOS, GROUP_OPTIONS, MAX_CRUCE, PASS_OPTIONS, TOP_OPTIONS, type Fmt, type SharedCup, isOwn, LEAST, originalLeague, OWN_DIVISION, type OwnDivision } from './leagues.ts';
import { FORMATIONS, originalClub, ovr, PATTERNS, POSITIONS, SKILL_KEYS, STARTERS, type Club, type Kit, type Player, type Pos, type Skills, type Sport, type Tactics } from './model.ts';
import { known } from './names.ts';
import { leerMolde, type Molde } from './molde.ts';
import { seNombra, type Nombres } from './nombres.ts';

export const FORMATO_BASE = 'g22-primera-base';
/** Topes: el archivo tiene que entrar en el celular junto con las partidas. */
export const MAX_BASE = 4e6, MAX_CLUBES = 300, MAX_DIVISIONES = 92, MAX_NOMBRES = 5000, MAX_APODOS = 30000;
const MAX_PLANTEL = 45, MAX_LIGA = 30;
/** Lo más que se le descuenta a un club. */
export const MAX_MENOS = 30;

/** Lo armado a mano: es una parte de la partida. */
export interface Armado { edits: Club[]; teams: Club[]; divisions: OwnDivision[] }
export interface Base extends Armado { nombre: string; sport: Sport; /** Un torneo suelto, sin jugar. */ torneo?: Molde; /** El jugador que se comparte: viaja con su club. */ foco?: string; /** Un complemento de nombres: cómo se llama cada club. Va solo. */ nombres?: Nombres; /** Con ellos, cómo se lee cada jugador de los planteles. */ jugadores?: Apodos }
/** Lo que se comparte de a uno. */
export type Clase = 'club' | 'jugador' | 'division' | 'formato' | 'torneo' | 'nombres';
/** Lo que se muestra antes de bajarla. */
export interface Cuenta { /** Si es una cosa sola. Sin esto, es una base entera. */ clase?: Clase; /** El que se comparte solo. */ jugador?: { pos: Pos; v: number }; /** Cuántos juegan esa división o ese torneo. */ equipos?: number; clubes?: number; nuevos?: number; divisiones?: number; jugadores?: number; logos?: number; nombres?: number; /** Los nombres: en la lista se busca por ellos. */ muestra: string[]; /** Para dibujar sus escudos. */ caras?: { name: string; kit: Kit }[] }
/** La que está puesta: de qué partes se compone y lo que había antes en su lugar. */
export interface Puesta { nombre: string; autor: string; edits: string[]; teams: string[]; divisions: string[]; antes: Club[]; /** Lo mismo, de las ligas del juego que se habían cambiado. */ ligas?: OwnDivision[] }

/* ---------- revisar ---------- */
type Raw = Record<string, unknown>;
class Mal extends Error {}
const obj = (v: unknown): Raw => { if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new Mal('objeto'); return v as Raw; };
const list = (v: unknown, max: number): unknown[] => { if (!Array.isArray(v) || v.length > max) throw new Mal('lista'); return v; };
const num = (v: unknown, min: number, max: number): number => { if (typeof v !== 'number' || !(v >= min && v <= max)) throw new Mal(`número ${String(v)}`); return v; };
const one = <T extends string>(v: unknown, l: readonly T[]): T => { if (!l.includes(v as T)) throw new Mal(`opción ${String(v)}`); return v as T; };
const NOMBRE = /^[’'\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} .,:;'’‘ʻʼ`´"“”&+/()ºª°#_-]*$/u;
const text = (v: unknown, max: number): string => { if (typeof v !== 'string' || v.length > max || !NOMBRE.test(v)) throw new Mal(`texto ${String(v).slice(0, 40)}`); return v; };
const hex = (v: unknown): string => { if (typeof v !== 'string' || !/^#[0-9a-f]{6}$/i.test(v)) throw new Mal('color'); return v; };
const id = (v: unknown, re: RegExp): string => { if (typeof v !== 'string' || !re.test(v)) throw new Mal(`id ${String(v).slice(0, 40)}`); return v; };
const PROPIO = /^propio-[a-z0-9]{1,14}$/, MIA = new RegExp(`^${OWN_DIVISION}[a-z0-9]{1,14}(-[0-9]{1,2})?$`), GENTE = /^[\p{L}\p{M}\p{N}:._|'’-]{1,90}$/u;
const ids = <T extends string>(l: readonly { id: T }[]) => l.map((q) => q.id);
/** Los campos que están: así lo que falta sigue faltando. */
const some = <T extends object>(q: Raw, how: { [K in keyof T]?: (v: unknown) => T[K] }): Partial<T> => { const out: Partial<T> = {}; for (const k of Object.keys(how) as (keyof T & string)[]) if (q[k] !== undefined && q[k] !== null) out[k] = how[k]!(q[k]); return out; };

function readBadge(v: unknown): Badge {
    const q = obj(v);
    // Una imagen subida vive solo en el dispositivo de quien la subió: viaja lo que se dibuja sin ella.
    return { shape: one(q.shape, ids(SHAPES)), field: one(q.field, ids(FIELDS)), symbol: one(q.symbol, ids(SYMBOLS)), top: one(q.top, ids(TOPS)), tone: one(q.tone, ids(TONES)), ...some<Badge>(q, { text: (t) => text(t, 5) }) };
}
function readKit(v: unknown, alt = true): Kit {
    const q = obj(v);
    return { a: hex(q.a), b: hex(q.b), shorts: hex(q.shorts), pattern: one(q.pattern, ids(PATTERNS)), ...some<Kit>(q, { c: hex, d: hex, collar: hex, cuff: hex, side: hex, sock: hex, ...(alt ? { alt: (k: unknown) => readKit(k, false), third: (k: unknown) => readKit(k, false), badge: readBadge } : {}) }) };
}
function readPlayer(sport: Sport, v: unknown): Player {
    const q = obj(v), sk = obj(q.sk), look = obj(q.look), pct = (n: unknown) => num(n, 1, 99);
    return {
        id: id(q.id, GENTE), first: q.first === '' ? '' : text(q.first, 40), last: text(q.last, 40), pos: one(q.pos, POSITIONS[sport]), age: Math.round(num(q.age, 14, 60)), sk: Object.fromEntries(SKILL_KEYS.map((k) => [k, pct(sk[k])])) as unknown as Skills, pot: pct(q.pot),
        energy: 100, inj: 0, pj: 0, goals: 0, look: { skin: hex(look.skin), hair: hex(look.hair), style: num(look.style, 0, 3) as Player['look']['style'], ...some<Player['look']>(look, { f: (n) => num(n, 0, 0xffffffff) }) },
        ...some<Player>(q, { from: (c) => { if (typeof c !== 'string' || !known(c)) throw new Mal('país'); return c; }, ini: () => 1 as const, pos2: (x) => (x === null ? null : one(x, POSITIONS[sport])), pos3: (x) => (x === null ? null : one(x, POSITIONS[sport])) }),
    };
}
const HORAS: Hour[] = ['auto', 'dia', 'tarde', 'noche'];
const readGround = (v: unknown): Ground => some<Ground>(obj(v), { name: (t) => (t === '' ? '' : text(t, 60)), size: (n) => num(n, 1, 5), hour: (h) => one(h, HORAS), seats: hex, roof: hex, turf: (n) => num(n, 1, 5), lights: (n) => num(n, 1, 5) });
const readTactics = (sport: Sport, v: unknown): Tactics => { const q = obj(v), part = (n: unknown) => num(n, 0, 1); return { formation: one(q.formation, ids(FORMATIONS[sport])), ancho: part(q.ancho), ritmo: part(q.ritmo), presion: part(q.presion), pie: part(q.pie) }; };
function readClub(sport: Sport, v: unknown, own: boolean): Club {
    const q = obj(v), key = own ? id(q.id, PROPIO) : id(q.id, /^[\w-]{1,90}$/), was = own ? undefined : originalClub(sport, key); if (!own && !was) throw new Mal(`club ${key}`);
    const squad = q.squad === undefined ? undefined : list(q.squad, MAX_PLANTEL).map((p) => readPlayer(sport, p));
    if (squad && (squad.length < STARTERS[sport] || new Set(squad.map((p) => p.id)).size !== squad.length)) throw new Mal(`plantel ${key}`);
    return {
        id: key, name: text(q.name, 40), short: q.short === '' ? '' : text(q.short, 5), kit: readKit(q.kit), level: num(q.level, 1, 99), gender: was ? was.gender : one(q.gender, ['m', 'f']), group: was ? was.group : 'propio',
        ...(squad ? { squad } : {}), ...some<Club>(q, { tactics: (t) => readTactics(sport, t), ground: readGround, land: (c) => { if (typeof c !== 'string' || !known(c)) throw new Mal('país'); return c; }, clasico: (c) => id(c, /^[\w-]{1,90}$/), zona: (c) => id(c, /^[a-z0-9-]{2,24}$/) }),
    };
}
const uniq = <T extends { id: string }>(l: T[]) => { if (new Set(l.map((q) => q.id)).size !== l.length) throw new Mal('repetido'); return l; };

/** Cómo se juega una liga. Cada club va en una sola conferencia, y el cruce es con una liga que existe. */
/** Una copa entre ligas, con su formato. */
const readCup = (q: Raw, league: (v: unknown) => string, there: (v: string) => boolean): SharedCup => ({ name: text(q.name, 40), with: list(q.with, 30).map(league).filter(there), ...some<Omit<SharedCup, 'name' | 'with'>>(q, { groups: (v) => pick(v, GROUP_OPTIONS), pass: (v) => pick(v, PASS_OPTIONS), top: (v) => pick(v, TOP_OPTIONS), laps: (v) => (pick(v, [1, 2]) === 2 ? 2 : 1), lib: (v) => v === true || undefined, por: (v) => Object.fromEntries(Object.entries(obj(v)).slice(0, 31).map(([k, x]): [string, number] => [league(k), Math.round(num(x, 0, MAX_GRUPOS))]).filter(([k]) => there(k))) }) });
const pick = (v: unknown, l: number[]) => Number(one(String(v), l.map(String)));
function readFmt(q: Raw, clubs: string[], league: (v: unknown) => string, there: (v: string) => boolean): { fmt?: Fmt } {
    const f: Fmt = some<Fmt>(q, {
        laps: (v) => one(String(v), ['1', '2']) === '2' ? 2 : 1, cut: (v) => one(String(v), ['0', '2', '4', '6', '8', '16']) && Number(v), dos: (v) => v === true,
        conf: (v) => { const c = obj(v), of = list(c.of, 8).map((z) => list(z, MAX_GRUPOS).map((x) => id(x, /^[\w-]{1,90}$/)).filter((x) => clubs.includes(x))), names = list(c.names, 8).map((t) => text(t, 40)), all = of.flat(); if (of.length < 2 || names.length !== of.length || new Set(all).size !== all.length) throw new Mal('conferencias'); return { names, of, cross: Math.round(num(c.cross, 0, MAX_LIGA)), ...some<Pick<Conf, 'mode'>>(c, { mode: (v) => one(v, ['general', 'grupos'] as const) }) }; },
        menos: (v) => Object.fromEntries(Object.entries(obj(v)).filter(([k]) => clubs.includes(k)).map(([k, n]) => [k, Math.round(num(n, 1, MAX_MENOS))])),
        bonus: (v) => one(v, ['cuatro', 'tres'] as const),
        mas: (v) => Math.round(num(v, -10, 20)), top: (v) => Math.round(num(v, 2, MAX_LIGA)), sube: (v) => one(v, ['tabla', 'directo', 'espera'] as const),
        ko: (v) => one(v, ['sorteo', 'cruce', 'conf'] as const),
        cruce: (v) => { const c = obj(v); return { with: league(c.with), n: Math.round(num(c.n, 1, MAX_CRUCE)) }; },
    });
    if (f.cruce && !there(f.cruce.with)) delete f.cruce;
    return Object.keys(f).length ? { fmt: f } : {};
}

const titular = (v: unknown) => (typeof v === 'string' && NOMBRE.test(v) ? v.slice(0, 40) : '');
/** Abre una base. O entra entera o no entra. */
export function leerBase(t: string): { ok: true; base: Base } | { ok: false; why: string } {
    const no = (why: string) => ({ ok: false as const, why });
    if (t.length > MAX_BASE) return no('Esa base de datos es demasiado grande.');
    let q: Raw;
    try { q = obj(JSON.parse(t)); } catch { return no('Ese archivo no es una base de datos del juego.'); }
    if (q.formato !== FORMATO_BASE || (q.sport !== 'rugby' && q.sport !== 'hockey')) return no('Ese archivo no es una base de datos del juego.');
    if (typeof q.version !== 'number' || q.version > 1) return no('Esa base de datos es de una versión más nueva del juego.');
    const sport: Sport = q.sport;
    try {
        if (q.nombres !== undefined) {
            if ([q.edits, q.teams, q.divisions].some((l) => l !== undefined && list(l, 0).length) || q.torneo !== undefined || q.foco !== undefined) throw new Mal('nombres con otra cosa');
            const all = Object.entries(obj(q.nombres)); if (all.length > MAX_NOMBRES) throw new Mal('nombres');
            // El que acá no existe se saltea: la lista puede ser de otra versión del catálogo.
            const nombres: Nombres = Object.fromEntries(all.map(([k, v]) => { const l = list(v, 2); return [id(k, /^[\w-]{1,90}$/), [text(l[0], 40), l[1] === '' ? '' : text(l[1], 5)]] as const; }).filter(([k]) => seNombra(sport, k)));
            const gente = q.jugadores === undefined ? [] : Object.entries(obj(q.jugadores)); if (gente.length > MAX_APODOS) throw new Mal('jugadores');
            const jugadores: Apodos = Object.fromEntries(gente.map(([k, v]) => { if (k.length > 60 || typeof v !== 'string' || !/^\p{L}?\//u.test(v)) throw new Mal('jugador'); const at = v.indexOf('/') + 1; return [k, v.slice(0, at) + text(v.slice(at), 40)]; }));
            return Object.keys(nombres).length ? { ok: true, base: { nombre: titular(q.nombre), sport, edits: [], teams: [], divisions: [], nombres, ...(gente.length ? { jugadores } : {}) } } : no('Esa base de datos está vacía.');
        }
        const edits = uniq(list(q.edits ?? [], MAX_CLUBES).map((c) => readClub(sport, c, false))), teams = uniq(list(q.teams ?? [], MAX_CLUBES).map((c) => readClub(sport, c, true)));
        if (edits.length + teams.length > MAX_CLUBES) return no(`Una base de datos lleva hasta ${MAX_CLUBES} clubes.`);
        const raws = list(q.divisions ?? [], MAX_DIVISIONES).map(obj), league = (v: unknown) => id(v, /^[\w-]{1,60}$/), mine = raws.map((d) => { const k = league(d.id); return originalLeague(sport, k) ? k : id(k, MIA); }), there = (v: string) => !!originalLeague(sport, v) || mine.includes(v);
        const divisions = uniq(raws.map((d, i): OwnDivision => {
            const real = originalLeague(sport, mine[i]), gender = one(d.gender, ['m', 'f']), at = (v: unknown) => { if (v === null || v === undefined) return null; const l = league(v); if (!there(l) || l === mine[i]) throw new Mal(`liga ${l}`); return l; };
            const clubs = [...new Set(list(d.clubs, d.fmt && obj(d.fmt).conf ? MAX_GRUPOS : MAX_LIGA).map((c) => { const key = id(c, /^[\w-]{1,90}$/), club = teams.find((x) => x.id === key) ?? originalClub(sport, key); if (!club || club.gender !== gender) throw new Mal(`club ${key} en división`); return key; }))];
            if (clubs.length < LEAST) throw new Mal('división corta'); if (real && real.gender !== gender) throw new Mal('rama');
            // Una liga del juego cambiada sigue en su lugar.
            return { id: mine[i], name: text(d.name, 40), zone: real?.zone ?? text(d.zone, 40), gender, up: real ? real.up : at(d.up), swap: Math.round(num(d.swap, 0, 6)), ...(d.ac === undefined ? {} : { ac: Math.round(num(d.ac, 0, 6)) }), down: real ? null : at(d.down), clubs, ...Object.fromEntries(COPAS.flatMap((k) => (d[k] ? [[k, readCup(obj(d[k]), league, there)]] : []))), ...(d.fmt ? readFmt(obj(d.fmt), clubs, league, (v) => there(v) && v !== mine[i]) : {}), ...(!real && d.fran !== undefined ? { fran: one(d.fran, DE_FRANQUICIAS) } : {}) };
        }));
        const torneo = q.torneo === undefined ? undefined : leerMolde(sport, obj(q.torneo), (key) => [...teams, ...edits].find((x) => x.id === key) ?? originalClub(sport, key), (t) => text(t, 40)) ?? undefined; if (q.torneo !== undefined && !torneo) throw new Mal('torneo');
        const foco = q.foco === undefined ? undefined : id(q.foco, GENTE); if (foco !== undefined && (edits.length + teams.length !== 1 || !edits.concat(teams)[0].squad?.some((p) => p.id === foco))) throw new Mal('jugador');
        if (!edits.length && !teams.length && !divisions.length && !torneo) return no('Esa base de datos está vacía.');
        return { ok: true, base: { nombre: titular(q.nombre), sport, edits, teams, divisions, ...(torneo ? { torneo } : {}), ...(foco ? { foco } : {}) } };
    } catch (e) { if (!(e instanceof Mal)) throw e; return no('Esa base de datos tiene algo que el juego no reconoce.'); }
}

/* ---------- armar ---------- */
/** Lo que se publica: todo lo armado o una cosa sola. */
export type Pieza = Armado & Pick<Base, 'torneo' | 'foco' | 'nombres' | 'jugadores'>;
/** Una pirámide entera y propia: una sola arriba, y todas las demás ascienden a otra de ahí. No toca ninguna liga del juego. */
export const esFormato = (d: OwnDivision[]) => d.length > 1 && d.every((x) => isOwn(x.id) && (x.up === null || d.some((y) => y.id === x.up && y !== x))) && d.filter((x) => !x.up).length === 1;
/** Qué es, por lo que trae: nadie lo declara. Undefined: una base entera. */
export function claseDe(b: Pieza): Clase | undefined {
    const all = [...b.teams, ...b.edits], d = b.divisions;
    if (b.nombres) return 'nombres'; if (b.torneo) return 'torneo'; if (b.foco) return 'jugador'; if (!d.length) return all.length === 1 ? 'club' : undefined;
    if (!all.every((c) => d.some((x) => x.clubs.includes(c.id)))) return undefined;
    return d.length === 1 ? 'division' : esFormato(d) ? 'formato' : undefined;
}
/** El archivo con lo armado a mano. */
export const armarBase = (sport: Sport, nombre: string, q: Pieza): string => JSON.stringify({ formato: FORMATO_BASE, version: 1, nombre, sport, edits: q.edits, teams: q.teams, divisions: q.divisions, torneo: q.torneo, foco: q.foco, nombres: q.nombres, jugadores: q.jugadores });
/** Lo que hizo uno, sin lo que vino en la base que tiene puesta. */
export function loMio(q: Armado, on: Puesta | null | undefined): Armado {
    if (!on) return { edits: q.edits, teams: q.teams, divisions: q.divisions };
    return { edits: [...q.edits.filter((c) => !on.edits.includes(c.id)), ...on.antes], teams: q.teams.filter((c) => !on.teams.includes(c.id)), divisions: [...q.divisions.filter((d) => !on.divisions.includes(d.id)), ...(on.ligas ?? [])] };
}
/** Lo que ocupan los nombres en la ficha de una publicación: la base de datos no acepta fichas de más de 6.000 bytes. */
const MUESTRA = 4500;
/** La ficha de una publicación: qué trae, con los nombres que entran. */
export function contar(b: Pieza, sport: Sport = 'rugby'): Cuenta {
    const q = ficha(b, sport), e = new TextEncoder(); let n = 0;
    return { ...q, muestra: q.muestra.filter((t) => (n += e.encode(JSON.stringify(t)).length + 2) <= MUESTRA) };
}
function ficha(b: Pieza, sport: Sport): Cuenta {
    const all = [...b.teams, ...b.edits], clase = claseDe(b), p = b.foco ? all[0].squad!.find((x) => x.id === b.foco)! : undefined, caras = (l: Club[]) => l.slice(0, 3).map((c) => ({ name: c.name, kit: c.kit }));
    if (b.nombres) {
        const l = Object.entries(b.nombres).flatMap(([id, [name]]) => { const c = originalClub(sport, id); return c ? [{ name, kit: c.kit, level: c.level }] : []; }).sort((x, y) => y.level - x.level);
        return { clase, nombres: Object.keys(b.nombres).length, muestra: [...new Set(l.map((x) => x.name))].slice(0, MAX_CLUBES + MAX_DIVISIONES), caras: l.slice(0, 3).map(({ name, kit }) => ({ name, kit })) };
    }
    if (p) return { clase, jugador: { pos: p.pos, v: ovr(p) }, muestra: [`${p.first} ${p.last}`.trim(), all[0].name], caras: caras(all) };
    if (b.torneo) return { clase, equipos: b.torneo.teams.length, clubes: b.edits.length, nuevos: b.teams.length, muestra: [b.torneo.name, ...b.torneo.teams.map((t) => t.name)], caras: b.torneo.teams.slice(0, 3).map((t) => ({ name: t.name, kit: t.kit })) };
    if (clase === 'division') { const l = b.divisions[0].clubs.flatMap((x) => all.find((q) => q.id === x) ?? originalClub(sport, x) ?? []); return { clase, equipos: l.length, clubes: b.edits.length, nuevos: b.teams.length, muestra: [b.divisions[0].name, ...l.map((x) => x.name)], caras: caras(l) }; }
    if (clase === 'formato') { const top = b.divisions.find((d) => !d.up)!, l = [...new Set(b.divisions.flatMap((d) => d.clubs))], arriba = top.clubs.flatMap((x) => all.find((q) => q.id === x) ?? originalClub(sport, x) ?? []); return { clase, equipos: l.length, divisiones: b.divisions.length, clubes: b.edits.length, nuevos: b.teams.length, muestra: b.divisions.map((d) => d.name), caras: caras(arriba) }; }
    return { ...(clase ? { clase } : {}), clubes: b.edits.length, nuevos: b.teams.length, divisiones: b.divisions.length, jugadores: all.reduce((n, c) => n + (c.squad?.length ?? 0), 0), muestra: [...all.map((c) => c.name), ...b.divisions.map((d) => d.name)].slice(0, MAX_CLUBES + MAX_DIVISIONES), caras: all.slice(0, 3).map((c) => ({ name: c.name, kit: c.kit })) };
}

/* ---------- poner y sacar ---------- */
type Usa = (id: string) => boolean;
/** Lo de la base que se toca a mano pasa a ser propio: no se va al quitarla. */
export function apropiar(on: Puesta | null | undefined, was: Armado, now: Armado): Puesta | null {
    if (!on) return null;
    const de = (q: Armado, l: 'edits' | 'teams' | 'divisions', k: string) => (q[l] as { id: string }[]).find((x) => x.id === k), igual = (l: 'edits' | 'teams' | 'divisions') => on[l].filter((k) => { const a = de(was, l, k), b = de(now, l, k); return !!b && (a === b || JSON.stringify(a) === JSON.stringify(b)); });
    const edits = igual('edits'), divisions = igual('divisions'); return { ...on, edits, teams: igual('teams'), divisions, ...(on.ligas ? { ligas: on.ligas.filter((d) => divisions.includes(d.id)) } : {}), antes: on.antes.filter((c) => edits.includes(c.id)) };
}
/** La quita. Lo que `usa` alguna carrera se queda, como propio: la división con sus clubes, y los clubes que siguen en alguna. */
export function sacarBase(q: Armado, on: Puesta | null | undefined, usa: Usa): Armado & { base: null } {
    const own = loMio(q, on), divisions = [...own.divisions, ...q.divisions.filter((d) => on?.divisions.includes(d.id) && isOwn(d.id) && usa(d.id))];
    return { edits: own.edits, teams: [...own.teams, ...q.teams.filter((c) => on?.teams.includes(c.id) && (usa(c.id) || divisions.some((d) => d.clubs.includes(c.id))))], divisions, base: null };
}
/** Suma una base a lo que hay. Si había otra, primero sale esa. Lo propio que coincide se guarda y vuelve al quitarla. */
export function ponerBase(q: Armado, on: Puesta | null | undefined, b: Base, autor: string, usa: Usa): Armado & { base: Puesta } {
    // Lo que la base nueva trae de vuelta no hace falta dejarlo como propio.
    const own = sacarBase(q, on, (id) => usa(id) && ![...b.teams, ...b.divisions].some((x) => x.id === id));
    const edits = b.edits.map((c) => c.id), teams = b.teams.filter((c) => !own.teams.some((x) => x.id === c.id)), divisions = b.divisions.filter((d) => !isOwn(d.id) || !own.divisions.some((x) => x.id === d.id)), ligas = own.divisions.filter((d) => !isOwn(d.id) && divisions.some((x) => x.id === d.id));
    return {
        edits: [...own.edits.filter((c) => !edits.includes(c.id)), ...b.edits], teams: [...own.teams, ...teams], divisions: [...own.divisions.filter((d) => !ligas.includes(d)), ...divisions],
        base: { nombre: b.nombre, autor, edits, teams: teams.map((c) => c.id), divisions: divisions.map((d) => d.id), antes: own.edits.filter((c) => edits.includes(c.id)), ...(ligas.length ? { ligas } : {}) },
    };
}
