/*
 * El clima de cada jugador: cómo viene en los últimos tres partidos comparado con cómo venía antes. De cada partido queda
 * un puntaje (ver `notas.ts`). Cuenta solo lo que se juega: de un partido simulado se sabe
 * el resultado y nada más, y un puntaje inventado ensuciaría el de verdad. Informa: no cambia lo que rinde nadie. Puro.
 */
/** Cuántos puntajes se guardan, cuántos son «los últimos» y cuántos hacen falta antes para comparar. */
export const GUARDA = 10, ULTIMOS = 3, ANTES = 2;
export const anotarPuntaje = (l: number[] | undefined, v: number): number[] => [...(l ?? []), v].slice(-GUARDA);

export type Cielo = 'sol' | 'claro' | 'nubes' | 'lluvia' | 'tormenta';
export const CIELOS: Record<Cielo, string> = { sol: 'Sol pleno', claro: 'Despejado', nubes: 'Nublado', lluvia: 'Lluvia', tormenta: 'Tormenta' };
export interface Clima { cielo: Cielo; /** El promedio de los últimos, el de antes y la diferencia. */ hoy: number; antes: number; dif: number }
const media = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
/** Cómo viene, o null si todavía no jugó lo suficiente para comparar. */
export function climaDe(l: number[] | undefined): Clima | null {
    if (!l || l.length < ULTIMOS + ANTES) return null;
    const hoy = media(l.slice(-ULTIMOS)), antes = media(l.slice(0, -ULTIMOS)), dif = Math.round((hoy - antes) * 10) / 10;
    return { cielo: dif >= 1.3 ? 'sol' : dif >= 0.5 ? 'claro' : dif > -0.5 ? 'nubes' : dif > -1.3 ? 'lluvia' : 'tormenta', hoy, antes, dif };
}
/** Un puntaje o una diferencia, como se lee. */
export const conComa = (v: number) => v.toFixed(1).replace('.', ',');
