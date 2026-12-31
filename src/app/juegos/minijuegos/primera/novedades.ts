/* «Qué hay de nuevo»: lo último que se sumó. Con cada tanda se cambian la fecha y la lista. */
import type { Sport } from '@/features/primera/data/model';

const EDICION = '2026-12-31-f', KEY = 'g22-primera-novedades';
const LISTA: { titulo: string; texto: string; solo?: Sport }[] = [
    { titulo: 'Formatos', texto: 'Bajá una liga entera de la Comunidad y usala en tu carrera. El original queda igual.' },
    { titulo: 'Apertura y Clausura', texto: 'Dos torneos por año, cada uno con su campeón, y la tabla anual.' },
    { titulo: 'Más franquicias', texto: 'Al crear la tuya podés sumar otras al mismo torneo.', solo: 'rugby' },
    { titulo: 'Ligas a tu medida', texto: 'Cada división con sus clubes, sus grupos y su play-out. También podés descontar puntos.' },
    { titulo: 'Dificultad', texto: 'De Aficionado para arriba cuesta más, y cada nivel se nota.', solo: 'rugby' },
    { titulo: 'Objetivos de la semana', texto: 'Tres por semana en Mi Club. Cada uno te deja una mejora.' },
    { titulo: 'Comparar', texto: 'Mirá a dos jugadores lado a lado antes de fichar o cambiar.' },
];
export const novedades = (sport: Sport) => LISTA.filter((q) => !q.solo || q.solo === sport);
/** Si ya se mostró lo último, en este juego. */
export const novedadVista = (sport: Sport): boolean => { try { return localStorage.getItem(`${KEY}-${sport}`) === EDICION; } catch { return true; } };
export function marcarNovedad(sport: Sport) { try { localStorage.setItem(`${KEY}-${sport}`, EDICION); } catch { /* no se puede recordar */ } }
