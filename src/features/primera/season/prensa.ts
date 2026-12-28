/*
 * Las conferencias de prensa: lo que preguntan antes de un partido grande o después de uno que dejó algo. Son decisiones
 * como las otras, con su momento: `club.ts` arma los momentos y acá se elige cuál toca. Puro y determinista.
 */
import type { Rng } from '../../career/engine/random.ts';
import type { Ask, Dilemma, Effect, Option, Scene } from './decisions.ts';

const one = (fx: Effect, text: string): Option['out'] => [{ w: 1, fx, text }];
/** De qué se habla, del más grande al más chico. Sin nada de esto, preguntan por un jugador. */
export type Momento = 'final' | 'playoff' | 'revancha' | 'espina' | 'reto' | 'clasico' | 'clasico-si' | 'clasico-no' | 'paliza' | 'por-poco' | 'mal' | 'bien' | 'punta' | 'fondo';
const ORDEN: Momento[] = ['final', 'reto', 'clasico', 'playoff', 'revancha', 'espina', 'clasico-si', 'clasico-no', 'paliza', 'mal', 'por-poco', 'fondo', 'bien', 'punta'];
/** Cada cuántas fechas como mínimo hay una, y con qué frecuencia si pasó algo y si no. */
export const CADA = 4;
const SEGURO: Momento[] = ['final', 'reto', 'clasico'], CON = 0.5, SIN = 0.07;

export const PRENSA: (Dilemma & { sobre?: Momento })[] = [
    { id: 'pre-final', sobre: 'final', by: 'prensa', title: '¿Cómo llegan a la final?', text: 'No queda una silla libre. Todos quieren saber lo mismo: cómo está el plantel antes del partido más importante del año.', options: [
        { label: 'La copa se queda en casa', hint: 'Si ganás, la gente no se lo olvida. Si no, te lo cobran.', out: one({ fans: 4, promesa: true }, 'La frase salió en todos lados.') },
        { label: 'Ya cumplimos con llegar', hint: 'Saca presión. A la jefatura no le gusta.', out: one({ energy: 8, trust: -3 }, 'En el vestuario se respiró distinto.') },
        { label: 'Que hablen los jugadores', hint: 'El plantel lo agradece. Algunos lo sienten.', out: [{ w: 65, fx: { energy: 6, fans: 2 }, text: 'Hablaron tres, y hablaron bien.' }, { w: 35, fx: { energy: -5 }, text: 'Hubo más nervios que respuestas.' }] } ] },
    { id: 'pre-playoff', sobre: 'playoff', by: 'prensa', title: 'Mata a mata', text: 'Ahora el que pierde se va a su casa. Preguntan si el plantel está preparado para eso.', options: [
        { label: 'Vamos a pasar', hint: 'Si ganás, suma. Si no, te lo recuerdan.', out: one({ fans: 3, promesa: true }, 'La hinchada compró entradas esa misma tarde.') },
        { label: 'Partido a partido', hint: 'No dice nada. Tampoco cuesta nada.', out: one({ energy: 4 }, 'Los periodistas cerraron el cuaderno enseguida.') } ] },
    { id: 'pre-reto', sobre: 'reto', by: 'prensa', title: '¿Peligra tu puesto?', text: 'Se filtró que la jefatura no está conforme. La primera pregunta va directo a eso.', options: [
        { label: 'Hacerte cargo', hint: 'Arriba lo valoran. Al plantel lo descoloca un poco.', out: one({ trust: 5, energy: -4 }, 'En la jefatura escucharon la conferencia entera.') },
        { label: 'Pedir tiempo', hint: 'La gente te banca. La jefatura no lo ve igual.', out: one({ fans: 5, trust: -2 }, 'Esa noche hubo aplausos en la sede.') },
        { label: 'Culpar al plantel', hint: 'Puede despertarlos o romper algo.', out: [{ w: 40, fx: { energy: 10, trust: 2 }, text: 'El entrenamiento siguiente fue otro.' }, { w: 60, fx: { energy: -12, fans: -3 }, text: 'Nadie saludó al entrar al vestuario.' }] } ] },
    { id: 'pre-clasico', sobre: 'clasico', by: 'prensa', title: 'Se viene el clásico', text: 'El próximo es {r}. La sala está llena y preguntan una sola cosa: si se gana.', options: [
        { label: 'Lo ganamos', hint: 'Si ganás, la gente lo festeja doble. Si no, te lo cobran.', out: one({ fans: 3, promesa: true }, 'En {r} recortaron la nota y la pegaron en el vestuario.') },
        { label: 'Es un partido más', hint: 'El plantel se afloja. A la gente no le cae bien.', out: one({ energy: 7, fans: -3 }, 'En la tribuna no estuvieron de acuerdo.') },
        { label: 'Hablar bien de {r}', hint: 'La jefatura lo valora. No enciende a nadie.', out: one({ trust: 3 }, 'Desde {r} mandaron un saludo.') } ] },
    { id: 'pre-revancha', sobre: 'revancha', by: 'prensa', title: 'Una cuenta pendiente', text: 'El próximo es {r} y nadie se olvidó de la última vez. Preguntan si es una revancha.', options: [
        { label: 'Sí, la esperábamos', hint: 'Si ganás, vale doble. Si no, te lo cobran.', out: one({ fans: 3, promesa: true }, 'La hinchada ya tenía marcada la fecha.') },
        { label: 'Eso ya pasó', hint: 'Le saca peso al plantel. La gente no se olvida.', out: one({ energy: 7, fans: -2 }, 'En el vestuario nadie volvió a hablar del tema.') } ] },
    { id: 'pre-espina', sobre: 'espina', by: 'prensa', title: 'Vienen con sangre en el ojo', text: 'En {r} dicen que este partido lo esperan desde la última vez. Te preguntan qué les contestás.', options: [
        { label: 'Los esperamos', hint: 'A la gente le encanta. El plantel siente el peso.', out: one({ fans: 5, energy: -4 }, 'Se vendieron más entradas que en todo el mes.') },
        { label: 'Mostrarles respeto', hint: 'La jefatura lo valora. A la tribuna le sabe a poco.', out: one({ trust: 3, fans: -1 }, 'En {r} bajaron un poco el tono.') },
        { label: 'Entrenar en silencio', hint: 'Suma entrenamiento. Nadie se lleva un titular.', out: one({ points: 4 }, 'La semana pasó a puertas cerradas.') } ] },
    { id: 'pre-clasico-si', sobre: 'clasico-si', by: 'prensa', title: 'Después del clásico ganado', text: 'Le ganaste a {r} y la sala es una fiesta. Te piden una frase para la tapa.', options: [
        { label: 'Este es de la gente', hint: 'La hinchada lo guarda. Al plantel le hubiera gustado que lo nombres.', out: one({ fans: 6, energy: -2 }, 'La frase ya está pintada en una bandera.') },
        { label: 'Este es del plantel', hint: 'El grupo lo siente. En la tribuna esperaban otra cosa.', out: one({ energy: 8, fans: -1 }, 'Los jugadores se lo mandaron entre ellos.') },
        { label: 'Cargar a {r}', hint: 'A la gente le encanta. A la jefatura, no.', out: one({ fans: 9, trust: -5 }, 'En {r} ya cuentan los días para el próximo.') } ] },
    { id: 'pre-clasico-no', sobre: 'clasico-no', by: 'prensa', title: 'Después del clásico perdido', text: 'Se perdió con {r} y nadie tiene ganas de hablar. Igual hay que salir.', options: [
        { label: 'Pedirle perdón a la gente', hint: 'La hinchada lo recibe bien. El plantel queda tocado.', out: one({ fans: 5, energy: -5 }, 'Hubo silencio, y después algún aplauso.') },
        { label: 'Bancar al plantel', hint: 'El grupo cierra filas. La gente quería otra cosa.', out: one({ energy: 8, fans: -4 }, 'Lo vieron todos juntos en el vestuario.') } ] },
    { id: 'pre-paliza', sobre: 'paliza', by: 'prensa', title: 'Una derrota larga', text: 'El resultado todavía está en la pantalla del fondo. La pregunta es qué pasó.', options: [
        { label: 'Fue responsabilidad mía', hint: 'El plantel respira. La jefatura toma nota.', out: one({ energy: 10, trust: -3 }, 'Nadie del plantel leyó los diarios.') },
        { label: 'Así no se puede jugar', hint: 'Puede despertarlos o hundirlos.', out: [{ w: 50, fx: { energy: 9 }, text: 'Al otro día llegaron todos media hora antes.' }, { w: 50, fx: { energy: -9 }, text: 'Se entrenó con la cabeza baja toda la semana.' }] },
        { label: 'Irte sin contestar', hint: 'Nadie te hace otra pregunta. La gente no lo perdona.', out: one({ fans: -5 }, 'La silla vacía fue la foto del día.') } ] },
    { id: 'pre-por-poco', sobre: 'por-poco', by: 'prensa', title: 'Se escapó por nada', text: 'Se perdió por muy poco y hay una jugada que todos vieron distinto. Preguntan por el árbitro.', options: [
        { label: 'Decir lo que pensás', hint: 'La gente está con vos. Puede salir caro.', out: [{ w: 55, fx: { fans: 6 }, text: 'La jugada se discutió toda la semana.' }, { w: 45, fx: { fans: 5, trust: -5 }, text: 'Llegó una sanción y la jefatura tuvo que dar explicaciones.' }] },
        { label: 'Del árbitro no hablo', hint: 'Es lo que corresponde. A la tribuna le queda la bronca.', out: one({ trust: 3, fans: -2 }, 'La unión tomó nota, para bien.') } ] },
    { id: 'pre-mal', sobre: 'mal', by: 'prensa', title: 'Tres derrotas seguidas', text: 'Las preguntas vienen con los números en la mano. Quieren saber qué va a cambiar.', options: [
        { label: 'Nada: vamos bien', hint: 'El plantel te cree. La gente no.', out: one({ energy: 7, fans: -5 }, 'En la tribuna se rieron, sin ganas.') },
        { label: 'Van a entrenar más', hint: 'Suma entrenamiento. Las piernas lo pagan.', out: one({ points: 6, energy: -9 }, 'Se agregó un turno a la mañana.') },
        { label: 'La próxima se gana', hint: 'Si ganás, vuelven a creer. Si no, te lo cobran.', out: one({ fans: 2, promesa: true }, 'Quedó anotado en todos los cuadernos.') } ] },
    { id: 'pre-fondo', sobre: 'fondo', by: 'prensa', title: 'El último de la tabla', text: 'Hoy la tabla se lee de abajo para arriba y tu club está primero. Preguntan si alcanza el plantel.', options: [
        { label: 'Con estos jugadores salimos', hint: 'El plantel lo agradece. La gente duda.', out: one({ energy: 9, fans: -2 }, 'En el vestuario la escucharon dos veces.') },
        { label: 'Necesitamos a la gente', hint: 'La hinchada responde. A la jefatura le suena a excusa.', out: one({ fans: 7, trust: -3 }, 'El sábado hubo más bombos que nunca.') } ] },
    { id: 'pre-bien', sobre: 'bien', by: 'prensa', title: 'Una racha que ilusiona', text: 'Vienen ganando y ya hay quien habla de campeonato. Te preguntan si se puede.', options: [
        { label: 'Claro que se puede', hint: 'La gente se enciende. El plantel siente el peso.', out: one({ fans: 6, energy: -4 }, 'Se agotaron las camisetas del talle chico.') },
        { label: 'Todavía no ganamos nada', hint: 'Mantiene los pies en el piso. Enfría a la tribuna.', out: one({ trust: 3, fans: -2 }, 'La jefatura pidió que esa frase quede en la pared.') } ] },
    { id: 'pre-punta', sobre: 'punta', by: 'prensa', title: 'Arriba de todos', text: 'Tu club es puntero y ahora todos lo quieren bajar. La pregunta es cómo se aguanta ahí.', options: [
        { label: 'Trabajando igual que siempre', hint: 'Suma entrenamiento. No le da un título a nadie.', out: one({ points: 5 }, 'La nota salió en la página diez.') },
        { label: 'Que nos vengan a buscar', hint: 'A la gente le encanta. El plantel queda en la mira.', out: one({ fans: 6, energy: -4 }, 'Los rivales también la leyeron.') } ] },
    { id: 'pre-figura', by: 'prensa', who: 'titular', title: 'Todos preguntan por uno', text: 'De diez preguntas, ocho son por {j}. Quieren saber si es la figura del torneo.', options: [
        { label: 'Es de los mejores', hint: 'Le sube el ánimo. También se la puede creer.', out: [{ w: 65, fx: { own: { energy: 20 } }, text: '{j} entrenó como nunca.' }, { w: 35, fx: { own: { energy: -15 } }, text: '{j} pasó la semana dando notas.' }] },
        { label: 'Acá la figura es el grupo', hint: 'El plantel lo agradece. A {j} no le causa gracia.', out: one({ energy: 4, own: { energy: -8 } }, 'Hubo una sonrisa en casi todos los lockers.') } ] },
    { id: 'pre-juvenil', by: 'prensa', who: 'juvenil', title: 'La pregunta por el más chico', text: 'Quieren saber si {j} ya está para jugar siempre o si hay que esperar.', options: [
        { label: 'Pedir que lo dejen crecer', hint: 'Le cuida la cabeza. La gente quiere verlo ya.', out: one({ fans: -1, own: { pot: 1 } }, '{j} siguió con su rutina, lejos de los micrófonos.') },
        { label: 'Está para grandes cosas', hint: 'A la gente le ilusiona. A {j} le pesa.', out: one({ fans: 4, own: { energy: -12 } }, 'Al otro día había chicos esperando a {j} en la puerta.') } ] },
];

/** Una conferencia para esta fecha, o null. `ultima`: en qué fecha fue la anterior. */
export function conferencia(rng: Rng, s: Scene, momentos: Momento[], rival: string | undefined, ultima: number | undefined): Ask | null {
    const grande = momentos.some((m) => SEGURO.includes(m)); if (ultima !== undefined && s.day - ultima < (grande ? 2 : CADA)) return null;
    const libre = PRENSA.filter((d) => !s.seen.includes(d.id)), quien = (d: Dilemma) => s.squad.filter((p, i) => !p.inj && (d.who === 'juvenil' ? p.age >= 18 && p.age <= 21 : i < s.starters));
    const d = ORDEN.filter((m) => momentos.includes(m)).map((m) => libre.find((q) => q.sobre === m)).find(Boolean);
    if (d) return rng.chance(grande ? 0.85 : CON) ? { id: d.id, ...(rival ? { club: rival } : {}) } : null;
    if (!rng.chance(SIN)) return null;
    const l = libre.filter((q) => !q.sobre && quien(q).length); if (!l.length) return null;
    const q = rng.pick(l); return { id: q.id, pid: rng.pick(quien(q)).id };
}
/** Lo que se cobra por haber prometido el triunfo. */
export const PROMESA = { si: { fans: 6, trust: 3 }, no: { fans: -8, trust: -4 } };
