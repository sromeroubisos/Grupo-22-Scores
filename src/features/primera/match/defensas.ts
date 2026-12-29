/*
 * Cómo se para la defensa del quince. La perilla de la táctica dice cuánto sube; esto, dónde pone a la gente. Cada una cuida un lugar y
 * deja otro. `pareja` es la de siempre: con ella, el partido es idéntico a uno que no eligió nada.
 */
import type { Defensa, Tactics } from '../data/model.ts';

export const DEFENSAS: { id: Defensa; label: string; hint: string }[] = [
    { id: 'pareja', label: 'Pareja', hint: 'Reparte la línea en todo el ancho.' },
    { id: 'deslizada', label: 'Deslizada', hint: 'Suma al nueve y corre a la raya: cuida afuera y cede metros por adentro.' },
    { id: 'cerrada', label: 'Cerrada', hint: 'Junta gente en el ruck: frena el choque y deja lugar afuera.' },
    { id: 'fondo', label: 'Dos atrás', hint: 'Espera la patada con los dos wines: hay uno menos en la línea.' },
];
/**
 * `cerca`: cuántos cuidan pegados al ruck. `ancho`: cuánto se estira la línea desde el ruck. `lado`: cuántos pasan del lado ciego al abierto.
 * `corre`: metros que la línea se adelanta a la jugada hacia la raya, y `cede` los que baja por hacerlo. `sep`: lo que se separan entre uno y otro.
 * `nueve`: el nueve deja de barrer atrás y entra en la línea. `fondo`: el otro wing también espera atrás.
 */
export interface Forma { cerca: number; ancho: number; lado: number; corre: number; cede: number; sep: number; nueve: boolean; fondo: boolean }
const FORMA: Record<Defensa, Forma> = {
    pareja: { cerca: 0, ancho: 1, lado: 0, corre: 0, cede: 0, sep: 1, nueve: false, fondo: false },
    deslizada: { cerca: 0, ancho: 1.13, lado: 1, corre: 2, cede: 0.7, sep: 1.15, nueve: true, fondo: false },
    cerrada: { cerca: 4, ancho: 0.86, lado: 0, corre: 0, cede: 0, sep: 0.72, nueve: false, fondo: false },
    fondo: { cerca: 0, ancho: 1, lado: 0, corre: 0, cede: 0, sep: 1, nueve: false, fondo: true },
};
export const defensaDe = (t: Pick<Tactics, 'defensa'> | undefined): Defensa => (DEFENSAS.some((q) => q.id === t?.defensa) ? t!.defensa! : 'pareja');
export const formaDe = (t: Pick<Tactics, 'defensa'> | undefined): Forma => FORMA[defensaDe(t)];
