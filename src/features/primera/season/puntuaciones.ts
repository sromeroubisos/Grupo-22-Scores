/*
 * Las puntuaciones de un partido, una por una: qué sacó cada jugador de los dos equipos y con qué lo hizo. Sale de lo que
 * contó el motor, así que vale para lo que se jugó; de un partido simulado entero no hay nada que mostrar. Puro.
 */
import { nameOf, type Player, type Pos, type Sport } from '../data/model.ts';
import type { Match, Planilla, Side } from '../match/core.ts';
import { DATOS, punteria, ROTULO } from './cuenta.ts';

export interface Fila { id: string; side: Side; num: number; name: string; pos: Pos; /** Null: jugó tan poco que no hay con qué juzgarlo. */ nota: number | null; /** Minutos de 80 (o de 60 en hockey). */ min: number; /** Tries o goles. */ n: number; q: Required<Planilla> }
const VACIA = Object.fromEntries(DATOS.map((k) => [k, 0])) as unknown as Required<Planilla>;

/** Todos los que pisaron la cancha, por número de camiseta. `mio`: en «Tu jugador» su puntaje es el de ese modo. */
export function puntuaciones(m: Match, mio?: { id: string; nota: number }): [Fila[], Fila[]] {
    const mins = m.minutes(), dura = m.sport === 'rugby' ? 80 : 60, tanto = (k: string) => m.sport === 'hockey' || k === 'Try';
    const lado = (side: Side) => m.teams[side].players.flatMap((p: Player, i): Fila[] => {
        const parte = mins[p.id] ?? 0; if (!(parte > 0)) return [];
        return [{ id: p.id, side, num: m.numeroDe(side, p) ?? i + 1, name: nameOf(p), pos: p.pos, nota: mio?.id === p.id ? mio.nota : m.notaDe(p), min: Math.max(1, Math.round(parte * dura)), n: m.scores.filter((g) => g.pid === p.id && tanto(g.kind)).length, q: { ...VACIA, ...m.planilla[p.id] } }];
    }).sort((a, b) => a.num - b.num || a.id.localeCompare(b.id));
    return [lado(0), lado(1)];
}
/** La figura: el puntaje más alto de los dos equipos. A igualdad, el que ganó; después, el que más tantos hizo o dio. */
export function figuraDe([a, b]: [Fila[], Fila[]], gano: Side | -1): Fila | null {
    return [...a, ...b].filter((q) => q.nota !== null).sort((x, y) => y.nota! - x.nota! || Number(y.side === gano) - Number(x.side === gano) || y.n + y.q.asistencias - x.n - x.q.asistencias || x.id.localeCompare(y.id))[0] ?? null;
}
/** Lo que hizo uno, en pocas palabras y de lo más importante a lo menos. */
export function detalle(sport: Sport, f: Fila, max = 6): { label: string; v: string }[] {
    const L = ROTULO[sport], out: { label: string; v: string }[] = [{ label: 'Minutos', v: String(f.min) }], pon = (label: string, v: number) => { if (v > 0) out.push({ label, v: String(v) }); };
    pon(sport === 'rugby' ? 'Tries' : 'Goles', f.n); pon(L.asistencias, f.q.asistencias);
    if (f.q.tiros) out.push({ label: 'A los palos', v: punteria(f.q) });
    for (const k of ['tackles', 'metros', 'quiebres', 'robos', 'errados', 'perdidas', 'penales', 'pases'] as const) pon(L[k], Math.round(f.q[k]));
    return out.slice(0, max + 1);
}
