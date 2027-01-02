/* Apellidos cambiados: scripts/primera/jugadores.mts */
/* Apellidos cambiados: scripts/primera/jugadores.mts */
/*
 * El modelo compartido de Primera Rugby y Primera Hockey: jugadores, puestos, camisetas y equipos.
 * Puro: sin React, sin DOM y sin azar propio (todo sale de una semilla).
 */
import { LAWN, sizeFor, type Ground } from './ground.ts';
import { LEAGUES } from './leagues.ts';
import type { Badge } from './badges.ts';
import { PAST, yaNoJuega } from './past.ts';
import { VINTAGE_TEAMS } from './vintage-teams.ts';
import { createRng, hashSeed, type Rng } from '../../career/engine/random.ts';
import { HOCKEY_ROWS, RUGBY_ROWS } from './clubs.generated.ts';
import { ABROAD, countryOf, folkOf, lastNames, moreLasts } from './names.ts';
import { isAmateur, LOCAL_STEP, LOCAL_TOP, shownLocal, toLocal, toWorld } from './scale.ts';
import { REAL_KITS } from './kits.ts';
import { SRA_KITS } from './sra2027.ts';
import { anotar, anotarPuestos, puesto, type Nombres } from './nombres.ts';
import { apodo } from './apellidos.ts';
import { ajuste } from './nivel-mundial.ts';
import { BASE_YEAR, levelFrom, squadOf, type Known, type RealSquad } from './squads.ts';
import { worldRows } from './world.ts';

export type Sport = 'rugby' | 'hockey';
export type Gender = 'f' | 'm';
export type Pattern = 'liso' | 'aros' | 'bastones' | 'banda' | 'mitades' | 'franjas' | 'cuartos' | 'finos' | 'pecho' | 'canesu' | 'mangas' | 'degrade' | 'tres' | 'tresb';
export const PATTERNS: { id: Pattern; label: string }[] = [
    { id: 'liso', label: 'Lisa' }, { id: 'aros', label: 'Aros' }, { id: 'bastones', label: 'Bastones' },
    { id: 'banda', label: 'Banda' }, { id: 'mitades', label: 'Mitades' },
    { id: 'franjas', label: 'Franjas' }, { id: 'cuartos', label: 'En cuartos' },
    { id: 'finos', label: 'Rayas finas' }, { id: 'pecho', label: 'Franja al pecho' }, { id: 'canesu', label: 'Hombros' },
    { id: 'mangas', label: 'Mangas' }, { id: 'degrade', label: 'Degradé' }, { id: 'tres', label: 'Aros tricolor' }, { id: 'tresb', label: 'Bastones tricolor' },
];
/**
 * Lo opcional sale de los dos colores principales si no está: cuello y puños del detalle, medias de la camiseta.
 * `c`: el filete de las franjas y de la franja al pecho, el tercer aro, o el cuarto de abajo a la izquierda visto de frente. `d`: el de abajo a la derecha.
 */
export interface Kit { a: string; b: string; shorts: string; pattern: Pattern; c?: string; d?: string; collar?: string; cuff?: string; side?: string; sock?: string; /** La suplente. Sin ella, la titular con los colores al revés. */ alt?: Kit; /** Una tercera, si el club la tiene. */ third?: Kit; /** El escudo elegido a mano. Sin él, el que le toca por nombre y colores. */ badge?: Badge }

/* ---------- habilidades ---------- */
export type SkillKey = 'vel' | 'fue' | 'man' | 'pie' | 'def' | 'res';
export type Skills = Record<SkillKey, number>;
export const SKILL_KEYS: SkillKey[] = ['vel', 'fue', 'man', 'pie', 'def', 'res'];
export const SKILL_LABEL: Record<Sport, Record<SkillKey, string>> = {
    rugby: { vel: 'Velocidad', fue: 'Potencia', man: 'Manos', pie: 'Pie', def: 'Tackle', res: 'Resistencia' },
    hockey: { vel: 'Velocidad', fue: 'Potencia', man: 'Control', pie: 'Tiro', def: 'Quite', res: 'Resistencia' },
};
/** En el arco, "Quite" son los reflejos. */
export const skillLabel = (sport: Sport, pos: Pos, k: SkillKey) => (pos === 'AR' && k === 'def' ? 'Reflejos' : SKILL_LABEL[sport][k]);

/* ---------- puestos ---------- */
export type Pos = 'PI' | 'HO' | 'SL' | 'TL' | 'MS' | 'AP' | 'CE' | 'WI' | 'FB' | 'AR' | 'DF' | 'VO' | 'DL';
export const POS_LABEL: Record<Pos, string> = {
    PI: 'Pilar', HO: 'Hooker', SL: 'Segunda línea', TL: 'Tercera línea', MS: 'Medio scrum', AP: 'Apertura', CE: 'Centro', WI: 'Wing', FB: 'Fullback',
    AR: 'Arco', DF: 'Defensa', VO: 'Volante', DL: 'Delantera',
};
/** Cuánto pesa cada habilidad en la valoración del puesto (suman 1) y hacia dónde tira el puesto. */
const W: Record<Pos, Skills> = {
    PI: { vel: 0.08, fue: 0.42, man: 0.1, pie: 0, def: 0.26, res: 0.14 },
    HO: { vel: 0.12, fue: 0.32, man: 0.2, pie: 0, def: 0.24, res: 0.12 },
    SL: { vel: 0.1, fue: 0.34, man: 0.14, pie: 0, def: 0.28, res: 0.14 },
    TL: { vel: 0.18, fue: 0.24, man: 0.14, pie: 0, def: 0.3, res: 0.14 },
    MS: { vel: 0.2, fue: 0.06, man: 0.36, pie: 0.18, def: 0.1, res: 0.1 },
    AP: { vel: 0.14, fue: 0.05, man: 0.3, pie: 0.36, def: 0.08, res: 0.07 },
    CE: { vel: 0.24, fue: 0.18, man: 0.22, pie: 0.06, def: 0.22, res: 0.08 },
    WI: { vel: 0.46, fue: 0.12, man: 0.2, pie: 0.04, def: 0.1, res: 0.08 },
    FB: { vel: 0.3, fue: 0.08, man: 0.24, pie: 0.2, def: 0.12, res: 0.06 },
    AR: { vel: 0.12, fue: 0.12, man: 0.06, pie: 0.02, def: 0.64, res: 0.04 },
    DF: { vel: 0.16, fue: 0.14, man: 0.16, pie: 0.04, def: 0.4, res: 0.1 },
    VO: { vel: 0.2, fue: 0.08, man: 0.32, pie: 0.12, def: 0.16, res: 0.12 },
    DL: { vel: 0.24, fue: 0.08, man: 0.26, pie: 0.34, def: 0.02, res: 0.06 },
};
const FORWARDS: Pos[] = ['PI', 'HO', 'SL', 'TL'];
/** El Pie de un forward no cuenta en su valoración, así que no sube con ella: qué parte le queda del que tendría un tres cuartos de su nivel. */
const FOOT: Partial<Record<Pos, number>> = { PI: 0.35, HO: 0.42, SL: 0.35, TL: 0.5 }, NO_FOOT = 16;
export const footOf = (pos: Pos) => FOOT[pos] ?? 1;
/** Un Pie como el de un tres cuartos, llevado a lo que patea ese puesto. */
export const footIn = (pos: Pos, v: number) => NO_FOOT + (v - NO_FOOT) * footOf(pos);
export const POSITIONS: Record<Sport, Pos[]> = {
    rugby: ['PI', 'HO', 'SL', 'TL', 'MS', 'AP', 'CE', 'WI', 'FB'],
    hockey: ['AR', 'DF', 'VO', 'DL'],
};
export const skillWeight = (pos: Pos, k: SkillKey) => W[pos][k];

export interface Look { skin: string; hair: string; style: 0 | 1 | 2 | 3; /** El número de la cara (faces.ts). */ f?: number }
export type Esp = 'navidad' | 'anio' | 'figura' | 'mejor' | 'semana' | 'tots';
export interface Player {
    id: string;
    first: string;
    last: string;
    pos: Pos;
    /** El otro puesto en el que rinde, elegido a mano. Null: ninguno. Sin el dato sale de quién es (`otroPuesto`). */ pos2?: Pos | null; /** El tercero, siempre aprendido o elegido a mano. */ pos3?: Pos | null; /** El puesto que está aprendiendo, y cuántas fechas le faltan. */ ap?: { pos: Pos; n: number };
    age: number;
    sk: Skills;
    /** Techo de la valoración: el entrenamiento no lo pasa. */
    pot: number;
    /** Lo que jugó en la temporada, en partidos enteros: la mitad de uno cuenta 0,5. */
    min?: number;
    /** Los puntos que le puso el usuario con las mejoras de los sobres (`season/mejoras.ts`): ya están sumados en `sk`. */ mej?: Partial<Record<SkillKey, number>>;
    /** De qué club real llegó, si salió de un sobre. */ club?: string;
    /** 0-100. Baja con los partidos y vuelve con el descanso. */
    energy: number;
    /** Fechas que le quedan afuera, por lesión o por sanción. */
    inj: number;
    /** Lo que lo tiene afuera es una sanción. */ ban?: boolean;
    /** Está con su selección: la sigla. Con `SRA`, en su franquicia del Super Rugby Américas. */ sel?: string;
    /** Partidos con la selección desde que está en el club. */ caps?: number;
    look: Look;
    /** País, si vino de afuera. */
    from?: string;
    /** Una leyenda del rugby (`legends.ts`): tiene su carta y no se vende en el mercado de traspasos. */
    leg?: 1;
    /** Carta especial: el regalo de Navidad, el de Año Nuevo, la figura del club o uno de lo mejor del año. No se vende ni se repite en los sobres, salvo la del equipo de la temporada (`tots.ts`), que se vende. */ esp?: Esp;
    /** Cómo se llamaba, si le cambiaron el nombre: nombre y apellido. */ aka?: [string, string];
    /** El nombre lo escribió alguien, o es un inventado que llegó por el mercado: se muestra con la inicial. */ ini?: 1;
    /** Temporada en curso. */
    pj: number;
    goals: number;
}

/** Quién es, para no repetir gente: inicial y apellido. No se muestra: para eso está `nameOf`. */
export const claveOf = (p: Pick<Player, 'first' | 'last'>) => { const i = initialOf(p); return i ? `${i}. ${p.last}` : p.last; };
type Nombrado = Pick<Player, 'first' | 'last'> & Partial<Pick<Player, 'id' | 'aka' | 'ini'>>;
/** Si el nombre lo escribió una persona: ahí la inicial se ve. */
const escrito = (p: Nombrado) => !!p.ini || !!p.aka || !!p.id?.startsWith('creado-');
/** Si es de los que arma el juego: tiene nombre de pila. Los de los planteles traen solo la inicial («J», «J2»), y esa no se muestra. */
const inventado = (p: Nombrado) => !!p.first && !/^\p{L}\d*$/u.test(p.first.trim());
/** Inicial y apellido que se leen. La inicial falta si es uno de los planteles. */
export function leido(p: Nombrado): readonly [string, string] { return escrito(p) ? [initialOf(p), p.last] : apodo(p.first, p.last) ?? [inventado(p) ? initialOf(p) : '', p.last]; }
/** Cómo se lo nombra en todo el juego: el apellido. Con la inicial, si lo inventó el juego o el nombre lo puso alguien. */
export const nameOf = (p: Nombrado) => { const [i, last] = leido(p); return i ? `${i}. ${last}` : last; };
/** Lo único del nombre de pila que se muestra. */
export const initialOf = (p: Pick<Player, 'first'>) => ([...p.first.trim()][0] ?? '').toUpperCase();
/** Por qué no puede jugar, en una palabra. */
export const awayWord = (p: Pick<Player, 'ban' | 'sel'>) => (p.sel === 'SRA' ? 'Super Rugby' : p.sel === '7S' ? 'Seven' : p.sel ? 'Selección' : p.ban ? 'Suspensión' : 'Lesión');
/** Para la pizarra, donde no entra un apellido doble: queda el primero, con su partícula (De Vértiz, Di Capua). */
export const boardName = (p: Nombrado) => { const [i, all] = leido(p), last = /^(?:(?:de|del|di|da|la|las|los|van|von|der|den|du|le|mac|san|santa|st\.?)\s+)*\S+/i.exec(all)?.[0] ?? all; return i ? `${i}. ${last}` : last; };

export function ovrIn(sk: Skills, pos: Pos): number {
    let v = 0;
    for (const k of SKILL_KEYS) v += sk[k] * W[pos][k];
    return v;
}
export const ovr = (p: Player) => Math.round(ovrIn(p.sk, p.pos));

/** De qué más puede jugar cada uno: los puestos que se parecen. */
const PRIMOS: Record<Pos, Pos[]> = { PI: ['HO'], HO: ['PI', 'TL'], SL: ['TL'], TL: ['SL', 'HO'], MS: ['AP'], AP: ['CE', 'FB'], CE: ['WI', 'AP'], WI: ['FB', 'CE'], FB: ['WI', 'AP'], AR: [], DF: ['VO'], VO: ['DF', 'DL'], DL: ['VO'] };
/** Uno de cada tres rinde en dos puestos. No se sortea ni se guarda: sale de quién es, y lo acompaña aunque cambie de club. */
export function otroPuesto(p: Pick<Player, 'pos' | 'pos2' | 'last' | 'aka' | 'look'>): Pos | null {
    if (p.pos2 !== undefined) return p.pos2 && p.pos2 !== p.pos && p.pos !== 'AR' && p.pos2 !== 'AR' && W[p.pos2] ? p.pos2 : null;
    const l = PRIMOS[p.pos]; if (!l.length) return null;
    const h = hashSeed(`puesto:${p.aka?.[1] ?? p.last}|${p.look?.skin}|${p.look?.hair}|${p.pos}`);
    return h % 3 ? null : l[Math.floor(h / 3) % l.length];
}
/** Si ese puesto es uno de los suyos. */
/** Los puestos que cada uno puede sumar: solo los que se complementan con el suyo. Un centro puede ser tercera línea; un wing, no. */
export const COMPLEMENTOS: Record<Pos, Pos[]> = { PI: ['HO', 'SL'], HO: ['PI', 'TL'], SL: ['TL', 'PI'], TL: ['SL', 'HO', 'CE'], MS: ['AP', 'WI'], AP: ['CE', 'FB', 'MS'], CE: ['AP', 'WI', 'FB', 'TL'], WI: ['FB', 'CE', 'MS'], FB: ['WI', 'AP', 'CE'], AR: [], DF: ['VO'], VO: ['DF', 'DL'], DL: ['VO'] };
/** El tercer puesto, si tiene. */
export function tercerPuesto(p: Pick<Player, 'pos' | 'pos2' | 'pos3' | 'last' | 'aka' | 'look'>): Pos | null { const q = p.pos3; return q && q !== p.pos && q !== 'AR' && p.pos !== 'AR' && W[q] && q !== otroPuesto(p) ? q : null; }
/** De qué juega, del que mejor le sale al que menos: hasta tres. */
export const susPuestos = (p: Pick<Player, 'pos' | 'pos2' | 'pos3' | 'last' | 'aka' | 'look'>): Pos[] => [p.pos, otroPuesto(p), tercerPuesto(p)].filter((q): q is Pos => !!q);
/** Los que todavía puede sumar. */
export const porAprender = (p: Player): Pos[] => { const ya = susPuestos(p); return COMPLEMENTOS[p.pos].filter((q) => !ya.includes(q)); };
/** Suma un puesto: el segundo si no tenía y, si no, el tercero. Con tres, el nuevo ocupa el lugar del último. */
export function conPuesto<T extends Player>(p: T, pos: Pos): T { const otro = otroPuesto(p), q = { ...p, pos2: otro ?? pos, pos3: otro ? pos : null }; delete q.ap; return q; }
/** Pasa a jugar de uno de los que ya sabe: el de antes queda segundo. */
export function pasaA<T extends Player>(p: T, pos: Pos): T { const l = susPuestos(p); if (!l.includes(pos) || p.pos === pos) return p; const [a, b] = l.filter((q) => q !== pos); return { ...p, pos, pos2: a, pos3: b ?? null }; }
export const juegaDe = (p: Player, pos: Pos) => susPuestos(p).includes(pos);
/** Cuánto pierde, como mucho, en su otro puesto. */
const SEGUNDO = 2, /** Y en el tercero. */ TERCERO = 4;

/** Lo que rinde un jugador en un puesto que puede no ser el suyo. */
export function ovrAt(p: Player, pos: Pos): number {
    const raw = ovrIn(p.sk, pos);
    if (p.pos === pos) return Math.round(raw);
    if (juegaDe(p, pos)) { const own = ovrIn(p.sk, p.pos); return Math.round(Math.max(own - (otroPuesto(p) === pos ? SEGUNDO : TERCERO), Math.min(own, raw))); }
    if ((p.pos === 'AR') !== (pos === 'AR')) return Math.round(Math.min(raw, 30));
    const near = FORWARDS.includes(p.pos) === FORWARDS.includes(pos);
    return Math.round(raw - (near ? 3 : 9));
}

/* ---------- formaciones ---------- */
/** x: 0 = línea propia, 1 = línea rival (en posición de base). z: -1 a 1, de banda a banda. */
export interface Slot { pos: Pos; x: number; z: number; label: string; /** Qué puesto del XV cumple (0 a 14), cuando no coincide con su lugar en la lista. */ num?: number }
const rs = (pos: Pos, x: number, z: number, label: string): Slot => ({ pos, x, z, label });
export const RUGBY_SLOTS: Slot[] = [
    rs('PI', 0.86, -0.3, '1'), rs('HO', 0.88, 0, '2'), rs('PI', 0.86, 0.3, '3'),
    rs('SL', 0.72, -0.16, '4'), rs('SL', 0.72, 0.16, '5'),
    rs('TL', 0.62, -0.46, '6'), rs('TL', 0.62, 0.46, '7'), rs('TL', 0.58, 0, '8'),
    rs('MS', 0.45, -0.16, '9'), rs('AP', 0.37, 0.14, '10'),
    rs('WI', 0.24, -0.84, '11'), rs('CE', 0.29, -0.4, '12'), rs('CE', 0.27, 0.42, '13'), rs('WI', 0.24, 0.84, '14'), rs('FB', 0.1, 0, '15'),
];
/** El seven: tres forwards, el medio, el apertura, un centro y el que barre atrás. Va aparte: no es una formación del XV. */
export const SEVEN = 'seven';
const s7 = (pos: Pos, x: number, z: number, label: string, num: number): Slot => ({ pos, x, z, label, num });
export const SEVEN_SLOTS: Slot[] = [
    s7('TL', 0.86, -0.4, '1', 0), s7('HO', 0.88, 0, '2', 1), s7('TL', 0.86, 0.4, '3', 2),
    s7('MS', 0.5, -0.12, '4', 8), s7('AP', 0.4, 0.2, '5', 9), s7('CE', 0.34, 0.62, '6', 11), s7('WI', 0.2, -0.6, '7', 14),
];
const line = (pos: Pos, x: number, n: number, w = 0.72): Slot[] =>
    Array.from({ length: n }, (_, i) => rs(pos, x + (n > 2 && (i === 0 || i === n - 1) ? 0.03 : 0), n === 1 ? 0 : -w + (2 * w * i) / (n - 1), POS_LABEL[pos]));
const hockeyShape = (...rows: [Pos, number, number, number?][]): Slot[] => [rs('AR', 0.02, 0, 'Arco'), ...rows.flatMap(([p, x, n, w]) => line(p, x, n, w))];
export const FORMATIONS: Record<Sport, { id: string; label: string; hint: string; slots: Slot[] }[]> = {
    rugby: [{ id: 'xv', label: 'XV', hint: 'Ocho forwards y siete tres cuartos.', slots: RUGBY_SLOTS }],
    hockey: [
        { id: '433', label: '4-3-3', hint: 'Equilibrada, con tres arriba.', slots: hockeyShape(['DF', 0.2, 4], ['VO', 0.47, 3, 0.56], ['DL', 0.74, 3, 0.64]) },
        { id: '343', label: '3-4-3', hint: 'Más gente en el medio, menos atrás.', slots: hockeyShape(['DF', 0.18, 3, 0.56], ['VO', 0.45, 4], ['DL', 0.75, 3, 0.64]) },
        { id: '442', label: '4-4-2', hint: 'Ordenada: dos líneas de cuatro.', slots: hockeyShape(['DF', 0.19, 4], ['VO', 0.45, 4], ['DL', 0.72, 2, 0.3]) },
        { id: '532', label: '5-3-2', hint: 'Cerrada atrás y de contra.', slots: hockeyShape(['DF', 0.17, 5], ['VO', 0.42, 3, 0.5], ['DL', 0.75, 2, 0.3]) },
        { id: '334', label: '3-3-4', hint: 'Todo arriba: se sufre atrás.', slots: hockeyShape(['DF', 0.2, 3, 0.56], ['VO', 0.48, 3, 0.52], ['DL', 0.77, 4, 0.76]) },
    ],
};
/** El ten: cinco forwards y cinco backs. Y el doce: se suman dos terceras. Cada uno con el número que lleva en el quince. */
export const TEN = 'ten', DOCE = 'doce';
const conNum = (...l: [number, string][]): Slot[] => l.map(([num, label]) => ({ ...RUGBY_SLOTS[num], label, num }));
const TEN_SLOTS = conNum([0, '1'], [1, '2'], [2, '3'], [3, '4'], [4, '5'], [8, '6'], [9, '7'], [11, '8'], [13, '9'], [14, '10']);
const DOCE_SLOTS = conNum([0, '1'], [1, '2'], [2, '3'], [3, '4'], [4, '5'], [7, '6'], [8, '7'], [9, '8'], [10, '9'], [11, '10'], [13, '11'], [14, '12']);
const CORTAS: Record<string, Slot[]> = { [SEVEN]: SEVEN_SLOTS, [TEN]: TEN_SLOTS, [DOCE]: DOCE_SLOTS };
/** Con cuántos se juega. Es la formación del club: de ahí salen los titulares, la pizarra y el partido. */
export const MODALIDADES: { id: string; label: string; n: number }[] = [{ id: SEVEN, label: 'De 7', n: 7 }, { id: TEN, label: 'De 10', n: 10 }, { id: DOCE, label: 'De 12', n: 12 }, { id: 'xv', label: 'De 15', n: 15 }];
export const esCorta = (formation: string) => Object.hasOwn(CORTAS, formation);
export const slotsOf = (sport: Sport, formation: string): Slot[] => (esCorta(formation) ? CORTAS[formation] : (FORMATIONS[sport].find((f) => f.id === formation) ?? FORMATIONS[sport][0]).slots);
export const STARTERS: Record<Sport, number> = { rugby: 15, hockey: 11 };
export const BENCH: Record<Sport, number> = { rugby: 8, hockey: 5 };
const BENCH_POS: Record<Sport, Pos[]> = {
    rugby: ['PI', 'HO', 'PI', 'SL', 'TL', 'MS', 'AP', 'CE'],
    hockey: ['AR', 'DF', 'DF', 'VO', 'DL'],
};

/** Las perillas de la táctica, de 0 a 1. 0,5 es lo parejo. */
export interface Tactics { formation: string; ancho: number; ritmo: number; presion: number; pie: number; /** Las jugadas elegidas para el ruck, el scrum y el line (`match/pizarra.ts`). Sin esto, las de siempre. */ jugadas?: Partial<Record<'ruck' | 'scrum' | 'line', string[]>>; /** Las que dibujó la persona (`match/dibujadas.ts`). */ propias?: Dibujada[]; /** Cómo se para la defensa del quince (`match/defensas.ts`). Sin esto, pareja. */ defensa?: Defensa }
export type Defensa = 'pareja' | 'deslizada' | 'cerrada' | 'fondo';
/** Tres backs: dónde se paran (al costado y para atrás de la pelota), hasta dónde corren (al costado y para adelante) y quién la recibe, en orden. */
export interface Dibujada { id: 'd1' | 'd2' | 'd3'; n: string; de: [number, number][]; a: [number, number][]; pases: number[] }
export const defaultTactics = (sport: Sport): Tactics => ({ formation: FORMATIONS[sport][0].id, ancho: 0.5, ritmo: 0.5, presion: 0.5, pie: 0.5 });

/* ---------- gente ---------- */
export const SKIN = ['#f1c9a5', '#e5b48c', '#d39b72', '#b97f57', '#8f5d3c', '#5f3b26'];
const DARK = ['#1b1512', '#231a1c', '#120e0d', '#2a1d16', '#1b1512', '#33231a'];
export const HAIR = ['#1b1512', '#33231a', '#5a3b22', '#8a5a2b', '#c69a52', '#231a1c'];

export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

/** Los clubes de estos países le prestan gente, por su nombre, a los equipos históricos de la región: esos no cambian. */
const PRESTAN = /^(py|br|co)-/, HISTORICOS = ['club-olimpia-lions', 'club-cobras-brasil', 'club-corinthians', 'club-cafeteros-pro'];
let fijos: Set<string> | null = null;
const fijo = (club: string, p: Player) => PRESTAN.test(club) && (fijos ??= new Set(HISTORICOS.flatMap((id) => Object.values(squadOf(id) ?? {}).flat().map((q) => `${q.first} ${q.last}`)))).has(`${p.first} ${p.last}`);
/** Le pone a un inventado un apellido del banco largo. Sale de quién es, sin gastar azar: con más apellidos en la lista, todo lo demás del jugador queda igual. */
function apellidar(p: Player, gender: Gender, from: string, used?: Set<string>): Player {
    const l = moreLasts(from, gender), at = hashSeed(`apellido:${p.id}:${p.first} ${p.last}:${p.age}:${p.pot}:${p.look.f}`) % l.length; let n = 0;
    while (n < l.length && used?.has(l[(at + n) % l.length])) n++;
    const last = l[(at + n) % l.length]; used?.add(last); return { ...p, last };
}
export const makePlayer = (rng: Rng, id: string, pos: Pos, level: number, gender: Gender, age?: number, from = 'ARG'): Player => apellidar(crudo(rng, id, pos, level, gender, age, from), gender, from);
/** El jugador con un apellido de la lista corta. Los planteles lo usan así para sacar el azar siempre en el mismo orden, y después lo apellidan. */
function crudo(rng: Rng, id: string, pos: Pos, level: number, gender: Gender, age?: number, from = 'ARG'): Player {
    const folk = folkOf(from);
    const a = age ?? rng.int(18, 33);
    const target = clamp(level + rng.normal(0, 3.2, -7, 7), 15, 97);
    const sk = {} as Skills;
    // Cada puesto tira para lo suyo: lo que más pesa en su valoración sale más alto.
    for (const k of SKILL_KEYS) sk[k] = target + (W[pos][k] - 0.167) * 58 + rng.normal(0, 5, -10, 10);
    const shift = target - ovrIn(sk, pos);
    for (const k of SKILL_KEYS) sk[k] = Math.round(clamp(k === 'pie' ? footIn(pos, sk[k] + shift) : sk[k] + shift, 12, 99));
    const now = Math.round(ovrIn(sk, pos));
    const first = rng.pick(folk[gender]), last = rng.pick(lastNames(from, gender));
    return {
        id, first, last, pos, age: a, sk,
        pot: Math.round(clamp(now + (a <= 20 ? rng.int(6, 18) : a <= 24 ? rng.int(3, 11) : a <= 28 ? rng.int(1, 5) : 0), now, 98)),
        energy: 100, inj: 0, pj: 0, goals: 0,
        look: { skin: rng.weighted(SKIN, (s) => folk.skin[SKIN.indexOf(s)]), hair: rng.pick(folk.dark ? DARK : HAIR), style: (gender === 'f' ? 3 : rng.int(0, 2)) as Look['style'], f: hashSeed(`cara:${id}:${first} ${last}`) },
    };
}

/** La gente de verdad, si el plantel del club es conocido: en cada puesto, en el orden de la lista, con su valoración y su edad. `more`: cuánto se corre el club de su nivel real. `off`: los que no están. */
export function realNames(id: string, squad: Player[], more = 0, off?: Set<string>): Player[] {
    const l = squadOf(id), here = l && off ? Object.fromEntries(Object.entries(l).map(([pos, q]) => [pos, q?.filter((x) => !off.has(`${x.first} ${x.last}`))])) as RealSquad : l;
    return here ? named(squad, here, countryOf(id, id.startsWith('nat-') ? 'sel' : 'pro'), more) : squad;
}
/** Le pone a cada uno el nombre del que sigue en su puesto. Donde la lista no alcanza queda el inventado. */
export function named(squad: Player[], l: RealSquad, home: string, more = 0): Player[] {
    const at: Partial<Record<Pos, number>> = {};
    return squad.map((p) => { const n = at[p.pos] ?? 0, q = l[p.pos]?.[n]; at[p.pos] = n + 1; return q ? asKnown(p, q, home, more) : p; });
}
/** Un jugador de verdad suelto, con su valoración justa y los demás datos de su nombre: es siempre el mismo. */
export function starPlayer(id: string, pos: Pos, q: Known, land: string): Player {
    const p = asKnown(makePlayer(createRng(hashSeed(`suelto:${q.first} ${q.last}:${pos}`)), id, pos, q.ovr, 'm', 28, land), q, land, 0), sk = { ...p.sk };
    // Cerca del tope las habilidades se recortan y la cuenta queda corta: se completa con las que todavía pueden subir.
    for (let n = 0; n < 60; n++) { const by = Math.sign(q.ovr - ovr({ ...p, sk })); if (!by) break; for (const s of SKILL_KEYS) sk[s] = clamp(sk[s] + by, 12, 99); }
    return { ...p, sk, pot: Math.max(q.ovr, p.pot + q.ovr - ovr(p)) };
}
/** `p` con el nombre, la edad, la cara y la valoración de `q`. La cara sale del nombre: es la misma en el club y en la selección. */
function asKnown(p: Player, q: Known, home: string, more: number): Player {
    const sk = { ...p.sk }, want = clamp(q.ovr + more, 20, 98), folk = folkOf(q.from ?? home), rng = createRng(hashSeed(`cara:${q.first} ${q.last}`));
    // Lo suyo: el que pateó a los palos patea mejor, y el que apoyó muchos tries corre más.
    const foot = q.tag === 'k' ? 1 : footOf(p.pos); // el forward que patea a los palos, patea
    if (q.tag === 'k') sk.pie = NO_FOOT + (sk.pie - NO_FOOT) / footOf(p.pos) + 10; if (q.tag === 't') sk.vel += 6;
    for (let k = 0; k < 3; k++) { const by = want - ovrIn(sk, p.pos); for (const s of SKILL_KEYS) sk[s] = clamp(sk[s] + by * (s === 'pie' ? foot : 1), 12, 99); }
    for (const s of SKILL_KEYS) sk[s] = Math.round(sk[s]);
    const now = Math.round(ovrIn(sk, p.pos)), up = q.tag === 'J' ? 20 : q.tag === 'j' ? 14 : q.age <= 20 ? 10 : q.age <= 24 ? 6 : q.age <= 27 ? 2 : 0;
    const out: Player = { ...p, first: q.first, last: q.last, age: q.age, sk, pot: clamp(now + up, now, 98), look: { skin: rng.weighted(SKIN, (s) => folk.skin[SKIN.indexOf(s)]), hair: rng.pick(folk.dark ? DARK : HAIR), style: (p.look.style === 3 ? 3 : rng.int(0, 2)) as Look['style'], f: hashSeed(`cara:${q.first} ${q.last}`) } };
    if (q.from === 'ARG') delete out.from; else if (q.from) out.from = q.from;
    return out;
}
/** Los puestos en los que al club le sobra gente después de armar el plantel, del más al menos poblado. */
export function spare(id: string, squad: Player[]): Pos[] {
    const l = squadOf(id), left = (p: Pos) => (l?.[p]?.length ?? 0) - squad.filter((q) => q.pos === p).length;
    return l ? POSITIONS.rugby.filter((p) => left(p) > 0).sort((a, b) => left(b) - left(a)) : [];
}

/** Un plantel completo: primero los titulares en el orden de la formación, después el banco. `off`: los del plantel real que no están; entran los que siguen y el equipo queda con la misma fuerza. */
export function makeSquad(sport: Sport, seed: string, level: number, gender: Gender, formation: string, extra = 0, from: string | string[] = 'ARG', off?: Set<string>): Player[] {
    if (off) {
        const all = makeSquad(sport, seed, level, gender, formation, extra, from), l = crew(sport, seed, level, gender, formation, extra, from, off);
        return moved(l, teamLevel(sport, all, formation) - teamLevel(sport, l, formation), 99).map((p) => ({ ...p, pot: Math.max(p.pot, ovr(p)) }));
    }
    return crew(sport, seed, level, gender, formation, extra, from);
}
function crew(sport: Sport, seed: string, level: number, gender: Gender, formation: string, extra: number, from: string | string[], off?: Set<string>): Player[] {
    const rng = createRng(hashSeed(`plantel:${sport}:${seed}`));
    const pos = [...slotsOf(sport, formation).map((s) => s.pos), ...BENCH_POS[sport]];
    for (let i = 0; i < extra; i++) pos.push(rng.pick(POSITIONS[sport]));
    const used = new Set<string>(), land = (i: number) => (typeof from === 'string' ? from : from[i % from.length]);
    const lasts = new Set<string>();
    return realNames(sport === 'rugby' ? seed : '', pos.map((p, i) => {
        const pl = crudo(rng, `${seed}-${i}`, p, i < STARTERS[sport] ? level : level - 4, gender, undefined, land(i));
        for (let n = 0; used.has(pl.last) && n < 12; n++) pl.last = rng.pick(lastNames(land(i), gender));
        // Se acabaron los apellidos: el que repite, al menos, se llama distinto.
        const pila = folkOf(land(i))[gender];
        for (let n = 1; n < pila.length && used.has(`${pl.first} ${pl.last}`); n++) pl.first = pila[(pila.indexOf(pl.first) + 1) % pila.length];
        used.add(pl.last); used.add(`${pl.first} ${pl.last}`);
        if (fijo(seed, pl)) { lasts.add(pl.last); return pl; }
        return apellidar(pl, gender, land(i), lasts);
    }), level - (levelFrom(seed) ?? level), off);
}

/** Cuántos tiene el plantel de un equipo armado a mano. */
export const FULL = 30;
/** Los puestos de la reserva, hasta llegar a los 30. */
const RESERVE_POS: Record<Sport, Pos[]> = { rugby: ['HO', 'SL', 'TL', 'WI', 'MS', 'FB', 'PI'], hockey: ['DF', 'DF', 'VO', 'VO', 'DL', 'DL', 'AR', 'DF', 'VO', 'DL', 'DF', 'VO', 'DL', 'DF'] };
/** El plantel de un equipo creado: 30 jugadores inventados, con nombres y apellidos de `land`. Nunca sale gente de los clubes. */
export function genericSquad(sport: Sport, seed: string, level: number, gender: Gender, formation: string, land = 'ARG'): Player[] {
    const main = makeSquad(sport, `generico:${seed}`, level, gender, formation, 0, land), rng = createRng(hashSeed(`reserva:${sport}:${seed}`)), used = new Set(main.map((p) => p.last)), names = moreLasts(land, gender), out = main.slice();
    for (let i = 0; out.length < FULL; i++) {
        const p = makePlayer(rng, `generico:${seed}-r${i}`, RESERVE_POS[sport][i % RESERVE_POS[sport].length], level - 7, gender, undefined, land);
        for (let n = 0; used.has(p.last) && n < 20; n++) p.last = rng.pick(names);
        used.add(p.last); out.push(p);
    }
    return out;
}

/* ---------- recambio ---------- */
/** Los que siguen al banco en la consideración: de ahí sale una convocatoria de 30 o 33. */
const FILL: Pos[] = ['PI', 'HO', 'SL', 'TL', 'WI', 'MS', 'CE', 'PI', 'AP', 'FB', 'PI', 'HO', 'SL', 'TL', 'TL', 'WI', 'WI', 'CE'];
const XV_POS: Pos[] = [...RUGBY_SLOTS.map((s) => s.pos), ...BENCH_POS.rugby, ...FILL];
/** El jugador de verdad que ocupa hoy el lugar `i` de una selección. */
const knownAt = (id: string, i: number): Known | undefined => (id.startsWith('nat-') ? squadOf(id)?.[XV_POS[i]]?.[XV_POS.slice(0, i).filter((p) => p === XV_POS[i]).length] : undefined);
/** En qué momento de su ciclo está el puesto `i` de una selección: cada jugador dura entre 9 y 13 años. Los de verdad (`gen` -1) siguen hasta los 33 a 36 y después dejan el lugar. */
export function cycleOf(id: string, i: number, year: number): { gen: number; t: number; span: number } {
    const h = hashSeed(`ciclo:${id}:${i}`), span = 9 + (h % 5), q = knownAt(id, i);
    if (q) {
        const end = Math.max(33 + ((h >>> 4) % 4), q.age + 1 + ((h >>> 6) % 2)), k = year - BASE_YEAR - (end - q.age);
        return k < 0 ? { gen: -1, t: Math.max(1, year - BASE_YEAR + q.age - 19), span: end - 19 } : { gen: Math.floor(k / span), t: k % span, span };
    }
    const k = year - 2000 + ((h >>> 8) % span);
    return { gen: Math.floor(k / span), t: k % span, span };
}
/** Cuánto le falta o le sobra a un jugador por la edad: crece hasta los 27 y afloja desde los 31. */
const prime = (age: number) => (age < 27 ? (age - 27) * 0.9 : age > 31 ? (31 - age) * 0.8 : 0);
/**
 * El plantel de una selección en un año dado. No se guarda: sale del año, así que el mismo jugador debuta, crece,
 * llega a su techo y deja el lugar a otro, con cualquier partida guardada. Con `wide`, todos los convocables.
 */
export function squadIn(sport: Sport, club: Club, level: number, formation: string, year: number, wide = false): Player[] {
    const from = countryOf(club.id, club.group), names = moreLasts(from, club.gender), pila = folkOf(from)[club.gender], first = hashSeed(`apellidos:${club.id}`) % names.length;
    const base = [...slotsOf(sport, formation).map((s) => s.pos), ...BENCH_POS[sport]], out: Player[] = [], real = sport === 'rugby' && club.gender === 'm', used = new Set<string>();
    const all = (real && Object.values(squadOf(club.id) ?? {}).flat()) || [];
    for (const q of all) used.add(`${q.first} ${q.last}`);
    [...base, ...(wide && sport === 'rugby' ? FILL : [])].forEach((pos, i) => {
        const { gen, t, span } = cycleOf(club.id, i, year), rng = createRng(hashSeed(`${sport}:${club.id}:${i}:${gen}`)), q = gen < 0 ? knownAt(club.id, i) : undefined;
        const x = t / (span - 1), curve = x < 0.6 ? -4 + x * 10 : 2 - (x - 0.6) * 7;
        // Siempre con la misma edad al crearlo: así el azar no cambia y es la misma persona todos los años.
        const p = makePlayer(rng, `${club.id}-${i}-${q ? 'r' : gen}`, pos, level + curve - (i < STARTERS[sport] ? 0 : i < base.length ? 4 : 6), club.gender, 20, from), now = ovr(p);
        if (q) { const age = q.age + year - BASE_YEAR; out.push(asKnown(p, { ...q, age }, from, level - (levelFrom(club.id) ?? level) + prime(age) - prime(q.age))); return; }
        // El nombre de pila corre a otro paso que el apellido: no se juntan dos iguales en el mismo plantel.
        const last = names[(first + i + gen * 5) % names.length]; let k = (first + i * 3 + gen * 16) % pila.length;
        if (all.length || i >= base.length) for (let n = 0; n < pila.length && used.has(`${pila[k]} ${last}`); n++) k = (k + 1) % pila.length;
        used.add(`${pila[k]} ${last}`);
        out.push({ ...p, first: pila[k], last, age: 19 + (hashSeed(p.id) % 4) + t, pot: Math.max(now, Math.round(now + (1 - x) * 6)) });
    });
    return out;
}

/* ---------- equipos ---------- */
export interface Club {
    id: string; name: string; short: string; kit: Kit; /** En la escala mundial (`scale.ts`), igual que el plantel si tiene uno propio. */ level: number; gender: Gender;
    /** `esp`: los que no juegan ninguna liga (`especiales.ts`). `uni`: los seleccionados de las uniones (`uniones.ts`). */
    group: 'club' | 'pro' | 'sel' | 'propio' | 'esp' | 'uni';
    /** Equipos armados a mano: el plantel con sus nombres. */
    squad?: Player[];
    tactics?: Tactics;
    /** El lugar de donde salen los apellidos, si el equipo se armó a mano. */
    land?: string;
    /** De qué región salen sus jugadores, si es una franquicia creada a mano. */
    zona?: string;
    /** El estadio, si se lo retocó. */
    ground?: Ground;
    /** El clásico que se le eligió, por id. Si ese club ya no está, no cuenta. */
    clasico?: string;
}
/** De qué país es el plantel. Los clubes profesionales tienen uno de cada cinco de afuera. */
export function origin(club: Club): string | string[] {
    if (club.land) return club.land;
    const home = countryOf(club.id, club.group);
    if (club.group !== 'pro' || squadOf(club.id)) return home;
    const rng = createRng(hashSeed(`afuera:${club.id}`)), away = ABROAD.filter((q) => q !== home);
    return Array.from({ length: 23 }, (_, i) => (i % 5 === 3 ? rng.pick(away) : home));
}
/** Lo que entra a la cancha. */
export interface MatchTeam { id: string; name: string; short: string; kit: Kit; players: Player[]; tactics: Tactics; stadium: number; ground?: Ground; /** El seleccionado de una unión: su gente es de clubes amateurs, aunque su id no lo diga. */ amateur?: true; /** Cómo se lee en la ficha una habilidad de estos jugadores, si no es tal cual: lo que suma y por cuánto multiplica. */ ficha?: [number, number] }

/* ---------- colores ---------- */
export const rgb = (hex: string): [number, number, number] => {
    const n = parseInt(hex.slice(1), 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
export const lum = (hex: string) => { const [r, g, b] = rgb(hex); return 0.299 * r + 0.587 * g + 0.114 * b; };
const lejos = (a: string, b: string) => { const p = rgb(a), q = rgb(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) > 0.35; };
const blanco = (h: string) => Math.min(...rgb(h)) > 0.85, vivo = (h: string) => { const l = rgb(h); return Math.max(...l) - Math.min(...l) > 0.27; };
/** El dibujo que se ve: unos aros o bastones con tercer color son tricolores. El `pattern` del club no cambia, porque de él sale el escudo. */
export const dibujo = (k: Kit): Pattern => (k.c && k.pattern === 'aros' ? 'tres' : k.c && k.pattern === 'bastones' ? 'tresb' : k.pattern);
/** El tercer color de una camiseta de tres: el elegido, el del pantalón si es otro, o el que se despega de los dos. */
export const tercero = (k: Kit): string => k.c ?? ([k.shorts, '#f4f4f4', '#14201b', '#c8102e'].find((h) => lejos(h, k.a) && lejos(h, k.b)) ?? k.a);
/** La camiseta con otro dibujo. Los aros y los bastones de dos colores pierden el tercero: con él serían los tricolores. */
export function conDibujo(k: Kit, pattern: Pattern): Kit { const { c, ...q } = k; return { ...q, pattern, ...(pattern === 'aros' || pattern === 'bastones' ? {} : pattern === 'tres' || pattern === 'tresb' ? { c: tercero(k) } : c ? { c } : {}) }; }
/** Los clubes a rayas horizontales de dos colores con pantalón de otro llevan los tres en la camiseta. Los de camiseta con blanco quedan como están: ahí el pantalón oscuro no es un color del club. `DOS`: los que son de dos y se reconocen por eso. */
const DOS = /hindu|belgrano|regatas-de-bella/;
const tricolor = (id: string, k: Kit): Kit => (!DOS.test(id) && k.pattern === 'aros' && !blanco(k.a) && !blanco(k.b) && (blanco(k.shorts) || vivo(k.shorts)) && lejos(k.shorts, k.a) && lejos(k.shorts, k.b) ? { ...k, c: k.shorts } : k);
/** Una selección de camiseta oscura cambia por una blanca, como en la cancha. Si su segundo color ya es claro, alcanza con darla vuelta. */
const whiteAway = (a: string, b: string) => lum(a) < 0.5 && lum(b) < 0.85;
/** Puestos a mano, en la escala de los datos: mandan sobre lo que sale de los planteles. Tala va a la par de Newman: son los dos mejores del país. */
const FIXED: Record<string, number> = { 'ar-tala-rugby-club': 89 };
/** El nivel como está cargado, antes de poner a los países a la par (`nivel-mundial.ts`). */
const cargado = (sport: Sport, r: string) => { const id = r.slice(0, r.indexOf('|')); return (sport === 'rugby' ? FIXED[id] ?? levelFrom(id) : undefined) ?? Number(r.split('|')[7]); };
const rawIn = (sport: Sport, r: string) => { const v = cargado(sport, r); return sport === 'rugby' ? v + ajuste(r.slice(0, r.indexOf('|')), v) : v; };
const parse = (sport: Sport, rows: string[]): Club[] => rows.map((r) => {
    const [id, name, short, a, b, shorts, pattern, , gender, group] = r.split('|'), raw = rawIn(sport, r), otro = group === 'sel' ? undefined : puesto(sport, id);
    return { id, name: otro?.[0] ?? name, short: otro?.[1] ?? short, kit: SRA_KITS[id] ?? REAL_KITS[id] ?? { ...(group === 'sel' ? { a, b, shorts, pattern: (pattern || 'liso') as Pattern } : tricolor(id, { a, b, shorts, pattern: (pattern || 'liso') as Pattern })), ...(group === 'sel' && whiteAway(a, b) ? { alt: { a: '#f4f4f4', b: a, shorts: a, pattern: 'liso' as Pattern } } : {}) }, level: isAmateur(sport, id) ? shownLocal(raw) : raw, gender: gender as Gender, group: group as Club['group'] };
});
const withWorld = (sport: Sport, rows: string[]) => [...rows, ...worldRows(sport, new Set(rows.map((r) => r.slice(0, r.indexOf('|')))))];
const ROWS: Record<Sport, string[]> = { rugby: withWorld('rugby', RUGBY_ROWS), hockey: withWorld('hockey', HOCKEY_ROWS) };
export const CLUBS: Record<Sport, Club[]> = { rugby: parse('rugby', ROWS.rugby), hockey: parse('hockey', ROWS.hockey) };
for (const s of ['rugby', 'hockey'] as const) anotar(s, ROWS[s]);
const INDEX: Record<Sport, Map<string, Club>> = {
    rugby: new Map(CLUBS.rugby.map((c) => [c.id, c])),
    hockey: new Map(CLUBS.hockey.map((c) => [c.id, c])),
};
// Los que ya no juegan no salen en las listas: solo entran si se los suma al armar el torneo.
const IDOS = [...Object.values(PAST), VINTAGE_TEAMS].flatMap((l) => Object.values(l).map((q) => q.row)), sumarIdos = () => { for (const c of parse('rugby', IDOS)) INDEX.rugby.set(c.id, c); };
anotar('rugby', IDOS); sumarIdos();
/** Pone otros nombres, o los saca. Después hay que volver a aplicar lo retocado a mano (`applyEdits`), que manda sobre esto. */
export function ponerNombres(sport: Sport, n: Nombres = {}) { anotarPuestos(sport, n); if (sport === 'rugby') sumarIdos(); applyEdits(sport, []); }
/** Los equipos retocados a mano reemplazan al del catálogo en todo el juego. Lo que no está en la lista vuelve al original. */
export function applyEdits(sport: Sport, edits: Club[], own: Club[] = []) {
    // Los equipos creados también se encuentran por su id: así pueden jugar en una carrera.
    for (const id of [...INDEX[sport].keys()]) if (id.startsWith('propio-')) INDEX[sport].delete(id);
    for (const c of own) INDEX[sport].set(c.id, c);
    parse(sport, ROWS[sport]).forEach((c, i) => {
        const e = edits.find((q) => q.id === c.id), use = e ? { ...e, id: c.id, gender: c.gender, group: c.group } : c;
        CLUBS[sport][i] = use; INDEX[sport].set(c.id, use);
    });
}
/** Los que pueden llevar un logo de un pack: los del catálogo, menos las selecciones, y los que ya no juegan. */
export const conLogo = (sport: Sport): Club[] => [...CLUBS[sport].filter((c) => c.group !== 'sel'), ...(sport === 'rugby' ? [...INDEX.rugby.values()].filter((c) => yaNoJuega(c.id)) : [])];
/** El club como viene en el catálogo, aunque esté retocado. */
export const originalClub = (sport: Sport, id: string): Club | undefined => { const r = ROWS[sport].find((q) => q.startsWith(`${id}|`)); return r && parse(sport, [r])[0]; };
/** Cómo lo llama el juego, sin ningún complemento. */
export const nombreDelJuego = (sport: Sport, id: string): string | undefined => ROWS[sport].find((q) => q.startsWith(`${id}|`))?.split('|')[1];
const rawOf = (sport: Sport): [string, number][] => ROWS[sport].map((r) => [r.slice(0, r.indexOf('|')), rawIn(sport, r)]);
const RAW: Record<Sport, Map<string, number>> = { rugby: new Map(rawOf('rugby')), hockey: new Map(rawOf('hockey')) };
/** El nivel de un club como está en los datos, aunque esté retocado: el de los amateurs de América, en la escala local. Es el que usan las carreras. */
export const rawLevel = (sport: Sport, id: string): number | undefined => RAW[sport].get(id);
const CARGADO: Record<Sport, Map<string, number>> = { rugby: new Map(ROWS.rugby.map((r) => [r.slice(0, r.indexOf('|')), cargado('rugby', r)])), hockey: RAW.hockey };
/** El nivel con el que se ordenan los clubes en Mi Club, donde cada región vale lo mismo. */
export const levelCargado = (sport: Sport, id: string): number | undefined => CARGADO[sport].get(id);
/** Lo mismo que `rawLevel`, para un nivel cualquiera de ese club: un retocado, o el de un año que viene mejor. */
export function rawFor(sport: Sport, club: Club, level = club.level): number {
    if (!isAmateur(sport, club.id)) return level;
    const raw = rawLevel(sport, club.id);
    return raw === undefined ? toLocal(level) : raw + (level - shownLocal(raw)) / LOCAL_STEP;
}
/** Los que no están en el catálogo y se arman cuando alguien los pide (`season/uniones-sra.ts`). */
let extra: ((id: string) => Club | undefined) | null = null;
export const conExtra = (f: (id: string) => Club | undefined) => { extra = f; };
export const findClub = (sport: Sport, id: string, own: Club[] = []): Club | undefined => own.find((c) => c.id === id) ?? INDEX[sport].get(id) ?? (sport === 'rugby' ? extra?.(id) : undefined);

/** El nivel de un club en la escala que se pide: la local o la mundial. Los que arma el usuario están en la mundial. */
export function levelAs(sport: Sport, club: Club, local: boolean): number {
    const raw = rawFor(sport, club);
    return sport !== 'rugby' || isAmateur(sport, club.id) === local ? raw : local ? toLocal(raw) : toWorld(raw);
}

const STYLES = [0.3, 0.45, 0.55, 0.7];
/** Cada club juega siempre igual: su táctica sale de su nombre. */
export function clubTactics(sport: Sport, club: Club): Tactics {
    if (club.tactics) return club.tactics;
    const rng = createRng(hashSeed(`tactica:${club.id}`));
    return { formation: rng.pick(FORMATIONS[sport]).id, ancho: rng.pick(STYLES), ritmo: rng.pick(STYLES), presion: rng.pick(STYLES), pie: rng.pick(STYLES) };
}
/** El mismo plantel, `by` puntos más arriba o más abajo. */
export const moved = (l: Player[], by: number, top = 99): Player[] => (Math.abs(by) < 0.5 ? l : l.map((p) => { const sk = { ...p.sk }; for (const k of SKILL_KEYS) sk[k] = Math.round(clamp(sk[k] + by * (k === 'pie' ? footOf(p.pos) : 1), Math.min(12, sk[k]), top)); return { ...p, sk }; }));
/** El mismo equipo con todo el plantel `by` puntos más arriba. */
export const reforzado = (t: MatchTeam, by: number): MatchTeam => ({ ...t, players: moved(t.players, by) });
/** Un jugador de la escala local, en la mundial: con la valoración justa que se ve en una carrera. */
export function worldly(p: Player): Player {
    const sk = { ...p.sk }, want = shownLocal(ovr(p)), main = SKILL_KEYS.reduce((a, b) => (W[p.pos][b] > W[p.pos][a] ? b : a));
    for (const k of SKILL_KEYS) sk[k] = clamp(shownLocal(sk[k]), 1, 99);
    // El redondeo de cada habilidad puede correrlo un punto: lo corrige la que más pesa en su puesto.
    for (let n = 0; n < 6; n++) { const by = want - ovr({ ...p, sk }); if (!by) break; sk[main] = clamp(sk[main] + Math.sign(by), 1, 99); }
    return { ...p, sk, pot: Math.max(want, shownLocal(p.pot)) };
}
/** Al revés: un jugador de la escala mundial, en la local. A la cancha entra con 99 como mucho; en una carrera, hasta `LOCAL_TOP`. */
export function locally(p: Player, top = 99): Player {
    const sk = { ...p.sk }, want = ovr(p), main = SKILL_KEYS.reduce((a, b) => (W[p.pos][b] > W[p.pos][a] ? b : a));
    for (const k of SKILL_KEYS) sk[k] = Math.round(clamp(toLocal(sk[k]), 1, top));
    for (let n = 0; n < 6; n++) { const by = want - shownLocal(ovr({ ...p, sk })); if (!by) break; sk[main] = clamp(sk[main] + Math.sign(by), 1, top); }
    // Si esa ya está en el tope, lo completan las demás.
    if (shownLocal(ovr({ ...p, sk })) !== want) Object.assign(sk, exact({ ...p, sk }, want, shownLocal, top).sk);
    return { ...p, sk, pot: Math.round(clamp(toLocal(p.pot), ovr({ ...p, sk }), top)) };
}
/** Un forward guardado cuando pateaban como un tres cuartos, con el Pie de su puesto. Al que lo tiene más alto que su valoración se lo pusieron a propósito: queda igual. */
export const feetOf = (p: Player): Player => (footOf(p.pos) < 1 && p.sk.pie <= ovr(p) + 6 ? { ...p, sk: { ...p.sk, pie: Math.round(footIn(p.pos, p.sk.pie)) } } : p);
/** Lo deja en la valoración justa que se ve, de a una habilidad por vez: moverlas todas juntas puede saltearse un punto. */
export function exact(p: Player, want: number, see: (v: number) => number, top: number): Player {
    const sk = { ...p.sk }, keys = SKILL_KEYS.filter((k) => k !== 'pie' || footOf(p.pos) === 1);
    for (let n = 0; n < 400; n++) { const by = Math.sign(want - see(ovr({ ...p, sk }))); if (!by) break; const k = keys[n % keys.length]; sk[k] = clamp(sk[k] + by, 1, top); }
    return { ...p, sk };
}
/** Un club amateur retocado cuando los retoques se guardaban en la escala local. */
export const editToWorld = (sport: Sport, q: Club): Club => (isAmateur(sport, q.id) ? { ...q, level: clamp(shownLocal(q.level), 1, 99), ...(q.squad ? { squad: q.squad.map(worldly) } : {}) } : q);
/**
 * El mejor equipo: cada puesto es del mejor de los suyos, entre dos parecidos juega el más descansado. A alguien de otro
 * puesto se lo llama solo si en el que falta no queda nadie, y antes a un forward para un lugar de forward. El banco
 * también va por puesto. Al final quedan la reserva y los que no pueden jugar.
 */
export function bestTeam(sport: Sport, squad: Player[], formation: string): Player[] {
    const slots = slotsOf(sport, formation), pool = squad.slice(), out: Player[] = new Array(slots.length), ready = (p: Player) => !p.inj;
    const legs = (p: Player) => (100 - p.energy) * 0.12 + Math.max(0, 62 - p.energy) * 0.4, val = (p: Player, pos: Pos) => ovrAt(p, pos) - legs(p);
    const take = (pos: Pos, ok: (p: Player) => boolean) => {
        let k = -1; pool.forEach((p, j) => { if (ok(p) && (k < 0 || val(p, pos) > val(pool[k], pos))) k = j; });
        return k < 0 ? undefined : pool.splice(k, 1)[0];
    };
    slots.forEach((s, i) => { const p = take(s.pos, (q) => q.pos === s.pos && ready(q)); if (p) out[i] = p; });
    const side = (pos: Pos) => (q: Player) => ready(q) && FORWARDS.includes(q.pos) === FORWARDS.includes(pos);
    slots.forEach((s, i) => { out[i] ??= (take(s.pos, (q) => ready(q) && juegaDe(q, s.pos)) ?? take(s.pos, side(s.pos)) ?? take(s.pos, ready) ?? take(s.pos, (q) => q.pos === s.pos) ?? take(s.pos, () => true))!; });
    for (const pos of formation === SEVEN ? [] : BENCH_POS[sport]) { const p = take(pos, (q) => q.pos === pos && ready(q)); if (p) out.push(p); }
    return [...out, ...pool.sort((a, b) => Number(!!a.inj) - Number(!!b.inj) || ovr(b) - ovr(a) || a.id.localeCompare(b.id))];
}
/** Primero los de `ids`, en ese orden, y después los demás como estaban. Los ids que no están no cuentan. */
export function enOrden<T extends { id: string }>(l: T[], ids: string[]): T[] {
    const by = new Map(l.map((p) => [p.id, p])), first = [...new Set(ids)].flatMap((id) => by.get(id) ?? []), on = new Set(first.map((p) => p.id));
    return [...first, ...l.filter((p) => !on.has(p.id))];
}
/** Los mismos jugadores en otro dibujo, sin mirar quién está cansado ni lastimado. */
export function rearrange(sport: Sport, squad: Player[], formation: string): Player[] {
    const own = new Map(squad.map((p) => [p, p])), l = squad.map((p) => { const q = { ...p, energy: 100, inj: 0 }; own.set(q, p); return q; });
    return bestTeam(sport, l, formation).map((p) => own.get(p)!);
}
export function toMatchTeam(sport: Sport, club: Club, level = club.level, year?: number): MatchTeam {
    if (!isAmateur(sport, club.id)) return rawTeam(sport, club, level, year);
    // Es la misma gente que juega en las carreras: se arma en su escala y se muestra en la mundial.
    const t = rawTeam(sport, club, rawFor(sport, club, level), year);
    return { ...t, players: club.squad ? moved(club.squad.slice(0, STARTERS[sport] + BENCH[sport]), level - club.level) : t.players.map(worldly) };
}
/** Los clubes de la división más alta de cada torneo, y los profesionales: juegan siempre en una cancha buena. */
let best: Set<string> | null = null;
const onLawn = (club: Club) => club.group === 'pro' || club.group === 'sel' || club.group === 'esp' || club.group === 'uni' || (best ??= new Set([...LEAGUES.rugby, ...LEAGUES.hockey].filter((l) => !l.up).flatMap((l) => l.clubs))).has(club.id);
/** El mismo equipo en la escala de los datos: el de los amateurs de América, en la local. Es el de las carreras. */
export function rawTeam(sport: Sport, club: Club, level = rawFor(sport, club), year?: number, off?: Set<string>): MatchTeam {
    const tactics = clubTactics(sport, club), team = club.squad?.slice(0, STARTERS[sport] + BENCH[sport]), stadium = club.ground?.size ?? sizeFor(level, club.group === 'sel' || club.group === 'esp'), lawn = onLawn(club) ? { turf: Math.max(LAWN, stadium) } : null;
    return {
        id: club.id, name: club.name, short: club.short, kit: club.kit, tactics, ...(club.group === 'uni' ? { amateur: true as const } : {}),
        // El retocado a mano también sube y baja con su selección o su club.
        players: team ? (isAmateur(sport, club.id) ? moved(team.map((p) => locally(p, LOCAL_TOP)), level - rawFor(sport, club), LOCAL_TOP) : moved(team, level - rawFor(sport, club))) : (year !== undefined && club.group === 'sel' ? squadIn(sport, club, level, tactics.formation, year) : makeSquad(sport, club.id, level, club.gender, tactics.formation, 0, origin(club), off)),
        stadium, ...(club.ground || lawn ? { ground: { ...lawn, ...club.ground } } : {}),
    };
}
/** Un equipo de una escala jugando en la otra: con el nivel y los jugadores en la que se pide. */
export function teamAs(sport: Sport, club: Club, local: boolean, level = levelAs(sport, club, local), off?: Set<string>): MatchTeam {
    // Los inventados no tienen un plantel cargado: se arman derecho en la escala que se pide.
    if (sport !== 'rugby' || isAmateur(sport, club.id) === local || (club.group === 'propio' && !club.squad)) return rawTeam(sport, club, level, undefined, off);
    const t = rawTeam(sport, club, local ? toWorld(level) : toLocal(level), undefined, off);
    return { ...t, players: t.players.map((p) => (local ? locally(p, LOCAL_TOP) : worldly(p))) };
}
const SEVEN_BENCH: Pos[] = ['TL', 'HO', 'MS', 'CE', 'WI'];
/** Los del seven argentino, en el orden de los puestos: en esa cancha no juegan los del quince. */
const PUMAS7 = ['M/Esadczuk', 'A/Friga', 'M/Griziano', 'S/Vora Feld', 'J/Pollandini', 'S/Mire', 'M/Meneta', 'P/De Hiro', 'G/Pórez Pardo', 'T/Olizalde', 'L/Genzález', 'T/Wide'];
/** El plantel de seven de un equipo: siete y cinco. Si el equipo se armó a mano, sale de su propia gente. */
export function toSevenTeam(club: Club, level = club.level): MatchTeam {
    if (!isAmateur('rugby', club.id)) return rawSeven(club, level);
    const t = rawSeven(club, club.squad ? level : rawFor('rugby', club, level));
    return club.squad ? t : { ...t, players: t.players.map(worldly) };
}
function rawSeven(club: Club, level: number): MatchTeam {
    const base = rawTeam('rugby', club, club.squad ? undefined : level), tactics = { ...base.tactics, formation: SEVEN };
    const pos = [...SEVEN_SLOTS.map((s) => s.pos), ...SEVEN_BENCH];
    let players: Player[];
    if (club.squad) {
        const pool = club.squad.slice();
        players = pos.map((p) => pool.splice(pool.map((q, i) => ({ i, v: ovrAt(q, p) })).sort((a, b) => b.v - a.v || a.i - b.i)[0].i, 1)[0]);
    } else {
        const from = origin(club), rng = createRng(hashSeed(`seven:${club.id}`)), used = new Set<string>(), lasts = new Set<string>();
        players = pos.map((p, i) => {
            const land = typeof from === 'string' ? from : from[i % from.length], pl = crudo(rng, `${club.id}-7-${i}`, p, i < 7 ? level : level - 4, club.gender, undefined, land);
            for (let n = 0; used.has(pl.last) && n < 12; n++) pl.last = rng.pick(lastNames(land, club.gender));
            used.add(pl.last);
            return apellidar(pl, club.gender, land, lasts);
        });
        // Las selecciones de seven son otra gente: los nombres del quince quedan para los clubes.
        if (club.id === 'nat-arg') players.forEach((p, i) => { [p.first, p.last] = PUMAS7[i].split('/'); });
        else if (club.group !== 'sel') players = realNames(club.id, players, level - (levelFrom(club.id) ?? level));
    }
    return { ...base, tactics, players };
}
/** Los dos equipos como entran a la cancha. Entre dos amateurs se juega en la escala local, la que separa bien a sus clubes: `local` avisa que lo que se muestra hay que traducirlo. */
export function faceOff(sport: Sport, home: MatchTeam, away: MatchTeam): { home: MatchTeam; away: MatchTeam; local: boolean } {
    const amateur = (t: MatchTeam) => !!t.amateur || isAmateur(sport, t.id);
    if (!amateur(home) || !amateur(away)) return { home, away, local: false };
    const to = (t: MatchTeam): MatchTeam => ({ ...t, players: t.players.map((p) => locally(p)) });
    return { home: to(home), away: to(away), local: true };
}
/** Fuerza de los titulares, en la escala de la valoración. */
export function teamLevel(sport: Sport, players: Player[], formation: string): number {
    const slots = slotsOf(sport, formation);
    let v = 0;
    slots.forEach((s, i) => { v += players[i] ? ovrAt(players[i], s.pos) : 25; });
    return v / slots.length;
}

/* ---------- camisetas que se confunden ---------- */
const dist = (x: string, y: string) => { const a = rgb(x), b = rgb(y); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); };
const green = (hex: string) => { const [r, g, b] = rgb(hex); return g > 0.3 && g > r * 1.5 && g > b * 1.3; };
/** Un verde contra un azul o un negro se distingue aunque los dos sean oscuros: Sudáfrica y Francia juegan cada uno con la suya. */
const clash = (x: string, y: string) => dist(x, y) <= (green(x) !== green(y) ? 0.28 : 0.5);
/** Las camisetas que tiene un club. */
export type Camiseta = 'titular' | 'suplente' | 'alternativa';
export const CAMISETAS: { id: Camiseta; label: string }[] = [{ id: 'titular', label: 'Camiseta titular' }, { id: 'suplente', label: 'Camiseta suplente' }, { id: 'alternativa', label: 'Camiseta alternativa' }];
export const shirtsOf = (kit: Kit): Camiseta[] => (kit.third ? ['titular', 'suplente', 'alternativa'] : ['titular', 'suplente']);
/** Un color que no se confunda con ninguno de estos. */
const apart = (...used: string[]) => ['#f2f2ee', '#1d2433', '#f2b632', '#3f9ad6'].find((q) => used.every((u) => !clash(q, u))) ?? '#f2f2ee';
/** La camiseta al revés. Un dibujo mitad y mitad dado vuelta queda igual: ese va liso, con el otro color. */
const flip = (kit: Kit): Kit => { const half = ['aros', 'bastones', 'mitades', 'cuartos', 'tres', 'tresb'].includes(kit.pattern), { alt: _a, third: _t, ...q } = kit; return { ...q, a: kit.b, b: kit.a, ...(half ? { pattern: 'liso' as const, c: undefined, d: undefined } : {}) }; };
/** La suplente de un club: la suya o, si nadie la diseñó, la titular al revés. Si los dos colores se parecen, una lisa que se distinga. */
function spareKit(kit: Kit): Kit {
    if (kit.alt) return kit.alt;
    if (!clash(kit.a, kit.b)) { const { badge: _b, ...q } = flip(kit); return q; }
    const plain = apart(kit.a); return { a: plain, b: kit.a, shorts: plain, pattern: 'banda' };
}
/** Con qué arranca una alternativa recién sumada: un color que el club no use en las otras dos. */
export const thirdFor = (kit: Kit): Kit => { const a = apart(kit.a, spareKit(kit).a); return { a, b: kit.a, shorts: a, pattern: 'pecho' }; };
/** Una de las camisetas del club. El escudo elegido a mano es el mismo en todas. */
export function dress(kit: Kit, which: Camiseta): Kit {
    if (which === 'titular') return kit;
    const q = which === 'alternativa' && kit.third ? kit.third : spareKit(kit);
    return kit.badge ? { ...q, badge: kit.badge } : q;
}
/** La primera que no se confunde con la del rival. Si se confunden todas, la titular: se cambia el otro. */
export const bestShirt = (kit: Kit, rival: Kit): Camiseta => shirtsOf(kit).find((q) => !clash(rival.a, dress(kit, q).a)) ?? 'titular';
/** La camiseta de visitante, si las dos se confunden. */
export function awayKit(home: Kit, away: Kit): Kit {
    if (!clash(home.a, away.a)) return away;
    // La alternativa de verdad, si el club tiene una y no se confunde también.
    if (away.alt && !clash(home.a, away.alt.a)) return away.alt;
    if (away.third && !clash(home.a, away.third.a)) return away.third;
    if (!clash(home.a, away.b)) return flip(away);
    const plain = lum(home.a) > 0.55 ? '#1d2433' : '#f2f2ee';
    return { a: plain, b: away.a, shorts: plain, pattern: 'banda' };
}
