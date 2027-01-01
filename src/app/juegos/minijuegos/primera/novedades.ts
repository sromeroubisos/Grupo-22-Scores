/* «Qué hay de nuevo»: lo último que se sumó. Con cada tanda se cambian la fecha y la lista. */
import type { Sport } from '@/features/primera/data/model';

const EDICION = '2027-01-01-c', KEY = 'g22-primera-novedades';
const LISTA: { titulo: string; texto: string; solo?: Sport }[] = [
    { titulo: 'Elegí quién se queda y quién baja', texto: 'En Liga, tocá Editar y después Suben y bajan. Podés mandar un club a cualquier división.' },
    { titulo: 'La tabla marca los descensos que vienen', texto: 'Si guardaste un cambio para el año que viene, ya se ve quiénes suben y bajan.' },
    { titulo: 'Usá un formato hecho en tu carrera', texto: 'Los tuyos, los de la Comunidad o los de otra liga. Antes de guardar ves cómo queda cada división.' },
    { titulo: 'El campeón sube directo y los demás juegan playoff', texto: 'Está en el formato de cada división, en Cómo se asciende.' },
    { titulo: 'Cambiá el nombre de cualquier torneo', texto: 'El logo cambia con él, también en una carrera empezada. En Liga, tocá Editar y después Nombre y logo.' },
    { titulo: 'Achicá o agrandá tu liga', texto: 'Elegí cuántos clubes la juegan el año que viene: los descensos se recalculan en todas las divisiones.' },
    { titulo: 'Préstamos', texto: 'Pedile un joven a otro club, entrenalo y al final elegí: lo comprás o lo devolvés. En Modo carrera, en Fichajes.', solo: 'rugby' },
    { titulo: 'Las uniones, en el Super Rugby Américas', texto: 'Sumá a Cuyo, Salta, Mar del Plata y las que quieras. También desde la carrera de un club.', solo: 'rugby' },
    { titulo: 'Cambiá los otros torneos', texto: 'En Otros torneos, elegí qué equipos juegan cada uno.' },
    { titulo: 'Apertura y Clausura, por separado', texto: 'Mirá la tabla y los playoffs de cada uno, aunque ya hayan terminado.' },
    { titulo: 'Así quedó cada temporada', texto: 'Las tablas y los playoffs de tu liga se guardan en Temporadas anteriores.' },
    { titulo: 'Elegí el punto bonus', texto: 'Por cuatro tries o por ganar con tres más que el rival. Está en el formato de cada liga.', solo: 'rugby' },
    { titulo: 'Repetición de quince segundos', texto: 'Después de cada try o gol. Volvé atrás, pausá y mirala desde ocho cámaras.' },
    { titulo: 'El ruck espera al medio scrum', texto: 'Hasta que llega, solo se suma gente. Seguir tocando ya no patea la pelota.', solo: 'rugby' },
    { titulo: 'Patear con ventaja de penal', texto: 'El que no recupera la pelota vuelve al penal. Vale para los dos clubes.', solo: 'rugby' },
    { titulo: 'Regalo de Año Nuevo', texto: 'En Mi Club, elegí a uno de tu club favorito: sale con carta de oro. Hasta el 10 de enero.' },
    { titulo: 'Copas de América en tu liga', texto: 'Las ligas armadas a mano clasifican a la Libertadores y a la Sudamericana, también en las carreras empezadas.', solo: 'rugby' },
    { titulo: 'Creá copas en tu carrera', texto: 'Hasta cuatro por división, aunque el año haya empezado. También podés cambiar cualquier división.' },
    { titulo: 'Franquicias sin tope', texto: 'Creá las que quieras, con la gente de su lugar, y repartilas en divisiones.', solo: 'rugby' },
    { titulo: 'Formatos', texto: 'Bajá una liga entera de la Comunidad y usala en tu carrera. El original queda igual.' },
    { titulo: 'Ligas a tu medida', texto: 'Cada división con sus clubes, sus grupos y su play-out. También podés descontar puntos.' },
];
export const novedades = (sport: Sport) => LISTA.filter((q) => !q.solo || q.solo === sport);
/** Si ya se mostró lo último, en este juego. */
export const novedadVista = (sport: Sport): boolean => { try { return localStorage.getItem(`${KEY}-${sport}`) === EDICION; } catch { return true; } };
export function marcarNovedad(sport: Sport) { try { localStorage.setItem(`${KEY}-${sport}`, EDICION); } catch { /* no se puede recordar */ } }
