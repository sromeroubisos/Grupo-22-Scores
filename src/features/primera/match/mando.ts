import type { Sport } from '../data/model.ts';

/* Qué hace cada botón del joystick en cada momento, al estilo de los juegos de rugby de consola: los gatillos corren y cambian de
   jugador, los de arriba pasan, el stick derecho esquiva y cada patada tiene su botón. Es la única tabla: la leen el partido y los carteles. */

export type Accion = 'a' | 'b' | 'c' | 'x2' | 'x3' | 'pl' | 'pr';
/** Las tres patadas de juego. Sin pedir ninguna, un toque es rastrón y mantenido va al aire. */
export type Pie = 'aire' | 'rastron' | 'globo';
export type Situacion = 'ataque' | 'armar' | 'ingoal' | 'suelta' | 'defensa' | 'ruck' | 'pesca' | 'salida' | 'maul' | 'saque' | 'opciones' | 'uno' | 'patear' | 'bocha';
/** Los botones se llaman distinto en cada PlayStation: `ps` es el DualShock 4. */
export type Marca = 'xbox' | 'ps3' | 'ps' | 'ps5';
type Mapa = Partial<Record<number, [Accion, Pie?]>>;

const PASES: Mapa = { 4: ['pl'], 5: ['pr'] };
const ATAQUE: Mapa = { 0: ['b', 'aire'], 3: ['b', 'rastron'], 2: ['b', 'globo'], 1: ['x2'], ...PASES };
/** El número es el del botón en el mando estándar del navegador. */
export const MANDO: Record<Situacion, Mapa> = {
    ataque: ATAQUE, armar: { ...ATAQUE, 6: ['a'] },
    ingoal: { 0: ['a'], 3: ['b', 'aire'], ...PASES },
    suelta: { 3: ['b', 'rastron'], 6: ['a'], ...PASES },
    defensa: { 0: ['b'], 2: ['c'], 6: ['a'], ...PASES },
    ruck: { 0: ['a'], 2: ['c'], 1: ['x2'], 6: ['x3'], ...PASES },
    pesca: { 0: ['a'], 11: ['b'], 2: ['c'] },
    salida: { 3: ['b'], 2: ['c'], 1: ['x2'], 6: ['x3'], ...PASES },
    maul: { 0: ['a'], 2: ['b'], 1: ['b'], 4: ['b'], 5: ['b'] },
    saque: { 0: ['a'], 1: ['b'], 3: ['c'], 2: ['x2'] },
    opciones: { 0: ['a'], 2: ['b'], 3: ['c'], 1: ['x2'] },
    uno: { 0: ['a'] }, patear: { 0: ['b'] },
    bocha: { 0: ['a'], 2: ['b'], 3: ['c'], 1: ['x2'] },
};

/** Qué hace un botón ahora. El del drop, si no se puede patear a los palos, levanta la pelota del ruck y sale. */
export function haceEn(en: Situacion, i: number, drop: boolean): [Accion, Pie?] | undefined {
    const q = MANDO[en][i]; return q?.[0] === 'x2' && !drop && (en === 'ruck' || en === 'salida') ? ['c'] : q;
}

export function situacionDe(sport: Sport, q: { phase: string; labels: string[]; mine: boolean; choices: boolean }): Situacion {
    if (sport !== 'rugby') return 'bocha';
    if (q.choices) return q.phase === 'line' ? 'saque' : 'opciones';
    const [a, b] = q.labels;
    switch (q.phase) {
        case 'play': return a === 'Cambiar' ? (b === 'Tackle' ? 'defensa' : 'suelta') : a === 'Apoyar' || a === 'Anular' ? 'ingoal' : a === 'Maul' ? 'armar' : 'ataque';
        case 'ruck': return q.mine ? 'ruck' : 'pesca';
        case 'base': return !q.mine ? 'defensa' : a === 'Sumar gente' ? 'ruck' : 'salida'; // recién llega el nueve: los botones todavía son los del ruck
        case 'maul': return 'maul';
        case 'restart': case 'touch': case 'place': return 'patear';
        default: return 'uno';
    }
}

const PS = (select: string, start: string) => ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', select, start, 'L3', 'R3'];
const NOMBRE: Record<Marca, string[]> = { xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Select', 'Start', 'LS', 'RS'], ps3: PS('Select', 'Start'), ps: PS('Share', 'Options'), ps5: PS('Create', 'Options') };
/** Cómo se llama el botón que hace eso ahora. Vacío si en ese momento no lo hace ninguno. */
export function nombreDe(en: Situacion, que: Accion, marca: Marca, pie?: Pie): string {
    const i = Object.keys(MANDO[en]).map(Number).find((k) => { const q = MANDO[en][k]!; return q[0] === que && (!pie || q[1] === pie); });
    return i === undefined ? '' : i === 11 ? 'R3' : NOMBRE[marca][i];
}
/** Un cartel escrito con los nombres de Xbox, con los de este joystick. */
export function rotulo(t: string, marca: Marca): string {
    if (marca === 'xbox') return t;
    const i = NOMBRE.xbox.indexOf(t); if (i >= 0 && t !== 'RS' && t !== 'LS') return NOMBRE[marca][i];
    return t.replace(/\b(LB|RB|LT|RT)\b/g, (q) => NOMBRE[marca][NOMBRE.xbox.indexOf(q)]);
}
export { marcaDe } from './mapas.ts';
