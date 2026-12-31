/* «Qué hay de nuevo»: lo último que se sumó. Con cada tanda se cambian la fecha y la lista. */
import type { Sport } from '@/features/primera/data/model';

const EDICION = '2026-12-31-e', KEY = 'g22-primera-novedades';
const LISTA: { titulo: string; texto: string; solo?: Sport }[] = [
    { titulo: 'Ligas a tu medida', texto: 'Cada división con sus clubes, sus grupos y su play-out. También podés descontar puntos.' },
    { titulo: 'Dificultad', texto: 'De Aficionado para arriba cuesta más, y cada nivel se nota.', solo: 'rugby' },
    { titulo: 'Objetivos de la semana', texto: 'Tres por semana en Mi Club. Cada uno te deja una mejora.' },
    { titulo: 'Comparar', texto: 'Mirá a dos jugadores lado a lado antes de fichar o cambiar.' },
    { titulo: 'Puntuaciones', texto: 'Más parejas: cuentan el puesto, los compañeros, el rival y el resultado.' },
    { titulo: 'Negociar', texto: 'En el Modo carrera, pedí más por los tuyos y ofrecé menos por los de otros.' },
    { titulo: 'Dólares', texto: 'El Modo carrera ahora se maneja con plata, no con créditos.' },
];
export const novedades = (sport: Sport) => LISTA.filter((q) => !q.solo || q.solo === sport);
/** Si ya se mostró lo último, en este juego. */
export const novedadVista = (sport: Sport): boolean => { try { return localStorage.getItem(`${KEY}-${sport}`) === EDICION; } catch { return true; } };
export function marcarNovedad(sport: Sport) { try { localStorage.setItem(`${KEY}-${sport}`, EDICION); } catch { /* no se puede recordar */ } }
