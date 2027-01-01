/* «Qué hay de nuevo»: lo último que se sumó. Con cada tanda se cambian la fecha y la lista. */
import type { Sport } from '@/features/primera/data/model';

const EDICION = '2027-01-01-g', KEY = 'g22-primera-novedades';
const LISTA: { titulo: string; texto: string; solo?: Sport }[] = [
    { titulo: 'Grupos en las copas de América', texto: 'La Libertadores y la Sudamericana tienen grupos de ida y vuelta antes de los cruces.', solo: 'rugby' },
    { titulo: 'Los clubes argentinos, a la par del mundo', texto: 'Subieron sus valoraciones frente a las de otros países. También en tu carrera empezada.', solo: 'rugby' },
    { titulo: 'El seven se juega a la par', texto: 'Circuito mundial, Juegos Olímpicos y ligas profesionales. Están en Torneos, en Seven.', solo: 'rugby' },
    { titulo: 'Tu propio seven', texto: 'Creá una liga de seven que figure en el Modo carrera: se juega antes de cada fecha y deja algo de plata.', solo: 'rugby' },
    { titulo: 'Del quince al seven', texto: 'Cada tanto, un jugador se va al circuito, a los Juegos o a un club de seven. Después puede volver.', solo: 'rugby' },
    { titulo: 'Los Mundiales van aparte', texto: 'El de selecciones y el de clubes se juegan cuando no hay otros torneos.', solo: 'rugby' },
    { titulo: 'A quién cita cada selección', texto: 'Algunas uniones no citan a los que juegan afuera. Podés cambiar la regla en los ajustes del club.', solo: 'rugby' },
    { titulo: 'Sueldos como los de verdad', texto: 'En el Modo carrera, cada liga paga lo suyo. También cambian los patrocinadores, los precios y las obras.', solo: 'rugby' },
    { titulo: 'Convencé al jugador', texto: 'Otros clubes pueden querer al mismo. Compara el sueldo, la liga y cuánto va a jugar.', solo: 'rugby' },
    { titulo: 'Lo que prometés se cumple', texto: 'Si le prometés minutos y no juega, a fin de año pagás una multa. También en los préstamos.', solo: 'rugby' },
    { titulo: 'Rankings del mundo', texto: 'El nivel de cada liga del mundo cambia con los años. Mueve los sueldos, los precios y los juveniles.', solo: 'rugby' },
    { titulo: 'Clubes y jugadores en el ranking', texto: 'Tocá «Ranking», arriba en Inicio, para ver el puesto de tu club y quiénes son los mejores.', solo: 'rugby' },
    { titulo: 'Fichajes recomendados', texto: 'En el Modo carrera, una lista de jugadores que le sirven a tu plantel. Al que tiene club lo negociás con su club, y el agente libre firma directo.', solo: 'rugby' },
    { titulo: 'Descubrí jugadores', texto: 'En el Modo carrera, de los menos conocidos solo hay una estimación. Ojealos para saber cuánto valen.', solo: 'rugby' },
    { titulo: 'De tu club al profesionalismo', texto: 'En un club amateur, una liga profesional puede venir a buscar a tu figura. El club cobra por haberlo formado.', solo: 'rugby' },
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
