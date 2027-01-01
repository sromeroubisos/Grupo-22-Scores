/*
 * Las decisiones que aparecen entre fechas. Son datos: qué pasa, qué se puede hacer y qué cuesta. `club.ts` las
 * aplica. Las que llevan `follow` no salen solas: las abre otra decisión, a veces una temporada más tarde.
 */
import type { Rng } from '../../career/engine/random.ts';
import type { Player, Sport } from '../data/model.ts';
import { HISTORIAS } from './historias.ts';
import { PRENSA } from './prensa.ts';

/** Los créditos van en partidos de recaudación de la división; el resto, en puntos. */
export interface Effect {
    money?: number; points?: number; fans?: number; energy?: number; /** Confianza de la dirigencia. */ trust?: number;
    /** Al jugador del que habla. `years`: se le extiende el contrato. `sour`: queda con ganas de irse. `leave`: se va a otro club. `chau`: deja el club sin ir a otro, y recomienda a un amigo. `fin`: se va al cerrar el año. */
    own?: { energy?: number; skills?: number; pot?: number; inj?: number; /** Lo que lo deja afuera es una sanción. */ ban?: boolean; /** Fechas que se le descuentan a la lesión. */ heal?: number; years?: number; sour?: boolean; leave?: boolean; chau?: boolean; fin?: boolean };
    /** Se va al seven. */ siete?: 'circuito' | 'juegos' | 'club' | 'mio';
    /** Vuelve al plantel el que se había ido. */ back?: boolean; /** Prometió ganar el próximo: se cobra cuando se juega. */ promesa?: boolean;
    /** Lo que esta decisión deja abierto: qué aparece y dentro de cuántas temporadas. Con `days`, además tienen que pasar esas fechas. */ later?: { id: string; in: number; days?: number };
}
export interface Option { label: string; hint: string; out: { w: number; fx: Effect; text: string }[] }
export type Who = 'juvenil' | 'titular' | 'veterano' | /** Afuera por varias fechas. */ 'lesionado' | /** Uno que se fue. */ 'ex';
export type Voice = 'entrenador' | 'medico' | 'representante' | 'prensa';
export const VOICE: Record<Voice, string> = { entrenador: 'El entrenador', medico: 'Cuerpo médico', representante: 'Un representante', prensa: 'Conferencia de prensa' };
export type When = 'clasico' | 'mal' | 'bien' | 'deuda';
export interface Dilemma { id: string; title: string; text: string; /** Quién te lo viene a contar. */ by?: Voice; who?: Who; sport?: Sport; when?: When; /** Solo aparece como consecuencia de otra. */ follow?: boolean; options: Option[] }

const one = (fx: Effect, text: string): Option['out'] => [{ w: 1, fx, text }];
export const DILEMMAS: Dilemma[] = [
    /* ---------- el seven: las abre `siete.ts` ---------- */
    { id: 'siete-circuito', title: 'Lo llaman del seven', sport: 'rugby', who: 'titular', follow: true, text: 'A {j} lo citaron para el circuito mundial de seven. Son cuatro fechas afuera.', options: [
        { label: 'Dejarlo ir', hint: 'Vuelve más rápido. Te falta cuatro fechas. Su unión paga.', out: one({ money: 0.8, siete: 'circuito' }, '{j} armó el bolso para el circuito.') },
        { label: 'Que se quede', hint: 'Seguís contando con él. Puede caerle mal.', out: [{ w: 65, fx: {}, text: '{j} lo entendió y sigue en el quince.' }, { w: 35, fx: { own: { sour: true } }, text: '{j} no lo tomó bien: quiere irse.' }] } ] },
    { id: 'siete-juegos', title: 'Los Juegos Olímpicos', sport: 'rugby', who: 'titular', follow: true, text: 'A {j} lo quieren para los Juegos Olímpicos, en seven. Son tres fechas afuera.', options: [
        { label: 'Dejarlo ir', hint: 'La gente lo festeja. Te falta tres fechas.', out: one({ fans: 6, siete: 'juegos' }, '{j} va a los Juegos.') },
        { label: 'Que se quede', hint: 'Seguís contando con él. Casi seguro le cae mal.', out: [{ w: 30, fx: {}, text: '{j} se quedó, sin decir mucho.' }, { w: 70, fx: { fans: -4, own: { sour: true } }, text: '{j} no te lo perdona: quiere irse.' }] } ] },
    { id: 'siete-club', title: 'Quiere probar el seven', sport: 'rugby', who: 'titular', follow: true, text: 'Un equipo profesional de seven quiere a {j} hasta fin de año.', options: [
        { label: 'Cederlo', hint: 'Pagan bien y vuelve más rápido. No lo tenés hasta la temporada que viene.', out: one({ money: 3, siete: 'club' }, '{j} se fue al seven hasta fin de año.') },
        { label: 'Que siga en el quince', hint: 'No lo perdés. Puede caerle mal.', out: [{ w: 65, fx: {}, text: '{j} sigue en el quince.' }, { w: 35, fx: { own: { sour: true } }, text: '{j} se quedó con las ganas: quiere irse.' }] } ] },
    { id: 'siete-mio', title: 'Prefiere el seven', sport: 'rugby', who: 'titular', follow: true, text: '{j} quiere jugar en tu seven y dejar el quince.', options: [
        { label: 'Pasarlo al seven', hint: 'Tu seven mejora. No lo tenés para el quince.', out: one({ siete: 'mio' }, '{j} pasó al plantel de seven.') },
        { label: 'Que siga en el quince', hint: 'No lo perdés. Puede caerle mal.', out: [{ w: 65, fx: {}, text: '{j} sigue en el quince.' }, { w: 35, fx: { own: { sour: true } }, text: '{j} se quedó con las ganas: quiere irse.' }] } ] },
    { id: 'rifa', title: 'La rifa del club', text: 'La subcomisión propone una peña con rifa. Hay que poner al plantel a vender números.', options: [
        { label: 'Hacer la peña', hint: 'Entra plata, el plantel duerme poco.', out: one({ money: 1.1, energy: -8, fans: 3 }, 'Se llenó el quincho.') },
        { label: 'Dejarla para fin de año', hint: 'El plantel descansa. No entra nada.', out: one({ energy: 6 }, 'El plantel se fue a dormir temprano.') } ] },
    { id: 'gimnasio', title: 'Pretemporada en la arena', text: 'El cuerpo técnico pide dos turnos en los médanos esta semana.', options: [
        { label: 'Doble turno', hint: 'Más entrenamiento, menos piernas.', out: one({ points: 8, energy: -14 }, 'Terminaron de rodillas, pero sirvió.') },
        { label: 'Semana liviana', hint: 'Piernas frescas, nada nuevo.', out: one({ energy: 12 }, 'Llegan enteros al fin de semana.') } ] },
    { id: 'juvenil-examen', title: 'Rinde el sábado', who: 'juvenil', text: '{j} tiene un final importante y pide faltar a los entrenamientos.', options: [
        { label: 'Que estudie', hint: 'Vuelve con descanso. La gente lo valora. No entrena.', out: one({ points: -2, fans: 2, own: { energy: 20 } }, '{j} aprobó y volvió con otra cara.') },
        { label: 'Que entrene igual', hint: 'Puede mejorar o puede quemarse.', out: [{ w: 60, fx: { own: { skills: 1 } }, text: '{j} entrenó y además aprobó.' }, { w: 40, fx: { own: { energy: -25 } }, text: '{j} no aprobó y llega sin piernas.' }] } ] },
    { id: 'beca', title: 'Una academia pregunta', who: 'juvenil', text: 'Una academia quiere llevarse un mes a {j} para que entrene con ellos.', options: [
        { label: 'Darle permiso', hint: 'Sube su techo, vuelve sin piernas.', out: one({ own: { pot: 2, energy: -30 } }, '{j} volvió con otra idea del juego.') },
        { label: 'Que se quede', hint: 'Seguís contando con sus piernas. Su techo no cambia.', out: one({ own: { energy: 10 } }, '{j} lo entendió.') } ] },
    { id: 'molestia', title: 'Una molestia', who: 'titular', text: '{j} siente un tirón y dice que puede jugar.', options: [
        { label: 'Parar una fecha', hint: 'Se pierde la próxima y listo.', out: one({ own: { inj: 1 } }, '{j} mira la próxima desde afuera.') },
        { label: 'Confiar en lo que dice', hint: 'Puede ser nada o puede romperse.', out: [{ w: 65, fx: {}, text: 'No era nada. {j} entrena con normalidad.' }, { w: 35, fx: { own: { inj: 4 } }, text: '{j} se desgarró: cuatro fechas afuera.' }] } ] },
    { id: 'entradas', title: 'El precio de la entrada', text: 'Tesorería quiere aumentar la entrada para el próximo de local.', options: [
        { label: 'Aumentarla', hint: 'Entra plata, la gente protesta.', out: one({ money: 1.2, fans: -9 }, 'Hubo caja y hubo silbidos.') },
        { label: 'Socios gratis', hint: 'Se pierde algo de caja, la gente vuelve.', out: one({ money: -0.6, fans: 10 }, 'Volvieron familias que hacía años no venían.') },
        { label: 'Dejarla como está', hint: 'Nadie protesta. Tesorería lo anota.', out: one({ trust: -2 }, 'Todo siguió igual.') } ] },
    { id: 'escuelita', title: 'La escuelita del barrio', text: 'La escuela de al lado pide usar la cancha los miércoles.', options: [
        { label: 'Prestarla', hint: 'Menos entrenamiento, más hinchas.', out: one({ points: -3, fans: 8 }, 'Se anotaron cuarenta chicos.') },
        { label: 'Alquilársela', hint: 'Entra algo de plata, el barrio lo comenta.', out: one({ money: 0.6, fans: -2 }, 'Pagan por mes.') } ] },
    { id: 'veterano', title: 'Charla en el vestuario', who: 'veterano', text: '{j} quiere hablarle al plantel antes del próximo partido.', options: [
        { label: 'Darle la palabra', hint: 'Suele servir. Alguna vez cae mal.', out: [{ w: 75, fx: { energy: 8, points: 2 }, text: 'Después de {j} no hizo falta decir nada más.' }, { w: 25, fx: { energy: -5 }, text: 'La charla de {j} terminó en discusión.' }] },
        { label: 'Que hable en la cancha', hint: 'No cambia nada.', out: one({}, '{j} asintió y se fue a vendar.') } ] },
    { id: 'lluvia', title: 'La cancha está pesada', text: 'Llovió toda la semana. El canchero avisa que si entrenan ahí, la arruinan.', options: [
        { label: 'Entrenar igual', hint: 'Sumás puntos y pagás el arreglo.', out: one({ points: 5, money: -0.7 }, 'Quedó un barrial. Hubo que arreglarla.') },
        { label: 'Video y pizarrón', hint: 'Suman poco, descansan.', out: one({ points: 2, energy: 5 }, 'Dos horas de video y a casa.') } ] },
    { id: 'amistoso', title: 'Un amistoso pago', text: 'Una localidad vecina paga por un amistoso entre semana en sus fiestas.', options: [
        { label: 'Ir con los titulares', hint: 'Buena paga, piernas gastadas.', out: one({ money: 1.5, energy: -16, fans: 2 }, 'Hubo asado, foto y viaje largo.') },
        { label: 'Agradecer y no ir', hint: 'El plantel se guarda. No entra nada.', out: one({ energy: 4 }, 'Quedaron en hablar el año que viene.') } ] },

    /* ---------- vida de club ---------- */
    { id: 'colectivo', title: 'El viaje largo', text: 'La próxima salida es lejos. Se puede viajar en colectivo toda la noche o dormir en un hotel.', options: [
        { label: 'Hotel la noche anterior', hint: 'Se paga, pero llegan enteros.', out: one({ money: -0.8, energy: 12 }, 'Durmieron ocho horas.') },
        { label: 'Colectivo y mate', hint: 'No cuesta plata. Cuesta piernas.', out: one({ energy: -10 }, 'Bajaron doblados del colectivo.') } ] },
    { id: 'luces', title: 'Se quemó media torre de luz', text: 'Sin luz no hay entrenamiento de noche, y casi todos trabajan de día.', options: [
        { label: 'Arreglarla ya', hint: 'Sale caro y no se pierde nada.', out: one({ money: -1, trust: 2 }, 'El jueves se entrenó con luz.') },
        { label: 'Entrenar con media cancha', hint: 'Gratis, pero se entrena peor.', out: one({ points: -6 }, 'Se chocaron en la oscuridad toda la semana.') } ] },
    { id: 'camiseta', title: 'La camiseta alternativa', text: 'El proveedor ofrece una edición especial. Hay que pagarla por adelantado.', options: [
        { label: 'Encargarla', hint: 'Ponés plata. Puede volver con ganancia o quedar en el depósito.', out: [{ w: 65, fx: { money: 1.3, fans: 4 }, text: 'Se agotó en dos partidos.' }, { w: 35, fx: { money: -1.1, fans: -2 }, text: 'Quedaron tres cajas sin abrir.' }] },
        { label: 'Seguir con la de siempre', hint: 'Sin riesgo y sin ganancia.', out: one({ fans: 1 }, 'La de siempre también gusta.') } ] },
    { id: 'capitania', title: 'Quién lleva la cinta', who: 'titular', text: '{j} pide ser capitán. En el vestuario hay opiniones.', options: [
        { label: 'Darle la cinta', hint: 'Puede hacerle bien o puede partir al grupo.', out: [{ w: 65, fx: { energy: 5, own: { skills: 1 } }, text: '{j} creció con la cinta.' }, { w: 35, fx: { energy: -8 }, text: 'Medio plantel no le habla a {j}.' }] },
        { label: 'Que siga el de siempre', hint: 'El grupo queda tranquilo. {j} se queda con la espina.', out: one({ own: { energy: -12 } }, '{j} dijo que lo entiende.') } ] },
    { id: 'mejora', title: 'Quiere hablar del contrato', who: 'titular', text: '{j} vio lo que cobran en otros lados y pide una mejora.', options: [
        { label: 'Mejorarle el contrato', hint: 'Pagás ahora y suma un año.', out: one({ money: -1.3, own: { years: 1 } }, '{j} firmó con la lapicera del utilero.') },
        { label: 'Prometérselo para el año que viene', hint: 'Hoy no pagás. Te lo va a recordar.', out: one({ later: { id: 'mejora-cobro', in: 1 } }, '{j} te dio la mano. Contaba con eso.') },
        { label: 'Decirle que no', hint: 'Gratis. Puede quedar con ganas de irse.', out: [{ w: 50, fx: {}, text: '{j} se fue a entrenar.' }, { w: 50, fx: { own: { sour: true } }, text: '{j} empezó a escuchar ofertas.' }] } ] },
    { id: 'mejora-cobro', title: 'La promesa', who: 'titular', follow: true, text: 'El año pasado le prometiste una mejora a {j}. Vino a buscarla.', options: [
        { label: 'Cumplir', hint: 'Pagás más que antes y suma dos años.', out: one({ money: -1.8, fans: 3, own: { years: 2 } }, '{j} contó en el vestuario que cumpliste.') },
        { label: 'Decirle que no hay plata', hint: 'No pagás. Se entera todo el plantel.', out: one({ energy: -6, fans: -4, own: { sour: true } }, '{j} no volvió a saludar.') } ] },
    { id: 'se-va-joven', title: 'Lo quieren afuera', who: 'juvenil', text: 'Un club más grande pregunta por {j}. Ofrece poco, pero le asegura minutos.', options: [
        { label: 'Que haga su camino', hint: 'Entra plata. Se va, y puede volver como rival.', out: one({ money: 2.2, own: { leave: true }, later: { id: 'vuelve', in: 2 } }, '{j} vació el casillero y te dio un abrazo.') },
        { label: 'Convencer a la familia', hint: 'Cuesta plata. Se queda dos años más.', out: one({ money: -1.1, own: { years: 2, pot: 1 } }, '{j} se queda. La madre trajo una torta.') } ] },
    { id: 'vuelve', title: 'Quiere volver', who: 'ex', follow: true, text: '{j} salió de tus juveniles y hoy juega en {r}. Dice que por el club se bajaría el sueldo.', options: [
        { label: 'Traer de vuelta', hint: 'Pagás el pase. Llega con más nivel.', out: one({ money: -3.2, fans: 8, back: true }, '{j} entró a la cancha y saludó a cada uno del kiosco.') },
        { label: 'Ya pasó su momento', hint: 'No gastás. La gente lo quería de vuelta.', out: one({ fans: -5 }, '{j} sigue en {r}. Se van a ver en la cancha.') } ] },
    { id: 'prestamo', title: 'El banco ofrece un préstamo', text: 'El gerente es socio del club. Plata hoy, y el año que viene se devuelve con intereses.', options: [
        { label: 'Firmar el préstamo', hint: 'Entra mucha plata. El año que viene hay que devolver más.', out: one({ money: 6, later: { id: 'cuota', in: 1 } }, 'La plata entró el lunes.') },
        { label: 'Vivir con lo que hay', hint: 'Sin deuda y sin plata extra.', out: one({ trust: 3 }, 'La dirigencia respiró.') } ] },
    { id: 'cuota', title: 'Llegó la cuota', follow: true, text: 'El banco manda la carta: vence el préstamo del año pasado.', options: [
        { label: 'Pagar todo', hint: 'Cuesta más de lo que entró. Se termina ahí.', out: one({ money: -7.5, trust: 6 }, 'El gerente mandó una botella.') },
        { label: 'Pagar la mitad y refinanciar', hint: 'Cuesta menos hoy. Queda otra cuota para el año que viene.', out: one({ money: -4, later: { id: 'cuota-final', in: 1 } }, 'Un año más de cuotas.') },
        { label: 'Entregar la concesión del bufet', hint: 'No pagás plata. Pagás con la gente y con la dirigencia.', out: one({ fans: -18, trust: -18, energy: -5 }, 'El bufet cambió de dueño y de precios.') } ] },
    { id: 'cuota-final', title: 'La última cuota', follow: true, text: 'Falta la segunda mitad del préstamo.', options: [
        { label: 'Pagarla', hint: 'Cuesta plata y se termina.', out: one({ money: -4.6, trust: 5 }, 'Colgaron el recibo en la secretaría.') },
        { label: 'Pagar con el alquiler de la cancha', hint: 'No pagás plata. Entrenás poco y la gente se queja.', out: one({ points: -14, fans: -12, trust: -8 }, 'Tres noches por semana, la cancha es de otros.') } ] },
    { id: 'documental', title: 'Quieren filmar un documental', text: 'Una productora pide meter cámaras en el vestuario toda la temporada.', options: [
        { label: 'Abrirles la puerta', hint: 'Pagan algo ahora. El plantel pierde calma. Se estrena el año que viene.', out: one({ money: 0.8, energy: -8, later: { id: 'estreno', in: 1 } }, 'Hay una cámara hasta en las duchas.') },
        { label: 'El vestuario no se filma', hint: 'No entra plata. El plantel te lo agradece.', out: one({ energy: 7 }, 'Se quedaron filmando el estacionamiento.') } ] },
    { id: 'estreno', title: 'Se estrena el documental', follow: true, text: 'La productora pregunta si dejás la charla del descanso, la de los gritos.', options: [
        { label: 'Que salga todo', hint: 'Puede gustar mucho o quedar muy mal.', out: [{ w: 60, fx: { money: 2, fans: 12 }, text: 'Lo vio medio país. Se asociaron cientos.' }, { w: 40, fx: { fans: -8, energy: -10 }, text: 'Los gritos fueron tapa. El plantel quedó mal.' }] },
        { label: 'Cortar esa parte', hint: 'Sin riesgo. Pagan menos.', out: one({ money: 0.7, fans: 3 }, 'Quedó lindo y un poco aburrido.') } ] },
    { id: 'profe-veterano', title: 'Pensando en el después', who: 'veterano', text: '{j} pregunta si puede empezar a entrenar a los más chicos.', options: [
        { label: 'Que empiece ya', hint: 'Llega con menos piernas a los partidos. Deja algo armado para el año que viene.', out: one({ own: { energy: -18 }, later: { id: 'camada', in: 1 } }, '{j} tiene veinte chicos corriendo atrás.') },
        { label: 'Primero, terminar de jugar', hint: 'Seguís contando con sus piernas. La idea se enfría.', out: one({ own: { energy: 8 } }, '{j} guardó el silbato.') } ] },
    { id: 'camada', title: 'La camada del profe', follow: true, text: 'Los chicos que empezó a entrenar tu veterano el año pasado piden viajar a su primer torneo.', options: [
        { label: 'Pagarles el viaje', hint: 'Cuesta plata. Suman todos.', out: one({ money: -0.9, points: 14, fans: 5 }, 'Volvieron con una medalla y sin voz.') },
        { label: 'Que hagan una venta de empanadas', hint: 'Gratis. Van la mitad.', out: one({ points: 5 }, 'Vendieron doscientas docenas.') } ] },
    { id: 'noche', title: 'Una foto en la madrugada', who: 'titular', text: 'Circula una foto de {j} en un boliche, dos noches antes del partido.', options: [
        { label: 'Dejarlo afuera una fecha', hint: 'Lo perdés un partido. El grupo toma nota.', out: one({ trust: 4, points: 2, own: { inj: 1 } }, '{j} pidió disculpas en el vestuario.') },
        { label: 'Hablarlo en privado', hint: 'Juega. La dirigencia no queda conforme.', out: one({ trust: -6, own: { energy: -8 } }, '{j} prometió que no se repite.') } ] },
    { id: 'mufa', title: 'La racha pesa', when: 'mal', text: 'Hace varios partidos que no se gana. Los referentes piden una comida, sin cuerpo técnico.', options: [
        { label: 'Pagar la comida', hint: 'Cuesta plata. Suele destrabar algo.', out: [{ w: 75, fx: { money: -0.5, energy: 14 }, text: 'Volvieron cantando.' }, { w: 25, fx: { money: -0.5, energy: -6 }, text: 'Se dijeron cosas que no se arreglan con un asado.' }] },
        { label: 'Doble turno', hint: 'Más trabajo, menos piernas.', out: one({ points: 9, energy: -12 }, 'Nadie habló en toda la semana.') } ] },
    { id: 'banderazo', title: 'Banderazo', when: 'bien', text: 'El equipo viene ganando y la gente quiere copar el entrenamiento.', options: [
        { label: 'Abrir las puertas', hint: 'La gente feliz, el entrenamiento perdido.', out: one({ fans: 9, points: -4 }, 'Hubo bombos hasta las once.') },
        { label: 'Entrenar a puertas cerradas', hint: 'Entrenás bien. La gente se ofende un poco.', out: one({ points: 5, fans: -4 }, 'Los bombos sonaron del otro lado del portón.') } ] },
    { id: 'colecta', title: 'La caja está vacía', when: 'deuda', text: 'El club debe plata. Los socios proponen una colecta; la dirigencia, un crédito de proveedores.', options: [
        { label: 'Aceptar la colecta', hint: 'Entra plata. La gente siente que pone siempre la misma.', out: one({ money: 2.2, fans: -10 }, 'Juntaron en tres días.') },
        { label: 'Que esperen los proveedores', hint: 'Entra menos. La dirigencia pierde paciencia.', out: one({ money: 1.2, trust: -8 }, 'El de las vendas ya no fía.') } ] },
    { id: 'clasico-previa', title: 'Semana de clásico', when: 'clasico', text: 'Se viene {r}. En el barrio no se habla de otra cosa.', options: [
        { label: 'Concentrar dos noches', hint: 'Cuesta plata. Llegan enteros.', out: one({ money: -0.9, energy: 14 }, 'Dos noches de truco y a dormir.') },
        { label: 'Caravana con la gente', hint: 'La gente enloquece. Las piernas lo sienten.', out: one({ fans: 9, energy: -9 }, 'Fueron cinco cuadras de bocinas.') } ] },
    { id: 'clasico-apuesta', title: 'La apuesta del presidente', when: 'clasico', text: 'El presidente de {r} propone que el club que quede abajo este año pague el asado de los dos planteles.', options: [
        { label: 'Aceptar', hint: 'No cuesta nada hoy. El año que viene alguien paga.', out: one({ fans: 5, later: { id: 'clasico-asado', in: 1 } }, 'Se dieron la mano delante de todos.') },
        { label: 'No entrar en esa', hint: 'Sin riesgo. La gente esperaba otra cosa.', out: one({ fans: -4 }, 'Lo tomaron como un punto para ellos.') } ] },
    { id: 'clasico-asado', title: 'El asado del clásico', follow: true, text: 'Llegó la hora del asado con {r}. Nadie se pone de acuerdo sobre quién lo debía.', options: [
        { label: 'Pagarlo y quedar como señores', hint: 'Cuesta plata. La gente lo cuenta con orgullo.', out: one({ money: -1, fans: 8, trust: 2 }, 'Terminaron cantando los dos planteles.') },
        { label: 'Que lo paguen ellos', hint: 'Gratis. El próximo clásico va a ser más áspero.', out: one({ fans: 2, energy: -5 }, 'Hubo asado y hubo discusión.') } ] },
    { id: 'pantalla', title: 'Una pantalla para la cancha', text: 'Un comercio ofrece una pantalla gigante usada. Pide que el club se haga cargo del traslado.', options: [
        { label: 'Traerla', hint: 'Cuesta plata. Puede no prender.', out: [{ w: 70, fx: { money: -0.9, fans: 10 }, text: 'Se vieron las repeticiones por primera vez.' }, { w: 30, fx: { money: -0.9, fans: -3 }, text: 'Prendió un partido y nunca más.' }] },
        { label: 'Seguir con el cartel de chapa', hint: 'No gastás. Nada cambia.', out: one({}, 'El cartel sigue siendo a mano.') } ] },
    { id: 'nutricion', title: 'La heladera del vestuario', text: 'La nutricionista quiere cambiar las facturas del jueves por fruta y yogur.', options: [
        { label: 'Hacerle caso', hint: 'Cuesta algo de plata. Más piernas.', out: one({ money: -0.4, energy: 9 }, 'Protestaron dos semanas y después pidieron más.') },
        { label: 'Las facturas no se tocan', hint: 'Gratis. El plantel contento, las piernas no tanto.', out: one({ energy: -4, fans: 1 }, 'La nutricionista se comió una.') } ] },

    /* ---------- rugby ---------- */
    { id: 'r-golpe', title: 'Un golpe en la cabeza', sport: 'rugby', who: 'titular', text: '{j} salió con la vista perdida del último tackle y dice que está bien.', options: [
        { label: 'Seguir el protocolo', hint: 'Dos fechas afuera, sin discusión.', out: one({ trust: 2, own: { inj: 2 } }, '{j} descansa. Es lo que corresponde.') },
        { label: 'No avisarle al médico', hint: 'Juega. Si hay conmoción, se paga caro y por mucho tiempo.', out: [{ w: 30, fx: { own: { energy: -15 } }, text: '{j} jugó con dolor de cabeza. Esta vez no pasó a mayores.' }, { w: 70, fx: { fans: -12, trust: -20, own: { inj: 8, pot: -4, energy: -30 } }, text: '{j} tuvo una conmoción. Ocho fechas afuera, y ya no es igual.' }] } ] },
    { id: 'r-scrum', title: 'La máquina de scrum', sport: 'rugby', text: 'La máquina tiene treinta años y el pack se queja. Hay una usada a buen precio.', options: [
        { label: 'Comprarla', hint: 'Cuesta plata. Los forwards entrenan mejor.', out: one({ money: -1.2, points: 14 }, 'El pack empujó hasta que se hizo de noche.') },
        { label: 'Soldar la vieja', hint: 'Gratis. Puede ceder.', out: [{ w: 60, fx: { points: 4 }, text: 'Aguantó. Crujió, pero aguantó.' }, { w: 40, fx: { energy: -9 }, text: 'Cedió en pleno empuje. Quedaron todos golpeados.' }] } ] },
    { id: 'r-tercer-tiempo', title: 'El tercer tiempo', sport: 'rugby', text: 'El rival se queda sin micro y propone alargar el tercer tiempo.', options: [
        { label: 'Que se queden a comer', hint: 'Cuesta plata y sueño. Queda la amistad.', out: one({ money: -0.4, energy: -5, fans: 7 }, 'Cantaron hasta que llegó el micro.') },
        { label: 'Una gaseosa y a casa', hint: 'El plantel descansa. Queda feo.', out: one({ energy: 5, fans: -4 }, 'Se fueron en silencio.') } ] },
    { id: 'r-pateador', title: 'El pie que falta', sport: 'rugby', text: 'Un ex pateador del seleccionado ofrece una semana de práctica a los palos.', options: [
        { label: 'Contratarlo', hint: 'Cuesta plata. Suman puntos de entrenamiento.', out: one({ money: -0.9, points: 11 }, 'Patearon hasta con la luz del celular.') },
        { label: 'Practicar por su cuenta', hint: 'Gratis. Mejoran poco.', out: one({ points: 3 }, 'Metieron siete de veinte.') } ] },
    { id: 'r-primera-linea', title: 'Falta un pilar', sport: 'rugby', text: 'La primera línea está justa. Un entrenador propone correr a un tercera línea a pilar.', options: [
        { label: 'Probar toda la semana', hint: 'Se aprende algo. Cuesta el cuello de varios.', out: one({ points: 7, energy: -10 }, 'Aprendió a los golpes, pero aprendió.') },
        { label: 'Cada uno en su puesto', hint: 'Nadie se gasta. Nadie aprende.', out: one({ energy: 4 }, 'El pilar suplente respiró.') } ] },
    { id: 'r-line', title: 'Nos leen el line', sport: 'rugby', text: 'Los últimos rivales robaron varios lines. Hay que cambiar las señas.', options: [
        { label: 'Rehacer todo el código', hint: 'Una semana de cabeza. Llegan cansados.', out: one({ points: 8, energy: -7 }, 'Ahora los números significan otra cosa.') },
        { label: 'Cambiar dos señas', hint: 'Rápido. Alcanza a medias.', out: one({ points: 3 }, 'Dos señas nuevas y a otra cosa.') } ] },
    { id: 'r-tarjeta', title: 'Citación al tribunal', sport: 'rugby', who: 'titular', text: 'Citan a {j} por un tackle alto. Se puede apelar.', options: [
        { label: 'Aceptar la sanción', hint: 'Dos fechas afuera y se termina.', out: one({ own: { inj: 2, ban: true } }, '{j} cumple y vuelve.') },
        { label: 'Apelar con abogado', hint: 'Cuesta plata. Puede salir peor.', out: [{ w: 50, fx: { money: -0.7 }, text: 'Le levantaron la sanción a {j}.' }, { w: 50, fx: { money: -0.7, trust: -4, own: { inj: 4, ban: true } }, text: 'El tribunal duplicó la sanción de {j}.' }] } ] },
    { id: 'r-seven', title: 'Invitación a un seven', sport: 'rugby', who: 'juvenil', text: 'Invitan a {j} a jugar un seven de verano con premios.', options: [
        { label: 'Que vaya', hint: 'Puede volver con más juego o con un golpe.', out: [{ w: 70, fx: { own: { skills: 1, energy: -18 } }, text: '{j} volvió con dos tries en el bolso.' }, { w: 30, fx: { own: { inj: 3 } }, text: '{j} se torció el tobillo en el último partido.' }] },
        { label: 'Que descanse', hint: 'Llega con piernas. Pierde la experiencia.', out: one({ own: { energy: 15 } }, '{j} lo miró por televisión.') } ] },
    { id: 'r-division-menor', title: 'La intermedia pide refuerzos', sport: 'rugby', text: 'La intermedia pelea su torneo y pide tres jugadores de primera.', options: [
        { label: 'Prestarlos', hint: 'La gente del club lo valora. Gastan piernas.', out: one({ fans: 6, energy: -8 }, 'Ganaron con lo justo y festejaron todos juntos.') },
        { label: 'Primero la primera', hint: 'Cuidás al plantel. En el club cae mal.', out: one({ energy: 5, fans: -5 }, 'La intermedia perdió por un penal.') } ] },

    /* ---------- hockey ---------- */
    { id: 'h-corto', title: 'La jugada del córner corto', sport: 'hockey', text: 'Se desperdician demasiados cortos. Un especialista en arrastrada ofrece una semana.', options: [
        { label: 'Contratarlo', hint: 'Cuesta plata. Suman puntos de entrenamiento.', out: one({ money: -0.9, points: 11 }, 'Trescientas arrastradas por día.') },
        { label: 'Repetir la de siempre', hint: 'Gratis. Mejoran poco.', out: one({ points: 3 }, 'La de siempre, un poco más rápida.') } ] },
    { id: 'h-agua', title: 'El riego de la cancha', sport: 'hockey', text: 'La bomba de riego pierde presión y la bocha pica. Cambiarla es caro.', options: [
        { label: 'Cambiar la bomba', hint: 'Cuesta plata. Se entrena como corresponde.', out: one({ money: -1.2, points: 10, fans: 2 }, 'La bocha volvió a correr.') },
        { label: 'Entrenar en seco', hint: 'Gratis. Más raspones y menos piernas.', out: one({ energy: -11 }, 'Terminaron con las rodillas peladas.') } ] },
    { id: 'h-arco', title: 'El equipo del arco', sport: 'hockey', text: 'Las guardas del arco están rotas y los pads ya no protegen.', options: [
        { label: 'Comprar un equipo nuevo', hint: 'Cuesta plata. El arco queda tranquilo.', out: one({ money: -0.8, points: 5, trust: 2 }, 'Estreno de guardas y arco en cero en la práctica.') },
        { label: 'Encintar y seguir', hint: 'Gratis. Un bochazo puede doler.', out: [{ w: 60, fx: {}, text: 'La cinta aguantó.' }, { w: 40, fx: { energy: -8, fans: -2 }, text: 'Se cortó una guarda en plena práctica. Se suspendió todo.' }] } ] },
    { id: 'h-palos', title: 'Palos nuevos', sport: 'hockey', text: 'Una marca ofrece palos de carbono si el plantel posa para sus fotos.', options: [
        { label: 'Hacer las fotos', hint: 'Pagan y dejan palos. Se pierde un entrenamiento.', out: one({ money: 0.9, points: -4, fans: 3 }, 'Salieron todos serios, como pidió el fotógrafo.') },
        { label: 'Cada quien con su palo', hint: 'Se entrena normal. No entra nada.', out: one({ points: 3 }, 'Nadie quería cambiar de palo.') } ] },
    { id: 'h-indoor', title: 'Torneo de salón', sport: 'hockey', who: 'juvenil', text: 'Invitan a {j} a un torneo de hockey pista en el receso.', options: [
        { label: 'Que vaya', hint: 'Puede volver con más manos o con un golpe.', out: [{ w: 70, fx: { own: { skills: 1, energy: -18 } }, text: '{j} volvió con otro control.' }, { w: 30, fx: { own: { inj: 3 } }, text: '{j} recibió un bochazo en la mano.' }] },
        { label: 'Que descanse', hint: 'Llega con piernas. Pierde la experiencia.', out: one({ own: { energy: 15 } }, '{j} lo siguió por el celular.') } ] },
    { id: 'h-video', title: 'El video de los cortos', sport: 'hockey', text: 'Analista nueva: propone filmar cada córner corto en contra y corregir a la barrera.', options: [
        { label: 'Una semana de video', hint: 'Se aprende. La cabeza se cansa.', out: one({ points: 8, energy: -6 }, 'La barrera salió medio segundo antes.') },
        { label: 'Solo los goles en contra', hint: 'Rápido. Alcanza a medias.', out: one({ points: 3, energy: 2 }, 'Veinte minutos y a la cancha.') } ] },
    { id: 'h-tarjeta', title: 'Informe de la jueza', sport: 'hockey', who: 'titular', text: 'La jueza informó a {j} por protestar. Se puede hacer un descargo.', options: [
        { label: 'Aceptar la fecha', hint: 'Una fecha afuera y se termina.', out: one({ own: { inj: 1, ban: true } }, '{j} alcanza las bochas desde afuera.') },
        { label: 'Presentar el descargo', hint: 'Cuesta plata. Puede salir peor.', out: [{ w: 50, fx: { money: -0.5 }, text: 'El tribunal archivó el informe de {j}.' }, { w: 50, fx: { money: -0.5, trust: -4, own: { inj: 3, ban: true } }, text: 'Le sumaron dos fechas a {j}.' }] } ] },
    { id: 'h-doble', title: 'Doble fecha', sport: 'hockey', text: 'La asociación ofrece adelantar un partido y cobrar la organización de la doble fecha.', options: [
        { label: 'Organizarla', hint: 'Entra plata. Las piernas lo pagan.', out: one({ money: 1.3, energy: -14, fans: 3 }, 'Tribuna llena y piernas vacías.') },
        { label: 'Un partido por vez', hint: 'El plantel se guarda. No entra nada.', out: one({ energy: 5 }, 'La organizó otro club.') } ] },
    { id: 'h-mixto', title: 'La cancha a la noche', sport: 'hockey', text: 'Los mayores de cuarenta quieren la cancha los jueves. Pagan, pero es tu horario.', options: [
        { label: 'Cederla', hint: 'Entra plata. Entrenás menos.', out: one({ money: 1, points: -6, fans: 3 }, 'Los jueves hay risas y tirones.') },
        { label: 'El jueves es de la primera', hint: 'Entrenás bien. Los socios protestan.', out: one({ points: 5, fans: -4 }, 'Se fueron a jugar a otro club.') } ] },
    ...HISTORIAS, ...PRENSA,
];

export const chances = (o: Option) => { const t = o.out.reduce((v, q) => v + q.w, 0); return o.out.map((q) => Math.round((q.w / t) * 100)); };
/** Los créditos de un efecto, con lo que mueve la división. */
export const cashOf = (fx: Effect, purse: number) => Math.round((purse * (fx.money ?? 0)) / 5) * 5;
/** Lo más que puede costar una opción. */
export const costOf = (o: Option, purse: number) => Math.max(0, ...o.out.map((q) => -cashOf(q.fx, purse)));

/** Lo que mueve un desenlace, en palabras: es lo mismo que aplica el motor. */
export function effectText(fx: Effect, purse: number): string {
    const l: string[] = [], n = (v: number | undefined, what: string) => { if (v) l.push(`${v > 0 ? '+' : '−'}${Math.abs(v)} ${what}`); }, o = fx.own;
    n(cashOf(fx, purse), 'créditos'); n(fx.points, 'de entrenamiento'); n(fx.energy, 'de energía al plantel'); n(fx.fans, 'de hinchada'); n(fx.trust, 'de confianza');
    if (fx.siete) l.push('se va al seven');
    if (o) {
        n(o.skills, 'en todo'); n(o.pot, 'de techo'); n(o.energy, 'de su energía');
        if (o.inj) l.push(`${o.inj} ${o.inj === 1 ? 'fecha' : 'fechas'} ${o.ban ? 'de suspensión' : 'afuera'}`);
        if (o.heal) l.push(o.heal > 5 ? 'puede jugar la próxima' : `vuelve ${o.heal} ${o.heal === 1 ? 'fecha' : 'fechas'} antes`);
        if (o.years) l.push(`${o.years} ${o.years === 1 ? 'año' : 'años'} más de contrato`);
        if (o.sour) l.push('queda con ganas de irse');
        if (o.leave || o.chau) l.push('deja el club');
        if (o.chau) l.push('recomienda a un amigo');
        if (o.fin) l.push('se va a fin de año');
    }
    if (fx.back) l.push('vuelve al plantel');
    if (fx.promesa) l.push('se cobra en el próximo partido');
    if (fx.later) l.push(fx.later.days ? 'sigue en unas fechas' : 'sigue otra temporada');
    return l.join(' · ') || 'sin cambios';
}

/* ---------- cuál toca ---------- */
/** Algo que quedó abierto: aparece en la temporada `at`. */
export interface Thread { id: string; at: number; /** Desde qué fecha de esa temporada. */ day?: number; pid?: string; club?: string }
export interface Scene {
    sport: Sport; season: number; day: number; squad: Player[]; /** Los que están a préstamo: no son del club, así que nadie decide por ellos. */ ajenos?: string[]; starters: number; /** Los que se fueron. */ ex: { id: string; club: string }[];
    /** Las de esta temporada y las últimas que salieron: no se repiten. */ seen: string[]; when: When[]; threads: Thread[]; /** El clásico, si es el próximo rival. */ derby?: string;
}
export interface Ask { id: string; pid?: string; club?: string }
/** Afuera por una lesión: ni suspendido ni con su selección. */
const hurt = (p: Player) => p.inj > 0 && !p.ban && !p.sel;
/** Ya le toca. */
export const ripeNow = (t: Thread, s: Pick<Scene, 'season' | 'day'>) => t.at < s.season || (t.at === s.season && (t.day ?? 0) <= s.day);
/** Una consecuencia pendiente sigue en pie si está la persona de la que habla. */
export function alive(t: Thread, s: Pick<Scene, 'squad' | 'ex'>): boolean {
    const d = DILEMMAS.find((q) => q.id === t.id);
    if (!d) return false;
    if (d.who === 'lesionado') return s.squad.some((p) => p.id === t.pid && hurt(p));
    return !d.who || (d.who === 'ex' ? s.ex : s.squad).some((p) => p.id === t.pid);
}
/** Una decisión para esta fecha: primero lo que quedó abierto, después una nueva. */
export function drawDilemma(rng: Rng, s: Scene): Ask | null {
    const due = s.threads.find((t) => ripeNow(t, s) && alive(t, s));
    if (due) return { id: due.id, ...(due.pid ? { pid: due.pid } : {}), ...(due.club ? { club: due.club } : {}) };
    const cast = (w: Who) => (w === 'ex' ? [] : w === 'lesionado' ? s.squad.filter((p) => hurt(p) && p.inj >= 3) : s.squad.filter((p, i) => !p.inj && !s.ajenos?.includes(p.id) && (w === 'juvenil' ? p.age <= 21 : w === 'veterano' ? p.age >= 31 : i < s.starters)));
    const ok = DILEMMAS.filter((d) => !d.follow && d.by !== 'prensa' && !s.seen.includes(d.id) && (!d.sport || d.sport === s.sport) && (!d.when || s.when.includes(d.when)) && (!d.who || cast(d.who).length));
    if (!ok.length) return null;
    // Lo que depende del momento pesa más: si no, el clásico casi nunca llega a tiempo.
    const d = rng.weighted(ok, (q) => (q.when || q.who === 'lesionado' ? 5 : q.by ? 2 : 1));
    return { id: d.id, ...(d.who ? { pid: rng.pick(cast(d.who)).id } : {}), ...(d.when === 'clasico' && s.derby ? { club: s.derby } : {}) };
}
