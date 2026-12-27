/**
 * El rival que te lee. Las jugadas armadas, el choque y el córner corto ya tienen su memoria; esto cubre lo que se elige
 * una y otra vez sin pensarlo: para qué lado se finta, a quién se tira el line, a qué palo se define.
 *
 * Mira las últimas cinco. Las dos primeras iguales no dicen nada; desde la tercera la esperan, y cada vez que variás se
 * olvidan un poco. Nunca anula la jugada: la vuelve peor que cambiarla.
 */
export type Habito = 'finta' | 'line' | 'arco';
const MIRA = 5;
/** Cuánto la espera, de 0 a 3, con lo que ya mostró. */
export function espera(vistas: readonly string[], cual: string): number {
    const l = vistas.slice(-MIRA), n = l.filter((q) => q === cual).length;
    return Math.max(0, Math.min(3, n - 1 - (l.length - n) * 0.7));
}
export const anotada = (vistas: readonly string[], cual: string): string[] => [...vistas, cual].slice(-MIRA);
/** Cuánto baja, por punto de lectura, la chance de pasar al que marca. */
export const LEE = { finta: 0.06, line: 0.2, arco: 0.1 } as const;
/** Lo que se avisa cuando ya se nota, una vez por costumbre. */
export const AVISO: Record<Habito, string> = {
    finta: 'Siempre salís para el mismo lado. Cambiá de lado o pasala',
    line: 'Siempre tirás al mismo lugar. Probá otro o amagá',
    arco: 'Siempre definís al mismo palo. Buscá el otro',
};
