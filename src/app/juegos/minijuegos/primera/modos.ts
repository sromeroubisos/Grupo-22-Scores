/* Cómo es cada modo, en tres pasos. Se muestra al entrar y en el recorrido del final del tutorial. */
import type { Sport } from '@/features/primera/data/model';

export type ModoId = 'club' | 'pro' | 'nations' | 'quick' | 'seven' | 'daily' | 'cup' | 'vintage' | 'leagues' | 'teams' | 'edits';
export interface Modo { id: ModoId; title: string; what: string; steps: string[] }

export const MODOS: Record<Sport, Modo[]> = {
    rugby: [
        { id: 'club', title: 'Mi Club', what: 'Fundás un club y lo llevás hasta Primera.', steps: ['Elegís nombre, camiseta y escudo. Arrancás desde abajo.', 'Con los partidos ganás créditos, sobres y puntos para entrenar.', 'Fichás, renovás contratos y mejorás las instalaciones.'] },
        { id: 'pro', title: 'Modo carrera', what: 'Un club real en su liga real, año tras año.', steps: ['Elegís la liga y el club, o creás tu franquicia.', 'Jugás la temporada con sus ascensos y descensos.', 'Tus jugadores crecen, envejecen y se retiran. Podés tener cuatro carreras a la vez.'] },
        { id: 'nations', title: 'Selecciones', what: 'Dirigís una selección, con convocatorias y ranking.', steps: ['Elegís un torneo suelto, año tras año o el camino al Mundial.', 'Convocás a los jugadores.', 'El ranking se mueve con los resultados.'] },
        { id: 'quick', title: 'Partido rápido', what: 'Un partido suelto, con los equipos que quieras.', steps: ['Elegís los dos equipos y con cuál jugás.', 'Ponés la dificultad y la duración.', 'No suma para ninguna tabla.'] },
        { id: 'seven', title: 'Seven', what: 'Siete contra siete, con más espacio y menos tiempo.', steps: ['Partido: uno suelto.', 'Circuito mundial: tres niveles. Al tercero se llega desde el torneo de tu zona.', 'Torneos: el de cada zona, con sus divisiones, y el de los Juegos.'] },
        { id: 'daily', title: 'Desafío del día', what: 'Los últimos minutos de un partido real. Cada día, uno distinto.', steps: ['Entrás con el marcador y el minuto de ese partido.', 'Tenés que darlo vuelta y aguantar hasta el final.', 'Para la tabla mundial suma lo rápido que lo logres y por cuánto ganes.'] },
        { id: 'cup', title: 'Copas', what: 'Una copa relámpago o las de clubes, hasta el Mundial.', steps: ['Elegís el torneo y tu equipo.', 'En la relámpago son ocho de tu nivel: si perdés, se terminó.', 'En las de clubes, primero los grupos y después los cruces.'] },
        { id: 'vintage', title: 'Vintage', what: 'Torneos de antes, como se jugaban: con sus equipos, sus zonas y sus puntos.', steps: ['Elegís el torneo y el año.', 'Elegís con quién jugarlo. Los jugadores son inventados.', 'Al final ves si cambiaste la historia.'] },
        { id: 'leagues', title: 'Ligas propias', what: 'Una liga con los equipos que quieras.', steps: ['Elegís los equipos y con cuál jugás.', 'Jugás tus partidos y la tabla se arma sola.'] },
        { id: 'teams', title: 'Mis equipos', what: 'Un equipo inventado por vos.', steps: ['Elegís nombre, camiseta, formación y plantel.', 'Después lo usás en partidos, copas y ligas propias.'] },
        { id: 'edits', title: 'Editar clubes', what: 'Retocá los clubes del juego.', steps: ['Cambiás nombre, camiseta, jugadores y valoraciones.', 'Siempre podés volver a los datos reales.'] },
    ],
    hockey: [],
};
MODOS.hockey = MODOS.rugby.filter((q) => q.id !== 'seven' && q.id !== 'daily').map((q) => (q.id === 'pro' ? { ...q, steps: ['Elegís la liga y el club.', 'Jugás la temporada con sus ascensos y descensos.', 'Tus jugadoras crecen, envejecen y se retiran. Podés tener cuatro carreras a la vez.'] } : q.id === 'nations' ? { ...q, steps: [q.steps[0], 'Convocás a las jugadoras.', q.steps[2]] } : q));
/** Los de la portada, en el orden en que conviene conocerlos. */
export const PORTADA: ModoId[] = ['quick', 'club', 'pro', 'nations', 'seven', 'daily', 'cup'];
