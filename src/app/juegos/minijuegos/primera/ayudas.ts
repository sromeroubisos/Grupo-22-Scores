/* Para qué sirve cada botón, situación por situación. Es la misma explicación al abrir el juego, en el tutorial y dentro del partido. */
import type { Sport } from '@/features/primera/data/model';

/** `stick` y `run` son el movimiento; `lados`, los dos botones de pase; `opciones`, lo que se elige en pantalla. El resto, como en el partido. */
export type Boton = 'stick' | 'run' | 'lados' | 'a' | 'b' | 'c' | 'x2' | 'x3' | 'opciones' | /** Solo con joystick. */ 'rastron' | 'globo' | 'rs';
export interface Ayuda { id: string; title: string; /** Una frase: qué está pasando. */ what: string; rows: [Boton, name: string, text: string][]; /** Con joystick, si cambia algo más que el botón. */ pad?: [Boton, name: string, text: string][]; /** Acá conviene ofrecer la cámara lenta. */ kick?: boolean }
export interface Momento { phase: string; labels: string[]; mine: boolean; choices: boolean; own: boolean }

export const AYUDAS: Record<Sport, Ayuda[]> = {
    rugby: [
        { id: 'ataque', title: 'Con la pelota', what: 'Corré hacia los palos rivales. Con la mano se pasa siempre para atrás.', rows: [['stick', 'Moverte', 'Con el movimiento al máximo, corrés a fondo.'], ['lados', 'Pase', 'Un toque, pase corto. Si lo mantenés, largo.'], ['c', 'Finta', 'Con la marca cerca, la esquivás. El stick elige el lado.'], ['x3', 'Choque', 'De frente y a fondo, contra uno solo. Sirve con los más fuertes.'], ['b', 'Patear', 'Ganás metros, pero podés perder la pelota.']],
            pad: [['stick', 'Moverte', 'Con el gatillo derecho corrés a fondo.'], ['lados', 'Pase', 'Un toque, pase corto. Si lo mantenés, largo.'], ['lados', 'Amague de pase', 'Los dos a la vez: la mostrás y la guardás.'], ['rs', 'Finta, choque y hand-off', 'El stick derecho hacia un costado esquiva. Hacia adelante, choca. Hacia atrás, aparta con la mano.'], ['b', 'Patear', 'Ganás metros, pero podés perder la pelota.']] },
        { id: 'patada', title: 'Patear en juego', what: 'La carga se ve en el botón. El círculo en el pasto marca dónde cae.', kick: true, rows: [['b', 'Un toque', 'Rastrón por el piso, a la espalda de la línea. Al alcanzarla, tocá de nuevo y la volvés a patear.'], ['b', 'Mantener y soltar', 'Patada al aire. Cuanto más la cargás, más lejos va.'], ['stick', 'Mientras cargás', 'Elegís hacia dónde sale.'], ['x2', 'Drop', 'Cerca de los palos. Soltá en el verde y son tres puntos.']],
            pad: [['b', 'Patada al aire', 'Mantené y soltá. Cuanto más la cargás, más lejos va.'], ['rastron', 'Rastrón', 'Por el piso, a la espalda de la línea.'], ['globo', 'Globo', 'Alta y corta, para ir a buscarla.'], ['stick', 'Mientras cargás', 'Elegís hacia dónde sale.'], ['x2', 'Drop', 'Cerca de los palos. Soltá en el verde y son tres puntos.']] },
        { id: 'defensa', title: 'Sin la pelota', what: 'Manejás al que tiene el aro amarillo.', rows: [['b', 'Tackle', 'Acercate y tocá. De lejos, pasás de largo.'], ['a', 'Cambiar', 'Pasás a manejar a otro, más cerca de la pelota.'], ['c', 'Presionar', 'Mandás uno más a buscar al que la lleva. Deja un hueco.']] },
        { id: 'ruck', title: 'Ruck', what: 'Te tacklearon y se disputa la pelota en el piso. Los números son los hombres que metió cada uno; la barra, quién empuja más.', rows: [['a', 'Sumar gente', 'Entra uno más. El que entra no está para la jugada siguiente.'], ['lados', 'Pedir el pase', 'Cuando llega el medio scrum, tocá un lado: sale para ahí apenas la levanta.'], ['c', 'Entrar con ella', 'El nueve sale con ella. Si ves un aro al lado del ruck, por ahí no hay nadie. Con el stick a un costado, chocan de a tres.'], ['x3', 'Jugada', 'Cruz, redoble o salteo de los backs. El stick elige el lado, si hay gente.'], ['x2', 'Drop', 'Cerca de los palos. El que patea se para atrás y le llega la pelota: son tres puntos.']] },
        { id: 'salida', title: 'La pelota está lista', what: 'Ganaste la pelota y el medio scrum espera que elijas.', rows: [['lados', 'Pase', 'La abrís para ese lado.'], ['c', 'Entrar con ella', 'El nueve sale con ella. Por atrás de tu línea corrés libre un momento; al cruzarla, te esperan. Con el stick a un costado, chocan de a tres para ese lado.'], ['x3', 'Jugada', 'Cruz, redoble o salteo. El nueve la da solo; el pase siguiente lo soltás vos. Si la repetís, la esperan.'], ['b', 'Patear', 'La sacás de tu campo.']] },
        { id: 'pesca', title: 'Ruck del rival', what: 'La tienen ellos en el piso. Se la podés robar.', rows: [['b', 'Pescar', 'Esperá a que diga Pescá ahora y tocá. Antes te avisa una vez; si insistís, es penal.'], ['a', 'Sumar gente', 'Empujás para ganarlo.']] },
        { id: 'scrum', title: 'Scrum', what: 'Los ocho forwards empujan. Si empujás mejor, la robás aunque la metan ellos.', rows: [['a', 'Empujar', 'Un toque cada vez que la marca pasa por el verde. Tocar de más resta.']], pad: [['a', 'Empujar', 'Un toque cada vez que la marca pasa por el verde, o un golpe del stick hacia adelante.']] },
        { id: 'line', title: 'Line', what: 'Se saca desde el costado y salta uno de cada lado.', rows: [['opciones', 'Adelante, al medio o al fondo', 'Con saque tuyo, elegís a quién va. Con saque de ellos, adivinás a quién marcar.'], ['opciones', 'Amague', 'Con saque tuyo, te muestra a quién marcan.'], ['a', 'Saltar', 'Con la marca en el verde. A tiempo, la ganás en el aire.']], pad: [['opciones', 'Adelante, al medio o al fondo', 'Con saque tuyo, elegís a quién va. Con saque de ellos, adivinás a quién marcar.'], ['x2', 'Amague', 'Con saque tuyo, te muestra a quién marcan.'], ['a', 'Saltar', 'Con la marca en el verde. A tiempo, la ganás en el aire.']] },
        { id: 'penal', title: 'Penal a favor', what: 'Elegís cómo seguir.', rows: [['opciones', 'Al touch', 'Ganás metros y sacás vos el line.'], ['opciones', 'A los palos', 'Si entra, son tres puntos.'], ['opciones', 'Jugar rápido', 'Salís corriendo antes de que se acomoden.'], ['opciones', 'Scrum', 'Conviene si empujás más.']], pad: [['a', 'Al touch', 'Ganás metros y sacás vos el line.'], ['b', 'A los palos', 'Si entra, son tres puntos.'], ['c', 'Jugar rápido', 'Salís corriendo antes de que se acomoden.'], ['x2', 'Scrum', 'Conviene si empujás más.']] },
        { id: 'palos', title: 'A los palos', what: 'Son tres toques. Antes, mirá los metros y para dónde sopla el viento: nadie lo corrige por vos.', kick: true, rows: [['stick', 'Apuntar', 'Mové el aro que está entre los palos. Si el viento empuja para un lado, apuntá para el otro.'], ['b', 'Primer toque', 'Arranca la aguja.'], ['b', 'Segundo toque', 'Fija la fuerza. En el rojo llega más lejos, pero cuesta más pegarle derecho.'], ['b', 'Tercer toque', 'Clavá la aguja en el verde cuando vuelve.']] },
        { id: 'saque', title: 'Patada de salida', what: 'La pelota tiene que pasar los diez metros.', kick: true, rows: [['b', 'Patear', 'Mantené para cargar y soltá.'], ['stick', 'Mientras cargás', 'Apuntás. El círculo marca dónde cae.']] },
        { id: 'maul', title: 'Maul', what: 'Avanzan todos agarrados, con la pelota adentro.', rows: [['a', 'Empujar', 'Tocá seguido.'], ['b', 'Sacarla', 'Antes de que se frene, o la perdés. Con el stick a un costado, sale uno corriendo por ahí.']], pad: [['a', 'Empujar', 'Tocá seguido, o empujá con el stick hacia adelante.'], ['b', 'Sacarla', 'Antes de que se frene, o la perdés. Con el stick a un costado, sale uno corriendo por ahí.']] },
    ],
    hockey: [
        { id: 'ataque', title: 'Con la bocha', what: 'Llevala hasta el área rival. El gol vale solo si tirás desde adentro.', rows: [['stick', 'Moverte', 'Con el movimiento al máximo, corrés a fondo.'], ['a', 'Pase', 'Sale hacia donde apuntás. Si lo mantenés, va por arriba.'], ['c', 'Regate', 'Con la marca cerca, te la sacás de encima.'], ['b', 'Bochazo', 'Fuera del área. Mantené y soltá para mandarla lejos.']] },
        { id: 'area', title: 'En el área', what: 'Desde acá el gol vale.', kick: true, rows: [['b', 'Tirar', 'Mantené para cargar, apuntá y soltá.'], ['x2', 'Arrastrada', 'Sale alta y colocada, pero tarda más. Soltá en el verde.'], ['a', 'Pase', 'Buscá a quien esté sin marca. Si tocás Tirar con el pase en viaje, define de primera.']] },
        { id: 'defensa', title: 'Sin la bocha', what: 'Manejás a quien tiene el aro amarillo.', rows: [['b', 'Quite', 'Con el aro en la bocha, tocá una vez. Apurarte es falta.'], ['a', 'Cambiar', 'Pasás a manejar a alguien más cerca de la bocha.'], ['c', 'Presión', 'Mandás a alguien más a buscarla. Deja un hueco.']] },
        { id: 'corto', title: 'Córner corto', what: 'Un tiro armado contra cinco que defienden. Son dos toques.', kick: true, rows: [['b', 'Primer toque', 'Elegís el lugar del arco.'], ['b', 'Segundo toque', 'Fijás la fuerza. Tocá cuando la marca pasa por el verde.']] },
        { id: 'atajar', title: 'Atajar', what: 'Te toca defender el arco.', rows: [['opciones', 'Izquierda, centro o derecha', 'Elegí el lado que vas a tapar antes de que tire.']] },
        { id: 'duelo', title: 'Mano a mano', what: 'Ocho segundos, mano a mano con el arco.', rows: [['b', 'Tirar o Barrer', 'Con la bocha, tirás. En el arco, te tirás a sacarla.'], ['c', 'Regate', 'Para dejar en el camino a quien ataja.']] },
    ],
};
/** Las que se muestran al abrir el juego, en orden. */
export const INTRO: Record<Sport, string[]> = { rugby: ['ataque', 'defensa', 'patada', 'salida', 'scrum', 'palos'], hockey: ['ataque', 'area', 'defensa', 'corto'] };

/** Qué explicación corresponde ahora, o null. */
export function situacion(sport: Sport, q: Momento): string | null {
    const [, b, , d] = q.labels;
    if (sport === 'rugby') switch (q.phase) {
        case 'play': return q.mine ? (q.own ? (d === 'Drop' ? 'patada' : 'ataque') : null) : b === 'Tackle' ? 'defensa' : null;
        case 'ruck': return q.mine ? 'ruck' : b === 'Pescar' ? 'pesca' : null;
        case 'base': return q.mine && b === 'Patear' ? 'salida' : null;
        case 'scrum': return 'scrum'; case 'maul': return 'maul';
        case 'line': return q.choices ? 'line' : null; case 'penalty': return q.choices ? 'penal' : null;
        case 'place': return b === 'Patear' ? 'palos' : null; case 'restart': case 'touch': return b === 'Patear' ? 'saque' : null;
        default: return null;
    }
    if (q.phase === 'set') return q.choices ? 'atajar' : b === 'Tirar' ? 'corto' : null;
    if (q.phase !== 'play') return null;
    if (b === 'Barrer') return 'duelo';
    return q.mine ? (b === 'Tirar' ? 'area' : b === 'Bochazo' && q.own ? 'ataque' : null) : b === 'Quite' ? 'defensa' : null;
}

const vistas = (sport: Sport) => `g22-primera-ayudas-${sport}`, intro = (sport: Sport) => `g22-primera-intro-${sport}`;
export function yaVistas(sport: Sport): string[] { try { const l = JSON.parse(localStorage.getItem(vistas(sport)) ?? '[]'); return Array.isArray(l) ? l : []; } catch { return []; } }
export function marcarVista(sport: Sport, id: string) { try { localStorage.setItem(vistas(sport), JSON.stringify([...new Set([...yaVistas(sport), id])])); } catch { /* sin guardado: se muestra de nuevo otro día */ } }
export function olvidarVistas(sport: Sport) { try { localStorage.removeItem(vistas(sport)); } catch { /* nada que borrar */ } }
export function introVista(sport: Sport): boolean { try { return !!localStorage.getItem(intro(sport)); } catch { return true; } }
export function marcarIntro(sport: Sport) { try { localStorage.setItem(intro(sport), '1'); } catch { /* se vuelve a mostrar */ } }
