/* «Qué hay de nuevo»: lo último que se sumó. Con cada tanda se cambian la fecha y la lista. */
import type { Sport } from '@/features/primera/data/model';

const EDICION = '2026-12-30', KEY = 'g22-primera-novedades';
const LISTA: { titulo: string; texto: string; solo?: Sport }[] = [
    { titulo: 'Grupo de amigos', texto: 'Armá uno con un código y compitan por puntos contra el Rival de la semana.' },
    { titulo: 'Rival de la semana', texto: 'Ganale tres semanas seguidas y te llevás un sobre.' },
    { titulo: 'Tu jugador', texto: 'Un compañero pelea por tu puesto: si aflojás, entra él.', solo: 'rugby' },
    { titulo: 'La tribuna', texto: 'Se calla en la patada que decide el partido y en los clásicos no para.', solo: 'rugby' },
    { titulo: 'La tribuna', texto: 'Crece cuando el local se acerca al arco y en los clásicos no para.', solo: 'hockey' },
];
export const novedades = (sport: Sport) => LISTA.filter((q) => !q.solo || q.solo === sport);
/** Si ya se mostró lo último, en este juego. */
export const novedadVista = (sport: Sport): boolean => { try { return localStorage.getItem(`${KEY}-${sport}`) === EDICION; } catch { return true; } };
export function marcarNovedad(sport: Sport) { try { localStorage.setItem(`${KEY}-${sport}`, EDICION); } catch { /* no se puede recordar */ } }
