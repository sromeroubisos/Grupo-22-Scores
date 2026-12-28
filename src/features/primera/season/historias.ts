/*
 * Las historias que siguen en la misma temporada: una lesión larga, el llamado de un representante, las charlas con
 * el entrenador. Son decisiones como las otras, con alguien que habla y, casi siempre, con algo que vuelve unas
 * fechas después.
 */
import type { Dilemma, Effect, Option } from './decisions.ts';

const one = (fx: Effect, text: string): Option['out'] => [{ w: 1, fx, text }];

export const HISTORIAS: Dilemma[] = [
    { id: 'les-larga', title: 'El parte médico', by: 'medico', who: 'lesionado', text: '{j} tiene para varias fechas. Hay que decidir cómo se recupera.', options: [
        { label: 'Pagar un especialista', hint: 'Cuesta plata. Los plazos se acortan.', out: one({ money: -1.4, own: { heal: 1 }, later: { id: 'les-vuelta', in: 0, days: 1 } }, 'El especialista le armó un plan a {j}.') },
        { label: 'Recuperación en el club', hint: 'No cuesta nada. Respeta los plazos.', out: one({ own: { energy: 10 }, later: { id: 'les-vuelta', in: 0, days: 2 } }, '{j} va todas las mañanas al gimnasio.') } ] },
    { id: 'les-vuelta', title: 'Pide volver antes', by: 'medico', who: 'lesionado', follow: true, text: '{j} dice que ya no le duele y quiere jugar. El médico todavía no firmó el alta.', options: [
        { label: 'Esperar el alta', hint: 'Cumple los plazos y vuelve con piernas.', out: one({ trust: 1, own: { energy: 20 } }, '{j} protestó un rato y después lo entendió.') },
        { label: 'Que vuelva ya', hint: 'Puede jugar la próxima. Si recae, es peor que antes.', out: [{ w: 45, fx: { own: { heal: 9, energy: -10 } }, text: '{j} volvió a entrenar con el resto.' }, { w: 55, fx: { trust: -6, own: { inj: 6, pot: -1 } }, text: '{j} recayó en el primer entrenamiento. Seis fechas más.' }] } ] },
    { id: 'les-animo', title: 'Mirar desde afuera', by: 'entrenador', who: 'lesionado', text: '{j} ve los entrenamientos desde el banco y casi no habla con nadie.', options: [
        { label: 'Sumar su mirada al video', hint: 'Ayuda al cuerpo técnico. No descansa.', out: one({ points: 5, own: { energy: -5 } }, '{j} marcó cosas que nadie había visto.') },
        { label: 'Unos días con la familia', hint: 'Vuelve con otra cabeza. Esta semana no aporta.', out: one({ own: { energy: 25 } }, '{j} volvió con ganas.') } ] },
    { id: 'of-llamado', title: 'Suena el teléfono', by: 'representante', who: 'titular', text: 'El representante de {j} dice que hay un club de afuera interesado. Pregunta si escuchás ofertas.', options: [
        { label: 'Escuchar', hint: 'Puede entrar mucha plata. La cabeza se le va un poco.', out: one({ own: { energy: -5 }, later: { id: 'of-oferta', in: 0, days: 2 } }, 'El representante quedó en mandar los números.') },
        { label: 'Cortar ahí', hint: 'No se negocia. Puede caerle mal.', out: [{ w: 60, fx: {}, text: '{j} dijo que tampoco pensaba irse.' }, { w: 40, fx: { own: { sour: true } }, text: '{j} hubiera querido escuchar la oferta.' }] } ] },
    { id: 'of-oferta', title: 'Llegaron los números', by: 'representante', who: 'titular', follow: true, text: 'La oferta por {j} es buena, y en el vestuario ya se sabe.', options: [
        { label: 'Aceptarla', hint: 'Entra mucha plata. Se va en mitad del torneo.', out: one({ money: 3, fans: -5, own: { leave: true } }, '{j} se despidió uno por uno.') },
        { label: 'Mejorar su contrato', hint: 'Cuesta plata. Se queda más años.', out: one({ money: -1.8, own: { years: 2 } }, '{j} firmó y avisó en el vestuario.') },
        { label: 'Pedirle que termine el año', hint: 'No cuesta nada. No siempre alcanza.', out: [{ w: 50, fx: { fans: 4 }, text: '{j} dio su palabra y se quedó.' }, { w: 50, fx: { own: { sour: true } }, text: '{j} se quedó, pero con la cabeza en otro lado.' }] } ] },
    { id: 'dt-minutos', title: 'Pide pista', by: 'entrenador', who: 'juvenil', text: 'El entrenador ve bien a {j} y propone darle más lugar.', options: [
        { label: 'Darle lugar ya', hint: 'Puede crecer de golpe o sentirlo en las piernas.', out: [{ w: 65, fx: { own: { skills: 1 } }, text: '{j} respondió como si llevara años.' }, { w: 35, fx: { own: { energy: -25 } }, text: 'A {j} le quedó grande la semana.' }] },
        { label: 'Ir de a poco', hint: 'Sin apuro. Mejora su techo, no su presente.', out: one({ own: { pot: 1 } }, '{j} sigue sumando entrenamientos con los grandes.') } ] },
    { id: 'dt-piernas', title: 'Los números del preparador', by: 'entrenador', text: 'El entrenador trae una planilla: el plantel corre menos que hace un mes.', options: [
        { label: 'Bajar la carga', hint: 'Recuperan piernas. Se entrena menos.', out: one({ points: -4, energy: 14 }, 'El jueves hubo pileta y mate.') },
        { label: 'Sostener el ritmo', hint: 'Más entrenamiento, menos piernas.', out: one({ points: 8, energy: -12 }, 'Nadie aflojó, y se notó al otro día.') } ] },
    { id: 'dt-crisis', title: 'Una charla difícil', by: 'entrenador', when: 'mal', text: 'Son varias derrotas seguidas y el entrenador pone el cargo a disposición.', options: [
        { label: 'Darle tu respaldo', hint: 'El plantel se une. La dirigencia no lo comparte.', out: one({ trust: -5, energy: 8, later: { id: 'dt-respaldo', in: 0, days: 3 } }, 'Salió de la oficina y fue directo al vestuario.') },
        { label: 'Pedirle otra idea', hint: 'Semana de trabajo doble. Cuesta piernas.', out: one({ points: 9, energy: -8 }, 'Cambió medio pizarrón en una tarde.') } ] },
    { id: 'dt-respaldo', title: 'No se olvidó', by: 'entrenador', follow: true, text: 'El entrenador recuerda que diste la cara cuando nadie lo hacía. Quiere devolverlo con trabajo.', options: [
        { label: 'Turnos extra con él', hint: 'Mucho entrenamiento. Se pierde algo de piernas.', out: one({ points: 12, energy: -6 }, 'Se quedaron hasta que apagaron la luz.') },
        { label: 'Una comida con el plantel', hint: 'Descansan. No se entrena de más.', out: one({ energy: 10, fans: 1 }, 'Hubo sobremesa larga.') } ] },
    { id: 'dt-oferta', title: 'Vinieron por el entrenador', by: 'entrenador', when: 'bien', text: 'Otro club le ofreció trabajo a tu entrenador. Te lo cuenta antes de contestar.', options: [
        { label: 'Mejorarle el sueldo', hint: 'Cuesta plata. Se queda y redobla el trabajo.', out: one({ money: -1.3, points: 8, trust: 2 }, 'Rompió la carta adelante tuyo.') },
        { label: 'Que decida solo', hint: 'No gastás. Puede irse.', out: [{ w: 60, fx: { energy: 6 }, text: 'Se queda. Dijo que acá todavía hay algo por hacer.' }, { w: 40, fx: { points: -10, fans: -3 }, text: 'Se fue el lunes. Hubo que empezar de nuevo con otro.' }] } ] },
    /* ---------- los que se van, en un club amateur: las abre `acercan.ts`, una por año como mucho ---------- */
    { id: 'vida-estudio', title: 'Se va a estudiar', who: 'titular', follow: true, text: '{j} consiguió una beca en otra ciudad. Te lo cuenta después del entrenamiento.', options: [
        { label: 'Despedida ahora', hint: 'Deja el club ya. Promete mandar a un amigo.', out: one({ fans: 3, own: { chau: true } }, '{j} se fue con una camiseta firmada por todo el plantel.') },
        { label: 'Pedirle que termine el año', hint: 'Juega hasta el cierre. Después se va.', out: one({ own: { fin: true } }, '{j} se queda hasta el último partido.') } ] },
    { id: 'vida-trabajo', title: 'Le salió un trabajo', who: 'titular', follow: true, text: 'A {j} le ofrecieron un trabajo lejos y no va a poder venir a entrenar.', options: [
        { label: 'Despedida ahora', hint: 'Deja el club ya. Promete mandar a un amigo.', out: one({ fans: 3, own: { chau: true } }, 'El tercer tiempo de {j} terminó a las cuatro de la mañana.') },
        { label: 'Pedirle que termine el año', hint: 'Juega hasta el cierre. Después se va.', out: one({ own: { fin: true } }, '{j} arregló para viajar los fines de semana.') } ] },
    { id: 'vida-llamado', title: 'Un llamado de afuera', who: 'titular', follow: true, text: 'Un club profesional del exterior llamó a {j}. Es la chance de su vida.', options: [
        { label: 'Despedida ahora', hint: 'Deja el club ya. Promete mandar a un amigo.', out: one({ fans: 3, own: { chau: true } }, '{j} salió del club entre aplausos.') },
        { label: 'Pedirle que termine el año', hint: 'Juega hasta el cierre. Después se va.', out: one({ own: { fin: true } }, '{j} quiere despedirse en la cancha.') } ] },
];
