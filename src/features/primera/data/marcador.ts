/*
 * El marcador de cada competencia. Las divisiones de una misma zona comparten la forma, como comparten el emblema;
 * las copas tienen la suya, que ninguna liga usa, y la final va dorada. Un amistoso queda con el de siempre. Puro.
 */
import { inkOn, type Emblem, type Shape } from './emblems.ts';

export type Torneo = 'liga' | 'copa' | 'suelto';
export type Forma = 'barra' | 'bloque' | 'centro' | 'mitades' | 'cinta' | 'clara' | 'copa';
export interface Marcador { forma: Forma; final: boolean; /** El color de la competencia y lo que se lee encima. */ color: string; tinta: string }

const DE_LIGA: Record<Shape, Forma> = { escudo: 'bloque', redondo: 'centro', hexagono: 'mitades', banderin: 'cinta', ovalo: 'clara' };
/** «Final» o «Gran final», no «Semifinal» ni «Cuartos de final» ni «Clasificatorio final». */
export const esFinal = (title = '') => /(^|· )(Gran )?Final$/i.test(title.trim());

const casiBlanco = (c: string) => [1, 3, 5].every((i) => parseInt(c.slice(i, i + 2), 16) > 200);

export function marcadorDe(e: Emblem, torneo: Torneo, title?: string): Marcador {
    // Las divisiones pares tienen el emblema dado vuelta: un fondo casi blanco se pierde al lado de los números.
    const color = casiBlanco(e.colors[0]) ? e.colors[1] : e.colors[0], base = { color, tinta: inkOn(color) };
    if (torneo === 'suelto') return { ...base, forma: 'barra', final: false };
    if (torneo === 'copa') return { ...base, forma: 'copa', final: esFinal(title) };
    return { ...base, forma: DE_LIGA[e.shape], final: false };
}
