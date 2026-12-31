/* «Qué hay de nuevo»: lo último que se sumó. Con cada tanda se cambian la fecha y la lista. */
import type { Sport } from '@/features/primera/data/model';

const EDICION = '2026-12-31-g', KEY = 'g22-primera-novedades';
const LISTA: { titulo: string; texto: string; solo?: Sport }[] = [
    { titulo: 'Franquicias sin tope', texto: 'Creá las que quieras, con la gente de su lugar, y repartilas en divisiones.', solo: 'rugby' },
    { titulo: 'Más ligas del mundo', texto: '177 ligas nuevas, con más de 1.400 clubes.', solo: 'rugby' },
    { titulo: 'Profesional o amateur', texto: 'Lo elegís al empezar, junto con tu cargo.' },
    { titulo: 'Comunidad al instante', texto: 'Lo que subís se publica en el momento.' },
    { titulo: 'Formatos', texto: 'Bajá una liga entera de la Comunidad y usala en tu carrera. El original queda igual.' },
    { titulo: 'Apertura y Clausura', texto: 'Dos torneos por año, cada uno con su campeón, y la tabla anual.' },
    { titulo: 'Ligas a tu medida', texto: 'Cada división con sus clubes, sus grupos y su play-out. También podés descontar puntos.' },
    { titulo: 'Dificultad', texto: 'De Aficionado para arriba cuesta más, y cada nivel se nota.', solo: 'rugby' },
];
export const novedades = (sport: Sport) => LISTA.filter((q) => !q.solo || q.solo === sport);
/** Si ya se mostró lo último, en este juego. */
export const novedadVista = (sport: Sport): boolean => { try { return localStorage.getItem(`${KEY}-${sport}`) === EDICION; } catch { return true; } };
export function marcarNovedad(sport: Sport) { try { localStorage.setItem(`${KEY}-${sport}`, EDICION); } catch { /* no se puede recordar */ } }
