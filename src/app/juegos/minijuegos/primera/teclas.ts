/* Las teclas de la computadora: qué hace cada una y las que la persona cambió, en este dispositivo y por deporte. */
import type { Sport } from '../../../../features/primera/data/model.ts';

export type Accion = 'u' | 'd' | 'l' | 'r' | 'run' | 'pl' | 'pr' | 'a' | 'b' | 'c' | 'x2' | 'x3' | 'cam' | 'arq';
/** El código dice dónde está la tecla; el rótulo, qué tiene escrito en el teclado de la persona. */
export type Tecla = [codigo: string, rotulo: string];
export type Cambios = Partial<Record<Accion, Tecla>>;

const FABRICA: Record<Accion, Tecla> = {
    u: ['KeyW', 'W'], d: ['KeyS', 'S'], l: ['KeyA', 'A'], r: ['KeyD', 'D'], run: ['ShiftLeft', 'Shift'], pl: ['KeyQ', 'Q'], pr: ['KeyE', 'E'],
    a: ['KeyJ', 'J'], b: ['KeyK', 'K'], c: ['KeyL', 'L'], x2: ['KeyI', 'I'], x3: ['KeyO', 'O'], cam: ['KeyV', 'V'], arq: ['KeyG', 'G'],
};
/** Las segundas teclas, que valen mientras nadie las use para otra cosa. */
const TAMBIEN: Record<string, Accion> = { ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r', KeyZ: 'a', KeyX: 'b', KeyC: 'c', ShiftRight: 'run', Space: 'run' };
const MOVER: Accion[] = ['u', 'l', 'd', 'r'], FLECHAS = ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'];

/** Lo que se puede cambiar en cada deporte, con lo que hace. */
export const ACCIONES: Record<Sport, [id: Accion, nombre: string][]> = {
    rugby: [
        ['u', 'Mover arriba'], ['d', 'Mover abajo'], ['l', 'Mover a la izquierda'], ['r', 'Mover a la derecha'], ['run', 'Correr a fondo'], ['pl', 'Pase a la izquierda'], ['pr', 'Pase a la derecha'],
        ['b', 'Patear y tacklear'], ['c', 'Finta y presionar'], ['x3', 'Choque y jugadas'], ['a', 'Cambiar de jugador y empujar'], ['x2', 'Drop'], ['cam', 'Cambiar la cámara'],
    ],
    hockey: [
        ['u', 'Mover arriba'], ['d', 'Mover abajo'], ['l', 'Mover a la izquierda'], ['r', 'Mover a la derecha'], ['run', 'Correr a fondo'], ['a', 'Pase y cambiar de jugadora'],
        ['b', 'Tirar y quitar'], ['c', 'Regate y presionar'], ['x2', 'Arrastrada'], ['arq', 'Sacar a la arquera'], ['cam', 'Cambiar la cámara'],
    ],
};
const usa = (sport: Sport, a: Accion) => ACCIONES[sport].some(([id]) => id === a);

/** Escape pausa siempre. Control, Alt y las de función son del navegador: Control más W cierra la página. */
const SIRVE = /^(Key[A-Z]|Digit\d|Numpad\w+|Arrow(Up|Down|Left|Right)|Shift(Left|Right)|Space|Enter|Minus|Equal|Bracket(Left|Right)|Semicolon|Quote|Comma|Period|Slash|Backslash|Backquote|Intl\w+)$/;
export const sirve = (codigo: string) => SIRVE.test(codigo);
const NOMBRE: Record<string, string> = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', ShiftLeft: 'Shift', ShiftRight: 'Shift', Space: 'Espacio', Enter: 'Enter', NumpadEnter: 'Enter' };
/** Cómo se llama la que se apretó: lo que escribe, porque en otro teclado la misma tecla tiene otra letra. */
export function rotuloDe(codigo: string, key: string): string {
    if (NOMBRE[codigo]) return NOMBRE[codigo];
    const t = [...key].length === 1 && key.trim() ? key.toUpperCase() : codigo.replace(/^(Key|Digit|Numpad)/, ''); return codigo.startsWith('Numpad') ? `Num ${t}` : t;
}

export const teclaDe = (q: Cambios, a: Accion): Tecla => q[a] ?? FABRICA[a];
/** Qué hace cada tecla. Primero las principales; las segundas, donde quedó lugar. */
export function mapaDe(sport: Sport, q: Cambios): Record<string, Accion> {
    const m: Record<string, Accion> = {};
    for (const [a] of ACCIONES[sport]) m[teclaDe(q, a)[0]] = a;
    for (const [codigo, a] of Object.entries(TAMBIEN)) m[codigo] ??= a;
    return m;
}
/** Le pone esa tecla. Si era de otra acción, se cambian entre ellas: ninguna se queda sin tecla. */
export function cambiar(sport: Sport, q: Cambios, a: Accion, t: Tecla): { cambios: Cambios; otra: Accion | null } {
    const otra = ACCIONES[sport].find(([id]) => id !== a && teclaDe(q, id)[0] === t[0])?.[0] ?? null, cambios = { ...q, [a]: t };
    if (otra) cambios[otra] = teclaDe(q, a);
    for (const id of Object.keys(cambios) as Accion[]) if (cambios[id]![0] === FABRICA[id][0] && cambios[id]![1] === FABRICA[id][1]) delete cambios[id];
    return { cambios, otra };
}

/** Las cuatro de moverse, juntas: «WASD», las que haya elegido, o «Flechas». */
function moverse(q: Cambios): string {
    const l = MOVER.map((a) => teclaDe(q, a)); if (l.every((t, i) => t[0] === FLECHAS[i])) return 'Flechas';
    const r = l.map((t) => t[1]); return r.join(r.every((t) => [...t].length === 1) ? '' : ' ');
}
/** Una explicación escrita con las teclas de fábrica, con las que la persona usa. */
export function conTeclas(texto: string, sport: Sport, q: Cambios): string {
    if (!Object.keys(q).length) return texto;
    const m = mapaDe(sport, q), flechas = FLECHAS.every((c, i) => m[c] === MOVER[i]) && moverse(q) !== 'Flechas';
    let t = texto; if (!flechas) t = t.replace(' o flechas', '').replace('También con las flechas. ', ''); if (m.Space !== 'run' || teclaDe(q, 'run')[0] === 'Space') t = t.replace(' o espacio', '');
    return t.replace(/\bWASD\b|\bShift\b|(?<![\p{L}\d])[A-Z](?![\p{L}\d])/gu, (x) => {
        if (x === 'WASD') return moverse(q); const a = (Object.keys(FABRICA) as Accion[]).find((id) => FABRICA[id][1] === x); return a && usa(sport, a) ? teclaDe(q, a)[1] : x;
    });
}

const KEY = 'g22-primera-teclas'; let guardado: Partial<Record<Sport, Cambios>> | null = null;
/** Lo guardado puede venir de otra versión: lo que no se entiende, de fábrica. */
export function limpio(q: unknown, sport: Sport): Cambios {
    let r: Cambios = {}; if (!q || typeof q !== 'object') return r;
    for (const [a, t] of Object.entries(q)) if (usa(sport, a as Accion) && Array.isArray(t) && typeof t[0] === 'string' && typeof t[1] === 'string' && sirve(t[0])) r[a as Accion] = [t[0], t[1].slice(0, 12)];
    const l = ACCIONES[sport].map(([a]) => teclaDe(r, a)[0]); if (new Set(l).size < l.length) r = {}; return r;
}
export function misTeclas(sport: Sport): Cambios {
    if (!guardado) { let q: Record<string, unknown> = {}; try { q = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; } catch { /* sin acceso: de fábrica */ } guardado = { rugby: limpio(q.rugby, 'rugby'), hockey: limpio(q.hockey, 'hockey') }; }
    return guardado[sport] ?? {};
}
export function guardarTeclas(sport: Sport, q: Cambios) { misTeclas(sport); guardado = { ...guardado, [sport]: q }; try { localStorage.setItem(KEY, JSON.stringify(guardado)); } catch { /* dura lo que dure la página */ } }
export const laTecla = (sport: Sport, a: Accion) => teclaDe(misTeclas(sport), a)[1];
export const alDia = (texto: string, sport: Sport) => conTeclas(texto, sport, misTeclas(sport));
