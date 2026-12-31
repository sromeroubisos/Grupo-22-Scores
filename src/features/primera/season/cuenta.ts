/*
 * Los números de cada jugador: lo que hizo en la cancha, sumado en el año y desde que está en el club. Cuentan los
 * partidos que se juegan (también lo que se simula desde la pausa, que lo juega el motor). Los que se simulan enteros
 * no: de esos se sabe el resultado y nada más, y un número inventado ensuciaría el de verdad. Puro.
 */
import { nameOf, type Player, type Sport } from '../data/model.ts';
import type { Planilla } from '../match/core.ts';

export type Dato = keyof Planilla;
/** El orden en que se guardan y se muestran. Lo que se agregue va siempre al final. */
export const DATOS: readonly Dato[] = ['tackles', 'errados', 'metros', 'quiebres', 'pases', 'robos', 'perdidas', 'penales', 'asistencias', 'palos', 'tiros'];
/** Los partidos contados y después cada dato. Es una lista, sin nombres, porque se guarda por cada uno del plantel; si es más corta, es de antes y lo que falta vale cero. */
export type Cuenta = number[];

const entero = (v: number | undefined) => (Number.isFinite(v) ? Math.max(0, Math.round(v!)) : 0);
/** Suma un partido. Sin planilla, estuvo en la cancha y no hizo nada de lo que se cuenta. */
export const sumar = (a: Cuenta | undefined, q: Planilla | undefined): Cuenta => { const l = [(a?.[0] ?? 0) + 1, ...DATOS.map((k, i) => (a?.[i + 1] ?? 0) + entero(q?.[k]))]; while (l.length > 9 && !l.at(-1)) l.pop(); return l; }; // casi nadie patea a los palos: esos ceros no se guardan
/** La cuenta con nombres, o null si no jugó ninguno. `n`: los partidos contados. */
export function leer(a: Cuenta | undefined): (Required<Planilla> & { n: number }) | null {
    if (!a?.[0]) return null;
    return { n: a[0], ...(Object.fromEntries(DATOS.map((k, i) => [k, a[i + 1] ?? 0])) as unknown as Required<Planilla>) };
}
/** Si se puede abrir: lo que viene en una copia de seguridad no se da por bueno. */
export const sana = (a: unknown) => a === undefined || (Array.isArray(a) && a.length > 0 && a.length <= 24 && a.every((v) => typeof v === 'number' && Number.isFinite(v) && v >= 0));

/** Cómo se llama cada dato en la ficha. */
export const ROTULO: Record<Sport, Record<Dato, string>> = {
    rugby: { tackles: 'Tackles', errados: 'Tackles errados', metros: 'Metros ganados', quiebres: 'Quiebres', pases: 'Pases dados', robos: 'Recuperaciones', perdidas: 'Pérdidas', penales: 'Penales cometidos', asistencias: 'Asistencias', palos: 'Patadas adentro', tiros: 'Patadas a los palos' },
    hockey: { tackles: 'Quites', errados: 'Quites errados', metros: 'Metros ganados', quiebres: 'Regates', pases: 'Pases dados', robos: 'Recuperaciones', perdidas: 'Pérdidas', penales: 'Faltas', asistencias: 'Asistencias', palos: 'Patadas adentro', tiros: 'Patadas a los palos' },
};
/** Cuántas entraron de las que pateó, como se lee: «4 de 6 (67 %)». Vacío si no pateó. */
export const punteria = (q: Pick<Planilla, 'palos' | 'tiros'>) => (q.tiros ? `${q.palos ?? 0}/${q.tiros} · ${Math.round(((q.palos ?? 0) / q.tiros) * 100)}%` : '');
/** Por qué se destaca uno en un partido, en orden de importancia. */
const MEJOR: Record<Sport, [Dato, string][]> = {
    rugby: [['tackles', 'Más tackles'], ['metros', 'Más metros'], ['robos', 'Más recuperaciones'], ['quiebres', 'Más quiebres'], ['asistencias', 'Más asistencias']],
    hockey: [['robos', 'Más recuperaciones'], ['metros', 'Más metros'], ['quiebres', 'Más regates'], ['tackles', 'Más quites']],
};
export interface Destacado { k: Dato; label: string; side: 0 | 1; id: string; name: string; n: number }
/** Los destacados de un partido, de los dos equipos: el mejor en cada cosa, hasta `max`. A igualdad, el que falló menos tackles y después por id. */
export function destacados(sport: Sport, planilla: Record<string, Planilla>, players: readonly [readonly Player[], readonly Player[]], max = 3): Destacado[] {
    const all = ([0, 1] as const).flatMap((side) => players[side].flatMap((p) => (planilla[p.id] ? [{ side, p, q: planilla[p.id] }] : [])));
    return MEJOR[sport].flatMap(([k, label]): Destacado[] => {
        const top = all.slice().sort((a, b) => entero(b.q[k]) - entero(a.q[k]) || a.q.errados - b.q.errados || a.p.id.localeCompare(b.p.id))[0], n = entero(top?.q[k]);
        return n ? [{ k, label, side: top.side, id: top.p.id, name: nameOf(top.p), n }] : [];
    }).slice(0, max);
}
