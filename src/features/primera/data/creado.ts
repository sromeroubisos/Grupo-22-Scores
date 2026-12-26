/*
 * UN JUGADOR CREADO: se suma al plantel de un club del juego o de un equipo propio, de titular, y el que estaba ahí pasa al
 * banco. No tiene una lista aparte: vive en el plantel donde juega y se lo reconoce por su id. Puro.
 */
import type { Armado } from './base.ts';
import { BENCH, clamp, clubTactics, footIn, genericSquad, makePlayer, originalClub, ovr, SKILL_KEYS, skillWeight, slotsOf, STARTERS, teamLevel, toMatchTeam, type Club, type Player, type Pos, type Skills, type Sport } from './model.ts';
import { countryOf } from './names.ts';
import { createRng, hashSeed } from '../../career/engine/random.ts';

const CREADO = 'creado-';
/** Hasta cuántos entran en un plantel, contando los creados. */
export const TOPE = 45;
/** Lo menos y lo más que puede tener una habilidad. */
export const MIN = 5, MAX = 99;
type Listas = Pick<Armado, 'edits' | 'teams'>;
export const esCreado = (p: Pick<Player, 'id'>) => p.id.startsWith(CREADO);
/** Los creados, con el club en el que está cada uno. */
export const creados = (q: Listas): { club: Club; p: Player }[] => [...q.teams, ...q.edits].flatMap((club) => (club.squad ?? []).filter(esCreado).map((p) => ({ club, p })));

/* ---------- la ficha ---------- */
/** Las habilidades típicas de un puesto para una valoración: lo que más pesa, más alto. */
export function perfil(pos: Pos, v: number): Skills {
    const sk = {} as Skills; for (const k of SKILL_KEYS) sk[k] = Math.round(clamp(v + (skillWeight(pos, k) - 0.167) * 58, MIN, MAX));
    const out = ajustar(sk, pos, v); return { ...out, pie: Math.round(clamp(footIn(pos, out.pie), MIN, MAX)) };
}
/** Corre las habilidades parejo hasta que la valoración sea `v`. */
function ajustar(sk: Skills, pos: Pos, v: number): Skills {
    const at = (s: Skills) => ovr({ sk: s, pos } as Player), main = SKILL_KEYS.slice().sort((a, b) => skillWeight(pos, b) - skillWeight(pos, a)); let out = { ...sk };
    for (let n = 0; n < 12 && Math.abs(v - at(out)) > 1; n++) { const by = v - at(out), next = { ...out }; for (const k of SKILL_KEYS) next[k] = clamp(next[k] + by, MIN, MAX); out = next; }
    for (let n = 0; n < 60 && at(out) !== v; n++) { const by = Math.sign(v - at(out)), k = main.find((q) => (by > 0 ? out[q] < MAX : out[q] > MIN)); if (!k) break; out = { ...out, [k]: out[k] + by }; }
    return out;
}
/** Hasta dónde puede llegar, según la edad. */
const techo = (v: number, age: number) => Math.max(v, Math.min(98, v + (age <= 20 ? 12 : age <= 24 ? 7 : age <= 28 ? 3 : 0)));
const con = (p: Player, patch: Partial<Player>): Player => { const n = { ...p, ...patch }; return { ...n, pot: techo(ovr(n), n.age) }; };
const tipico = (p: Player) => { const q = perfil(p.pos, ovr(p)); return SKILL_KEYS.every((k) => q[k] === p.sk[k]); };
/** Si nadie le tocó las habilidades, al cambiar de puesto toma las de ese puesto. Si las tocaron, se respetan. */
export const enPuesto = (p: Player, pos: Pos): Player => con(p, { pos, sk: tipico(p) ? perfil(pos, ovr(p)) : ajustar(p.sk, pos, ovr(p)) });
export const conValoracion = (p: Player, v: number): Player => { const to = clamp(Math.round(v), MIN, MAX); return con(p, { sk: tipico(p) ? perfil(p.pos, to) : ajustar(p.sk, p.pos, to) }); };
export const conHabilidad = (p: Player, k: keyof Skills, v: number): Player => con(p, { sk: { ...p.sk, [k]: clamp(v, MIN, MAX) } });
export const conEdad = (p: Player, age: number): Player => con(p, { age: clamp(Math.round(age), 16, 45) });
/** Uno nuevo, sin nombre todavía. `n` lo hace distinto de los demás. */
export function nuevoJugador(sport: Sport, club: Club, pos: Pos, n: number): Player {
    const id = CREADO + n.toString(36), p = makePlayer(createRng(hashSeed(id)), id, pos, 60, club.gender, 22, paisDe(club));
    return con({ ...p, first: '', last: '' }, { sk: perfil(pos, clamp(Math.round(club.level + 4), 30, 90)) });
}
/** De dónde es la gente de un club. */
export const paisDe = (club: Club) => (club.group === 'propio' ? club.land ?? 'ARG' : countryOf(club.id, club.group));

/* ---------- entrar y salir de un plantel ---------- */
/** El club con su táctica y su plantel a la vista, como lo abre el editor. */
export const abrir = (sport: Sport, c: Club): Club & { squad: Player[] } => { const tactics = clubTactics(sport, c); return { ...c, tactics, squad: c.squad ?? (c.group === 'propio' ? genericSquad(sport, c.id, c.level, c.gender, tactics.formation, c.land) : toMatchTeam(sport, c).players) }; };
/** Cambia el plantel, y si hace falta el dibujo, y corre la valoración del club lo que cambió su equipo titular. */
export function plantel(sport: Sport, c: Club & { squad: Player[] }, squad: Player[], tactics = c.tactics): Club & { squad: Player[] } {
    const f = clubTactics(sport, c).formation, now = teamLevel(sport, squad, clubTactics(sport, { ...c, tactics }).formation); return { ...c, ...(tactics ? { tactics } : {}), squad, level: clamp(Math.round(c.group === 'propio' ? now : c.level + now - teamLevel(sport, c.squad, f)), 1, 99) };
}
/** El último de una lista que cumple. */
const ultimo = (l: Player[], from: number, ok: (p: Player) => boolean) => { for (let i = l.length - 1; i >= from; i--) if (ok(l[i])) return i; return -1; };
/** Entra de titular en lugar del más flojo de su puesto. Ese va al banco, y del banco sale uno a la reserva. */
function entra(sport: Sport, c: Club & { squad: Player[] }, p: Player) {
    const S = STARTERS[sport], day = S + BENCH[sport], l = c.squad.slice(), slots = slotsOf(sport, clubTactics(sport, c).formation);
    const at = slots.map((_, i) => i).filter((i) => slots[i].pos === p.pos).sort((a, b) => Number(esCreado(l[a])) - Number(esCreado(l[b])) || ovr(l[a]) - ovr(l[b]) || a - b)[0], out = l[at]; l[at] = p;
    const seat = l.findIndex((q, i) => i >= S && i < day && q.pos === out.pos && !esCreado(q)); if (seat < 0) l.push(out); else { l.push(l[seat]); l[seat] = out; }
    return plantel(sport, c, l);
}
/** Se va, y cada lugar lo ocupa el que lo tenía antes: es `entra` al revés. */
function sale(sport: Sport, c: Club & { squad: Player[] }, id: string) {
    const S = STARTERS[sport], day = S + BENCH[sport], l = c.squad.slice(); let i = l.findIndex((q) => q.id === id); if (i < 0) return c;
    if (l.length <= day) l.push(makePlayer(createRng(hashSeed(`lugar:${c.id}:${id}`)), `${c.id}-s${l.length}`, l[i].pos, c.level - 6, c.gender, undefined, paisDe(c)));
    const like = (pos: Pos) => (q: Player) => q.pos === pos;
    if (i < S) { const j = l.findIndex((q, n) => n >= S && n < day && q.pos === l[i].pos), k = j >= 0 ? j : Math.max(day, ultimo(l, day, like(l[i].pos))); l[i] = l[k]; i = k; }
    if (i < day) { const k = Math.max(day, ultimo(l, day, like(l[i].pos))); l[i] = l[k]; i = k; }
    l.splice(i, 1); return plantel(sport, c, l);
}
const lleno = (c: Club) => (c.squad?.length ?? 0) >= TOPE;
/** Guarda un club en su lista. El del juego que quedó como venía deja de contar como retocado. */
export function guardar(sport: Sport, q: Listas, c: Club): Listas {
    if (q.teams.some((x) => x.id === c.id)) return { ...q, teams: q.teams.map((x) => (x.id === c.id ? c : x)) };
    const real = originalClub(sport, c.id), igual = !!real && JSON.stringify({ ...abrir(sport, real), level: 0 }) === JSON.stringify({ ...c, level: 0 }), rest = q.edits.some((x) => x.id === c.id);
    return { ...q, edits: igual ? q.edits.filter((x) => x.id !== c.id) : rest ? q.edits.map((x) => (x.id === c.id ? c : x)) : [...q.edits, c] };
}
export function sacarJugador(sport: Sport, q: Listas, id: string): Listas { const at = creados(q).find((x) => x.p.id === id); return at ? guardar(sport, q, sale(sport, abrir(sport, at.club), id)) : q; }
/** Lo pone en `club`. Si ya estaba en ese club y en ese puesto, conserva su lugar. Null si en el plantel no entra nadie más. */
export function ponerJugador(sport: Sport, q: Listas, club: Club, p: Player): Listas | null {
    const was = creados(q).find((x) => x.p.id === p.id), land = p.from ?? paisDe(club), { from: _, ...bare } = p, who: Player = land === paisDe(club) ? bare : { ...bare, from: land };
    if (was && was.club.id === club.id && was.p.pos === p.pos) { const c = abrir(sport, was.club); return guardar(sport, q, plantel(sport, c, c.squad.map((x) => (x.id === p.id ? who : x)))); }
    const left = was ? sacarJugador(sport, q, p.id) : q, now = [...left.teams, ...left.edits].find((c) => c.id === club.id) ?? (was?.club.id === club.id ? originalClub(sport, club.id) : club); if (!now || lleno(now)) return null;
    return guardar(sport, left, entra(sport, abrir(sport, now), who));
}
