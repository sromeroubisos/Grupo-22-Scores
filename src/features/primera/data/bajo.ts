/*
 * La gente de la Intermedia y la Preintermedia de los clubes que tienen esas formaciones en nuestra base: inicial y apellido por
 * puesto. La edad y el nivel los pone el juego. Puro.
 */
import type { Pos } from './model.ts';
import { RUGBY_ROWS } from './squads.ts';
import { INFERIORES } from './squads.inferiores.generated.ts';

export type Nombre = readonly [first: string, last: string];
/** Primero los de la Intermedia y después los de la Preintermedia, por puesto. Sin formaciones, no hay. */
export function bajoDe(id: string | undefined): Record<'int' | 'pre', Partial<Record<Pos, Nombre[]>>> | undefined {
    if (!id || !Object.hasOwn(INFERIORES, id)) return undefined;
    const [int, pre] = INFERIORES[id].split('|').map((t) => Object.fromEntries(t.split(';').map((q, i) => [RUGBY_ROWS[i], q ? q.split(',').map((p) => p.split('/') as [string, string]) : []])));
    return { int, pre };
}
/** Todos, para poner al día una partida. */
export const todosLosDeAbajo = (): Nombre[] => Object.values(INFERIORES).flatMap((t) => t.split(/[|;,]/).filter(Boolean).map((p) => p.split('/') as [string, string]));
