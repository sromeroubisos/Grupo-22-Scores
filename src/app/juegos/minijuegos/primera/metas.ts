/* Los objetivos de «Tu jugador», en palabras. */
import type { Meta } from '@/features/primera/season/yo';

/** Lo que le piden, dicho corto. */
const PIDE: Record<Meta['id'], [string, (n: number) => string]> = {
    tackles: ['Hacé un tackle', (n) => `Hacé ${n} tackles`], metros: ['Ganá metros', (n) => `Ganá ${n} metros`], quiebres: ['Rompé un tackle', (n) => `Rompé ${n} tackles`], pases: ['Hacé un pase', (n) => `Hacé ${n} pases`],
    robos: ['Robá una pelota', (n) => `Robá ${n} pelotas`], try: ['Hacé un try', (n) => `Hacé ${n} tries`], limpio: ['Jugá limpio', () => 'Jugá limpio'],
};
export const pideMeta = (m: Meta) => (m.n === 1 ? PIDE[m.id][0] : PIDE[m.id][1](m.n));
