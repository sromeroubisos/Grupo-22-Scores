/*
 * Los llamados a la selección juvenil: dos ventanas por año, para los que juegan en la M19 o ya la pasaron, hasta los 20.
 * Cada uno va a la de su país, y cuánto cuesta entrar depende de lo fuerte que sea. En hockey, la juvenil es Sub 21.
 */
import { findClub, ovr, type Gender, type Player, type Sport } from '../data/model.ts';
import { youthLevel } from './m20.ts';

/** Cuántas fechas dura, cuántas ventanas hay por año y cuántos se llevan de un club. */
export const DURA = 2, VENTANAS = [0.3, 0.65], DEL_CLUB = 3;
/** A cuánto del nivel de la selección hay que estar. */
const CERCA = 15;
export interface Juvenil { /** Cuántas ventanas ya hubo. */ v: number; /** Los que están afuera y cuánto falta. */ ids: string[]; left: number; /** Los que fueron este año. */ fue: string[] }
export const juvenil = (sport: Sport) => (sport === 'rugby' ? 'Sub 20' : 'Sub 21');
const seleccion = (sport: Sport, gender: Gender, land: string) => findClub(sport, `${sport === 'rugby' ? (gender === 'f' ? 'natf' : 'nat') : gender === 'f' ? 'nd' : 'nc'}-${land.toLowerCase()}`);
/** El nombre del país, si tiene selección en el juego. */
export const paisDe = (sport: Sport, gender: Gender, land: string) => seleccion(sport, gender, land)?.name;
/** A quiénes llaman. `real`: cuánto vale un punto de la partida en la escala del mundo. */
export function convocados(sport: Sport, gender: Gender, l: Player[], land: string, real: (v: number) => number): { p: Player; pais: string }[] {
    return l.filter((p) => p.age >= 18 && p.age <= 20).flatMap((p) => {
        const at = p.from ?? land, n = seleccion(sport, gender, at); if (!n) return [];
        const level = sport === 'rugby' ? Math.min(youthLevel(at), n.level - 12) : n.level - 14;
        return real(ovr(p)) >= level - CERCA ? [{ p, pais: n.name }] : [];
    }).sort((a, b) => ovr(b.p) - ovr(a.p) || a.p.id.localeCompare(b.p.id)).slice(0, DEL_CLUB);
}
export const soundJuvenil = (q: Juvenil): boolean => !!q && [q.v, q.left].every((n) => Number.isFinite(n)) && [q.ids, q.fue].every((l) => Array.isArray(l) && l.length <= 40 && l.every((s) => typeof s === 'string' && s.length < 200));
