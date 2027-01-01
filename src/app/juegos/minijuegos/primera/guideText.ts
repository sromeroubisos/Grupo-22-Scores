/* Lo que cuenta el tutorial, fuera de la cancha: cómo funciona el partido, el club y cada modo. Los números salen del motor. */
import { LEGENDS } from '@/features/primera/data/legends';
import type { Sport } from '@/features/primera/data/model';
import { CAP_GAMES, DIFFICULTY_PAY, MAX_SIGN } from '@/features/primera/season/club';
import { BETS, RISE_AGE, SUBEN } from '@/features/primera/season/inferiores';
import { ALBUM_STEP, CARDS } from '@/features/primera/season/packs';
import { FEE } from '@/features/primera/season/carta';
import { MAX_PREST } from '@/features/primera/season/prestamos';

export type Card = [title: string, text: string];
export type Chapter = 'reglas' | 'motor' | 'club' | 'modos';

export const GUIDE: Record<Chapter, (sport: Sport) => Card[]> = {
    reglas: (sport) => (sport === 'rugby' ? [
        ['Cuánto vale', 'Try, 5. La conversión, 2 más. Penal a los palos o drop, 3.'],
        ['Para atrás', 'Con la mano se pasa para atrás. Con el pie, para donde quieras.'],
        ['El ruck', 'Te tacklean y la pelota queda en el piso. La gana el que llega con más gente. Si venías ganando metros, sale más rápido. En el del rival podés pescar: robarla con las manos en el momento justo.'],
        ['El scrum', 'Se cae para adelante y empujan los ocho. Tocá Empujar cuando la marca pasa por el verde. Si los llevás para atrás, te quedás con la pelota aunque la hayan metido ellos.'],
        ['El line', 'La pelota sale por el costado. Elegís a quién va y saltás a tiempo. Un amague te muestra a quién marcan. En el del rival, adiviná el lugar y saltá para robarla.'],
        ['El penal', 'Elegís: al touch, scrum o jugarla rápido. Si estás a distancia, también a los palos. El rival tiene que estar a diez metros, o sobre su línea de goal.'],
        ['Tarjetas', 'Amarilla, diez minutos afuera, del reloj del partido. La segunda es roja y no vuelve.'],
        ['Punto bonus', 'En la tabla suma uno el que hace cuatro tries, y uno el que pierde por siete o menos. En algunas ligas, en lugar de los cuatro tries cuenta ganar con tres más que el rival.'],
    ] : [
        ['Cuándo vale', 'El gol vale solo si tirás desde adentro del área.'],
        ['Córner corto', 'Falta en el área. Sacan desde el fondo y defienden cinco.'],
        ['El penal', 'Una contra la arquera. Tirá cuando la marca pasa por el verde.'],
        ['El pie', 'Si te pega en el pie, es tiro libre para las otras.'],
        ['Tarjetas', 'Verde, dos minutos afuera. Amarilla, cinco. Son del reloj del partido. Roja, no vuelve.'],
        ['Los cambios', 'Son libres: la que sale puede volver. Rotá a las cansadas.'],
        ['Sin arquera', 'Sobre el final, si no vas ganando, podés sacarla y atacar con una más.'],
        ['El empate', 'En los partidos que eliminan se define mano a mano: ocho segundos cada una.'],
    ]),
    motor: (sport) => [
        ['La valoración', sport === 'rugby' ? 'Llega hasta 99 y depende del puesto. Al wing le pesa la velocidad; al pilar, la potencia; al apertura, el pie y las manos.' : 'Va de 12 a 99 y depende del puesto. A la delantera le pesan el tiro y el control; a la defensa, el quite; a la arquera, los reflejos.'],
        ['Fuera de puesto', 'Rinde menos. En la cancha del plantel ves cuánto vale cada uno donde lo pusiste.'],
        ['Las habilidades', sport === 'rugby' ? 'Se notan de a una. Más manos, pases y fintas mejores. Más potencia, choques que se ganan. Más pie, patadas más largas y derechas.' : 'Se notan de a una. Más control, regates y pases mejores. Más tiro, remates fuertes y colocados. Más quite, más bochas recuperadas.'],
        ['El aire', 'La barra al lado del nombre. Correr a fondo la gasta y trotar la devuelve. Sin aire se corre menos.'],
        ['El cansancio', 'Jugar baja la energía de una fecha a la otra. Cuanto menos tiene, menos rinde y más se lesiona. Por debajo de 60 te avisamos.'],
        ['La táctica', 'Ancho, ritmo, presión y juego de pie cambian dónde se paran y qué eligen tus compañeros. Se nota cuando jugás.'],
        ['La dificultad', 'Cambia qué tan rápido corren y deciden los rivales. No toca la valoración de nadie. Además se adapta: si vas perdiendo por mucho afloja un poco, y si ganás fácil aprieta. Se apaga desde la pausa, en Ajustes.'],
        ['Simular', 'El resultado sale de la diferencia de nivel, el cansancio y la suerte. La táctica no cuenta.'],
    ],
    club: () => [
        ['La plata', `En el Modo carrera se maneja en dólares; en Mi Club, en créditos. Entra por partido: más si ganás y si sos local. Por debajo de Normal se paga menos y por encima, más: de ${Math.round((1 - DIFFICULTY_PAY.facil) * 100)}% menos en Fácil a ${Math.round((DIFFICULTY_PAY.extremo - 1) * 100)}% más en Extremo. Es del juego: no se compra.`],
        ['Los sueldos', 'Se pagan en cada partido. Un plantel mejor que el de los rivales cuesta más, hasta un tope. El que está en la reserva cobra la cuarta parte.'],
        ['Las obras', 'Lo que cuestan las obras y las instalaciones sube con la división. En Inicio ves cuál es el próximo paso y cuánto te falta.'],
        ['Entrenar', 'Cada partido deja puntos. Tocá dos veces a un jugador y subile lo que quieras, hasta su techo.'],
        ['Crecer solos', 'Hasta los 28 suben al cerrar el año, más si jugaron seguido. Desde los 31 pierden velocidad y físico.'],
        ['Los contratos', 'Los primeros duran de una a tres temporadas. Si no renovás antes de empezar la siguiente, se van gratis.'],
        ['Las inferiores', `Cada división juega el mismo torneo que tu Primera, con los mismos rivales y playoffs. En Prospectos ves quiénes vienen y hasta dónde pueden llegar. Tenés ${BETS} fichas por temporada: el que tiene una crece más rápido y, desde los ${RISE_AGE}, sube a Primera cuando quieras. Son todos inventados.`],
        ['Los planteles de abajo', `Cada división tiene treinta jugadores. Desde los ${RISE_AGE} podés subir a cualquiera, hasta ${SUBEN} por año sin ficha. A un suplente lo bajás a la Intermedia desde su ficha, y vuelve cuando quieras. Si activás que suban y bajen solos, sube uno y baja uno por fecha, como mucho. La selección juvenil se lleva a los mejores por dos fechas.`],
        ['El club amateur', 'En una liga amateur nadie se ficha: cada tres partidos se acercan tres y sumás a uno. Suben más juveniles, el que vino a estudiar puede volverse y el que casi no juega deja de venir. En los ajustes elegís si tu club es amateur o profesional.'],
        ['El mercado', `En Modo carrera, hasta ${MAX_SIGN} fichajes por temporada. Los nombres cambian cada tres fechas y son del nivel de tu división. En Mi Club se ficha con sobres y traspasos.`],
        ['Instalaciones', 'El estadio da ingresos. El centro, puntos de entrenamiento. Juveniles, mejores pibes. El cuerpo médico recupera la energía y acorta las lesiones.'],
        ['El estadio', 'En Mi Club, cada división pide que entre cierta cantidad de gente. El primer año es de gracia. Si al siguiente no llegás, jugás de local en una cancha prestada y no entra recaudación. Los tamaños más grandes se habilitan al subir de división.'],
        ['La dirigencia', 'Solo en Modo carrera: en Mi Club el dueño sos vos. Pone objetivos. Si los cumplís, suma presupuesto. Si no, recorta. Si guardás demasiada plata, al cerrar el año usa una parte de lo que sobra.'],
        ['El manager', 'En Modo carrera elegís cuánto te exige la jefatura. Pide según el nivel de tu plantel en la liga: al más flojo, no descender. Si cumplís, te llaman clubes mejores. Un club profesional te advierte durante el año y te puede despedir a mitad de temporada. Uno amateur te evalúa a fin de año. Si te despiden, te llama uno bastante más chico. Con la exigencia tranquila no hay despidos.'],
        ['El arraigo', 'El que hace años que está rinde un poco más: hasta tres puntos.'],
    ],
    modos: (sport) => [
        ['Mi Club', 'Fundás un club desde abajo y armás el plantel con sobres, inferiores y traspasos. Las valoraciones no se tocan: se entrenan.'],
        ...(sport === 'rugby' ? [['Los clubes', 'En Mi Club, la Primera de cualquier región vale lo mismo que la de Europa. Los clubes tienen su propia vida: suben, bajan y cambian de un año al otro sin mirar por dónde vas. Recién en Primera, los que ya pasaste se acercan un poco a tu nivel cada año. Eso se puede sacar desde los ajustes del club.'] as Card] : []),
        ['Los sobres', [`Traen ${CARDS} jugadores de clubes reales y son todos tuyos: van a la reserva. Al que no te sirve le hacés una venta rápida o lo mandás al mercado de traspasos, con tu precio. Si sale otra versión de uno que ya tenés, elegís con cuál te quedás. No hay tope de jugadores.`, 'Cuanto mejor es el jugador, menos sale. Las cartas comunes son de bronce, plata u oro; los otros colores son de las especiales.', 'Se ganan jugando o se compran con créditos, todos los que quieras.', `Por el que salió de un sobre pagan poco hasta que juega ${CAP_GAMES} partidos en tu club.`].join(' ')],
        ['Los traspasos', `Es la única parte de Mi Club que usa internet. Le comprás jugadores a otros usuarios y les vendés los que te sobran, con precio y tiempo límite. De cada venta, ${FEE} de cada 100 créditos quedan en el mercado. Los repetidos de los sobres pasan solos a tu lista.`],
        ...(sport === 'rugby' ? [['Las leyendas', `Son ${LEGENDS.length} jugadores de la historia del rugby, con Limu y Corter arriba de todos. En Mi Club salen de vez en cuando en el sobre de oro. Si ganás el Mundial de Clubes, te desafían: si les ganás, una firma para tu club.`], ['Los equipos especiales', 'En Partido rápido, en Especiales, están las Leyendas, el World XV, el Hemisferio Norte, el Hemisferio Sur y Lo mejor de 2026. Los de hoy se arman con los mejores de cada puesto.']] as Card[] : []),
        ['La Copa Continental', 'La juegan dieciséis clubes en cuatro grupos: los ocho mejores de tu Primera y los ocho mejores de la otra liga. Pasan dos por grupo a cuartos de final.'],
        ...(sport === 'rugby' ? [['La Liga Mundial de Clubes', 'Es la división de arriba de todo, con diez clubes de todo el mundo. Para subir hay que salir campeón de Primera y ganarles a los campeones de las otras regiones, a un solo partido. Sube uno y baja uno. El Mundial de Clubes es otra cosa: es la copa, y se sigue jugando.'] as Card] : []),
        ['División de Desarrollo', 'Una división más, debajo de la última de Mi Club, con los clubes que creaste. La sumás al fundar el club o después, desde los ajustes del club, en Editar la liga.'],
        ['El álbum', `Cada ${ALBUM_STEP} clubes distintos en el álbum, otro sobre.`],
        ['Modo carrera', 'Un club real en su liga real, con sus ascensos y descensos. Los jugadores crecen, envejecen y se retiran.'],
        ['El formato', 'En los ajustes del club, en Editar la liga, cambiás cómo se juega el torneo de tu carrera: ruedas, playoffs, ascensos, clubes y divisiones.'],
        ...(sport === 'rugby' ? [['Tu franquicia', 'Podés crearla en el Super Rugby Américas, la MLR, el Super Rugby Pacific, la Currie Cup, la Supercopa Europea y el URC, con el formato del año que quieras. En el Super Rugby Américas armás el plantel con jugadores de los clubes de tu región y algunos comodines. Si querés, al final del año hay draft: elige primero el que salió último.'] as Card] : []),
        ['Después de la liga', sport === 'rugby' ? 'Arriba de todo, los primeros juegan por el título. En el Super Rugby Américas y en la MLR elegís cuántos clasifican. El campeón es el que gana la final, y clasifica primero a las copas del año siguiente. Después entran el otro finalista y el resto, por la tabla. El cuadro está en Liga, en Playoffs.' : 'Arriba de todo, las cuatro primeras juegan semifinal y final. Las mejores van a la Liga Nacional de Clubes del año siguiente.'],
        ...(sport === 'rugby' ? [['Los préstamos', `En las ligas profesionales, un club te presta por una o dos temporadas a un joven que casi no usa. Pagás un cargo y su sueldo, y podés tener hasta ${MAX_PREST}. Al terminar lo comprás, al precio que tenga ese día, o lo devolvés.`], ['Los otros torneos', 'Entrá a un torneo desde Otros torneos y tocá Cambiar equipos para elegir quiénes lo juegan. Al Super Rugby Américas podés sumarle las uniones argentinas que no tienen equipo: se llevan a jugadores de sus clubes mientras dura. Con el año empezado, el cambio vale para el que viene.']] as Card[] : []),
        ['Selecciones', 'Torneos, clasificación y Mundial, con un ranking que se mueve con los resultados.'],
        ['Crear', 'Equipos nuevos con 30 jugadores inventados, ligas propias, divisiones que se enganchan a una liga real y clubes retocados. Ahí sí se cambian las valoraciones, y siempre se puede volver a las reales.'],
        ['Escudos y estadios', 'A tus equipos les podés subir un escudo, que queda solo en este dispositivo, y cambiarles el estadio. En las carreras, el estadio crece con las obras.'],
        ['Sin conexión', 'Después de la primera vez, el juego abre sin internet. La partida queda en este dispositivo.'],
    ],
};

/** El vocabulario, en orden alfabético. */
export const WORDS: Record<Sport, Card[]> = {
    rugby: [
        ['Conversión', 'La patada a los palos después de un try. Suma 2.'],
        ['Drop', 'Patada de sobrepique: la pelota pica y se le pega. Entre los palos suma 3.'],
        ['Forwards', 'Los ocho de adelante, del 1 al 8. Pelean el scrum, el line y el ruck.'],
        ['Ingoal', 'La zona detrás de los palos. Apoyar ahí la pelota es try.'],
        ['Knock-on', 'La pelota se cae de las manos hacia adelante. Scrum para el rival.'],
        ['Las 22', 'La línea a 22 metros de cada ingoal. Desde adentro de las tuyas se puede patear directo afuera.'],
        ['Line', 'El saque cuando la pelota sale por el costado. Saltan a buscarla.'],
        ['Maul', 'El que lleva la pelota queda agarrado de pie y los demás empujan. Se arma con un forward, si hay otros dos cerca.'],
        ['Offside', 'Estar adelante de la línea que toca: el último pie en un ruck, diez metros en un penal, o el pateador en una patada. Hasta que no volvés no podés jugar. Si tackleás o la agarrás igual, es penal.'],
        ['Penal', 'La falta grave. Se elige: a los palos, al touch, scrum o jugarla.'],
        ['Quiebre', 'Pasar la línea de la defensa con la pelota en la mano.'],
        ['Rastrón', 'Patada al ras del piso. Sale con un toque corto de Patear: cuanto más corto, menos rueda, y lanzado se te adelanta más. Al alcanzarla, otro toque la vuelve a patear, cada vez con menos precisión. Si el rival llega antes, es de él.'],
        ['Ruck', 'La pelota queda en el piso después del tackle y los dos equipos la disputan de pie.'],
        ['Scrum', 'Empujan los forwards de los dos lados y la pelota entra por el medio.'],
        ['Tackle', 'Bajar al que lleva la pelota. Por arriba de los hombros es falta.'],
        ['Touch', 'La línea del costado, y todo lo que queda afuera.'],
        ['Tres cuartos', 'Los de atrás, del 9 al 15. Son los que corren y pasan.'],
        ['Try', 'Apoyar la pelota en el ingoal rival. Suma 5. En los torneos viejos, 4 o 3.'],
        ['Ventaja', 'Hubo falta, pero el juego sigue porque le conviene al que la recibió. Con la de un penal se puede patear: el que no recupera la pelota vuelve al penal.'],
    ],
    hockey: [
        ['Área', 'El semicírculo delante del arco. El gol vale solo si se tira desde ahí.'],
        ['Arrastrada', 'Tiro del córner corto en el que la bocha se lleva pegada al palo y sale por arriba.'],
        ['Bocha', 'La pelota.'],
        ['Bocha alta', 'Pase por el aire. A la que la recibe hay que darle cinco metros.'],
        ['Bochazo', 'Golpe fuerte, con el palo de atrás hacia adelante.'],
        ['Córner corto', 'Lo que se cobra por una falta en el área. Sacan desde el fondo y defienden cinco.'],
        ['Desvío', 'Tocar apenas la bocha para cambiarle el camino hacia el arco.'],
        ['Flick', 'Levantar la bocha con la muñeca, sin golpearla.'],
        ['Mano a mano', 'La definición de los empates: una atacante contra la arquera, ocho segundos.'],
        ['Penal', 'Un tiro contra la arquera, sin nadie más. Se da por una falta que evita un gol.'],
        ['Pie', 'La bocha le pega en el cuerpo a una jugadora de campo. Es falta.'],
        ['Quite', 'Sacarle la bocha a la rival con el palo, sin tocarla a ella.'],
        ['Regate', 'Pasar a la rival con la bocha dominada.'],
        ['Tiro libre', 'El saque después de una falta. Las rivales, a cinco metros. Desde las 23 no entra directo al área.'],
    ],
};
