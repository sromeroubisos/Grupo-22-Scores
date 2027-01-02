/* Lo que se muestra al simular: arma la pantalla con la partida de antes y la de después, ya guardada. No cambia nada. */
import type { CSSProperties } from 'react';
import type { Club, Kit, Sport } from '@/features/primera/data/model';
import { fechas, antes as etapaAnterior, type Paso } from '@/features/primera/season/calendario';
import { clubOf, conferences, ME, nextMatch, puntosSimulados, torneoRows, torneoVer, teamFor, type Career, type Played } from '@/features/primera/season/club';
import { cupClub, cupGame, cupTables, cupTeam, type Cup } from '@/features/primera/season/cups';
import { clubIn, leagueTables, leagueTeam, nextGame, type League } from '@/features/primera/season/custom';
import { type Result, type Row } from '@/features/primera/season/league';
import { fondo } from './fondo';
import { renglonDia } from './Jornada';
import type { Marcador } from './tantos';
import type { Fila as Puntos } from '@/features/primera/season/puntuaciones';
import { puntosDe } from '@/features/primera/season/simuladas';
import { TURNOS } from '@/features/primera/season/comun';

export interface Lado { id: string; name: string; kit: Kit }
/** Un partido: corre el reloj y van cayendo los tantos. */
export interface Uno { sport: Sport; h: Lado; a: Lado; r: Marcador; /** Quién ganó, si se jugaba a que alguien pase. */ gana?: 0 | 1; /** De qué lado estás. Sin esto se cuenta desde afuera. */ mio?: 0 | 1; titulo: string; /** Cuántos minutos dura. */ largo: number; /** Cuánto vale el try. */ valor?: number; foto: CSSProperties; /** Lo que cambió, al final. */ datos: string[]; /** Qué sacó cada uno, de los dos lados. Se calcula si se mira. */ puntos?: () => [Puntos[], Puntos[]] }
/** Un renglón del resumen: el rival y tu marcador, o los dos equipos. */
export interface Fila { lados: [Lado] | [Lado, Lado]; marcador: string; como?: 'G' | 'E' | 'P' }
export interface Varios { titulo: string; bajada?: string; filas: Fila[]; foto: CSSProperties }
export type Simulado = Uno | Varios;

const LARGO = { rugby: 80, hockey: 60 }, SIETE = 14;
const lado = (id: string, q: Pick<Club, 'name' | 'kit'>): Lado => ({ id, name: q.name, kit: q.kit });
const puesto = (rows: Row[], id: string) => rows.findIndex((r) => r.id === id) + 1;
/** Solo si se movió en la tabla, o si es la primera fecha. */
function movio(was: Row[], now: Row[], id: string): string[] {
    const a = was.find((r) => r.id === id)?.pj ? puesto(was, id) : 0, b = puesto(now, id);
    return !b || a === b ? [] : [!a ? `Quedaste ${b}.º en la tabla` : b < a ? `Subiste al ${b}.º puesto` : `Bajaste al ${b}.º puesto`];
}
const sigue = (name?: string) => (name ? [`Próximo partido: ${name}`] : []);

/** La tabla que se mira: la de la conferencia propia, si la liga se juega así. */
const tabla = (c: Career, cual = torneoVer(c)) => { const q = conferences(c), mia = q && q.mode !== 'general' ? q.of.find((z) => z.includes(ME)) : undefined, rows = torneoRows(c, cual); return mia ? rows.filter((r) => mia.includes(r.id)) : rows; };
export function deClub(was: Career, now: Career, r: Marcador & Partial<Pick<Played['result'], 'w'>>, titulo: string, liga: boolean, /** La carrera con la que se jugó y lo que dejó. */ jugo?: { c: Career; played: Played }): Uno {
    const n = now.closed ? null : nextMatch(now), misma = liga && was.season === now.season && was.real?.noa?.stage === now.real?.noa?.stage;
    return { ...(jugo ? { puntos: () => puntosSimulados(jugo.c, jugo.played.result, jugo.played.relevos) } : {}), sport: was.sport, h: lado(r.h, clubOf(was, r.h)), a: lado(r.a, clubOf(was, r.a)), r, gana: r.w, mio: r.h === ME ? 0 : 1, titulo, largo: LARGO[was.sport], foto: fondo(was.sport, teamFor(was, r.h).stadium), datos: [...(misma ? movio(tabla(was, torneoVer(now)), tabla(now), ME) : []), ...(liga && renglonDia(now) ? [renglonDia(now)!] : sigue(n ? clubOf(now, n.rival).name : undefined))] };
}
/** Los partidos propios que quedaron guardados enteros. */
const guardados = (c: Career): Result[] => [c.results, c.cup.ko?.flat() ?? c.cup.results, c.conti?.results, c.conti?.ko.flat(), ...TURNOS.flatMap((k) => [c[k]?.grp?.results, c[k]?.ko.flat()]), c.asc?.ko.flat(), c.champs?.grp?.results, c.real?.noa?.re?.results, c.real?.noa?.first?.results, c.real?.noa?.first?.ko.flat()].flatMap((l) => l ?? []).filter((r) => r.h === ME || r.a === ME);
/** El tiempo que pasó desde el calendario. Nada, si no hubo partidos. `dicho`: cómo fue, en una línea. */
export function dePaso(was: Career, p: Paso, dicho: string): Simulado | null {
    if (!p.n) return null;
    const c = p.c, otra = was.real?.noa?.stage !== c.real?.noa?.stage, l = [...(otra ? etapaAnterior(c) : []), ...fechas(c)].filter((f) => f.como && f.rival && (otra || f.i >= was.day)).slice(-p.n); if (!l.length) return null;
    if (l.length === 1) {
        const f = l[0], casa = f.local !== false, igual = (r: Result) => { const mio = r.h === ME; return (mio ? r.a : r.h) === f.rival && (mio ? r.hs : r.as) === f.my && (mio ? r.as : r.hs) === f.his; };
        const n = nextMatch(was), empate = f.my === f.his && f.como !== 'E', w = !empate ? undefined : (f.como === 'G') === casa ? 0 as const : 1 as const;
        // Los de las copas internacionales no se guardan enteros: va el marcador, y los tantos se reparten sin autor.
        const r = guardados(c).filter(igual).at(-1) ?? { h: casa ? ME : f.rival!, a: casa ? f.rival! : ME, hs: casa ? f.my! : f.his!, as: casa ? f.his! : f.my!, w };
        return deClub(was, c, r, n?.label ?? f.torneo, f.k === 'liga', p.ult);
    }
    const [titulo, ...resto] = dicho.split(': ');
    return { titulo, bajada: resto.join(': ') || undefined, foto: fondo(was.sport, teamFor(c, ME).stadium), filas: l.map((f) => ({ lados: [lado(f.rival!, clubOf(c, f.rival!))], marcador: `${f.my}-${f.his}`, como: f.como })) };
}
export function deCopa(was: Cup, now: Cup, r: Result, name: (id: string) => string): Uno {
    const g = cupGame(was)!, n = cupGame(now), T = (c: Cup) => cupTables(c).find((t) => t.some((x) => x.id === was.me)), a = T(was), b = T(now), kit = (id: string) => cupClub(was, id).kit;
    return { ...(was.mode === 'siete' ? {} : { puntos: () => puntosDe(was.sport, r, [cupTeam(was, r.h), cupTeam(was, r.a)], 0) }), sport: was.sport, h: { id: r.h, name: name(r.h), kit: kit(r.h) }, a: { id: r.a, name: name(r.a), kit: kit(r.a) }, r, gana: r.w, mio: r.h === was.me ? 0 : 1, titulo: g.label, largo: was.mode === 'siete' ? SIETE : LARGO[was.sport], foto: fondo(was.sport, cupTeam(was, r.h).stadium), datos: [...(!g.knockout && a && b ? movio(a, b, was.me) : []), ...sigue(n ? name(n.h === was.me ? n.a : n.h) : undefined)] };
}
const deLlaves = (l: League): Result[] => [...l.ko, ...(l.side ?? []).flat(), ...(l.third ? [l.third] : [])].flatMap((x) => x.results).filter(Boolean);
/** El que se acaba de jugar en una liga propia. */
export function deLiga(was: League, now: League, own: Club[]): Uno | null {
    const g = nextGame(was), r = g && (g.knockout ? deLlaves(now).filter((x) => x.h === g.h && x.a === g.a).at(-1) : now.results[was.results.length]); if (!g || !r) return null;
    const mios = [r.h, r.a].map((id) => was.humans.includes(id)), mio = mios[0] === mios[1] ? undefined : mios[0] ? 0 as const : 1 as const, yo = mio === undefined ? '' : [r.h, r.a][mio], T = (l: League) => leagueTables(l).find((t) => t.some((x) => x.id === yo)), a = yo && !g.knockout ? T(was) : undefined, b = a && !now.second === !was.second ? T(now) : undefined, n = nextGame(now), club = (id: string) => lado(id, clubIn(was, id, own)!);
    return { ...(was.shape?.seven ? {} : { puntos: () => puntosDe(was.sport, r, [leagueTeam(was, r.h, own), leagueTeam(was, r.a, own)], 0) }), sport: was.sport, h: club(r.h), a: club(r.a), r, gana: r.w, mio, titulo: g.label, largo: was.shape?.seven ? SIETE : LARGO[was.sport], valor: was.shape?.tryPts, foto: fondo(was.sport, leagueTeam(was, r.h, own).stadium), datos: [...(a && b ? movio(a, b, yo) : []), ...sigue(n && yo && [n.h, n.a].includes(yo) ? club(n.h === yo ? n.a : n.h).name : undefined)] };
}
/** Una liga que se jugó sola hasta el final. */
export function deTodas(was: League, now: League, own: Club[]): Varios | null {
    const viejos = deLlaves(was).length, l = [...now.results.slice(was.results.length), ...deLlaves(now).slice(viejos)], club = (id: string) => lado(id, clubIn(now, id, own) ?? { name: 'Equipo borrado', kit: clubIn(now, now.teams[0], own)!.kit }); if (!l.length) return null;
    const final = now.ko.at(-1)?.results[0], orden = final && l.includes(final) ? [...l.filter((r) => r !== final), final] : l;
    return { titulo: `Se jugaron ${l.length} partidos`, bajada: now.champion ? `Campeón: ${club(now.champion).name}` : undefined, foto: fondo(now.sport, 5), filas: orden.map((r) => ({ lados: [club(r.h), club(r.a)], marcador: `${r.hs}-${r.as}` })) };
}
