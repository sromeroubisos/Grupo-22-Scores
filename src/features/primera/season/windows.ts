/*
 * Las ventanas internacionales en el Modo carrera. En las ligas del norte la temporada sigue mientras juegan las
 * selecciones: el club está obligado a ceder a los convocados y se arregla con el resto. En noviembre van todas; en
 * febrero, las del Seis Naciones. El Super Rugby Américas y el del Pacífico se juegan fuera de esas fechas. Puro.
 */
import { findClub, initialOf, ovr, slotsOf, type Player } from '../data/model.ts';
import { CAPS, reglaDe, type Reglas } from '../data/reglas.ts';
import { squadOf } from '../data/squads.ts';

export interface Window { /** En qué fecha de la liga empieza. */ at: number; name: string; only?: string[] }
/** Fechas que dura una ventana y cuántos puede perder el club a la vez: con más, no hay partido que se pueda jugar. */
export const WINDOW = 2, MAX_AWAY = 12, /** Los sanos que le tienen que quedar al club. */ QUEDAN = 25, /** El plantel con el que se aguanta una ventana. */ PLANTEL = 40;
const NORTH = ['top14', 'prem', 'urc'], SIX = ['ENG', 'FRA', 'IRL', 'ITA', 'SCO', 'WAL'];
export const windowsOf = (league: string, rounds: number): Window[] => (NORTH.includes(league) && rounds >= 12 ? [{ at: Math.round(rounds * 0.3), name: 'la ventana de noviembre' }, { at: Math.round(rounds * 0.62), name: 'el Seis Naciones', only: SIX }] : []);
/** Cuánto le sobra, o le falta, para estar en la selección de su país. */
export function nivelSeleccion(p: Player, land: string): number {
    const id = `nat-${land.toLowerCase()}`, nat = findClub('rugby', id), listed = (squadOf(id)?.[p.pos] ?? []).some((k) => initialOf(k) === initialOf({ first: p.aka?.[0] ?? p.first }) && k.last === (p.aka?.[1] ?? p.last));
    return nat ? ovr(p) - nat.level + (listed ? 6 : 0) : -99;
}
/** Los partidos con su selección: los que jugó acá y, por la edad, los que ya traía. */
const capsDe = (p: Player) => (p.caps ?? 0) + Math.max(0, p.age - 22) * 7;
/** Si su selección lo puede citar jugando en `casa`, según la regla de su unión. */
export function puedeIr(p: Player, land: string, casa: string, q?: Reglas): boolean {
    const r = land === casa ? 'libre' : reglaDe(q, land); return r === 'libre' || (r === 'caps' ? capsDe(p) >= CAPS : r === 'tres' ? nivelSeleccion(p, land) >= 2 : false);
}
/** A quiénes se llevan: los que están en la lista de su selección o llegaron a ese nivel. Nunca más de los que el puesto aguanta. */
/** Una leyenda ya no juega en su selección. */
export function calledAway(squad: Player[], land: string, formation: string, w: Window, reglas?: Reglas): { p: Player; land: string }[] {
    const slots = slotsOf('rugby', formation), out: { p: Player; land: string }[] = [];
    const l = squad.map((p) => ({ p, land: p.from ?? land })).filter((q) => !q.p.inj && !q.p.leg && (!w.only || w.only.includes(q.land)) && puedeIr(q.p, q.land, land, reglas)).map((q) => {
        return { ...q, by: nivelSeleccion(q.p, q.land) };
    }).filter((q) => q.by >= 0).sort((a, b) => b.by - a.by || a.p.id.localeCompare(b.p.id));
    const most = Math.min(MAX_AWAY, squad.filter((p) => !p.inj).length - QUEDAN);
    for (const q of l) {
        const left = squad.filter((p) => p.pos === q.p.pos && !p.inj && !out.some((o) => o.p === p)).length;
        if (out.length < most && left > slots.filter((s) => s.pos === q.p.pos).length) out.push({ p: q.p, land: q.land });
    }
    return out;
}
