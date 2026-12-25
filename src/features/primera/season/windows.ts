/*
 * Las ventanas internacionales en el Modo carrera. En las ligas del norte la temporada sigue mientras juegan las
 * selecciones: el club está obligado a ceder a los convocados y se arregla con el resto. En noviembre van todas; en
 * febrero, las del Seis Naciones. El Super Rugby Américas y el del Pacífico se juegan fuera de esas fechas. Puro.
 */
import { findClub, initialOf, ovr, slotsOf, type Player } from '../data/model.ts';
import { squadOf } from '../data/squads.ts';

export interface Window { /** En qué fecha de la liga empieza. */ at: number; name: string; only?: string[] }
/** Fechas que dura una ventana y cuántos puede perder el club a la vez: con más, no hay partido que se pueda jugar. */
export const WINDOW = 2, MAX_AWAY = 5;
const NORTH = ['top14', 'prem', 'urc'], SIX = ['ENG', 'FRA', 'IRL', 'ITA', 'SCO', 'WAL'];
export const windowsOf = (league: string, rounds: number): Window[] => (NORTH.includes(league) && rounds >= 12 ? [{ at: Math.round(rounds * 0.3), name: 'la ventana de noviembre' }, { at: Math.round(rounds * 0.62), name: 'el Seis Naciones', only: SIX }] : []);
/** A quiénes se llevan: los que están en la lista de su selección o llegaron a ese nivel. Nunca más de los que el puesto aguanta. */
/** Una leyenda ya no juega en su selección. */
export function calledAway(squad: Player[], land: string, formation: string, w: Window): { p: Player; land: string }[] {
    const slots = slotsOf('rugby', formation), out: { p: Player; land: string }[] = [];
    const l = squad.map((p) => ({ p, land: p.from ?? land })).filter((q) => !q.p.inj && !q.p.leg && (!w.only || w.only.includes(q.land))).map((q) => {
        const id = `nat-${q.land.toLowerCase()}`, nat = findClub('rugby', id), listed = (squadOf(id)?.[q.p.pos] ?? []).some((k) => initialOf(k) === initialOf({ first: q.p.aka?.[0] ?? q.p.first }) && k.last === (q.p.aka?.[1] ?? q.p.last));
        return { ...q, by: nat ? ovr(q.p) - nat.level + (listed ? 6 : 0) : -99 };
    }).filter((q) => q.by >= 0).sort((a, b) => b.by - a.by || a.p.id.localeCompare(b.p.id));
    for (const q of l) {
        const left = squad.filter((p) => p.pos === q.p.pos && !p.inj && !out.some((o) => o.p === p)).length;
        if (out.length < MAX_AWAY && left > slots.filter((s) => s.pos === q.p.pos).length) out.push({ p: q.p, land: q.land });
    }
    return out;
}
