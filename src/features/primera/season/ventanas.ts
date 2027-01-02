/*
 * Las ventanas de pases del Modo carrera. Se ficha al empezar el año, a mitad de temporada y con el año cerrado; el
 * resto del tiempo el mercado está cerrado para todos. Sale del calendario: no se guarda nada. La excepción es el
 * joker médico (`joker.ts`). En Mi Club y en los clubes amateurs no hay ventanas. Puro.
 */
import { hasMarket, type Career } from './club.ts';

type Con = Pick<Career, 'ut' | 'am' | 'cal' | 'day' | 'closed'>;
/** Las dos ventanas de un año de `n` fechas: desde cuál y hasta cuál, sin contarla. */
export const ventanasDe = (n: number): [number, number][] => { const a = Math.max(4, Math.round(n * 0.2)), b = Math.max(a + 2, Math.floor(n * 0.5)); return [[0, a], [b, b + Math.max(3, Math.round(n * 0.15))]]; };
export const hayVentanas = (c: Pick<Con, 'ut' | 'am'>): boolean => hasMarket(c) && !c.am;
/** Si hoy se ficha, y cuántas fechas faltan para que cambie. Cerrado y sin `faltan`: abre al terminar la temporada. */
export function ventana(c: Con): { abierta: boolean; faltan?: number } {
    if (!hayVentanas(c) || c.closed) return { abierta: true };
    const l = ventanasDe(c.cal.length), hoy = l.find(([a, b]) => c.day >= a && c.day < b), otra = l.find(([a]) => a > c.day);
    return hoy ? { abierta: true, faltan: hoy[1] - c.day } : { abierta: false, ...(otra ? { faltan: otra[0] - c.day } : {}) };
}
/** Por qué hoy no se ficha, o null. */
export const pasesBlock = (c: Con): string | null => (ventana(c).abierta ? null : 'Mercado cerrado');
/** Cómo está el mercado, para contarlo. */
export function pasesTexto(c: Con): string {
    const { abierta, faltan: n } = ventana(c);
    return abierta ? (n === undefined ? 'El mercado está abierto.' : n === 1 ? 'El mercado está abierto: cierra después de esta fecha.' : `El mercado está abierto: cierra en ${n} fechas.`)
        : n === undefined ? 'El mercado está cerrado: abre al terminar la temporada.' : n === 1 ? 'El mercado está cerrado: abre en la próxima fecha.' : `El mercado está cerrado: abre en ${n} fechas.`;
}
/** Lo que cambió al pasar la fecha, o null. */
export function avisoPases(antes: Con, c: Con): string | null {
    if (!hayVentanas(c) || c.closed) return null; const a = ventana(antes), b = ventana(c);
    return a.abierta !== b.abierta ? (b.abierta ? `Abrió el mercado de pases. Cierra en ${b.faltan} fechas.` : b.faltan ? `Cerró el mercado de pases. Vuelve a abrir en ${b.faltan} fechas.` : 'Cerró el mercado de pases. Vuelve a abrir al terminar la temporada.') : b.abierta && b.faltan === 1 ? 'Última fecha con el mercado de pases abierto.' : null;
}
