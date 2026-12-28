/*
 * Los campeonatos que arma el usuario y figuran en el Modo carrera. Cada temporada se juega una edición, con su formato y
 * la semilla del año: no se guarda nada, como las otras copas del mundo. Si está el club que se dirige, se juega con el año
 * cerrado, como el nacional; si no se juega, se simula. Da un título, no créditos: el que lo arma elige los rivales. Puro.
 */
import { hashSeed } from '../../career/engine/random.ts';
import { findClub, worldly, type Club, type Player, type Sport } from '../data/model.ts';
import { copy, crownless, clubOf, ME, shownIn, levelOf, yearOf, type Career } from './club.ts';
import type { Copa } from './copas.ts';
import { otraEdicion } from './copa.ts';
import { areasOf, fate, hasTable, koSize, leagueRounds, leagueTables, nextGame, playAll, type League } from './custom.ts';
import { loserOf } from './formato.ts';
import { winnerOf } from './league.ts';
import { scoreOf, type CupRec } from './memory.ts';

/** La edición que se está jugando a mano: `id` es el campeonato y `n`, la temporada. */
export interface Mio { id: string; n: number; l: League; /** Ya se anotó. */ paid?: boolean }
/** El club, como entra al campeonato. */
export const YO = 'mio-yo';

const LISTA: Record<Sport, League[]> = { rugby: [], hockey: [] };
let vuelta = 0;
/** Los que figuran en la carrera. Se llama al cargar la partida y cada vez que cambian las ligas propias. */
export function applyCampeonatos(sport: Sport, leagues: readonly League[]) { LISTA[sport] = leagues.filter((l) => l.carrera && l.sport === sport); vuelta++; hechas.clear(); }
const vivo = (l: League) => l.teams.every((id) => l.guests?.some((q) => q.id === id) || findClub(l.sport, id));
/** Los de esta carrera: los de su rama, si todos sus equipos siguen existiendo. */
export const campeonatosDe = (c: Career): League[] => (c.real ? LISTA[c.sport].filter((l) => l.gender === c.gender && vivo(l)) : []);
/** El club que se dirige está entre los equipos. */
export const loJuega = (c: Career, l: Pick<League, 'teams'>) => !!c.from && l.teams.includes(c.from);
export const miosOn = (c: Career): League[] => (c.closed ? campeonatosDe(c).filter((l) => loJuega(c, l)) : []);
export const mioNow = (c: Career, id: string): Mio | undefined => (c.closed ? c.mios?.find((q) => q.id === id && q.n === c.closed!.n) : undefined);

const fresh = (p: Player): Player => { const q = { ...worldly(p), energy: 100, inj: 0 }; delete q.ban; delete q.sel; return q; };
/** La edición de este año, sin jugar. Cada club vale lo que vale hoy en la carrera. */
function armar(c: Career, l: League, prefs: Pick<League, 'difficulty' | 'seconds'>): League {
    const y = yearOf(c), see = shownIn(c), mine = loJuega(c, l), { past: _p, xv: _x, carrera: _c, ...base } = l; void [_p, _x, _c];
    const lv = (id: string) => { const q = l.guests?.find((g) => g.id === id) ?? findClub(l.sport, id)!; return id === c.from ? see(levelOf(c, ME)) : l.shape?.lv?.[id] ?? (q.group === 'sel' || l.guests?.includes(q) ? q.level : see(y.level(id))); };
    const e = otraEdicion({ ...base, id: `mio-${l.id}-${c.season}`, champion: null, humans: mine ? [c.from!] : [], shape: { ...l.shape, lv: Object.fromEntries(l.teams.map((id) => [id, lv(id)])) }, ...prefs }, [], hashSeed(`${y.seed}:${c.season}:${l.id}`));
    delete e.past; if (!mine) return e;
    const you: Club = { ...c.you, id: YO, level: see(levelOf(c, ME)), tactics: c.tactics, squad: c.squad.slice(0, 26).map(fresh) };
    // El club entra con otro nombre interno: en el catálogo sigue estando el de siempre.
    const q = cambiar(e, c.from!, YO); return { ...q, guests: [...(q.guests ?? []), you] };
}
const cambiar = (l: League, from: string, to: string): League => JSON.parse(JSON.stringify(l).replaceAll(JSON.stringify(from), JSON.stringify(to)));

/** Las últimas simuladas: la pantalla las pide muchas veces. */
const hechas = new Map<string, League>();
function hasta(c: Career, l: League, done: number): League {
    const key = `${vuelta}:${yearOf(c).seed}:${c.season}:${l.id}`, all = `${key}:1`, keep = (k: string, f: () => League) => { const was = hechas.get(k); if (was) return was; const q = f(); if (hechas.size > 40) hechas.clear(); hechas.set(k, q); return q; };
    const open = () => ({ ...armar(c, l, { difficulty: 'normal', seconds: 240 }), humans: [] }), full = keep(all, () => playAll(open(), []));
    if (done >= 1) return full;
    const games = (q: League) => q.results.length + [...q.ko, ...(q.side ?? []).flat(), ...(q.third ? [q.third] : [])].reduce((n, x) => n + x.results.length, 0), most = Math.min(games(full) - 1, Math.floor(games(full) * done));
    // Mientras dura la tabla, se corta en una fecha entera.
    let n = 0; if (most >= full.results.length) n = most; else for (const r of leagueRounds(full)) { if (n + r.length > most) break; n += r.length; }
    return keep(`${key}:${n}/`, () => playAll(open(), [], n));
}
/** Un campeonato, puesto como las otras copas del mundo. */
function ver(l: League, q: League): Copa {
    const tabla = hasTable(q), R = tabla ? leagueRounds(q) : [], T = tabla ? leagueTables(q) : [], many = T.length > 1; let now = 0; for (let n = q.results.length; now < R.length && n >= R[now].length; now++) n -= R[now].length;
    const cut = tabla && koSize(q) > 1 ? koSize(q) : 0;
    return { id: `copa-${l.id}`, name: l.name, zone: '', group: 'copa', tier: -1, up: 0, down: 0, mia: q, ids: q.teams, rounds: R, cut, now, results: q.results, rows: many || !tabla ? [] : T[0], ko: q.ko.map((x) => x.results.filter(Boolean)).filter((d) => d.length), champion: q.champion, ...(tabla ? {} : { knockout: true }), ...(many ? { groups: areasOf(q).map((a) => a.ids), tables: T, pass: Math.floor(cut / T.length) } : {}) };
}
/** Los de este año, a la altura en la que va la temporada. El que juega el club espera al cierre. */
export function propiosDe(c: Career): Copa[] {
    return campeonatosDe(c).map((l) => {
        if (!loJuega(c, l)) return ver(l, hasta(c, l, yearOf(c).done));
        return ver(l, cambiar(mioNow(c, l.id)?.l ?? armar(c, l, { difficulty: 'normal', seconds: 240 }), YO, ME));
    });
}

export function openMio(prev: Career, id: string, prefs: { difficulty: League['difficulty']; seconds: number; seven?: number }): Career {
    const l = miosOn(prev).find((q) => q.id === id); if (!l || mioNow(prev, id)) return prev;
    const c = copy(prev); c.mios = [...(c.mios ?? []), { id, n: c.closed!.n, l: armar(c, l, { difficulty: prefs.difficulty, seconds: l.shape?.seven ? prefs.seven ?? 180 : prefs.seconds }) }]; return c;
}
/** Guarda cómo va. Cuando termina, queda entre los campeones del año y, si se ganó, suma el título. */
export function setMio(prev: Career, id: string, l: League): Career {
    if (!mioNow(prev, id)) return prev;
    const c = copy(prev), s = mioNow(c, id)!; s.l = l;
    if (!l.champion || s.paid) return c;
    s.paid = true;
    const won = l.champion === YO, f = l.ko.at(-1)?.results[0], end = fate(l, YO), who = (q: string): [string, string] => (q === YO ? [ME, c.you.name] : [q, clubOf(c, q).name]);
    const rec: CupRec = { t: l.name, w: who(l.champion), ...(f ? { r: who(loserOf(f)), s: scoreOf(f, winnerOf(f)) } : {}), ...(won ? { won: 1 } : {}) };
    c.closed!.rec?.copas.push(rec); c.done = [...(c.done ?? []), rec];
    if (end) c.news = [`${l.name}: ${won ? 'campeón' : end.toLowerCase()}.`];
    if (won) crownless(c, l.name);
    return c;
}
/** Antes de empezar otro año, los que quedaron sin jugar se simulan enteros. */
export function sealMios(prev: Career): Career {
    let c = prev;
    for (const l of miosOn(prev)) { c = openMio(c, l.id, { difficulty: 'normal', seconds: 240 }); const q = mioNow(c, l.id)!; if (nextGame(q.l)) c = setMio(c, l.id, playAll(q.l, [])); }
    return c;
}
