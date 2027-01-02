/*
 * Primera Rugby: quince contra quince.
 *
 * El juego abierto vive en `play`; después de un tackle se arma el ruck, y ruck, scrum y line terminan
 * todos en `base`: la pelota limpia en los pies y el medio scrum eligiendo. Los penales, las patadas a los
 * palos y las salidas son fases con la pelota muerta.
 */
import { LEE } from './lectura.ts';
import { nameOf, clamp, ovrAt, type MatchTeam } from '../data/model.ts';
import { AFTER, crash as clash, missed, shape, PEGADO } from './choque.ts';
import { costado, empujar, grupo, hombro, JUNTO, leida, libre, listos, lugar, MAUL, mostrada, OCHO, PAR, PIQUE, type Jugada, type Preparada, type Vistas } from './jugadas-forwards.ts';
import { dice, lasDe, TIRO, type Id } from './pizarra.ts';
import { clave, engano as truco, orden, propiasDe, type IdPropia, type Plan } from './dibujadas.ts';
import { formaDe } from './defensas.ts';
import { adelanto, ALCANCE, anota, calcada, carrera, CLAVADO, cree, elige as deLos, engano, justo, linea, listo, lugar as puesto, olvida, opciones, pideJugada, reparto, sigue, sinMemoria, vencida, type Jugada as DeBacks, type Llamada } from './jugadas-backs.ts';
import { APOYA, assignByZ, DROP, dropBall, DT, emptyInput, Match, other, SLIDE, turn, type Body, type Difficulty, type Input, type LateStart, type MatchOptions, type Serie, type Side } from './core.ts';

export const L = 50; // línea de try
export const DEAD = 60; // línea de pelota muerta
export const W = 35; // touch
export const POST = 2.8;
/**
 * La patada a los palos de quien juega, con los tres toques del Rugby 08: se apunta con el stick, el primero arranca la aguja, el segundo fija la fuerza y
 * el tercero la clava en el verde cuando vuelve. El viento lo calcula la persona: nada lo corrige.
 */
export const RELOJ = {
    /** Cuánto gira la mira por segundo y hasta dónde, en radianes. */ turn: 0.26, max: 0.4, /** Segundos para apuntar. */ time: 15,
    /** Lo que sube la aguja por segundo, lo que vuelve y cuánto la frena un buen pie. */ up: 0.75, back: 1.05, calm: 0.4, /** Lo que tarda el dedo en llegar al juego: se juzga donde se vio la aguja, no donde ya va. */ lag: 0.05, /** Hasta dónde se pasa si nadie la clava. */ end: -0.2,
    /** Desde acá es rojo: llega más lejos, pero el verde se achica hasta esa parte. */ red: 0.82, squeeze: 0.5,
    /** Los metros con toda la fuerza, y lo que suma el pie. */ reach: 30, foot: 37, /** Cuánto la acelera cada metro por segundo de viento. */ blow: 0.5,
    /** Media zona verde. */ half: { facil: 0.14, aficionado: 0.129, casual: 0.119, normal: 0.108, dificil: 0.08, leyenda: 0.06, extremo: 0.048 }, /** Con la pelota mojada. */ wet: 0.84,
};
const G = 9.8;
/** Cuánto vuela una patada a los palos que caería a R metros: sale como una de verdad, y de cerca igual pasa por arriba del travesaño. */
const hang = (R: number) => Math.max(1.75, 1.15 + R / 48);
const HALF = 2400, HALF7 = 420, HALF10 = 600, HALF12 = 1500; // cuarenta minutos, y siete en el seven

/** Lo que vale para fintear: manos y velocidad. */
export const stepOf = (b: Body) => b.man * 0.55 + b.vel * 0.45;
/** Lo que vale para chocar: el físico, y algo de resistencia. */
export const powerOf = (b: Body) => b.fue * 0.8 + b.res * 0.2;

/**
 * El rastrón: cuántos metros rueda con un toque mínimo y cuántos suma si se lo aprieta hasta el límite. `run` es lo que le
 * agrega la carrera, en metros por cada metro por segundo: más corto que esto, la pelota le queda en los pies al que patea.
 * `reach` es desde cuán lejos se llega a pegarle a una que viene rodando, y `step` cuánto tarda en poder pegarle otra vez.
 */
const GRUB = { min: 13, more: 7, run: 0.5, reach: 1.5, step: 0.55,
    /** A los que tiene a `near` metros los sorprende `fool` segundos, menos cuanto mejor marcan. Al que está en el camino le puede pegar en las piernas: una sola chance por patada, entre `tapa` y lo que suma marcar bien. */ near: 3.2, fool: 0.2, tapa: 0.12, marca: 0.35 };
/** El roce del pasto con el rastrón. Con él, la velocidad de salida es metros por roce: rueda justo lo que marca la mira. */
const ROLL = 1.1;
const grubFar = (held: number) => GRUB.min + GRUB.more * clamp(held / TAP, 0, 1);
/** Un toque más corto que esto es rastrón; de ahí en adelante, la patada sube. Y en cuánto se llena la fuerza. */
export const TAP = 0.26;
const FULL = 1.05;
/** Cuánto cuenta lo apretado según la patada pedida: el rastrón nunca se levanta y las otras dos, siempre. */
/** A cuántos metros del ruck se da por llegado el medio scrum. */
const LLEGA = 1.9;
/** El respiro para ver que llegó el nueve, en segundos: `ver`, desde que llega; `rato`, si venías sumando gente; cuánto lo estira cada toque de más y hasta dónde. */
const SORDO = { ver: 0.6, rato: 0.5, otro: 0.3, tope: 1.5, antes: 0.6 };
const loadOf = (i: Input) => (i.pie === 'rastron' ? Math.min(TAP, (i.b.held * TAP) / FULL) : i.pie ? Math.max(TAP + 0.001, i.b.held) : i.b.held);
const HIGH = (i: Input) => i.pie === 'globo';
/**
 * Hasta dónde llega una patada: lo que hace cualquiera y lo que suma el Pie de la ficha, a fondo. Un pilar de una división baja la manda a unos veinte metros,
 * un apertura de primera a cincuenta y los mejores del mundo pasan los sesenta. `drop` es desde dónde se puede buscar uno, y `soft` lo que hacen con un toque.
 */
const FAR = { soft: 9, punt: [7, 46], high: [6, 20], touch: [8, 42], start: [14, 24], drop: [24, 20] } as const;
const metros = ([base, foot]: readonly [number, number], leg: number) => base + foot * leg;
/**
 * El fondo, que se mueve como un péndulo: el fullback del lado de la pelota y la punta del lado contrario, que baja a cubrir la otra mitad; la de este lado
 * sube a la línea. `full` y `punta` son lo hondo que esperan lejos de su ingoal, en partes de lo que alcanza el que puede patear, `abre` cuánto más se abre la punta, `quieta` lo hondo que espera con la
 * pelota parada y `cruza` cuánto se corre el fullback al lado ciego, que la punta abierta ya cubre el otro. `nueve`: lo que baja el que barre, contra la raya.
 */
const FONDO = { full: 0.78, punta: 0.56, abre: 6, quieta: 0.36, cruza: 0.3, nueve: 9 };
/** Cuánto se puede abrir una patada respecto de ir derecho, en radianes. */
const WIDE = 1.2;
/** Cuánto gira la mira por segundo, como mucho: a cuarenta metros, medio grado de más ya es un metro. */
const TURN = 1.7;
/** Agarrar una patada a menos de `cerca` metros de la raya y salir antes de `t` segundos es que se fue afuera. */
const RAYA = { cerca: 3.5, t: 1.15 };
/** En un penal al touch, hasta dónde gira: de costado y bastante para atrás. */
const ATRAS = 2.5;
/** Al line: cuántos segundos la puede tener arriba el que saltó. */
const HANG = 2.4;

/** Probabilidad de lesión por tackle: una cada varios partidos. Cansado, un poco más. */
const KNOCK = 0.0045;
/** Cuánto se cae la pelota: al recibir con la marca encima, en un pase del piso que no sale y en el choque. */
const SLIP = { press: 0.018, offload: 0.25, hit: 0.013 };
/**
 * Con lluvia. Las que dicen «suma» se agregan a la chance de siempre; las demás, multiplican. En seco no se lee ninguna.
 * Está medido máquina contra máquina: se cae casi el doble, se hacen menos tries y se patea más, como en los partidos de verdad.
 */
const WET = {
    /** Pelota en las manos. El pase corto casi no cambia: el que se paga es el largo, desde `from` metros y por cada metro de más, y el que llega con la marca encima. */
    pass: 0.003, long: 0.007, from: 9, press: 0.02, /** Suma al recibir: la alta, la que viene picando y la salida. */ high: 0.09, loose: 0.015, start: 0.02, /** Suma al que la quiere soltar en el tackle. */ offload: 0.15,
    /** La pelota en el pasto: levanta menos y patina más. `roll` es el roce del rastrón: sale más rápido, y `far` cuánto más lejos llega. */
    up: 0.42, skid: 0.76, wild: 1.2, roll: 1.35, far: 1.12, grub: 0.42,
    /** El pie: cuánto más se abre en el juego. */
    boot: 1.25,
    /** Las piernas: cuánto agarre se pierde al frenar o doblar lanzado, cuánto se corre, cuánto menos sirve la finta y cuánto más prende el tackle si no lo vienen a chocar: nadie puede cambiar el paso. */
    turf: 0.24, fast: 0.96, step: 0.05, tackle: 0.04, /** Del ruck sale más lenta, en segundos. */ ruck: 0.25,
    /** La máquina: patea más, se la guarda más el que choca, y abre y descarga menos. */
    cpu: { boot: 2.8, high: 0.6, pick: 1.5, wide: 0.6, pass: 0.72, far: 0.45, offload: 0.55 },
};
/**
 * El viento en la pelota que va por el aire: `push` es cuánto la acelera por cada metro por segundo, así que el corrimiento crece con el cuadrado del
 * tiempo. La máquina lo corrige, y `miss` es cuánto le erra el que no tiene pie. A la persona no se le corrige: el círculo no lo tiene en cuenta.
 */
const WIND = { push: 0.27, miss: 0.5, /** El drop se corrige donde están los palos, no donde cae. */ posts: 0.69 };
const BREEZE = [['Viento suave a favor', 'Viento suave en contra', 'Viento suave cruzado'], ['Viento medio a favor', 'Viento medio en contra', 'Viento medio cruzado']];
/**
 * Los adelantados: no pueden jugar hasta habilitarse. Del ruck, el scrum y el line vuelven atrás de la línea; en un penal, a los diez metros o a la
 * línea de goal; en una patada los habilita el pateador, o uno que venía de atrás, cuando los pasa.
 */
interface Ahead { team: Side; why: 'ruck' | 'patada' | 'penal'; who: number[]; /** Hasta dónde vuelven. */ x: number; /** Desde dónde se cuentan los cinco metros que los habilitan. */ from: number }
interface Kick { team: Side; x0: number; z0: number; kind: 'punt' | 'restart' | 'drop' | 'place' | 'touch'; bounced: boolean; lx: number; lz: number; t: number; T: number; counted?: boolean; /** La había metido en sus 22 su propio equipo. */ back?: boolean; /** Los rivales a los que un rastrón ya les pasó al lado. */ paso?: number[]; /** Rastrón: va por el piso. */ grub?: boolean; /** Cuántas veces seguidas la volvió a patear sin levantarla. */ toe?: number; /** Lo que la empuja el viento mientras vuela. */ air?: { x: number; z: number }; /** Se le cayó para adelante a uno: quién fue y quiénes de los suyos quedaron adelantados. */ fumble?: { who: number; ahead: number[] } }
export interface Place { team: Side; kind: 'conv' | 'pen'; x: number; z: number; stage: 0 | 1 | 2 | 3; aim: number; wind: number; need: number; half: number; t: number; good: boolean; /** En el seven se patea de drop: la fuerza elegida mientras la pelota cae. */ go?: number;
    /** Lo que sigue es solo de quien juega. Cuánto giró la mira desde el medio de los palos. */ yaw: number; /** El viento de esta patada: a lo largo y hacia la derecha. */ air: [number, number]; /** La fuerza fijada en el segundo toque. */ pw?: number; /** Cuánto se abrió por el tercer toque, en radianes. */ dev: number; /** Por qué se fue. */ why?: string }
interface Maul { x: number; z: number; v: number; push: number; still: number; in: number[]; use: number }
interface Ruck {
    x: number; z: number; T: number; joined: number[];
    /** Segundos en que la pelota queda pescable: entre `open` y `shut`. */ open: number; shut: number;
    /** Cuándo mete las manos la máquina (99: no lo intenta) y si ya se intentó en este ruck. */ fish: number; fished: boolean; /** Ya lo avisaron una vez de que era temprano. */ early: boolean; /** Desde cuándo se puede sumar otro hombre. */ next: number; /** Si va a salir rápida o lenta, para avisarlo. */ pace: 'rapida' | 'lenta' | ''; /** Quién se la quedó, cuando ya se resolvió. */ gano?: Side;
}
/** Ventaja en curso: a favor de quién, a qué se vuelve si no la aprovecha y desde dónde. */
export interface Advantage { team: Side; kind: 'scrum' | 'penal'; x: number; z: number; why: string; who?: Body; /** Quién hizo la falta, para contarlo. */ by?: Body; t: number; had: boolean; /** Cuántos rucks jugó con la ventaja a favor. */ rucks: number }
/** Hasta dónde dura una ventaja: con esos metros ya está ganada; con esos rucks sin llegar, se vuelve a la falta. */
const ADV = { scrum: { m: 10, rucks: 3 }, penal: { m: 15, rucks: 5 } };
/** Botón que aparece solo cuando sirve. La pantalla lo muestra y llama a `choose(id)`, o manda el botón `key`. */
export interface Action { id: 'anular' | 'apoyar' | 'maul'; label: string; key: 'a' }
/** Cuántos segundos dura la ventana para pescar. */
const FISH: Record<Difficulty, number> = { facil: 0.8, aficionado: 0.74, casual: 0.68, normal: 0.62, dificil: 0.54, leyenda: 0.46, extremo: 0.34 };
/** La ventana de la máquina, y cuánto se estira cada ruck cuando juega una persona: tiempo para leerlo y decidir. */
/**
 * Para que la máquina no regale su pelota. `CONTEST`: cuánto rinden el robo en el scrum y la pesca ruck tras ruck del que juega (la primera pesca vale entera). `CUIDA`: cada cuánto (por segundo) suma un hombre a su ruck
 * cuando le están metiendo más gente; en cero no reacciona.
 */
const CONTEST: Record<Difficulty, number> = { facil: 1, aficionado: 0.756, casual: 0.58, normal: 0.46, dificil: 0.39, leyenda: 0.342, extremo: 0.274 };
const CUIDA: Record<Difficulty, number> = { facil: 0, aficionado: 1.72, casual: 3, normal: 5.75, dificil: 9.2, leyenda: 11.75, extremo: 16 };
const FISH_CPU = 0.34, SLOW: Record<Difficulty, number> = { facil: 1.45, aficionado: 1.39, casual: 1.34, normal: 1.29, dificil: 1.212, leyenda: 1.131, extremo: 1.012 };
/** Desde qué distancia te agarra un rival que te pasa cerca, en metros. */
const REACH: Record<Difficulty, number> = { facil: 1.2, aficionado: 1.294, casual: 1.365, normal: 1.475, dificil: 1.64, leyenda: 1.752, extremo: 1.88 };
/** Cuánto se le puede errar al salto del line, en segundos para cada lado. Y lo que tarda en llegar arriba. */
const LEAP: Record<Difficulty, number> = { facil: 0.22, aficionado: 0.2, casual: 0.185, normal: 0.17, dificil: 0.13, leyenda: 0.1, extremo: 0.08 }, RISE = 0.38;
/** El compás del scrum, en segundos, y qué parte de cada compás es el "ya". */
const BEAT = 0.85, YA = [0.55, 0.93];
const RUCK_MAX = 5; // hombres por lado
const RUCK_FAIR = 4; // de ahí para arriba se tiran encima y es penal
/** Riesgo de penal por cada hombre de más en el ruck. */
const PILE = 0.04;
/** Lo que tarda en salir la pelota del ruck, en segundos: lo normal, lo más rápido y lo más lento. */
const RUCK = { mid: 1.85, min: 1.25, max: 2.5, quick: 1.6, slow: 2.1 };
/**
 * Lo que deja el ruck para los segundos que siguen. Con la rápida la defensa tarda `quieta` segundos más en subir; con la lenta ya estaba lista y sube
 * `apurada` antes. A veces nadie llega a cuidar un costado: el primero queda `paso` metros más lejos, y entrar por ahí vale. La máquina
 * entra por el hueco con probabilidad `maquina`. El que la va a recibir arranca `carrera` segundos antes, desde `hondo` metros, para agarrarla corriendo.
 */
export const SALIDA = { quieta: 0.1, apurada: 0.4, hueco: { rapida: 0.25, media: 0.08, lenta: 0 }, paso: 6.5, maquina: 0.35, carrera: 0.9, hondo: 4.6 };
/** El que se saca a uno de encima: con cuánta velocidad sigue, cuánto respira antes del próximo tackle, y cuánto tardan en girar los que estaban a `near` metros. */
const BREAK = { rest: 0.4, turn: 0.5, near: 3.5 };
/**
 * Sacarse de encima a uno pasa seguido; a dos, a veces; al tercero, casi nunca si vienen pegados. `suelto` es cuánto más fácil es pasar al primero.
 * Con dos en el camino, el tackle que sigue se acerca a `dos` del `techo`, y con tres a `mas`. Si corre libre se recompone, a `calma` tackles por
 * segundo: `pleno` es cuánto tiene que faltarle para que el tercero no pese entero.
 */
const RACHA = { suelto: 0.06, pleno: 0.5, dos: 0.92, mas: 0.98, techo: 0.985, calma: 0.45 };
/** El tackle del botón: cuánto pesa llegar bien perfilado y a tiempo, y cuánto se pierde por cada apretada de más. */
const CRAFT = { mid: 0.66, gain: 0.42, tap: 0.05, max: 3, calm: 1.4 };
/** Con el choque trabado y los forwards encima, cada tanto no cae nadie y se arma el maul. */
const STAND = 0.035;
/** El tackle de frente prende un poco más; el que llega estirando el brazo, bastante menos. */
const SQUARE = 0.05, ARM = 0.25;
/** Cortar un pase: no hay cuota, depende de estar bien parado. Tiene que estar sobre el camino de la pelota (`r` metros), de frente a ella (`face`, coseno) y sin venir pasado de largo (`run`, metros por segundo alejándose). Así, la chance la ponen sus manos. */
const CORTE = { r: 0.9, face: 0.5, run: 1.5, base: 0.08, man: 0.3, mine: 0.15, max: 0.5 };
/** Lo que pesa atacar con una persona a un equipo mejor, por cada punto de diferencia entre planteles (de 0 a 1): agarran más, llegan de más lejos y leen la finta. Sin esto, uno de 35 le entraba igual a uno de 50 que a uno de 35. */
const MEJOR = { tackle: 0.95, reach: 2.2, trick: 2.2, max: 0.3 };
/**
 * Atacar con una persona en el quince, medido contra planillas de RugbyPass de 2026: la defensa completa 73 % de los tackles cuando la pasan por arriba y 84 % cuando manda,
 * y antes a una persona que fintaba a tiempo le completaba 45 %. `firme` se suma al tackle; `finta`, cuánto queda de la finta, el hombro y la mano;
 * `brazo`, cuánto le pesa al que llega estirado; `giro`, los segundos que quedan clavados los de al lado cuando pasa a uno. Fácil queda como antes y de ahí sube de a un escalón hasta Extremo.
 */
const ATAQUE = {
    firme: { facil: -0.042, aficionado: -0.014, casual: 0.001, normal: 0.02, dificil: 0.044, leyenda: 0.063, extremo: 0.096 }, finta: { facil: 1, aficionado: 0.92, casual: 0.85, normal: 0.79, dificil: 0.725, leyenda: 0.667, extremo: 0.573 },
    brazo: { facil: 1, aficionado: 0.887, casual: 0.775, normal: 0.68, dificil: 0.577, leyenda: 0.493, extremo: 0.365 }, giro: { facil: 0.5, aficionado: 0.416, casual: 0.35, normal: 0.305, dificil: 0.272, leyenda: 0.236, extremo: 0.176 },
};
/** Lo que pierde la defensa por cada ruck en que la vienen llevando para atrás: tackle, y paciencia para no adelantarse. */
const RETREAT = { tackle: 0.1, offside: 2.5 };
/** Cuánto patea la máquina con la mano: casi siempre prefiere jugarla. */
const BOOT = 0.3;
interface Pass { to: number; from: number; t: number; T: number; /** Qué tan largo es, para el error. */ far: number; x0: number; z0: number; x1: number; z1: number; tried: number[]; /** De qué altura sale: del line, desde arriba. */ y0?: number; /** La baja uno del line: no es un pase. */ line?: boolean }

/** Cuántos salen a buscar al que lleva la pelota: nunca menos de dos, por más que la táctica sea esperar. */
const rush = (p: number) => Math.max(2, Math.round(1 + p * 1.6));
/** Una copia que no cambia: los botones son siempre los mismos objetos y se pisan en el cuadro siguiente. */
const hold = (i: Input): Input => ({ ...i, a: { ...i.a }, b: { ...i.b }, c: { ...i.c } });

/** El armado del scrum, antes de que se pueda empujar: se agachan, se toman y entran. En segundos. */
const FORM = 1.7;
/**
 * Dónde va la cadera de cada forward, en metros: para atrás desde el túnel, al costado, y cuánto cierra hacia adentro.
 * Los hombros de cada fila van contra la cola de la de adelante: por eso no hay lugar entre una y otra.
 */
const PACK: [number, number, number][] = [[0.66, -0.56, 0], [0.7, 0, 0], [0.66, 0.56, 0], [1.34, -0.28, 0], [1.34, 0.28, 0], [1.3, -0.86, 0.2], [1.3, 0.86, -0.2], [2, 0, 0]];
/** Cada pack se corre un poco a su izquierda: las cabezas entran en los huecos del otro, no chocan de frente. */
const EAR = 0.14;
/** El que sale primero del scrum es el que tiene la cabeza afuera; los pilares son los últimos en pararse. */
const PEEL = [0.95, 1.05, 0.95, 0.75, 0.75, 0.3, 0.3, 0.4];
/**
 * El que la levanta del ruck: cuánto puede correr por atrás de su línea antes de que la defensa salga a buscarlo (menos si
 * sale siempre igual), cuánto tiene para agarrarla, y cuánto tardan en soltarse los del ruck. Al cruzar la línea se termina
 * la ventaja: lo tacklean como a cualquiera. `ocho` es el que sale del scrum. Y a cuánto del ruck se para el primero.
 */
const BURST = { yours: 1.5, tired: 0.35, cpu: 0.45, grab: 0.35, tied: 0.6, ocho: 1 }, POST0 = 2.1;
/** Los que cuidan el costado del ruck esperan justo esa salida: cuánto mejor lo agarran, y hasta cuántos metros pasada la línea. */
const GUARD = { hold: 0.15, m: 5, seven: 0.06 };
/** El montón del ruck no se atraviesa: hasta dónde llega, en metros, cuánto tiempo sigue ahí después de que sale la pelota, y a qué velocidad se lo rodea. */
const MONTON = { r: 1.35, t: 1.1, v: 5 };
/** Drop cantado: cuántos metros atrás del ruck se para el que patea, cuánto corrido, y cuánto tarda la defensa en salirle. Cada vez que se repite, lo esperan más. */
const POCKET = { back: 9, side: 3.5, calm: 0.6, learn: 0.25, wait: 3 };
/** Cuántas veces el adelantado tacklea igual. */
const TEMPT = 0.22;
/** Lo que tarda la pelota del line en llegar al medio scrum. */
const FALL = 0.32;
/**
 * Cómo se para cada uno en la salida: metros hasta la mitad de la cancha y lugar a lo ancho. Primero el que patea: los forwards en
 * una línea del lado al que va la pelota. Después el que recibe: tres grupos escalonados para saltarla y los backs cubriendo el fondo.
 */
type Spots = Record<number, [number, number]>;
const KICKOFF: [Spots, Spots] = [
    { 0: [1.2, 8], 1: [1.2, 11.5], 2: [1.2, 15], 3: [1.2, 18.5], 4: [1.2, 22], 5: [1.2, 25.5], 6: [1.2, 4.5], 7: [1.2, -6], 8: [9, 9], 10: [2, 31], 11: [1.6, -13], 12: [1.6, -21], 13: [2, 31], 14: [24, 0] },
    { 0: [12, 11], 3: [14, 14.5], 1: [12, 18], 2: [19, 3], 4: [14, -19], 5: [19, 10], 6: [12, -8], 7: [12.5, -15], 8: [18, 22], 9: [28, 5], 11: [25, -17], 12: [23, -25], 10: [27, 29], 13: [27, 29], 14: [38, 0] },
];
const KICKOFF7: [Spots, Spots] = [
    { 0: [1.2, 9], 1: [1.2, 17], 2: [1.2, 25], 8: [1.6, -10], 11: [1.6, -21], 14: [10, 3] },
    { 0: [13, 11], 1: [16, 19], 2: [13, -10], 8: [18, 2], 9: [23, -20], 11: [23, 26], 14: [32, 0] },
];
/** La salida, arriba: al que la recibe lo levantan, así que llega más alto (`high`) y más lejos (`r`) que el que viene corriendo. `keep`, cuántas veces la baja solo; `fight`, cuánto le resta uno encima. */
const LIFT = { high: 3.4, r: 2.6, keep: 0.94, fight: 0.14, near: 1.3 };
/** En cuánto tiempo uno que corre a `s` se cruza con otro que ya viene lanzado. Si no lo alcanza, infinito. */
function meet(dx: number, dz: number, vx: number, vz: number, s: number): number {
    const a = vx * vx + vz * vz - s * s, b = dx * vx + dz * vz, c = dx * dx + dz * dz;
    if (Math.abs(a) < 0.01) return b < 0 ? -c / (2 * b) : Infinity;
    const q = b * b - a * c; if (q < 0) return Infinity;
    const r = Math.sqrt(q), l = [(-b - r) / a, (-b + r) / a].filter((v) => v > 0);
    return l.length ? Math.min(...l) : Infinity;
}

/** Segundos entre que se la dan y que la puede volver a pedir. */
const PEDIR = 7;
export class RugbyMatch extends Match {
    readonly sport = 'rugby' as const;
    poss: Side = 0;
    pass: Pass | null = null;
    kick: Kick | null = null;
    ruck: Ruck | null = null;
    adv: Advantage | null = null;
    action: Action | null = null;
    /** Pick and go seguidos en esta posesión. */
    picks = 0;
    base: { x: number; z: number; gap: number; kind: 'ruck' | 'scrum' | 'lineout'; think: number; /** Lo que le falta para bajar desde el salto. */ fall?: { x: number; y: number; z: number; t: number }; /** Quién la tiene arriba en el line. */ top?: number } | null = null;
    placeKick: Place | null = null;
    restartInfo: { team: Side; x: number; drop: boolean; power: number; go: number; aim: number } = { team: 0, x: 0, drop: false, power: 0, go: -1, aim: 0 };
    line: { team: Side; x: number; s: number; call: number; guess: number; t: number; /** Cuándo saltó el que saca y cuándo el que marca (-1: todavía en el piso). */ jump: [number, number]; /** Cómo saltaste: 1 a tiempo, -1 a destiempo, 0 sin tocar. */ timed: number; /** El amague: 0 no se hizo, 1 pedido, 2 ya se vio a quién marcan. */ fake: 0 | 1 | 2 } | null = null;
    scrum: { team: Side; x: number; z: number; push: number; /** Último compás en el que empujaste. */ beat: number; /** El envión del último empujón, de -1 a 1: se ve en el montón y se apaga solo. */ surge: number; /** Hasta cuándo se avisa que tocaste a destiempo. */ off: number } | null = null;
    pen: { team: Side; x: number; z: number; why: string; by?: Body; /** No es un penal: la pelota murió en el fondo y se elige entre scrum y salida de 22. */ fondo?: boolean } | null = null;
    /** Hacia dónde sale la patada que se está cargando, desde el frente. En el drop, a qué altura del ancho apunta. */
    private aim = 0; private dropZ = 0;
    /** El pase que sigue al del saltador: sale apenas el nueve la recibe. */
    private then: { side: number; n: number } | null = null;
    /** Pediste el tackle un instante antes de llegar: vale igual. */
    private tBuf = 0;
    /** Apretadas de tackle seguidas, y cuántos errores faltan para volver a explicar por qué. */
    private taps = 0; private told = 0;
    private swapT = 0; // para no cambiar de jugador a cada rato
    /** Por qué se cobró el penal que se está por jugar. */
    get asking() { const p = this.phase === 'penalty' || this.phase === 'touch' ? this.pen : null; return p ? `${p.why}${p.by ? `, ${nameOf(p.by.p)} (${this.teams[p.by.team].name})` : ''}` : ''; }
    phases = 0;
    /** x donde empezó la posesión: para saber cuándo conviene patear. */
    gain = 0;
    private next: (() => void) | null = null;
    private wait = 0;
    maul: Maul | null = null;
    private booked = new Set<string>(); // los que ya tienen amarilla: la segunda es roja
    private evade = 0;
    private evadeCd = 0;
    /** El último esquive de frente fue con la mano. */
    private palm = false;
    /** Segundos en los que la defensa todavía se acuerda del último amague de pase. */
    private sold = 0;
    /** Qué hace el botón según el stick: de costado es finta, derecho es choque. */
    private aBuf = 0;
    private safe = 0; // segundos de gracia después de romper un tackle
    private think = 0;
    private head = 0;
    private clear = false; // el apertura recibe para despejar
    private carried = 0; // x donde recibió el que lleva la pelota
    private lastCarrier = 0;
    private keepOff: { x: number } | null = null; // línea de offside mientras viaja el primer pase
    private ahead: Ahead | null = null;
    /** El que se adelanta a la línea en un ruck: se lo ve salir antes, y ahí se cobra. */
    private eager = -1;
    /** Lo que le queda, en segundos, al que la levantó del ruck antes de que la defensa pueda salir a buscarlo. */
    private burst = 0;
    /** Hasta dónde lo esperan los del costado del ruck, en metros hacia el ingoal rival. */
    private guard = -99;
    /** Hasta dónde vuelve el equipo que hizo el penal mientras se acomoda la pelota. */
    private fall: { team: Side; x: number } | null = null;
    private barred(b: Body) { return !!this.ahead && this.ahead.team === b.team && this.ahead.who.includes(b.i); }
    /** La línea de offside de una formación: el último pie, los cinco o los diez metros, y nunca más atrás que la línea de goal. */
    private offLine(b: { x: number; gap: number }, at: number) { return at * Math.min(b.x * at + b.gap, L); }
    /** Quién se habilita en este instante. */
    private stepAhead() {
        const a = this.ahead; if (!a) return;
        if (this.phase !== 'play') { this.ahead = null; return; }
        const at = this.att(other(a.team)), h = this.ball.holder, c = h >= 0 ? this.bodies[h] : null;
        // El rival corrió cinco metros, o la pasó después de recibir una patada: ya pueden jugar todos.
        if (a.why !== 'penal' && c && c.team !== a.team && (c.x - a.from) * at > 5 || a.why === 'patada' && this.pass) { this.ahead = null; return; }
        const front = a.why === 'ruck' ? 99 : Math.min(99, ...this.squad(a.team).filter((q) => !a.who.includes(q.i)).map((q) => q.x * at));
        a.who = a.who.filter((i) => { const x = this.bodies[i].x * at; return x < a.x * at - 0.2 && front >= x; });
        if (!a.who.length) this.ahead = null;
    }
    /** Uno que no podía jugar lo tacklea igual: penal, y el ataque sigue si le conviene. */
    private infringe(d: Body, c: Body) {
        const a = this.ahead!, at = this.att(c.team); a.who = a.who.filter((i) => i !== d.i);
        if (a.why === 'penal') this.penalty(c.team, at * Math.min(L - 5, Math.max(a.from * at + 10, c.x * at)), c.z, 'No estaba a diez metros', undefined, d);
        else this.penalty(c.team, a.why === 'ruck' ? a.x : c.x, c.z, a.why === 'ruck' ? 'Offside en el ruck' : 'Offside: estaba adelante del pateador', undefined, d);
    }
    /** Choques seguidos sin un pase de manos: la defensa los lee, igual que al pick and go repetido. */
    private solo = 0;
    private moved = false;
    /** Hace cuánto la lleva el mismo, y cuántas veces seguidas metió las manos cada equipo. */
    private alone = 0;
    private hands: [number, number] = [0, 0];
    /** Rucks seguidos ganando metros: a la defensa le cuesta volver a armarse y afuera queda lugar. */
    private roll = 0; private lastRuck = 0;
    private chain = 0; // pases seguidos en esta fase
    private picking = false; // el que lleva la pelota salió del ruck con ella
    private offSide = 0; private offT = 0; // pase a un lado pedido justo antes del golpe
    private spent = false; // el botón de pase ya se usó en un offload: hay que soltarlo
    private brought: Side = 0; // quién metió la pelota en el ingoal
    private broughtBy: Kick['kind'] | null = null; // con qué patada, si fue pateada
    private subsDone = 0;
    /** Sonó la bocina: es la última jugada. */
    endPending = false;
    private firstKick: Side;
    private penCount: [number, number] = [0, 0];

    constructor(home: MatchTeam, away: MatchTeam, opt: MatchOptions) {
        super(home, away, opt);
        this.build();
        this.firstKick = this.rng.chance(0.5) ? 0 : 1;
        if (opt.start) { this.setRestart(this.firstKick, 0, false); this.enter(opt.start); } else if (opt.practice && opt.practice !== 'cancha') this.drill(); else {
            this.setRestart(this.firstKick, 0, false);
            if (opt.practice && this.human >= 0) { this.poss = this.human as Side; this.toBase('ruck', 0, 0, 5); }
        }
    }
    /** Segundos de juego en vivo desde que se entró; si ahora mismo se cumple lo que se pedía; a los cuántos se cumplió por primera vez (-1, nunca) y cuántos se aguantó así. */
    live = 0; made = false; first = -1; held = 0;
    /** Entra con el partido empezado: marcador, reloj y pelota donde diga `s`. */
    private enter(s: LateStart) {
        this.period = 2; this.flip = true; this.clock = s.minute * 60; this.score = [...s.score]; this.subsDone = 2; this.poss = s.poss;
        const at = this.att(s.poss), x = s.x * at;
        for (const b of this.bodies) {
            const own = b.team === s.poss, q = this.slots(b.team)[b.slot];
            b.x = clamp(x + at * (own ? -3 - (1 - q.x) * 14 : 2 + (1 - q.x) * 17), -DEAD + 2, DEAD - 2); b.z = clamp(q.z * 26, -W + 2, W - 2);
            b.vx = b.vz = 0; b.dir = this.att(b.team) > 0 ? 0 : Math.PI;
        }
        if (s.from === 'scrum') this.setScrum(s.poss, x, s.z); else if (s.from === 'line') this.setLine(s.poss, x, s.z < 0 ? -1 : 1); else this.toBase('ruck', x, s.z, 5);
    }
    /** Lo que se pide vale al final: ponerse arriba no corta el partido, hay que sostenerlo. */
    private reach(s: LateStart) {
        this.made = this.score[s.poss] - this.score[other(s.poss)] >= s.need;
        if (this.made && this.first < 0) this.first = this.live;
    }
    /** La jugada que se practica, otra vez desde el principio. */
    private get drilling() { return !!this.opt.practice && this.opt.practice !== 'cancha'; }
    private drill() {
        const t = (this.human < 0 ? 0 : this.human) as Side, at = this.att(t), k = this.opt.practice;
        this.adv = null; this.kick = null; this.pass = null; this.ruck = null; this.maul = null; this.base = null; this.meter = null; this.choices = null; this.picks = 0; this.picking = false; this.drillT = 0;
        for (const b of this.bodies) { b.out = 0; b.lock = 0; b.st = 1; }
        if (k === 'palos' && this.opt.serie) this.tiro(this.opt.serie, t, at);
        else if (k === 'palos') this.setPlace('pen', t, at * this.rng.float(8, L - 14), this.rng.float(-W + 8, W - 8));
        else if (k === 'scrum') this.setScrum(t, at * 15, this.rng.float(-14, 14));
        else this.setLine(t, at * this.rng.float(18, L - 8), this.rng.chance(0.5) ? 1 : -1);
    }
    private drillT = 0;
    /** Cómo salió cada patada de la serie. */
    tiros: boolean[] = [];
    get adentro() { return this.tiros.filter(Boolean).length; }
    /** Sirve la patada que sigue de la serie; después de la última, termina. */
    private tiro(s: Serie, t: Side, at: 1 | -1) {
        const n = this.tiros.length, q = s.tiros[n], last = n === s.tiros.length - 1;
        if (!n && s.partido) this.score = [...s.partido];
        if (!q) {
            const won = this.adentro >= s.piden;
            this.placeKick = null; this.endPending = false; this.play('long'); if (won) this.play('roar');
            for (const b of this.bodies) this.pose(b, (b.team === t) === won ? 'joy' : 'sad');
            this.cam = 'joy'; this.camAt = null; this.go('end'); this.over = true; return;
        }
        // El viento viene dicho para el que ataca: de cada lugar se ve distinto, pero es el mismo.
        this.wind = { x: q.viento[0] * at, z: q.viento[1] * at };
        if (q.minuto !== undefined) { this.period = 2; this.clock = q.minuto * 60; this.endPending = last; }
        this.setPlace('pen', t, at * (L - q.fondo), at * q.lado);
        this.say(`Patada ${n + 1} de ${s.tiros.length}`, s.partido ? this.comoVa(t, last) : this.adentro ? `Llevás ${this.adentro} adentro` : undefined);
    }
    private comoVa(t: Side, last = false) {
        const d = this.score[t] - this.score[other(t)];
        if (d > 0) return last ? `Última jugada, ganás por ${d}` : `Ganás por ${d}`;
        if (d < 0) return last ? `Última jugada, perdés por ${-d}` : `Perdés por ${-d}`;
        return 'Están empatados';
    }
    /** Primeros pasos: deja servida la jugada que se está enseñando. */
    lesson(k: 'correr' | 'pase' | 'finta' | 'patada' | 'defensa' | 'tanto') {
        const t = (this.human < 0 ? 0 : this.human) as Side, at = this.att(t), d = other(t);
        this.adv = null; this.kick = null; this.pass = null; this.ruck = null; this.maul = null; this.meter = null; this.choices = null; this.limping = []; this.next = null; this.over = false;
        for (const b of this.bodies) { b.out = 0; b.lock = 0; b.cd = 0; b.st = 1; this.pose(b, 'move'); }
        this.poss = k === 'defensa' ? d : t; this.phases = 0;
        const x = k === 'tanto' ? at * (L - 14) : 0;
        for (const b of this.bodies) {
            const own = b.team === this.poss, dir = this.att(this.poss), s = this.slots(b.team)[b.slot];
            b.x = clamp(x + dir * (own ? -3 - (1 - s.x) * 14 : k === 'correr' || k === 'pase' || k === 'patada' ? 16 + (1 - s.x) * 8 : 9 + (1 - s.x) * 8), -DEAD + 2, DEAD - 2);
            // Para aprender a apoyarla, la defensa viene de atrás y tarda en arrancar: queda uno solo por delante, abierto.
            if (k === 'tanto' && !own && b.slot !== 0) { b.x = x - dir * (9 + (1 - s.x) * 8); b.lock = 5; } else if (k === 'tanto' && !own) b.lock = 1.8;
            b.z = clamp(s.z * 26 + (k === 'tanto' && !own ? Math.sign(s.z || 1) * 7 : 0), -W + 2, W - 2); b.vx = b.vz = 0; b.dir = this.att(b.team) > 0 ? 0 : Math.PI;
        }
        const c = this.at(this.poss, 11); c.x = x; c.z = 0;
        for (const [n, z] of [[9, -7], [this.seven ? 14 : 12, 7]] as [number, number][]) { const m = this.at(this.poss, n); m.x = x - this.att(this.poss) * 3; m.z = z; }
        this.enterPlay(); this.ball.x = c.x; this.ball.z = 0; this.give(c);
    }
    /** Para practicar la pesca: un ruck rival recién armado, con dos tuyos llegando. */
    servirRuck() {
        this.lesson('defensa'); const c = this.bodies[this.ball.holder], at = this.att(c.team), l = this.squad(this.human as Side).filter((b) => b.num < 8);
        l.slice(0, 2).forEach((b, i) => { b.x = b.tx = c.x + at * 2.2; b.z = b.tz = c.z + (i ? 1 : -1); });
        this.phases = 2; this.hands = [0, 0]; this.pose(c, 'fall', 1.6); this.setRuck(c);
    }

    /** Siete contra siete: mismas leyes de juego, otra cancha para correr y otro reloj. */
    get seven() { return this.bodies.length < 20; }
    /** De diez o de doce: las leyes del quince con menos gente. */
    private get corto() { return this.bodies.length < 30; }
    private get half() { return this.seven ? HALF7 : this.bodies.length === 20 ? HALF10 : this.corto ? HALF12 : HALF; }
    /** Qué parte del partido ya se jugó: 0 a 1. */
    private get done() { return this.clock / (this.half * 2); }
    /** El que cumple un puesto. En el seven faltan varios: contesta el más parecido. */
    protected override get kind() { return this.seven ? 'seven' as const : 'rugby' as const; }
    at(t: Side, num: number): Body {
        if (!this.corto) return super.at(t, num);
        const l = this.squad(t);
        return l.slice().sort((a, b) => Math.abs(a.num - num) - Math.abs(b.num - num) || a.i - b.i)[0];
    }
    /** Después de sumar: en el XV saca el que recibió los puntos; en el seven, el que los hizo. En el tiempo extra ya ganó. */
    private kickoff(scorer: Side) { if (this.period > 2) this.endHalf(); else this.setRestart(this.seven ? scorer : other(scorer), 0, false); }
    /** Cuánto se lleva jugando después de la bocina. */
    private extra = 0;
    /** Última jugada: el que gana la saca, salvo que un try más le deje el bonus. En el primer tiempo la saca cualquiera si a los pocos segundos no llegó al try, pero no si está cerca. */
    private closing(t: Side) {
        if (!this.endPending || this.period > 2) return false;
        // El pase va para atrás: con la pelota en juego se mira desde más lejos, para que el apertura no se arrepienta al recibirla.
        const cerca = this.ball.x * this.att(t) > L - (this.phase === 'play' ? 34 : 22);
        return this.period === 2 ? this.score[t] > this.score[other(t)] && !this.porBonus(t, cerca) : this.extra > (cerca ? 45 : 14);
    }
    /** Ganando con la bocina sonada, ¿vale seguir? Si le falta un solo try para el bonus y perderla no le cuesta el partido: le saca más de un try convertido, o está a metros del ingoal. */
    private porBonus(t: Side, cerca: boolean) {
        const b = this.opt.knockout ? 'no' : this.opt.bonus ?? 'cuatro', n = (s: Side) => this.scores.filter((q) => q.team === s && q.kind.startsWith('Try')).length;
        if (this.seven || this.extra > 60 || !(b === 'cuatro' ? n(t) === 3 : b === 'tres' && n(t) - n(other(t)) === 2)) return false;
        return cerca || this.score[t] - this.score[other(t)] > (this.opt.tryPts ?? 5) + 2;
    }
    /** Sonó la bocina del final y todavía le sirve sumar, para darlo vuelta, empatarlo o por el bonus: no la regala con el pie. */
    private ultima(t: Side) { return this.endPending && this.period === 2 && !this.closing(t); }
    /** Un drop lo empata o lo gana, y no queda tiempo para mucho más. */
    private wantsDrop(t: Side) { const d = this.score[t] - this.score[other(t)]; return d <= 0 && d >= -3 && (this.done > 0.93 || this.endPending) && this.period >= 2 && Math.abs(this.base!.z) < 18; }
    private dropAsked = false;
    private chasing(t: Side) { return this.score[t] < this.score[other(t)] && this.done > 0.87; }
    get minute() { return this.clock / 60; }
    get whole() { return this.half * 2; }
    /** En rugby la diferencia entre un pilar y una punta se tiene que ver: más distancia entre lentos y rápidos que en hockey. */
    override topSpeed(b: Body): number {
        const yo = this.opt.mio?.team ?? this.human, cpu = yo !== -1 && b.team !== yo ? this.cpu.speed : 1;
        return (4.7 + b.vel * 4.9) * (0.82 + 0.18 * b.st) * cpu * (this.wet ? WET.fast : 1);
    }
    /** El que defiende cerca de la pelota está en puntas de pie, listo para salir. */
    protected override spring(b: Body): number { return this.poss !== b.team && Math.hypot(b.x - this.ball.x, b.z - this.ball.z) < 14 ? 9 : super.spring(b); }
    private open(x: number, z: number, t: Side) { return this.pressure(t, x, z); }
    /** En pasto mojado, frenar o doblar lanzado cuesta más. Arrancar y seguir derecho, lo mismo que siempre. */
    protected override push(b: Body, wx: number, wz: number, acc = 13) {
        if (this.wet) {
            const v = Math.hypot(b.vx, b.vz), ax = wx - b.vx, az = wz - b.vz, a = Math.hypot(ax, az);
            if (v > 2 && a > 0.01) acc *= 1 - WET.turf * clamp((v - 2) / 3, 0, 1) * (1 - Math.max(0, (ax * b.vx + az * b.vz) / (a * v)));
        }
        super.push(b, wx, wz, acc);
    }

    /* ================= paso ================= */
    /* ================= tu jugador ================= */
    /** El que se maneja en «Tu jugador», mientras esté en la cancha. */
    get mio(): Body | null { const q = this.opt.mio; return (q && this.bodies.find((b) => b.team === q.team && b.p.id === q.id && b.out <= 0)) || null; }
    /** Hace cuánto la pidió: el que la lleva se la da si puede. */
    private pide = 0;
    /** Cuánto falta para poder pedirla otra vez: el equipo no juega solo para él. */
    private yaFue = 0;
    /** Si lo que pasa ahora lo decide él: la tiene, defiende, patea o está en la formación. Lo demás lo juega la máquina. */
    private leToca(u: Body): boolean {
        const t = u.team, h = this.ball.holder;
        switch (this.phase) {
            case 'play': return this.pass ? this.pass.to === u.i || this.bodies[this.pass.to].team !== t : h < 0 || h === u.i || this.bodies[h].team !== t;
            case 'base': return this.poss !== t || (u === this.half9() && this.base?.top === undefined);
            case 'ruck': return this.poss !== t && this.inRuck(t).includes(u);
            case 'scrum': return u.num < 8;
            case 'restart': return this.restartInfo.team === t && u.num === 9;
            case 'place': return this.placeKick?.team === t && this.lastCarrier === u.i;
            case 'penalty': return this.pen?.team === t && !this.pen.fondo && this.pateador(t) === u;
            case 'touch': return true; // solo se llega si lo patea él
            default: return false;
        }
    }
    /** Para el que arranca de suplente: juega la máquina hasta ese minuto y, en la primera pausa, entra él; si no hay pausa, a los pocos minutos entra igual. Devuelve si pudo entrar. */
    entraEn(minuto: number): boolean {
        const q = this.opt.mio, idle = emptyInput(); if (!q || this.mio) return false;
        for (let n = 0; n < 200_000 && !this.over; n++) {
            if (this.phase === 'half') { this.resume(); continue; }
            if (this.minute >= minuto && (['dead', 'scrum', 'line', 'restart'].includes(this.phase) || (this.minute > minuto + 4 && this.phase === 'base'))) {
                const l = this.teams[q.team].players, k = l.findIndex((p) => p.id === q.id), p = l[k], de = this.squad(q.team).filter((b) => b.anim !== 'bind' && b.i !== this.ball.holder).sort((a, b) => ovrAt(p, b.pos) - ovrAt(p, a.pos) || a.i - b.i);
                for (const b of de.filter((x) => x.pos === p.pos).concat(de)) if (this.substitute(q.team, b.slot, k)) return true;
                return false;
            }
            this.step(idle);
        }
        return false;
    }
    private pase: RugbyMatch['pass'] = null;
    private pateador(t: Side) { return this.squad(t).slice().sort((a, b) => b.pie - a.pie || a.i - b.i)[0]; }
    private turno() { const q = this.opt.mio; if (!q) return; const u = this.mio, va = !!u && this.leToca(u); this.human = va ? q.team : -1; this.ctl = va ? u!.i : -1; }
    /** Está cerca de un ruck y todavía puede meterse. */
    private puedeEntrar(u: Body) { const r = this.ruck; return this.phase === 'ruck' && !!r && !r.joined.includes(u.i) && u.lock <= 0 && u.num !== 8 && Math.hypot(u.x - r.x, u.z - r.z) < 13 && r.joined.filter((i) => this.bodies[i].team === u.team).length < (this.seven ? 3 : RUCK_MAX); }
    /** Lo que hace cuando la jugada la lleva otro: corre donde quiere, la pide o se mete en el ruck. Con el stick quieto va a su lugar solo. */
    private suelto(u: Body, inp: Input, was: [number, number]) {
        const libre = u.lock <= 0 && u.anim !== 'bind' && !this.ruck?.joined.includes(u.i), nuestra = this.poss === u.team;
        if (this.pide > 0) this.pide -= DT;
        if (this.yaFue > 0) this.yaFue -= DT;
        if ((inp.a.hit || inp.pass) && nuestra && this.yaFue <= 0 && (this.phase === 'play' || this.phase === 'base' || this.phase === 'ruck')) this.pide = 1.1;
        if (inp.c.hit && this.puedeEntrar(u)) {
            const r = this.ruck!, at = this.att(u.team), n = r.joined.filter((i) => this.bodies[i].team === u.team).length;
            u.tx = r.x - at * (0.75 + Math.floor(n / 2) * 0.55); u.tz = r.z + (n === 0 ? 0 : n % 2 ? 0.6 : -0.6); r.joined.push(u.i); return;
        }
        if (libre && Math.hypot(inp.mx, inp.mz) > 0.12 && ['play', 'base', 'ruck'].includes(this.phase)) {
            const at = this.att(this.poss), b = this.base; [u.vx, u.vz] = was;
            this.userRun(u, inp, this.phase === 'play' || !b ? undefined : nuestra ? b.x - at * 1.2 : this.offLine(b, at));
        }
        if (this.pide <= 0 || !libre || !nuestra) return;
        const legal = (c: Body) => { const back = (c.x - u.x) * this.att(u.team), lat = Math.abs(u.z - c.z); return back > 0.2 && back < 17 && lat < 23 && lat > 1.2; };
        if (this.phase === 'play' && this.ball.holder >= 0) {
            const c = this.bodies[this.ball.holder];
            // Se la dan apenas pueden, no en el mismo instante; y nunca si ya está para apoyar.
            if (c !== u && c.lock <= 0 && this.pide < 0.95 && c.x * this.att(c.team) < L - 5 && legal(c)) { this.pide = 0; this.yaFue = PEDIR; this.throwTo(c, u); }
        } else if (this.phase === 'base' && this.base?.top === undefined && legal(this.half9())) { this.sale = u.i; this.pide = 0.5; }
    }

    step(raw: Input) { this.paso(raw); this.turno(); }
    private paso(raw: Input) {
        const input = this.pizarra(this.fresh(raw, this.poss !== this.human ? 'def' : this.phase === 'play' && this.ball.holder < 0 && !this.pass ? 'suelta' : 'con'));
        this.sfx.length = 0;
        if (this.over) { this.idleAll(); this.integrate(DEAD + 2, W + 3); return; }
        this.turno(); if (this.pase !== this.pass) { this.pase = this.pass; if (this.opt.mio && this.pass && this.pass.to === this.mio?.i) { this.yaFue = PEDIR; this.pide = 0; } }
        const yo = this.human < 0 ? this.mio : null, venia: [number, number] = yo ? [yo.vx, yo.vz] : [0, 0];
        this.pt += DT; if (!input.b.down && !input.b.up) this.aiming = false;
        if (this.phase === 'play' || this.phase === 'base' || this.phase === 'ruck') for (const b of this.bodies) if (b.anim === 'sad' && b.at > 0.8) this.pose(b, 'move'); // se lamenta un instante y vuelve a jugar
        if (this.drilling && ['play', 'ruck', 'base'].includes(this.phase) && (this.drillT += DT) > 9) { this.play('whistle'); this.dead(0.8, () => this.drill()); }
        if (!this.opt.practice && ['play', 'ruck', 'base', 'scrum', 'line'].includes(this.phase) && !(this.phase === 'scrum' && this.pt < 0)) { // mientras el scrum se arma, el reloj espera
            const g = (DT * this.half * 2) / this.opt.seconds;
            this.live += DT; if (this.made) this.held += DT;
            this.clock = Math.min(this.half * this.period, this.clock + g); // sonó la bocina: se juega la última, pero el reloj queda quieto
            if (this.endPending) this.extra += DT;
            this.stats[this.poss].poss += DT;
            this.stats[this.ball.x * this.att(0) > 0 ? 0 : 1].terr += DT;
            this.benchTime(g); this.tire(g);
            if (this.subsDone === 0 && this.done > 0.65) { this.subsDone = 1; this.cpuSubs(this.seven ? 2 : 3); }
            if (this.subsDone === 1 && this.done > 0.79) { this.subsDone = 2; this.cpuSubs(this.seven ? 2 : 3); }
        }
        if (!this.endPending && this.clock >= this.half * this.period && this.phase !== 'half') {
            this.endPending = true;
            this.say('Última jugada', 'Cuando la pelota muere, termina el tiempo', 'info');
            this.play('horn');
        }
        if (this.evade > 0) this.evade -= DT;
        if (this.evadeCd > 0) this.evadeCd -= DT;
        if (this.sold > 0) this.sold -= DT;
        if (this.fooled > 0) this.fooled -= DT;
        if (this.safe > 0) this.safe -= DT;
        this.aBuf = input.a.hit ? 0.3 : Math.max(0, this.aBuf - DT);
        if (this.spent && !input.side && !input.a.down && !input.a.up) this.spent = false;
        if (input.side && !this.spent) { this.offSide = input.side; this.offT = 0.3; } else this.offT = Math.max(0, this.offT - DT);
        this.action = null;
        const inside = () => Math.abs(this.ball.holder >= 0 ? this.bodies[this.ball.holder].x : this.ball.x) > L;
        const wasIn = inside(), by = this.ball.holder >= 0 ? this.bodies[this.ball.holder].team : this.pass ? this.bodies[this.pass.from].team : this.kick?.team ?? this.poss, how = this.ball.holder < 0 && this.kick ? this.kick.kind : null;
        if (this.tBuf > 0) this.tBuf -= DT;
        if (this.swapT > 0) this.swapT -= DT;
        for (const b of this.bodies) if (b.lift > 0 && b.anim !== 'jump') b.lift = Math.max(0, b.lift - DT * 3.4);
        this.stepAdvantage(); this.stepAhead();
        if (this.gastado) { if (input.b.down || input.b.up) input.b = { down: false, hit: false, up: false, held: 0 }; else this.gastado = false; }
        this.hacia = costado(input);
        switch (this.phase) {
            case 'restart': this.stepRestart(input); break;
            case 'play': this.stepPlay(input); break;
            case 'ruck': this.stepRuck(input); break;
            case 'base': this.stepBase(input); break;
            case 'maul': this.stepMaul(input); break;
            case 'scrum': this.stepScrum(input); break;
            case 'line': this.stepLine(input); break;
            case 'penalty': this.stepPenalty(input); break;
            case 'touch': this.stepTouch(input); break;
            case 'place': this.stepPlace(input); break;
            case 'dead': this.stepDead(); break;
        }
        if (this.opt.start) this.reach(this.opt.start);
        if (yo && yo.out <= 0) this.suelto(yo, input, venia);
        this.integrate(DEAD + 1.5, W + 2.5);
        const h = this.ball.holder;
        if (h >= 0) {
            const c = this.bodies[h];
            this.ball.x = c.x + Math.cos(c.dir) * 0.35; this.ball.z = c.z + Math.sin(c.dir) * 0.35; this.ball.y = c.anim === 'fall' ? 0.25 : 1.05;
            // Recién recibida: termina de llegar a las manos en lugar de saltar.
            const g = this.grip;
            if (g) { g.t += DT; const k = Math.max(0, 1 - g.t / g.T); this.ball.x += g.x * k; this.ball.y += g.y * k; this.ball.z += g.z * k; if (!k) this.grip = null; }
        } else this.grip = null;
        for (const t of [0, 1] as Side[]) {
            const now = this.ball.x * this.att(t) < -(L - 22);
            if (!now || !['play', 'base', 'dead'].includes(this.phase)) this.back22[t] = false;
            else if (!this.was22[t]) this.back22[t] = by === t && this.phase === 'play';
            this.was22[t] = now;
        }
        if (!wasIn && inside()) { this.brought = by; this.broughtBy = how; }
    }
    /** Qué hace cada botón ahora mismo, para que la pantalla no tenga que adivinarlo. */
    get buttons(): [string, string, string, string] { const [a, b, c] = this.main(); return [this.opt.mio && a === 'Cambiar' ? '' : a, b, this.opt.mio && c === 'Presionar' ? '' : c, this.poss === this.human && (this.phase === 'play' ? this.canDrop(this.bodies[this.ball.holder]) : this.canCall()) ? 'Drop' : '']; }
    private main(): [string, string, string] {
        if (this.opt.mio && this.human < 0) {
            const u = this.mio; if (!u) return ['', '', ''];
            const nuestra = this.poss === u.team, entra = this.puedeEntrar(u) ? 'Entrar al ruck' : '';
            return [nuestra && this.yaFue <= 0 && !this.ruck?.joined.includes(u.i) && ['play', 'base', 'ruck'].includes(this.phase) ? 'Pedirla' : '', '', entra];
        }
        const mine = this.poss === this.human;
        switch (this.phase) {
            case 'line': return [this.line && this.line.t >= 0 && this.line.jump[this.line.team === this.human ? 0 : 1] < 0 ? 'Saltar' : '', '', ''];
            case 'dead': case 'penalty': case 'half': case 'end': return ['', '', ''];
            case 'ruck': return ['Sumar gente', !mine && !this.ruck?.fished && this.inRuck(this.human as Side).length ? 'Pescar' : '', mine ? (this.tres(this.hacia) ? 'Grupo de tres' : 'Entrar con ella') : ''];
            case 'scrum': return ['Empujar', '', ''];
            // Si patea el rival no hay nada para apretar: solo ubicarse.
            case 'restart': return ['', this.restartInfo.team === this.human ? 'Patear' : '', ''];
            case 'touch': return ['', this.pen?.team === this.human ? 'Patear' : '', ''];
            case 'place': return ['', this.placeKick?.team === this.human ? 'Patear' : '', ''];
            case 'maul': return ['Empujar', mine ? (this.hacia ? 'Por el costado' : 'Sacarla') : '', ''];
            // El nueve recién llega: los botones siguen donde estaban hasta que se lo ve parado con la pelota.
            case 'base': if (this.espera) return ['Sumar gente', '', this.tres(this.hacia) ? 'Grupo de tres' : 'Entrar con ella'];
                return mine ? ['Pase', this.base?.top !== undefined ? '' : 'Patear', this.base?.kind === 'lineout' && !this.seven ? 'Maul' : this.base?.kind === 'scrum' && !this.seven ? (this.hacia ? 'Ocho y nueve' : 'Sale el ocho') : this.tres(this.hacia) ? 'Grupo de tres' : 'Entrar con ella'] : ['Cambiar', 'Tackle', 'Presionar'];
        }
        if (this.phase === 'play' && this.ball.holder < 0 && !this.pass) return ['Cambiar', this.canToe() ? 'Patear' : '', ''];
        if (mine && this.action?.id === 'apoyar') return ['Apoyar', '', '']; // en el ingoal no hay otra cosa para hacer
        if (mine && this.action?.id === 'anular') return ['Anular', 'Patear', ''];
        return mine ? [this.action?.label ?? 'Pase', 'Patear', this.trick()] : ['Cambiar', 'Tackle', 'Presionar'];
    }
    /** El nombre de la jugada con lo que vale el que la lleva: así se sabe con quién conviene. */
    private trick() {
        const c = this.bodies[this.ball.holder];
        return c ? `Finta ${Math.round(stepOf(c) * 100)}` : '';
    }
    /** El choque va en su propio botón. La jugada de los backs no se anuncia: la pide quien tiene un botón para llamarla (O o el gatillo) y recién ahí aparece. */
    get bump() {
        const c = this.bodies[this.ball.holder];
        return this.phase === 'play' && this.poss === this.human && c && this.action?.id !== 'apoyar' && this.action?.id !== 'anular' ? `Choque ${Math.round(powerOf(c) * 100)}` : '';
    }

    /** El esquive tarda en volver. */
    get cooling() { return this.phase === 'play' && this.poss === this.human && this.evadeCd > 0; }
    /** Si hay a quién pasarle de cada lado (hacia z negativo y hacia z positivo). */
    get sides(): [boolean, boolean] {
        const h = this.ball.holder;
        if (this.poss !== this.human) return [false, false];
        if (this.base?.top !== undefined && this.phase === 'base') return [true, true];
        const can = (d: number) => ((this.phase === 'base' || this.phase === 'ruck') && this.base ? !!this.baseReceiver(d, 1, true) : h >= 0 && !!this.receiver(this.bodies[h], d, 1));
        return [can(-1), can(1)];
    }

    /* ================= ventaja ================= */
    private giveAdvantage(a: Omit<Advantage, 't' | 'had' | 'rucks'>) {
        this.adv = { ...a, t: 0, had: false, rucks: 0 }; this.cobra('ventaja', a.team);
    }
    private stepAdvantage() {
        const a = this.adv;
        if (!a || !['play', 'ruck', 'base'].includes(this.phase)) return;
        a.t += DT;
        const lim = ADV[a.kind], gain = (this.ball.x - a.x) * this.att(a.team), tiene = this.poss === a.team && (this.ball.holder >= 0 || this.phase !== 'play');
        if (tiene) a.had = true;
        if (this.kick && !this.kick.bounced) return; // un drop en el aire se deja terminar
        // Los metros valen con la pelota en la mano: la que se pateó todavía no es de nadie.
        if (tiene && gain > lim.m) { this.adv = null; this.say('Ventaja ganada', undefined, this.toneFor(a.team)); }
        else if (!a.had && a.t > 2.4) this.back();
        // Un ruck no la corta: recién con el último que le toca, cuando la pelota ya está para salir. Y nunca es eterna.
        else if ((a.rucks >= lim.rucks && this.phase === 'base') || a.t > 45) this.back();
    }
    /** No hubo ventaja: se vuelve a la falta original. */
    private back() {
        const a = this.adv!;
        this.adv = null; this.ball.holder = -1; this.pass = null; this.meter = null;
        if (a.kind === 'penal') { this.whistle(a.team, a.x, a.z, a.why, a.who, a.by, true); return; }
        this.play('whistle');
        this.cobra('lado', a.team); this.say('Scrum', `No hubo ventaja: se vuelve al ${a.why}`, this.toneFor(a.team));
        this.stop(() => this.setScrum(a.team, a.x, a.z));
    }

    /* ================= ingoal propio ================= */
    /** Pelota apoyada por el que defiende. La sanción depende de quién la metió ahí. */
    private annul(c: Body) {
        const at = this.att(c.team), z = c.z, rival = other(c.team);
        if (this.adv?.team === c.team) { this.back(); return; }
        this.pose(c, 'dive', 0.8);
        this.play('whistle');
        this.ball.holder = -1;
        if (this.brought === c.team) { this.say('Anulada', 'La entró su equipo: scrum a cinco', this.toneFor(rival)); this.stop(() => this.setScrum(rival, -at * (L - 5), z)); }
        else if (this.broughtBy === 'restart') { this.say('Anulada', 'Scrum en el medio', this.toneFor(c.team)); this.stop(() => this.setScrum(c.team, 0, 0)); }
        else if (this.broughtBy === 'drop') { this.say('Anulada', 'Salida de 22'); this.stop(() => this.setRestart(c.team, -at * (L - 22), true)); }
        else { this.say('Anulada', 'Salida desde la línea de goal'); this.stop(() => this.setRestart(c.team, -at * L, true)); }
    }

    /* ================= pelota muerta ================= */
    private dead(wait: number, next: () => void) {
        this.go('dead');
        this.wait = wait; this.next = this.drilling ? () => this.drill() : next;
        this.pass = null; this.ruck = null; this.maul = null; this.base = null; this.keepOff = null; this.adv = null; this.picks = 0; this.picking = false;
        this.ahead = null; this.eager = -1; this.burst = 0; this.fall = null; this.prep = null;
    }
    private limping: Body[] = [];
    /** Se lastimó: sigue rengueando hasta que se corta el juego. */
    private hurt(b: Body) { if (!this.limping.includes(b)) { this.limping.push(b); b.vel *= 0.5; } }
    /** Con el juego parado entra el médico: el lastimado sale y no vuelve. */
    private medic(b: Body) {
        const pl = this.teams[b.team].players, S = this.bodies.length / 2, name = nameOf(b.p);
        this.injured.add(b.p.id);
        const k = pl.map((p, i) => ({ p, i })).filter((q) => q.i >= S && q.p && this.canEnter(q.p)).sort((x, y) => ovrAt(y.p, b.pos) - ovrAt(x.p, b.pos) || x.i - y.i)[0];
        if (k && this.substitute(b.team, b.slot, k.i)) this.say('Lesión', `${name} no puede seguir. Entra ${nameOf(k.p)}`, this.human === b.team ? 'bad' : 'info');
        else { b.out = 1e9; this.say('Lesión', `${name} no puede seguir y no quedan cambios`, this.human === b.team ? 'bad' : 'info'); }
    }
    private stepDead() {
        if (this.kick) this.fly();
        const f = this.fall, back = f ? this.att(other(f.team)) : 1; this.stepFiesta();
        for (const b of this.bodies) if (b.lock <= 0 && b.anim !== 'joy') {
            // Vuelven a los diez metros; el que quedó adentro de su ingoal sube hasta la línea.
            const to = !f || f.team !== b.team ? b.x : (f.x - b.x) * back > 0.3 ? f.x : back * Math.min(b.x * back, L), go = Math.abs(to - b.x) > 0.3;
            b.tx = to; b.tz = b.z; this.seek(b, go ? 1 : 0.3);
        }
        if (this.pt >= this.wait && this.limping.length) { const b = this.limping.shift()!; if (b.out <= 0) { this.medic(b); this.pt = 0; this.wait = 1.8; } return; }
        if (this.pt >= this.wait) { const n = this.next; this.next = null; this.kick = null; n?.(); }
    }
    private idleAll() { for (const b of this.bodies) { b.tx = b.x; b.tz = b.z; this.seek(b, 0.3); } }
    /** La pelota murió: si ya sonó la bocina, termina el tiempo. */
    private stop(next: () => void, wait = 1.1) {
        if (this.endPending) this.dead(wait + 0.4, () => this.endHalf());
        else this.dead(wait, next);
    }
    private endHalf() {
        this.endPending = false; this.extra = 0;
        this.meter = null; this.choices = null;
        if (this.period === 1) {
            this.period = 2; this.flip = true; this.clock = this.half;
            this.play('long');
            this.say('Entretiempo', `${this.teams[0].short} ${this.score[0]} - ${this.score[1]} ${this.teams[1].short}`);
            for (const b of this.bodies) b.st = clamp(b.st + 0.25, 0, 1);
            this.go('half');
            return;
        }
        if (this.seven && this.opt.knockout && this.score[0] === this.score[1] && this.period < 5) {
            this.period++; this.flip = !this.flip; this.play('long');
            this.say('Tiempo extra', 'El primero que suma, gana');
            this.setRestart(this.rng.chance(0.5) ? 0 : 1, 0, false);
            return;
        }
        if (this.opt.knockout && this.score[0] === this.score[1]) {
            // Mata-mata empatado: definición a los palos, resuelta por el mejor pie de cada lado.
            const kicker = (t: Side) => Math.max(...this.squad(t).map((b) => b.pie));
            const a = kicker(0) + this.rng.float(0, 0.35), b = kicker(1) + this.rng.float(0, 0.35);
            const w: Side = a >= b ? 0 : 1;
            this.tiebreak = w;
            this.say('Definición a los palos', `Pasa ${this.teams[w].name}`, this.toneFor(w));
        } else {
            const d = this.score[0] - this.score[1];
            const w: Side = d > 0 ? 0 : 1;
            this.say('Final del partido', d === 0 ? 'Empate' : `Ganó ${this.teams[w].name}`, d === 0 ? 'info' : this.toneFor(w));
        }
        this.play('long');
        const win = this.winner();
        for (const b of this.bodies) if (b.out <= 0) { b.lock = 0; this.pose(b, b.team === win ? 'joy' : 'sad'); }
        this.cam = 'joy'; this.camAt = null;
        this.go('end');
        this.over = true;
    }
    resume() { if (this.phase === 'half') this.setRestart(other(this.firstKick), 0, false); }

    /* ================= salidas ================= */
    private setRestart(team: Side, x: number, drop: boolean) {
        this.go('restart');
        this.cam = 'tv'; this.camAt = null; this.kick = null; this.pass = null; this.ruck = null; this.maul = null; this.base = null;
        this.restartInfo = { team, x, drop, power: 0, go: -1, aim: 0 };
        this.poss = team;
        const at = this.att(team), P = this.seven ? KICKOFF7 : KICKOFF;
        this.aim = 0;
        for (const b of this.bodies) {
            if (b.out > 0) continue;
            const own = b.team === team, [d, z] = P[own ? 0 : 1][b.num] ?? [20, 0];
            // Las puntas, cada una de su lado.
            const side = !this.seven && (b.num === 10 || b.num === 13) ? Math.sign(this.slots(b.team)[b.slot].z || 1) * this.att(b.team) * at : 1;
            b.x = clamp(own ? x - at * d : x + at * d, -DEAD + 2, DEAD - 2); b.z = z * side;
            b.vx = b.vz = 0; b.lock = 0; b.lift = 0; b.dir = own === at > 0 ? 0 : Math.PI;
            this.pose(b, 'move');
        }
        const k = this.at(team, 9);
        k.x = x - at * 1.2; k.z = 0;
        this.ball = { x: x - at * 0.4, y: 0.2, z: 0, vx: 0, vy: 0, vz: 0, holder: -1, spin: 0 };
        this.ctl = team === this.human ? k.i : this.human >= 0 ? this.at(this.human as Side, 14).i : -1;
    }
    /** Hasta dónde llega una salida larga: la cámara se abre para eso antes de cargar y no hace falta que corra detrás de la marca. */
    longest: { x: number; z: number } | null = null;
    private stepRestart(inp: Input) {
        const r = this.restartInfo, at = this.att(r.team), k = this.at(r.team, 9);
        let shot = -1, aim = 0;
        // Al empezar cada tiempo se avisa cómo sopla: en el otro va a ser al revés.
        const windy = this.wet && this.human >= 0 && this.pt < 0.05 && this.clock === (this.period - 1) * this.half;
        if (r.team === this.human) {
            if (windy) this.say('Cancha mojada', this.breeze());
            if (inp.b.down) r.power = Math.min(1, inp.b.held / FULL);
            this.meter = { kind: 'power', v: r.power, label: 'Mantené Patear, apuntá y soltá' };
            this.steer(inp, at, 0.85);
            aim = this.aim;
            const [mx, mz] = this.dropSpot(r.x, at, inp.b.down ? r.power : 0.45, aim, k.leg), [fx, fz] = this.dropSpot(r.x, at, Math.max(0.9, r.power), aim, k.leg); this.mark = { x: mx, z: mz, r: 1.7 }; this.longest = { x: fx, z: fz };
            if (inp.b.up && this.pt > 0.3) shot = Math.max(0.05, r.power);
            else if (this.pt > 14 && !inp.b.down) shot = 0.6;
        } else if (this.pt < 0.05 && this.human >= 0) this.say(`Patea ${this.teams[r.team].name}`, this.opt.start && this.made ? 'Ahora aguantá hasta el final' : windy ? this.breeze() : 'Ubicate para recibirla', 'info');
        else if (this.pt > 1.4) { shot = this.rng.float(0.3, 0.75); aim = this.rng.float(-0.15, 0.75); }
        // Toda salida se patea de drop: la tiene en las manos, la suelta y le pega cuando pica.
        if (r.go < 0) {
            this.pose(k, 'drop'); Object.assign(this.ball, dropBall(k));
            if (shot >= 0) { r.go = shot; r.aim = aim; this.meter = null; }
            return;
        }
        Object.assign(this.ball, dropBall(k)); this.meter = null;
        if (k.at < DROP) return;
        shot = r.go; aim = r.aim;
        this.play('kick');
        const [lx, lz] = this.dropSpot(r.x, at, shot, aim, k.leg);
        this.launch('restart', r.team, lx, lz, 1.9 + shot * 1.1, k);
        this.enterPlay();
        this.phases = 0;
    }

    /** Cómo le sopla al que juega. */
    private breeze() { const { x, z } = this.wind, a = x * this.att(this.human as Side); return BREEZE[Math.hypot(x, z) > 4 ? 1 : 0][Math.abs(z) > Math.abs(x) ? 2 : a > 0 ? 0 : 1]; }
    /** Dónde cae la salida según fuerza y dirección. Nunca antes de los diez metros. */
    private dropSpot(x: number, at: number, pw: number, aim: number, leg: number): [number, number] {
        const D = 13 + pw * metros(FAR.start, leg);
        return [clamp(x + at * Math.max(12, D * Math.cos(aim)), -DEAD + 1, DEAD - 1), clamp(D * Math.sin(aim) * 1.1, -W - 2, W + 2)];
    }
    /** Hacia dónde se pide la patada: lo que se arrastró el botón o, si no, para donde va el stick. Nada si no pide nada o si va para atrás. */
    private wanted(inp: Input, at: number, max = WIDE): number | null {
        if (inp.az !== undefined) return clamp(inp.az, -1, 1) * max;
        if (Math.hypot(inp.mx, inp.mz) < 0.3) return null;
        const a = Math.atan2(inp.mz, inp.mx * at); return Math.abs(a) > 1.9 ? null : clamp(a * 0.85, -max, max);
    }
    /** Gira la mira de a poco. El stick también corre: un cambio de paso no puede mandar la patada al otro costado. */
    private steer(inp: Input, at: number, max = WIDE) {
        const to = this.wanted(inp, at, max); if (to === null) return;
        this.aim += clamp((to - this.aim) * 7 * DT, -TURN * DT, TURN * DT);
    }
    /** La mira arranca de nuevo con cada patada, también si el botón ya venía apretado al recibir. */
    private aiming = false;
    private aimFrom(inp: Input, at: number) { if (!this.aiming || inp.b.hit) this.aim = this.wanted(inp, at) ?? 0; this.aiming = true; }

    /** Pelota pateada: sale en parábola hacia (lx, lz) y tarda T segundos en caer. Con `foot`, el que la patea, la corre el viento. */
    private launch(kind: Kick['kind'], team: Side, lx: number, lz: number, T: number, foot?: Body) {
        const b = this.ball, blown = !!foot && this.wet;
        b.holder = -1;
        b.y = Math.max(b.y, 0.4);
        let ax = lx, az = lz;
        if (foot && blown) {
            const s = (WIND.push * T * T) / 2, dx = this.wind.x * s, dz = this.wind.z * s;
            if (team !== this.human) {
                // La máquina apunta corrida contra el viento. Los metros de más o de menos que da de frente no los corrige, salvo en la salida, que tiene que caer donde dijo.
                const q = (kind === 'drop' ? WIND.posts : 1) * (1 + this.rng.normal(0, (1.05 - foot.pie) * WIND.miss, -0.6, 0.6)), d = Math.hypot(lx - b.x, lz - b.z) || 1, ux = (lx - b.x) / d, uz = (lz - b.z) / d, own = kind === 'restart' ? 0 : dx * ux + dz * uz;
                ax -= (dx - own * ux) * q; az -= (dz - own * uz) * q;
            }
            lx = ax + dx; lz = az + dz;
        }
        b.vx = (ax - b.x) / T; b.vz = (az - b.z) / T; b.vy = (G * T) / 2 - b.y / T; b.spin = 9;
        this.kick = { team, x0: b.x, z0: b.z, kind, bounced: false, lx, lz, t: 0, T, back: this.back22[team], air: blown ? { x: this.wind.x * WIND.push, z: this.wind.z * WIND.push } : undefined };
        const who = kind === 'restart' ? [] : this.squad(team).filter((q) => (q.x - b.x) * this.att(team) > 0.5).map((q) => q.i);
        this.ahead = who.length ? { team, why: 'patada', who, x: b.x, from: lx } : null;
        this.pass = null; this.keepOff = null; this.burst = 0; this.picks = 0; this.picking = false; this.jug = null;
        // Patear gasta la ventaja de un scrum. La de un penal sigue: si la recuperan se juega, y si no, se vuelve a la falta. El drop errado también vuelve.
        if (kind !== 'drop' && !(kind === 'punt' && this.adv?.kind === 'penal' && this.adv.team === team)) this.adv = null;
        this.poss = other(team);
        this.pickCtl();
    }
    private enterPlay() {
        if (!this.base) this.flow = null;
        this.phase = 'play'; this.pt = 0; this.choices = null; this.meter = null; this.mark = null;
        this.ruck = null; this.maul = null; this.base = null; this.cam = 'tv'; this.camAt = null;
    }

    /** El jugador que manejás: el que lleva la pelota o el que mejor llega. */
    /** Defendiendo, a quién pasás si tocás el botón: se marca en el piso antes de tocarlo. -1, no hay cambio para ofrecer. */
    relevo = -1;
    /** En cuántos segundos le corta el camino al que la lleva. Al que ya lo pasaron le cuesta mucho más. */
    private corta(b: Body, c: Body) { return Math.min(6, meet(c.x - b.x, c.z - b.z, c.vx, c.vz, Math.max(4, this.topSpeed(b)))) + ((c.x - b.x) * this.att(c.team) > 0.6 ? 1.6 : 0); }
    /** El que conviene tomar: el que está más cerca de la pelota. El que ya quedó atrás solo cuenta si no hay otro a mano. */
    private mejorPara(c: Body): Body | null {
        const u = this.bodies[this.ctl] ?? c;
        const cost = (b: Body) => Math.hypot(b.x - c.x, b.z - c.z) + ((c.x - b.x) * this.att(c.team) > 0.6 ? 3 : 0) - (b.i === this.relevo ? 0.4 : 0);
        return this.squad(other(c.team)).filter((b) => b !== u && b.lock <= 0 && b.anim !== 'bind' && !this.barred(b)).sort((a, b) => cost(a) - cost(b) || a.i - b.i)[0] ?? null;
    }
    private pickCtl(next = false) {
        if (this.human < 0) { this.ctl = -1; return; }
        if (this.opt.mio) { this.ctl = this.mio?.i ?? -1; return; }
        const t = this.human as Side, h = this.ball.holder;
        if (h >= 0 && this.bodies[h].team === t) { this.ctl = h; return; }
        const k = this.kick, air = k && !k.bounced;
        const x = air ? k.lx : this.ball.x, z = air ? k.lz : this.ball.z;
        // Defendiendo conviene uno que ya esté del lado del ingoal propio.
        const at = this.att(other(t));
        const cost = (b: Body) => Math.hypot(b.x - x, b.z - z) + (!k && (b.x - x) * at < 0 ? 5 : 0);
        const l = this.squad(t).filter((b) => b.lock <= 0 && b.anim !== 'bind' && !this.barred(b)).sort((a, b) => cost(a) - cost(b) || a.i - b.i);
        if (!l.length) return;
        this.ctl = next && l[0].i === this.ctl && l[1] ? l[1].i : l[0].i;
    }

    /* ================= juego abierto ================= */
    private stepPlay(inp: Input) {
        const h = this.ball.holder;
        if (this.pass) this.stepPass(inp);
        else if (h >= 0) { this.stepCarry(this.bodies[h], inp); this.rodear(this.bodies[h]); }
        else this.stepLoose(inp);
    }

    /** La trae de recibir una salida: hasta el primer ruck la cuida, y es raro que se le caiga en el choque. */
    private received = false;
    private give(b: Body) {
        if (this.adv && this.adv.team !== b.team) { this.back(); return; }
        this.received = this.kick?.kind === 'restart';
        this.baja = this.kick && !this.kick.fumble && this.kick.team !== b.team && Math.abs(b.z) > W - RAYA.cerca ? { i: b.i, k: this.kick, t: RAYA.t } : null;
        if (b.team !== this.poss) { this.evadeCd = 0; this.picks = 0; this.solo = 0; this.moved = false; }
        this.alone = 0; this.evade = 0; this.boot = null; this.jug = null; this.calco = 0;
        this.picking = false; this.burst = 0;
        if (this.ahead?.team === b.team) this.ahead = null; else if (this.ahead?.why === 'patada') this.ahead.from = b.x;
        // La patada que agarra un compañero también puede ser el pase del try; la que se cayó o la salida, no.
        const k = this.kick, pie = this.bodies[this.lastCarrier]; this.dio = k && !k.fumble && k.kind !== 'restart' && k.team === b.team && pie?.team === b.team ? { de: pie.p, a: b.p } : null;
        this.ball.holder = b.i;
        this.ball.vx = this.ball.vy = this.ball.vz = 0;
        if (b.team !== this.poss || this.kick) { this.phases = 0; this.roll = 0; this.gain = b.x; }
        const gx = this.ball.x - b.x - Math.cos(b.dir) * 0.35, gz = this.ball.z - b.z - Math.sin(b.dir) * 0.35, far = Math.hypot(gx, gz);
        this.grip = far < 5 ? { x: gx, y: this.ball.y - 1.05, z: gz, t: 0, T: 0.1 + far * 0.07 } : null;
        this.poss = b.team; this.kick = null; this.pass = null; this.then = null;
        this.carried = b.x; this.think = 0; this.lastCarrier = b.i;
        this.head = 0; this.clear = false; this.mark = null; this.chain = 0;
        this.pose(b, 'move');
        this.pickCtl();
    }

    /** Dónde se dibuja el aro del costado que nadie cuida: recién cuando no queda ningún rival parado ahí. */
    private aroHueco() {
        const b = this.base, x = b ? b.x + this.att(this.poss) * 0.6 : 0, z = b ? b.z + this.hueco * 2.6 : 0;
        return !b || !this.hueco || this.squad(other(this.poss)).some((q) => q.lock <= 0 && Math.hypot(q.x - x, q.z - z) < 2) ? null : { x, z, r: 1.1 };
    }
    /** El que la levanta del ruck sale por un costado: si va derecho contra el montón, se desliza hasta pasarlo. */
    private rodear(c: Body) {
        const b = this.base, at = this.att(c.team); if (this.phase !== 'play' || !this.picking || b?.kind !== 'ruck' || this.pt > MONTON.t || L - b.x * at < 5) return;
        const dx = c.x - b.x, dz = c.z - b.z, d = Math.hypot(dx, dz); if (d >= MONTON.r) return;
        const lado = Math.abs(c.vz) > 1.5 ? Math.sign(c.vz) : this.hueco || Math.sign(dz) || 1;
        // Si la levantó parado en el medio, primero sale para el costado.
        const [nx, nz] = d < 0.6 ? [-at, 0] : [dx / d, dz / d]; if (c.vx * nx + c.vz * nz >= 0) return;
        // Lo que empujaba contra el montón se vuelve carrera de costado.
        const v = Math.min(MONTON.v, Math.hypot(c.vx, c.vz) + 12 * DT), giro = nx * lado < 0 ? -1 : 1;
        c.vx = -nz * giro * v; c.vz = nx * giro * v;
    }
    private stepCarry(c: Body, inp: Input) {
        const at = this.att(c.team), mine = c.i === this.ctl && c.team === this.human;
        this.alone += DT;
        if (mine) this.userCarry(c, inp); else this.cpuCarry(c);
        if (this.phase !== 'play' || this.ball.holder !== c.i) return;
        this.support(c);
        this.defend(c, inp);
        const deep = c.x * at - L;
        // Con tres forwards al lado y la marca encima, el que la lleva se puede quedar de pie y armar el maul.
        if (mine && deep < -1.5 && this.canMaul(c)) {
            this.action = { id: 'maul', label: 'Maul', key: 'a' };
            if (inp.a.hit) { this.openMaul(c); return; }
        }
        if (mine && deep > 0) this.action = { id: 'apoyar', label: 'Apoyar', key: 'a' };
        else if (mine && -c.x * at > L) this.action = { id: 'anular', label: 'Anular', key: 'a' };
        if (deep > 0) {
            const near = this.open(c.x, c.z, c.team);
            const auto = deep > 6.5 || (!mine && deep > 1.2 && (near < 4 || Math.abs(c.z) < 6 || deep > 4));
            if (auto || (mine && (inp.a.hit || inp.b.hit || inp.c.hit))) { this.tryAt(c); return; }
        // La que entró su propio equipo no se anula: se sale jugando o se despeja.
        } else if (-c.x * at > L && (mine ? inp.a.hit : this.brought !== c.team && this.open(c.x, c.z, c.team) < 14)) {
            this.annul(c);
            return;
        }
        if (this.baja && (this.baja.i !== c.i || (this.baja.t -= DT) <= 0)) this.baja = null;
        if (Math.abs(c.z) > W) {
            // La que iba afuera y la agarra en la raya cuando ya se iba con el envión: la mandó afuera el que pateó.
            const k = this.baja?.k; this.baja = null; if (k && Math.abs(c.x) <= L) { this.kick = k; this.kickOut(k); return; }
            if (Math.abs(c.x) > L) this.goneDead(); else this.intoTouch(c.x, other(c.team), 'Al touch'); return;
        }
        this.tackles(c, inp);
    }

    /** A tiro de drop: en campo rival y a menos de 42 metros de los palos. */
    private canDrop(c: Body | undefined) { return !!c && this.inRange(c.x, c.z, this.att(c.team), c.leg); }
    private inRange(x: number, z: number, at: number, leg: number) { return Math.hypot(L * at - x, z) < metros(FAR.drop, leg) && x * at > 5 && x * at < L - 5; }

    /* ---------- jugadas de los backs: se piden con la pelota en la formación y las suelta el que maneja (la pizarra, en jugadas-backs.ts) ---------- */
    private jug: Llamada | null = null;
    private memoria = [sinMemoria(), sinMemoria()];
    /** Segundos que le quedan al menú, para dónde apuntaba el stick, y si falta soltar el botón con el que se eligió. */
    private menu = 0; private menuZ = 0; private mudo = false;
    private roomTo(s: number) { const z = this.base?.z ?? 0; return s > 0 ? W - z : z + W; }
    private backsFree(t: Side) { const nine = this.half9(); return this.squad(t).filter((q) => q !== nine && q.num > 8 && q.lock <= 0 && q.anim !== 'bind' && !this.ruck?.joined.includes(q.i)); }
    /** Con la pelota propia en un ruck o saliendo de un scrum. En el seven no hay backs que alcancen. */
    private canJug() { const b = this.base; return !!b && !this.jug && this.pocket < 0 && this.poss === this.human && !this.corto && (this.phase === 'ruck' || (this.phase === 'base' && this.pt < 4.4)) && b.kind !== 'lineout' && this.backsFree(this.poss).length > 2; }
    /** Las tres que elegiste en Táctica para este lugar, con lo que la defensa ya vio. */
    private mias() { return lasDe(this.teams[this.poss].tactics, this.base?.kind === 'scrum' ? 'scrum' : 'ruck'); }
    private menuDe() { return opciones(this.memoria[this.poss], this.mias(), (id) => { if (id === 'ocho' || id === 'grupo') return this.sabe(id); const d = this.dibujada(id); return d ? this.memoria[this.poss][clave(d)] ?? 0 : 0; }, (id) => dice(this.teams[this.poss].tactics, id)); }
    private dibujada(id: string) { return propiasDe(this.teams[this.poss].tactics).find((q) => q.id === id); }
    /** Si dibujó una y ahora la puede pedir: el celular muestra el botón solo entonces. */
    get pideDibujada() { return this.menu <= 0 && this.canJug() && this.mias().some((id) => !!this.dibujada(id)); }
    /** Una jugada con el pie: la patea el nueve, o el apertura apenas la recibe. */
    private saque: 'globo' | 'cruzada' | null = null;
    private cruzo: { who: number; s: number; t: number } | null = null;
    /** El wing que está más abierto de ese lado. */
    private punta(t: Side, s: number) { return this.squad(t).filter((q) => (q.num === 10 || q.num === 13) && q.lock <= 0).sort((p, q) => (q.z - p.z) * s || p.i - q.i)[0]; }
    /** Las que no son de los backs. */
    private callOtra(id: Id) {
        const t = this.poss, pide = Math.abs(this.menuZ) > 0.3, s = pide ? Math.sign(this.menuZ) : this.openSide();
        this.menu = 0; this.choices = null; this.mudo = true; this.jug = null; this.pocket = -1; this.order = null; this.prep = null; this.saque = null;
        if (id === 'globo') { this.saque = 'globo'; return; }
        if (id === 'cruzada') {
            const ap = this.at(t, 9), w = this.punta(t, s);
            if (!w || ap.lock > 0 || ap.anim === 'bind' || (w.z - this.base!.z) * s < 8) { this.say('Falta gente', 'Esa jugada no se puede armar', 'info'); return; }
            this.saque = 'cruzada'; this.menuZ = s; return;
        }
        // El grupo y el ocho son los del botón con el stick a un costado: se piden igual.
        const off = { down: false, hit: false, up: false, held: 0 }, pedir = (lado: number): Input => ({ ...emptyInput(), mz: lado, a: off, b: off, c: { ...off, hit: true } });
        if (id === 'ocho') { this.order = pedir(s); return; }
        for (const lado of [s, -s]) { this.armar(pedir(lado)); if (this.prep) { this.order = pedir(lado); return; } }
        this.say('Faltan forwards', 'Esa jugada no se puede armar', 'info');
    }
    /** El apertura la recibió para cruzarla: la pone adelante del wing, que ya viene corriendo. */
    private cruzar(c: Body): boolean {
        const q = this.cruzo; if (!q) return false; if (q.who !== c.i) { this.cruzo = null; return false; }
        q.t += DT; if (q.t < 0.22) return false;
        this.cruzo = null; const w = this.punta(c.team, q.s); if (!w || w === c) return false;
        const at = this.att(c.team), dx = Math.min(17, Math.max(8, L + 3 - c.x * at)) * at, dz = clamp(w.z + q.s * 1.5, -W + 4, W - 4) - c.z, D = Math.hypot(dx, dz);
        this.punt(c, clamp((D - FAR.soft) / metros(FAR.punt, c.leg), 0, 1), dx, dz); this.ctl = w.i; return true;
    }
    /** El menú corto. Mientras está abierto, los botones eligen y no pasan ni patean; el pase directo lo cierra. */
    private pizarra(inp: Input): Input {
        const mute = (): Input => { const off = { down: false, hit: false, up: false, held: 0 }; return { ...inp, a: off, b: off, c: off, e: off }; };
        if (this.mudo) { if ([inp.a, inp.b, inp.c].some((q) => q.down || q.up)) return mute(); this.mudo = false; }
        if (inp.e?.hit) { if (this.menu > 0) { this.menu = 0; this.choices = null; return mute(); } if (this.canJug()) { this.menu = 3; this.menuZ = 0; this.choices = this.menuDe(); return mute(); } }
        if (this.menu <= 0) return inp;
        this.menu -= DT;
        if (this.menu <= 0 || inp.pass || !this.canJug()) { this.menu = 0; this.choices = null; return inp; }
        this.menuZ = inp.mz; this.choices = this.menuDe();
        const n = inp.a.hit ? 0 : inp.b.hit ? 1 : inp.c.hit ? 2 : -1; if (n >= 0) this.choose(this.choices[n].id);
        return mute();
    }
    override go(phase: string) {
        if (phase !== 'base') { this.jug = null; this.calco = 0; this.saque = null; this.cruzo = null; this.trasLine = null; }
        super.go(phase); if (phase === 'ruck' || phase === 'maul' || phase === 'scrum') this.dio = null; // de ahí sale otra jugada
        if (phase === 'ruck') olvida(this.memoria[this.poss]);
        if (phase !== 'base' && phase !== 'ruck') this.menu = 0; else if (this.menu > 0) this.choices = this.menuDe();
    }
    /** Va para el lado del stick o, si no pide ninguno, para el abierto. Si ahí no entra, para el otro. */
    private callJug(id: DeBacks) {
        const t = this.poss, at = this.att(t), pide = Math.abs(this.menuZ) > 0.3, s0 = pide ? Math.sign(this.menuZ) : this.openSide(), backs = this.backsFree(t);
        this.menu = 0; this.choices = null; this.mudo = true;
        for (const s of [s0, -s0]) {
            const l = reparto(id, backs, this.base!, s, at, this.roomTo(s), pide && s === s0); if (!l) continue;
            this.jug = { id, team: t, s, uno: l[0], dos: l[1], tres: l[2], paso: 0, t: 0, leida: this.memoria[t][id] }; this.order = null; this.prep = null; this.pocket = -1; return;
        }
        this.say('Faltan backs', 'Esa jugada no se puede armar', 'info');
    }
    /** Una dibujada: los tres más cercanos toman los lugares de adentro para afuera. Contra la raya, el dibujo se aprieta. */
    private callDibujada(id: IdPropia) {
        const d = this.dibujada(id), t = this.poss, at = this.att(t), b = this.base!, pide = Math.abs(this.menuZ) > 0.3, s0 = pide ? Math.sign(this.menuZ) : this.openSide(), backs = this.backsFree(t);
        this.menu = 0; this.choices = null; this.mudo = true; if (!d) return;
        const l = orden(d), need = d.de[l[2]][0];
        for (const s of [s0, -s0]) {
            const room = this.roomTo(s), q = deLos(3, need, backs, b, s, at, room, pide && s === s0); if (!q) continue;
            const trio: Plan['trio'] = [-1, -1, -1]; l.forEach((k, n) => { trio[k] = q[n]; });
            const wide = Math.max(...d.de.map((p) => p[0]), ...d.a.map((p) => p[0])), otro = [0, 1, 2].find((k) => k !== d.pases[0] && k !== d.pases[1])!;
            this.jug = { id: 'cruz', plan: { d, trio, x: b.x, z: b.z, at, k: clamp((room - 2) / wide, 0.6, 1), trucos: 0 }, team: t, s, uno: trio[d.pases[0]], dos: trio[d.pases[1]], tres: trio[otro], paso: 0, t: 0, leida: this.memoria[t][clave(d)] ?? 0 };
            this.order = null; this.prep = null; this.saque = null; this.pocket = -1; return;
        }
        this.say('Faltan backs', 'Esa jugada no se puede armar', 'info');
    }
    /** El nueve la suelta cuando están parados, y no los espera para siempre. */
    private jugBase(nine: Body, fire: (to: Body) => boolean): boolean {
        const j = this.jug; if (!j) return false;
        const k = this.bodies[j.uno]; if (k.lock > 0 || k === nine || this.bodies[j.dos].lock > 0) { this.jug = null; return false; }
        this.ctl = nine.i; this.mark = { x: k.x, z: k.z, r: 0.7 }; this.meter = null;
        const late = [j.uno, j.dos, j.tres].some((i) => i >= 0 && Math.hypot(this.bodies[i].x - this.bodies[i].tx, this.bodies[i].z - this.bodies[i].tz) > 2.2);
        if (late && this.pt < 1.6) return true;
        fire(k); this.pt = adelanto(j.leida); return true; // si ya la conocen, la defensa sale antes
    }
    /** Cada pase: si es el de la jugada, avanza y los que la creyeron quedan a contrapié. Si es otro, se terminó. */
    private jugPass(c: Body, to: Body) {
        this.calco = 0; const j = this.jug; if (!j) return;
        if (to.i !== sigue(j)) { this.jug = null; return; }
        if (j.paso === 0) { anota(this.memoria[j.team], j.plan ? clave(j.plan.d) : j.id); j.paso = 1; j.t = 0; return; }
        if (j.plan) { this.dibujoPass(j, j.plan, c, to); return; }
        this.enganar(j, c, to);
        if (j.id === 'redoble' && j.paso === 1) { j.paso = 2; j.t = 0; } else { this.jug = null; this.calco = calcada(j.leida); }
    }
    /** En una dibujada, cada pase engaña por lo que es; el segundo engaño de la misma jugada ya cuesta más. */
    private dibujoPass(j: Llamada, p: Plan, c: Body, to: Body) {
        const e = truco(p, j.paso, c, to, p.trio.map((i) => this.bodies[i]));
        if (e) { this.enganar({ ...j, plan: undefined, id: e.id, dos: e.bait, s: Math.sign(e.id === 'cruz' ? c.vz : to.z - c.z) || j.s, paso: e.id === 'redoble' ? 2 : 1, leida: j.leida + p.trucos * 0.8 }, c, to); p.trucos++; }
        j.paso++; j.t = 0; j.ya = false; if (j.paso >= p.d.pases.length) { this.jug = null; this.calco = calcada(j.leida); }
    }
    private enganar(j: Llamada, c: Body, to: Body) {
        const at = this.att(c.team), foes = this.squad(other(c.team)).filter((d) => d.lock <= 0), bait = engano(j), e = bait >= 0 ? this.bodies[bait] : c;
        const q = justo(j, c, to, this.open(c.x, c.z, c.team));
        for (const d of foes) {
            const cerca = Math.hypot(d.x - e.x, d.z - e.z) < ALCANCE[j.id] && (d.x - e.x) * at > -0.5;
            // Al salteo, el que no miró al señuelo lo lee en el aire y sale a buscar al de afuera.
            if (!cerca || !this.rng.chance(cree(j, c.man, d.def, q, d.vz * j.s))) { if (bait >= 0 && Math.abs(to.z - d.z) < 16) d.vz = d.vz * 0.5 + Math.sign(to.z - d.z) * 2.6; continue; }
            d.lock = CLAVADO[j.id]; d.cd = Math.max(d.cd, 0.6); d.vx *= 0.5; d.vz = d.vz * 0.4 + Math.sign(e.z + e.vz * 0.3 - d.z) * 1.4;
        }
    }
    /** Al que recibió una jugada repetida lo están esperando: vale hasta el próximo pase. */
    private calco = 0;
    /** A quién va el pase de la jugada, si ya se la puede dar. */
    private jugTo(c: Body, side: number): Body | null {
        const j = this.jug; if (!j || j.paso === 0 || (!j.plan && !pideJugada(j, side))) return null;
        const to = this.bodies[sigue(j)]; if (j.plan && side && Math.abs(to.z - c.z) > 3 && Math.sign(to.z - c.z) !== side) return null; // para el otro lado es otro pase
        return to.lock <= 0 && to !== c && listo(j, (c.x - to.x) * this.att(c.team), (to.z - c.z) * j.s) && Math.hypot(to.x - c.x, to.z - c.z) < 21 ? to : null;
    }
    /** Los que corren sin la pelota. Devuelve quiénes son, para que el apoyo de siempre no los use. */
    private jugRun(c: Body): Set<number> | null {
        const j = this.jug; if (!j) return null;
        j.t += DT; if (c.team !== j.team || vencida(j) || (j.plan ? j.paso > 0 && c.i !== j.plan.trio[j.plan.d.pases[j.paso - 1]] : c.i !== j.uno && c.i !== j.dos)) { this.jug = null; return null; }
        const at = this.att(c.team), used = new Set<number>();
        for (const i of [j.uno, j.dos, j.tres]) {
            const q = this.bodies[i], r = q && q !== c && q.lock <= 0 && q.out <= 0 ? carrera(j, q, c) : null; if (!r) continue;
            used.add(i); q.tx = this.deep(c.x + c.vx * 0.3, r.back, at); q.tz = clamp(r.z, -W + 1.5, W - 1.5); this.seek(q, 1);
        }
        return used;
    }

    /* ---------- drop cantado: el que patea se para atrás del ruck y el nueve se la juega ---------- */
    /** Quién lo patea. */
    private pocket = -1;
    /** Cuántas veces lo pidió cada uno. */
    private called: [number, number] = [0, 0];
    /** Cuánto venía apretado el botón cuando le llegó la pelota: eso no carga. Negativo, todavía no le llegó. */
    private dropFrom = 0;
    /** Dónde se para: atrás y corrido hacia el medio, para que no lo tape el ruck. */
    private pocketAt(): [number, number] {
        const b = this.base!, at = this.att(this.poss), s = Math.abs(b.z) > 2 ? -Math.sign(b.z) : this.openSide();
        return [this.deep(b.x, POCKET.back, at), clamp(b.z + s * POCKET.side, -W + 2, W - 2)];
    }
    /** El apertura, o el mejor pie que esté de pie y cerca. */
    private kicker(): Body | null {
        const nine = this.half9(), [x, z] = this.pocketAt(), ok = (q: Body) => q !== nine && q.lock <= 0 && q.anim !== 'bind' && !this.ruck?.joined.includes(q.i) && Math.hypot(q.x - x, q.z - z) < 26;
        const ten = this.at(this.poss, 9); if (ok(ten)) return ten;
        return this.squad(this.poss).filter((q) => q.num > 7 && ok(q)).sort((p, q) => q.pie - p.pie || p.i - q.i)[0] ?? null;
    }
    /** Con el ruck armado y a tiro, se puede cantar. */
    private canCall() {
        const b = this.base; if (!b || (this.phase !== 'ruck' && this.phase !== 'base') || b.kind === 'lineout' || b.top !== undefined) return false;
        const k = this.kicker(); return !!k && this.inRange(...this.pocketAt(), this.att(this.poss), k.leg);
    }
    private callDrop() {
        if (this.pocket >= 0 || !this.canCall()) return; this.jug = null;
        this.pocket = this.kicker()!.i; this.order = null;
        if (this.poss === this.human) this.say('Drop cantado', `${nameOf(this.bodies[this.pocket].p)} se para atrás para patear`, 'info');
    }

    /* ---------- jugadas preparadas de los forwards: el botón de siempre con el stick a un costado ---------- */
    private prep: Preparada | null = null;
    private vistas: [Vistas, Vistas] = [{}, {}];
    /** Para qué costado va el stick: con eso el botón dice qué va a salir. */
    private hacia = 0;
    /** El botón con que salió del maul sigue apretado: hasta que lo suelten no es una patada. */
    private gastado = false;
    private sabe(j: Jugada, t = this.poss) { return leida(this.vistas[t], j, this.stats[other(t)].a); }
    /** Empieza la jugada: la defensa la vio una vez más. */
    private lanzar(cual: Jugada, lado: number, quien: Body, con: (Body | undefined)[]) {
        const t = this.poss, sabe = this.sabe(cual); this.vistas[t] = mostrada(this.vistas[t], cual, this.stats[other(t)].a);
        this.prep = { cual, team: t, lado, quien: quien.i, con: con.flatMap((q) => (q ? [q.i] : [])), leida: sabe, va: true, de: this.ruck };
        for (const q of con) if (q && q.lock <= 0 && q.anim !== 'bind') { q.vx = this.att(t) * PIQUE; q.vz = lado * PIQUE; } // arrancan con él: ya sabían
        return sabe;
    }
    /** Los tres que pueden chocar juntos de ese lado del ruck. */
    private tres(lado: number) {
        const b = this.base; if (!lado || !b || b.kind !== 'ruck' || b.top !== undefined || this.seven) return null;
        const nine = this.half9(); return grupo(this.squad(this.poss).filter((q) => q.num < 8 && q !== nine && q.lock <= 0 && q.anim !== 'bind' && !this.ruck?.joined.includes(q.i)), b, lado, this.att(this.poss), W);
    }
    /** Lo que se pidió desde el ruck: si es un grupo, se empieza a parar mientras sale la pelota. */
    private armar(inp: Input) {
        const lado = inp.c.hit ? costado(inp) : 0, l = this.tres(lado);
        this.prep = l ? { cual: 'grupo', team: this.poss, lado, quien: l[0].i, con: [l[1].i, l[2].i], leida: 0, va: false, de: this.ruck } : null;
    }
    private get armando() { const p = this.prep; return p && !p.va && this.pocket < 0 && p.team === this.poss && p.de === this.ruck ? p : null; }
    /** El que está en el grupo va a su lugar y no a los de siempre. */
    private alGrupo(q: Body, at: number) {
        const p = this.armando, n = p ? (q.i === p.quien ? 0 : p.con.indexOf(q.i) + 1 || -1) : -1; if (n < 0) return false;
        const b = this.base!, [dz, back] = lugar(n, p!.lado); q.tx = this.deep(b.x, back, at); q.tz = clamp(b.z + dz, -W + 1.5, W - 1.5); this.seek(q, 1); this.faceBall(q); return true;
    }
    /** Los que corren pegados al que la lleva. Devuelve quiénes son, para que no hagan otra cosa. */
    private arrope(c: Body): Body[] {
        const p = this.prep; if (!p?.va || p.quien !== c.i) return [];
        return p.con.map((i) => this.bodies[i]).filter((b, n) => { if (b.lock > 0 || b.out > 0 || b.anim === 'bind' && b.how && this.pt < PEEL[b.how - 1]) return false; if (b.anim === 'bind') this.pose(b, 'move'); const [back, dz] = hombro(p.cual, n, p.lado), at = this.att(c.team); b.tx = this.deep(c.x + c.vx * PAR, back, at); b.tz = clamp(c.z + c.vz * PAR + dz, -W + 1.5, W - 1.5); return true; });
    }
    /** Cuántos lo empujan cuando lo agarran. */
    private juntos(c: Body) { const p = this.prep; return p?.va && p.quien === c.i && p.cual !== 'ocho' ? p.con.filter((i) => { const b = this.bodies[i]; return b.lock <= 0 && b.out <= 0 && Math.hypot(b.x - c.x, b.z - c.z) < JUNTO.cerca; }).length : 0; }
    /** El último del maul se desprende con la pelota por un costado, con uno al hombro. Si contra la raya no hay lugar, no. */
    private porElCostado(lado: number): boolean {
        const m = this.maul!, t = this.poss, at = this.att(t), own = m.in.map((i) => this.bodies[i]).filter((b) => b.team === t && b.out <= 0 && b.lock <= 0), q = own.pop();
        if (!lado || !q || own.length < 3 || W - m.z * lado < MAUL.raya) return false;
        const lim = this.offLine(this.base!, at), pal = own.sort((a, b) => (b.z - a.z) * lado || a.i - b.i)[0], picks = this.picks + 1, sabe = this.lanzar('costado', lado, q, [pal]);
        this.phase = 'play'; this.pt = 0; this.meter = null; this.mark = null; this.eager = -1; this.ruck = null; this.maul = null;
        const who = this.squad(other(t)).filter((b) => b.anim !== 'bind' && (b.x - lim) * at < -0.5).map((b) => b.i);
        this.ahead = who.length ? { team: other(t), why: 'ruck', who, x: lim, from: m.x } : null;
        for (const i of m.in) { const b = this.bodies[i]; if (b.team !== t && b.anim === 'bind') b.lock = Math.max(b.lock, libre(MAUL.atados, MAUL.piso, sabe)); }
        this.flow = { team: t, s: lado, z: m.z, set: true }; this.pose(pal, 'move'); this.give(q);
        this.safe = this.burst = libre(MAUL.libre, MAUL.piso, sabe); this.keepOff = { x: lim }; this.picks = picks; this.picking = true;
        q.vx = at * 1.2; q.vz = lado * 3; this.gastado = true; return true;
    }
    private userCarry(c: Body, inp: Input) {
        if (this.dropping(c) || this.cruzar(c)) return;
        const at = this.att(c.team), j = this.jug;
        if (j && Math.hypot(inp.mx, inp.mz) < 0.12) { const [f, w, k] = linea(j, c); inp = { ...inp, mx: at * f * k, mz: j.s * w * k, sprint: true }; } // sin tocar el stick corre la jugada
        const m = Math.hypot(inp.mx, inp.mz), fast = inp.sprint && c.st > 0.22;
        const drop = this.canDrop(c) && (inp.d.down || inp.d.up), set = this.pocket === c.i, loading = inp.b.down || inp.b.up || drop;
        if (this.then) {
            // Pase pedido desde el line: el nueve la baja y la juega.
            const n = this.then; this.then = null; const r = this.receiver(c, n.side, n.n); if (r) { this.throwTo(c, r); return; }
        }
        // Cargar una patada no lo frena: sigue corriendo a donde va el stick, que también apunta. El drop sí: hay que acomodarse.
        // El que corre para su propio ingoal mira para atrás y pierde velocidad: la defensa le gana metros.
        const v = this.topSpeed(c) * (fast ? 1 : 0.8) * Math.min(1, m) * (inp.mx * at < 0 ? 1 - 0.22 * clamp(this.fuga - 0.25, 0, 1) : 1);
        if (c.lock <= 0) { if (drop) this.push(c, at * this.topSpeed(c) * (set ? 0.08 : 0.42), 0, 17); else this.push(c, m > 0.1 ? (inp.mx / m) * v : 0, m > 0.1 ? (inp.mz / m) * v : 0, 22 - 2 * this.swerve(c, inp.mx, inp.mz)); }
        if (fast && m > 0.1 && !drop) c.st = Math.max(0.15, c.st - DT * 0.035);
        // Dos patadas, dos botones: Patear (un toque, rastrón; mantenido, al aire) y drop, a los palos.
        const lo = clamp(Math.hypot(L * at - c.x, c.z) / 52, 0.3, 0.86);
        if (inp.b.down) this.aimFrom(inp, at);
        if (drop && (inp.d.hit || this.dropFrom < 0)) { this.dropFrom = inp.d.hit ? 0 : inp.d.held; this.dropZ = this.rng.float(-3.4, 3.4); }
        if (drop && !(inp.d.up && this.dropFrom > 0 && inp.d.held - this.dropFrom < 0.12)) { // soltó el botón con el que lo había cantado: no patea
            // Se apunta entre los palos: el stick, o el dedo, corre la mira.
            const go = inp.az ?? inp.mz; // el stick venía corriendo: un poco de costado no cuenta
            this.dropZ = clamp(this.dropZ + (inp.az !== undefined ? go : Math.sign(go) * Math.max(0, Math.min(1, Math.abs(go)) - 0.3) / 0.7) * 8 * DT, -9, 9);
            this.mark = { x: L * at, y: 4.6, z: this.dropZ, r: 0.8 };
            const pw = Math.min(1, (inp.d.held - this.dropFrom) / 0.95);
            if (inp.d.up) { this.meter = null; this.dropGoal(c, pw, this.dropZ); return; }
            this.meter = { kind: 'power', v: pw, label: 'Drop: apuntá y soltá en el verde', lo, hi: lo + 0.13 };
            return;
        }
        if (loading) {
            this.steer(inp, at);
            if (inp.b.up) { this.kickBy(c, loadOf(inp), HIGH(inp)); if (this.phase === 'play' && this.ball.holder < 0) this.ctl = c.i; return; } // la patea y la sigue el mismo
            const pw = Math.min(1, inp.b.held / FULL), held = loadOf(inp), up = held > TAP, [x, z] = up ? this.landing(c, pw, this.aim, HIGH(inp)) : this.rollTo(c, held);
            this.mark = { x, z, r: up ? Math.max(1.4, 0.9 + this.abre(c, this.kickFar(c, pw, HIGH(inp)), HIGH(inp))) : 0.8 };
            this.meter = { kind: 'power', v: pw, label: HIGH(inp) ? 'Globo: apuntá y soltá' : up ? 'Al aire: apuntá y soltá' : 'Rastrón' };
            return;
        }
        // Parado para el drop: la barra ya está, falta apretar.
        this.meter = set && this.canDrop(c) ? { kind: 'power', v: 0, label: 'Mantené Drop, apuntá y soltá en el verde', lo, hi: lo + 0.13 } : null;
        if (inp.c.hit && this.evadeCd <= 0) this.dodge(c, inp.paso || (Math.abs(inp.mz) > 0.3 ? Math.sign(inp.mz) : this.gapSide(c)));
        else if (inp.e?.hit && this.evadeCd <= 0) this.dodge(c, 0, inp.mano);
        else if (inp.amague !== undefined && this.evadeCd <= 0) this.feint(c, inp.amague);
        const s = inp.side || (Math.abs(inp.mz) > 0.3 && !j ? Math.sign(inp.mz) : 0);
        const go = this.jugTo(c, s); if (j && (j.plan ? j.paso > 0 : j.paso === 2)) {
            // Dibujada: espera al que falta, pero con la marca encima la suelta igual, al que esté.
            const encima = !!j.plan && this.open(c.x, c.z, c.team) < 1.9;
            if (j.ya && (go || encima)) inp = { ...inp, pass: true }; else if (!go && !encima && (j.plan ? !s && this.bodies[sigue(j)].lock <= 0 : pideJugada(j, s)) && (inp.pass || inp.a.up)) { j.ya = true; return; }
        }
        const r = c.x * at < L ? go ?? this.receiver(c, s, inp.far || inp.a.held > 0.26 ? 2 : 1) : null;
        if ((inp.a.up || inp.pass) && !this.spent && c.x * at < L) { if (r) { this.throwTo(c, r); return; } if (inp.side) this.say('Nadie de ese lado'); }
        this.mira = r?.i ?? -1; this.mark = r ? { x: r.x, z: r.z, r: 0.7 } : null;
    }

    /** Suelta la patada que venía cargando: un toque es rastrón, mantenida va al aire. */
    private kickBy(c: Body, held: number, high = false) {
        const at = this.att(c.team); this.meter = null;
        if (held <= TAP) this.grubber(c, this.aim, this.grubRun(c, this.aim, held)); else this.punt(c, Math.min(1, held / FULL), Math.cos(this.aim) * at, Math.sin(this.aim), high);
    }
    /** Cuántos metros hace. El globo va mucho más corto: se patea para llegar a disputarlo. */
    private kickFar(c: Body, pw: number, high: boolean) { return high ? FAR.soft - 1 + pw * metros(FAR.high, c.leg) : FAR.soft + pw * metros(FAR.punt, c.leg); }
    /** Cuánto se puede ir de donde apunta. Cuanto más lejos, más: la de sesenta metros al rincón no la pone siempre nadie. */
    private abre(c: Body, D: number, high = false) { return (1.12 - c.leg) * (high ? 2.6 : 4.6 * Math.max(0.8, D / 34) ** 1.6) * (this.wet ? WET.boot : 1); }
    /** Dónde va a caer si suelta ahora. */
    private landing(c: Body, pw: number, aim: number, high = false): [number, number] { const D = this.kickFar(c, pw, high); return [c.x + Math.cos(aim) * this.att(c.team) * D, c.z + Math.sin(aim) * D]; }
    /** Cuántos metros rueda: lo que se apretó más el impulso que trae para ese lado. */
    private grubRun(c: Body, aim: number, held: number) { return (grubFar(held) + Math.max(0, c.vx * this.att(c.team) * Math.cos(aim) + c.vz * Math.sin(aim)) * GRUB.run) * (this.wet ? WET.far : 1); }
    /** Hasta dónde rueda el rastrón si suelta ahora. */
    private rollTo(c: Body, held: number): [number, number] { const D = this.grubRun(c, this.aim, held); return [c.x + Math.cos(this.aim) * this.att(c.team) * D, c.z + Math.sin(this.aim) * D]; }
    /** Hace cuánto que un rastrón los agarró de frente: enseguida después ya lo esperan. */
    private fooled = 0;
    /** Rastrón: por el piso y a la espalda de la línea. El primero sorprende a los que tiene encima, que se tienen que dar vuelta; los que siguen, no. */
    private grubber(c: Body, aim: number, far: number, toe = 0) {
        const at = this.att(c.team), ux = Math.cos(aim) * at, uz = Math.sin(aim), sp = far * (this.wet ? WET.roll : ROLL);
        this.pose(c, 'kick', c.team === this.human ? 0 : 0.4); this.play('kick');
        this.ball.x = c.x + at * 0.6; this.ball.z = c.z;
        this.launch('punt', c.team, c.x + ux * far, c.z + uz * far, 1.2);
        const b = this.ball, k = this.kick!; b.y = 0.25; b.vx = ux * sp; b.vz = uz * sp; b.vy = 1.5; k.bounced = true; k.grub = true; k.toe = toe;
        if (toe || this.fooled > 0) return;
        this.fooled = 5;
        for (const d of this.squad(other(c.team))) if (d.lock <= 0 && Math.hypot(d.x - c.x, d.z - c.z) < GRUB.near && (d.x - c.x) * at > -0.5) d.lock = GRUB.fool * (1.4 - d.def * 0.8);
    }

    /** Sin el stick a un costado, la finta sale para el lado que deja libre el que viene. */
    private gapSide(c: Body) {
        const d = this.nearest(other(c.team), c.x + this.att(c.team) * 1.5, c.z, (b) => b.lock <= 0);
        return d && Math.abs(d.z - c.z) > 0.15 ? Math.sign(c.z - d.z) : c.z > 0 ? -1 : 1;
    }
    /** Finta (pisa para un costado) o choque (baja el hombro y va derecho). Las dos cansan. */
    private dodge(c: Body, side: number, palm = false) {
        this.evade = 0.45; this.evadeCd = 1.5; c.side = side; this.palm = palm && !side;
        this.visto = c.team === this.human ? this.mostro('finta', side ? `lado${side * this.att(c.team)}` : palm ? 'mano' : 'choque') * LEE.finta : 0;
        if (side) { c.vz += side * (3 + stepOf(c) * 2); c.vx *= 0.86; this.pose(c, 'step'); } else this.pose(c, this.palm ? 'fend' : 'charge');
        c.st = Math.max(0.15, c.st - (side ? 0.02 : 0.05));
    }
    /**
     * Amague de pase: la muestra para un lado y la guarda. El que viene se frena si le cree: cuentan las manos contra la marca,
     * que haya alguien de verdad para recibirla y que no lo hayan visto recién.
     */
    private feint(c: Body, side: number) {
        const at = this.att(c.team), to = this.receiver(c, side, 1), way = side || (to ? Math.sign(to.z - c.z) : this.gapSide(c));
        this.pose(c, 'amague'); c.side = way; this.evadeCd = 1.3; c.vx *= 0.9; c.st = Math.max(0.15, c.st - 0.015);
        for (const d of this.squad(other(c.team))) {
            if (d.lock > 0 || Math.hypot(d.x - c.x, d.z - c.z) > 5.5 || (d.x - c.x) * at < -0.5) continue;
            if (!this.rng.chance(clamp((to ? 0.42 : 0.12) + (c.man - d.def) * 0.9 - (this.sold > 0 ? 0.3 : 0), 0.05, 0.8))) continue;
            d.lock = 0.5; d.cd = Math.max(d.cd, 0.6); d.vx *= 0.5; d.vz = d.vz * 0.5 + way * 1.6;
        }
        this.sold = 8;
    }
    /**
     * Cuánto le saca al tackle. La finta mide manos y velocidad contra la marca; el choque, físico contra físico,
     * y solo sirve lanzado y de frente a uno solo: parado o contra dos no pasa nadie.
     */
    private escape(c: Body, d: Body, help: number) { return Math.max(0, this.pasa(c, d, help) - this.visto); }
    /** Lo que se le descuenta a la finta que ya le conocen. */
    private visto = 0;
    private pasa(c: Body, d: Body, help: number) {
        if (c.side) return clamp(0.36 + (stepOf(c) - (d.def * 0.6 + d.vel * 0.4)) * 1.25 - help * 0.06 - (this.wet ? WET.step : 0), 0.08, 0.72);
        if (this.palm) {
            // El hand-off no pide carrera, pero sí tenerlo adelante o al costado, y a uno solo. Al que sabe tacklear no se lo aparta fácil.
            const l = Math.hypot(d.x - c.x, d.z - c.z) || 1, view = clamp((((d.x - c.x) * Math.cos(c.dir) + (d.z - c.z) * Math.sin(c.dir)) / l + 0.5) * 1.4, 0, 1);
            return clamp(0.15 + (c.fue * 0.6 + c.vel * 0.4 - (d.fue * 0.4 + d.def * 0.6)) * 1.25 - help * 0.2, 0, 0.55) * view;
        }
        const run = clamp((Math.hypot(c.vx, c.vz) / this.topSpeed(c) - 0.4) / 0.45, 0, 1);
        const face = clamp((Math.hypot(d.x - c.x, d.z - c.z) < 0.3 ? 1 : ((d.x - c.x) * Math.cos(c.dir) + (d.z - c.z) * Math.sin(c.dir)) / Math.hypot(d.x - c.x, d.z - c.z)) * 1.6, 0, 1);
        return clamp(0.32 + (powerOf(c) - (d.fue * 0.65 + d.def * 0.35)) * 1.35 - help * 0.17, 0, 0.68) * run * face;
    }

    /**
     * Qué tan mala opción es un compañero para el que manejás: lo que está lejos, lo que está atrás (que pesa más, porque
     * hace perder metros), la marca que le queda por delante y un rival en el camino del pase. El que ya apuntaba la marca
     * del piso tiene una ventaja chica, para que no salte de uno a otro.
     */
    private costo(c: Body, b: Body): number {
        const at = this.att(c.team), dx = b.x - c.x, dz = b.z - c.z, len = dx * dx + dz * dz || 1; let free = 9, cut = false;
        for (const q of this.squad(other(c.team))) {
            if (q.lock > 0) continue;
            if ((q.x - b.x) * at > -1) free = Math.min(free, Math.hypot(q.x - b.x, q.z - b.z));
            const k = ((q.x - c.x) * dx + (q.z - c.z) * dz) / len; if (k > 0.2 && k < 0.9 && Math.hypot(c.x + dx * k - q.x, c.z + dz * k - q.z) < 1) cut = true;
        }
        return Math.abs(dz) + Math.abs(dx) * 1.6 + (9 - free) * 0.9 + (cut ? 4 : 0) - (b.num > 7 ? 0.5 : 0) - (this.mira === b.i ? 1 : 0);
    }
    /** A quién apuntaba el pase en el cuadro anterior. */
    private mira = -1;
    /** Compañero para pasar: el n-ésimo de ese lado que esté atrás de la línea de la pelota. */
    private receiver(c: Body, side: number, n: number): Body | null {
        const at = this.att(c.team);
        const ok = this.squad(c.team).filter((b) => {
            const back = (c.x - b.x) * at, lat = Math.abs(b.z - c.z);
            return b.i !== c.i && b.lock <= 0 && b.anim !== 'bind' && back > 0.2 && back < 17 && lat < 23 && lat > 1.2;
        });
        const mine = c.team === this.human && c.i === this.ctl, d = mine ? (b: Body) => this.costo(c, b) : (b: Body) => Math.abs(b.z - c.z) + Math.abs(b.x - c.x) * 0.5;
        const of = (s: number) => ok.filter((b) => Math.sign(b.z - c.z) === s).sort((a, b) => d(a) - d(b) || a.i - b.i);
        if (side) {
            // Corto: el primero de ese lado. Largo: salta al primero y va al que está bien abierto.
            const l = of(side), first = l[0]; if (n < 2 || !first) return first ?? null;
            const wide = l.filter((b) => Math.abs(b.z - c.z) > Math.abs(first.z - c.z) + 3 && Math.abs(b.z - c.z) > 7).sort((p, q) => Math.abs(p.z - c.z) - Math.abs(q.z - c.z) || p.i - q.i);
            return wide[0] ?? first;
        }
        const a = of(1), b = of(-1);
        if (mine && n < 2) return !a[0] || (b[0] && d(b[0]) < d(a[0])) ? b[0] ?? null : a[0];
        const val = (q?: Body) => (q ? this.open(q.x, q.z, q.team) + (q.num > 7 ? 1.5 : 0) : -1);
        const l = val(a[n - 1] ?? a[0]) >= val(b[n - 1] ?? b[0]) ? a : b;
        return l[Math.min(n, l.length) - 1] ?? null;
    }

    private throwTo(c: Body, to: Body, x0 = c.x, z0 = c.z, y0?: number) {
        const at = this.att(c.team), line = y0 !== undefined; this.jugPass(c, to); if (!line) this.anota(c.p, 'pases'); // la que se baja del line no es un pase
        // Si la acaba de levantar, el pase sale de donde se ve la pelota y no de sus manos.
        const off = Math.hypot(this.ball.x - x0, this.ball.z - z0);
        if (y0 === undefined && off > 0.8 && off < 3) { x0 = this.ball.x; z0 = this.ball.z; y0 = Math.max(0.2, this.ball.y); }
        const sp = 12.5 + c.man * 4;
        const t0 = Math.max(0.2, Math.hypot(to.x - x0, to.z - z0) / sp);
        // Al hueco: la pelota va donde el receptor va a estar, sin cruzar para adelante.
        if (to.i !== this.pocket) this.pocket = -1;
        let x1 = to.x + at * (to.i === this.sale ? Math.min(this.topSpeed(to), Math.max(0, to.vx * at) + 2) : this.topSpeed(to) * (to.i === this.pocket ? 0 : 0.7)) * t0; // el que va a patear la espera quieto
        let z1 = clamp(to.z + to.vz * t0 * 0.6, -W + 0.6, W - 0.6);
        if ((x1 - x0) * at > -0.35) x1 = x0 - at * 0.35;
        // El que recibe puede venir cruzando: igual la pelota cae del lado donde está.
        const way = Math.sign(to.z - z0) || 1; if ((z1 - z0) * way < 1.2) z1 = z0 + way * Math.min(1.2, Math.max(0, W - 0.6 - z0 * way));
        const T = Math.max(0.2, Math.hypot(x1 - x0, z1 - z0) / sp);
        this.pass = { to: to.i, from: c.i, t: 0, T, far: Math.hypot(x1 - x0, z1 - z0) / 18, x0, z0, x1, z1, tried: [], y0, line };
        if (this.ball.holder === c.i) this.moved = true;
        this.alone = 0;
        // El que venía a tacklear al que pasa queda clavado un instante: atraer la marca sirve.
        for (const d of this.squad(other(c.team))) if (d.lock <= 0 && Math.hypot(d.x - c.x, d.z - c.z) < 3) d.lock = 0.5;
        this.ball.holder = -1;
        this.pose(c, 'pass'); c.side = Math.sign(z1 - z0) || 1;
        this.play('pass');
        this.chain++; this.picks = 0; this.picking = false;
        this.meter = null; this.mark = null;
        if (c.team === this.human) this.ctl = to.i;
    }

    private stepPass(inp: Input) {
        const p = this.pass!, to = this.bodies[p.to], b = this.ball, at = this.att(to.team);
        p.t += DT;
        const k = Math.min(1, p.t / p.T), px = b.x, pz = b.z;
        b.x = p.x0 + (p.x1 - p.x0) * k; b.z = p.z0 + (p.z1 - p.z0) * k; b.y = 1.05 + (p.y0 === undefined ? 0 : (p.y0 - 1.05) * (1 - k)) + Math.sin(Math.PI * k) * (0.25 + p.T * 0.7);
        b.vx = (b.x - px) / DT; b.vz = (b.z - pz) / DT;
        // La recibe en carrera: ajusta el paso para llegar justo con la pelota, sin frenar.
        const left = Math.max(0.08, p.T - p.t), raw = (p.x1 - to.x) / left, vx = p.to === this.sale ? at * Math.max(raw * at, to.vx * at) : raw, vz = (p.z1 - to.z) / left, vv = Math.min(1, this.topSpeed(to) / (Math.hypot(vx, vz) || 1));
        this.push(to, vx * vv, vz * vv, 14);
        this.support(to);
        this.defend(to, inp);
        for (const d of this.squad(other(to.team))) {
            if (d.lock > 0 || p.tried.includes(d.i) || this.barred(d) || k < 0.2 || k > 0.95 || Math.hypot(d.x - b.x, d.z - b.z) > CORTE.r) continue;
            // Uno que está de espaldas o que ya siguió de largo no la corta, aunque le pase al lado.
            const lx = b.x - d.x, lz = b.z - d.z, l = Math.hypot(lx, lz) || 1; if ((lx * Math.cos(d.dir) + lz * Math.sin(d.dir)) / l < CORTE.face || (d.vx * lx + d.vz * lz) / l < -CORTE.run) continue;
            p.tried.push(d.i);
            if (this.rng.chance(Math.min(CORTE.max, CORTE.base + d.man * CORTE.man + (d.team === this.human && d.i === this.ctl ? CORTE.mine : 0)))) {
                this.stats[to.team].d++; this.anota(this.bodies[p.from].p, 'perdidas'); this.anota(d.p, 'robos');
                this.say('Intercepción', nameOf(d.p), this.toneFor(d.team));
                this.play('ooh');
                this.keepOff = null;
                this.give(d);
                return;
            }
        }
        if (k < 1) return;
        this.pass = null; if (this.pocket !== to.i) this.keepOff = null;
        const off = Math.hypot(to.x - b.x, to.z - b.z), press = this.open(to.x, to.z, to.team);
        // Pase forward: casi siempre largo, apurado o de manos flojas.
        const thrower = this.bodies[p.from];
        if (!this.adv && this.rng.chance(0.002 + Math.max(0, p.far - 0.55) * 0.03 + Math.max(0, 0.6 - thrower.man) * 0.015)) {
            const rival = other(to.team);
            this.stats[to.team].d++; this.anota(thrower.p, 'perdidas'); this.play('whistle'); this.cobra('forward', rival); this.say('Pase forward', `Scrum para ${this.teams[rival].name}`, this.toneFor(rival));
            this.stop(() => this.setScrum(rival, p.x0, p.z0));
            return;
        }
        const ok = off < 2.2 ? 0.992 + (to.man - 0.6) * 0.02 - (press < 1.6 ? SLIP.press : 0) - Math.max(0, p.far * 17 - 13) * 0.002 - (this.wet ? WET.pass + Math.max(0, p.far * 18 - WET.from) * WET.long + (press < 1.6 ? WET.press : 0) : 0) : 0.1;
        if (this.rng.chance(ok)) {
            const gx = b.x - to.x - Math.cos(to.dir) * 0.35, gz = b.z - to.z - Math.sin(to.dir) * 0.35;
            this.grip = { x: gx, y: b.y - 1.05, z: gz, t: 0, T: 0.08 + Math.hypot(gx, gz) * 0.06 };
            this.dio = p.line ? null : { de: thrower.p, a: to.p };
            b.holder = to.i; this.pose(to, 'grab'); this.evade = 0; this.evadeCd = Math.min(this.evadeCd, 0.3);
            this.poss = to.team; this.think = 0.12; this.carried = to.x; this.lastCarrier = to.i; this.head = 0;
            this.pickCtl();
        } else if (off < 2.2 && this.rng.chance(0.85)) this.knockOn(to, to.x, to.z);
        else {
            this.then = null; if (off < 2.2) this.say('Se le cayó para atrás', 'Sigue el juego', 'info');
            b.vx = -at * 2; b.vz = this.rng.float(-2, 2); b.vy = 2; this.kick = null; }
    }

    private knockOn(b: Body, x: number, z: number) {
        this.stats[b.team].d++; this.anota(b.p, 'perdidas');
        const rival = other(b.team);
        if (this.adv?.team === b.team) { this.back(); return; }
        // Ventaja: si hay un rival a mano, sigue. Con la bocina sonada también: vale jugarla.
        if (this.adv || (Math.abs(x) < L && this.open(x, z, b.team) < 7)) {
            if (this.phase !== 'play') this.enterPlay();
            this.ball.holder = -1; this.pass = null; this.picks = 0; this.picking = false;
            this.ball.vx = this.att(b.team) * 3; this.ball.vy = 1.5; this.ball.vz = this.rng.float(-1, 1);
            const at = this.att(b.team), ahead = this.squad(b.team).filter((q) => q !== b && (q.x - x) * at > 0.4).map((q) => q.i);
            this.kick = { team: b.team, x0: x, z0: z, kind: 'punt', bounced: true, lx: x, lz: z, t: 0, T: 1, fumble: { who: b.i, ahead } };
            this.poss = rival;
            if (!this.adv) { this.giveAdvantage({ team: rival, kind: 'scrum', x, z, why: 'knock-on', by: b }); this.say('Knock-on', `${nameOf(b.p)}. Ventaja para ${this.teams[rival].name}`, this.toneFor(rival)); }
            this.pickCtl();
            return;
        }
        this.play('whistle');
        this.cobra('knock', other(b.team)); this.say('Knock-on', nameOf(b.p), this.toneFor(other(b.team)));
        this.ball.holder = -1; this.ball.vx = this.att(b.team) * 3; this.ball.vy = 1.5; this.ball.vz = 0;
        this.kick = { team: b.team, x0: x, z0: z, kind: 'punt', bounced: true, lx: x, lz: z, t: 0, T: 1 };
        this.stop(() => this.setScrum(other(b.team), x, z));
    }

    /* ---------- patadas en juego ---------- */
    private punt(c: Body, pw: number, mx: number, mz: number, high = false) {
        const at = this.att(c.team);
        const D = this.kickFar(c, pw, high), err = this.abre(c, D, high);
        const m = Math.hypot(mx, mz);
        let ux = m > 0.25 ? mx / m : at, uz = m > 0.25 ? mz / m : 0;
        if (ux * at < 0.25) { ux = at * 0.25; const q = Math.hypot(ux, uz); ux /= q; uz /= q; }
        this.pose(c, 'kick', c.team === this.human ? 0 : 0.45); this.play('kick');
        this.ball.x = c.x + at * 0.6; this.ball.z = c.z;
        this.launch('punt', c.team, c.x + ux * D + this.rng.normal(0, err, -9, 9), c.z + uz * D + this.rng.normal(0, err, -9, 9), high ? (2.5 + pw) * (0.8 + c.leg * 0.2) : 0.9 + (D - FAR.soft) * 0.053, c); // la que va más corta también cae antes, y la de cincuenta metros está más de tres segundos en el aire
    }
    /** Cuánto le falta a la pelota para llegar a las manos del que la recibió. */
    private grip: { x: number; y: number; z: number; t: number; T: number } | null = null;
    private boot: { who: number; pw: number; t: number; z: number } | null = null;
    /** Suelta la pelota para que pique. Hasta que la patea lo pueden bajar. */
    private dropGoal(c: Body, pw: number, z = 0) {
        const at = this.att(c.team);
        this.boot = { who: c.i, pw, t: 0, z }; this.pose(c, 'drop'); this.mark = null;
        c.dir = Math.atan2(z - c.z, L * at - c.x);
    }
    private dropping(c: Body): boolean {
        const k = this.boot; if (!k || k.who !== c.i) return false;
        k.t += DT; c.vx *= 0.93; c.vz *= 0.93;
        if (k.t >= DROP) { this.boot = null; this.strike(c, k.pw, k.z); }
        return true;
    }
    private strike(c: Body, pw: number, z = 0) {
        const at = this.att(c.team), D = Math.hypot(L * at - c.x, c.z), need = clamp(D / 52, 0.3, 0.86) + 0.065;
        // Con alguien encima se apura y se le abre.
        const err = 0.012 + Math.abs(pw - need) * 0.75 + (1 - c.pie) * 0.075 + Math.max(0, 3 - this.open(c.x, c.z, c.team)) * 0.03;
        this.lastCarrier = c.i;
        c.lock = Math.max(c.lock, 0.5); this.play('kick');
        this.ball.x = c.x + at * 0.6; this.ball.z = c.z; this.ball.y = 0.4;
        const a = Math.atan2(z - c.z, L * at - c.x) + this.rng.normal(0, err * (this.wet ? WET.boot : 1), -0.4, 0.4);
        const R = D * (pw < need - 0.1 ? 0.95 : 1.45);
        this.launch('drop', c.team, c.x + Math.cos(a) * R, c.z + Math.sin(a) * R, hang(R), c);
    }

    /** Mueve la pelota pateada. Devuelve si pasó entre los palos en el momento en que los cruza; si no, null. */
    private fly(): boolean | null {
        const b = this.ball, k = this.kick!, px = b.x;
        k.t += DT;
        if (k.air && !k.bounced) { b.vx += k.air.x * DT; b.vz += k.air.z * DT; }
        b.x += b.vx * DT; b.z += b.vz * DT; b.y += b.vy * DT; b.vy -= G * DT;
        if (b.y < 0.18 && b.vy < 0) {
            b.y = 0.18;
            if (k.grub) { b.vy = b.vy < -0.7 ? -b.vy * (this.wet ? WET.grub : 0.6) : 0; if (b.vy) b.vz += this.rng.float(-0.35, 0.35); }
            else if (Math.abs(b.vy) > 1.2 && this.wet) { b.vy = -b.vy * WET.up; b.vx = b.vx * WET.skid + this.rng.float(-WET.wild, WET.wild); b.vz = b.vz * WET.skid + this.rng.float(-WET.wild, WET.wild); this.play('pass'); }
            else if (Math.abs(b.vy) > 1.2) {
                b.vy = -b.vy * 0.56; b.vx = b.vx * 0.64 + this.rng.float(-1.8, 1.8); b.vz = b.vz * 0.64 + this.rng.float(-1.8, 1.8); this.play('pass');
            } else { b.vy = 0; b.vx *= 0.94; b.vz *= 0.94; }
            k.bounced = true;
        }
        if (k.grub) { const q = 1 - (this.wet ? WET.roll : ROLL) * DT; b.vx *= q; b.vz *= q; }
        b.spin = Math.hypot(b.vx, b.vz, b.vy);
        const toPosts = k.kind === 'drop' || k.kind === 'place';
        if (k.counted || !toPosts || Math.abs(px) >= L || Math.abs(b.x) < L || Math.sign(b.x) !== this.att(k.team)) return null;
        k.counted = true;
        const inside = Math.abs(b.z) < POST - 0.05 && b.y > 3;
        if (k.kind === 'drop' && !inside && this.adv) { this.back(); return inside; }
        if (Math.abs(Math.abs(b.z) - POST) < 0.16 && b.y < 9) this.play('post');
        if (k.kind === 'drop' && inside) {
            const who = this.bodies[this.lastCarrier];
            this.credit(k.team, who, 'Drop', 3);
            this.play('roar');
            this.say('Drop', `${nameOf(who.p)} suma tres`, this.toneFor(k.team));
            this.stop(() => this.kickoff(k.team), 1.8);
        }
        return inside;
    }

    private stepLoose(inp: Input) {
        const b = this.ball;
        if (!this.kick) this.kick = { team: this.poss, x0: b.x, z0: b.z, kind: 'punt', bounced: true, lx: b.x, lz: b.z, t: 0, T: 1 };
        const k = this.kick;
        this.fly();
        if (this.phase !== 'play') return;
        const rolling = k.bounced;
        const gx = rolling ? b.x + b.vx * 0.35 : k.lx, gz = rolling ? b.z + b.vz * 0.35 : k.lz;
        this.mark = rolling ? null : { x: k.lx, z: k.lz, r: 1.4 };
        if (Math.abs(b.z) > W) { this.kickOut(k); return; }
        if (Math.abs(b.x) > DEAD) { this.goneDead(k); return; }
        // Quién va: el que mejor llega de cada lado; el resto acomoda.
        const steering = Math.hypot(inp.mx, inp.mz) > 0.15;
        for (const t of [0, 1] as Side[]) {
            const at = this.att(t), kicking = t === k.team;
            const near = this.squad(t).filter((q) => q.lock <= 0).sort((p, q) => Math.hypot(p.x - gx, p.z - gz) - Math.hypot(q.x - gx, q.z - gz) || p.i - q.i);
            near.forEach((q, i) => {
                if (q.anim === 'bind') this.pose(q, 'move');
                if (q.i === this.ctl && steering) { this.userRun(q, inp); return; }
                // Los que quedaron adelante del que la perdió no la pueden jugar.
                if (k.fumble?.ahead.includes(q.i)) { q.tx = q.x + at * 1.5; q.tz = q.z + (q.z > b.z ? 1.5 : -1.5); this.seek(q, 0.4); return; }
                // Los que quedaron adelante del pateador vuelven, hasta que alguien de atrás los pase.
                if (this.barred(q)) { q.tx = q.x - at * 2; q.tz = q.z; this.seek(q, 0.4); return; }
                if (q.i === this.ctl && kicking) { q.tx = gx; q.tz = gz; this.seek(q, 1); return; } // la persigue solo si soltás el stick
                // La que ya picó se corta más adelante: el que va adonde está ahora llega siempre tarde.
                if (rolling && !i && !kicking && !k.fumble) { const s = Math.min(1.3, meet(b.x - q.x, b.z - q.z, b.vx * 0.7, b.vz * 0.7, this.topSpeed(q))); q.tx = clamp(b.x + b.vx * 0.7 * s, -DEAD, DEAD); q.tz = clamp(b.z + b.vz * 0.7 * s, -W, W); this.seek(q, 1); return; }
                if (i < (kicking || k.kind === 'restart' ? 3 : k.toe || k.grub ? 2 : 1)) { q.tx = gx - at * (rolling ? 0 : kicking ? 1.2 : 0.3); q.tz = gz + (i ? (i === 1 ? 3 : -3) : 0); this.seek(q, 1); }
                // El fullback del que patea no corre la patada: se queda atrás, del lado de la pelota, por si la devuelven.
                else if (kicking && !k.grub && q === this.at(t, 14)) { q.tx = clamp(gx - at * 29, -DEAD + 3, DEAD - 3); q.tz = gz * 0.8; this.seek(q, 0.85); }
                else if (kicking) { q.tx = clamp(gx - at * 7, -DEAD, DEAD); q.tz = clamp(-W + 5 + ((q.num * 5.1) % 62), -W + 3, W - 3); this.seek(q, i < 6 ? 0.82 : 0.6); }
                else { q.tx = gx - at * (5 + (q.num % 4) * 2.2); q.tz = clamp(gz + (q.num % 2 ? 1 : -1) * (3 + q.num * 2.1), -W + 2, W - 2); this.seek(q, i < 4 ? 0.85 : 0.6); }
            });
        }
        if (inp.a.hit) this.pickCtl(true);
        if (this.toe(inp)) return;
        // La que se volvió a patear en carrera la puede jugar el rival apenas sale: no hay sorpresa que lo deje parado.
        if (k.kind === 'restart' && !k.bounced && b.vy < 0 && b.y <= LIFT.high && this.lifted(k)) return;
        if (k.grub && !k.toe && k.t < 0.35) {
            // Pasa al lado de un rival: o la tapa, o ya no la frena.
            const d = this.squad(other(k.team)).find((q) => !k.paso?.includes(q.i) && Math.hypot(q.x - b.x, q.z - b.z) < 0.95);
            if (d) { (k.paso ??= []).push(d.i); if (this.rng.chance(GRUB.tapa + d.def * GRUB.marca)) { d.lock = 0; this.play('hit'); this.say('Tapada', nameOf(d.p), this.toneFor(d.team)); this.give(d); } }
            return;
        }
        if (b.y > 2.3 || k.t < (k.toe ? 0.1 : 0.35)) return;
        const near = this.bodies.filter((q) => q.out <= 0 && (k.t >= 0.35 || q.team !== k.team) && q.lock <= 0 && Math.hypot(q.x - b.x, q.z - b.z) < (k.bounced ? 0.95 : 1.25)
            && !this.barred(q) && !(this.toeT > 0 && q.i === this.ctl));
        if (!near.length) return;
        const w = near.length === 1 ? near[0] : this.rng.weighted(near, (q) => 0.3 + q.man + (q.team !== k.team ? 0.7 : 0));
        if (!k.bounced) this.pose(w, 'jump');
        // La salida se espera parado y se practica toda la semana: se cae mucho menos que una patada alta en el juego.
        const start = k.kind === 'restart', close = this.open(w.x, w.z, w.team) < 1.6;
        const p = (start ? 0.98 : k.bounced ? 0.975 : 0.955) + (w.man - 0.6) * (start ? 0.04 : 0.06) - (close ? (start ? 0.04 : 0.06) : 0) - (this.wet ? (start ? WET.start : k.bounced ? WET.loose : WET.high) : 0);
        if (!this.rng.chance(p)) { this.knockOn(w, w.x, w.z); return; }
        const at = this.att(w.team);
        if (k.fumble && w.team === k.team && k.fumble.ahead.includes(w.i)) {
            // Se cayó para adelante y la jugó uno que estaba adelantado: penal.
            this.adv = null; this.stats[w.team].c++; this.penCount[w.team]++; this.anota(w.p, 'penales');
            this.whistle(other(w.team), w.x, w.z, 'Offside: la jugó un adelantado', undefined, w);
            return;
        }
        const mark = !k.bounced && k.kind === 'punt' && k.team !== w.team && w.x * at < -(L - 22) && this.open(w.x, w.z, w.team) < 7;
        this.give(w);
        // Mark: la bajó limpia en sus 22 con gente encima. Tiro libre, con el rival a diez.
        if (mark && this.phase === 'play' && this.ball.holder === w.i) {
            const x = Math.max(-L + 1, w.x * at) * at, z = clamp(w.z, -W + 3, W - 3);
            this.play('whistle'); this.cobra('libre', w.team); this.say('Mark', `La pide ${nameOf(w.p)}: tiro libre`, this.toneFor(w.team));
            this.dead(0.9, () => { this.poss = w.team; for (const b of this.bodies) b.lock = 0; this.toBase('ruck', x, z, 10); });
            return;
        }
        if (this.phase !== 'play') return;
        if (w.x * at > L) this.tryAt(w);
        else if (-w.x * at > L && w.i !== this.ctl && (this.brought !== w.team || this.open(w.x, w.z, w.team) < 2.5)) {
            this.annul(w);
        }
    }
    /** La salida que baja cerca de uno que la espera: la toma arriba, antes de que el que corre pueda saltarle. */
    private lifted(k: Kick): boolean {
        const b = this.ball, far = (q: Body) => Math.hypot(q.x - b.x, q.z - b.z), can = (q: Body) => q.out <= 0 && q.lock <= 0 && !this.barred(q);
        const w = this.squad(other(k.team)).filter((q) => can(q) && far(q) < LIFT.r).sort((p, q) => far(p) - far(q) || p.i - q.i)[0];
        if (!w) return false;
        const rival = this.squad(k.team).filter((q) => can(q) && far(q) < LIFT.near).sort((p, q) => far(p) - far(q) || p.i - q.i)[0];
        this.pose(w, 'jump');
        if (this.rng.chance(LIFT.keep - (rival ? LIFT.fight : 0) + (w.man - 0.6) * 0.1 - (this.wet ? WET.start : 0))) { this.give(w); return true; }
        // No la bajó: con uno encima se la queda el que pateó; solo, se le cae.
        if (rival) { this.pose(rival, 'jump'); this.give(rival); } else this.knockOn(w, w.x, w.z);
        return true;
    }
    /** Cuánto le queda al pedido de pegarle a la que viene rodando, y cuánto se apretó. */
    private toeT = 0; private toeHeld = 0;
    /** Si el que manejás le puede pegar a la pelota suelta: la que rueda, y sin haber quedado adelantado. */
    private canToe() { const k = this.kick, c = this.bodies[this.ctl]; return !!k?.bounced && !!c && c.team === this.human && c.lock <= 0 && !this.barred(c) && !k.fumble?.ahead.includes(c.i); }
    /** Volver a patear la que va rodando, sin levantarla: se pide un poco antes y le pega al llegar. */
    private toe(inp: Input): boolean {
        if (this.toeT > 0) this.toeT -= DT;
        if (!this.canToe()) { this.toeT = 0; return false; }
        if (inp.b.hit) this.toeHeld = 0;
        if (inp.b.hit || inp.b.down || inp.b.up) { this.toeT = 0.7; this.toeHeld = Math.max(this.toeHeld, inp.b.held); }
        const c = this.bodies[this.ctl], b = this.ball, at = this.att(c.team);
        const d = Math.hypot(c.x - b.x, c.z - b.z);
        if (this.toeT <= 0 || this.kick!.t < GRUB.step || b.y > 0.9 || d > GRUB.reach) return false;
        // Si un rival llega igual o antes, la pelota es de él.
        if (this.squad(other(c.team)).some((q) => q.lock <= 0 && Math.hypot(q.x - b.x, q.z - b.z) < Math.min(1.2, d + 0.3))) return false;
        this.toeT = 0;
        if (this.adv && this.adv.team !== c.team) { this.back(); return true; }
        // Pegarle a una que rueda, y en carrera, es cada vez menos preciso.
        const toe = (this.kick!.team === c.team ? this.kick!.toe ?? 0 : 0) + 1, wild = Math.min(toe, 4);
        const aim = (this.wanted(inp, at) ?? 0) + this.rng.normal(0, 0.07 * wild, -0.7, 0.7);
        const from = { x: b.x, z: b.z };
        this.lastCarrier = c.i; this.grubber(c, aim, this.grubRun(c, aim, this.toeHeld) * (1 + this.rng.normal(0, 0.08 * wild, -0.4, 0.5)), toe); b.x = from.x; b.z = from.z; this.ctl = c.i;
        return true;
    }
    /** La pelota murió en el ingoal, por el fondo o por el costado: ahí no hay line. */
    private goneDead(k?: Kick) {
        const b = this.ball, def: Side = b.x * this.att(0) > 0 ? 1 : 0, rival = other(def);
        if (this.adv) { this.back(); return; }
        this.play('whistle');
        if (this.brought === def) { this.say('Pelota muerta', 'La entró su equipo: scrum a cinco', this.toneFor(rival)); this.stop(() => this.setScrum(rival, -this.att(def) * (L - 5), b.z)); return; }
        // La salida que se va de largo sin que nadie la toque: scrum en el medio para el que la recibía.
        if (this.broughtBy === 'restart') { this.say('Se fue larga', 'Scrum en el medio', this.toneFor(def)); this.stop(() => this.setScrum(def, 0, 0)); return; }
        // La pateó el otro y se fue sola: el que defendía elige entre el scrum donde la patearon y la salida de 22.
        if (k && k.team === rival && !k.fumble && (k.kind === 'punt' || k.kind === 'touch') && !this.endPending) {
            const x = clamp(k.x0, -L + 5, L - 5), z = clamp(k.z0, -W + 5, W - 5);
            this.say('Pelota muerta', def === this.human ? 'Elegís vos cómo sigue' : undefined, this.toneFor(def));
            this.stop(() => { this.go('penalty'); this.poss = def; this.pen = { team: def, x, z, why: 'Pelota muerta', fondo: true }; this.ball = { x, y: 0.2, z, vx: 0, vy: 0, vz: 0, holder: -1, spin: 0 }; for (const q of this.bodies) { q.lock = 0; if (q.out <= 0) this.pose(q, 'move'); } this.ctl = def === this.human ? this.at(def, 9).i : -1; });
            return;
        }
        this.say('Pelota muerta', 'Salida de 22', this.toneFor(def));
        this.stop(() => this.setRestart(def, -this.att(def) * (L - 22), true));
    }
    /** El que recién agarró una patada del rival pegado a la raya, y cuánto tiene para quedarse adentro. */
    private baja: { i: number; k: Kick; t: number } | null = null;
    /** La patada se fue por la banda: dónde y de quién es el line. */
    private kickOut(k: Kick) {
        const at = this.att(k.team), b = this.ball, rival = other(k.team);
        if (Math.abs(b.x) > L) { this.goneDead(k); return; }
        if (k.kind === 'touch') { this.intoTouch(b.x, k.team, 'Al touch'); return; }
        if (k.kind === 'restart' && !k.bounced) {
            this.play('whistle'); this.cobra('lado', rival); this.say('Salida directa al touch', 'Scrum en el medio', this.toneFor(rival));
            this.stop(() => this.setScrum(rival, 0, 0));
            return;
        }
        const from22 = k.x0 * at < -(L - 22) && !k.back;
        if (!k.bounced && !from22) { this.intoTouch(k.x0, rival, k.back ? 'La entraron ellos: no hay ganancia' : 'Directo al touch'); return; }
        // Desde campo propio, con pique y dentro de las 22 rivales: line propio. Una salida no cuenta.
        if (k.kind !== 'restart' && k.bounced && k.x0 * at < 0 && b.x * at > L - 22) { if (this.adv?.team === k.team) this.adv = null; this.play('roar'); this.intoTouch(b.x, k.team, '50:22'); return; }
        this.intoTouch(b.x, rival, 'Al touch');
    }

    private userRun(b: Body, inp: Input, limit?: number) {
        const m = Math.hypot(inp.mx, inp.mz), v = this.topSpeed(b) * (inp.sprint && b.st > 0.22 ? 1 : 0.82) * Math.min(1, m);
        let vx = m > 0.1 ? (inp.mx / m) * v : 0;
        const vz = m > 0.1 ? (inp.mz / m) * v : 0;
        // En ruck, scrum y line no se cruza la línea de offside: el juego te frena ahí.
        if (limit !== undefined) {
            const at = this.att(b.team), past = (b.x - limit) * at;
            if (past > -0.15 && vx * at > 0) vx = 0;
            if (past > 0.3) vx = -at * 3;
        }
        if (b.lock <= 0) this.push(b, vx, vz, 21);
    }

    /* ---------- apoyo y defensa ---------- */
    /**
     * El ataque abierto, como se para un equipo: uno de cada lado para el pase, uno atrás para limpiar, el nueve siguiendo
     * la jugada, los forwards en grupos esperando la próxima, los backs en profundidad por detrás y las puntas pegadas a la raya.
     */
    /** Para qué lado va la jugada. Se elige al salir y se mantiene: si se midiera a cada paso, la línea se daría vuelta al cruzar el medio. */
    /** Qué estaba haciendo cada uno en el apoyo: quien ya limpia o acompaña sigue en eso salvo que otro llegue bastante mejor. */
    private jobs = new Map<number, string>();
    /** Por dónde anda la jugada, más lento que la pelota: los que esperan la próxima se ubican con esto y no corren a la par de cada pique. */
    private drift = { team: -1, x: 0, z: 0 };
    /** Cómo salió la pelota del ruck: 1 rápida, -1 lenta, 0 lo normal o no viene de un ruck. */
    private ritmo = 0;
    /** El que ya arrancó a buscar el pase (-1: nadie). */
    private sale = -1;
    /** De qué lado del ruck no llegó nadie a cuidar el costado (0: están los dos). */
    private hueco = 0;
    private flow: { team: Side; s: number; /** Desde dónde salió. */ z: number; /** Primera jugada desde un scrum o un line. */ set?: boolean; /** La recibió de una patada o la recuperó: todavía no hubo formación. */ back?: boolean } | null = null;
    private support(c: Body) {
        const at = this.att(c.team), T = this.teams[c.team].tactics;
        const plan = this.jugRun(c), mates = this.squad(c.team).filter((b) => b.i !== c.i && b.lock <= 0 && !plan?.has(b.i));
        const gap = (4.4 + T.ancho * 3.4) * (this.seven ? 1.45 : 1), hot = this.open(c.x, c.z, c.team) < 4.5; // con la marca encima, uno de cada lado se pega para el offload
        const near = (b: Body) => Math.hypot(b.x - c.x, b.z - c.z), room = (s: number) => (s > 0 ? W - 1.5 - c.z : c.z + W - 1.5);
        // Solo se da vuelta cuando de ese lado ya no queda cancha, o si el que la lleva se fue decidido para el otro.
        if (this.flow?.team !== c.team) this.flow = { team: c.team, s: room(1) >= room(-1) ? 1 : -1, z: c.z, back: true };
        else if (room(this.flow.s) < 7 || (c.z - this.flow.z) * this.flow.s < -14 && room(-this.flow.s) > 12) { this.flow.s = -this.flow.s; this.flow.z = c.z; }
        const s = this.flow.s, free = new Set(mates), nine = this.at(c.team, 8);
        // El apoyo corre a la par: apunta a donde va a estar la pelota, no a donde está. Si alguien se escapó, los de atrás también pican.
        const ahead = c.x + c.vx * 0.26, away = this.pt > 0.6 && c.vx * at > 4.5 && !this.squad(other(c.team)).some((q) => q.lock <= 0 && (q.x - c.x) * at > 0 && Math.hypot(q.x - c.x, q.z - c.z) < 9);
        const go = (b: Body, back: number, z: number) => { b.tx = this.deep(ahead, back, at); b.tz = clamp(z, -W + 1.5, W - 1.5); };
        const close = new Set<Body>(), had = this.jobs, now = this.jobs = new Map<number, string>(), by = (job: string) => (p: Body, q: Body) => near(p) - (had.get(p.i) === job ? 3 : 0) - near(q) + (had.get(q.i) === job ? 3 : 0) || p.i - q.i;
        const D = this.drift; if (D.team !== c.team || Math.hypot(D.x - c.x, D.z - c.z) > 16) this.drift = { team: c.team, x: c.x, z: c.z }; else { D.x += (c.x - D.x) * DT * 3.2; D.z += (c.z - D.z) * DT * 1.6; }
        for (const b of this.arrope(c)) { free.delete(b); close.add(b); }
        if (free.delete(nine)) go(nine, 5, c.z + s * 1.2);
        for (const k of [s, -s]) {
            if (room(k) < 3) continue;
            const job = k > 0 ? 'der' : 'izq', b = [...free].filter((q) => (q.z - c.z) * k > (had.get(q.i) === job ? -2.5 : -1)).sort(by(job))[0];
            if (!b) continue;
            free.delete(b); close.add(b); now.set(b.i, job);
            if (hot) go(b, 1.5, c.z + k * 2.8); else go(b, 2.2, c.z + k * Math.min(gap, room(k)));
        }
        const pack = [...free].filter((b) => b.num < 8).sort(by('limpia')), clean = pack.shift();
        if (clean) { now.set(clean.i, 'limpia'); go(clean, 3.4, c.z - s * 1.4); if (away) close.add(clean); }
        if (away) for (const b of [...free].filter((q) => (c.x - q.x) * at > -2).sort((p, q) => near(p) - near(q) || p.i - q.i).slice(0, 2)) close.add(b);
        const far = room(s), pods: [number, number][] = [[s * 9.5, 3.2], [s * 12.6, 3.8], [-s * 9, 3.4], [s * Math.min(24, far - 5), 6.6], [s * Math.min(27.4, far - 2), 7.4], [s * 15.7, 3.4], [-s * 13.5, 5]];
        // Desde un scrum o un line los forwards siguen la pelota por adentro: no llegan a ponerse afuera de los backs.
        const trail: [number, number][] = [[-s * 5, 4], [-s * 8, 5], [s * 7, 5], [-s * 11, 6], [s * 10, 6], [-s * 14, 7], [-s * 17, 8]];
        this.place(pack, (this.flow.set ? trail : pods).slice(0, pack.length), { x: Math.min(c.x * at, this.drift.x * at) * at, z: this.drift.z }, at);
        const backs = [...free].filter((b) => b.num > 8), blind = room(-s);
        // Cada uno conserva su lugar: las puntas, sus rayas; el fullback, atrás. El que ya la pasó se queda por adentro, no da toda la vuelta.
        const edge: [number, number] = [s * (far - 3), 6], shut: [number, number] = [-s * (blind > 9 ? Math.min(blind - 3, 13) : 4), blind > 9 ? 5.5 : 10], out: Body[] = [], inn: Body[] = [];
        if (this.seven) {
            const seven: [number, number][] = [[s * (far - 3), 6], [s * Math.min(far - 8, 18.5), 7.5], [-s * (blind > 9 ? blind - 3 : 4), blind > 9 ? 5.5 : 10]];
            this.place(backs, seven.slice(0, backs.length), c, at); backs.length = 0;
        }
        const wings = [this.at(c.team, 10), this.at(c.team, 13)], w1 = this.seven || (wings[0].z - wings[1].z) * s >= 0 ? wings[0] : wings[1]; // en el seven ya están ubicados
        for (const b of backs) {
            if (wings.includes(b)) this.place([b], [b === w1 ? edge : shut], c, at);
            else if (b.num === 14) this.place([b], [[s * far * 0.3, 14]], c, at);
            else { const wide = (b.z - c.z) * s > (had.get(b.i) === 'abierto' ? -2.5 : had.get(b.i) === 'cerrado' ? 1 : -1); now.set(b.i, wide ? 'abierto' : 'cerrado'); (wide ? out : inn).push(b); }
        }
        this.place(out, ([[s * Math.min(far - 8, 18.5), 7.5], [s * Math.max(16, far * 0.62), 6], [s * Math.max(20, far * 0.8), 9]] as [number, number][]).slice(0, out.length), c, at);
        this.place(inn, ([[-s * 7, 4.5], [-s * 11, 6], [-s * 15, 7]] as [number, number][]).slice(0, inn.length), c, at);
        for (const b of mates) {
            if (b.anim === 'bind') {
                if (this.pt < (b.how ? PEEL[b.how - 1] : 0.7)) { b.tx = b.x; b.tz = b.z; this.seek(b, 0.3); continue; }
                this.pose(b, 'move');
            }
            this.seek(b, close.has(b) ? 1 : 0.94);
        }
    }
    /** Cuán atrás se para el que espera el pase: nunca adentro de su propio ingoal, salvo que la pelota ya esté ahí. */
    private deep(x: number, back: number, at: number) { return at * clamp(x * at - back, Math.min(-(L - 0.8), x * at - 2.2), DEAD - 2); }
    /** Reparte lugares relativos a la pelota (al costado, para atrás) sin que nadie se cruce. */
    private place(l: Body[], spots: [number, number][], c: { x: number; z: number }, at: number) {
        assignByZ(l, spots.map(([dz, back]) => ({ x: this.deep(c.x, back, at), z: clamp(c.z + dz, -W + 1.5, W - 1.5) })), 1.8);
    }

    /** Memoria de la defensa: quién ya salió a marcar y cuántos hay de un lado. Sin esto, dos parejos se alternan en cada cuadro y la línea tiembla. */
    private marking: number[] = []; private rightSide = -1;
    /** Hace cuánto que el que la lleva corre para su propio ingoal, en segundos: la defensa se le va encima. Retroceder no es una salida gratis. */
    private fuga = 0;
    private defend(c: Body, inp: Input) {
        const t = other(c.team), at = this.att(c.team), T = this.teams[t].tactics, human = t === this.human;
        const lim = this.keepOff ? this.keepOff.x : undefined;
        const fit = this.squad(t).filter((b) => b.lock <= 0 && !this.barred(b) && !(b.anim === 'bind' && b.how && this.pt < PEEL[b.how - 1] * 0.8));
        for (const b of fit) if (b.anim === 'bind') this.pose(b, 'move');
        // El que quedó adelantado vuelve a habilitarse antes de meterse en la jugada.
        if (this.ahead?.team === t) for (const i of this.ahead.who) { const b = this.bodies[i]; if (b.lock > 0 || b.out > 0) continue; if (b.anim === 'bind') this.pose(b, 'move'); b.tx = this.ahead.why === 'patada' ? b.x + at * 2 : this.ahead.x + at * 0.6; b.tz = b.z; this.seek(b, this.ahead.why === 'patada' ? 0.4 : 1); }
        if (human) {
            const l = this.opt.mio ? null : this.mejorPara(c);
            if (this.opt.mio) this.ctl = this.mio?.i ?? -1; else if (inp.a.hit || !fit.some((b) => b.i === this.ctl)) { if (l) this.ctl = l.i; else this.pickCtl(true); this.swapT = 1.5; }
            // Si al tuyo lo pasaron o quedó lejos y otro llega mucho mejor, pasás a ese solo.
            const was = this.bodies[this.ctl], q = this.mejorPara(c);
            if (!this.opt.mio && this.swapT <= 0 && !this.pass && was?.team === t && q && Math.hypot(was.x - c.x, was.z - c.z) > 4 && this.corta(q, c) + 0.8 < this.corta(was, c)) { this.ctl = q.i; this.swapT = 1; }
            this.relevo = this.opt.mio ? -1 : this.mejorPara(c)?.i ?? -1;
            const u = this.bodies[this.ctl];
            if (u?.team === t && u.lock <= 0) {
                const m = Math.hypot(inp.mx, inp.mz);
                if (m > 0.12) {
                    // Si vas hacia el que la lleva, el juego te termina de acomodar la carrera.
                    const d = Math.hypot(c.x - u.x, c.z - u.z), q = Math.min(1, meet(c.x - u.x, c.z - u.z, c.vx, c.vz, Math.max(4, this.topSpeed(u)))), gx = c.x + c.vx * q - u.x, gz = c.z + c.vz * q - u.z, g = Math.hypot(gx, gz) || 1;
                    const hot = d < 14 && (inp.mx * gx + inp.mz * gz) / (m * g) > 0.25 ? 0.55 : 0;
                    this.userRun(u, hot ? { ...inp, mx: inp.mx * (1 - hot) + (gx / g) * m * hot, mz: inp.mz * (1 - hot) + (gz / g) * m * hot } : inp, lim);
                } else this.chase(u, c, lim);
            }
        }
        const free = fit.filter((b) => !human || b.i !== this.ctl);
        // Atrás de la línea quedan tres: el fullback, la punta del lado sin pelota a media altura y el nueve barriendo.
        const F = formaDe(this.seven ? undefined : T), last = this.at(t, 14), sweep = this.seven || F.nueve ? null : this.at(t, 8), [w1, w2] = [this.at(t, 10), this.at(t, 13)];
        // En el seven atrás queda uno solo.
        const far = this.seven ? null : Math.abs(w1.z - c.z) > Math.abs(w2.z - c.z) ? w1 : w2;
        // Se escapó: ya no queda línea, y todos salen a cortarle el camino.
        this.fuga = clamp(this.fuga + (lim === undefined && !this.pass && !this.kick && c.vx * at < -1.5 ? DT : -DT * 1.5), 0, 1.5); const huye = this.fuga > 0.25;
        const front = this.squad(t).filter((b) => b.lock <= 0 && (b.x - c.x) * at > 0.3 && Math.abs(b.z - c.z) < 16).length;
        const loose = lim === undefined && !this.pass && this.alone > 0.8 && front <= 1;
        // La cortó: pasó la línea y adelante quedan solo los del fondo. Nadie lo corre de atrás: cada uno va adonde lo cruza, y el fullback deja de retroceder.
        const roto = this.roto = !this.seven && lim === undefined && !this.pass && c.vx * at > 2.5 && !this.squad(t).some((b) => b !== last && b !== far && b.lock <= 0 && (b.x - c.x) * at > 0.3 && (b.x - c.x) * at < 12 && Math.abs(b.z - c.z) < 7);
        const n = Math.max(1, (this.seven ? 1 : rush(T.presion)) + (human && inp.c.down ? 1 : 0)) + (loose || roto ? 2 : huye ? 1 : 0);
        // Al que patea lejos se lo espera más atrás.
        const alcance = this.kickFar(c, 1, false);
        // Con carga de patada a la vista, el fondo va para donde apunta: cuánto lee depende del nivel.
        const apunta = c.i === this.ctl && c.team === this.human && inp.b.down && loadOf(inp) > TAP, cae = apunta ? this.landing(c, Math.min(1, inp.b.held / FULL), this.aim, HIGH(inp)) : null;
        // Devolviendo una patada desde su campo puede volver a patear: la punta de ese lado cuida el rincón hasta que se le acerquen.
        const deep = clamp((L - 12 - c.x * at) / 50, 0, 1), post = !this.seven && this.flow?.back && this.flow.team === c.team && deep > 0.5 ? (far === w1 ? w2 : w1) : null;
        const cost = (b: Body) => Math.hypot(b.x - c.x, b.z - c.z) + ((b.x - c.x) * at < -0.5 ? 6 : 0) - (this.marking.includes(b.i) ? 2 : 0) - (huye ? b.vel * 10 : 0) - (roto && (b === last || b === far) ? 10 : 0);
        const hunters = new Set(free.slice().sort((a, b) => cost(a) - cost(b) || a.i - b.i).filter((b) => (b !== last && b !== sweep && b !== far && b !== post) || cost(b) < (roto ? 24 : loose ? 16 : b === last ? 9 : 6)).slice(0, n));
        this.marking = [...hunters].map((b) => b.i);
        // Sale la pelota y la línea tarda un instante en subir: menos si el plan es presionar.
        const hondo = F.fondo ? (far === w1 ? w2 : w1) : null, tras = hondo && hondo !== post && !hunters.has(hondo) ? hondo : null, corre = F.corre && this.flow?.team === c.team ? F.corre * this.flow.s : 0;
        const calm = 0.8 - T.presion * 0.4 + (this.ritmo > 0 ? SALIDA.quieta : this.ritmo < 0 ? -SALIDA.apurada : 0);
        const set = (this.burst > 0 || this.pt < calm) && (lim !== undefined || this.ritmo > 0);
        for (const b of hunters) if (set) { b.tx = b.x; b.tz = clamp(c.z, b.z - 2, b.z + 2); this.seek(b, 0.9); } else this.chase(b, c, lim, loose || huye || roto, huye, roto);
        // El resto en línea, del lado del ingoal propio, espejando el ancho del ataque.
        const rest = free.filter((b) => !hunters.has(b) && b !== last && b !== sweep && b !== far && b !== post && b !== tras);
        // La línea ocupa la cancha según el lugar que hay de cada lado: contra la raya no se amontona nadie.
        const right = W - 2 - c.z, share = (rest.length * right) / (2 * W - 4);
        if (this.rightSide < 0 || Math.abs(share - this.rightSide) > 0.85) this.rightSide = Math.round(share);
        const nr = Math.min(rest.length, this.rightSide), was = new Map(rest.map((b) => [b.i, [b.tx, b.tz]]));
        assignByZ(rest, rest.map((_, i) => {
            const up = i < nr, k = up ? i : i - nr, m = up ? nr : rest.length - nr, off = 3 + k * Math.min((this.seven ? 9.5 : 6) * F.sep, Math.max(1, (up ? right : 2 * W - 4 - right) - 3) / Math.max(1, m));
            return { x: c.x + at * (3.2 + F.cede + off * 0.09), z: clamp(c.z + corre + (up ? off : -off), -W + 2, W - 2) };
        }), 1.5);
        for (const b of rest) {
            // El lugar se corre de a poco: la línea se desliza, no salta.
            const [ox, oz] = was.get(b.i)!; b.tx = ox + (b.tx - ox) * 0.12; b.tz = oz + (b.tz - oz) * 0.12;
            if (lim !== undefined && (b.tx - lim) * at < 0) b.tx = lim;
            b.tx = clamp(b.tx, -DEAD + 1, DEAD - 1);
            this.seek(b, huye || roto ? 1 : 0.92);
        }
        for (const [b, dx, z] of [[post, 27, Math.sign(c.z) * Math.max(24, Math.min(30, Math.abs(c.z) + 8))], [sweep, 11 + deep * FONDO.nueve, clamp(c.z * (0.8 + deep * 0.5), -W + 6, W - 6)], [far, 13 + deep * deep * (alcance * FONDO.punta - 13), far ? clamp(c.z + Math.sign(far.z - c.z || 1) * (25 + deep * FONDO.abre), -W + 7, W - 7) : 0], [tras, 12, tras ? clamp(c.z + Math.sign(tras.z - c.z || 1) * 14, -W + 4, W - 4) : 0]] as [Body | null, number, number][]) {
            if (!b || b.lock > 0 || hunters.has(b) || (human && b.i === this.ctl)) continue;
            b.tx = clamp(c.x + at * dx, -DEAD + 2, DEAD - 2); b.tz = z; if (cae && b === far) this.lee(b, cae, at, last); this.seek(b, 0.88);
        }
        if (last.lock <= 0 && !hunters.has(last) && !(human && last.i === this.ctl)) {
            // Lejos de su ingoal espera hondo, por si la patean, del lado de la pelota: del otro está la punta que bajó.
            last.tx = c.x + at * (17 + deep * (this.seven ? 8 : deep * (alcance * FONDO.full - 17))); last.tz = clamp(c.z * (post ? 0.6 : 0.75 + deep * 0.65 * Math.min(1, this.cpu.brain)), -W + 8, W - 8);
            if (cae) this.lee(last, cae, at, far);
            last.tx = clamp(last.tx, -DEAD + 3, DEAD - 3); this.seek(last, cae ? 1 : 0.85);
        }
    }
    /** Va para donde va a caer la patada, si es el que está más cerca de los dos del fondo. */
    private lee(b: Body, [x, z]: [number, number], at: number, otro: Body | null) {
        const d = (q: Body) => Math.hypot(q.x - x, q.z - z); if (otro && otro.lock <= 0 && d(otro) < d(b)) return;
        const q = clamp(this.cpu.brain * 0.85, 0, 1); b.tx += (x + at * 2 - b.tx) * q; b.tz += (clamp(z, -W + 1, W - 1) - b.tz) * q;
    }
    /** Lejos de la pelota nadie corrige a los tirones; cerca, cada uno sigue reaccionando con todo. Al que ataca le llega más tarde: tiene que estar listo para recibir. */
    protected calm(b: Body) { return clamp((Math.hypot(b.x - this.ball.x, b.z - this.ball.z) - (b.team === this.poss ? 10 : 5)) / 7, 0, 1); }
    /** El que defiende lejos y no interviene acompaña a ritmo de carrera, no a fondo. Al que ataca no se lo frena: si llega tarde a recibir, su equipo pierde metros en cada pase. */
    protected pace(b: Body, d: number, frac: number) {
        const v = super.pace(b, d, frac); if (frac >= 1 || b.team === this.poss || this.phase !== 'play' || this.kick) return v;
        // Con la pelota en el aire se mira adónde va: el que marca al que la va a recibir sube ya, no cuando le llega.
        const p = this.pass, X = p ? p.x1 : this.ball.x, Z = p ? p.z1 : this.ball.z;
        // Si salís a presionar con el tuyo, los de al lado suben con vos: no te dejan solo.
        const u = this.bodies[this.ctl]; if (b.team === this.human && u?.team === b.team && Math.abs(u.z - b.z) < 12 && u.vx * this.att(b.team) > 3 && (u.x - b.x) * this.att(b.team) > 0.4) return v;
        return Math.min(v, this.topSpeed(b) * (1 - 0.42 * clamp((Math.hypot(b.x - X, b.z - Z) - 9) / 9, 0, 1)));
    }
    /** Dos compañeros sueltos no corren uno adentro del otro. */
    protected elbow(a: Body, b: Body) {
        if (a.team !== b.team || a.anim !== 'move' || b.anim !== 'move' || a.lock > 0 || b.lock > 0) return 0;
        if (this.phase === 'play') return 1.25;
        // Entrando al ruck van hombro con hombro: ahí no se separan.
        return (this.phase === 'ruck' || this.phase === 'base') && Math.hypot(a.x - this.ball.x, a.z - this.ball.z) > 3.5 ? 1.25 : 0;
    }
    /** Alguien pasó la línea con campo por delante. */
    private roto = false;
    private chase(b: Body, c: Body, lim?: number, all = false, huye = false, cruza = false) {
        const at = this.att(c.team), d = Math.hypot(b.x - c.x, b.z - c.z), t = Math.min(cruza ? 3.2 : 1.1, meet(c.x - b.x, c.z - b.z, c.vx, c.vz, Math.max(4, this.topSpeed(b))));
        b.tx = c.x + c.vx * t + (d > 3 ? at * 0.5 : 0); b.tz = clamp(c.z + c.vz * t, -W + 0.5, W - 0.5);
        if (lim !== undefined && (b.tx - lim) * at < 0) b.tx = lim;
        const dx = b.tx - b.x, dz = b.tz - b.z, q = Math.hypot(dx, dz) || 1;
        const v = this.topSpeed(b) * (huye ? 1.1 : d < 2.2 || all ? 1 : 0.74 + this.teams[b.team].tactics.presion * 0.2) * (lim === undefined ? 1 : Math.min(1, q));
        this.push(b, (dx / q) * v, (dz / q) * v, 15);
    }

    /** Quién la lleva y a cuántos se sacó de encima en esta corrida. */
    private racha = { de: -1, n: 0 };
    private tackles(c: Body, inp: Input) {
        if (this.racha.de !== c.i) this.racha = { de: c.i, n: 0 }; else if (this.racha.n > 0) this.racha.n = Math.max(0, this.racha.n - RACHA.calma * DT);
        const t = other(c.team), at = this.att(c.team);
        // Recién la levantó del ruck: mientras no cruce la línea, nadie puede salir a buscarlo.
        if (this.burst > 0 && (this.burst -= DT) <= 0) this.keepOff = null;
        if (this.safe > 0) return;
        if (this.burst > 0 && this.keepOff) {
            if ((c.x - this.keepOff.x) * at < 0) return;
            this.burst = 0; this.keepOff = null; // la cruzó: ya pueden todos
        }
        const u = t === this.human ? this.bodies[this.ctl] : null;
        // El tackle propio: con el botón llega más lejos y agarra mejor, pero si errás quedás en el piso.
        if (this.taps > 0) this.taps = Math.max(0, this.taps - DT / CRAFT.calm);
        if (inp.b.hit) { this.tBuf = 0.45; this.taps = Math.min(CRAFT.max + 1, this.taps + 1); }
        if (u && u.team === t && this.tBuf > 0 && u.lock <= 0 && u.cd <= 0) {
            const d = Math.hypot(u.x - c.x, u.z - c.z);
            // Todavía no llega: pica hacia él y el tackle sale apenas lo tiene a mano.
            if (d < 5 && d >= 2.5) this.push(u, ((c.x + c.vx * 0.2 - u.x) / d) * this.topSpeed(u) * 1.1, ((c.z + c.vz * 0.2 - u.z) / d) * this.topSpeed(u) * 1.1, 26);
            // Tirarse de lejos agarra menos.
            else if (d < 2.5) {
                // Rinde llegar de frente, con envión y a tiempo; apretar muchas veces, no.
                const q = shape(c, u), beat = this.stats[c.team].b; this.tBuf = 0; this.tryTackle(u, c, 0.2 + (q.v - CRAFT.mid) * CRAFT.gain - Math.max(0, this.taps - 1) * CRAFT.tap);
                if (this.stats[c.team].b > beat && q.why === 'lejos' && (this.told -= 1) < 0) { this.told = 3; this.say('Lejos', 'Acercate y tocá. De lejos, pasás de largo.', 'info'); }
                if (this.phase !== 'play' || this.pass || this.safe > 0) return; }
        }
        for (const d of this.squad(t)) {
            if (d.lock > 0 || d.cd > 0 || Math.hypot(d.x - c.x, d.z - c.z) > (c.team === this.human ? this.by(REACH) + this.brecha(c.team) * MEJOR.reach : 1.2)) continue;
            // El adelantado casi siempre lo deja pasar. Si no se aguanta, es penal.
            if (this.barred(d)) { if (d.team === this.human || !this.rng.chance(TEMPT)) { d.cd = 0.9; continue; } this.infringe(d, c); if (this.phase !== 'play') return; }
            this.tryTackle(d, c, ((c.x - d.x) * at > 0.5 ? -0.08 : 0) + (d === u ? 0.03 : 0));
            if (this.phase !== 'play' || this.pass || this.safe > 0) return;
        }
    }
    private brechas: number | null = null;
    /** Cuánto mejor que el plantel de la persona es el rival que la defiende, de 0 a MEJOR.max. Con equipos parejos, cero. */
    private brecha(att: Side): number {
        if (this.human < 0 || att !== this.human) return 0;
        const val = (t: Side) => { const l = this.squad(t); return l.reduce((v, b) => v + b.vel + b.fue + b.man + b.def + b.res, 0) / (l.length * 5); };
        return (this.brechas ??= clamp(val(other(att)) - val(att), 0, MEJOR.max));
    }
    private tryTackle(d: Body, c: Body, bonus: number) {
        const help = this.squad(d.team).filter((b) => b.i !== d.i && b.lock <= 0 && Math.hypot(b.x - c.x, b.z - c.z) < 2).length;
        const hard = this.cpu.tackle - 1;
        // Máquina contra máquina no hay dedo que se equivoque: se tacklea un poco mejor para que el resultado sea del mismo mundo.
        const cpu = this.human === -1 ? 0.12 : d.team !== this.human ? hard * 0.5 : -hard * 0.2;
        const mano = c.team === this.human && !this.seven; // ataca una persona
        const read = this.stale(); // la salida de siempre: la defensa ya la espera
        let p = (this.seven ? 0.62 : 0.6) + (d.def - 0.6) * 0.5 - (c.fue - 0.6) * 0.28 - (c.vel - 0.6) * 0.18 + bonus - (c.team === this.poss ? this.late * RETREAT.tackle : 0) + cpu + Math.min(2, help) * 0.08 - (1 - d.st) * 0.1 + read * 0.13 + this.brecha(c.team) * MEJOR.tackle + (mano ? this.by(ATAQUE.firme) : 0);
        // Los del costado del ruck lo están esperando: agarran mejor, y estirarse no les cuesta.
        const wait = this.picking && c.x * this.att(c.team) < this.guard && !(this.hueco && this.base && (c.z - this.base.z) * this.hueco > 0.8);
        // Qué tan de lleno llega: cuánto se aparta el tackleador del camino del que corre.
        const v = Math.hypot(c.vx, c.vz);
        if (v > 2) {
            const off = clamp((Math.abs((d.x - c.x) * c.vz - (d.z - c.z) * c.vx) / v - 0.35) / 0.8, 0, 1);
            p += SQUARE * (1 - off) - (this.seven || wait ? 0 : ARM * (mano ? this.by(ATAQUE.brazo) : 1)) * off; // en el seven ya sobra lugar
        }
        if (wait) p += GUARD.hold;
        const trick = this.evade > 0;
        if (this.wet && !(trick && !c.side)) p += WET.tackle;
        if (trick) p -= this.escape(c, d, help) * (1 - read * 0.2) * (1 - this.brecha(c.team) * MEJOR.trick) * (mano ? this.by(ATAQUE.finta) : 1);
        d.cd = 1.1;
        const n = this.racha.n, firme = n <= 1 ? 0 : n <= 2 ? RACHA.dos * Math.min(1, (n - 1) / RACHA.pleno) : RACHA.mas;
        if (n < 1) p -= RACHA.suelto * (1 - n);
        p = clamp(p, 0.15, 0.97); p += Math.max(0, RACHA.techo - p) * firme;
        if (this.rng.chance(p)) { this.tackled(c, d, trick && !c.side && !this.palm); return; }
        const miss = missed(c, d, trick && !!c.side); this.racha.n++;
        if ((trick && !c.side) || miss === 'sacude') {
            // Se lo llevó puesto: el tackleador cae de espaldas y él sigue, más lento.
            this.pose(d, 'fall', 1.5); d.how = 3; d.side = 0; d.dir = Math.atan2(c.z - d.z, c.x - d.x);
            d.vx = c.vx * 0.75; d.vz = c.vz * 0.75; this.play('hit'); this.impact(d, 0.45 + this.force(c, d) * 0.4, c.vx, c.vz);
            if (!trick) this.beat(c, d);
        } else {
            this.pose(d, 'dive', 1.05); this.beat(c, d);
            // Le tocó un pie: sigue, pero trastabillando.
            if (miss === 'tropieza') { if (c.anim === 'fend') this.pose(c, 'step'); if (c.anim === 'step') c.how = 3; }
        }
        const left = AFTER[miss]; c.vx *= left; c.vz *= left; this.safe = BREAK.rest;
        // Los de al lado cerraban sobre él: tienen que frenar y girar. El que maneja la persona sigue siendo de ella.
        for (const q of this.squad(d.team)) if (q !== d && q.lock <= 0 && !(q.team === this.human && q.i === this.ctl) && Math.hypot(q.x - c.x, q.z - c.z) < BREAK.near) q.lock = mano ? this.by(ATAQUE.giro) : BREAK.turn * (this.seven ? 0.5 : 1);
        this.stats[c.team].b++; this.anota(c.p, 'quiebres'); this.anota(d.p, 'errados');
        if (this.rng.chance(0.3)) this.play('ooh');
    }

    /** Con cuánta fuerza se encuentran dos: lo rápido que se acercan y lo que pesan. De 0 a 1. */
    private force(c: Body, d: Body) { return clamp((Math.hypot(c.vx - d.vx, c.vz - d.vz) - 5) / 13, 0, 1) ** 1.7 * 0.9 + clamp((c.fue + d.fue) / 2 - 0.5, 0, 0.5) * 0.3; }
    /** Lo que corre el que cayó tackleado hasta quedar quieto, en metros de cancha: ahí se arma el ruck. */
    private fell: [number, number] = [0, 0];
    /** Cuánto viene retrocediendo la defensa, de 0 a 2: tres rucks ganando metros y ya no llega a pararse bien. */
    private get late() { return this.phases ? clamp(this.roll, 0, 3) * 0.67 : 0; }
    /** Cuánto se gastó el pick and go, o chocar sin pasarla: 0 el primero, 4 cuando ya lo espera toda la defensa. */
    private stale() { return Math.max(this.calco, this.picking ? clamp(this.picks - 1, 0, 4) : 0, this.moved ? 0 : Math.min(4, this.solo), this.prep?.va && this.prep.quien === this.ball.holder ? this.prep.leida : 0); }
    /** Cómo lo agarra, según de dónde viene: 0 a las piernas, 1 de frente con el hombro, 2 de atrás por la cintura, 3 de los tobillos. El segundo que llega, 4: arriba, a la pelota. */
    private wrap(c: Body, d: Body, feet = false) {
        c.hug = 0; d.tie = c.i; d.hug = Math.atan2(c.z - d.z, c.x - d.x);
        const face = Math.cos(d.hug - c.dir);
        d.how = c.how = face < -0.55 ? 1 : face > 0.6 ? 2 : 0; if (feet) d.how = 3;
    }
    /** El que lo agarró estirándose llega hasta el cuerpo mientras caen: si no, uno terminaba a dos metros del otro. */
    private junta(d: Body, c: Body) { const dx = c.x - d.x, dz = c.z - d.z, gap = Math.hypot(dx, dz), k = Math.max(0, gap - PEGADO) / (gap || 1) / SLIDE.run; d.vx += dx * k; d.vz += dz * k; }
    /** El que se saca de encima un tackle también lo muestra: la mano si lo tiene de frente, el paso si le vino de costado. */
    private beat(c: Body, d: Body) {
        if (c.anim !== 'move' && c.anim !== 'grab') return;
        const dz = c.z - d.z;
        if (Math.abs(dz) < 0.45) { c.side = 0; this.pose(c, 'fend'); } else { c.side = Math.sign(dz); this.pose(c, 'step'); }
    }
    private tackled(c: Body, d: Body, crash = false) {
        this.racha = { de: -1, n: 0 };
        const at = this.att(c.team), x = c.x, z = c.z;
        this.stats[d.team].a++; this.anota(d.p, 'tackles'); this.bajan(c.p, x); // el segundo que llega ayuda, pero el tackle es uno solo
        const power = this.force(c, d), v0 = [d.vx - c.vx, d.vz - c.vz];
        this.play('hit'); this.impact(c, power, v0[0], v0[1]);
        if (!this.opt.practice && this.rng.chance(KNOCK * (1.6 - (c.st + d.st) / 2))) this.hurt(this.rng.chance(0.55) ? c : d);
        const line = L - x * at;
        const again = this.stale();
        // El segundo que llega también lo agarra: en el quince, la mitad de los tackles son de a dos.
        const near = this.seven ? null : this.nearest(d.team, x, z, (b) => b !== d && b.lock <= 0 && b.i !== this.ctl && !this.barred(b) && Math.hypot(b.x - x, b.z - z) < 2.1), pal = near && this.rng.chance(0.65) ? near : null;
        // Para dónde caen y cuánto corren sale del choque: peso, velocidad, ángulo y si llegó lanzado o parado.
        const hit = empujar(clash(c, d, { at, pals: pal ? 1 : 0, spent: again, crash }), at, this.juntos(c), again), v = SLIDE.run;
        // Trabados de pie, con los forwards encima: no cae nadie.
        if (line > 5 && (hit.kind === 'frena' || hit.kind === 'atras') && this.canMaul(c) && this.rng.chance(STAND)) { const { solo, picks } = this; this.openMaul(c); if ((this.phase as string) === 'maul') { this.solo = solo; this.picks = picks; return; } }
        this.fell = [hit.mx, hit.mz]; c.vx = d.vx = hit.mx / v; c.vz = d.vz = hit.mz / v; this.junta(d, c);
        if (hit.won > 0.5 && power > 0.55 && this.rng.chance(0.6)) this.play('ooh');
        this.pose(d, 'dive', 1.3); this.pose(c, 'fall', 1.6); this.wrap(c, d, hit.kind === 'tobillos');
        // Uno abajo y el otro arriba, a la pelota.
        if (pal) { this.pose(pal, 'dive', 1.1); pal.vx = c.vx; pal.vz = c.vz; this.junta(pal, c); pal.tie = c.i; pal.hug = Math.atan2(z - pal.z, x - pal.x); pal.how = 4; }
        // Adentro del ingoal todavía se la pueden sostener: hace falta que lleguen dos.
        if (line < 0 && this.squad(d.team).some((b) => b !== d && b.lock <= 0 && Math.hypot(b.x - x, b.z - z) < 1.8) && this.rng.chance(clamp(0.4 + (d.fue - c.fue) * 0.8, 0.1, 0.7))) {
            if (this.adv?.team === c.team) { this.back(); return; }
            this.play('whistle'); this.play('ooh'); this.say('Retenida en el ingoal', 'Salida desde la línea de goal', this.toneFor(d.team));
            this.ball.holder = -1; this.stop(() => this.setRestart(d.team, -this.att(d.team) * L, true));
            return;
        }
        if (line < 0 || (line < 1.6 && hit.mx * at > 0.25 && this.rng.chance(0.3 + c.fue * 0.35))) { this.tryAt(c); return; }
        if (-x * at > L) { this.annul(c); return; }
        if (this.rng.chance(0.012)) { this.penalty(c.team, x, z, 'Tackle alto', d); if (this.phase !== 'play') return; }
        // Offload: se pide con cualquier pase justo antes del golpe, y sale para el lado pedido.
        const human = c.team === this.human, side = human && this.offT > 0 ? this.offSide : 0;
        const mate = this.receiver(c, side, 1);
        if (mate && Math.hypot(mate.x - x, mate.z - z) < 7 && (human ? !this.spent && (this.aBuf > 0 || side !== 0) : !this.received && this.rng.chance((0.05 + c.man * 0.075) * hit.offload * (this.wet ? WET.cpu.offload : 1)))) {
            if (human) { this.spent = true; this.aBuf = 0; this.offT = 0; }
            if (this.rng.chance((0.5 + c.man * 0.45) * (0.75 + 0.25 * hit.offload) - (this.wet ? WET.offload : 0))) { const h = c.how; this.throwTo(c, mate); this.pose(c, 'fall', 1.6); c.how = h; return; }
            // Casi siempre el que tacklea no lo deja soltarla: se cae cada tanto, y si no, hay ruck.
            if (this.rng.chance(SLIP.offload + (this.wet ? WET.offload : 0))) { this.knockOn(c, x, z); return; }
        } else if (this.rng.chance((SLIP.hit + again * 0.008 + (crash ? 0.025 : 0)) * (this.received ? 0.4 : 1) * hit.spill)) { this.knockOn(c, x, z); return; }
        this.setRuck(c);
    }

    /* ================= ruck ================= */
    private setRuck(c: Body) {
        this.go('ruck'); this.order = null; this.vino = false; this.llego = 0; this.toco = 9; this.sordo = 0; this.received = false; this.pocket = -1; this.prep = null;
        if (this.adv?.team === c.team) this.adv.rucks++;
        if (c.anim === 'fall') c.hug = 1; // en el dibujo la suelta recién cuando cae
        // Al que mete las manos en todos los rucks lo esperan; si deja pasar uno, se olvidan.
        const h = other(c.team); this.hands[h] = clamp(this.hands[h] - 1, 0, 4);
        const won = (c.x - (this.phases ? this.lastRuck : this.gain)) * this.att(c.team);
        // Ganar un metro empuja a la defensa para atrás; perderlo, corta el envión. Cada posesión arranca de cero.
        const roll = this.phases ? this.roll : 0;
        this.roll = won > 1 ? roll + 1 : won < 0 ? 0 : roll; this.lastRuck = c.x;
        if (this.opt.mio) { this.human = -1; this.ctl = -1; }
        this.poss = c.team; this.phases++;
        this.solo = this.moved ? 0 : this.solo + 1; this.moved = false;
        if (c.team === this.human && this.solo === 3 && this.picks < 2) this.say('Ya te leyeron', 'Chocás siempre igual. Movela con un pase', 'info');
        const x = clamp(c.x + this.fell[0], -L + 1, L - 0.7), z = clamp(c.z + this.fell[1], -W + 1.5, W - 1.5); this.fell = [0, 0];
        this.hasta = x; // los metros llegan hasta donde quedó la pelota, no hasta donde lo agarraron
        this.ball = { x: x - this.att(c.team) * 0.5, y: 0.2, z, vx: 0, vy: 0, vz: 0, holder: -1, spin: 0 };
        if (!this.picking) this.picks = 0;
        this.picking = false;
        // Ganar metros da pelota rápida; si lo frenaron en seco, la limpieza tarda.
        const raw = clamp(RUCK.mid - clamp(won, -3, 4) * 0.16 + this.rng.float(-0.3, 0.45) + (this.wet ? WET.ruck : 0), RUCK.min, RUCK.max), T = raw * (this.seven ? 0.8 : 1) * (this.human < 0 ? 1 : this.by(SLOW)), open = T * this.rng.float(0.42, 0.56), def = other(c.team);
        c.lock = Math.max(c.lock, T + 0.4);
        this.ruck = { x, z, T, joined: [], open, shut: open + (def === this.human || def === this.opt.mio?.team ? this.by(FISH) : FISH_CPU), fish: 99, fished: false, early: false, next: 0, pace: raw <= RUCK.quick ? 'rapida' : raw >= RUCK.slow ? 'lenta' : '' };
        for (const t of [0, 1] as Side[]) {
            const own = t === c.team, base = this.seven ? (own ? 2 : 1) : own ? 3 : rush(this.teams[t].tactics.presion);
            // Los tuyos los mandás vos: entran los de siempre menos uno, y cada toque suma otro.
            const n = t === this.human ? base - 1 : base + (own || this.seven ? 0 : this.picks > 2 ? 1 : 0);
            for (let i = 0; i < n; i++) this.commit(t);
        }
        if (def !== this.human) {
            const brain = this.human < 0 ? 0.9 : this.cpu.brain;
            // Cuanto más se repite el pick and go, más cerca está el que pesca.
            if (this.rng.chance(clamp(0.12 + brain * 0.06 + this.worn() * 0.12, 0, 0.85))) this.ruck.fish = Math.max(0.3, open + FISH_CPU / 2 + this.rng.normal(0, (0.17 / Math.max(0.5, brain)) * (1 - this.worn() * 0.17)));
        }
        this.base = { x, z, gap: 1, kind: 'ruck', think: 0 };
        this.ritmo = this.seven ? 0 : raw <= RUCK.quick ? 1 : raw >= RUCK.slow ? -1 : 0; this.sale = -1; this.hueco = 0;
        if (!this.seven && L - x * this.att(c.team) > 6) {
            const falta = this.rng.chance(SALIDA.hueco[this.ritmo > 0 ? 'rapida' : this.ritmo < 0 ? 'lenta' : 'media']), s = this.rng.chance(0.5) ? 1 : -1;
            if (falta && W - z * s > 7) this.hueco = s;
        }
        this.pickCtl();
        if (c.team === this.human) this.ctl = this.at(c.team, 8).i;
    }
    /** Manda un hombre más al ruck. El que entra después falta en la línea. */
    private commit(t: Side): boolean {
        const r = this.ruck!, at = this.att(t), own = t === this.poss, n = r.joined.filter((i) => this.bodies[i].team === t).length;
        if (n >= (this.seven ? 3 : RUCK_MAX)) return false;
        const far = (b: Body) => Math.hypot(b.x - r.x, b.z - r.z) + (b.num > 7 ? 5 : 0);
        const b = this.squad(t).filter((q) => q.lock <= 0 && !r.joined.includes(q.i) && q.num !== 8 && q.num < (own ? 14 : 13)).sort((p, q) => far(p) - far(q) || p.i - q.i)[0];
        if (!b) return false;
        b.tx = r.x - at * (0.75 + Math.floor(n / 2) * 0.55); b.tz = r.z + (n === 0 ? 0 : n % 2 ? 0.6 : -0.6);
        r.joined.push(b.i);
        return true;
    }
    /** Los que ya llegaron al ruck: el que mandaste tarde no pesa. */
    private inRuck(t: Side): Body[] {
        const r = this.ruck!;
        return r.joined.map((i) => this.bodies[i]).filter((b) => b.team === t && b.lock <= 0 && Math.hypot(b.x - r.x, b.z - r.z) < 2.4);
    }
    /** Cuánto empujan entre todos: con esto se decide el ruck y con esto se dibuja la barra. */
    private weight(l: Body[]) { return l.reduce((v, b) => v + 0.5 + b.fue * 0.5 + b.def * 0.3, 0); }
    /** Un intento de pesca por ruck: en la ventana se roba, fuera de la ventana es penal. */
    /** Si ya llegó el medio scrum a este ruck, y hace cuánto. */ private vino = true; private llego = 9;
    /** Hace cuánto que no se toca nada en el ruck, cuánto falta para volver a escuchar y hasta cuándo se puede estirar. */ private toco = 9; private sordo = 0; private sordoMax = 0;
    /** La pelota está en el ruck tuyo y todavía no se puede jugar: falta el medio scrum, o recién llega. */
    get espera() { return this.human >= 0 && this.poss === this.human && this.base?.kind === 'ruck' && (this.phase === 'ruck' || this.phase === 'base') && (!this.vino || (this.phase === 'base' && this.sordo > 0)); }
    /** El nueve ya está: se la puede pasar o salir con ella. Lo que todavía no aparece es la patada. */
    get respiro() { return this.espera && this.vino; }
    /** Hasta que llega el medio scrum solo se suma gente. Lo que se apretó antes no queda anotado, tampoco si se suelta después: hace falta un toque nuevo. */
    private conNueve(inp: Input): Input {
        const b = this.base!, suelta = this.phase === 'base';
        if (!this.vino) { const n = this.half9(); this.vino = Math.hypot(n.x - b.x, n.z - b.z) < LLEGA || (suelta && this.pt >= 3); this.llego = 0; } else this.llego += DT;
        if (this.vino && suelta && this.sordo > 0) {
            this.sordo -= DT; this.sordoMax -= DT;
            if ((inp.a.hit || inp.b.hit) && this.sordoMax > 0) this.sordo = Math.max(this.sordo, SORDO.otro);
        }
        if (!this.espera) return inp;
        const off = { down: false, hit: false, up: false, held: 0 };
        if (inp.b.down || inp.b.up) this.gastado = true;
        if ((suelta && (inp.a.down || inp.a.up)) || (!this.vino && inp.side)) this.spent = true;
        const q = { ...inp, a: suelta ? off : inp.a, b: off, d: off };
        return this.vino ? q : { ...q, c: off, side: 0, far: false, pass: false };
    }
    private fishing() {
        const r = this.ruck!, att = this.poss, def = other(att), D = this.inRuck(def), A = this.inRuck(att);
        const d = this.pescador(def);
        const me = def === this.human, tell = (why: string) => { if (me) this.say(why); };
        if (r.fished) return;
        if (!d) { tell('Todavía no llegó nadie'); return; }
        // En el primer ruck de una posesión (la salida, un robo) todavía venís apretando para tacklear: apurarse gasta el intento, pero no es penal.
        if (me && r.early && this.phases <= 1 && this.pt < r.open) { r.fished = true; tell('Muy temprano: ya no podés pescar este'); return; }
        // El primer apuro se avisa y no cuesta nada: recién el segundo es mano en el ruck.
        if (me && !r.early && this.pt < r.open) { r.early = true; this.say('Todavía no', 'Pescá cuando la barra llegue al verde', 'info'); return; }
        const known = Math.min(3, this.hands[def]);
        r.fished = true; this.hands[def] += 2;
        if (this.pt < r.open || this.pt > r.shut) {
            if (this.rng.chance(this.pt < r.open ? 0.6 : 0.5)) this.penalty(att, r.x, r.z, 'Manos en el ruck', undefined, d); else tell(this.pt < r.open ? 'Muy temprano: zafaste' : 'Muy tarde: zafaste');
            return;
        }
        if (!this.rng.chance(clamp(0.4 + d.def * 0.36 + (D.length - 1) * 0.06 - A.length * 0.1 + this.worn() * 0.07 - known * 0.08, 0.08, 0.85) * (me && known ? this.by(CONTEST) : 1))) { tell(A.length > D.length ? `Lo limpiaron: ${A.length} contra ${D.length}` : 'La aguantó el tackleado'); return; }
        // Pescó bien: si el tackleado quedó solo, la retiene y es penal.
        if (this.rng.chance(A.length < 2 ? 0.6 : 0.2)) this.penalty(def, r.x, r.z, 'No suelta la pelota', undefined, this.bodies[this.lastCarrier]);
        else this.steal(`La pescó ${nameOf(d.p)}`, d);
    }
    /** Se la llevan los que defienden. El aviso dice por qué se perdió. */
    private steal(why: string, by: Body) {
        const r = this.ruck!, att = this.poss, def = other(att);
        this.stats[att].d++; this.anota(this.bodies[this.lastCarrier].p, 'perdidas'); this.anota(by.p, 'robos'); this.vino = false;
        if (this.adv?.team === att) { this.back(); return; }
        this.play('ooh');
        const lento = this.tarde(att); // al que lo mandaron tarde se lo ve llegar tarde
        this.say('Pelota robada', lento && /^(Nadie|Eran)/.test(why) ? `${nameOf(lento.p)} llegó tarde` : why, this.toneFor(def)); r.gano = def;
        const { x, z } = this.ball; this.poss = def; this.phases = 0; this.roll = 0; this.gain = r.x; this.picks = 0; this.solo = 0;
        this.freeRuck();
        this.toBase('ruck', r.x, r.z, 1);
        // Pasa para el otro lado por entre los pies: no aparece de golpe.
        const q = this.ball; this.base!.fall = { x: x - q.x, y: 0, z: z - q.z, t: 0 }; q.x = x; q.z = z;
    }
    /** Lo mismo que `stale`, visto desde el ruck que dejó el último choque. */
    private worn() { return clamp(Math.max(this.picks, this.solo) - 1, 0, 4); }
    private freeRuck() { for (const b of this.bodies) if (b.lock > 0) b.lock = Math.min(b.lock, 0.6); }
    /** Cada uno de los que entraron va a su lugar y ahí se queda, también mientras la pelota espera al nueve. */
    private holdRuck(r: Ruck) {
        // Solo para el dibujo: quién viene ganando el empuje, de -1 a 1. El que gana baja y pasa por arriba de la pelota; el otro se endereza y cede.
        const pesan = clamp((this.weight(this.inRuck(this.poss)) - this.weight(this.inRuck(other(this.poss)))) * 0.7, -1, 1);
        // Resuelto, el que se la quedó pasa por arriba, aunque la haya ganado de contra.
        const gana = r.gano === undefined ? pesan : (r.gano === this.poss ? 1 : -1) * Math.max(0.55, Math.abs(pesan));
        // El que pesca se vuelca sobre la pelota mientras se la puede robar: se lo ve venir.
        const pt = this.pt, def = other(this.poss), abierta = this.phase === 'ruck' && !r.fished && pt > r.open - 0.3 && pt < r.shut, manos = abierta ? this.pescador(def) : null;
        for (const i of r.joined) {
            const b = this.bodies[i];
            if (b.lock > 0) continue;
            this.seek(b, 1);
            if (Math.hypot(b.tx - b.x, b.tz - b.z) < 0.5) { if (b.anim !== 'bind') { this.pose(b, 'bind'); b.hug = 0; this.llega(b, r); } b.side = b === manos ? 1 : 0; b.hug += ((b.team === this.poss ? gana : -gana) - b.hug) * Math.min(1, DT * 4); b.dir = turn(b.dir, this.att(b.team) > 0 ? 0 : Math.PI, 8 * DT); }
        }
    }
    /** El que mete las manos: el mejor defensor de los que ya llegaron. */
    private pescador(def: Side) { const u = def === this.human ? this.mio : null, l = this.inRuck(def); return u && l.includes(u) ? u : l.sort((a, b) => b.def - a.def || a.i - b.i)[0]; }
    /** Cada uno que llega se nota: el montón se sacude para el lado que empuja. Solo para el dibujo. */
    private llega(b: Body, r: Ruck) { for (const i of r.joined) { const q = this.bodies[i]; if (q !== b && q.anim === 'bind') q.hug = clamp(q.hug + (q.team === b.team ? 0.35 : -0.35), -1, 1); } }
    /** Los que se mandaron y no llegaron: frenan y se agarran la cabeza. Devuelve al que le faltaba menos. */
    private tarde(t: Side): Body | undefined {
        const r = this.ruck!, far = (b: Body) => Math.hypot(b.x - r.x, b.z - r.z), l = r.joined.map((i) => this.bodies[i]).filter((b) => b.team === t && b.lock <= 0 && b.out <= 0 && b.anim === 'move' && far(b) >= 2.4).sort((a, b) => far(a) - far(b) || a.i - b.i);
        for (const b of l) this.pose(b, 'sad', 0.5);
        return l[0];
    }
    private stepRuck(inp: Input) {
        const r = this.ruck!, att = this.poss, def = other(att);
        this.toco = inp.a.hit || inp.b.hit ? 0 : this.toco + DT; if (att === this.human) inp = this.conNueve(inp);
        this.holdRuck(r);
        if (this.human >= 0) {
            // La máquina cuida su pelota: si le van con tantos o más, manda otro (hasta donde no es penal).
            if (att !== this.human && !this.seven) {
                const van = (t: Side) => r.joined.filter((i) => this.bodies[i].team === t).length;
                if (van(def) >= van(att) && van(att) < RUCK_FAIR && this.rng.chance(DT * this.by(CUIDA))) this.commit(att);
            }
            if (inp.a.hit && this.pt >= r.next && this.commit(this.human as Side)) r.next = this.pt + 0.22; // de a uno: apretar rápido no suma más
            const own = this.inRuck(this.human as Side), foe = this.inRuck(other(this.human as Side)), mine = own.length, his = foe.length, edge = this.weight(own) - this.weight(foe);
            const men: [number, number] = this.human === 0 ? [mine, his] : [his, mine];
            this.meter = def === this.human
                ? { kind: 'timing', v: clamp(this.pt / r.T, 0, 1), lo: r.open / r.T, hi: Math.min(1, r.shut / r.T), label: r.fished ? 'Ya probaste: sumá gente' : !mine ? 'Está llegando uno tuyo' : this.pt > r.shut ? 'Se cerró: sumá gente' : 'Esperá el verde para pescar', ...(!r.fished && mine && this.pt >= r.open && this.pt <= r.shut ? { alert: 'Pescá ahora' } : {}), men }
                // La barra es de los dos: del equipo 0 desde la izquierda, como en el marcador, y se corre para el que empuja menos.
                : { kind: 'mash', v: clamp(0.5 + (this.human === 0 ? edge : -edge) * 0.13, 0.06, 0.94), label: !mine || edge < -0.15 ? 'Sumá gente o te la roban' : !this.vino ? 'Está llegando el medio scrum' : this.order ? 'Ya elegiste: sale apenas la levanten' : this.aroHueco() ? 'Hay un costado libre: entrá por el aro' : r.pace === 'rapida' ? 'Sale rápida: elegí para dónde' : r.pace === 'lenta' ? 'Sale lenta: elegí para dónde' : 'Es tuya: elegí para dónde sale', men };
        }
        // Con la pelota tuya se puede pedir de antemano: sale cuando el nueve la levanta.
        if (att === this.human && this.pt > 0.3 && (inp.pass || inp.c.hit)) { this.order = hold(inp); this.pocket = -1; this.jug = null; this.saque = null; this.sale = -1; this.armar(inp); }
        if (att === this.human) {
            this.elige(r.T - this.pt);
            const q = this.sale >= 0 ? this.bodies[this.sale] : null;
            // El aro en el pasto: el que viene a buscarla o, si todavía no pediste nada, el costado que quedó solo.
            if (q) this.mark = { x: q.x, z: q.z, r: 0.7 };
            else this.mark = this.order ? null : this.aroHueco();
        }
        if (att === this.human && inp.d.hit) this.callDrop();
        this.align(inp); if (this.phase !== 'ruck') return;
        // El primer instante no cuenta: ahí todavía estás apretando el tackle.
        if (def === this.human && inp.b.hit && this.pt < Math.min(0.45, r.open - 0.12)) this.say('Esperá el verde', 'Pescá cuando la barra llegue al verde', 'info');
        else if (def === this.human ? inp.b.hit : this.pt >= Math.max(0.75, r.fish)) { this.fishing(); if (this.phase !== 'ruck') return; }
        // Se adelantan a la línea: más seguido el que sale a presionar, y el que viene retrocediendo.
        const eager = this.teams[def].tactics.presion * 0.012 + (def === this.human && inp.c.down ? 0.05 : 0);
        if (this.eager < 0 && this.rng.chance(DT * (0.004 + eager) * 0.65 * (1 + this.late * RETREAT.offside))) this.eager = this.nearest(def, r.x, r.z + this.openSide() * 6, (b) => b.lock <= 0 && !r.joined.includes(b.i) && b.i !== this.ctl && b.num !== 14)?.i ?? -1;
        if (this.pt < r.T) return;
        const At = this.inRuck(att), De = this.inRuck(def), push = this.weight(De) - this.weight(At);
        this.freeRuck();
        for (const t of [att, def]) {
            const extra = r.joined.filter((i) => this.bodies[i].team === t).length - (this.seven ? 2 : RUCK_FAIR);
            if (extra > 0 && this.rng.chance(extra * PILE)) { this.penalty(other(t), r.x, r.z, 'Se tiran encima del ruck'); if (this.phase !== 'ruck') return; break; }
        }
        // Nadie llegó a limpiar: el tackleado la retiene o la pierde.
        if (!At.length && De.length && this.rng.chance(0.4)) { this.penalty(def, r.x, r.z, 'No suelta la pelota', undefined, this.bodies[this.lastCarrier]); return; }
        if (De.length && this.rng.chance(clamp(0.02 + push * 0.06 + (At.length ? 0 : 0.3), 0.005, 0.6))) {
            // La ganaron entre todos: se la lleva el que más empujó.
            const by = De.reduce((a, b) => (this.weight([b]) > this.weight([a]) ? b : a));
            this.steal(!At.length ? 'Nadie llegó a limpiar' : De.length > At.length ? `Eran ${De.length} contra ${At.length}` : push > 0 ? 'Se ganó empujando' : 'Se escapó en el empuje', by); return;
        }
        r.gano = att;
        if (inp.a.down) this.spent = true; // el toque para sumar gente no es un pase al soltar
        const { order, pocket, ritmo, sale, hueco } = this;
        this.toBase('ruck', r.x, r.z, 1);
        Object.assign(this, { order, pocket, ritmo, sale, hueco });
    }

    /* ================= maul ================= */
    /** Los forwards se atan alrededor del que la bajó y empujan. Hacen falta seis de pie. */
    private setMaul(need = 6, first?: Body): boolean {
        const b = this.base!, t = this.poss, at = this.att(t), of = (q: Side) => this.squad(q).filter((p) => p.num < 8 && p.lock <= 0 && (!first || Math.hypot(p.x - b.x, p.z - b.z) < 11));
        const own = of(t); if (own.length < need) return false;
        if (first) own.sort((p, q) => Number(q === first) - Number(p === first) || p.i - q.i);
        const x = b.x + at * 0.6, z = clamp(b.z, -W + 3, W - 3), from = { x: this.ball.x, y: this.ball.y, z: this.ball.z };
        this.ruck = null; this.go('maul'); this.order = null;
        this.maul = { x, z, v: 0, push: 0, still: 0, in: [...own, ...of(other(t))].map((q) => q.i), use: 0 };
        this.ball = { ...from, vx: 0, vy: 0, vz: 0, holder: -1, spin: 0 };
        this.say('Maul', this.teams[t].name, this.toneFor(t));
        return true;
    }
    /** Para armar un maul en juego abierto: un forward con la marca encima y tres más al lado. */
    private canMaul(c: Body) {
        if (this.seven || c.num > 7 || this.alone < 0.25 || this.open(c.x, c.z, c.team) > 2.8) return false;
        return this.squad(c.team).filter((b) => b !== c && b.num < 8 && b.lock <= 0 && Math.hypot(b.x - c.x, b.z - c.z) < 11).length >= 3;
    }
    private openMaul(c: Body) {
        const b = this.ball; this.base = { x: c.x - this.att(c.team) * 0.6, z: c.z, gap: 5, kind: 'ruck', think: 0 };
        this.action = null; this.picks = 0; this.picking = false; this.solo = 0; this.moved = false;
        const p = { x: b.x, y: b.y, z: b.z }; if (this.setMaul(4, c)) Object.assign(this.ball, p); else this.base = null;
    }
    private stepMaul(inp: Input) {
        const m = this.maul!, t = this.poss, at = this.att(t), def = other(t);
        const F: [number, number][] = [[0.55, -0.62], [0.6, 0], [0.55, 0.62], [1.35, -0.9], [1.35, 0.9], [1.4, -0.3], [1.4, 0.3], [2.1, 0]];
        const pw: [number, number] = [0, 0], n: [number, number] = [0, 0];
        for (const i of m.in) {
            const b = this.bodies[i], a = this.att(b.team), f = F[n[b.team]++];
            if (b.out > 0) continue;
            b.tx = m.x - a * f[0]; b.tz = m.z + f[1] * a;
            if (b.anim !== 'bind') {
                this.seek(b, 1);
                // Nadie se agacha contra el aire: hace falta uno del otro lado, o que el maul ya esté armado.
                if (Math.hypot(b.tx - b.x, b.tz - b.z) < 0.45 && (this.pt > 1.2 || m.in.some((j) => this.bodies[j].team !== b.team && Math.hypot(this.bodies[j].x - b.x, this.bodies[j].z - b.z) < 1.8))) this.pose(b, 'bind');
                continue;
            }
            b.dir = turn(b.dir, a > 0 ? 0 : Math.PI, 8 * DT); b.vx = at * m.v; b.vz = 0;
            b.x += (b.tx - b.x) * 0.15; b.z += (b.tz - b.z) * 0.15;
            pw[b.team] += 0.4 + b.fue * 0.6;
        }
        if (this.human >= 0) {
            if (inp.a.hit) m.push = Math.min(1.1, m.push + 0.24);
            m.push = Math.max(0, m.push - DT * (0.75 + this.cpu.brain * 0.35));
        }
        const boost = this.human < 0 ? 0 : (m.push - 0.45) * (this.human === t ? 1 : -1);
        const drive = this.pt < 0.7 ? 0 : clamp((pw[t] - pw[def]) * 0.28 + 0.42 + boost - Math.max(0, this.pt - 4) * 0.12, -0.7, 1.5);
        m.v += (drive - m.v) * DT * 1.8; m.x += at * m.v * DT;
        // La pelota va pasando de mano en mano hasta el último: baja y se acomoda, no aparece ahí.
        { const q = this.ball, k = Math.min(1, DT * (this.pt < 0.5 ? 5 : 12)); q.x += (m.x - at * 1.7 - q.x) * k; q.y += (0.95 - q.y) * k; q.z += (m.z - q.z) * k; q.holder = -1; }
        this.base = { x: m.x - at * 2.4, z: m.z, gap: 5, kind: 'ruck', think: 0 };
        this.align(inp);
        if (this.human >= 0) this.meter = { kind: 'mash', v: clamp(0.5 + m.v * (this.human === t ? 0.4 : -0.4), 0, 1), label: this.human === t ? 'Empujá, y sacala antes de que se frene' : 'Frená el maul' };
        const near = L - m.x * at, tail = this.bodies[m.in[0]];
        const out = () => { this.maul = null; for (const i of m.in) { const b = this.bodies[i]; if (b.anim === 'bind' && b.team === def) b.lock = 0.4; } this.toBase('ruck', m.x - at * 1.2, m.z, 3); };
        if (near < 0) { tail.x = at * (L + 0.7); tail.z = m.z; this.maul = null; this.meter = null; this.tryAt(tail); return; }
        // Lo tiran abajo: penal, y si iba derecho al ingoal, try penal.
        if (m.v > 0.45 && this.rng.chance(DT * 0.06)) {
            this.maul = null; this.meter = null;
            if (near < 7 && this.rng.chance(0.4)) { this.penaltyTry(t, m.x, m.z); return; }
            this.penalty(t, m.x, m.z, 'Derrumba el maul'); if (this.phase === 'maul') this.whistle(t, m.x, m.z, 'Derrumba el maul');
            return;
        }
        m.still = this.pt > 1.4 && m.v < 0.14 ? m.still + DT : 0;
        if (t === this.human && inp.b.hit && this.pt > 0.5 && this.porElCostado(this.hacia)) return;
        if (t === this.human ? inp.b.hit && this.pt > 0.5 : (m.still > 0.7 || this.pt > 7) && this.rng.chance(DT * 3)) { this.gastado = t === this.human; out(); return; }
        if (m.still > 2.6 || this.pt > 11) {
            this.maul = null; this.meter = null;
            this.play('whistle'); this.cobra('lado', def); this.say('Maul trabado', `Scrum para ${this.teams[def].name}`, this.toneFor(def));
            this.stop(() => this.setScrum(def, m.x, m.z));
        }
    }
    /** El try que se perdió por una infracción: vale con la conversión adentro, y amarilla. */
    private penaltyTry(t: Side, x: number, z: number) {
        const bad = other(t), g = this.nearest(bad, x, z, (b) => b.num < 8) ?? this.at(bad, 5), who = this.nearest(t, x, z, (b) => b.num < 8) ?? this.at(t, 1);
        this.play('whistle'); this.play('roar');
        this.stats[bad].c++; this.penCount[bad]++; this.anota(g.p, 'penales');
        this.credit(t, who, 'Try penal', (this.opt.tryPts ?? 5) + 2);
        this.card(g, t);
        this.cobra('try', t); this.say('Try penal', `Derrumbaron el maul. Amarilla para ${nameOf(g.p)}`, this.toneFor(t));
        this.stop(() => this.kickoff(t), 2.2);
    }
    /** Amarilla: diez minutos. La segunda, o un golpe a la cabeza, es roja y no vuelve. */
    private card(g: Body, t: Side, straight = false) {
        const red = straight || this.booked.has(g.p.id);
        this.booked.add(g.p.id);
        this.cards.set(g.p.id, red ? 'roja' : 'amarilla');
        // El golpe a la cabeza se paga más caro que dos amarillas.
        if (red) this.bans.set(g.p.id, straight ? 3 : 1);
        g.out = red ? 1e9 : this.seven ? 120 : 600;
        this.cobra(red ? 'roja' : 'amarilla', t); this.say(red ? 'Tarjeta roja' : 'Tarjeta amarilla', red ? `${nameOf(g.p)} no vuelve` : `${nameOf(g.p)}, ${this.seven ? 'dos' : 'diez'} minutos afuera`, this.toneFor(t));
    }

    /* ================= base: la pelota limpia ================= */
    /** Si la pelota está en las 22 propias porque la metió ahí su propio equipo. */
    private back22: [boolean, boolean] = [false, false]; private was22: [boolean, boolean] = [false, false];
    private order: Input | null = null;
    private toBase(kind: 'ruck' | 'scrum' | 'lineout', x: number, z: number, gap: number, top?: number) {
        const { x: fx, y: fy, z: fz } = this.ball;
        const pedida = !!this.order || this.pocket >= 0;
        this.order = null; this.moved = false; this.pocket = -1; this.ritmo = 0; this.sale = -1; this.hueco = 0;
        if (kind !== 'ruck') this.solo = 0;
        this.go('base');
        // La pelota ya salió: el que todavía venía de lejos no entra más y vuelve a su línea.
        const r = this.ruck; if (!r || kind !== 'ruck') this.vino = true;
        // Si ya elegiste para dónde sale, no hay nada que esperar.
        this.sordo = r && kind === 'ruck' && !pedida ? Math.max(0, SORDO.ver - (this.vino ? this.llego : 0), this.toco < SORDO.antes ? SORDO.rato : 0) : 0; this.sordoMax = SORDO.tope;
        if (r) r.joined = r.joined.filter((i) => { const q = this.bodies[i]; return q.anim === 'bind' || Math.hypot(q.x - r.x, q.z - r.z) < 2.4; });
        this.chain = 0;
        this.cam = 'tv'; this.camAt = null; this.clear = false; this.dropAsked = false;
        this.base = { x, z, gap, kind, think: this.rng.float(0.25, 0.9) * (1.35 - this.teams[this.poss].tactics.ritmo * 0.7) };
        this.ball = { x: x - this.att(this.poss) * 0.7, y: 0.2, z, vx: 0, vy: 0, vz: 0, holder: -1, spin: 0 };
        // Del line baja de las manos del saltador: no aparece de golpe en el piso.
        if (top !== undefined) { this.base.top = top; Object.assign(this.ball, { x: fx, y: fy, z: fz }); }
        else if (kind !== 'ruck') { const b = this.ball; this.base.fall = { x: fx - b.x, y: fy - b.y, z: fz - b.z, t: 0 }; b.x = fx; b.y = fy; b.z = fz; }
        this.pickCtl();
        if (this.poss === this.human) this.ctl = this.half9().i;
    }
    /** El que saca la pelota: el medio scrum, o el que esté más a mano si él quedó en el piso. */
    private half9(): Body {
        const b = this.base!, h = this.at(this.poss, 8);
        // Si no llega, la saca el que está más a mano.
        if (h.lock <= 0 && Math.hypot(h.x - b.x, h.z - b.z) < (this.pt > 1.6 && b.top === undefined ? 2.4 : 14)) return h;
        return this.nearest(this.poss, b.x - this.att(this.poss), b.z, (q) => q.lock <= 0 && q.anim !== 'bind' && q.anim !== 'jump' && q.anim !== 'lift') ?? h;
    }
    private openSide() { const z = this.base!.z; return z > 2 ? -1 : z < -2 ? 1 : this.phases % 2 ? 1 : -1; }

    /** Elige a quién le va a llegar el pase cuando falta poco para que salga, así toma carrera. */
    private elige(falta: number) {
        if (this.seven || falta > SALIDA.carrera || this.pocket >= 0 || this.jug || this.base!.kind !== 'ruck') return;
        const q = this.sale >= 0 ? this.bodies[this.sale] : null, o = this.order;
        if (q && q.lock <= 0 && q.vx * this.att(this.poss) > 1) return; // ya arrancó: no se cambia
        this.sale = this.poss === this.human && !o?.pass ? -1 : this.baseReceiver(o ? o.side || (Math.abs(o.mz) > 0.3 ? Math.sign(o.mz) : 0) : 0, o?.far ? 2 : 1, !!o?.side)?.i ?? -1;
    }
    /** La carrera del que la va a recibir: espera atrás y arranca para llegar lanzado sin pasarse de la pelota. */
    private lanzado(q: Body, at: number) {
        const b = this.base!, falta = this.phase === 'ruck' ? this.ruck!.T - this.pt : this.poss === this.human ? 0 : b.think - this.pt;
        // `need`: lo que recorre mientras viaja el pase. Lo que sobra es para tomar carrera.
        const need = 1.2 + (this.topSpeed(q) * 0.8 * Math.hypot(q.z - b.z, 3)) / 15, room = (b.x - q.x) * at - need;
        if (room <= 0 || (q.vx * at < 2 && falta > Math.sqrt(room / 4.2))) { q.tx = this.deep(b.x, need + (falta > 0.4 ? 2 : 0), at); this.seek(q, 1); this.faceBall(q); return; }
        q.tx = b.x; q.tz = q.z; this.push(q, at * Math.min(this.topSpeed(q), room / Math.max(0.12, falta) + 1), 0, 9);
    }
    /** Acomoda a los dos equipos alrededor de una formación fija. */
    private align(inp: Input) {
        const b = this.base!, t = this.poss, at = this.att(t);
        const joined = this.ruck?.joined ?? this.maul?.in ?? [];
        const still = (q: Body) => joined.includes(q.i) || q.anim === 'bind' || (b.top !== undefined && (q.anim === 'jump' || q.anim === 'lift'));
        const open = this.openSide(), S = open > 0 ? W - b.z : b.z + W, B = 2 * W - S;
        const nine = this.half9(), w = 0.78 + this.teams[t].tactics.ancho * 0.3;
        const lane: Record<number, [number, number]> = {
            9: [0.19 * S * w, 4.8], 11: [0.4 * S * w, 6.6], 12: [0.6 * S * w, 8.4], 10: [Math.min(0.94, 0.86 * w) * S, 11.5], 14: [0.5 * S, 17], 13: [-Math.max(2.8, 0.62 * B), 8.5],
        };
        if (this.seven) { lane[9] = [0.24 * S, 4.8]; lane[11] = [0.52 * S, 6.5]; lane[14] = [0.84 * S, 8.5]; }
        const pods: [number, number][] = this.seven ? [[-Math.max(3, 0.45 * B), 4], [0.12 * S, 3.4], [0.38 * S, 5.6]] : [[6, SALIDA.hondo], [9, SALIDA.hondo + 0.6], [12, SALIDA.hondo], [Math.max(17, 0.44 * S), 5], [Math.max(20, 0.44 * S + 3.2), 5.6], [-Math.min(7, 0.45 * B), 3], [-Math.min(11, 0.75 * B), 3.8], [Math.max(23, 0.44 * S + 6.4), 5]];
        // Las puntas no cruzan la cancha en cada ruck: la abierta es la que ya está de ese lado.
        const [e1, e2] = [this.at(t, 10), this.at(t, 13)], swap = (e1.z - e2.z) * open < 0, pack: Body[] = [];
        for (const q of this.squad(t)) {
            if (q === nine) { q.tx = b.x - at * (b.top === undefined ? 1 : 3.4); q.tz = b.z + (b.top === undefined ? -open * 0.35 : -Math.sign(b.z) * 2.2); if (q.lock <= 0) this.seek(q, 1); continue; }
            if (still(q) || q.lock > 0) continue;
            if (this.prep && this.alGrupo(q, at)) continue;
            if (q.i === this.sale) { this.lanzado(q, at); continue; }
            if (q.num < 8) { pack.push(q); continue; }
            if (q.i === this.pocket) { [q.tx, q.tz] = this.pocketAt(); this.seek(q, 1); this.faceBall(q); continue; }
            const g = this.jug && puesto(this.jug, q.i, this.roomTo(this.jug.s)); if (g) { q.tx = this.deep(b.x, g[1], at); q.tz = clamp(b.z + g[0], -W + 1.5, W - 1.5); this.seek(q, 1); this.faceBall(q); continue; }
            const [dz, dx] = lane[swap && q === e1 ? 13 : swap && q === e2 ? 10 : q.num] ?? [4, 6];
            q.tx = this.deep(b.x, dx, at); q.tz = clamp(b.z + open * dz, -W + 1.5, W - 1.5);
            this.seek(q, 0.9); this.faceBall(q);
        }
        this.place(pack, pods.slice(0, pack.length).map(([dz, dx]): [number, number] => [open * dz, dx]), b, at);
        for (const q of pack) { this.seek(q, 0.9); this.faceBall(q); }
        // Defensa: en línea detrás del último pie.
        const d = other(t), limX = this.offLine(b, at), floor = Math.max(limX * at, L), pen = this.phase === 'penalty', to = (dx: number, over = 0) => at * Math.min(limX * at + dx, floor + over);
        const D = this.squad(d).filter((q) => !still(q) && q.lock <= 0);
        if (d === this.human && inp.a.hit && this.phase === 'base') this.pickCtl(true);
        const steering = Math.hypot(inp.mx, inp.mz) > 0.12;
        const user = d === this.human && steering ? D.find((q) => q.i === this.ctl) : undefined;
        if (user) this.userRun(user, inp, limX);
        const [w1, w2] = [this.at(d, 10), this.at(d, 13)], wing = (w1.z - w2.z) * open > 0 ? w1 : w2, full = this.at(d, 14), sweep = this.at(d, 8);
        const late = b.kind === 'ruck' ? this.late : 0, F = formaDe(this.seven || pen ? undefined : this.teams[d].tactics), otro = F.fondo ? (wing === w1 ? w2 : w1) : null;
        const rest = D.filter((q) => q !== full && q !== otro && (this.seven || (q !== wing && (q !== sweep || F.nueve))));
        // Más gente del lado abierto, un par cuidando el ciego.
        // Dos pick and go seguidos y la defensa se cierra sobre el eje: queda lugar afuera.
        const close = Math.max(b.kind === 'ruck' ? Math.min(F.cerca, Math.max(0, rest.length - 4)) : 0, this.picks > 1 && this.phase !== 'penalty' ? Math.max(0, Math.min(8, this.picks * 2, rest.length - 3)) : 0);
        assignByZ(rest, rest.map((_, j) => {
            if (j < close) return { x: to(0.6), z: clamp(b.z + (j % 2 ? 1 : -1) * (0.9 + Math.floor(j / 2) * 1.1), -W + 1.5, W - 1.5) };
            const i = j - close, free = rest.length - close, nb = Math.max(0, Math.round((free * B) / (2 * W + 6)) - F.lado);
            const blind = i < nb, n = blind ? i : i - nb, m = Math.max(1, blind ? nb : free - nb);
            const span = (blind ? B : S) * (blind ? 0.75 : 0.84 * F.ancho - late * 0.13), side = blind ? -open : open, post = POST0 + (this.hueco === side && !pen ? SALIDA.paso : 0);
            return { x: to((b.gap > 2 ? 1 : 0.6) + late * 0.7), z: clamp(b.z + side * (post + (span * (n || !this.seven ? n + 0.25 : GUARD.seven)) / m), -W + 1.5, W - 1.5) };
        }));
        // Uno se apura y sale antes que la pelota: cuando pisa del otro lado, es offside.
        const fast = this.eager >= 0 ? this.bodies[this.eager] : null;
        if (fast && rest.includes(fast) && fast !== user && !pen && b.kind === 'ruck' && b.gap < 2) fast.tx = limX - at * 2.4;
        for (const q of rest) if (q !== user) { this.seek(q, pen || q === fast || (close && Math.abs(q.tz - b.z) < 5) ? 1 : 0.95); this.faceBall(q); }
        // Los de atrás cuidan la patada: lejos de su ingoal esperan hondos y, cuanto más cerca están los palos, más se meten en la línea.
        const deep = clamp((L - 12 - b.x * at) / 50, 0, 1), alcance = this.kickFar(this.at(t, 9), 1, false);
        for (const [q, dx, z] of [[wing, 5 + deep * deep * alcance * FONDO.quieta, b.z + open * S * 0.8], [full, this.seven ? 16 : 11 + deep * (4 + deep * (alcance * FONDO.full - 15)), b.z + open * S * (0.2 - deep * FONDO.cruza)], ...(F.nueve ? [] : [[sweep, b.gap + 6, b.z + open * 4] as [Body, number, number]]), ...(otro ? [[otro, 8 + deep * 14, b.z - open * B * 0.7] as [Body, number, number]] : [])] as [Body, number, number][]) {
            if (!D.includes(q) || q === user || (this.seven && q !== full)) continue;
            // Cerca de los palos se defiende sobre la línea de goal: solo el fullback espera un paso atrás, por el rastrón.
            q.tx = at * Math.min(b.x * at + dx, floor + (q === full && !pen ? 3 : 0)); q.tz = clamp(z, -W + 3, W - 3); this.seek(q, 0.85); this.faceBall(q);
        }
        if (fast && (fast.x - limX) * at < -0.8 && fast.tx * at < limX * at) { this.eager = -1; this.penalty(t, limX, fast.z, 'Offside', undefined, fast); }
    }

    private stepBase(inp: Input) {
        const b = this.base!, t = this.poss, at = this.att(t);
        if (t === this.human && b.kind === 'ruck') inp = this.conNueve(inp);
        this.flow = { team: t, s: this.openSide(), z: b.z, set: b.kind !== 'ruck' };
        // Nadie agarrado sigue con el envión que traía: los del ruck van a su lugar y los del maul se plantan.
        if (this.ruck) this.holdRuck(this.ruck); else for (const q of this.bodies) if (q.anim === 'bind' && q.lock <= 0) this.push(q, 0, 0, 8.5);
        this.align(inp); if (this.phase !== 'base') return;
        if (b.fall) {
            // La del scrum va pasando entre los pies hasta el ocho; la del line baja de las manos.
            const f = b.fall, q = this.ball, T = b.kind === 'scrum' ? 0.6 : FALL, k0 = f.t / T; f.t = Math.min(T, f.t + DT); const by = f.t / T - k0;
            q.x -= f.x * by; q.y -= f.y * by; q.z -= f.z * by; if (f.t >= T) delete b.fall;
        }
        const nine = this.half9();
        if (b.top !== undefined) { this.stepTop(inp, nine); return; }
        if (t !== this.human) this.elige(b.think - this.pt);
        if (t === this.human) {
            // Lo que pedís mientras llega el nueve queda anotado y sale apenas la levanta.
            if (((inp.a.up || inp.pass) && !this.spent) || inp.b.up || inp.c.hit) { this.order = hold(inp); this.saque = null; this.armar(inp); }
            if (inp.b.down) { this.aimFrom(inp, at); this.steer(inp, at); }
            if (inp.d.hit) { this.saque = null; this.callDrop(); }
            if (this.order) { this.pocket = -1; this.jug = null; } // pidió otra cosa: vale lo último
        }
        if (Math.hypot(nine.x - b.x, nine.z - b.z) >= 1.9 && this.pt < 3) { if (t === this.human) this.ctl = nine.i; return; }
        if (this.order) { inp = this.order; this.order = null; this.spent = false; }
        const lim = this.offLine(b, at);
        const leave = () => {
            this.phase = 'play'; this.pt = 0; this.meter = null; this.mark = null; this.eager = -1;
            // El que quedó del lado equivocado no puede jugar hasta volver. Los que estaban atados en la formación, sí.
            const who = this.squad(other(t)).filter((q) => q.anim !== 'bind' && !(b.kind === 'lineout' && q.num < 8) && (q.x - lim) * at < -0.5).map((q) => q.i);
            this.ahead = who.length ? { team: other(t), why: 'ruck', who, x: lim, from: b.x } : null;
            for (const q of this.bodies) if (q.anim === 'bind' && q.team !== t) q.lock = Math.max(q.lock, 0.35);
            this.ruck = null;
        };
        const fire = (to: Body | null) => {
            if (!to) return false;
            this.keepOff = { x: lim };
            leave();
            this.throwTo(nine, to, b.x - at * 0.7, b.z);
            return true;
        };
        const pickAndGo = (lado = 0) => {
            const eight = b.kind === 'scrum' && !this.seven ? this.at(t, 7) : null;
            const near = this.nearest(t, b.x - at, b.z, (z) => z.num < 8 && z.lock <= 0), far = L - b.x * at > 5;
            // A cinco metros la mete un forward y es un choque. Más lejos la levanta el nueve, con lugar para correr por el costado.
            const q = eight ?? (near && !(far && t === this.human) && Math.hypot(near.x - b.x, near.z - b.z) < 3.4 ? near : nine);
            const tied = far ? this.squad(other(t)).filter((z) => z.anim === 'bind') : [];
            leave();
            const n = this.picks + 1;
            // Correr por atrás es para sorprender: al que sale siempre igual lo van a buscar antes.
            const again = Math.max(n - 1, this.solo, this.opt.start ? 2 : 0); // con el partido en juego te están esperando desde la primera
            // El ocho que sale en todos los scrums ya no tiene ese segundo para él. Con el stick de costado, sale con el nueve abierto y un ala al hombro.
            const sabe = eight && t === this.human ? this.lanzar('ocho', lado, eight, lado ? [nine, this.squad(t).filter((z) => z.num === 5 || z.num === 6).sort((y, z) => (y.z - z.z) * lado || y.i - z.i)[0]] : []) : 0;
            const solo = eight ? (lado ? OCHO.libre : BURST.ocho) : Math.max(BURST.cpu, BURST.yours - again * BURST.tired);
            const gap = lado && lado !== this.hueco ? 0 : this.hueco;
            this.give(q); this.safe = eight && far && t === this.human && again < 2 ? libre(solo, BURST.grab, sabe) : BURST.grab;
            if (far) { this.burst = t === this.human && !this.opt.start ? libre(solo, BURST.cpu, sabe) : BURST.cpu; this.keepOff = { x: lim }; for (const z of tied) z.lock = Math.max(z.lock, eight ? this.burst : Math.min(this.burst, BURST.tied)); }
            if (gap && !eight) { q.vz = gap * 2.6; this.head = gap * 0.75; }
            this.picks = n; this.picking = true; this.guard = far && !eight && t === this.human ? lim * at + GUARD.m : -99;
            q.st = Math.max(0.15, q.st - 0.06 - Math.min(4, n) * 0.03);
        };
        const box = (pw: number, mx: number, mz: number, high = false) => { leave(); this.punt(nine, pw, mx, mz, high); }, wet = this.wet ? WET.cpu : null;
        if (t === this.human && this.saque) {
            const q = this.saque; this.saque = null;
            if (q === 'globo') { box(0.55, at, b.z > 0 ? 0.12 : -0.12, true); return; }
            const ap = this.at(t, 9); if (ap.lock <= 0 && ap !== nine && ap.anim !== 'bind' && fire(ap)) { this.cruzo = { who: ap.i, s: Math.sign(this.menuZ) || this.openSide(), t: 0 }; return; }
        }
        if (this.jugBase(nine, fire)) return;
        if (this.pocket >= 0) {
            const k = this.bodies[this.pocket], [x, z] = this.pocketAt();
            if (k.lock > 0 || k === nine) this.pocket = -1;
            else {
                if (t === this.human) { this.ctl = nine.i; this.mark = { x, z, r: 0.9 }; this.meter = null; }
                // El nueve espera a que esté parado: ahí se la juega.
                if (Math.hypot(k.x - x, k.z - z) > 1.2 && this.pt < POCKET.wait) return;
                this.burst = Math.max(0.1, POCKET.calm - this.called[t]++ * POCKET.learn - this.teams[other(t)].tactics.presion * 0.1); this.dropFrom = -1;
                fire(k); return;
            }
        }
        if (t === this.human) {
            this.ctl = nine.i;
            const run = this.sale >= 0 && inp.pass ? this.bodies[this.sale] : null, to = run && run.lock <= 0 ? run : this.baseReceiver(inp.side || (Math.abs(inp.mz) > 0.3 ? Math.sign(inp.mz) : 0), inp.far || inp.a.held > 0.26 ? 2 : 1, !!inp.side);
            // Mientras no pidas un lado, el aro sigue en el costado que quedó solo.
            this.mark = (b.kind === 'ruck' && !inp.side && Math.abs(inp.mz) < 0.3 ? this.aroHueco() : null) ?? (to ? { x: to.x, z: to.z, r: 0.7 } : null);
            const pw = Math.min(1, inp.b.held / FULL), held = loadOf(inp), up = held > TAP;
            if (inp.b.down) { const [x, z] = up ? this.landing(nine, pw, this.aim, HIGH(inp)) : this.rollTo(nine, held); this.mark = { x, z, r: up ? Math.max(1.4, 0.9 + this.abre(nine, this.kickFar(nine, pw, HIGH(inp)), HIGH(inp))) : 0.8 }; }
            this.meter = inp.b.down ? { kind: 'power', v: pw, label: up ? 'Patada del medio scrum: apuntá y soltá' : 'Rastrón' } : null;
            if ((inp.a.up || inp.pass) && !this.spent) { if (fire(to)) return; this.say('Nadie de ese lado'); }
            if (inp.b.up) { leave(); this.kickBy(nine, held, HIGH(inp)); return; }
            const p = inp.c.hit ? this.armando : null;
            if (p) { // el grupo: el nueve espera a que estén parados y se la da a la punta
                const l = [p.quien, ...p.con].map((i) => this.bodies[i]), d = l.map((q) => Math.hypot(q.x - q.tx, q.z - q.tz)), to = l[0]; this.mark = { x: to.x, z: to.z, r: 0.7 };
                if (!listos(d, this.pt)) { this.order = inp; return; }
                if (to.lock <= 0) { this.lanzar('grupo', p.lado, to, [l[1], l[2]]); fire(to); return; }
            }
            if (inp.c.hit) { if (b.kind !== 'lineout' || !this.setMaul()) pickAndGo(costado(inp)); return; }
            if (this.pt > 5.5 && !inp.b.down && !fire(this.baseReceiver(0, 1))) pickAndGo();
            return;
        }
        // Por tres o menos y con el partido terminándose, se canta el drop.
        if (!this.dropAsked && b.kind === 'ruck' && this.wantsDrop(t) && this.canCall()) { this.dropAsked = true; if (this.rng.chance(0.6)) { this.callDrop(); return; } }
        if (this.pt < b.think) return;
        const T = this.teams[t].tactics, near = L - b.x * at;
        const stuck = this.phases > 4 && (b.x - this.gain) * at < 8;
        const ult = this.ultima(t), losing = this.chasing(t) || ult || (this.endPending && this.score[t] <= this.score[other(t)]), foot = this.seven ? 0.15 : 1;
        if (this.closing(t)) { box(0.62, at * 0.35, b.z > 0 ? 1 : -1); return; }
        const ap = this.at(t, 9);
        // Pegado a su línea no la pasa para atrás: la saca con el pie.
        if (b.x * at < -(L - 7) && !ult) { box(this.rng.float(0.6, 0.85), at, b.z > 0 ? 0.45 : -0.45); return; }
        if (b.x * at < -28 && ap.lock <= 0 && ap.anim !== 'bind' && !losing && this.rng.chance((0.35 + T.pie * 0.25) * foot * BOOT * (wet ? wet.boot : 1))) { fire(ap); this.clear = true; return; }
        if ((b.x * at < -18 || stuck) && near > 34 && !losing && this.rng.chance((0.1 + T.pie * 0.3) * foot * BOOT * (wet ? wet.boot : 1))) { box(this.rng.float(0.45, 0.8), at, b.z > 0 ? 0.25 : -0.25, !!wet && this.rng.chance(wet.high)); return; }
        if (this.rng.chance((near < 7 ? 0.6 : this.hueco ? SALIDA.maquina : (0.14 + (1 - T.ancho) * 0.14) * (wet ? wet.pick : 1)) * (this.seven ? 0.45 : 1))) { pickAndGo(); return; }
        const wide = this.rng.chance((0.18 + T.ancho * 0.36) * (wet ? wet.wide : 1)) && ap.lock <= 0 && ap !== nine && ap.anim !== 'bind' && (b.x - ap.x) * at > 1;
        const run = this.sale >= 0 && this.bodies[this.sale].lock <= 0 ? this.bodies[this.sale] : null;
        if (!fire(wide ? ap : run ?? this.baseReceiver(0, 1))) pickAndGo();
    }
    /** El line, con la pelota arriba: baja al nueve para jugarla, o baja el saltador y se arma el maul. */
    private stepTop(inp: Input, nine: Body) {
        const b = this.base!, t = this.poss, at = this.att(t), j = this.bodies[b.top!], q = this.ball, mine = t === this.human;
        // La tiene en las manos, bien arriba.
        const hx = j.x, hy = j.lift + 2.12, hz = j.z, k = Math.min(1, this.pt * 8); q.x += (hx - q.x) * k; q.y += (hy - q.y) * k; q.z += (hz - q.z) * k;
        if (this.pt > HANG - 0.5) j.lift = Math.max(0.3, j.lift - DT * 2);
        const land = () => { for (const p of this.bodies) if (p.anim === 'jump' || p.anim === 'lift') this.pose(p, 'move'); };
        const down = () => { // de arriba al nueve
            const y0 = q.y, x0 = q.x, z0 = q.z; this.keepOff = { x: this.offLine(b, at) };
            this.phase = 'play'; this.pt = 0; this.meter = null; this.mark = null; const to = nine.lock <= 0 ? nine : this.nearest(t, b.x - at * 3, b.z, (p) => p.lock <= 0 && p !== j)!;
            const next = this.then; land(); this.throwTo(j, to, x0, z0, y0); this.then = next;
        };
        const run = () => { this.phase = 'play'; this.pt = 0; land(); this.give(j); };
        if (mine) {
            this.ctl = nine.i;
            if ((inp.a.up || inp.pass) && !this.spent) { this.then = inp.side ? { side: inp.side, n: inp.far ? 2 : 1 } : null; down(); return; }
            if (inp.c.hit) { land(); if (this.seven || !this.setMaul()) run(); return; }
            // La jugada que se eligió antes de tirarla: sale sola, salvo que pidas otra cosa.
            if (this.trasLine && this.pt > 0.45) { const q = this.trasLine; this.trasLine = null; if (q === 'torre') { land(); if (!this.setMaul()) run(); } else { this.then = { side: 0, n: 2 }; down(); } return; }
            if (this.pt > HANG) down();
            return;
        }
        if (this.pt < Math.min(0.9, b.think)) return;
        // Cerca del ingoal, el maul es la primera opción.
        if (!this.seven && this.rng.chance(L - b.x * at < 25 ? 0.6 : 0.15)) { land(); if (this.setMaul()) return; }
        this.then = this.rng.chance(0.75) ? { side: 0, n: this.rng.chance(0.55) ? 2 : 1 } : null;
        down();
    }
    private baseReceiver(side: number, n: number, strict = false): Body | null {
        const b = this.base!, at = this.att(this.poss), nine = this.half9(), open = side || this.openSide();
        const ok = this.squad(this.poss).filter((q) => q !== nine && q.lock <= 0 && q.anim !== 'bind' && Math.abs(q.z - b.z) < (this.seven ? 30 : 24) && Math.abs(q.z - b.z) > 2 && (b.x - q.x) * at > 1);
        const l = ok.filter((q) => Math.sign(q.z - b.z) === open).sort((p, q) => Math.abs(p.z - b.z) - Math.abs(q.z - b.z) || p.i - q.i);
        // Toque corto: el que está más cerca. Largo: el apertura, o el que siga abierto.
        const any = strict ? null : ok[0] ?? null; // si pediste un lado, sale para ese lado o no sale
        if (n === 1) return l[0] ?? any;
        return l.find((q) => q.num === 9) ?? l[Math.min(3, l.length - 1)] ?? any;
    }

    /* ---------- la máquina con la pelota ---------- */
    /** Con la marca encima usa lo que mejor hace: la finta el hábil, el choque el pesado. El que no sabe, casi no prueba. */
    private cpuDodge(c: Body, at: number) {
        if (this.evadeCd > 0 || this.safe > 0) return;
        const d = this.nearest(other(c.team), c.x, c.z, (q) => q.lock <= 0 && (q.x - c.x) * at > 0.2);
        if (!d || Math.hypot(d.x - c.x, d.z - c.z) > 2) return;
        const f = stepOf(c), h = powerOf(c), best = Math.max(f, h);
        this.evadeCd = 1.2;
        const brain = this.human < 0 ? 0.6 : c.team === this.human ? 0.9 : this.cpu.brain;
        if (!this.rng.chance(clamp((best - 0.1) * 1.2 * brain, 0.05, 0.7))) return;
        this.dodge(c, f + this.rng.float(-0.08, 0.08) > h ? (Math.abs(d.z - c.z) > 0.15 ? Math.sign(c.z - d.z) : c.z > 0 ? -1 : 1) : 0);
    }
    private cpuCarry(c: Body) {
        if (this.dropping(c)) return;
        const at = this.att(c.team), T = this.teams[c.team].tactics;
        if (this.then) { const n = this.then; this.then = null; const r = this.receiver(c, n.side, n.n); if (r) { this.throwTo(c, r); return; } }
        this.cpuDodge(c, at);
        const brain = this.human === -1 || c.team === this.human ? 0.9 : this.cpu.brain;
        this.think -= DT;
        if (-c.x * at > L - 1 && this.brought === c.team) this.clear = true; // en su ingoal no se queda: despeja
        if (this.think <= 0) {
            this.think = 0.15;
            const foes = this.squad(other(c.team)).filter((d) => d.lock <= 0);
            const dist = (d: Body) => Math.hypot(d.x - c.x, d.z - c.z);
            const near = Math.min(99, ...foes.map(dist));
            // Sonó la bocina y va ganando: afuera y se termina.
            if (this.closing(c.team)) { this.punt(c, 0.7, at * 0.35, c.z >= 0 ? 1 : -1); return; }
            const ult = this.ultima(c.team), falta = this.score[other(c.team)] - this.score[c.team], need = this.chasing(c.team) || ult || (this.endPending && falta >= 0);
            if (ult) this.clear = false;
            if (this.clear || (!need && c.num >= 9 && c.x * at < -30 && near > 5 && this.phases === 0 && this.rng.chance((0.1 + T.pie * 0.2) * (this.seven ? 0.15 : 1) * BOOT * (this.wet ? WET.cpu.boot : 1)))) {
                this.clear = false;
                this.punt(c, this.rng.float(0.7, 1), at, (c.z >= 0 ? 1 : -1) * (this.back22[c.team] ? this.rng.float(0.05, 0.3) : this.rng.float(0.35, 0.7)));
                return;
            }
            const toPosts = Math.hypot(L * at - c.x, c.z);
            if (this.pocket === c.i && this.canDrop(c)) { this.dropGoal(c, clamp(toPosts / 52, 0.3, 0.86) + this.rng.normal(0.065, 0.06)); return; }
            if (this.phases > 6 && !(ult && (falta < 0 || falta > 3)) && c.num === 9 && Math.abs(c.z) < 14 && c.x * at > L - 34 && c.x * at < L - 8 && near > 3.5 && this.canDrop(c) && this.rng.chance(0.05)) {
                this.dropGoal(c, clamp(toPosts / 52, 0.3, 0.86) + this.rng.normal(0.065, 0.05));
                return;
            }
            let best = -1e9, dir = 0;
            for (const a of [-1.15, -0.75, -0.4, -0.15, 0, 0.15, 0.4, 0.75, 1.15]) {
                let s = Math.cos(a) * 2.1;
                const ux = Math.cos(a) * at, uz = Math.sin(a);
                for (const d of foes) {
                    const rx = d.x + d.vx * 0.3 - c.x, rz = d.z + d.vz * 0.3 - c.z, f = rx * ux + rz * uz;
                    if (f < -0.5 || f > 11) continue;
                    const lat = Math.abs(rx * uz - rz * ux);
                    if (lat < 3.4) s -= ((3.4 - lat) * (12 - f)) / 26 * brain;
                }
                const edge = W - Math.abs(c.z + uz * 6);
                if (edge < 2.5 && Math.sign(uz) === Math.sign(c.z)) s -= (2.5 - edge) * 1.3;
                s += this.rng.float(-0.12, 0.12) - Math.abs(a - this.head) * 0.12;
                if (s > best) { best = s; dir = a; }
            }
            this.head = dir;
            // Pase: cuando la marca viene y hay alguien mejor parado.
            const front = Math.min(99, ...foes.filter((d) => (d.x - c.x) * at > -1).map(dist));
            const deepBack = c.num > 7 && (this.carried - c.x) * at > -4;
            if ((front < 4.6 || (deepBack && front < 9)) && c.x * at < L - 1) {
                for (const s of this.rng.chance(0.5) ? [1, -1] : [-1, 1]) for (const n of [1, 2]) {
                    const r = this.receiver(c, s, n);
                    const lost = r ? (c.x - r.x) * at : 99;
                    if (r && lost < 5 && this.open(r.x, r.z, r.team) - front > 1.2 - T.ancho + lost * 0.25 && this.rng.chance((0.24 + T.ancho * 0.3) * brain * (c.num > 7 ? 0.95 : 0.25) * 0.42 ** Math.max(0, this.chain - 1) * (this.wet ? (n > 1 ? WET.cpu.far : WET.cpu.pass) : 1))) { this.throwTo(c, r); return; }
                }
            }
        }
        const v = this.topSpeed(c) * (c.st > 0.3 ? 0.97 : 0.86);
        this.push(c, Math.cos(this.head) * at * v, Math.sin(this.head) * v, 15);
    }

    /* ================= try y palos ================= */
    private tryAt(c: Body) {
        const at = this.att(c.team), z = clamp(c.z, -W + 1, W - 1);
        if (this.adv && this.adv.team !== c.team) { this.back(); return; }
        this.adv = null; this.picks = 0; this.picking = false;
        this.credit(c.team, c, 'Try', this.opt.tryPts ?? 5); this.asiste(c.p); this.hasta = at * L; // lo que corre adentro del ingoal no suma metros
        this.play('roar'); this.play('whistle'); this.cobra('try', c.team);
        this.say('Try', nameOf(c.p), this.toneFor(c.team));
        this.ball = { x: clamp(c.x, -DEAD + 1, DEAD - 1), y: 0.2, z, vx: 0, vy: 0, vz: 0, holder: -1, spin: 0 };
        this.kick = null;
        this.pose(c, 'dive', 1.6); c.how = APOYA;
        this.replay++;
        for (const b of this.squad(c.team)) if (b !== c && Math.hypot(b.x - c.x, b.z - c.z) < 30) this.pose(b, 'joy');
        for (const b of this.squad(other(c.team))) if (b.lock <= 0) this.pose(b, 'sad');
        if (this.period > 2) this.dead(Match.FIESTA, () => this.endHalf());
        else this.dead(Match.FIESTA, () => this.setPlace('conv', c.team, at * (L - clamp(16 + Math.abs(z) * 0.75, 18, 38)), z));
        this.festejar(c, at, 15);
    }

    private setPlace(kind: 'conv' | 'pen', team: Side, x: number, z: number) {
        this.go('place');
        const at = this.att(team);
        const k = this.squad(team).slice().sort((a, b) => b.pie - a.pie || a.i - b.i)[0];
        if (this.opt.mio) this.human = k === this.mio ? team : -1;
        const D = Math.hypot(L * at - x, z), a = Math.atan2(-z, L * at - x);
        // Cuánto se ve el hueco desde ahí: es el ancho de la zona verde. Con mejor pie, un poco más.
        const seen = (POST * Math.abs(Math.cos(a))) / D / 0.3 * (0.75 + k.pie * 0.35), [hard, top] = { facil: [0.4, 0.085], aficionado: [0.367, 0.077], casual: [0.333, 0.068], normal: [0.3, 0.06], dificil: [0.24, 0.048], leyenda: [0.2, 0.04], extremo: [0.17, 0.033] }[this.opt.difficulty];
        const half = team === this.human ? clamp(seen * hard, 0.022, top) : clamp(seen, 0.03, 0.2) * (this.wet ? RELOJ.wet : 1);
        this.placeKick = { team, kind, x, z, stage: 0, aim: 0.5, wind: this.rng.float(-1, 1), need: clamp(D / 62, 0.28, 0.9), half, t: 0, good: false, yaw: 0, air: [0, 0], dev: 0 };
        if (team === this.human) this.setReloj(this.placeKick, k, D, a);
        this.ball = { x, y: 0.25, z, vx: 0, vy: 0, vz: 0, holder: -1, spin: 0 };
        for (const b of this.bodies) {
            if (b.out > 0) continue;
            b.vx = b.vz = 0; b.lock = 0; this.pose(b, 'move');
            if (b.team === team) { b.x = x - at * (9 + (b.num % 5) * 2.4); b.z = clamp(z + (b.num - 7) * 3.4, -W + 1, W - 1); b.dir = at > 0 ? 0 : Math.PI; }
            else { b.x = at * (L + 0.8); b.z = (b.num - 7) * 2.6; b.dir = at > 0 ? Math.PI : 0; }
        }
        const run = this.seven ? 0.5 : 2.6;
        k.x = x - Math.cos(a) * run; k.z = z - Math.sin(a) * run + (this.seven ? 0 : 1); k.dir = a;
        if (this.seven) Object.assign(this.ball, dropBall({ ...k, at: 0 }));
        this.lastCarrier = k.i;
        this.ctl = team === this.human ? k.i : -1;
        this.cam = 'kick'; this.camAt = { x, z, dx: Math.cos(a), dz: Math.sin(a) };
    }
    /** Lo que cambia cuando patea la persona: el alcance sale del pie y del viento, y el verde, del pie, la distancia y la dificultad. */
    private setReloj(p: Place, k: Body, D: number, a: number) {
        // Sin viento de partido queda la brisa de siempre, distinta en cada patada.
        const w = this.wind, serie = !!this.opt.serie, calm = !serie && !w.x && !w.z, c = Math.cos(a), s = Math.sin(a);
        p.air = calm ? [Math.cos(p.wind * 40) * 1.6, p.wind * 4.5] : [w.x * c + w.z * s, w.z * c - w.x * s + (serie ? 0 : p.wind * 0.8)];
        p.need = clamp((D / (RELOJ.reach + k.leg * RELOJ.foot)) * (1 - p.air[0] * 0.018), 0.26, 0.95);
        // De cerca y de frente es ancho; de lejos y contra la raya, finito. Se tiene que ver.
        p.half = clamp(RELOJ.half[this.opt.difficulty] * (0.7 + k.pie * 0.45) * clamp(1.65 - D / 42, 0.55, 1.35) * (0.6 + 0.4 * Math.abs(Math.cos(a))) * (this.wet ? RELOJ.wet : 1), 0.025, 0.19);
    }
    /** Dónde cruza la línea de los palos si sale derecho para donde apunta. */
    private sight(p: Place, off = 0): number {
        const at = this.att(p.team), run = L * at - p.x, a = Math.atan2(-p.z, run) + p.yaw + off;
        return clamp(p.z + run * Math.tan(a), -W, W);
    }
    /** Los tres toques. Devuelve la fuerza cuando ya está todo elegido; si no, null. */
    private reloj(p: Place, k: Body, inp: Input): number | null {
        const at = this.att(p.team), D = Math.hypot(L * at - p.x, p.z), a = Math.atan2(-p.z, L * at - p.x), easy = this.opt.difficulty === 'facil';
        const show = (v: number, label: string, half = p.half, left?: number) => {
            // En difícil no se marca cuánta fuerza hace falta: se calcula con los metros.
            const lo = ['facil', 'aficionado', 'casual', 'normal'].includes(this.opt.difficulty) ? p.need : undefined;
            this.meter = { kind: 'reloj', v, lo, label, left, reloj: { red: RELOJ.red, half, pw: p.pw, far: Math.round(D), wind: Math.round(Math.hypot(...p.air) * 3.6), to: Math.round((Math.atan2(p.air[1], p.air[0]) * 180) / Math.PI) } };
        };
        const T = hang(D * 1.5) / 1.5, z = this.sight(p) + (easy ? (p.air[1] * RELOJ.blow * T * T) / 2 : 0);
        this.mark = { x: L * at, z, y: 5, r: 0.8 };
        if (p.stage === 0) {
            const side = inp.mz * Math.cos(a) - inp.mx * Math.sin(a);
            // De a poco para afinar y rápido con el stick a fondo.
            p.yaw = clamp(p.yaw + side * Math.abs(side) * RELOJ.turn * DT, -RELOJ.max, RELOJ.max);
            show(0, 'Apuntá con el stick y tocá Patear', p.half, Math.ceil(RELOJ.time - p.t));
            if ((inp.b.hit && p.t > 0.25) || p.t >= RELOJ.time) { p.stage = 1; p.t = 0; }
            return null;
        }
        if (p.pw === undefined) {
            const v = Math.min(1, p.t * RELOJ.up); show(v, 'Fijá la fuerza');
            if ((inp.b.hit && p.t > 0.15) || v >= 1) { p.pw = v >= 1 ? 1 : Math.max(0, v - RELOJ.up * RELOJ.lag); p.t = 0; }
            return null;
        }
        const half = p.half * (1 - (RELOJ.squeeze * Math.max(0, p.pw - RELOJ.red)) / (1 - RELOJ.red)), speed = RELOJ.back * (1.25 - RELOJ.calm * k.pie), v = p.pw - p.t * speed;
        show(Math.max(RELOJ.end, v), 'Clavala en el verde', half);
        if (!(inp.b.hit && p.t > 0.08) && v > RELOJ.end) return null;
        // Lo que se ve es lo que vale: en el verde sale adonde apuntaste. Afuera no entra nunca: antes de tiempo se cierra a la izquierda; tarde, se abre a la derecha.
        const e = (inp.b.hit ? Math.max(RELOJ.end, v + speed * RELOJ.lag) : RELOJ.end) / half, seen = Math.atan2(POST * Math.abs(Math.cos(a)), D), way = -Math.sign(e);
        p.dev = way * Math.min(1, Math.abs(e)) * 0.15 * seen;
        if (Math.abs(e) > 1) {
            // Ni la mira corrida ni el viento la vuelven a meter.
            const drift = Math.atan2((p.air[1] * RELOJ.blow * T * T) / 2, D), out = way * (1.3 + Math.min(2, Math.abs(e) - 1) * 0.6) * seen;
            p.dev = way * Math.max(0.4 * seen, way * (out - p.yaw - drift));
        }
        p.why = p.pw < p.need - 0.015 ? 'Le faltó fuerza' : e > 1 ? 'Le pegaste antes de tiempo' : e < -1 ? 'Le pegaste tarde' : Math.abs(this.sight(p, p.dev)) < POST ? 'Se la llevó el viento' : 'Apuntaste afuera';
        this.mark = null;
        return p.pw;
    }
    private stepPlace(inp: Input) {
        const p = this.placeKick!, k = this.bodies[this.lastCarrier], at = this.att(p.team), mine = p.team === this.human;
        p.t += DT;
        for (const b of this.bodies) if (b.out <= 0 && b.lock <= 0) { b.vx = b.vz = 0; }
        // La zona verde ya está corrida por el viento: hay que apuntar en contra.
        const center = 0.5 - p.wind * 0.16;
        if (p.stage === 0) {
            if (mine) { this.reloj(p, k, inp); return; }
            if (p.t < 1.5) return;
            p.aim = center + this.rng.normal(0, (0.08 + (1 - k.pie) * 0.32) * (this.seven ? 1.8 : 1));
            p.stage = 1; p.t = 0;
            return;
        }
        if (p.stage === 1) {
            let pw: number;
            if (p.go !== undefined) { Object.assign(this.ball, dropBall(k)); if (k.at < DROP) return; pw = p.go; }
            else if (mine) { const q = this.reloj(p, k, inp); if (q === null) return; pw = q; }
            else pw = clamp(p.need + this.rng.normal(0.14, 0.05 + (1 - k.pie) * 0.1), 0.2, 1);
            this.meter = null;
            if (this.seven && p.go === undefined) { p.go = pw; this.pose(k, 'drop'); return; }
            p.stage = 2; p.t = 0;
            if (!this.seven) this.pose(k, 'kick', 0.6);
            this.play('kick');
            const D = Math.hypot(L * at - p.x, p.z), poss = this.poss, dirTo = Math.atan2(-p.z, L * at - p.x);
            // El desvío se mide contra el ancho verde: adentro del verde, entra.
            const seen = Math.atan2(POST * Math.abs(Math.cos(dirTo)), D);
            const ang = dirTo + (mine ? p.yaw + p.dev : ((p.aim - center) / p.half) * 0.93 * seen);
            const R = pw >= p.need - 0.015 ? D * 1.5 : D * clamp(pw / p.need, 0.3, 0.97);
            this.launch('place', p.team, p.x + Math.cos(ang) * R, p.z + Math.sin(ang) * R, hang(R));
            if (mine) { const c = Math.cos(dirTo), s = Math.sin(dirTo), [f, r] = p.air; this.kick!.air = { x: (f * c - r * s) * RELOJ.blow, z: (f * s + r * c) * RELOJ.blow }; }
            this.poss = poss; this.ctl = mine ? k.i : -1;
            return;
        }
        const res = this.fly();
        if (p.stage === 2) {
            // Un penal que se queda corto y pica en la cancha sigue en juego.
            if (p.kind === 'pen' && res === null && this.kick?.bounced && Math.abs(this.ball.x) < L && Math.abs(this.ball.z) < W && !this.drilling) {
                this.anota(k.p, 'tiros');
                this.play('ooh'); this.say('Se quedó corta', 'La pelota sigue en juego', this.toneFor(other(p.team)));
                const k0 = this.kick; this.placeKick = null; this.enterPlay(); this.kick = { ...k0, kind: 'punt' }; this.poss = other(p.team); this.pickCtl();
                return;
            }
            if (res === null && p.t < 3.4) return;
            const pts = p.kind === 'conv' ? 2 : 3, name = p.kind === 'conv' ? 'Conversión' : 'Penal';
            p.good = res === true; if (!this.opt.serie) { this.anota(k.p, 'tiros'); if (p.good) this.anota(k.p, 'palos'); }
            if (this.opt.serie) {
                this.tiros.push(p.good); if (p.good) this.credit(p.team, k, name, pts); this.play(p.good ? 'roar' : 'ooh');
                this.say(p.good ? 'Adentro' : 'Afuera', p.good ? this.opt.serie.partido && this.comoVa(p.team) : p.why, this.toneFor(p.good ? p.team : other(p.team)));
            } else if (p.good) { this.credit(p.team, k, name, pts); this.play('roar'); this.say(name, `${nameOf(k.p)} suma ${pts}`, this.toneFor(p.team)); }
            else { this.play('ooh'); this.say('Afuera', p.why ?? nameOf(k.p), this.toneFor(other(p.team))); }
            p.stage = 3; p.t = 0;
            return;
        }
        if (p.t < 1.2) return;
        this.kick = null;
        if (this.drilling) { this.drill(); return; }
        if (this.endPending) this.endHalf();
        else if (p.kind === 'pen' && !p.good) this.setRestart(other(p.team), at * (L - 22), true);
        else if (p.kind === 'pen' || this.period <= 2) this.kickoff(p.team);
    }

    /* ================= penales ================= */
    /** Falta de penal. Si el no infractor tiene la pelota, el árbitro deja seguir con ventaja. */
    private penalty(team: Side, x: number, z: number, why: string, who?: Body, by = who) {
        const bad = other(team);
        if (this.adv?.team === bad) { this.back(); return; } // la primera falta manda
        this.stats[bad].c++; if (by?.team === bad) this.anota(by.p, 'penales'); // los del montón (scrum, maul, ruck) no son de nadie: el árbitro no nombra a uno
        this.penCount[bad]++;
        // Ya hay ventaja por un penal que estaba más adelante: queda esa.
        if (this.adv?.team === team && this.adv.kind === 'penal' && (this.adv.x - x) * this.att(team) >= 0) return;
        if (['ruck', 'play', 'base'].includes(this.phase) && team === this.poss) { this.giveAdvantage({ team, kind: 'penal', x, z, why: why.toLowerCase(), who, by }); return; }
        this.whistle(team, x, z, why, who, by);
    }
    private whistle(team: Side, x: number, z: number, reason: string, who?: Body, by = who, again = false) {
        const bad = other(team), why = reason[0].toUpperCase() + reason.slice(1);
        this.play('whistle'); this.cobra('penal', team);
        this.say('Penal', `${again ? 'Se vuelve a la falta. ' : ''}${why}${by ? `, ${nameOf(by.p)}` : ''}. Para ${this.teams[team].name}`, this.toneFor(team));
        this.ball.holder = -1;
        if (this.penCount[bad] % 6 === 0 || (who && this.rng.chance(0.2))) {
            const g = who ?? this.nearest(bad, x, z) ?? this.at(bad, 5);
            this.card(g, team, !!who && this.rng.chance(0.12));
        }
        const p = { team, x: clamp(x, -L + 5, L - 5), z: clamp(z, -W + 5, W - 5), why, by };
        this.pen = p;
        const way = this.att(team);
        this.dead(1.6, () => {
            this.fall = null; this.go('penalty'); this.poss = team;
            this.ball = { x: p.x, y: 0.2, z: p.z, vx: 0, vy: 0, vz: 0, holder: -1, spin: 0 };
            for (const b of this.bodies) { b.lock = 0; if (b.out <= 0) this.pose(b, 'move'); }
            this.ctl = team === this.human ? this.at(team, 9).i : -1;
        });
        this.fall = { team: bad, x: way * Math.min(p.x * way + 10, L) }; // vuelven mientras se acomoda la pelota
    }
    private stepPenalty(inp: Input) {
        const p = this.pen!, at = this.att(p.team), D = Math.hypot(L * at - p.x, p.z), leg = Math.max(...this.squad(p.team).map((b) => b.leg)), range = D < Math.min(52, RELOJ.reach + leg * RELOJ.foot);
        this.base = { x: p.x, z: p.z, gap: 10, kind: 'ruck', think: 0 };
        this.align({ ...inp, mx: 0, mz: 0 });
        let ch = '';
        if (p.fondo) {
            if (p.team === this.human) {
                this.choices = [{ id: 'scrum', label: 'Scrum', hint: 'Donde la patearon', key: 'a' }, { id: 'veintidos', label: 'Salida de 22', hint: 'La pateás vos', key: 'b' }];
                if (this.pt < 0.25) return;
                if (inp.a.hit) ch = 'scrum'; else if (inp.b.hit || this.pt > 14) ch = 'veintidos';
            // La máquina pide el scrum cuando le queda en campo rival.
            } else if (this.pt > 0.6) ch = p.x * at > 5 ? 'scrum' : 'veintidos';
            if (ch) this.choose(ch);
            return;
        }
        if (p.team === this.human) {
            this.choices = [
                { id: 'touch', label: 'Al touch', hint: 'Line propio más adelante', key: 'a' },
                ...(range ? [{ id: 'posts', label: 'A los palos', hint: `${Math.round(D)} metros`, key: 'b' as const }] : []),
                { id: 'tap', label: 'Jugar rápido', hint: 'Antes de que se acomoden', key: 'c' },
                { id: 'scrum', label: 'Scrum', hint: 'Si empujás más, conviene', key: 'd' },
            ];
            if (this.pt < 0.25) return;
            if (inp.a.hit) ch = 'touch'; else if (inp.b.hit && range) ch = 'posts'; else if (inp.c.hit) ch = 'tap'; else if (inp.d.hit) ch = 'scrum';
            else if (this.pt > 14) ch = range ? 'posts' : 'touch';
        } else if (this.pt > 0.9) {
            const d = this.score[p.team] - this.score[other(p.team)], late = this.done > 0.89;
            const likely = D < 26 + leg * 26 && Math.abs(p.z) < 28;
            // La última: a los palos si con tres puntos gana, empata o rescata el bonus por perder por poco. Si no alcanza, al line cerca del ingoal.
            const def = !this.opt.knockout && !this.seven && this.opt.bonus !== 'no' && d <= -8 && d >= -10;
            ch = this.closing(p.team) ? 'tap' : this.ultima(p.team) ? (likely && ((d <= 0 && d >= -3) || def) ? 'posts' : this.seven ? 'tap' : 'touch') : this.seven && !(d < 0 && d >= -3 && late) ? (this.rng.chance(0.7) ? 'tap' : 'touch') : likely && !(late && d < -3) && this.rng.chance(d > 14 ? 0.35 : 0.72) ? 'posts' : this.rng.chance(0.08) ? 'tap' : 'touch';
        }
        if (ch) {
            if (p.team !== this.human && this.human >= 0) this.say(`Penal de ${this.teams[p.team].name}`, { posts: 'Van a los palos', touch: 'La patean al touch', tap: 'Juegan rápido' }[ch], this.toneFor(p.team));
            this.choose(ch);
        }
    }
    /** Elección en pantalla (penal o line). */
    choose(id: string) {
        if (this.phase === 'line' && this.line) {
            if (id === 'amague') { if (this.line.team === this.human && !this.line.fake) this.line.fake = 1; return; }
            if (this.line.team === this.human) { this.line.call = TIRO[id as Id] ?? 0; this.trasLine = id === 'torre' || id === 'afuera' ? id : null; } else this.line.guess = Number(id);
            return;
        }
        if (this.menu > 0 && this.canJug() && this.mias().includes(id as Id)) { this.saque = null; if (id === 'cruz' || id === 'redoble' || id === 'salteo') this.callJug(id); else if (id === 'd1' || id === 'd2' || id === 'd3') this.callDibujada(id); else this.callOtra(id as Id); return; }
        if (id === 'maul') { const c = this.bodies[this.ball.holder]; if (this.phase === 'play' && this.action?.id === 'maul' && c) this.openMaul(c); return; }
        if (id === 'anular' || id === 'apoyar') {
            const c = this.bodies[this.ball.holder];
            if (this.phase !== 'play' || this.action?.id !== id || !c) return;
            this.action = null;
            if (id === 'anular') this.annul(c); else this.tryAt(c);
            return;
        }
        if (this.phase !== 'penalty' || !this.pen) return;
        const p = this.pen, at = this.att(p.team);
        if (p.fondo) { this.choices = null; if (id === 'scrum') this.setScrum(p.team, p.x, p.z); else if (id === 'veintidos') this.setRestart(p.team, -at * (L - 22), true); return; }
        if (id === 'posts') { this.setPlace('pen', p.team, p.x, p.z); return; }
        if (id === 'scrum') { this.setScrum(p.team, p.x, p.z); return; }
        const k = id === 'tap' ? this.nearest(p.team, p.x, p.z)! : this.squad(p.team).slice().sort((a, b) => b.pie - a.pie || a.i - b.i)[0];
        this.enterPlay();
        k.x = p.x - at * 0.5; k.z = p.z; k.lock = 0;
        if (id === 'tap') {
            this.give(k); this.safe = 0.5;
            // Los que no llegaron a los diez metros, o a su línea de goal, no pueden tacklear hasta volver.
            const x = at * Math.min(p.x * at + 10, L), who = this.squad(other(p.team)).filter((q) => (q.x - x) * at < -0.5).map((q) => q.i);
            this.ahead = who.length ? { team: other(p.team), why: 'penal', who, x, from: p.x } : null;
            return;
        }
        if (p.team === this.human) {
            // El tuyo lo pateás vos: elegís hacia dónde y cuánto arriesgás.
            this.go('touch'); k.x = p.x - at * 1.2; k.z = p.z; k.dir = at > 0 ? 0 : Math.PI; k.vx = k.vz = 0; this.pose(k, 'move');
            // Arranca apuntando adentro de la cancha: a lo sumo, al line de cinco metros.
            const s = p.z >= 0 ? 1 : -1; this.ctl = k.i; this.aim = s * Math.max(0.75, Math.atan2(W - s * k.z, L - 6 - k.x * at)); this.lastCarrier = k.i;
            return;
        }
        this.pose(k, 'kick', 0.5); this.play('kick');
        this.launch('touch', p.team, clamp(p.x + at * (10 + k.leg * 34 + this.rng.float(-4, 4)), -L + 5, L - 5), (p.z >= 0 ? 1 : -1) * (W + 3), 2.1, k);
    }

    /** Penal al touch, tuyo: apuntás con el stick y la fuerza la da cuánto lo mantenés. Si no sale, sigue el juego. */
    private stepTouch(inp: Input) {
        const p = this.pen!, k = this.bodies[this.lastCarrier], at = this.att(p.team);
        for (const b of this.bodies) if (b.out <= 0) { b.vx *= 0.85; b.vz *= 0.85; }
        this.ball.x = k.x + at * 0.4; this.ball.z = k.z; this.ball.y = 1;
        // Gira hasta para atrás: cerca del ingoal se la manda derecho afuera, o un poco atrás, para tener el line a cinco metros.
        const to = inp.az !== undefined ? clamp(inp.az, -1, 1) * ATRAS : Math.hypot(inp.mx, inp.mz) < 0.3 ? null : clamp(Math.atan2(inp.mz, inp.mx * at), -ATRAS, ATRAS);
        if (to !== null) this.aim += clamp((to - this.aim) * 7 * DT, -TURN * DT, TURN * DT);
        const ux = Math.cos(this.aim) * at, uz = Math.sin(this.aim), pw = Math.min(1, inp.b.held / FULL), far = metros(FAR.touch, k.leg), sale = Math.abs(uz) > 0.02 ? (W + 1.5 - Math.sign(uz) * k.z) / Math.abs(uz) : 999;
        // Lo que se ve antes de tocar es lo que sale con un toque: lo justo para irse afuera, si llega. Mantener solo suma desde ahí.
        const D0 = clamp(sale, 14, 14 + far * 0.5), D = D0 + (inp.b.down || inp.b.up ? pw : 0) * (14 + far - D0), x = k.x + ux * D, z = k.z + uz * D, ve = Math.min(D, sale);
        k.dir = Math.atan2(uz, ux); this.ball.x = k.x + ux * 0.4; this.ball.z = k.z + uz * 0.4;
        // El círculo va donde cruza la línea: ahí se juega el line.
        this.mark = { x: clamp(k.x + ux * ve, -DEAD, DEAD), z: k.z + uz * ve, r: 1.7 };
        this.meter = { kind: 'power', v: inp.b.down ? pw : 0, label: 'Mantené Patear, apuntá y soltá' };
        if (!(inp.b.up && this.pt > 0.3) && this.pt < 16) return;
        this.enterPlay(); this.pose(k, 'kick', 0.5); this.play('kick');
        const err = (1.05 - k.leg) * 2.5 * (this.wet ? WET.boot : 1); this.launch('touch', p.team, x + this.rng.normal(0, err, -5, 5), z + this.rng.normal(0, err, -5, 5), 1.3 + D / 34, k);
    }

    /* ================= touch y line ================= */
    private intoTouch(x: number, to: Side, msg: string) {
        // El que tenía ventaja la perdió afuera, o el line vale menos que su penal.
        if (this.adv && (this.adv.team !== to || this.adv.kind === 'penal')) { this.back(); return; }
        this.play('whistle'); this.cobra('lado', to);
        this.say(msg, `Line de ${this.teams[to].name}`, this.toneFor(to));
        const s = this.ball.z >= 0 ? 1 : -1, pen = this.kick?.kind === 'touch';
        this.ball.holder = -1;
        const go = () => this.setLine(to, clamp(x, -L + 5, L - 5), s);
        // Un penal pateado afuera siempre se juega, aunque haya sonado la bocina.
        if (pen) this.dead(0.8, go); else this.stop(go);
    }
    private setLine(team: Side, x: number, s: number) {
        this.go('line');
        this.poss = team; this.phases = 0; this.gain = x; this.kick = null; this.pass = null;
        this.line = { team, x, s, call: -1, guess: -1, t: -1, jump: [-1, -1], timed: 0, fake: 0 };
        this.cam = 'set'; this.camAt = { x, z: s * (W - 9), dx: 0, dz: -s };
        for (const t of [0, 1] as Side[]) {
            const at = this.att(t);
            let n = 0;
            for (const b of this.squad(t)) {
                b.lock = 0; b.vx = b.vz = 0; b.lift = 0; b.dir = at > 0 ? 0 : Math.PI;
                this.pose(b, 'move');
                if (b.num === 1) { b.x = t === team ? x : x - at * 1.2; b.z = s * (W + (t === team ? 0.5 : -1.5)); b.dir = (-s * Math.PI) / 2; }
                else if (b.num < 8) { b.x = x - at * 0.55; b.z = s * (W - (this.seven ? 5.8 + n * 2.6 : 5 + n * 1.55)); b.dir = (s * Math.PI) / 2; n++; this.pose(b, 'ready'); } // miran al que la tira
                else if (b.num === 8) { b.x = x - at * 3.4; b.z = s * (W - 10); b.dir = (s * Math.PI) / 2; }
                else {
                    b.x = clamp(x - at * (10.5 + (b.num - 9) * 1.1), -DEAD + 2, DEAD - 2);
                    b.z = clamp(s * (W - 18 - [0, 12, 18, 30, 45, 24][b.num - 9]), -W + 3, W - 3);
                }
            }
        }
        this.ball = { x, y: 1.9, z: s * (W + 0.5), vx: 0, vy: 0, vz: 0, holder: -1, spin: 0 };
        this.ctl = this.human >= 0 ? this.at(this.human as Side, 3).i : -1;
    }
    /** Los dos compañeros más cercanos levantan al que salta. */
    private hoist(j: Body) {
        const near = this.squad(j.team).filter((b) => b !== j && b.anim === 'ready').sort((a, b) => Math.abs(a.z - j.z) - Math.abs(b.z - j.z) || a.i - b.i).slice(0, 2).sort((a, b) => a.z - b.z);
        near.forEach((b, k) => { const s = near.length === 2 ? (k ? 1 : -1) : Math.sign(b.z - j.z) || 1; this.pose(b, 'lift'); b.side = s; b.tie = j.i; b.hug = (-s * Math.PI) / 2; });
    }
    /** Lo que sigue si el line elegido trae la jugada entera: se cumple cuando la ganan arriba. */
    private trasLine: 'torre' | 'afuera' | null = null;
    private stepLine(inp: Input) {
        const l = this.line!, mine = l.team === this.human, spots = this.seven ? [5.8, 8.4] : [5.8, 9.6, 13.4], end = spots.length - 1;
        if (l.t < 0) {
            // Amagan un salto: el rival se mueve y se ve a quién marca. Una de cada cuatro veces se acomoda igual.
            if (l.fake === 1) {
                l.fake = 2; l.guess = this.rng.int(0, end); this.pt = 0.3;
                const j = this.nearest(l.team, l.x, l.s * (W - spots[(l.guess + 1) % (end + 1)]), (b) => b.num < 8 && b.num !== 1); if (j) j.lift = 0.45;
            }
            if (this.human >= 0) {
                const hint = (k: number, or: string) => (l.fake ? (l.guess === k ? 'Ahí te esperan' : 'Está libre') : this.leido('line', String(k)) >= 1 ? 'Ya la vieron: te esperan' : or);
                const mias = mine && !this.seven ? lasDe(this.teams[l.team].tactics, 'line') : null;
                this.choices = mias ? [...mias.map((id, k) => ({ id, label: dice(undefined, id)[0], hint: hint(TIRO[id]!, dice(undefined, id)[1]), key: (['a', 'b', 'c'] as const)[k] })), ...(l.fake ? [] : [{ id: 'amague', label: 'Amague', hint: 'Ves a quién marcan', key: 'd' as const }])] : [
                    { id: '0', label: 'Adelante', hint: mine ? hint(0, 'La más segura') : 'Marcá adelante', key: 'a' },
                    ...(end > 1 ? [{ id: '1', label: 'Al medio', hint: mine ? hint(1, 'Punto intermedio') : 'Marcá el medio', key: 'b' as const }] : []),
                    { id: String(end), label: 'Al fondo', hint: mine ? hint(end, 'Más riesgo') : 'Marcá el fondo', key: 'c' },
                    ...(mine && !l.fake ? [{ id: 'amague', label: 'Amague', hint: 'Ves a quién marcan', key: 'd' as const }] : []),
                ];
                const k = this.pt < 0.25 ? -1 : inp.a.hit ? 0 : inp.b.hit && end > 1 ? 1 : inp.c.hit ? end : -1;
                if (k >= 0) this.choose(mias?.[k] ?? String(k)); else if (this.pt >= 0.25 && inp.d.hit) this.choose('amague');
            }
            const chosen = mine ? l.call >= 0 : l.guess >= 0;
            if (!(chosen && this.pt > 0.7) && this.pt < (this.human >= 0 ? 5 : 0.9)) return;
            if (l.call < 0) l.call = this.rng.weighted(spots.map((_, i) => i), (q) => [3, 4, 2][q]);
            const lee = mine ? this.mostro('line', String(l.call)) : 0;
            if (l.guess < 0 || (l.fake && this.rng.chance(0.25))) l.guess = lee > 0 && this.rng.chance(lee * LEE.line) ? l.call : this.rng.int(0, end);
            l.t = 0; this.choices = null; this.play('pass');
            return;
        }
        l.t += DT;
        // Con una persona jugando va más bombeada: hay tiempo de ver la pelota y saltar.
        const T = (this.human < 0 ? 0.7 : 1.05) + l.call * 0.16, k = Math.min(1, l.t / T), z0 = l.s * (W + 0.5), z = l.s * (W - spots[l.call]);
        this.ball.z = z0 + (z - z0) * k; this.ball.x = l.x; this.ball.y = 1.9 + 1.5 * k + Math.sin(Math.PI * k) * 0.9;
        const jumper = (t: Side, where: number) => this.nearest(t, l.x, l.s * (W - spots[where]), (b) => b.num < 8 && b.num !== 1) ?? this.squad(t)[0];
        const up = (t: Side, where: number) => this.squad(t).find((b) => b.anim === 'jump') ?? jumper(t, where);
        const A = up(l.team, l.call), D = up(other(l.team), l.guess);
        const me = this.human < 0 ? -1 : mine ? 0 : 1, best = T - RISE, slack = LEAP[this.opt.difficulty], ease = (q: number) => { const c = clamp(q, 0, 1); return c * c * (3 - 2 * c); };
        if (me !== -1) this.ctl = (me ? D : A).i; // el aro va al que salta
        this.meter = me !== -1 && l.jump[me] < 0 ? { kind: 'timing', v: k, lo: (best - slack) / T, hi: (best + slack) / T, label: 'Saltá en el verde', ...(Math.abs(l.t - best) <= slack ? { alert: 'Saltá ahora' } : {}) } : null;
        for (const [n, b] of [A, D].entries()) {
            if (l.jump[n] < 0) {
                const hit = n === me && inp.a.hit && l.t > 0.12;
                // Si no tocás, salta igual, un poco tarde: ni suma ni resta.
                if (!hit && l.t < (n === me ? best + slack + 0.04 : best)) continue;
                l.jump[n] = l.t; if (hit) l.timed = Math.abs(l.t - best) <= slack ? 1 : -1;
                this.pose(b, 'jump'); this.hoist(b);
            }
            // Sube, se sostiene un instante arriba y empieza a bajar: el que saltó antes ya viene cayendo.
            const air = l.t - l.jump[n]; b.lift = 1.35 * ease(air / RISE) * (1 - 0.7 * ease((air - RISE - 0.3) / 0.4));
            // Los dos que levantan se le pegan, uno de cada lado.
            for (const q of this.squad(b.team)) if (q.anim === 'lift') { const k = Math.min(1, q.at * 6) * 0.35; q.x += (b.x - q.x) * k; q.z += (b.z + q.side * 0.52 - q.z) * k; }
        }
        if (l.t < T + 0.1) return;
        const hook = this.at(l.team, 1), rival = other(l.team);
        // Con saque propio y el salto en el verde nunca sale torcida: lo que se hizo bien no se cobra. A destiempo, sale un poco más.
        const torcida = 0.045 + Math.max(0, 0.8 - hook.man) * 0.06 + l.call * 0.012 + (l.fake ? 0.025 : 0);
        if (this.rng.chance(!mine ? torcida : l.timed > 0 ? 0 : l.timed < 0 ? torcida * 1.5 : torcida)) {
            for (const b of this.bodies) if (b.anim === 'ready' || b.anim === 'jump' || b.anim === 'lift') this.pose(b, 'move');
            this.play('whistle'); this.cobra('lado', rival); this.say('Pelota torcida', 'Scrum', this.toneFor(rival));
            this.stop(() => this.setScrum(rival, l.x, l.s * (W - 15)));
            return;
        }
        const p = l.call !== l.guess ? 0.955 - l.call * 0.02 : 0.63 + (A.man + A.fue - D.man - D.fue) * 0.3;
        // El salto a tiempo gana la pelota en el aire, con saque propio o ajeno; marcando al de al lado, a veces alcanza.
        const near = Math.abs(l.call - l.guess), leap = l.timed * (mine ? (l.timed > 0 ? 0.24 : 0.16) : l.timed < 0 ? -0.12 : near === 0 ? -0.34 : near === 1 ? -0.16 : 0);
        const kept = this.rng.chance(clamp(p + leap, 0.25, 0.985));
        const tras = kept && mine && Math.abs(A.z - this.ball.z) < 1.4 ? this.trasLine : null;
        if (!kept) { this.poss = rival; this.stats[l.team].d++; this.anota(A.p, 'perdidas'); this.anota(D.p, 'robos'); this.say('Line robado', mine && l.timed < 0 ? 'Saltaste a destiempo' : !mine && l.timed > 0 ? 'La ganaste en el aire' : this.teams[rival].name, this.toneFor(rival)); this.play('ooh'); }
        // El que la ganó la baja desde arriba; los demás se sueltan.
        // Si el que robó había saltado en otro lado, no la tiene él: cae donde llegó y la junta el que está ahí.
        const w = kept ? A : D, held = Math.abs(w.z - this.ball.z) < 1.4, own = (b: Body) => held && (b === w || (b.anim === 'lift' && b.tie === w.i));
        for (const b of this.bodies) if (!own(b) && (b.anim === 'ready' || b.anim === 'jump' || b.anim === 'lift')) this.pose(b, 'move');
        this.toBase('lineout', l.x - this.att(this.poss) * 0.6, held ? w.z : this.ball.z, 10, held ? w.i : undefined); this.trasLine = tras;
    }

    /* ================= scrum ================= */
    private setScrum(team: Side, x0: number, z0: number) {
        const x = clamp(x0, -L + 5, L - 5), z = clamp(z0, -W + 9, W - 9);
        this.go('scrum');
        this.poss = team; this.phases = 0; this.gain = x; this.kick = null; this.pass = null;
        this.scrum = { team, x, z, push: 0, beat: -1, surge: 0, off: 0 };
        this.cam = 'set'; this.camAt = { x, z, dx: -this.att(team), dz: -1, near: true, nine: z > 0 ? -1 : 1 };
        this.pt = -FORM;
        const open = z > 0 ? -1 : 1, S = open > 0 ? W - z : z + W;
        for (const b of this.bodies) {
            if (b.out > 0) continue;
            const at = this.att(b.team), own = b.team === team;
            b.vx = b.vz = 0; b.lock = 0; b.lift = 0; b.dir = at > 0 ? 0 : Math.PI;
            if (b.num < 8) { this.pose(b, 'bind'); b.how = b.num + 1; this.packed(b, this.scrum, -FORM); b.x = b.tx; b.z = b.tz; continue; }
            this.pose(b, 'move');
            if (b.num === 8) { b.x = x - at * (own ? 0.25 : 1.5); b.z = z + open * (own ? 1.75 : 2.1); b.dir = own ? -open * Math.PI / 2 : b.dir; continue; }
            if (this.seven) {
                const [w, d] = b.num === 9 ? [0.32, own ? 6 : 5.6] : b.num === 11 ? [0.62, own ? 8 : 6.5] : own ? [0.88, 10] : [0.6, 15];
                b.x = clamp(x - at * d, -DEAD + 2, DEAD - 2); b.z = clamp(z + open * S * w, -W + 2, W - 2); continue;
            }
            const w = [0.24, 0.92, 0.45, 0.66, -0.5, 0.4][b.num - 9], d = [7, 11, 9, 10, 9, 19][b.num - 9];
            b.x = clamp(x - at * (own ? d : Math.max(5.6, d - 3)), -DEAD + 2, DEAD - 2); b.z = clamp(z + open * S * w, -W + 2, W - 2);
        }
        // El medio scrum la tiene en la mano hasta que los packs se traban.
        this.ball = { x, y: 0.9, z: z + open * 1.3, vx: 0, vy: 0, vz: 0, holder: this.at(team, 8).i, spin: 0 };
        for (const b of this.bodies) if (b.out <= 0 && b.num > 8) b.dir = Math.atan2(z - b.z, x - b.x);
        this.ctl = this.human >= 0 ? this.at(this.human as Side, 1).i : -1;
    }
    /** El lugar de un forward en el scrum en el momento `t`: parados, agachados, tomados y adentro. */
    private packed(b: Body, s: { x: number; z: number }, t: number) {
        const at = this.att(b.team), f = PACK[b.num], step = (a: number, c: number) => { const k = clamp((t - a) / (c - a), 0, 1); return k * k * (3 - 2 * k); };
        // Se agachan con lugar en el medio, se acercan para tomarse y entran de un golpe, los dos packs a la vez.
        const down = step(-FORM + 0.25, -1), near = step(-0.95, -0.55), hit = step(-0.3, -0.08);
        const back = f[0] + 0.62 - near * 0.17 - hit * 0.45 + (1 - down) * Math.max(0, f[0] - 0.7) * 0.3;
        b.tx = s.x - at * back; b.tz = s.z + (f[1] * (1 + (1 - down) * 0.12) - EAR) * at;
        b.hug = down * 0.55 + near * 0.15 + hit * 0.3;
        b.dir = (at > 0 ? 0 : Math.PI) + f[2] * down;
    }
    private stepScrum(inp: Input) {
        const s = this.scrum!;
        const pw = (t: Side) => this.squad(t).filter((b) => b.num < 8).reduce((v, b) => v + b.fue * (b.num < 5 ? 1.3 : 0.8) + 0.2, 0);
        if (this.pt > 0.5) {
            s.push += ((pw(0) - pw(1)) * 0.16 + this.rng.normal(0, 0.5)) * DT;
            if (this.human >= 0) {
                const sg = this.human === 0 ? 1 : -1;
                // Ocho empujan juntos o no empuja ninguno: suma el que toca en el "ya", y tocar por tocar resta.
                const t = (this.pt - 0.5) / BEAT, beat = Math.floor(t), v = t - beat;
                if (inp.a.hit) { if (v >= YA[0] && v <= YA[1] && beat !== s.beat) { s.beat = beat; s.push += sg * 0.56; s.surge = sg; s.off = 0; this.play('hit'); this.impact(this.at(this.human as Side, 1), 0.42, this.att(this.human as Side), 0); } else { s.push -= sg * 0.1; s.surge = -sg * 0.45; s.off = this.pt + 0.7; } }
                s.push -= sg * DT * (0.28 + this.cpu.brain * 0.16);
                this.meter = { kind: 'timing', v, lo: YA[0], hi: YA[1], label: this.pt < s.off ? 'A destiempo: esperá el verde' : s.push * sg > 0.3 ? 'Los estás llevando' : s.push * sg < -0.3 ? 'Te están llevando' : s.team === this.human ? 'Empujá en el verde' : 'Empujá en el verde y la robás' };
            }
        }
        s.push = clamp(s.push, -1.2, 1.2);
        const v = s.push * this.att(0) * 0.7, own = this.att(s.team), nine = this.at(s.team, 8), side = Math.sign(nine.z - s.z) || 1;
        s.x += v * DT; s.surge *= Math.exp(-DT * 4.5);
        // La toma de atrás del nueve dura hasta que la mete; después se abre y acompaña al montón.
        if (this.camAt) { this.camAt.x = s.x; if (this.pt > 0.35) this.camAt.nine = undefined; }
        // Trabados no quedan quietos: los dos packs hacen fuerza y el montón entero va y viene un poco. Es solo dónde se ven, no cuánto ganan.
        const live = clamp(this.pt / 0.5, 0, 1), heave = live * (0.12 * Math.sin(this.pt * 2.3 + s.z) + 0.05 * Math.sin(this.pt * 5.1 + s.x) + 0.24 * s.surge * this.att(0)), hub = { x: s.x + heave, z: s.z };
        for (const b of this.bodies) {
            if (b.out > 0) continue;
            if (b.num < 8 && b.anim === 'bind') { this.packed(b, hub, this.pt); b.vx = clamp((b.tx - b.x) / DT, -4, 4); b.vz = clamp((b.tz - b.z) / DT, -4, 4); continue; }
            // La metió: da la vuelta por atrás para esperarla a los pies del ocho. El otro medio scrum lo sigue desde su lado.
            if (b === nine && this.pt > 0.55) { const far = this.seven ? 1.9 : 3; b.tx = s.x - own * far; b.tz = s.z + side * 0.75; if ((b.x - s.x) * own > 0.8 - far) b.tz = s.z + side * 1.75; this.seek(b, 0.5); }
            else { b.tx = b.x; b.tz = b.z; this.seek(b, 0.3); }
        }
        if (this.pt - DT < -0.08 && this.pt >= -0.08) { this.play('hit'); this.shake = Math.max(this.shake, 0.16); }
        // Espera en las manos, entra rodando por el túnel, el hooker la talonea y pasa entre las piernas hasta los pies del ocho. Si los están llevando, sale más despacio.
        const q = this.ball, was = clamp((this.pt - DT - 0.05) / 0.45, 0, 1), feed = clamp((this.pt - 0.05) / 0.45, 0, 1);
        if (feed <= 0) q.holder = nine.i;
        else {
            const k = was < 1 ? (feed - was) / (1 - was) : 1, low = (1 - feed) ** 2; q.holder = -1; q.z += (s.z - q.z) * k; q.y = 0.2 + 0.8 * low;
            const ease = clamp((this.pt - 0.7) / 1.5, 0, 1), grip = clamp(0.85 + s.push * (s.team === 0 ? 1 : -1) * 0.9, 0.15, 1), to = hub.x - own * (this.seven ? 1.05 : 2.35) * ease * ease * (3 - 2 * ease) * grip;
            // Rodando, nunca de un salto: si cambia quién empuja, la pelota va atrás de eso.
            if (was < 1) q.x += (to - q.x) * k; else q.x += clamp((to - q.x) * 0.2, -2.6 * DT, 2.6 * DT);
        }
        if (this.pt < (this.seven ? 2.2 : 2.9) + (this.human < 0 ? 0 : 1)) return;
        const dom: Side = s.push > 0 ? 0 : 1, how = Math.abs(s.push);
        if (how > 0.55 && this.rng.chance((how - 0.45) * 0.55)) { this.penalty(dom, s.x, s.z, 'Se derrumba el scrum'); return; }
        // El que empuja bien con la entrada del otro se la lleva: se gana con los toques en el verde. La pierde el pack entero: en la planilla no se le carga a nadie.
        if (dom !== s.team && this.rng.chance(dom === this.human ? clamp((how - 0.15) * 0.95, 0, 0.85) * this.by(CONTEST) : how * 0.22)) { this.stats[s.team].d++; this.poss = dom; this.say('Scrum robado', this.teams[dom].name, this.toneFor(dom)); this.play('ooh'); }
        // Cinco metros desde el último pie: la base queda en los pies del ocho.
        for (const b of this.bodies) if (b.anim === 'bind') b.vx = b.vz = 0;
        this.toBase('scrum', s.x - this.att(this.poss) * (this.seven ? 0.8 : 2.2), s.z, 6.4);
    }
}
