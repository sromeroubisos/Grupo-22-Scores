/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { conComa } from '@/features/primera/season/clima';
import { jugadas, lleva as llevaQ, llevaDe, loSacan, notaVivo, type Jugada, type Lleva, type Meta } from '@/features/primera/season/yo';
import { pideMeta } from './metas';
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as RPE, type ReactNode, type RefObject } from 'react';
import { enOrden, nameOf, awayKit, type Kit, lum, ovr, POS_LABEL, reforzado, slotsOf, type MatchTeam, type Sport } from '@/features/primera/data/model';
import { CLASICO_PLUS, esClasico } from '@/features/primera/data/clasicos';
import { DT, emptyInput, feed, type MatchOptions, type Card, type Difficulty, type LateStart, type Match, type Notice, type Planilla, type Practice, type Score, type Serie, type Side, type Stats } from '@/features/primera/match/core';
import { seArrima } from '@/features/primera/match/adapt';
import { createMatch } from '@/features/primera/match/run';
import { contrast } from '@/features/primera/render/figure';
import { loadHuman } from '@/features/primera/render/human';
import { prepara } from '@/features/primera/render/prepara';
import { aLaVista } from '@/features/primera/render/recorte';
import { emblemOf, type Emblem } from '@/features/primera/data/emblems';
import { drawEmblem } from '@/features/primera/render/emblem';
import { Arbitro } from '@/features/primera/match/arbitro';
import { Relator, type Linea } from '@/features/primera/match/relato';
import { LEMAS, CAMERAS, Scene, moved, snap, snapJuez, tween, TIER, type CamId, type Frame, type Quality } from '@/features/primera/render/scene';
import { useEscala } from './escala';
import { useQuietMusic } from './music';
import { Ajuste, arranque, conPiso, densidad, nitidez } from './ajuste';
import { quieto } from './paso';
import { keepLean, keepResult, leanOf, quedaChica, resumenDe } from './ritmo';
import { corta, DURA, entrada } from '@/features/primera/render/entrada';
import { tribuna } from '@/features/primera/render/ambiente';
import { createSound, keepMuted, wasMuted, type Sound } from './sound';
import { Crest, Radio, SIDEWAYS, useBack } from './ui';
import Vestuario from './Vestuario';
import { copiar, retomar, type Copia } from '@/features/primera/match/guarda';
import { borrar, guardar, type Guardado, type Lugar } from './guardado';
import { soltarFotos } from './Face';
import EnCancha from './EnCancha';
import Lineup from './Lineup';
import Banco, { dibujarPizarra, Ordenes, type Marcha } from './Banco';
import { Destacados } from './Numeros';
import Puntuaciones, { Pelota } from './Puntuaciones';
import pt from './puntuaciones.module.css';
import { SLOWS, SUBS, type SubsPref, BODY, guess, loadRitmo, loadVideo, PADS, PASSES, STICKS, type StickId, type PassId, QUALITIES, storeRitmo, storeVideo, ZOOMS, type QualityPref, type Video } from './video';
import { AYUDAS, marcarVista, olvidarVistas, situacion, yaVistas, type Ayuda } from './ayudas';
import { nombreDe, rotulo, situacionDe, haceEn, type Accion, type Pie, type Situacion } from '@/features/primera/match/mando';
import { apretados, elMando, enUso, laMarca, navegar, usarJoystick } from './joystick';
import { Kbd } from './Kbd';
import { Filas } from './Botones';
import Defensa from './Defensa';
import Acomodar, { estiloDe, estiloStick } from './Acomodar';
import { lugarDe } from './mano';
import { FALLOS, GESTOS, Practica, VECES, type Gesto, type GestoId } from '@/features/primera/match/gestos';
import { elFormato, Grabador, type Toma } from './clip';
import PanelClip, { type Video as Pelicula } from './PanelClip';
import { alVideo, Cinta, DEL_VIDEO, FRESCA, Repe, SOLA } from './cinta';
import Repeticion from './Repeticion';
import c5 from './clip.module.css';
import pz from './pausa.module.css';
import { enIdioma } from './emblem';
import Marcador from './Marcador';
import { marcadorDe, type Marcador as Estilo, type Torneo } from '@/features/primera/data/marcador';
import { tr } from './idioma/tr';
import b from './banco.module.css';
import { anotar, perdio3d } from './cierre';
import Nota from './Nota';
import CambiarTeclas from './CambiarTeclas';
import { alDia, laTecla, mapaDe, misTeclas } from './teclas';
import s from './match.module.css';

export interface MatchResult { score: [number, number]; scores: Score[]; stats: [Stats, Stats]; winner: Side | -1; players: [MatchTeam['players'], MatchTeam['players']]; /** Las veces que bajaron a cada uno donde la recibió, por id. */ enseguida?: Record<string, number>; /** Los que se lastimaron jugando, por id. */ injured: string[]; /** Fechas de suspensión que dejan las rojas, por id. */ bans: Record<string, number>; /** Qué parte del partido jugó cada uno, por id. */ mins?: Record<string, number>; /** Lo que hizo cada uno, por id. */ planilla?: Record<string, Planilla>; /** El puntaje de cada uno, por id. */ notas?: Record<string, number>; /** Lo que faltaba se simuló. */ cut?: boolean }
/** Cómo terminó un partido empezado: el marcador, a los cuántos segundos de juego se consiguió por primera vez (-1 si nunca) y cuántos se sostuvo. */
export interface Late { score: [number, number]; first: number; held: number }
export interface MatchProps {
    /** Dónde se va guardando, para seguirlo si la página se cierra. */ lugar?: Lugar; /** El que se cortó, para seguirlo desde ahí. */ retoma?: Guardado;
    /** Un partido de carrera: en Difícil y Leyenda, el rival más flojo se arrima al plantel propio. */ carrera?: boolean;
    /** Es un clásico. Sin el dato, se fija por los dos equipos: en una carrera el tuyo no va con su id. */ clasico?: boolean;
    /** Hay que jugarlo entero: no se puede simular lo que falta. */ manual?: boolean;
    /** El partido tutorial: explica todo, aunque las ayudas estén apagadas, y no se puede simular. */ debut?: boolean; /** Dejar el tutorial para siempre, desde adentro. */ onSkip?: () => void;
    sport: Sport; home: MatchTeam; away: MatchTeam; human: Side | -1; /** «Tu jugador»: del lado de `human` se maneja solo a este. `entra`: arranca de suplente y pisa la cancha a ese minuto. */ mio?: { id: string; entra?: number; /** Lo que le pidieron para este partido. */ metas?: Meta[] }; /** El lado que se dirige desde el banco. Va con `human` en -1: juega la máquina y vos das las órdenes. */ dirige?: Side; difficulty: Difficulty; seconds: number; seed: number;
    knockout?: boolean; /** Cuánto vale el try, si no es 5. */ tryPts?: 3 | 4 | 5; /** Qué bonus da la tabla, si no es por cuatro tries. */ bonus?: MatchOptions['bonus']; /** Cómo está el tiempo. Sin el dato, seco. */ weather?: 'seco' | 'lluvia'; female: boolean; title?: string; /** El de la competencia, para el medio de la cancha. */ emblem?: Emblem; /** Liga o copa: cada una con su marcador. Sin el dato, un partido suelto. */ torneo?: Torneo; onEnd: (r: MatchResult) => void; onQuit: () => void;
    /** Qué pasa si abandonás. Se lee antes de confirmar. */ quitNote?: string;
    /** Nombre del ejercicio. En la práctica no hay reloj ni resultado, y salir no cuesta nada. */ practice?: string;
    /** La jugada que se repite. */ drill?: Practice; /** Con la práctica de los palos: unas patadas contadas y se termina. */ serie?: Serie;
    /** Primeros pasos: una cosa por vez. */ guide?: boolean; /** Por qué lección se empieza. */ first?: number; /** Con `guide`: un solo gesto, hasta que salga. */ gesto?: GestoId; /** Pasar al gesto que sigue. */ onSigue?: () => void;
    /** Un partido que ya viene jugado, con algo por conseguir. Con esto no se puede simular lo que falta. */ start?: LateStart; /** Una sola vez, al terminar. */ onLate?: (r: Late) => void; latePanel?: (r: Late) => ReactNode;
    /** Lo que se elige en la previa además de la camiseta y los titulares: dificultad, duración, formación. */ ajustes?: ReactNode;
    /** Dónde queda guardado el equipo que se elige en la previa. Sin esto, se recuerda hasta cerrar el juego. */ onTeam?: (ids: string[]) => void;
    /** El partido arranca de verdad: ya se eligió la camiseta. Hasta ahí, volver no cuesta nada. */ onStart?: () => void;
    /** Partido suelto: otra vez los mismos equipos. Con `easy`, en Fácil. */ onAgain?: (easy: boolean) => void;
    /** El botón para mandarle este partido a un amigo, con el resultado. No sale si se simuló una parte. */ reto?: (score: [number, number]) => ReactNode;
}
interface Hud {
    sig: string; score: [number, number]; period: string; notice: Notice | null; meter: Match['meter']; /** El viento del partido, en km/h. */ wind: number; choices: Match['choices'];
    labels: [string, string, string, string]; /** El choque, en rugby. */ bump: string; who: { n: string; name: string; st: number } | null; phase: string; en: Situacion; replay: boolean; relato: Linea | null; /** Quién hizo el try o el gol que se festeja. */ autor: { side: Side; n: number; name: string; kind: string; min: number; nth: number } | null; over: boolean;
    /** Ventaja que se está jugando, para que quede a la vista mientras dure. */ adv: { team: Side; what: string } | null; /** Qué se cobró, mientras se decide o se patea. */ asking: string;
    /** Los que cumplen una tarjeta. */ outs: { id: string; team: Side; name: string; card: Card; left: number }[];
    /** Serie de la definición mano a mano de hockey. */ series: { goals: [number, number]; taken: [number, number] } | null;
    /** Hacia dónde sale cada pase en la pantalla, en grados. Solo en rugby y con la pelota. */ arrows: [number, number] | null; can: [boolean, boolean]; cooling: boolean; /** Falta que llegue el medio scrum: solo se suma gente. */ espera: boolean;
    /** La arquera: 'fuera' si ya salió, 'ofrece' si conviene pensarlo. */ goalie: 'fuera' | 'ofrece' | null;
    /** La regla del aviso, explicada, si es la primera vez que aparece. */ why: string;
}
/** Cómo se le dice a cada cosa que le cambia el puntaje a «Tu jugador». */
const JUGADA: Record<Jugada, string> = { try: 'Try', asistencias: 'Pase de try', robos: 'Pelota robada', quiebres: 'Rompiste el tackle', tackles: 'Tackle', penales: 'Hiciste un penal', perdidas: 'Perdiste la pelota', errados: 'Erraste el tackle', enseguida: 'Te bajaron enseguida', meta: 'Objetivo cumplido' };
const conSigno = (v: number) => `${v < 0 ? '−' : '+'}${conComa(Math.max(0.1, Math.abs(v)))}`;
type Device = 'keys' | 'pad' | 'touch';
type Menu = 'none' | 'relevos' | 'tip' | 'pause' | 'subs' | 'video' | 'help' | 'quit' | 'lineup' | 'lugar' | 'clip' | 'repe' | 'ordenes' | 'defensa' | 'teclas';

/** Cómo se llama cada botón según con qué estás jugando. */
type Key = 'a' | 'b' | 'c' | 'x2' | 'x3' | 'pl' | 'pr';
/** Cuánto se le puede errar a un botón, en píxeles desde su borde: el toque va al más cercano. */
const NEAR = 60;
/** Arrastrar Patear: los píxeles que no cuentan, porque el pulgar se mueve solo, y los que hacen falta para abrirla del todo. */
const DRAG = { free: 18, full: 74 };
/** Cómo se reparten los botones: lo que más se usa en cada momento queda abajo, donde descansa el pulgar. */
function gripOf(sport: Sport, h: Hud): string {
    if (h.phase === 'ruck' && h.arrows) return 'mio';
    if (h.phase === 'ruck' || h.phase === 'maul') return h.labels[1] === 'Pescar' ? 'pesca' : 'ruck';
    if (h.labels.filter(Boolean).length === 1 && !h.arrows) return 'uno';
    if (h.labels[1] === 'Tackle' || h.labels[1] === 'Quite' || h.labels[1] === 'Barrer') return 'defensa';
    return sport === 'rugby' ? 'pases' : 'bocha';
}
export const HELP: Record<Sport, [string, string, string, string][]> = {
    // [qué hace, teclado, joystick, táctil]
    rugby: [
        ['Moverte', 'WASD o flechas', 'Stick izquierdo', 'Pulgar izquierdo'], ['Correr a fondo', 'Shift o espacio', 'RT', 'Stick al borde'],
        ['Pase a un lado o al otro', 'Q, E', 'LB y RB', 'Tocá la flecha o deslizá sobre ella'], ['Pase largo', 'Mantené Q o E', 'Mantené LB o RB', 'Mantené la flecha'],
        ['Offload: pasarla mientras te tacklean', 'Q o E en el golpe', 'LB o RB en el golpe', 'Flecha en el golpe'],
        ['Patada al aire: mantené, apuntá con el stick y soltá', 'K', 'A', 'Mantené Patear'], ['Rastrón, por el piso. Otro toque al alcanzarla la vuelve a patear', 'Un toque de K', 'Y', 'Un toque de Patear'], ['Globo: alta y corta, para ir a buscarla', '', 'X', ''], ['Drop a los palos, a menos de 42 metros (apuntá y soltá en el verde)', 'I', 'B', 'Drop'], ['Drop desde el ruck: el que patea se para atrás y espera la pelota', 'I', 'B', 'Drop'], ['Finta: sale para donde va el stick. Vale lo que valen sus manos y su velocidad', 'L', 'RS al costado', 'Finta'], ['Choque: derecho y a fondo, contra uno solo. Vale lo que vale su físico', 'O', 'RS adelante', 'Choque'],
        ['Tacklear', 'K', 'A', 'Tackle'], ['Pescar en el ruck rival, con la marca en el verde', 'K', 'R3', 'Pescar'], ['Mandar uno más a buscar al que la lleva', 'L', 'X', 'Presionar'], ['Cambiar de jugador', 'J', 'LT', 'Cambiar'],
        ['Que el nueve salga con ella del ruck', 'L', 'X', 'Entrar con ella'], ['Chocar en grupo de tres: lo mismo, con el stick a un costado', 'L', 'X', 'Entrar con ella'], ['Que salga el ocho del scrum. Con el stick a un costado, lo acompaña el nueve', 'L', 'X', 'Sale el ocho'], ['Salir por el costado del maul: el stick para ese lado', 'K', 'X', 'Sacarla'], ['Pedir una jugada de los backs, en el ruck o con la pelota lista', 'O', 'LT', ''], ['Sumar un jugador al ruck', 'J', 'A', 'Sumar gente'], ['Armar el maul desde el line', 'L', 'X', 'Maul'], ['Armar el maul en juego, con un forward y tres más al lado', 'J', 'LT', 'Maul'], ['Empujar el scrum o el maul', 'J', 'A', 'Empujar'], ['Saltar en el line, con la marca en el verde', 'J', 'A', 'Saltar'], ['Apoyar o anular', 'J', 'A', 'Apoyar o Anular'], ['Cambiar la cámara', 'V', 'Select', 'Botón de cámara'],
    ],
    hockey: [
        ['Moverte', 'WASD o flechas', 'Stick izquierdo', 'Pulgar izquierdo'], ['Correr a fondo', 'Shift o espacio', 'RT', 'Stick al borde'],
        ['Pase hacia donde apuntás', 'J', 'A', 'Pase'], ['Pase por arriba: mantené y soltá', 'J', 'A', 'Pase'], ['De primera: tocá Tirar con el pase en viaje al área', 'K', 'X', 'Tirar'], ['Tirar (mantené y soltá)', 'K', 'X', 'Tirar'], ['Arrastrada: sale alta y colocada, pero tarda más', 'I', 'B', 'Arrastrada'], ['Sacar a la arquera o hacerla volver, sobre el final', 'G', 'Pausa', 'Sacar a la arquera'], ['Regate: vale lo que valen sus manos y su velocidad', 'L', 'Y', 'Regate'],
        ['Bochazo fuera del área (no vale como gol)', 'K', 'X', 'Bochazo'], ['Quitar', 'K', 'X', 'Quite'], ['Presionar', 'L', 'Y', 'Presión'], ['Cambiar de jugador', 'J', 'A', 'Cambiar'], ['Cambiar la cámara', 'V', 'Select', 'Botón de cámara'],
    ],
};
const helpKey = (sport: Sport) => `g22-primera-ayuda-${sport}`;
function seenHelp(sport: Sport) { try { return !!localStorage.getItem(helpKey(sport)); } catch { return true; } }
/** Los tres gestos con los que ya se puede jugar. El resto se aprende con los botones a la vista. */
const GESTURES: Record<Sport, [string, string, string][]> = {
    rugby: [
        ['stick', 'Arrastrá el pulgar izquierdo', 'Te movés. Al borde del círculo, corrés a fondo.'],
        ['pase', 'Tocá una flecha', 'Pasás para ese lado. Si la mantenés, el pase es largo.'],
        ['rojo', 'Mantené el botón rojo y soltá', 'Pateás. Arrastrando el dedo elegís a dónde. Un toque corto es un rastrón. Cuando defendés, tackleás.'],
    ],
    hockey: [
        ['stick', 'Arrastrá el pulgar izquierdo', 'Te movés. Al borde del círculo, corrés a fondo.'],
        ['pase', 'Apuntá con el pulgar y tocá Pase', 'La bocha sale hacia donde apuntás. Si lo mantenés, va por arriba.'],
        ['rojo', 'Mantené el botón rojo y soltá', 'Dentro del área, tirás. Afuera, la mandás lejos. Cuando defendés, con un toque quitás.'],
    ],
};
/** Lo mismo con teclado o joystick: con esto alcanza para el primer partido. */
const BASICS: Record<Sport, [key: string, what: string, why: string][]> = {
    rugby: [
        ['WASD', 'Te movés', 'También con las flechas. Con Shift corrés a fondo; en el joystick, con RT.'],
        ['Q  E', 'Pasás para un lado o el otro', 'Si la mantenés, el pase es largo.'],
        ['K', 'Mantené y soltá para patear', 'Con el movimiento elegís a dónde. Un toque corto es un rastrón. Cuando defendés, tackleás.'],
    ],
    hockey: [
        ['WASD', 'Te movés', 'También con las flechas. Con Shift corrés a fondo; en el joystick, con RT.'],
        ['J', 'Pasás hacia donde apuntás', 'Si lo mantenés, va por arriba.'],
        ['K', 'Mantené y soltá para tirar', 'Afuera del área la mandás lejos. Cuando defendés, con un toque quitás.'],
    ],
};
/** Cómo se gana, en tres frases. Va arriba de los controles. */
export const GOAL: Record<Sport, string> = {
    rugby: 'Llevá la pelota hasta el fondo y apoyala: es try, vale 5. Se avanza corriendo. Con la mano se pasa para atrás.',
    hockey: 'Metela en el arco. El gol vale solo si tirás desde adentro del área.',
};
/** Estos avisos ocupan el medio de la pantalla. El resto va en un renglón debajo del marcador. */
/** El cartel del que hizo el try o el gol: su número, a los cuántos minutos y cuántos lleva. */
function autorDe(m: Match): Hud['autor'] {
    const q = m.fiesta && m.scores.at(-1); if (!q) return null;
    const b = m.bodies[m.fiesta!.i], same = (k: string) => (m.sport === 'hockey' ? true : k.startsWith('Try'));
    return { side: q.team, n: m.dorsal(b), name: q.who, kind: q.kind, min: q.minute, nth: m.scores.filter((x) => x.pid === q.pid && same(x.kind)).length };
}
const BIG = /^(Try|Gol|Tarjeta|Penal$|Knock-on|Drop$|Final|Entretiempo|Tiempo extra|Última jugada|Definición|Lesión|Te saca)/;
/** La primera vez que aparece cada regla, se explica. */
export const WHY: Record<Sport, Record<string, string>> = {
    rugby: {
        'Knock-on': 'Se le cayó para adelante. Si no hay ventaja, scrum para el otro.', 'Pase forward': 'La pasaron para adelante. No se puede.', Offside: 'Estaba adelantado. Penal.', Penal: 'Falta grave: elegís cómo seguir.',
        'Al touch': 'Salió por el costado. Se saca con un line.', 'Directo al touch': 'La patearon afuera sin que pique. El line es desde donde patearon.', '50:22': 'La pateás afuera y sacás vos, más cerca.', Mark: 'La agarró en el aire cerca de su ingoal. Juega tranquilo.',
        Anulada: 'La apoyó el que defiende. No vale puntos.', 'Pelota torcida': 'El line se tira derecho. Scrum para el otro.', 'Maul trabado': 'Dejó de avanzar. La pierde el que la llevaba.', 'Ventaja ganada': 'Hubo falta, pero convenía seguir.',
    },
    hockey: {
        'Córner corto': 'Falta en el área, o a propósito cerca. Tiro desde el fondo contra cinco que defienden.', 'Córner largo': 'La defensa la tiró por su fondo sin querer. Se saca desde la línea de 23.', Penal: 'La falta evitó un gol, o fue a propósito en el área. No hay rebote.',
        Pie: 'La bocha se juega con el palo. Si te pega en el pie y te sirve, es falta.', 'Pie en el área': 'La defensa la paró con el cuerpo en su área. Es córner corto.', 'Pie en la línea': 'El cuerpo evitó un gol hecho. Por eso es penal y no córner corto.',
        'Revés del palo': 'Se juega con la cara plana del palo. Con el lado redondo es falta.', 'Golpe al palo': 'Se quita la bocha, sin pegarle al palo ni al cuerpo. En el área es córner corto.', 'Quite desde atrás': 'Se llega a la bocha sin tocar a quien la lleva. Adentro de las 23 es córner corto.',
        'Bocha peligrosa': 'Es peligro levantarla hacia alguien a menos de cinco metros, o pegarle fuerte de cerca.', Obstrucción: 'No se puede tapar la bocha con el cuerpo para que no te la quiten.', 'Cinco metros': 'A quien baja una bocha alta se le dan cinco metros, hasta que la toca.',
        'Directa al área': 'Desde las 23 tiene que recorrer cinco metros y volver a jugarse antes de entrar.', 'Afuera a propósito': 'La defensa no la puede tirar por su fondo a propósito. Es córner corto.', 'No vale': 'El gol vale solo si el ataque la toca adentro del área.',
    },
};
/** En un penal importa qué pasó y quién decide. */
const reason = (sport: Sport, n: Notice) => (sport === 'rugby' && n.text === 'Penal' ? `${n.sub ? `${n.sub.replace(/\.$/, '')}. ` : ''}${n.tone === 'good' ? 'Elegís cómo seguir.' : 'Elige el rival cómo seguir.'}` : WHY[sport][n.text]);
const whyKey = (sport: Sport) => `g22-primera-reglas-${sport}`;
function firstTime(sport: Sport, rule: string): boolean {
    try { const l: string[] = JSON.parse(localStorage.getItem(whyKey(sport)) ?? '[]'); if (l.includes(rule)) return false; localStorage.setItem(whyKey(sport), JSON.stringify([...l, rule])); return true; } catch { return false; }
}
const gestosKey = (sport: Sport) => `g22-primera-gestos-${sport}`;
/** Los gestos que ya salieron las veces que hacen falta. */
export function gestosHechos(sport: Sport): GestoId[] { try { const l = JSON.parse(localStorage.getItem(gestosKey(sport)) ?? '[]'); return Array.isArray(l) ? l : []; } catch { return []; } }
function marcarGesto(sport: Sport, k: GestoId) { try { localStorage.setItem(gestosKey(sport), JSON.stringify([...new Set([...gestosHechos(sport), k])])); } catch { /* sin guardado: se puede repetir igual */ } }
/** El nombre del botón cambia según con qué se juega. Los del joystick salen de `rotulo`, que sabe la marca. */
const gestoText = (q: Gesto, d: Device, sport: Sport) => (d === 'pad' && q.pad ? q.pad : q.text.replace('{x}', d === 'touch' ? q.x[0] : d === 'keys' ? alDia(q.x[1], sport) : q.x[2].split(' / ').map((k) => rotulo(k, laMarca())).join(' / ')));
export type Lesson = 'correr' | 'pase' | 'finta' | 'patada' | 'defensa' | 'tanto';
type Step = [id: Lesson, title: string, /** Con el dedo. */ touch: string, /** Con teclado o joystick: `{x}` es el nombre del botón. */ keys: string];
/** Las lecciones de cancha, en orden. */
export const STEPS: Record<Sport, Step[]> = {
    rugby: [
        ['correr', 'Corré', 'Mové el stick hacia los palos rivales. Al borde, vas a fondo.', 'Movete hacia el ingoal rival. Con {run} vas a fondo.'],
        ['pase', 'Pasala', 'Tocá una flecha. Va siempre para atrás.', '{pl} pasa para un lado y {pr} para el otro. Va siempre para atrás.'],
        ['finta', 'Sacate a uno', 'Con la marca cerca, tocá Finta para esquivarla o Choque para llevártela puesta.', 'Con la marca cerca, tocá {c} para esquivarla o {x3} para chocarla.'],
        ['patada', 'Pateá', 'Mantené Patear, apuntá con el stick y soltá. Un toque es rastrón.', 'Mantené {b}, apuntá y soltá. Un toque es rastrón.'],
        ['defensa', 'Tackleá', 'Acercate y tocá Tackle.', 'Acercate y tocá {b}.'],
        ['tanto', 'Hacé un try', 'Llegá al fondo y apoyala.', 'Llegá al fondo. Si no se apoya sola, tocá {a}.'],
    ],
    hockey: [
        ['correr', 'Corré', 'Mové el stick hacia el arco rival. Al borde, vas a fondo.', 'Movete hacia el arco rival. Con {run} vas a fondo.'],
        ['pase', 'Pasala', 'Apuntá a una compañera y tocá Pase.', 'Apuntá a una compañera y tocá {a}.'],
        ['finta', 'Sacate a una', 'Con la marca cerca, tocá Regate.', 'Con la marca cerca, tocá {c}.'],
        ['patada', 'Mandala lejos', 'Fuera del área, mantené Bochazo y soltá.', 'Fuera del área, mantené {b} y soltá.'],
        ['defensa', 'Quitala', 'Acercate y tocá Quite.', 'Acercate y tocá {b}.'],
        ['tanto', 'Hacé un gol', 'Entrá al área, mantené Tirar y soltá.', 'Entrá al área, mantené {b} y soltá.'],
    ],
};
/** Con joystick, las dos lecciones que cambian: la finta va en el stick derecho y cada patada tiene su botón. */
const STEP_PAD: Partial<Record<Lesson, string>> = { finta: 'Con la marca cerca, mové el stick derecho: al costado la esquivás y hacia adelante la chocás.', patada: 'Mantené {b}, apuntá y soltá. Con {c}, sale por el piso.' };
const stepText = (q: Step, d: Device, sport: Sport) => {
    if (d === 'touch') return q[2];
    const pad: Record<string, string> = sport === 'rugby' ? { a: 'A', b: 'A', c: 'Y', pl: 'LB', pr: 'RB', run: 'RT' } : { a: 'A', b: 'X', c: 'Y', x2: 'B', run: 'RT' };
    return ((d === 'pad' && sport === 'rugby' && STEP_PAD[q[0]]) || q[3]).replace(/\{(\w+)\}/g, (_, k: string) => (d === 'pad' ? rotulo(pad[k], laMarca()) : laTecla(sport, k as Key | 'run')));
};
/** Lo primero que hay que saber con el joystick. */
const BASICS_PAD: Record<Sport, [pad: string[], what: string, why: string][]> = {
    rugby: [
        [['Stick'], 'Te movés', 'Con el gatillo derecho corrés a fondo.'], [['LB', 'RB'], 'Pasás para un lado o el otro', 'Si la mantenés, el pase es largo.'],
        [['A'], 'Mantené y soltá para patear', 'Con el movimiento elegís a dónde. Cuando defendés, tackleás.'], [['Y', 'X'], 'Rastrón y globo', 'Uno sale por el piso. El otro, alto y corto.'],
        [['RS'], 'Finta, choque y hand-off', 'El stick derecho hacia un costado esquiva. Hacia adelante, choca. Hacia atrás, aparta con la mano.'],
    ],
    hockey: [
        [['Stick'], 'Te movés', 'Con el gatillo derecho corrés a fondo.'], [['A'], 'Pasás hacia donde apuntás', 'Si lo mantenés, va por arriba.'],
        [['X'], 'Mantené y soltá para tirar', 'Afuera del área la mandás lejos. Cuando defendés, con un toque quitás.'],
    ],
};
const stepsKey = (sport: Sport) => `g22-primera-pasos-${sport}`;
/** Las lecciones que ya salieron, en este navegador. */
export function doneSteps(sport: Sport): Lesson[] { try { const l = JSON.parse(localStorage.getItem(stepsKey(sport)) ?? '[]'); return Array.isArray(l) ? l : []; } catch { return []; } }
function markStep(sport: Sport, k: Lesson) { try { localStorage.setItem(stepsKey(sport), JSON.stringify([...new Set([...doneSteps(sport), k])])); } catch { /* sin guardado: se puede repetir igual */ } }
const TURN = 'g22-primera-girar';
/** Ya vio cómo se juega y eligió si agrandar. `null`: no había nada que elegir. */
export function arrancar(sport: Sport, turn: boolean | null) {
    try { localStorage.setItem(helpKey(sport), '1'); if (turn !== null) localStorage.setItem(TURN, turn ? '1' : '0'); } catch { /* se vuelve a preguntar */ }
    if (turn) void goFull();
}
const turns = () => { try { return localStorage.getItem(TURN); } catch { return null; } };
/** Pantalla completa y acostado. Los navegadores que no dejan (iPhone) siguen igual. */
async function goFull() {
    try { await document.documentElement.requestFullscreen(); await (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.('landscape'); } catch { /* se sigue como está */ }
}
/** Los dos clubes como van en el cartel del video. */
const clubes = (x: Match, home: MatchTeam, away: MatchTeam, kits: Kit[]) => { const lado = (t: Side) => { const q = t ? away : home; return { name: q.name, short: tr(q.short), kit: kits[t], n: x.score[t] }; }; return { juego: x.sport === 'rugby' ? 'Primera Rugby' : 'Primera Hockey', a: lado(0), b: lado(1) }; };
/** Celular parado: game.module.css dibuja el juego girado un cuarto de vuelta, así que los toques también se giran. */
const spotOf = (e: { clientX: number; clientY: number }) => (matchMedia(SIDEWAYS).matches ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY });
const buzz = (ms: number) => { try { navigator.vibrate?.(ms); } catch { /* sin vibración */ } };
/** Un golpe en el joystick, si tiene motor. */
const rumble = (pad: Gamepad | null, v: number) => { try { void pad?.vibrationActuator?.playEffect?.('dual-rumble', { duration: 90 + v * 130, strongMagnitude: v, weakMagnitude: v * 0.6 }).catch(() => {}); } catch { /* sin motor */ } };

/** Lo que cada deporte agrega al partido común. */
/** En el reloj de la patada, los grados de cada valor de la aguja: el cero cae cerca de la izquierda y toda la fuerza, a la derecha. */
const grados = (v: number) => -90 + ((v + 0.2) / 1.2) * 180;
/** El dibujo de un bloque de la pausa. */
const Dibujo = ({ d, lleno }: { d: string; lleno?: boolean }) => <svg viewBox="0 0 24 24" aria-hidden="true" data-lleno={lleno || undefined}><path d={d} /></svg>;
/** Un tramo del arco del reloj, entre dos valores. */
const tramo = (a: number, b: number) => { const q = (v: number) => { const g = ((grados(v) - 90) * Math.PI) / 180; return `${(60 + Math.cos(g) * 50).toFixed(2)} ${(62 + Math.sin(g) * 50).toFixed(2)}`; }; return `M${q(a)}A50 50 0 0 1 ${q(b)}`; };
/** El reloj de la patada a los palos, como el del Rugby 08: la distancia, el viento y la aguja. */
function Reloj({ m, r, aguja }: { m: NonNullable<Match['meter']>; r: NonNullable<NonNullable<Match['meter']>['reloj']>; aguja: (q: SVGGElement | null) => void }) {
    return <div className={s.reloj}><span>{m.label}{m.left !== undefined && <b className={s.left} data-late={m.left <= 5 || undefined}>{m.left} s</b>}</span>
        <div><p><b>{r.far} m</b><small>a los palos</small></p>
            <svg viewBox="0 0 120 70" aria-hidden="true"><path d={tramo(-0.2, 1)} /><path d={tramo(r.red, 1)} data-t="rojo" /><path d={tramo(-r.half, r.half)} data-t="verde" />
                {m.lo !== undefined && <path d={tramo(m.lo - 0.008, m.lo + 0.008)} data-t="justo" />}{r.pw !== undefined && <path d={tramo(r.pw - 0.008, r.pw + 0.008)} data-t="fija" />}
                <g ref={aguja} transform={`rotate(${grados(m.v)} 60 62)`}><path d="M57.6 62L60 13l2.4 49z" data-t="aguja" /></g><circle cx="60" cy="62" r="5" /></svg>
            <p><b>{r.wind} km/h</b><small><Flecha to={r.to} />viento</small></p></div></div>;
}
const Flecha = ({ r, to }: { r?: RefObject<SVGSVGElement | null>; to?: number }) => <svg ref={r} viewBox="0 0 24 24" aria-hidden="true" style={to === undefined ? undefined : { rotate: `${to}deg` }}><path d="M12 2l7 9h-4.5v11h-5V11H5z" /></svg>;
/** Lo que dura el golpe a los palos en cámara lenta, en segundos de partido. */
const STRIKE = 0.22;
/** En la pausa: cómo viene «Tu jugador» y qué le falta. */
function Pedido({ m, mio, seg }: { m: Match; mio: { id: string; entra?: number; metas?: Meta[] }; seg: number }) {
    const c = llevaDe(m, mio.id), l = mio.metas ?? [];
    return <p className={s.pedido}><b>Tu puntaje <Nota v={Math.round(notaVivo(c, l, seg, mio.entra) * 10) / 10} /></b>{l.map((q) => { const n = Math.min(q.n, llevaQ(q, c.q, c.tries)); return <span key={q.id} data-ok={n >= q.n || undefined}>{pideMeta(q)}{q.n > 1 && <i>{`${n} de ${q.n}`}</i>}</span>; })}</p>;
}
type Extra = Match & { espera?: boolean; mio?: Match['bodies'][number] | null; entraEn?: (minuto: number) => boolean; relevo?: number; longest?: { x: number; z: number } | null; poss: Side; first?: number; held?: number; buttons: [string, string, string, string]; bump?: string; pideDibujada?: boolean; cooling: boolean; endPending?: boolean; adv?: { team: Side; kind: 'scrum' | 'penal'; why: string } | null; asking?: string; ruck?: { x: number; z: number } | null; maul?: { x: number; z: number } | null; duel?: { team: Side } | null; sides?: [boolean, boolean]; shootout?: Hud['series']; empty?: [boolean, boolean]; canSwapKeeper?: (t: Side) => boolean; swapKeeper?: (t: Side) => boolean; target?: { x: number; y: number; z: number } | null; lesson?: (k: Lesson) => void; placeKick?: { team: Side; kind?: 'conv' | 'pen'; stage: number; t: number; go?: number } | null };
/** El botón de la arquera aparece solo sobre el final y sin ir ganando. Desde la pausa se puede siempre. */
function goalieOf(m: Match): Hud['goalie'] {
    const h = m as Extra, t = m.human; if (t < 0 || !h.canSwapKeeper?.(t as Side)) return null;
    return h.empty![t as Side] ? 'fuera' : m.clock > 3000 && m.score[t as Side] <= m.score[t ? 0 : 1] ? 'ofrece' : null;
}
/** Los que están afuera por una tarjeta y los minutos que les faltan. -1: no vuelve. */
function outsOf(m: Match): Hud['outs'] {
    return m.bodies.filter((b) => b.out > 0 && m.cards.has(b.p.id)).map((b) => ({ id: b.p.id, team: b.team, name: nameOf(b.p), card: m.cards.get(b.p.id)!, left: b.out > 1e6 ? -1 : Math.ceil(b.out / 60) }));
}
const backIn = (left: number) => (left < 0 ? 'No vuelve' : `Vuelve en ${left} min`);
const seriesOf = (m: Match) => (m as Extra).shootout ?? null;
/** Qué hace cada botón ahora mismo. */
function labelsOf(m: Match): [string, string, string, string] {
    return (m as Extra).buttons;
}
function clockOf(m: Match): [string, string] {
    const q = seriesOf(m); if (q) return [`${q.goals[0]} - ${q.goals[1]}`, 'Def.'];
    const t = Math.floor(m.clock), mm = String(Math.floor(t / 60)).padStart(2, '0'), ss = String(t % 60).padStart(2, '0');
    return [`${mm}:${ss}`, m.sport === 'rugby' ? ((m as Extra).endPending ? 'Última' : m.period === 1 ? '1T' : m.period === 2 ? '2T' : 'TE') : `${m.period}C`];
}

/** El tiempo ya se cumplió y se juega la última. */
const timeUp = (m: Match) => !seriesOf(m) && !m.over && m.phase !== 'half' && (m.sport === 'rugby' ? !!(m as Extra).endPending : m.clock >= (m.whole / 4) * m.period);
/** Sin nadie en los mandos. */
const IDLE = emptyInput();
/** El último equipo que se eligió para cada uno, en los partidos que no lo guardan. */
const elegidos = new Map<string, string[]>();
/** Primero se eligen la camiseta y los titulares, y después se juega. En la práctica, el tutorial y el desafío del día no se elige nada. */
export default function MatchScreen(props: MatchProps) {
    const { home, away, practice, guide, start, debut, onStart, onTeam } = props, human = props.dirige ?? props.human, asks = human >= 0 && !practice && !guide && !start && !debut && !props.mio;
    const [kits, setKits] = useState<[Kit, Kit] | null>(props.retoma?.kits ?? null), /** Cuántas veces el teléfono soltó la cancha, y dónde iba el partido. */ [corte, setCorte] = useState<{ n: number; copia?: Copia; cut?: boolean }>({ n: 0, copia: props.retoma?.copia, cut: props.retoma?.cut }), own = human === 1 ? away : home, llave = `${props.sport}:${own.id}:${own.tactics.formation}`;
    // Si el plantel ya no es el mismo, lo elegido antes no corre.
    const [ids, setIds] = useState<string[] | null>(() => { const q = asks && !onTeam ? elegidos.get(llave) : undefined; return q?.length === own.players.length && own.players.every((p) => q.includes(p.id)) ? q : null; });
    const [was] = useState(() => own.players.map((p) => p.id));
    const mio = ids ? { ...own, players: enOrden(own.players, ids) } : own, elegir = (q: string[]) => { setIds(q); if (onTeam) onTeam(q); else elegidos.set(llave, q); };
    if (asks && !kits) return <Vestuario ajustes={props.ajustes} sport={props.sport} female={props.female} mine={mio} was={was} onTeam={elegir} rival={human ? home : away} local={!human} title={props.title ?? 'Amistoso'} onBack={props.onQuit} onPlay={(mine, rival) => { const k: [Kit, Kit] = human ? [rival, mine] : [mine, rival]; if (props.lugar) void guardar(props.lugar, { kits: k }); onStart?.(); setKits(k); }} />;
    return <Partido key={corte.n} {...props} desde={corte} onCorte={(copia, cut) => setCorte((q) => ({ n: q.n + 1, copia, cut }))} home={human === 1 ? home : mio} away={human === 1 ? mio : away} kits={kits ?? [home.kit, awayKit(home.kit, away.kit)]} />;
}
/** Cada cuánto se guarda lo que se está jugando, en milisegundos. */
const GUARDA_CADA = 5000;
function Partido(props: MatchProps & { /** Con qué sale cada uno. */ kits: [Kit, Kit]; /** Por dónde iba, si se cortó, y cuántas veces se cortó. */ desde: { n: number; copia?: Copia; cut?: boolean }; /** El teléfono soltó la cancha: hay que armarla de nuevo. */ onCorte: (copia?: Copia, cut?: boolean) => void }) {
    // En un clásico el rival juega con algo más. Va solo al motor: las fichas muestran lo de siempre. `ver` dice cuánto vale acá un punto de los que se ven.
    const ver = useEscala(), plus = props.human >= 0 && !props.practice && !props.guide && !props.start && !props.debut && (props.clasico ?? esClasico(props.sport, props.home.id, props.away.id)) ? (CLASICO_PLUS * 60) / (ver(80) - ver(20)) : 0;
    const [vuelve0] = useState(() => retomar(props.desde.copia)), sigue = !!vuelve0;
    const { kits, sport, home, away, human, difficulty, seconds, seed, knockout, tryPts, female, onEnd, onQuit, quitNote, practice, drill, dirige, guide, first: opening = 0, onAgain, start: late, onLate, latePanel, debut, onSkip, manual, gesto, onSigue } = props;
    /** El lado propio: el que manejás o el que dirigís. */
    const propio: Side | -1 = dirige ?? human;
    const [orden, setOrden] = useState(() => (vuelve0 && dirige !== undefined ? vuelve0.teams[dirige] : dirige ? away : home).tactics), [marcha, setMarcha] = useState<Marcha>(1), [pizarra, setPizarra] = useState(false), [cansados, setCansados] = useState(0), ritmo = useRef<Marcha>(1), tablero = useRef(false), board = useRef<HTMLCanvasElement>(null);
    const meterBox = useRef<HTMLDivElement>(null), vientoEl = useRef<SVGSVGElement>(null), aimAt = useRef<{ id: number; k: string; x: number; y: number; dx: number; dy: number; on?: boolean } | null>(null), sim = useRef(false), cut = useRef(!!props.desde.cut), [simming, setSimming] = useState(false);
    const canvas = useRef<HTMLCanvasElement>(null), radar = useRef<HTMLCanvasElement>(null);
    /** El partido se cerró: ya no se guarda. */
    const cerrado = useRef(false), donde = props.lugar?.modo;
    const match = useRef<Match | null>(null), sound = useRef<Sound | null>(null);
    const keys = useRef(new Set<string>()), stick = useRef({ x: 0, y: 0, on: false }), touch = useRef(new Set<string>());
    const told = useRef({ id: 0, why: '' }), paused = useRef(false), skip = useRef(false);
    /** Toques más cortos que un cuadro: se guardan hasta que el motor los lea. */
    const tapped = useRef(new Set<string>());
    // Lo que cambia en cada cuadro se escribe directo en la página, sin pasar por React.
    const insignia = props.emblem ?? emblemOf({ sport, name: practice && !props.serie ? 'Entrenamiento' : props.title ?? 'Amistoso' });
    const clockEl = useRef<HTMLSpanElement>(null), stEl = useRef<HTMLElement>(null), meterEl = useRef<HTMLElement>(null), kickEl = useRef<HTMLButtonElement>(null), altEl = useRef<HTMLButtonElement>(null), passEl = useRef<HTMLButtonElement>(null), btnsEl = useRef<HTMLDivElement>(null), swipe = useRef<{ id: number; x: number; y: number; k: string; t: number } | null>(null), baseEl = useRef<HTMLSpanElement>(null), padEl = useRef<HTMLDivElement>(null), knobEl = useRef<HTMLElement>(null);
    const [hud, setHud] = useState<Hud | null>(null);
    /** «Tu jugador»: lo último que le movió el puntaje. Aparece y se va. */
    const [punto, setPunto] = useState<{ n: number; l: { id: Jugada; v: number }[]; nota: number } | null>(null), llevaba = useRef<Lleva | null>(null), [vivo, setVivo] = useState<number | null>(null);
    const califica = (m: Match) => {
        const q = props.mio!, l = q.metas ?? [], b = llevaDe(m, q.id), a = llevaba.current; llevaba.current = b; setVivo(Math.round(notaVivo(b, l, seconds, q.entra) * 10) / 10); if (!a) return;
        const hizo = jugadas(a, b, l, seconds, q.entra); if (hizo.length) setPunto((p) => ({ n: (p?.n ?? 0) + 1, l: hizo.slice(0, 2), nota: notaVivo(b, l, seconds, q.entra) }));
    };
    /** Se está viendo la entrada a la cancha. En el primer partido no: ahí se explican los controles. */
    const [entra, setEntra] = useState(() => !sigue && propio >= 0 && !practice && !drill && !guide && !late && !debut && (dirige !== undefined || seenHelp(sport)) && loadVideo().entrada && !props.mio?.entra && !matchMedia('(prefers-reduced-motion: reduce)').matches);
    const entrando = useRef(entra ? 0 : -1), [huboEntrada] = useState(entra), uno = props.mio?.id, tuned0 = human >= 0 && !practice && !late && !debut && !uno;
    const [first, setFirst] = useState(() => human >= 0 && !seenHelp(sport));
    const [menu, setMenu] = useState<Menu>(() => (sigue ? (vuelve0.over ? 'none' : 'pause') : !practice && !guide && !late && loadVideo().lineup ? 'lineup' : first && !props.gesto ? 'help' : 'none'));
    const [device, setDevice] = useState<Device>(() => (enUso() ? 'pad' : matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys')), dev = useRef<Device>(device);
    const using = useCallback((d: Device) => { usarJoystick(d === 'pad'); if (dev.current !== d) { dev.current = d; setDevice(d); } }, []);
    const [lesson, setLesson] = useState(opening), lessonAt = useRef(opening), skipLesson = useRef(false), missed = useRef(0), [van, setVan] = useState<{ n: number; last: Practica['last']; listo?: boolean }>({ n: 0, last: '' });
    const [mute, setMute] = useState(wasMuted);
    useQuietMusic();
    const [error, setError] = useState(false);
    // Manda el último control usado: una notebook táctil pasa de los botones en pantalla al teclado y vuelve sola.
    const coarse = device === 'touch';
    const [table, setTable] = useState(false);
    const stage = useRef<HTMLDivElement>(null), origin = useRef({ x: 0, y: 0, id: -1 }), escape = useRef<() => void>(() => {});
    /** Qué botón aprieta cada dedo. */
    const fingers = useRef(new Map<number, { k: string; el: Element }>());
    const lift = useCallback((id: number) => {
        // La dirección vale hasta que el motor lee que se soltó.
        if (aimAt.current?.id === id) { const g = aimAt.current; setTimeout(() => { if (aimAt.current === g) aimAt.current = null; }, 60); }
        const f = fingers.current.get(id); if (!f) return;
        fingers.current.delete(id); if (![...fingers.current.values()].some((q) => q.el === f.el)) delete (f.el as HTMLElement).dataset.on;
        if (![...fingers.current.values()].some((q) => q.k === f.k)) touch.current.delete(f.k);
    }, []);
    /** El video de una jugada: la última que se repitió, si se está grabando y lo que salió. */
    const toma = useRef<(Toma & { /** El try con sus quince segundos, apretado hasta que se pide. */ larga?: () => Frame[]; /** En qué cuadro de la cinta quedó. */ van?: number }) | null>(null), /** La repetición de la pausa, si es eso lo que se graba. */ deRepe = useRef<Toma | null>(null), pide = useRef<'graba' | 'corta' | null>(null), [jugada, setJugada] = useState(false), [peli, setPeli] = useState<Pelicula | 'graba' | null>(null), vuelve = useRef<Menu>('none'), /** Los segundos que faltan grabar. */ [falta, setFalta] = useState(0), [tipoClip] = useState(elFormato);
    /** Lo último que se jugó, para volver a verlo desde la pausa, y lo que se está volviendo a ver. En la práctica y el tutorial no se guarda. */
    const cinta = useRef<Cinta | null>(null), repe = useRef<Repe | null>(null), /** Se cerró la que arranca sola: lo que queda del festejo no se espera. */ salta = useRef(false), [vuelta, setVuelta] = useState<Repe | null>(null);
    const [, redraw] = useState(0), [tip, setTip] = useState<Ayuda | null>(null);
    const [video, setVideoState] = useState<Video>(loadVideo), vid = useRef(video), [toast, setToast] = useState(0);
    const setVideo = useCallback((p: Partial<Video>) => { const n = { ...vid.current, ...p }; vid.current = n; storeVideo(n); setVideoState(n); }, []);
    const nextCam = useCallback(() => { const i = CAMERAS.findIndex((c) => c.id === vid.current.cam); setVideo({ cam: CAMERAS[(i + 1) % CAMERAS.length].id }); setToast((v) => v + 1); }, [setVideo]);

    useEffect(() => {
        paused.current = menu !== 'none'; tapped.current.clear();
        if (menu === 'none') stage.current?.focus({ preventScroll: true });
        else { keys.current.clear(); touch.current.clear(); fingers.current.clear(); }
    }, [menu]);
    useEffect(() => { sound.current?.mute(mute); }, [mute]);

    /** Pone el partido en marcha. Devuelve cómo apagarlo. */
    const arm = (): (() => void) | undefined => {
        const cv = canvas.current!;
        const touchy = matchMedia('(pointer: coarse)').matches, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
        // Se acomoda en los partidos de verdad: ni en la práctica, ni en el tutorial, ni en el desafío del día, que es igual para todos.
        const tuned = human >= 0 && !practice && !drill && !guide && !late && !debut && !props.mio;
        const auto = () => { const top = guess(touchy); return new Ajuste(top, arranque(top, touchy, cv.clientWidth * cv.clientHeight, loadRitmo()), touchy); };
        const primero = vid.current.quality === 'auto' ? auto() : new Ajuste(vid.current.quality, null, touchy), start: Quality = primero.quality;
        const A: MatchTeam = { ...home, players: home.players.slice(), kit: kits[0] }, B: MatchTeam = { ...away, players: away.players.slice(), kit: kits[1] };
        const vale = (t: MatchTeam) => { const l = t.players.slice(0, slotsOf(sport, t.tactics.formation).length); return l.reduce((v, p) => v + ovr(p), 0) / l.length; };
        const sube = plus + (props.carrera && human >= 0 ? seArrima(difficulty, vale(human ? B : A), vale(human ? A : B)) : 0);
        const antes = props.desde.copia, lados: [MatchTeam, MatchTeam] = vuelve0 && antes ? antes.equipos : [sube && human === 1 ? reforzado(A, sube) : A, sube && human === 0 ? reforzado(B, sube) : B], opt: MatchOptions = vuelve0 && antes ? antes.opt : { seed, seconds, difficulty, human, ...(props.mio && human >= 0 ? { mio: { team: human as Side, id: props.mio.id } } : {}), coach: dirige, knockout, tryPts, bonus: props.bonus, practice: drill, serie: props.serie, start: late, weather: props.weather, adapt: tuned && vid.current.adapt ? leanOf(sport, difficulty) : undefined };
        // En desarrollo se arma dos veces: cada armado sale de la copia, que no se mueve.
        const m = (vuelve0 && retomar(antes)) || createMatch(sport, lados[0], lados[1], opt);
        if (!vuelve0 && props.mio?.entra) { (m as Extra).entraEn?.(props.mio.entra); m.sfx.length = 0; }
        match.current = m;
        const entero = !practice && !drill && !guide && !late && !props.serie, saca = () => copiar(m, lados, opt), lugar = entero ? props.lugar : undefined;
        let salvado = 0; const salva = () => { if (!lugar || cerrado.current) return; salvado = performance.now(); try { void guardar(lugar, { kits, copia: saca(), cut: cut.current }); } catch { /* sin guardar, se sigue jugando */ } };
        soltarFotos();
        let scene: Scene;
        try { scene = new Scene(cv, m, { female, calm: still, quality: start, signs: [tr(home.name), tr(away.name)], lemas: LEMAS.map(([t]) => tr(t)) }); } catch { setError(true); return; }
        const badge = insignia, paint = document.createElement('canvas');
        paint.width = paint.height = start === 'baja' ? 512 : 1024;
        const stamp = () => { const g = paint.getContext('2d'); if (!g || dead) return; drawEmblem(g, enIdioma(badge), paint.width); scene.setEmblem(paint); /* ya está en la placa */ paint.width = paint.height = 0; };
        const people = (q: Quality) => { loadHuman(female ? 'f' : 'm', BODY[q]).then((h) => { if (!dead) { scene.attach(h); stale = true; } }).catch(() => { /* sin los modelos se juega con los cuerpos dibujados */ }); };
        people(start); void document.fonts.load('900 40px Outfit').catch(() => {}).then(stamp);
        const snd = createSound(), derby = props.clasico ?? esClasico(props.sport, props.home.id, props.away.id), pulso = tribuna(derby), campo = sport === 'rugby' ? 50 : 45.7; sound.current = snd; snd.mute(wasMuted());
        const input = emptyInput(), rec: Frame[] = [], guarda = practice || drill || guide || debut ? null : new Cinta(); cinta.current = guarda;
        // Primeros pasos: qué hay que haber hecho para pasar al siguiente.
        let done = 0, from = { x: 0, z: 0, tackles: 0, score: 0, poss: 0 };
        const teach = (k: number) => { lessonAt.current = k; setLesson(k); const q = STEPS[sport][k]; if (!q) return; (m as Extra).lesson?.(q[0]); const u = m.bodies[Math.max(0, m.ctl)]; from = { x: u.x, z: u.z, tackles: m.stats[human as Side].a, score: m.score[human as Side], poss: (m as Extra).poss }; done = 0; };
        const learn = () => {
            const q = STEPS[sport][lessonAt.current]; if (!q) return;
            const u = m.bodies[Math.max(0, m.ctl)], me = human as Side;
            if (skipLesson.current) { skipLesson.current = false; teach(lessonAt.current + 1); return; }
            const ok = q[0] === 'finta' ? (m as Extra).cooling : q[0] === 'patada' ? (sport === 'rugby' ? m.sfx.includes('kick') : input.b.up && m.ball.holder < 0 && (m as Extra).poss === me) : q[0] === 'correr' ? Math.hypot(u.x - from.x, u.z - from.z) > 8 : q[0] === 'pase' ? m.sfx.includes('pass') && (m as Extra).poss === me : q[0] === 'defensa' ? (sport === 'rugby' ? m.stats[me].a > from.tackles : (m as Extra).poss === me) : m.score[me] > from.score;
            if (ok && !done) { done = 0.01; markStep(sport, q[0]); snd.play('roar'); }
            if (done) { done += DT; if (done > (q[0] === 'tanto' ? 1.6 : 0.8)) teach(lessonAt.current + 1); }
            // Si la jugada se cortó sin lograrlo, se sirve otra vez.
            else if (['dead', 'penalty', 'scrum', 'line', 'end'].includes(m.phase) || (q[0] !== 'defensa' && (m as Extra).poss !== me && m.ball.holder >= 0)) teach(lessonAt.current);
        };
        const practica = gesto ? new Practica(m, gesto) : null; let sale = 0;
        /** El gesto de a uno: cuenta los que salen y, cuando ya está, lo da por aprendido. */
        const repite = () => {
            if (!practica || sale < 0) return; const antes = practica.last, r = practica.step();
            if (r === 'bien') snd.play('roar'); if (r || antes !== practica.last) setVan({ n: practica.hechas, last: practica.last });
            if (practica.listo) { sale = -1; marcarGesto(sport, practica.id); setVan({ n: practica.hechas, last: 'bien', listo: true }); }
        };
        if (guide && !practica) teach(lessonAt.current);
        const juez = new Arbitro(), relator = new Relator(), cuadro = (): Frame => (practice ? snap(m) : { ...snap(m), juez: snapJuez(juez.q) });
        /** Desde qué lado se mira. */
        const mira = () => (m.human < 0 ? dirige ?? m.opt.mio?.team ?? 0 : m.human) as Side, yo = () => (m as Extra).mio ?? null; let sinEl = 0;
        let raf = 0, prev = performance.now(), acc = 0, time = 0, tick = 0, seen = 0, wait = -1, clip: Frame[] | null = null, gr: { q: Toma; t: number; g: Grabador; audio: ReturnType<Sound['pista']> } | null = null, rp: { l: Frame[]; t: number } | null = null, /** El último cuadro de la repetición que fue al video. */ grabado: Frame | null = null, /** Qué hinchada festeja la jugada que se repite. */ goza: Side | -1 = -1, lastHud = 0, hudSig = '', dead = false, step = 0;

        let fit = primero, asked = vid.current.quality, stale = true, drawn = 0, turnOf = 0, /** Si lo que se dibuja es para volver a verlo, va más nítido. */ fino: 'repe' | 'video' | null = null;
        const tune = (dt: number) => {
            const want = vid.current.quality;
            if (want !== asked) { asked = want; fit = want === 'auto' ? auto() : new Ajuste(want, null, touchy); scene.quality = fit.quality; people(scene.quality); size(); return; }
            if ((want !== 'auto' && !touchy) || document.hidden) return;
            // Lo medido vale para el partido que viene: en este, la imagen no se toca.
            fit.paso(dt);
        };
        const size = () => {
            // Lo que ocupa de verdad en la pantalla. Se compara el área porque en el celular parado está girado.
            const r = cv.getBoundingClientRect(), q = conPiso(scene.quality, densidad(scene.quality, TIER[scene.quality].scale, devicePixelRatio || 1, Math.sqrt((r.width * r.height) / (cv.clientWidth * cv.clientHeight || 1))) * fit.res, devicePixelRatio || 1, cv.clientWidth * cv.clientHeight), k = fino ? nitidez(fino, scene.quality, q, devicePixelRatio || 1, cv.clientWidth, cv.clientHeight) : q;
            cv.width = Math.max(2, Math.round(cv.clientWidth * k)); cv.height = Math.max(2, Math.round(cv.clientHeight * k)); stale = true;
        };
        size();
        const ro = new ResizeObserver(size); ro.observe(cv);

        let pad: Gamepad | null = null, padWas: Set<number> | null = null, polls = 0, flick = false, lanza = false, paso = 0, mano = false, pie: Pie | undefined;
        /** Qué quedó haciendo cada botón al apretarlo: si la jugada cambia con el dedo puesto, no pasa a hacer otra cosa. */
        const bound = new Map<number, Accion | null>();
        const momento = () => situacionDe(sport, { phase: m.phase, labels: labelsOf(m), mine: (m as Extra).poss === m.human, choices: !!m.choices });
        /** Una vez por cuadro: joystick, atajos y ventanas. Sin joystick, alcanza con fijarse cada tanto si enchufaron uno. */
        const poll = () => {
            if (!pad && polls++ % 20) return;
            pad = elMando(); if (!pad) { padWas = null; bound.clear(); return; }
            const now = apretados(pad), was = padWas ?? now, hit = (i: number) => now.has(i) && !was.has(i), [, , rx = 0, ry = 0] = pad.axes, far = Math.hypot(rx, ry);
            if (now.size || Math.hypot(pad.axes[0], pad.axes[1]) > 0.3 || far > 0.5) using('pad');
            const panel = [...(cv.parentElement?.querySelectorAll<HTMLElement>('[data-panel]') ?? [])].pop() ?? (dirige === undefined ? null : cv.parentElement?.querySelector<HTMLElement>('[data-banco]'));
            for (const i of bound.keys()) if (!now.has(i)) bound.delete(i);
            if (hit(9)) escape.current();
            else if (panel) { if (hit(1) && paused.current) escape.current(); else navegar(panel, pad, now, was); }
            else {
                if (hit(8)) nextCam();
                const en = momento(), drop = !!labelsOf(m)[3];
                for (const i of now) {
                    if (bound.has(i) || !hit(i) || i === 7 || i === 8 || i > 11) continue;
                    const q = haceEn(en, i, drop); skip.current = true; bound.set(i, q?.[0] ?? null); if (!q) continue;
                    tapped.current.add(q[0]); if (q[0] === 'b') pie = q[1];
                }
                // El stick derecho, de un golpe: hacia el costado de la cancha es finta; a lo largo, choque.
                if (far > 0.65 && !flick) {
                    flick = true; const [fx, fz] = scene.fwd, x = -fz * rx - fx * ry, z = fx * rx - fz * ry;
                    if (/^(Finta|Regate)/.test(labelsOf(m)[2])) { if (sport !== 'rugby' || Math.abs(z) >= Math.abs(x)) { paso = Math.sign(z); tapped.current.add('c'); } else { mano = x * m.att(mira()) < 0; tapped.current.add('x3'); } }
                } else if (far < 0.35) flick = false;
                // El scrum y el maul también se empujan con el stick izquierdo hacia adelante: cada empujón es un toque.
                const [lx, ly] = pad.axes, va = (-scene.fwd[1] * lx - scene.fwd[0] * ly) * m.att(mira());
                if (va > 0.6 && !lanza) { lanza = true; if (labelsOf(m)[0] === 'Empujar') tapped.current.add('a'); } else if (va < 0.35) lanza = false;
            }
            // Lo que venía apretado de una ventana no cuenta hasta soltarlo.
            for (const i of now) if (!bound.has(i)) bound.set(i, null);
            padWas = now;
        };
        // Pase a un lado: se apunta mientras se mantiene y sale al soltar. Si todavía no tenés la pelota, espera un instante.
        let aim = 0, held = 0, junto = false, wish: { side: number; far: boolean; t: number; phase: string } | null = null;
        const lateral = () => { const [fx] = scene.fwd; return Math.abs(fx) > 0.5 ? Math.sign(fx) : m.att(mira()); };
        const read = () => {
            const k = keys.current, t = touch.current, tap = tapped.current, mando = new Set(bound.values()), on = (q: Key) => k.has(q) || t.has(q) || tap.has(q) || mando.has(q);
            if (k.has('b') || t.has('b')) pie = undefined;
            let x = (k.has('r') ? 1 : 0) - (k.has('l') ? 1 : 0), y = (k.has('d') ? 1 : 0) - (k.has('u') ? 1 : 0), run = k.has('run') || !!pad?.buttons[7]?.pressed || (sport !== 'rugby' && !!pad?.buttons[6]?.pressed);
            if (stick.current.on) { x = stick.current.x; y = stick.current.y; run = run || Math.hypot(x, y) > 0.92; }
            // Con el dedo en la palanca manda el dedo: un mando enchufado con el stick gastado no la arrastra.
            if (pad && !stick.current.on) {
                const l = Math.hypot(pad.axes[0], pad.axes[1]);
                // Zona muerta redonda y reescalada: sin salto al arrancar.
                if (l > 0.16) { const q = Math.min(1, (l - 0.16) / 0.78) / l; x = pad.axes[0] * q; y = pad.axes[1] * q; }
                x += (pad.buttons[15]?.pressed ? 1 : 0) - (pad.buttons[14]?.pressed ? 1 : 0); y += (pad.buttons[13]?.pressed ? 1 : 0) - (pad.buttons[12]?.pressed ? 1 : 0);
            }
            const q = Math.hypot(x, y); if (q > 1) { x /= q; y /= q; }
            // El motor piensa en la cancha: se gira según hacia dónde mira la cámara.
            const [fx, fz] = scene.fwd;
            input.mx = -fz * x - fx * y; input.mz = fx * x - fz * y; input.sprint = run;
            feed(input.a, on('a')); feed(input.b, on('b')); feed(input.c, on('c')); feed(input.d, on('x2')); if (input.e) feed(input.e, on('x3')); input.pie = pie; input.paso = paso; paso = 0; input.mano = mano; mano = false;
            // Arrastrar el botón de patear también apunta.
            // Cuenta cuánto se corrió el dedo hacia el costado, no para dónde: el pulgar apoyado se mueve unos píxeles solo. Desde que arrastrás, el stick no apunta más.
            const g = aimAt.current, off = g ? fx * g.dx - fz * g.dy : 0;
            if (g && Math.abs(off) > DRAG.free) g.on = true;
            input.az = g?.on ? Math.sign(off) * Math.min(1, Math.max(0, Math.abs(off) - DRAG.free) / DRAG.full) ** 1.3 : undefined;
            const izq = on('pl'), der = on('pr'); input.amague = undefined;
            // Los dos lados juntos, con la pelota en la mano: amague de pase, para el que se apretó primero. No sale ningún pase hasta soltar los dos.
            if (izq && der && !junto && sport === 'rugby' && m.phase === 'play' && m.ball.holder === m.ctl && m.ctl >= 0) { junto = true; input.amague = aim * lateral(); aim = 0; held = 0; wish = null; }
            else if (!izq && !der) junto = false;
            const now = junto ? 0 : izq ? -1 : der ? 1 : 0;
            input.pass = false;
            if (now) { held = now === aim ? held + DT : 0; aim = now; input.side = now * lateral(); input.far = held > 0.26; }
            else if (aim) { wish = { side: aim * lateral(), far: held > 0.26, t: 0.35, phase: m.phase }; aim = 0; held = 0; }
            if (!now) { input.side = 0; input.far = false; }
            if (wish && !now) {
                input.side = wish.side; input.far = wish.far; wish.t -= DT;
                if (m.phase === 'play' ? m.ball.holder === m.ctl && m.ctl >= 0 : m.phase === 'base' || m.phase === 'ruck' && (m as Extra).poss === m.human) { input.pass = true; if (m.phase !== 'base') wish = null; }
                if (wish && (wish.t <= 0 || wish.phase !== m.phase)) wish = null;
            }
            tap.clear();
        };

        // La primera vez que aparece cada situación, el partido frena y se explica. Una cada diez segundos, como mucho.
        let known = yaVistas(sport), calm = 0, same = '';
        const teachNow = (dt: number) => {
            if (!(vid.current.tips || debut) || m.human < 0 || guide || late || rp || m.over || time < 2.2) return; // primero termina la presentación
            calm += dt; const h = m.ball.holder, now = situacion(sport, { phase: m.phase, labels: labelsOf(m), mine: (m as Extra).poss === m.human, choices: !!m.choices, own: h >= 0 && h === m.ctl }); const id = now === 'ataque' && sport === 'rugby' && known.includes(now) ? 'patada' : now; // después de correr y pasar, la patada
            if (!id || id !== same) { same = id ?? ''; return; }
            if (calm < 10 && known.length || m.pt < 0.35 || known.includes(id) || input.b.down || input.d.down || input.a.down) return;
            known = [...known, id]; marcarVista(sport, id); calm = 0; const ayuda = AYUDAS[sport].find((q) => q.id === id)!; setTip(uno ? { ...ayuda, rows: ayuda.rows.filter(([, q]) => q !== 'Cambiar' && q !== 'Presionar') } : ayuda); setMenu('tip'); paused.current = true;
        };
        // Con la jugada terminada, desde la mitad del partido y tres veces como mucho: a quiénes conviene cambiar.
        // Se espera a la salida, con el festejo y la conversión ya hechos. Si pasa mucho sin que nadie sume, sirve un scrum o un line que recién se arma.
        let relief = 0;
        const settled = (at: number) => m.pt > 0.45 && m.pt < 1.6 && !m.meter && (m.phase === 'restart' || m.phase === 'break' || (sport === 'hockey' && m.phase === 'start') || ((m.phase === 'scrum' || m.phase === 'line') && m.clock / m.whole > at + 0.08));
        const restNow = () => {
            const at = [0.52, 0.66, 0.8][relief];
            if (at === undefined || uno || m.human < 0 || practice || guide || late || debut || rp || m.over || m.clock / m.whole < at || !settled(at)) return;
            relief++; if (vid.current.subs === 'no') return;
            const side = m.human as Side, l = m.advice(side);
            if (!l.length) return;
            if (vid.current.subs === 'avisa') { setMenu('relevos'); paused.current = true; return; }
            const into = l.map((q) => nameOf(m.teams[side].players[q.bench])); l.forEach((q) => m.substitute(side, q.slot, q.bench));
            m.say(l.length === 1 ? 'Cambio' : 'Cambios', `${into.length === 1 ? 'Entra' : 'Entran'} ${into.join(', ')}`);
        };
        /** «Tu jugador»: el entrenador lo saca si viene mal o si no le da más el físico. Una vez, con la jugada terminada. */
        let sacado = false;
        const loSaca = () => {
            const q = props.mio, u = q && m.bodies.find((b) => b.p.id === q.id && b.out <= 0); if (!q || !u || sacado || rp || m.over || !settled(0.5)) return;
            const por = loSacan((m.clock / m.whole) * 80, notaVivo(llevaDe(m, q.id), q.metas ?? [], seconds, q.entra), m.fuelOf(u.p), q.entra); if (!por) return;
            const pl = m.teams[u.team].players, S = m.bodies.length / 2, l = pl.map((_, i) => i).filter((i) => i >= S && pl[i] && m.canEnter(pl[i])).sort((a, b) => Number(pl[b].pos === u.pos) - Number(pl[a].pos === u.pos) || a - b);
            sacado = true; for (const i of l) if (m.substitute(u.team, u.slot, i)) { m.say('Te saca el entrenador', por === 'mal' ? `No es tu día. Entra ${nameOf(pl[u.slot])}` : `Estás muy cansado. Entra ${nameOf(pl[u.slot])}`); break; }
        };
        /** Mientras cargás una patada, el partido entero baja la velocidad si así lo elegiste. */
        let pace = 1;
        const loading = () => m.human >= 0 && (m as Extra).poss === m.human && !!m.meter && (m.meter.kind === 'aim' || (m.meter.kind === 'power' && (sport === 'rugby' || m.meter.lo !== undefined) && (m.meter.v > 0 || m.phase === 'place' || m.phase === 'set')));
        /** A qué velocidad va ahora. A los palos lo lento es el golpe y nada más: la barrita y el vuelo van normales. */
        const speed = () => {
            const p = (m as Extra).placeKick, slow = vid.current.slow;
            if (m.phase === 'place') return p && p.team === m.human && ((p.stage === 2 && p.t < STRIKE) || (p.stage < 2 && p.go !== undefined)) && slow < 1 ? Math.max(0.5, slow) : 1;
            return loading() ? slow : 1;
        };
        /** Cómo estaba todo un paso atrás: en pantalla va lo que hay en el medio, y así ni la cámara lenta ni una pantalla de 120 cuadros se ven a saltos. */
        let before: Frame | null = null, was: { v: number; label: string; kind: string } | null = null, spot: { x: number; z: number } | null = null;
        let shown: Frame | null = null, sight = '', whole = 3, viendo: Frame | null = null, tapado = false, vistos = 0, felt = 0, stun = 0, calmHit = 9, counted = false;
        /** Un golpe fuerte: todo se clava un instante, el celular vibra y el joystick también. */
        const feel = () => {
            const q = m.blow; if (q.id === felt) return; felt = q.id;
            if (m.human < 0) return;
            if (touchy) buzz(Math.round(8 + q.v * 42)); if (dev.current === 'pad') rumble(pad, q.v);
            // Apenas un acento, y solo en los más fuertes: más largo o más seguido parece que el juego se traba.
            if (q.v > 0.72 && calmHit > 4) { stun = 0.045; calmHit = 0; }
        };
        let anotado = performance.now(), cuadros = 0;
        const frame = (now: number) => {
            if (dead) return;
            raf = requestAnimationFrame(frame);
            if (now - salvado > GUARDA_CADA && !paused.current && !m.over) salva();
            cuadros++; if (now - anotado > GUARDA_CADA) { anotar({ partido: { min: Math.round((m.clock / m.whole) * 100), calidad: scene.quality, fps: Math.round((cuadros * 1000) / (now - anotado)) } }); anotado = now; cuadros = 0; }
            if (fit.cada > 1 && ++turnOf % fit.cada) return;
            // El primer cuadro puede traer una hora anterior a la del armado: para atrás no se va, o la entrada quedaba trabada.
            const real = Math.max(0, now - prev) / 1000, dt = Math.min(0.1, real); prev = now;
            poll();
            if (!paused.current && !sim.current) { tune(real); }
            if (pide.current) {
                const q = deRepe.current ?? toma.current, si = pide.current === 'graba'; pide.current = deRepe.current = null; rp = null; void gr?.g.termina(); gr?.audio?.soltar(); gr = null;
                if (si && q) { const audio = snd.pista(); try { gr = { q, t: 0, audio, g: new Grabador(q.cartel, tipoClip!, audio?.track ?? null) }; scene.cut(); whole = 3; grabado = null; } catch { audio?.soltar(); setPeli(null); } }
            }
            const va = gr ? 'video' : repe.current ? 'repe' : null; if (va !== fino) { fino = va; size(); }
            if (gr) {
                // La jugada otra vez, sin nada encima, y cada cuadro va al video.
                const { q, g, audio } = gr, vel = q.repe ? alVideo(q.repe.lenta) : 30 * 0.62, n = q.l.length - 1;
                time += dt; if (g.lista(now)) { if (!gr.t) { scene.cut(); if (!q.repe) snd.play('roar'); } gr.t += dt * vel; } const at = Math.min(n, gr.t), i = Math.floor(at), a = q.l[i], b = q.l[Math.min(n, i + 1)], v = moved(a, b) ? a : tween(a, b, at % 1);
                setFalta(Math.ceil((n + 9 - gr.t) / vel));
                if (q.repe) {
                    // La de la pausa o la que arranca sola: con la cámara elegida, los cortes donde los hubo y el marcador de ese momento.
                    if (grabado && moved(grabado, v)) scene.cut(); if (grabado?.n && a.n && a.n[0] + a.n[1] > grabado.n[0] + grabado.n[1]) snd.play('roar'); grabado = a;
                    scene.hype = 0.5; scene.goza = -1; snd.crowd(0.5); scene.vive = () => {}; scene.draw(v, { mode: 'tv', at: null, shake: 0, id: q.repe.vista === 'cerca' ? 'tv' : q.repe.vista, zoom: 1, attack: q.attack, tight: false }, [], time, dt, q.repe.vista === 'cerca'); delete (scene as Partial<Scene>).vive; g.cuadro(cv, a.n);
                } else { scene.hype = 1; snd.crowd(1); scene.draw(v, { mode: q.mode, at: q.at, hero: v.views.find((z) => z.i === q.hero), shake: 0, id: vid.current.cam, zoom: vid.current.zoom, attack: q.attack, tight: false }, [], time, dt, true); g.cuadro(cv); }
                if (gr.t > n + 9) { gr = null; stale = true; scene.cut(); whole = 3; void g.termina().then((b) => { audio?.soltar(); if (!dead) setPeli(b && { blob: b, comun: g.comun, url: URL.createObjectURL(b), nombre: `${q.cartel.juego}-${q.cartel.a.short}-${q.cartel.b.short}.${b.type === 'video/mp4' ? 'mp4' : 'webm'}`.toLowerCase().replace(/[^a-z0-9.]+/g, '-') }); }); }
                return;
            }
            if (repe.current) {
                // La repetición: la que arranca sola o la que se pidió en la pausa. El partido no da ni un paso y quieta no se redibuja.
                const q = repe.current, n = q.fin; if (!q.anda && !q.salto && !stale && now - drawn < 250) return;
                const t = q.t, i = Math.floor(t), a = q.l[i], b = q.l[Math.min(n, i + 1)], v = moved(a, b) ? a : tween(a, b, t % 1), pasa = q.anda ? dt : 0; time += pasa; stale = false; drawn = now;
                if (!viendo || q.salto || moved(viendo, v)) { scene.cut(); whole = 3; } viendo = v; q.salto = false;
                const inView = whole > 0 ? v : { ...v, views: aLaVista(v.views, v.ball, (x, y, z) => scene.project(x, y, z), (z) => z.i === v.ball.holder || !!z.gk) }; whole--;
                const grita = q.sola ? 0.55 : 0.18; scene.hype = grita; scene.goza = q.sola ? goza : -1; snd.crowd(grita);
                // De lejos se dibuja como en vivo, pero el pasto y las camisetas ya se gastaron una vez: acá no se vuelven a ensuciar.
                scene.vive = () => {}; scene.draw(inView, { mode: 'tv', at: null, shake: 0, id: q.vista === 'cerca' ? 'tv' : q.vista, zoom: 1, attack: m.att(q.sola && goza >= 0 ? (goza as Side) : mira()), tight: false }, [], time, pasa, q.cerca); delete (scene as Partial<Scene>).vive;
                q.pasa(dt); if (q.clave !== undefined && t < q.clave && q.t >= q.clave) snd.play('roar');
                // Nadie la tocó: al final sigue el partido.
                if (q.lista) { repe.current = null; salta.current = true; setVuelta(null); setMenu('none'); paused.current = false; } return;
            }
            if (viendo) { viendo = null; scene.cut(); whole = 3; stale = true; }
            if (sim.current && !m.over) {
                // Lo que falta, sin mirarlo: las dos partes las juega la computadora.
                m.human = -1; m.opt.human = -1; m.opt.coach = undefined; m.opt.mio = undefined; m.ctl = -1; rp = null; const end = performance.now() + 40;
                for (let n = 0; n < 4000 && !m.over && performance.now() < end; n++) { if (m.phase === 'half') m.resume(); m.step(IDLE); }
                seen = m.replay; wait = -1; clip = null; rec.length = 0; guarda?.borra(); if (m.over) { sim.current = false; setSimming(false); } else return; // sin dibujar: es más rápido
            } else if (!paused.current && entrando.current >= 0) {
                // Primero la entrada. El partido espera: arranca cuando termina o cuando la salteás.
                time += dt; if (entrando.current < 0.5) skip.current = false; if (corta(entrando.current, entrando.current + dt)) scene.cut(); entrando.current += dt; acc = 0;
                if (skip.current || entrando.current >= DURA) { entrando.current = -1; setEntra(false); scene.cut(); }
                skip.current = false;
            } else if (!paused.current) {
                time += dt;
                if (rp) {
                    rp.t += dt * 30 * 0.62;
                    if (skip.current || rp.t >= rp.l.length - 1) rp = null;
                } else {
                    pace += (speed() - pace) * Math.min(1, dt * 14);
                    const tope = 6 * ritmo.current; calmHit += dt; acc += dt * pace * ritmo.current * (stun > 0 ? 0.3 : 1); stun -= dt; teachNow(dt); if (!paused.current) { restNow(); if (uno) loSaca(); }
                    // Si salió lesionado, cambiado o con roja, lo que falta se juega solo.
                    if (uno && !m.over && !rp) { const u = m.bodies.find((b) => b.p.id === uno); sinEl = u && u.out < 1e8 ? 0 : sinEl + dt; if (sinEl > 3.5) { sinEl = 0; sim.current = cut.current = true; setSimming(true); } }
                    for (let n = 0; acc >= DT && n < tope; n++) {
                        if (acc < DT * 2 || n === tope - 1) { before = cuadro(); was = m.meter && { v: m.meter.v, label: m.meter.label, kind: m.meter.kind }; spot = m.mark && { x: m.mark.x, z: m.mark.z }; }
                        acc -= DT; if (dirige === undefined) read(); m.step(dirige === undefined ? input : IDLE); step++; if (!practice) { juez.step(m); relator.step(m, DT); } if (practica) repite(); else if (guide) learn();
                        for (const x of m.sfx) { snd.play(x, x === 'hit' ? m.blow.v : undefined); if (touchy && m.human >= 0 && x === 'roar') buzz(60); }
                        feel();
                        // Cómo te fue queda anotado una vez, al terminar: con eso arranca el próximo.
                        if (m.over && !counted) { counted = true; if (tuned && m.human >= 0) { const me = m.human as Side; keepResult(sport, difficulty, m.score[me] - m.score[me ? 0 : 1]); keepLean(sport, difficulty, home.tactics.formation === 'seven' ? 'seven' : sport, m.score[me] - m.score[me ? 0 : 1]); } }
                        if (step % 2 === 0) { const q = cuadro(); if (guarda) q.n = [m.score[0], m.score[1]]; rec.push(q); if (rec.length > 110) rec.shift(); if (m.phase !== 'half' && !m.over) guarda?.mete(q); }
                        // La jugada se guarda apenas termina y se repite después del festejo.
                        if (m.replay !== seen) { seen = m.replay; wait = 3.7; }
                        if (salta.current) { salta.current = false; clip = null; wait = -1; for (let i = 0; i < 400 && m.phase === 'dead' && m.fiesta; i++) m.step(IDLE); break; }
                        if (wait > 0) {
                            wait -= DT;
                            if (wait <= 2.8 && !clip && rec.length > 60) {
                                clip = rec.slice(-96); const q = autorDe(m); goza = q?.side ?? -1;
                                toma.current = { l: clip, mode: m.cam, at: m.camAt && { ...m.camAt }, hero: m.fiesta?.i ?? -1, attack: m.att(mira()), cartel: { ...clubes(m, home, away, kits), quien: q?.name ?? '', que: q ? `${tr(q.kind)} · ${q.min}′` : '' }, ...(guarda?.alcanza && { larga: guarda.copia(DEL_VIDEO), van: guarda.van }) }; setJugada(true);
                            }
                            // Apenas pasa el festejo, los últimos quince segundos con los controles a mano. Con un toque arranca antes. El primer segundo y medio no cuenta: ahí todavía se está apretando el botón del try.
                            if (guarda?.alcanza && clip && ritmo.current <= 1 && !tablero.current && (wait <= 0 || (skip.current && wait < 2.2))) {
                                const va = Math.round((3.7 - wait) * 30), menos = Math.max(0, va - SOLA.despues), l = guarda.todo(SOLA.antes + SOLA.despues, menos), q = new Repe(l, l.length - 1 - Math.min(va, SOLA.despues)); if (toma.current) toma.current.larga = guarda.copia(DEL_VIDEO, menos);
                                clip = null; wait = -1; repe.current = q; setVuelta(q); setMenu('repe'); paused.current = true; break;
                            }
                            // Sin nada guardado (las prácticas) o mirando la pizarra, el que no lo quiere ver lo saltea entero.
                            if (skip.current && clip && wait < 2.8 && (!guarda?.alcanza || ritmo.current > 1 || tablero.current)) { clip = null; wait = -1; for (let i = 0; i < 400 && m.phase === 'dead' && m.fiesta; i++) m.step(IDLE); break; }
                            // Apurado o mirando la pizarra, no se frena para repetir.
                            if (wait <= 0 && clip && (ritmo.current > 1 || tablero.current)) clip = null;
                            if (wait <= 0 && clip) { rp = { l: clip, t: 0 }; clip = null; skip.current = false; break; }
                        }
                    }
                    if (acc > DT * tope) acc = 0;
                    if (dirige !== undefined && now - vistos > 1000) { vistos = now; setCansados(m.over ? 0 : m.advice(dirige).length); }
                }
                skip.current = false;
            }
            // En pausa la imagen no cambia: se redibuja cada tanto, por si llegó un cuerpo o cambiaste la cámara. Detrás de la presentación, eso le deja el equipo a las fotos.
            if (paused.current && !stale && now - drawn < 250) return;
            stale = false; drawn = now;
            // Festeja la hinchada del que anotó, en vivo y en la repetición.
            const vivo = m as Extra, pk = vivo.placeKick, anoto = m.scores.at(-1)?.team ?? -1, ataca = vivo.poss === 1 ? 1 : 0, late = pulso({
                fiesta: m.cam === 'joy' || (!!rp && goza >= 0) || m.notice?.text === 'Try' || m.notice?.text === 'Gol', goza: rp ? goza : anoto, dif: m.score[0] - m.score[1], minuto: m.over ? 0 : (m.clock / m.whole) * 80, tantos: m.scores.length,
                avance: m.phase === 'play' ? (m.ball.x * m.att(ataca)) / campo : 0, ataca, patea: !rp && pk && pk.stage < 3 ? { team: pk.team, vale: pk.kind === 'conv' ? 2 : 3 } : null,
            }, paused.current ? 0 : dt);
            scene.hype += (late.hype - scene.hype) * Math.min(1, dt * 3);
            snd.crowd(late.voz, derby);
            scene.goza = rp ? goza : m.fiesta || /^(Try|Try penal|Gol)$/.test(m.notice?.text ?? '') ? m.scores.at(-1)?.team ?? -1 : -1;
            if (entrando.current >= 0) { const q = entrada(entrando.current, snap(m), sport === 'rugby' ? 36 : 29, cv.clientWidth / Math.max(1, cv.clientHeight)); scene.draw(q.frame, { mode: 'tv', at: null, shake: 0, id: 'tv', zoom: 1, attack: 1, tight: false, fly: q.fly }, [], time, paused.current ? 0 : dt, true); return; }
            const live = cuadro(), k = Math.min(1, acc / DT), mix = (a: number, b: number) => a + (b - a) * k;
            const view = rp ? tween(rp.l[Math.floor(rp.t)], rp.l[Math.min(rp.l.length - 1, Math.floor(rp.t) + 1)], rp.t % 1) : before && !moved(before, live) ? tween(before, live, k) : live;
            const marks: { x: number; y?: number; z: number; r: number; c: string; w?: number }[] = [];
            // Defendiendo, un aro chico y blanco en el que tomás si tocás «Cambiar».
            { const n = (m as Extra).relevo ?? -1, r = !rp && m.phase === 'play' && (m as Extra).poss !== m.human && n >= 0 && n !== m.ctl ? view.views.find((q) => q.i === n) : undefined; if (r) marks.push({ x: r.x, z: r.z, r: 0.45, c: '#dfe8e2' }); }
            { const u = !rp && m.human < 0 && !m.over ? yo() : null, at = u && (view.views.find((q) => q.i === u.i) ?? u); if (at) marks.push({ x: at.x, z: at.z, r: 0.75, c: '#ffe14d' }); }
            if (!rp && m.human >= 0 && !m.over && m.phase !== 'place') {
                const u = m.bodies[m.ctl];
                const at = view.views.find((q) => q.i === m.ctl) ?? u; if (u && u.out <= 0) marks.push({ x: at.x, z: at.z, r: 0.75, c: '#ffe14d' });
                if (m.mark) {
                    const near = spot && Math.hypot(m.mark.x - spot.x, m.mark.z - spot.z) < 3 ? spot : m.mark, mark = { ...m.mark, x: mix(near.x, m.mark.x), z: mix(near.z, m.mark.z) };
                    // Apuntando una patada, el lugar se marca también en alto: de lejos el aro del piso no se ve.
                    const load = m.sport === 'rugby' && m.meter?.kind === 'power' && m.mark.y === undefined;
                    marks.push({ ...mark, r: mark.r * (load ? 1.4 : 1), c: load ? '#ffe14d' : '#ffffff' }); if (load) marks.push({ ...mark, y: 2.4, r: 1, c: '#ffe14d' });
                }
                const t = (m as Extra).target; if (t) marks.push({ ...t, r: 0.36, c: '#ff2d1a' });
            }
            // A los palos, el aro de la mira: más grande y más grueso cuanto más lejos, para que se vea igual.
            if (!rp && m.meter?.reloj && m.mark) { const far = m.meter.reloj.far; marks.push({ ...m.mark, r: 0.45 + far * 0.013, w: 0.03 + far * 0.0028, c: '#ffe14d' }); }
            // Cuando se rearma el juego en otro lado, un fundido corto: si no, parece que la pelota apareció ahí.
            const jump = !!shown && moved(shown, view), sightNow = `${!!rp}${m.cam}${vid.current.cam}${m.att(mira())}`;
            if (jump || sightNow !== sight) { sight = sightNow; whole = 3; }
            // Con la pizarra a la vista, la cancha en 3D no se dibuja. Al volver, la cámara va directo a su lugar.
            if (tapado && !tablero.current) { scene.cut(); whole = 3; } tapado = tablero.current;
            if (jump && !tapado) { scene.cut(); canvas.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' }); }
            shown = view;
            // Apuntando una patada, la cámara se aleja hasta que entra el lugar donde cae.
            const boot = m.sport === 'rugby' && !rp && m.human >= 0 && (m as Extra).poss === m.human && m.mark && m.mark.y === undefined && (m.meter?.kind === 'power' || m.phase === 'restart' || m.phase === 'touch') ? (m.phase === 'restart' && (m as Extra).longest) || { x: m.mark.x, z: m.mark.z } : null;
            // Los que no entran en la imagen no se arman. Cuando la cámara cambia de golpe van todos, hasta que se sepa a quién se ve.
            const holder = view.ball.holder, inView = whole > 0 ? view : { ...view, views: aLaVista(view.views, view.ball, (x, y, z) => scene.project(x, y, z), (v) => v.i === holder || v.i === m.ctl || v.i === yo()?.i || !!v.gk) }; whole--;
            if (tapado) { if (board.current) dibujarPizarra(board.current, m, kits, dirige); }
            else scene.draw(inView, { aim: boot, mode: m.cam, at: m.camAt, hero: m.fiesta ? view.views.find((v) => v.i === m.fiesta!.i) : undefined, shake: still ? 0 : m.shake, blow: m.blow, id: vid.current.cam, zoom: vid.current.zoom, attack: m.att(mira()), tight: m.phase === 'ruck' && (sport !== 'rugby' || (m as Extra).poss !== m.human), duel: (m as Extra).duel?.team, me: m.ctl < 0 ? yo()?.i ?? -1 : m.ctl, solo: !!m.opt.mio, defend: m.human >= 0 && (m as Extra).poss !== m.human }, marks, time, paused.current ? 0 : dt, !!rp);
            if (++tick % 3 === 0 && radar.current) drawRadar(radar.current, m, A, B, scene.fwd);
            const w = m.ctl >= 0 ? m.bodies[m.ctl] : yo();
            if (w && stEl.current) stEl.current.style.transform = `scaleX(${w.st.toFixed(3)})`;
            const bar = m.meter && was && was.kind === m.meter.kind && was.label === m.meter.label && Math.abs(was.v - m.meter.v) < 0.3 ? mix(was.v, m.meter.v) : m.meter?.v ?? 0;
            if (meterEl.current && m.meter) { const v = `${(bar * 100).toFixed(1)}%`; if (m.meter.kind === 'reloj') meterEl.current.setAttribute('transform', `rotate(${grados(bar)} 60 62)`); else if (meterEl.current.tagName === 'I') meterEl.current.style.left = v; else meterEl.current.style.width = v; }
            // La flecha del viento, como se ve desde la cámara: para arriba es para el fondo.
            if (vientoEl.current) { const [fx, fz] = scene.fwd, { x, z } = m.wind; vientoEl.current.style.rotate = `${Math.round((Math.atan2(z * fx - x * fz, x * fx + z * fz) * 180) / Math.PI)}deg`; }
            // La barra del ruck, el maul y el scrum va arriba de la montonera, no en un rincón.
            const box = meterBox.current, pile = (m as Extra).ruck ?? (m as Extra).maul ?? (m.phase === 'scrum' ? m.camAt : null);
            if (box) { const at = pile && ['ruck', 'maul', 'scrum'].includes(m.phase) ? scene.project(pile.x, 2.7, pile.z) : null; if (at) { box.style.left = `${Math.min(0.72, Math.max(0.28, at[0])) * 100}%`; box.style.top = `${Math.min(0.6, Math.max(0.2, at[1])) * 100}%`; } else if (box.style.left) { box.style.left = ''; box.style.top = ''; } }
            const load = String(m.meter?.kind === 'power' ? bar : 0);
            const high = m.meter?.key === 'a';
            passEl.current?.style.setProperty('--p', high ? load : '0'); kickEl.current?.style.setProperty('--p', input.d.down || high ? '0' : load); altEl.current?.style.setProperty('--p', input.d.down ? load : '0');
            altEl.current?.style.setProperty('--lo', String(input.d.down ? m.meter?.lo ?? 0 : 0)); altEl.current?.style.setProperty('--hi', String(input.d.down ? m.meter?.hi ?? 0 : 0));
            if (now - lastHud > 50) {
                lastHud = now;
                if (props.mio && !rp && !m.over) califica(m);
                const [clock, period] = clockOf(m), u = w, labels = labelsOf(m), z = lateral(), [fx, fz] = scene.fwd;
                if (clockEl.current && clockEl.current.textContent !== clock) clockEl.current.textContent = clock;
                // Con el tiempo cumplido, el reloj va en rojo: queda la última jugada.
                const up = String(timeUp(m)); if (clockEl.current && clockEl.current.parentElement!.dataset.up !== up) clockEl.current.parentElement!.dataset.up = up;
                const deg = (q: number) => Math.round((Math.atan2(-fz * q, fx * q) * 180) / Math.PI);
                const mio = m.phase === 'ruck' && (m as Extra).poss === m.human && !(dev.current === 'touch' && vid.current.pass === 'stick'); // en tu ruck ya se puede pedir el lado
                const arrows: Hud['arrows'] = m.sport === 'rugby' && (mio || labels[0] === 'Pase' || labels[0] === 'Anular' || labels[0] === 'Maul') && !m.choices ? [deg(-z), deg(z)] : null, sd = arrows ? (m as Extra).sides ?? [true, true] : [true, true], can: Hud['can'] = z > 0 ? [sd[0], sd[1]] : [sd[1], sd[0]];
                const a = (m as Extra).adv, adv: Hud['adv'] = a ? { team: a.team, what: `${a.kind === 'penal' ? 'Penal' : 'Scrum'}: ${a.why}` } : null, q = seriesOf(m), series: Hud['series'] = q && { goals: [...q.goals], taken: [...q.taken] };
                const outs = outsOf(m), llamar = dev.current === 'touch' && (m as Extra).pideDibujada ? 'Jugada' : ''; // solo si dibujó una, y solo mientras la puede pedir
                // React solo se entera cuando cambia algo que se lee.
                const sig = [m.score, period, m.notice?.id, m.meter && [m.meter.kind, m.meter.label, m.meter.alert, m.meter.left, m.meter.men, m.meter.lo?.toFixed(2), m.meter.hi?.toFixed(2)], m.choices?.map((c) => c.id + c.label), labels, momento(), (m as Extra).bump, llamar, u?.i, m.phase, !!rp, m.over, !!m.fiesta, relator.linea?.id, (m as Extra).asking, arrows, can, (m as Extra).cooling, (m as Extra).espera, adv?.team, adv?.what, series?.goals, series?.taken, goalieOf(m), u && m.dorsal(u), JSON.stringify(outs)].join('|');
                if (sig !== hudSig) { hudSig = sig;
                if (m.notice && m.notice.id !== told.current.id) told.current = { id: m.notice.id, why: WHY[sport][m.notice.text] && human >= 0 && !seriesOf(m) && firstTime(sport, m.notice.text) ? reason(sport, m.notice) : '' };
                setHud({ sig, score: [...m.score], period, notice: m.notice, meter: m.meter ? { ...m.meter } : null, wind: sport === 'rugby' ? Math.round(Math.hypot(m.wind.x, m.wind.z) * 3.6) : 0, choices: m.choices, labels, bump: llamar || ((m as Extra).bump ?? ''), arrows, can, cooling: (m as Extra).cooling, espera: !!(m as Extra).espera, who: u ? { n: String(m.dorsal(u)), name: nameOf(u.p), st: u.st } : null, phase: m.phase, en: momento(), replay: !!rp, relato: vid.current.relato && !rp ? relator.linea : null, autor: autorDe(m), over: m.over && !rp, asking: (m as Extra).asking ?? '', adv, series, goalie: goalieOf(m), outs, why: told.current.why }); }
            }
        };
        raf = requestAnimationFrame(frame);

        const kd = (e: KeyboardEvent) => {
            const teclas = mapaDe(sport, misTeclas(sport)), k = teclas[e.code];
            if (e.code === 'Escape' || (e.code === 'KeyP' && !k)) { escape.current(); return; }
            // La barra sobre un botón marcado con el teclado es de ese botón.
            if ((e.code === 'Space' || e.code === 'Enter') && (e.target as HTMLElement)?.closest?.('button')?.matches(':focus-visible')) return;
            if (paused.current || e.repeat && k) { if (!paused.current) e.preventDefault(); return; }
            if (k === 'cam') { nextCam(); return; }
            if (k === 'arq') { if (goalieOf(m)) (m as Extra).swapKeeper!(m.human as Side); return; }
            if (!k) return;
            if ((e.target as HTMLElement)?.closest?.('input, select, textarea')) return;
            // Con un panel a la vista, la barra y las flechas son del panel.
            if (cv.parentElement?.querySelector('[data-panel]')) return;
            e.preventDefault(); snd.start(); using('keys'); keys.current.add(k); if (k === 'run') skip.current = true; if (k.length < 3 && !'udlr'.includes(k)) { tapped.current.add(k); skip.current = true; }
        };
        const ku = (e: KeyboardEvent) => { const k = mapaDe(sport, misTeclas(sport))[e.code]; if (k) keys.current.delete(k); };
        const blur = () => { keys.current.clear(); touch.current.clear(); tapped.current.clear(); fingers.current.clear(); origin.current.id = -1; stick.current = { x: 0, y: 0, on: false }; };
        const hide = () => { if (document.hidden) { blur(); salva(); setMenu((v) => (v === 'none' ? 'pause' : v)); } };
        // El teléfono puede soltar la cancha, por memoria o al volver de otra aplicación: se arma de nuevo donde iba, en pausa.
        const otra = () => { if (document.hidden) return; document.removeEventListener('visibilitychange', otra); if (dead) return; if (props.desde.n >= 4) { setError(true); return; } props.onCorte(entero ? saca() : undefined, cut.current); };
        const seCorta = (e: Event) => { e.preventDefault(); if (dead) return; perdio3d(); salva(); cancelAnimationFrame(raf); if (document.hidden) document.addEventListener('visibilitychange', otra); else otra(); };
        cv.addEventListener('webglcontextlost', seCorta);
        addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('blur', blur); document.addEventListener('visibilitychange', hide);
        return () => {
            anotar({ partido: undefined }); cv.removeEventListener('webglcontextlost', seCorta); document.removeEventListener('visibilitychange', otra);
            const nivel = vid.current.quality === 'auto' ? fit.proximo() : null; if (nivel) storeRitmo(nivel);
            dead = true; void gr?.g.termina(); cancelAnimationFrame(raf); ro.disconnect(); snd.stop(); match.current = null; sound.current = null;
            // El navegador guarda pocos lienzos 3D: si no se sueltan, al rato de jugar se queda sin lugar y apaga los viejos cuando quiere.
            if (!cv.isConnected) scene.dispose();
            removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', blur); document.removeEventListener('visibilitychange', hide);
        };
    };
    useEffect(() => {
        // Armar la cancha traba la pantalla un rato: primero se ve la pantalla nueva y después se arma, con los programas de dibujo ya compilados.
        let alive = true, undo: (() => void) | undefined;
        // Queda anotado en qué paso está: si el teléfono cierra la página acá, el registro lo dice.
        void Promise.all([quieto(), Promise.race([prepara(), new Promise((k) => setTimeout(k, 2500))])]).then(() => { if (!alive) return; anotar({ fase: 'Armando el partido' }); undo = arm(); requestAnimationFrame(() => requestAnimationFrame(() => anotar({ fase: undefined }))); });
        return () => { alive = false; undo?.(); };
        // El partido se arma una sola vez: la pantalla se monta de nuevo por cada partido.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    /* ---------- táctil ---------- */
    /** Dibuja el stick donde está el dedo. En reposo vuelve a su lugar y queda como guía. */
    const place = (dx = 0, dy = 0) => {
        const b = baseEl.current, o = origin.current; if (!b || !knobEl.current) return;
        const on = o.id >= 0, free = on && vid.current.stick === 'libre'; b.dataset.on = String(on); b.style.translate = free ? 'none' : ''; b.style.right = free ? 'auto' : ''; b.style.left = free ? `${o.x}px` : ''; b.style.top = free ? `${o.y}px` : ''; b.style.bottom = free ? 'auto' : '';
        knobEl.current.style.transform = `translate(${dx * 50}px, ${dy * 50}px)`;
    };
    const passing = sport === 'rugby' && !!hud?.arrows;
    const sdown = (e: RPE) => { if (e.pointerType === 'mouse') { using('keys'); return; } sound.current?.start(); using('touch'); skip.current = true; if (passing && video.pass === 'gatillos' && nearest(e, 8)) return; const r = baseEl.current?.getBoundingClientRect();
        // Fijo: el centro es el del círculo dibujado, no el del dedo.
        // El último dedo manda: si del anterior nunca llegó el aviso de que se levantó, la palanca no queda trabada.
        origin.current = { ...(video.stick === 'fijo' && r ? spotOf({ clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }) : spotOf(e)), id: e.pointerId }; e.currentTarget.setPointerCapture(e.pointerId); place(); smove(e); };
    const smove = (e: RPE) => {
        const o = origin.current; if (o.id !== e.pointerId) return;
        const at = spotOf(e); let dx = (at.x - o.x) / 52, dy = (at.y - o.y) / 52; const q = Math.hypot(dx, dy);
        // Si el dedo se pasa del borde, la base lo sigue: para volver no hay que desandar.
        if (q > 1) { dx /= q; dy /= q; if (q > 1.25 && video.stick === 'libre') { o.x = Math.max(44, at.x - dx * 65); o.y = at.y - dy * 65; } }
        stick.current = { x: q < 0.14 ? 0 : dx, y: q < 0.14 ? 0 : dy, on: true }; place(dx, dy);
    };
    const suelta = () => { origin.current.id = -1; stick.current = { x: 0, y: 0, on: false }; place(); };
    const sup = (e: { pointerId: number }) => { if (origin.current.id === e.pointerId) suelta(); }, libre = useRef(suelta), alza = useRef(sup);
    useEffect(() => { libre.current = suelta; alza.current = sup; });
    // Hay celulares que no avisan que el dedo se levantó: si ya no queda ninguno sobre la palanca, se suelta sola.
    useEffect(() => {
        const mira = (e: TouchEvent) => { if (origin.current.id >= 0 && ![...e.touches].some((t) => padEl.current?.contains(t.target as Node))) libre.current(); }, up = (e: PointerEvent) => alza.current(e);
        addEventListener('touchend', mira, true); addEventListener('touchcancel', mira, true); addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
        return () => { removeEventListener('touchend', mira, true); removeEventListener('touchcancel', mira, true); removeEventListener('pointerup', up, true); removeEventListener('pointercancel', up, true); };
    }, []);
    // Al abrirse el ruck los pases aparecen donde estaba 'Sumar gente': los toques que venían de antes no cuentan.
    const ruckAt = useRef(0), /** El último toque de «Sumar gente», y hasta cuándo no se escucha al que sigue tocando. */ sumo = useRef(-9999), mudo = useRef(0), inRuck = hud?.phase === 'ruck' || hud?.phase === 'maul';
    useEffect(() => { if (inRuck) return () => { const t = performance.now(); ruckAt.current = t; mudo.current = t - sumo.current < 600 ? t + 350 : 0; }; }, [inRuck]);
    const hold = (k: string, el: HTMLElement, e: RPE) => {
        e.preventDefault(); sound.current?.start(); skip.current = true;
        if (inRuck && k === 'a') sumo.current = performance.now();
        // El que venía sumando gente sigue tocando un ratito: ningún botón de los que acaban de aparecer le hace caso.
        else if (e.pointerType !== 'mouse' && passing && !inRuck) {
            const t = performance.now(), va = t - ruckAt.current; if (t < mudo.current) { if (va < 900) mudo.current = Math.max(mudo.current, t + 300); return; }
            if ((k === 'pl' || k === 'pr') && va < 220) return;
        }
        // Con un solo botón, el lado queda fijo al apretar: después se puede mover el stick.
        if (k === 'a' && passing && video.pass === 'stick' && Math.abs(stick.current.x) > 0.3) k = stick.current.x < 0 ? 'pl' : 'pr';
        swipe.current = passing && video.pass === 'paleta' && (k === 'pl' || k === 'pr') ? { ...spotOf(e), id: e.pointerId, k, t: performance.now() } : null;
        if (e.pointerType !== 'mouse') { using('touch'); buzz(8); }
        if (sport === 'rugby' && e.pointerType !== 'mouse' && (k === 'b' || k === 'x2')) aimAt.current = { ...spotOf(e), id: e.pointerId, k, dx: 0, dy: 0 };
        touch.current.add(k); tapped.current.add(k); fingers.current.set(e.pointerId, { k, el }); el.dataset.on = '';
        e.currentTarget.setPointerCapture(e.pointerId);
    };
    /** Errarle por un poco también es apretarlo: el dedo cuenta para el botón más cercano. */
    const nearest = (e: RPE, reach: number): boolean => {
        let best: HTMLElement | null = null, gap = reach;
        for (const el of btnsEl.current?.parentElement?.querySelectorAll<HTMLElement>('button[data-k]') ?? []) {
            const r = el.getBoundingClientRect(), dx = Math.max(0, Math.abs(e.clientX - r.left - r.width / 2) - r.width / 2), dy = Math.max(0, Math.abs(e.clientY - r.top - r.height / 2) - r.height / 2);
            const square = el.dataset.square !== undefined, d = square ? Math.hypot(dx, dy) : Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) - r.width / 2;
            if (d < gap) { gap = d; best = el; }
        }
        if (best && best.dataset.ghost === undefined) hold(best.dataset.k!, best, e);
        return !!best;
    };
    const grab = (e: RPE) => { nearest(e, NEAR); };
    /** Sobre la paleta también se desliza. Manda la mitad tocada, salvo un gesto claro: 28 píxeles, de costado y al empezar. Después el lado queda fijo. */
    const slide = (e: RPE) => {
        const g = aimAt.current; if (g && g.id === e.pointerId) { const p = spotOf(e); g.dx = p.x - g.x; g.dy = p.y - g.y; return; }
        const w = swipe.current; if (!w || w.id !== e.pointerId) return;
        const at = spotOf(e), dx = at.x - w.x; if (Math.abs(dx) < 28 || Math.abs(dx) < Math.abs(at.y - w.y) || performance.now() - w.t > 220) return;
        const k = dx < 0 ? 'pl' : 'pr', el = btnsEl.current?.querySelector<HTMLElement>(`[data-k="${k}"]`); swipe.current = null;
        if (k === w.k || !el) return;
        const f = fingers.current.get(e.pointerId); if (!f) return;
        delete (f.el as HTMLElement).dataset.on; touch.current.delete(w.k); tapped.current.delete(w.k);
        touch.current.add(k); fingers.current.set(e.pointerId, { k, el }); el.dataset.on = '';
    };
    const press = (k: Key) => ({
        'data-k': k,
        onPointerDown: (e: RPE) => hold(k, e.currentTarget as HTMLElement, e), onPointerMove: slide,
        // Enter sobre el botón o el doble toque del lector de pantalla: llega un click sin puntero.
        onClick: (e: { detail: number }) => { if (e.detail === 0) tapped.current.add(k); },
        onContextMenu: (e: { preventDefault(): void }) => e.preventDefault(),
    });

    // El dedo se escucha en toda la ventana: si el botón desaparece apretado (empezó el ruck), igual se suelta.
    useEffect(() => {
        const up = (e: PointerEvent) => lift(e.pointerId);
        addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
        return () => { removeEventListener('pointerup', up, true); removeEventListener('pointercancel', up, true); };
    }, [lift]);
    useEffect(() => { for (const [id, f] of [...fingers.current]) if (!f.el.isConnected) lift(id); });

    const elGesto = GESTOS[sport].find((q) => q.id === gesto);
    const finish = useCallback(() => {
        const m = match.current!; cerrado.current = true; if (donde) void borrar(donde);
        onEnd({ score: [...m.score], scores: m.scores, stats: m.stats, winner: m.winner(), players: [m.teams[0].players, m.teams[1].players], injured: [...m.injured], bans: Object.fromEntries(m.bans), mins: m.minutes(), planilla: m.planilla, notas: m.notas(), enseguida: m.enseguida, cut: cut.current });
    }, [onEnd, donde]);

    const closeHelp = () => { try { localStorage.setItem(helpKey(sport), '1'); } catch { /* se vuelve a mostrar */ } sound.current?.start(); setMenu(first ? 'none' : 'pause'); setFirst(false); setTable(false); };
    const begin = (turn: boolean) => { try { localStorage.setItem(TURN, turn ? '1' : '0'); } catch { /* se vuelve a preguntar */ } if (turn) void goFull(); closeHelp(); };
    const [full, setFull] = useState(false);
    useEffect(() => { const f = () => setFull(!!document.fullscreenElement); document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f); }, []);
    const canFull = document.fullscreenEnabled;
    const toggleFull = () => { if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); else void goFull(); };
    // Quien ya eligió jugar acostado no lo vuelve a pedir. Al salir del partido, los menús vuelven a como estaban.
    useEffect(() => {
        if (turns() === '1' && matchMedia('(pointer: coarse)').matches && !document.fullscreenElement && document.fullscreenEnabled) void goFull();
        return () => { if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); };
    }, []);

    /** Escape, Start y Atrás: vuelven un paso, o pausan. */
    const over = !!hud?.over;
    const lateRef = useRef(onLate); useEffect(() => { lateRef.current = onLate; });
    const lateOf = (q: Match): Late => ({ score: [...q.score], first: (q as Extra).first ?? -1, held: (q as Extra).held ?? 0 });
    useEffect(() => { if (over && match.current) lateRef.current?.(lateOf(match.current)); }, [over]);
    const closeTip = () => { setTip(null); setMenu('none'); sound.current?.start(); };
    const goBack = () => { if (menu === 'clip') cierraClip(); else if (menu === 'repe') cierraRepe(); else if (menu === 'lugar' || menu === 'teclas') setMenu('video'); else if (menu === 'help') closeHelp(); else if (menu === 'tip') closeTip(); else if (menu === 'relevos') setMenu('none'); else if (menu === 'subs') trasCambios(); else if (menu === 'none') setMenu('pause'); else setMenu(menu === 'pause' || match.current?.phase === 'half' ? 'none' : 'pause'); };
    const grabar = (from: Menu) => { vuelve.current = from; setPeli('graba'); setMenu('clip'); pide.current = 'graba'; sound.current?.start(); };
    /** La repetición, a video: lo que se está viendo, con la velocidad y la cámara elegidas. */
    /** El video de la jugada: el try con sus quince segundos o, desde la pausa, lo último que se jugó. */
    const grabarJugada = (from: Menu) => {
        const t = toma.current, c = cinta.current, x = match.current; if (!x) return; const nuevo = from === 'pause' && !!c?.alcanza && c.van - (t?.van ?? -FRESCA) >= FRESCA, l = nuevo ? c.todo(DEL_VIDEO) : t?.larga?.();
        if (l) deRepe.current = { l, mode: 'tv', at: null, hero: -1, attack: nuevo ? x.att((x.human < 0 ? dirige ?? 0 : x.human) as Side) : t!.attack, repe: { lenta: false, vista: 'tv' }, cartel: nuevo ? { ...clubes(x, home, away, kits), quien: '', que: `${tr(home.name)} – ${tr(away.name)}` } : t!.cartel };
        grabar(from);
    };
    const grabarRepe = () => { const q = repe.current, x = match.current; if (!q || !x) return; const l = q.resto; q.anda = false; deRepe.current = { l, mode: 'tv', at: null, hero: -1, attack: x.att((x.human < 0 ? dirige ?? 0 : x.human) as Side), repe: { lenta: q.lenta, vista: q.vista }, cartel: q.sola && toma.current ? toma.current.cartel : { ...clubes(x, home, away, kits), quien: '', que: `${tr(home.name)} – ${tr(away.name)}` } }; grabar('repe'); };
    const cierraClip = () => { if (peli === 'graba') pide.current = 'corta'; if (repe.current) repe.current.salto = true; setPeli(null); setMenu(vuelve.current); };
    const verRepe = () => { if (!cinta.current?.alcanza) return; const q = new Repe(cinta.current.todo()); repe.current = q; setVuelta(q); setMenu('repe'); };
    const cierraRepe = () => { const sola = !!repe.current?.sola; salta.current = sola; repe.current = null; setVuelta(null); setMenu(sola ? 'none' : 'pause'); };
    const conClip = jugada && !!tipoClip && !practice;
    /** Las puntuaciones, encima del resultado del entretiempo o del final. */
    const [puntos, setPuntos] = useState(false), verPuntos = puntos && !!hud && (hud.phase === 'half' || !!hud.over) && menu === 'none';
    const botonPuntos = <button type="button" className={s.conDibujo} onClick={() => setPuntos(true)}><Pelota sport={sport} />Puntuaciones</button>;
    const kickoff = () => setMenu(first ? 'help' : 'none');
    useEffect(() => { escape.current = () => { if (verPuntos) setPuntos(false); else if (menu === 'lineup') kickoff(); else if (!over || menu === 'clip') goBack(); }; });
    useBack(() => { if (error) onQuit(); else if (menu === 'clip') cierraClip(); else if (verPuntos) setPuntos(false); else if (over) finish(); else if (menu === 'lineup') kickoff(); else goBack(); });

    /** Cierra la pausa y deja que lo que queda lo juegue la computadora. */
    const rest = () => { sim.current = cut.current = true; setSimming(true); setMenu('none'); };
    const conBanco = dirige !== undefined && menu === 'none' && !entra && !simming && !over && !!hud && !hud.replay && hud.phase !== 'half', verPizarra = pizarra && dirige !== undefined && !entra && !over && menu !== 'clip' && menu !== 'repe' && menu !== 'lineup';
    useEffect(() => { ritmo.current = marcha; tablero.current = verPizarra; });
    /** Una orden desde el banco: vale para este partido y no toca la táctica guardada. */
    const manda = (t: typeof orden) => { setOrden(t); const q = match.current; if (q && dirige !== undefined) q.teams[dirige].tactics = { ...t }; };
    const trasCambios = () => setMenu(match.current?.phase === 'half' || dirige !== undefined ? 'none' : 'pause');
    const m = match.current, shut = simming || menu !== 'none' || hud?.phase === 'half' || over;
    /** Dónde puso cada botón, en este momento del partido. */
    const mov = (k: string) => (coarse && hud ? estiloDe(video.mano, gripOf(sport, hud), k) : undefined);
    const marca = laMarca(), boton = (k: Key, pie?: Pie): string => (device === 'touch' ? '' : device === 'keys' ? laTecla(sport, k) : nombreDe(hud?.en ?? (sport === 'rugby' ? 'uno' : 'bocha'), k, marca, pie));
    /** La finta va para los costados de la cancha y el choque, a lo largo: en qué sentido queda cada uno depende de la cámara. */
    const cruza = !!hud?.arrows && Math.abs(Math.cos((hud.arrows[1] * Math.PI) / 180)) > 0.7, giro = (k: 'c' | 'x3') => (device === 'pad' && /^(Finta|Regate)/.test(hud?.labels[2] ?? '') && sport === 'rugby' ? `RS ${cruza === (k === 'c') ? '↔' : '↕'}` : boton(k));
    const [loc, vis] = kits;
    const estilo = marcadorDe(insignia, props.torneo ?? 'suelto', props.title);
    const vars = { '--ka': loc.a, '--kaInk': contrast(loc.a), '--kb': vis.a, '--kbInk': contrast(vis.a), '--hot': lum(loc.a) > 0.18 ? loc.a : '#ffe14d' } as CSSProperties;
    if (error) return (
        <div className={s.stage} style={vars}><div className={s.panel} role="alert"><h2>Este dispositivo no puede dibujar el partido</h2><p>El juego necesita WebGL 2. Probá con el navegador actualizado.</p><button type="button" className={s.main} onClick={onQuit}>Volver</button></div></div>
    );
    return (
        <div ref={stage} tabIndex={-1} className={s.stage} style={vars} onPointerDownCapture={(e) => { /* Dice «Tocá para saltar»: vale en cualquier parte, no solo donde va la palanca. */ if ((entra || hud?.replay) && menu === 'none' && !(e.target as Element).closest('button')) skip.current = true; }} data-device={device} data-marcador={estilo.forma} data-phase={hud?.phase} data-replay={hud?.replay || undefined} data-entra={entra || undefined} data-dirige={dirige !== undefined || undefined} data-pizarra={verPizarra || undefined} data-zurdo={(coarse && video.mano.zurdo) || undefined} data-clip={menu === 'clip' || menu === 'repe' || menu === 'lugar' || undefined}>
            <canvas ref={canvas} className={s.canvas} style={menu === 'repe' ? { translate: '0 -11%' } : undefined} role="img" aria-label={`Partido: ${home.name} contra ${away.name}`} />
            {verPizarra && <><div className={b.fondo} /><canvas ref={board} className={b.pizarra} role="img" aria-label="La cancha desde arriba, con el número de cada uno" /></>}
            {human >= 0 && <div ref={padEl} className={s.pad} onPointerDown={sdown} onPointerMove={smove} onPointerUp={sup} onPointerCancel={sup} onLostPointerCapture={sup} aria-hidden="true">
            </div>}
            {human >= 0 && coarse && !shut && hud && !hud.choices && !hud.replay && !hud.over && <div className={s.grab} onPointerDown={grab} onPointerMove={slide} onContextMenu={(e) => e.preventDefault()} aria-hidden="true" />}
            {human >= 0 && coarse && !shut && !hud?.choices && <span ref={baseEl} className={s.base} style={estiloStick(video.mano)} aria-hidden="true"><i ref={knobEl} /></span>}

            {hud && <div className={s.hud} inert={shut}>
                <div className={s.top}>{props.serie && !props.serie.partido ? null : practice && !props.serie ? <p className={`${s.board} ${s.practice}`}>{practice}</p> : <Marcador home={home} away={away} score={hud.score} period={hud.period} clock={clockEl} estilo={estilo} emblem={insignia} label={`${home.name} ${hud.score[0]}, ${away.name} ${hud.score[1]}${hud.series ? `. Definición: ${hud.series.goals[0]} a ${hud.series.goals[1]}` : ''}`} />}
                {human >= 0 && hud.who && !hud.over && !hud.replay && <div className={s.who}><b>{hud.who.n}</b><span><span className={s.conNota}>{hud.who.name}{vivo !== null && <Nota v={vivo} />}</span><i><u ref={stEl} /></i></span></div>}
                    {hud.adv && !hud.replay && !hud.over && <p className={s.adv} style={{ '--k': `var(--k${hud.adv.team ? 'b' : 'a'})`, '--ink': `var(--k${hud.adv.team ? 'b' : 'a'}Ink)` } as CSSProperties}><b>Ventaja {(hud.adv.team ? away : home).short}</b><span>{hud.adv.what}</span></p>}
                    {hud.outs.length > 0 && !hud.over && !hud.replay && <ul className={s.outs} aria-label="Afuera por tarjeta">{hud.outs.slice(-3).map((q) => <li key={q.id} style={{ '--k': `var(--k${q.team ? 'b' : 'a'})` } as CSSProperties} aria-label={`${q.name}, ${(q.team ? away : home).short}. ${backIn(q.left)}`}><i data-card={q.card} /><span>{q.name}</span><b>{q.left < 0 ? 'No vuelve' : `${q.left} min`}</b></li>)}</ul>}</div>
                <button type="button" className={s.pause} aria-label="Pausa" onClick={() => setMenu('pause')}><i /><i />{!coarse && <Kbd>{device === 'pad' ? rotulo('Start', marca) : 'Esc'}</Kbd>}</button>
                <button type="button" className={s.cam} aria-label={`Cambiar la cámara. Ahora: ${CAMERAS.find((c) => c.id === video.cam)?.label}`} onClick={nextCam}><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M3 7h11v10H3zM15 11l6-4v10l-6-4z" fill="currentColor" /></svg>{!coarse && <Kbd>{device === 'pad' ? rotulo('Select', marca) : laTecla(sport, 'cam')}</Kbd>}</button>
                {hud.goalie && !hud.replay && !hud.over && <button type="button" className={s.goalie} onClick={() => (m as Extra).swapKeeper!(human as Side)}>{hud.goalie === 'fuera' ? 'Que vuelva la arquera' : 'Sacar a la arquera'}{!coarse && <Kbd>{laTecla(sport, 'arq')}</Kbd>}</button>}
                {toast > 0 && <p key={`camara-${toast}`} className={s.camName} role="status">{CAMERAS.find((c) => c.id === video.cam)?.label}</p>}
                {hud.replay ? <button type="button" className={s.replay} onClick={() => { skip.current = true; }}>Repetición<small>{device === 'touch' ? 'Tocá para saltar' : `Apretá ${device === 'pad' ? rotulo('A', marca) : laTecla(sport, 'a')} para saltar`}</small></button> : null}
                {hud.replay && conClip && menu === 'none' && <button type="button" className={c5.guardar} onClick={() => grabarJugada('none')}>Guardar video</button>}
                {punto && !hud.replay && !hud.over && hud.phase !== 'half' && <div key={`punto-${punto.n}`} className={s.punto} role="status">{punto.l.map((q) => <span key={q.id} data-mal={q.v < 0 || undefined}><b>{conSigno(q.v)}</b> {JUGADA[q.id]}</span>)}</div>}
                {hud.notice && !hud.replay && !hud.over && hud.phase !== 'half' && <div key={`aviso-${hud.notice.id}`} className={`${BIG.test(hud.notice.text) ? s.notice : s.brief} ${s[hud.notice.tone]}`} data-why={hud.why ? '' : undefined} role="status"><strong>{hud.notice.text}</strong>{(hud.why || (hud.notice.sub && !hud.autor)) && <span>{hud.why || hud.notice.sub}</span>}</div>}
                {hud.relato && !hud.over && !hud.asking && hud.phase !== 'half' && !hud.choices && <p key={`relato-${hud.relato.id}`} className={s.relato}>{hud.relato.text}</p>}
                {hud.autor && !hud.over && <div className={s.autor} style={{ '--k': `var(--k${hud.autor.side ? 'b' : 'a'})`, '--ink': `var(--k${hud.autor.side ? 'b' : 'a'}Ink)` } as CSSProperties} role="status"><b>{hud.autor.n}</b><span><strong translate="no">{hud.autor.name}</strong><small>{hud.autor.kind} · {hud.autor.min}′{hud.autor.nth > 1 && <> · {hud.autor.nth}.º en el partido</>}</small></span></div>}
                {hud.meter?.reloj && !hud.replay && <Reloj m={hud.meter} r={hud.meter.reloj} aguja={(q) => { meterEl.current = q as unknown as HTMLElement; }} />}
                {hud.meter && !hud.meter.reloj && !hud.replay && <div ref={meterBox} className={s.meter} data-near={sport === 'rugby' && ['ruck', 'maul', 'scrum'].includes(hud.phase) ? '' : undefined} hidden={sport === 'hockey' && coarse && hud.meter.kind === 'power' && hud.phase !== 'place' && hud.phase !== 'set'} data-high={(sport === 'rugby' && hud.meter.kind === 'power') || hud.phase === 'place' || hud.phase === 'set' || (sport === 'hockey' && hud.meter.kind === 'timing') || undefined}><span>{hud.meter.alert ?? hud.meter.label}{hud.meter.left !== undefined && <b className={s.left} data-late={hud.meter.left <= 5 || undefined}>{hud.meter.left} s</b>}{hud.wind > 0 && hud.meter.kind === 'power' && <small className={s.viento}><Flecha r={vientoEl} />{hud.wind} km/h</small>}</span><div className={s.bar} data-men={hud.meter.men ? hud.meter.kind : undefined}>
                    {hud.meter.lo !== undefined && <em style={{ left: `${Math.max(0, hud.meter.lo) * 100}%`, width: `${(Math.min(1, hud.meter.hi ?? 1) - Math.max(0, hud.meter.lo)) * 100}%` }} />}
                    {hud.meter.kind === 'aim' || hud.meter.lo !== undefined ? <i ref={meterEl} /> : <u ref={meterEl} />}
                </div>{hud.meter.men && <><b className={`${s.men} ${s.ta}`}>{hud.meter.men[0]}</b><b className={`${s.men} ${s.tb}`}>{hud.meter.men[1]}</b></>}</div>}
                {coarse && hud.meter?.alert && !(sport === 'rugby' && hud.meter.kind === 'timing') && !hud.replay && <p className={s.alert}>{hud.meter.alert}</p>}
                {hud.asking && !hud.replay && !hud.over && <p className={s.asking}><b>Penal</b> {hud.asking}</p>}
                {hud.choices && !hud.replay && <div className={s.choices} data-wide={hud.phase === 'set' || undefined} data-top={hud.phase === 'line' || undefined}>{hud.choices.map((c) => <button key={c.id} type="button" onClick={() => m?.choose(c.id)}>{device !== 'touch' && <Kbd>{boton(c.key === 'd' ? 'x2' : c.key)}</Kbd>}<strong>{c.label}</strong>{c.hint && <span>{c.hint}</span>}</button>)}</div>}
                {gesto && !van.listo && <div className={s.class} data-gesto=""><p className={s.lesson} role="status" data-va={van.last ? (van.last === 'bien' ? 'si' : 'no') : undefined}><b>{van.n} de {VECES}</b><strong>{elGesto?.title}</strong><span>{van.last === 'bien' ? 'Bien' : van.last ? FALLOS[van.last] : elGesto && gestoText(elGesto, device, sport)}</span></p></div>}
                {guide && !gesto && <div className={s.class}><p className={s.lesson} role="status">{STEPS[sport][lesson] ? <><b>{lesson + 1} de {STEPS[sport].length}</b><strong>{STEPS[sport][lesson][1]}</strong><span>{stepText(STEPS[sport][lesson], device, sport)}</span></> : null}</p>
                    {STEPS[sport][lesson] && <button type="button" className={s.skip} onClick={(e) => { skipLesson.current = true; missed.current++; e.currentTarget.blur(); }}>Saltear</button>}</div>}
                {video.radar && !verPizarra && <canvas ref={radar} className={s.radar} width={220} height={132} aria-hidden="true" />}
                {human >= 0 && !hud.choices && !hud.over && !hud.replay && (hud.arrows || hud.labels.some(Boolean)) && <div ref={btnsEl} className={`${s.btns} ${coarse ? '' : s.keys}`} data-sport={sport} data-grip={coarse ? gripOf(sport, hud) : undefined} data-pass={coarse && passing ? video.pass : undefined} data-zurdo={(coarse && video.mano.zurdo) || undefined} style={coarse ? { '--pad': video.pad } as CSSProperties : undefined}>
                    {!coarse && (sport === 'hockey' ? hud.phase === 'play' : hud.phase === 'play' || hud.phase === 'base') && <span><Kbd>{device === 'pad' ? rotulo('RT', marca) : laTecla(sport, 'run')}</Kbd>Correr</span>}
                    {hud.arrows && !(coarse && video.pass === 'stick') && (['pl', 'pr'] as const).map((k, i) => <button key={k} type="button" className={s[coarse ? lugarDe(k, video.mano.zurdo) : k]} style={mov(k)} data-square={coarse && (video.pass === 'gatillos' || video.pass === 'paleta') ? '' : undefined} data-off={!hud.can[i] || hud.espera || undefined} aria-label={i ? 'Pase a la derecha' : 'Pase a la izquierda'} {...press(k)}><Kbd>{boton(k)}</Kbd><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" style={{ transform: `rotate(${hud.arrows![i]}deg)` }}><path d="M3 12h15M12 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /></svg>{coarse ? 'Pase' : i ? 'Pase' : ''}</button>)}
                    {(['a', 'b', 'c'] as const).map((k, i) => hud.labels[i] && !(k === 'a' && hud.arrows && hud.labels[0] === 'Pase' && !(coarse && video.pass === 'stick')) && !(k === 'c' && coarse && (hud.labels[0] === 'Anular' || hud.labels[0] === 'Maul')) ? <button key={k} ref={k === 'b' ? kickEl : k === 'a' ? passEl : undefined} type="button" data-off={(k === 'c' && hud.cooling) || (hud.espera && hud.labels[i] !== 'Sumar gente') || undefined} className={`${s['k' + k]} ${k === 'a' && hud.arrows && hud.phase !== 'ruck' ? s.extra : ''}`} style={mov(k)} {...press(k)}><Kbd>{k === 'c' ? giro(k) : boton(k)}</Kbd>{hud.labels[i]}</button> : null)}
                    {device === 'pad' && (hud.en === 'ataque' || hud.en === 'armar') && ([['rastron', 'Rastrón'], ['globo', 'Globo']] as const).map(([id, label]) => <span key={id}><Kbd>{boton('b', id)}</Kbd>{label}</span>)}
                    {/* El lugar vacío de la finta. Con Anular no va: ese botón ocupa el mismo sitio y el hueco se quedaba con el toque. */}
                    {coarse && passing && !hud.labels[2] && hud.labels[0] === 'Pase' && <button key="hueco" type="button" className={s.kc} style={mov('c')} data-k="c" data-ghost="" data-off="true" disabled aria-hidden="true" />}
                    {/* Donde estaba «Sumar gente», con la pelota recién afuera: el que sigue tocando ahí no aprieta el botón de al lado. */}
                    {coarse && passing && hud.phase === 'base' && video.pass !== 'stick' && <button key="suma" type="button" className={s.suma} style={estiloDe(video.mano, 'mio', 'a')} data-k="a" data-ghost="" disabled aria-hidden="true" />}
                    {hud.bump && <button key="x3" type="button" data-off={hud.cooling || undefined} className={s.ke} style={mov('x3')} {...press('x3')}><Kbd>{giro('x3')}</Kbd>{hud.bump}</button>}
                    {hud.labels[3] && <button key="x2" ref={altEl} type="button" data-off={hud.espera || undefined} className={s.kd} style={mov('x2')} {...press('x2')}><Kbd>{boton('x2')}</Kbd>{hud.labels[3]}</button>}
                </div>}
            </div>}
            {hud && <>
                {verPuntos && <Panel label="Puntuaciones" className={pt.panel}><Puntuaciones m={m!} home={home} away={away} propio={propio as Side | -1} mio={props.mio && { id: props.mio.id, nota: Math.round(notaVivo(llevaDe(m!, props.mio.id), props.mio.metas ?? [], seconds, props.mio.entra) * 10) / 10 }} onBack={() => setPuntos(false)} /></Panel>}
                {hud.phase === 'half' && !over && menu === 'none' && !verPuntos && <Panel label="Entretiempo" className={s.cierre}><Final home={home} away={away} m={m!} name="Entretiempo" title={props.title} kits={kits} estilo={estilo} /><div className={s.row}><button type="button" className={s.main} data-first onClick={() => { sound.current?.start(); m?.resume(); }}>Segundo tiempo</button>{botonPuntos}{propio >= 0 && <button type="button" onClick={() => setMenu('subs')}>Cambios</button>}{dirige !== undefined && <button type="button" onClick={() => setMenu('ordenes')}>Órdenes</button>}</div></Panel>}
                {hud.over && latePanel && menu !== 'clip' && <Panel label="Final del desafío">{latePanel(lateOf(m!))}</Panel>}
                {hud.over && !latePanel && menu !== 'clip' && !verPuntos && <Panel label="Final del partido" className={s.cierre}><Final home={home} away={away} m={m!} name="Final del partido" title={props.title} kits={kits} estilo={estilo} /><Destacados home={home} away={away} m={m!} />{tuned0 && difficulty !== 'leyenda' && quedaChica(sport, difficulty) && <p>Ganaste los últimos tres por mucho. Probá con más dificultad.</p>}<div className={s.row}>{onAgain && propio >= 0 ? <><button type="button" className={s.main} data-first onClick={() => onAgain(false)}>Revancha</button><button type="button" onClick={finish}>Cambiar equipos</button>{human >= 0 && difficulty !== 'facil' && m!.winner() === (human ? 0 : 1) && <button type="button" onClick={() => onAgain(true)}>Probá en Fácil</button>}{props.reto && human >= 0 && !cut.current && m!.winner() !== (human ? 0 : 1) && props.reto([m!.score[0], m!.score[1]])}</> : <button type="button" className={s.main} data-first onClick={finish}>Continuar</button>}{!practice && !props.serie && botonPuntos}{conClip && <button type="button" onClick={() => grabarJugada('none')}>Video de la última jugada</button>}</div></Panel>}
            </>}
            {gesto && van.listo && menu === 'none' && <Panel label="Ya te sale"><h2>Ya te sale</h2><p>{elGesto?.title}</p><div className={s.row}>{onSigue && <button type="button" className={s.main} data-first onClick={onSigue}>Seguir con otro</button>}<button type="button" onClick={onQuit}>Volver al menú</button></div></Panel>}
            {guide && !gesto && lesson >= STEPS[sport].length && menu === 'none' && <Learned next={debut} all={opening === 0 && missed.current >= STEPS[sport].length}><p>{GOAL[sport]}</p><div className={s.row}><button type="button" className={s.main} data-first onClick={finish}>{debut ? `Jugar contra ${away.name}` : 'Jugar un partido'}</button><button type="button" onClick={onSkip ?? onQuit}>{onSkip ? 'Saltear el partido' : 'Volver al menú'}</button></div></Learned>}
            {menu === 'pause' && <Panel label="Pausa" className={pz.panel}><h2>Pausa</h2>{props.mio?.metas && m && <Pedido m={m} mio={props.mio} seg={seconds} />}
                <div className={pz.bloques}><button type="button" className={s.main} data-first onClick={() => setMenu('none')}><Dibujo d="M7 4l13 8-13 8z" lleno />Seguir jugando</button>
                    {propio >= 0 && !props.serie && !uno && <button type="button" onClick={() => setMenu('subs')}><Dibujo d="M7 4v15M3 8l4-4 4 4M17 20V5M13 16l4 4 4-4" />Cambios</button>}
                    {human >= 0 && m && (m as Extra).canSwapKeeper?.(human as Side) && <button type="button" onClick={() => { (m as Extra).swapKeeper!(human as Side); setMenu('none'); }}><Dibujo d="M4 20V6h16v14M4 11h16M10 6v14M15 6v14" />{(m as Extra).empty![human as Side] ? 'Que vuelva la arquera' : 'Sacar a la arquera'}</button>}
                    {human >= 0 && !uno && sport === 'rugby' && !practice && m && m.teams[human as Side].tactics.formation !== 'seven' && <button type="button" onClick={() => setMenu('defensa')}><Dibujo d="M12 3l8 3v6c0 5-3.500 7.500-8 9-4.500-1.500-8-4-8-9V6z" />Defensa</button>}
                    {human >= 0 && <button type="button" onClick={() => setMenu('help')}><Dibujo d="M7 7h10a5 5 0 0 1 5 5v3a3 3 0 0 1-5.500 1.500L15 15H9l-1.500 1.500A3 3 0 0 1 2 15v-3a5 5 0 0 1 5-5zM8 9.500v4M6 11.500h4M16 11.500h.1" />Controles</button>}
                    <button type="button" onClick={() => setMenu('video')}><Dibujo d="M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5" />Ajustes</button>
                    {propio >= 0 && !practice && !late && !debut && !manual && <button type="button" onClick={() => { rest(); }}><Dibujo d="M4 5l8 7-8 7zM13 5l8 7-8 7z" />Simular lo que falta</button>}
                    {cinta.current?.alcanza && <button type="button" onClick={verRepe}><Dibujo d="M4 12a8 8 0 1 0 2.500-5.800L4 8.500M4 4v4.500h4.500M10.500 9l5 3-5 3z" />Repetición</button>}
                    {conClip && <button type="button" onClick={() => grabarJugada('pause')}><Dibujo d="M3 7h11v10H3zM15 11l6-4v10l-6-4z" />Video de la última jugada</button>}
                    {canFull && <button type="button" onClick={toggleFull}><Dibujo d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />{full ? 'Salir de pantalla completa' : 'Pantalla completa'}</button>}
                    <button type="button" onClick={() => { keepMuted(!mute); setMute(!mute); }}><Dibujo d={mute ? 'M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6' : 'M4 9v6h4l5 4V5L8 9zM17 8.500a5 5 0 0 1 0 7'} />{mute ? 'Activar el sonido' : 'Silenciar'}</button>
                    {onSkip && <button type="button" onClick={onSkip}><Dibujo d="M5 5l9 7-9 7zM18 5v14" />Saltear el tutorial</button>}
                    <button type="button" className={s.quit} onClick={() => (practice ? onQuit() : setMenu('quit'))}><Dibujo d="M10 4H5v16h5M14 8l5 4-5 4M19 12H9" />{props.serie ? 'Salir del desafío' : practice ? 'Salir de la práctica' : 'Abandonar el partido'}</button></div></Panel>}
            {menu === 'lugar' && <Acomodar sport={sport} pass={video.pass} pad={video.pad} mano={video.mano} onChange={(mano) => setVideo({ mano })} onDone={() => setMenu('video')} />}
            {menu === 'repe' && vuelta && <Repeticion q={vuelta} joystick={device === 'pad'} onSave={tipoClip ? grabarRepe : undefined} onDone={cierraRepe} />}
            {menu === 'clip' && (peli === 'graba' ? <div className={c5.graba}><span role="status">Grabando el video</span>{falta > 0 && <b>{falta} s</b>}<button type="button" data-first onClick={cierraClip}>Cancelar</button></div> : <Panel label="Video de la jugada"><PanelClip v={peli} onDone={cierraClip} /></Panel>)}
            {menu === 'lineup' && <Lineup sport={sport} female={female} team={propio === 1 ? away : home} rival={propio === 1 ? home : away} kits={propio === 1 ? [kits[1], kits[0]] : kits} title={props.title ?? 'Amistoso'} onDone={kickoff} />}
            {entra && menu === 'none' && <button type="button" className={`${s.replay} ${s.entra}`} onClick={() => { skip.current = true; }}>{props.title ?? 'Amistoso'}<small>{device === 'touch' ? 'Tocá para saltar' : `Apretá ${device === 'pad' ? rotulo('A', marca) : laTecla(sport, 'a')} para saltar`}</small></button>}
            {/* Si ya salieron a la cancha, no hace falta otra presentación. */}{!practice && !guide && !huboEntrada && menu !== 'lineup' && <div className={s.intro} aria-hidden="true"><span><Crest id={home.id} name={home.name} kit={home.kit} size={84} /><b>{home.name}</b></span><span><Crest id={away.id} name={away.name} kit={away.kit} size={84} /><b>{away.name}</b></span></div>}
            {simming && <p className={s.simming} role="status">Simulando lo que falta</p>}
            {menu === 'quit' && <Panel label="Abandonar el partido"><h2>¿Abandonás el partido?</h2><p>{quitNote ?? 'Lo que jugaste en este partido se pierde.'}</p>
                <div className={s.row}><button type="button" className={s.main} data-first onClick={() => setMenu('pause')}>Seguir jugando</button><button type="button" className={s.quit} onClick={() => { cerrado.current = true; onQuit(); }}>Abandonar</button></div></Panel>}
            {menu === 'teclas' && <Panel label="Teclas"><h2>Teclas</h2><CambiarTeclas sport={sport} /><div className={s.row}><button type="button" className={s.main} onClick={() => setMenu('video')}>Listo</button></div></Panel>}
            {menu === 'video' && <Panel label="Ajustes" className={s.video}><h2>Ajustes</h2>
                {!coarse && human >= 0 && <div className={s.col}><button type="button" onClick={() => setMenu('teclas')}>Cambiar las teclas</button></div>}
                {human >= 0 && <><Radio label={sport === 'rugby' ? 'Cámara lenta al patear' : 'Cámara lenta al tirar'} value={String(video.slow)} onChange={(v) => setVideo({ slow: Number(v) })} options={SLOWS} /><p>{sport === 'rugby' ? 'En juego, mientras cargás y apuntás. A los palos, solo en el golpe: después la pelota vuela a velocidad normal.' : 'Mientras cargás y apuntás, todo el partido va más despacio.'}</p>
                <Radio label="Ayudas en el partido" value={video.tips ? 'si' : 'no'} onChange={(v) => { if (v === 'si') olvidarVistas(sport); setVideo({ tips: v === 'si' }); }} options={[{ id: 'si', label: 'Explicar cada situación' }, { id: 'no', label: 'No' }]} /></>}
                {human >= 0 && !practice && !late && !debut && <><Radio label="Dificultad que se adapta" value={video.adapt ? 'si' : 'no'} onChange={(v) => { setVideo({ adapt: v === 'si' }); m!.opt.adapt = v === 'si' ? leanOf(sport, difficulty) : undefined; }} options={[{ id: 'si', label: 'Sí' }, { id: 'no', label: 'No, siempre igual' }]} /><p>Si vas perdiendo por mucho, afloja un poco. Si ganás fácil, aprieta.</p>{resumenDe(sport, difficulty) && <p>{resumenDe(sport, difficulty)}</p>}</>}
                {human >= 0 && !practice && !uno && <Radio label="Cambios" value={video.subs} onChange={(v) => setVideo({ subs: v as SubsPref })} options={SUBS} />}
                {coarse && human >= 0 && <><Radio label="Stick" value={video.stick} onChange={(v) => setVideo({ stick: v as StickId })} options={STICKS} /><Radio label="Botones" value={String(video.pad)} onChange={(v) => setVideo({ pad: Number(v) })} options={PADS} /><div className={s.col}><button type="button" onClick={() => setMenu('lugar')}>Acomodar los botones</button></div></>}
                <Radio label="Relato" value={video.relato ? 'si' : 'no'} onChange={(v) => setVideo({ relato: v === 'si' })} options={[{ id: 'si', label: 'Sí' }, { id: 'no', label: 'No' }]} />
                <Radio label="Mapa chico" value={video.radar ? 'si' : 'no'} onChange={(v) => setVideo({ radar: v === 'si' })} options={[{ id: 'si', label: 'A la vista' }, { id: 'no', label: 'Escondido' }]} />
                <Radio label="Cámara" value={video.cam} onChange={(v) => setVideo({ cam: v as CamId })} options={CAMERAS} /><p>{CAMERAS.find((c) => c.id === video.cam)?.hint} {!coarse && `Con ${device === 'pad' ? rotulo('Select', marca) : laTecla(sport, 'cam')} la cambiás mientras jugás.`}</p>
                <Radio label="Distancia" value={String(video.zoom)} onChange={(v) => setVideo({ zoom: Number(v) })} options={ZOOMS} />
                <Radio label="Calidad" value={video.quality} onChange={(v) => setVideo({ quality: v as QualityPref })} options={QUALITIES} /><p>{QUALITIES.find((q) => q.id === video.quality)?.hint}</p>
                {coarse && human >= 0 && sport === 'rugby' && <><Radio label="Pases" value={video.pass} onChange={(v) => setVideo({ pass: v as PassId })} options={PASSES} /><p>{PASSES.find((q) => q.id === video.pass)?.hint}</p></>}
                <Radio label="Entrada a la cancha" value={video.entrada ? 'si' : 'no'} onChange={(v) => setVideo({ entrada: v === 'si' })} options={[{ id: 'si', label: 'Antes de cada partido' }, { id: 'no', label: 'No mostrarla' }]} /><Radio label="Presentación del equipo" value={video.lineup ? 'si' : 'no'} onChange={(v) => setVideo({ lineup: v === 'si' })} options={[{ id: 'si', label: 'Antes de cada partido' }, { id: 'no', label: 'No mostrarla' }]} />
                <div className={s.row}><button type="button" className={s.main} onClick={() => setMenu(m?.phase === 'half' ? 'none' : 'pause')}>Listo</button></div></Panel>}
            {menu === 'tip' && tip && <Panel label={tip.title} className={s.tip}><h2>{tip.title}</h2><p>{tip.what}</p><Filas ayuda={tip} device={device} sport={sport} />
                {tip.kick && <label className={s.slow}><input type="checkbox" checked={video.slow < 1} onChange={(e) => setVideo({ slow: e.target.checked ? 0.3 : 1 })} />{sport === 'rugby' ? 'Cámara lenta mientras pateo' : 'Cámara lenta mientras tiro'}</label>}
                <div className={s.row}><button type="button" className={s.main} data-first onClick={closeTip}>Entendido</button>{!debut && <button type="button" onClick={() => { setVideo({ tips: false }); closeTip(); }}>No explicar más</button>}</div></Panel>}
            {menu === 'relevos' && m && propio >= 0 && <Relief m={m} side={propio as Side} onDone={() => setMenu('none')} onAuto={() => setVideo({ subs: 'auto' })} onElegir={dirige === undefined ? undefined : () => setMenu('subs')} />}
            {conBanco && <Banco sport={sport} t={orden} onT={manda} marcha={marcha} onMarcha={setMarcha} pizarra={pizarra} onPizarra={setPizarra} cansados={cansados} onCambios={() => setMenu(m?.advice(dirige).length ? 'relevos' : 'subs')} />}
            {menu === 'defensa' && m && human >= 0 && <Panel label="Defensa"><h2>Defensa</h2><Defensa t={m.teams[human as Side].tactics} onChange={(t) => { m.teams[human as Side].tactics = t; }} /><p>Vale para este partido.</p><div className={s.row}><button type="button" className={s.main} data-first onClick={() => setMenu('none')}>Seguir jugando</button></div></Panel>}
            {menu === 'ordenes' && <Panel label="Órdenes"><h2>Órdenes</h2><Ordenes sport={sport} t={orden} onT={manda} /><div className={s.row}><button type="button" className={s.main} data-first onClick={() => setMenu('none')}>Listo</button></div></Panel>}
            {menu === 'help' && !coarse && !table && <Panel label="Cómo se juega"><h2>Cómo se juega</h2><p>{GOAL[sport]}</p>
                <ul className={s.basics}>{(device === 'pad' ? BASICS_PAD[sport].map(([g, what, why]) => [g.map((q) => rotulo(q, marca)).join('  '), what, why]) : BASICS[sport].map((q) => q.map((x) => alDia(x, sport)))).map(([k, what, why]) => <li key={k}><Kbd>{k}</Kbd><div><strong>{what}</strong><span>{why}</span></div></li>)}</ul>
                <div className={s.row}><button type="button" className={s.main} data-first onClick={closeHelp}>{first ? 'A la cancha' : 'Listo'}</button><button type="button" onClick={() => setTable(true)}>Ver todos los controles</button></div></Panel>}
            {menu === 'help' && coarse && !table && <Panel label="Cómo se juega"><h2>Cómo se juega</h2><p>{GOAL[sport]}</p>
                <ul className={s.gestures}>{GESTURES[sport].map(([id, what, why]) => <li key={id}><Gesture id={id} arrows={sport === 'rugby'} /><div><strong>{what}</strong><span>{why}</span></div></li>)}</ul>
                <div className={s.row}>{first && canFull && !full ? <><button type="button" className={s.main} data-first onClick={() => begin(true)}>Jugar en pantalla completa</button><button type="button" onClick={() => begin(false)}>Jugar sin agrandar</button></> : <button type="button" className={s.main} data-first onClick={closeHelp}>{first ? 'A la cancha' : 'Listo'}</button>}
                    <button type="button" onClick={() => setTable(true)}>Ver todos los controles</button></div></Panel>}
            {menu === 'help' && table && <Panel label="Controles"><h2>Controles</h2><p>{GOAL[sport]}</p>
                <table className={s.help}>{!coarse && <thead><tr><td /><th scope="col">Teclado</th><th scope="col">Joystick</th></tr></thead>}<tbody>{HELP[sport].filter((q) => !coarse || q[3]).map(([what, k, g, t]) => <tr key={`control-${what}`}><th scope="row">{what}</th>{coarse ? <td>{t}</td> : <><td>{alDia(k, sport) || '-'}</td><td>{rotulo(g, marca)}</td></>}</tr>)}</tbody></table>{sport === 'rugby' && <p className={s.credito}>Patadas adaptadas de <a href="https://github.com/marcohildebrandmh-ops/booca-all-sports" target="_blank" rel="noopener noreferrer" translate="no">Booca All Sports (Booca, Inc.)</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer" translate="no">CC BY 4.0</a>.</p>}
                <div className={s.row}><button type="button" className={s.main} data-first onClick={closeHelp}>{first ? 'A la cancha' : 'Listo'}</button>{!coarse && !first && <button type="button" onClick={() => { setTable(false); setMenu('teclas'); }}>Cambiar las teclas</button>}</div></Panel>}
            {menu === 'subs' && m && propio >= 0 && <EnCancha m={m} side={propio as Side} sport={sport} female={female} kit={kits[propio as Side]} onDone={trasCambios} onChange={() => redraw((v) => v + 1)} />}
        </div>
    );
}

/** El cierre del tutorial. `all`: se saltearon todas las lecciones. */
function Learned({ all, next, children }: { all: boolean; /** Todavía falta el partido. */ next?: boolean; children: ReactNode }) { const t = next ? 'Ahora, el partido' : all ? 'Terminó el tutorial' : 'Ya sabés jugar'; return <Panel label={t}><h2>{t}</h2>{children}</Panel>; }

/** Un panel encima del partido: se lleva el foco al abrir. Lo de atrás queda inerte. */
function Panel({ label, className = '', children }: { label: string; className?: string; children: ReactNode }) {
    const el = useRef<HTMLDivElement>(null);
    useEffect(() => { const d = el.current!; (d.querySelector<HTMLElement>('[data-first]') ?? d).focus({ preventScroll: true }); }, []);
    return <div ref={el} className={`${s.panel} ${className}`} data-panel role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>{children}</div>;
}
function Gesture({ id, arrows }: { id: string; arrows: boolean }) {
    return <svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        {id === 'stick' ? <><circle cx="24" cy="24" r="20" opacity=".45" /><circle cx="31" cy="18" r="9" fill="#fff" stroke="none" /></>
            : id === 'rojo' ? <><circle cx="24" cy="24" r="15" fill="#e03a2a" stroke="none" /><path d="M24 3a21 21 0 1 1-20 15" stroke="#ffe14d" strokeWidth="4" /></>
                : arrows ? <><circle cx="24" cy="24" r="20" opacity=".45" /><path d="M13 24h22M20 17l-7 7 7 7M28 17l7 7-7 7" /></> : <><circle cx="24" cy="24" r="20" opacity=".45" /><path d="M14 34 33 15M21 14h13v13" /></>}
    </svg>;
}

/** El color de la camiseta, aclarado lo justo para que se vea sobre el panel oscuro. */
const clarito = (k: Kit) => { let c = k.a; for (let i = 0; i < 9 && lum(c) < 0.2; i++) c = `#${[1, 3, 5].map((j) => Math.round(parseInt(c.slice(j, j + 2), 16) * 0.85 + 38).toString(16).padStart(2, '0')).join('')}`; return c; };
function Final({ home, away, m, name, title, kits, estilo }: { estilo: Estilo; home: MatchTeam; away: MatchTeam; m: Match; name: string; title?: string; kits: [Kit, Kit] }) {
    const L = m.sport === 'rugby' ? { a: 'Tackles', b: 'Quiebres', c: 'Penales', d: 'Pérdidas' } : { a: 'Tiros', b: 'Córners cortos', c: 'Faltas', d: 'Recuperaciones' };
    const [x, y] = m.stats, tot = x.poss + y.poss || 1, pos = Math.round((x.poss / tot) * 100), rows: [string, number, number, string][] = [['Posesión', pos, 100 - pos, '%'], ...(['a', 'b', 'c', 'd'] as const).map((k) => [L[k], x[k], y[k], ''] as [string, number, number, string])], gana = m.over ? m.winner() : -1;
    // Un renglón por jugador y por tipo de tanto: con diez tries también entra.
    const list = (t: Side) => {
        const by = new Map<string, { who: string; kind: string; at: number[] }>();
        for (const q of m.scores) if (q.team === t) { const k = `${q.pid}-${q.kind}`; by.set(k, { who: q.who, kind: q.kind, at: [...(by.get(k)?.at ?? []), q.minute] }); }
        return [...by].map(([k, q]) => <li key={k}><b>{q.who}</b> {m.sport === 'rugby' && q.kind !== 'Try' ? `${q.kind} ` : ''}{q.at.length > 3 ? `× ${q.at.length}` : q.at.map((n) => `${n}′`).join(' ')}</li>);
    };
    return <><header className={s.tele} data-forma={estilo.forma} data-final={(estilo.forma === 'copa' && estilo.final) || undefined} style={{ '--liga': estilo.color, '--ligaTinta': estilo.tinta } as CSSProperties}><span className={s.ta}><Crest id={home.id} name={home.name} kit={home.kit} size={40} /><strong>{home.name}</strong></span>
        <div><h2>{name}</h2><p><b data-pierde={gana === 1 || undefined}>{m.score[0]}</b><b data-pierde={gana === 0 || undefined}>{m.score[1]}</b></p>{title && <small>{title}</small>}</div>
        <span className={s.tb}><Crest id={away.id} name={away.name} kit={away.kit} size={40} /><strong>{away.name}</strong></span></header>
        {seriesOf(m) && <p className={s.serie}>Definición: {seriesOf(m)!.goals.join(' - ')}</p>}
        <div className={s.sum}>{m.scores.length > 0 && <div className={s.goals}><ul>{list(0)}</ul><ul>{list(1)}</ul></div>}
        <table className={s.stats} style={{ '--ba': clarito(kits[0]), '--bb': clarito(kits[1]) } as CSSProperties}><tbody>{rows.map(([k, p, q, u]) => <tr key={`dato-${k}`}><td data-mas={p > q || undefined}>{`${p}${u}`}</td><th scope="row">{k}<i data-cero={p + q === 0 || undefined} style={{ '--p': p + q ? p / (p + q) : 0.5 } as CSSProperties} /></th><td data-mas={q > p || undefined}>{`${q}${u}`}</td></tr>)}</tbody></table></div></>;
}

/** Cuánto le queda a un jugador, en porcentaje. */
const left100 = (m: Match, p: MatchTeam['players'][number]) => Math.round(m.fuelOf(p) * 100);
/** Los cambios recomendados, con la pelota quieta: un toque y seguís jugando. */
function Relief({ m, side, onDone, onAuto, onElegir }: { m: Match; side: Side; onDone: () => void; onAuto: () => void; /** Dirigiendo: pasar a la lista entera. */ onElegir?: () => void }) {
    const [list] = useState(() => m.advice(side).map((q) => ({ ...q, out: m.teams[side].players[q.slot], into: m.teams[side].players[q.bench], pos: m.slots(side)[q.slot].pos })));
    const [out, setOut] = useState(false), left = useRef<ReturnType<typeof setTimeout>>(undefined);
    useEffect(() => () => clearTimeout(left.current), []);
    // Se va por donde vino, y recién ahí sigue el partido.
    const close = (then?: () => void) => { if (out) return; setOut(true); left.current = setTimeout(() => { then?.(); onDone(); }, 170); };
    const make = () => { for (const q of list) m.substitute(side, q.slot, q.bench); };
    return <Panel label="Cambios recomendados" className={`${s.relief} ${out ? s.leaving : ''}`}><h2>Hay jugadores cansados</h2>
        <ul>{list.map((q) => <li key={q.out.id}><small>{POS_LABEL[q.pos]}</small><span>Sale {nameOf(q.out)}<b>{left100(m, q.out)}%</b></span><span>Entra {nameOf(q.into)}<b data-ok>{left100(m, q.into)}%</b></span></li>)}</ul>
        <div className={s.row}><button type="button" className={s.main} data-first onClick={() => close(make)}>{list.length === 1 ? 'Hacer el cambio' : `Hacer los ${list.length} cambios`}</button><button type="button" onClick={() => close()}>Ahora no</button>{onElegir ? <button type="button" onClick={onElegir}>Elegir otros</button> : <button type="button" onClick={() => close(() => { onAuto(); make(); })}>Siempre automáticos</button>}</div></Panel>;
}
function drawRadar(c: HTMLCanvasElement, m: Match, A: MatchTeam, B: MatchTeam, [fx, fz]: [number, number]) {
    // Se acomoda a la cámara: acostado de costado, parado desde el fondo.
    const long = Math.abs(fx) > 0.8, sx = Math.sign(fx), sz = fz > 0.5 ? -1 : 1;
    if ((c.height > c.width) !== long) { [c.width, c.height] = [c.height, c.width]; c.dataset.long = String(long); }
    const g = c.getContext('2d')!, W = c.width, H = c.height, LW = Math.max(W, H), LH = Math.min(W, H), [X, Z] = m.sport === 'rugby' ? [60, 35] : [46, 27.5], k = Math.min((LW - 12) / (2 * X), (LH - 12) / (2 * Z));
    g.clearRect(0, 0, W, H); g.save(); g.translate(W / 2, H / 2); if (long) g.transform(0, -sx, sx, 0, 0, 0); else g.scale(sz, sz);
    g.fillStyle = 'rgba(8,14,12,.78)'; g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.5; g.beginPath(); g.rect(-X * k, -Z * k, 2 * X * k, 2 * Z * k); g.fill(); g.stroke();
    g.beginPath(); for (const x of m.sport === 'rugby' ? [-50, 0, 50] : [0]) { g.moveTo(x * k, -Z * k); g.lineTo(x * k, Z * k); } g.stroke();
    for (const b of m.bodies) { if (b.out > 0) continue; g.fillStyle = b.i === m.ctl ? '#ffe14d' : (b.team ? B : A).kit.a; g.strokeStyle = b.i !== m.ctl && lum((b.team ? B : A).kit.a) < 0.35 ? '#fff' : 'rgba(0,0,0,.55)'; g.beginPath(); g.arc(b.x * k, b.z * k, b.i === m.ctl ? 5 : 3.6, 0, 7); g.fill(); g.stroke(); }
    g.fillStyle = '#fff'; g.strokeStyle = '#e03a2a'; g.lineWidth = 2; g.beginPath(); g.arc(m.ball.x * k, m.ball.z * k, 4.2, 0, 7); g.fill(); g.stroke(); g.restore();
}
