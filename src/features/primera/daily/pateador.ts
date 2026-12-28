/*
 * La carrera de pateador: una escalera de desafíos cortos a los palos, cada vez más difíciles. Cada uno son cinco patadas desde lugares fijos, con su
 * viento y su clima, y no hay azar: el mismo desafío es siempre el mismo. Puro.
 */
import { createRng, hashSeed } from '../../career/engine/random.ts';
import { makePlayer, makeSquad, defaultTactics, slotsOf, toMatchTeam, type Club, type Gender, type Kit, type MatchTeam, type Player } from '../data/model.ts';
import type { Difficulty, MatchOptions, Serie, Tiro } from '../match/core.ts';

export interface Etapa { id: string; name: string; /** El Pie con el que se patea al llegar. */ pie: number; stadium: number }
export const ETAPAS: Etapa[] = [
    { id: 'club', name: 'Club', pie: 62, stadium: 1 }, { id: 'regional', name: 'Regional', pie: 72, stadium: 2 },
    { id: 'nacional', name: 'Nacional', pie: 82, stadium: 4 }, { id: 'mundial', name: 'Mundial', pie: 91, stadium: 5 },
];
/** El Pie después de pasar los veinticuatro. */
const PIE_FINAL = 96;
export const POR_ETAPA = 6, PATADAS = 5;

export interface Desafio {
    id: string; /** Qué número de la escalera es, desde 0, y de qué etapa. */ n: number; etapa: number; title: string;
    difficulty: Difficulty; lluvia: boolean; /** Con cuántas adentro se pasa. */ piden: number; tiros: Tiro[]; /** El partido que hay detrás: lo tuyo y lo del rival. */ partido?: [number, number];
}
/** Metros a la línea de goal y al medio (a la derecha, positivo) y, si en esa patada el viento cambia, cuál. */
type Lugar = [fondo: number, lado: number, viento?: [number, number]];
interface Fila { title: string; d: Difficulty; piden?: number; viento?: [number, number]; lluvia?: true; partido?: [number, number]; de: Lugar[] }
const MINUTOS = [58, 65, 71, 76, 80];
/** Con cinco penales por delante, el que mete tres lo gana por uno: si llega a la última con dos adentro, pierde por dos. */
const FILAS: Fila[][] = [
    [
        { title: 'Frente a los palos', d: 'facil', piden: 2, de: [[15, 0], [18, 0], [20, 0], [22, 0], [25, 0]] },
        { title: 'Un paso al costado', d: 'facil', piden: 2, de: [[18, 5], [18, -5], [22, 8], [22, -8], [26, 6]] },
        { title: 'Más lejos', d: 'facil', de: [[24, 0], [27, 4], [27, -4], [30, 0], [33, 3]] },
        { title: 'De los dos lados', d: 'facil', viento: [0, 2], de: [[22, 13], [22, -13], [25, 15], [25, -15], [28, 12]] },
        { title: 'Desde los cuarenta', d: 'facil', viento: [-1, -2], de: [[32, 0], [34, 8], [34, -8], [37, 5], [40, 0]] },
        { title: 'Cinco penales', d: 'facil', viento: [0, 3], partido: [6, 14], de: [[28, 8], [30, -12], [34, 6], [36, -8], [39, 3]] },
    ], [
        { title: 'Viento de costado', d: 'normal', viento: [0, 4.5], de: [[24, 0], [27, 6], [27, -6], [30, 0], [33, 4]] },
        { title: 'Casi en la raya', d: 'normal', viento: [0, 1], de: [[20, 20], [20, -20], [24, 22], [24, -22], [27, 20]] },
        { title: 'Viento en contra', d: 'normal', viento: [-5, 1], de: [[28, 0], [30, 8], [30, -8], [34, 5], [37, 0]] },
        { title: 'Con la cancha mojada', d: 'normal', viento: [-1, -3], lluvia: true, de: [[26, 6], [28, -10], [32, 0], [33, 12], [35, -8]] },
        { title: 'Las largas', d: 'normal', viento: [2, 4], de: [[38, 0], [40, 9], [40, -9], [43, 4], [46, 0]] },
        { title: 'Última jugada', d: 'normal', viento: [-1, 6], partido: [9, 17], de: [[32, 16], [35, -16], [39, 9], [41, -11], [44, 5]] },
    ], [
        { title: 'Sin la marca de fuerza', d: 'dificil', viento: [0, 2.5], de: [[25, 0], [30, 8], [30, -8], [35, 4], [38, 0]] },
        { title: 'Del lado difícil', d: 'dificil', viento: [0, 4], de: [[24, 20], [26, 23], [28, 20], [30, 24], [32, 22]] },
        { title: 'El viento cambia', d: 'dificil', de: [[30, 0, [0, 5]], [32, 8, [0, -5]], [32, -8, [3, 4]], [36, 0, [-3, -5]], [38, 6, [0, 6]]] },
        { title: 'Lluvia de costado', d: 'dificil', viento: [-1, -5], lluvia: true, de: [[28, 10], [30, -14], [34, 8], [36, -10], [38, 0]] },
        { title: 'Cerca de la mitad', d: 'dificil', viento: [2, 3], de: [[39, 0], [41, 6], [41, -6], [44, 3], [47, 0]] },
        { title: 'Perdés por ocho', d: 'dificil', viento: [-2, 6], partido: [12, 20], de: [[33, 17], [36, -18], [40, 11], [43, -11], [46, 6]] },
    ], [
        { title: 'Estadio lleno', d: 'dificil', viento: [0, 6], de: [[34, 6], [36, -12], [40, 8], [42, -8], [45, 0]] },
        { title: 'Pegado a la raya', d: 'dificil', viento: [-1, 5], de: [[24, 30], [24, -30], [28, 31], [28, -31], [32, 30]] },
        { title: 'Tormenta', d: 'dificil', lluvia: true, de: [[34, 10, [-3, 6]], [36, -10, [2, -6]], [38, 14, [-4, 5]], [40, -8, [0, 7]], [42, 4, [-3, -6]]] },
        { title: 'Pulso firme', d: 'leyenda', viento: [0, 5], de: [[34, 12], [36, -14], [40, 10], [43, -8], [46, 4]] },
        { title: 'Todas de cincuenta', d: 'dificil', viento: [1, 4.5], de: [[49, 5], [48, -10], [50, 0], [47, 15], [51, 4]] },
        { title: 'La última del Mundial', d: 'leyenda', viento: [-2, 6], lluvia: true, partido: [15, 23], de: [[34, 14], [36, -16], [40, 12], [43, -10], [46, 6]] },
    ],
];
export const DESAFIOS: Desafio[] = FILAS.flatMap((l, etapa) => l.map((f, i) => ({
    id: `${ETAPAS[etapa].id}-${i + 1}`, n: etapa * POR_ETAPA + i, etapa, title: f.title, difficulty: f.d, lluvia: !!f.lluvia, piden: f.piden ?? 3, ...(f.partido ? { partido: f.partido } : {}),
    tiros: f.de.map(([fondo, lado, v], k) => ({ fondo, lado, viento: v ?? f.viento ?? [0, 0], ...(f.partido ? { minuto: MINUTOS[k] } : {}) })),
})));

/** Tres con todas, dos con cuatro y una si alcanzó justo. */
export const estrellas = (d: Desafio, adentro: number) => (adentro < d.piden ? 0 : adentro >= PATADAS ? 3 : adentro === PATADAS - 1 ? 2 : 1);
/** Cuántas entraron, por lo que sumaste. */
export const adentroDe = (d: Desafio, puntos: number) => Math.round((puntos - (d.partido?.[0] ?? 0)) / 3);
/** De cuántos metros es la más corta y la más larga. */
export const metros = (d: Desafio): [number, number] => { const l = d.tiros.map((q) => Math.round(Math.hypot(q.fondo, q.lado))); return [Math.min(...l), Math.max(...l)]; };
/** El viento más fuerte del desafío: nada, suave o fuerte. */
export const viento = (d: Desafio) => { const v = Math.max(...d.tiros.map((q) => Math.hypot(...q.viento))); return v === 0 ? 0 : v < 4 ? 1 : 2; };

/** Lo mejor que hizo en cada desafío: cuántas metió, por id. */
export type Avance = Record<string, number>;
/** Lo guardado, limpio: lo que no se entiende se descarta y el resto sigue. */
export function leerAvance(v: unknown): Avance {
    if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
    const q = v as Record<string, unknown>;
    return Object.fromEntries(DESAFIOS.flatMap((d) => { const n = Object.hasOwn(q, d.id) ? q[d.id] : null; return typeof n === 'number' && Number.isInteger(n) && n > 0 && n <= PATADAS ? [[d.id, n]] : []; }));
}
export const anotar = (a: Avance, d: Desafio, adentro: number): Avance => (adentro > (a[d.id] ?? 0) ? leerAvance({ ...a, [d.id]: adentro }) : a);
export const suyas = (a: Avance, d: Desafio) => estrellas(d, a[d.id] ?? 0);
/** Cuántos pasó seguidos desde el primero: el que sigue a esos es el último que se puede jugar. */
export const pasados = (a: Avance) => { const n = DESAFIOS.findIndex((d) => !suyas(a, d)); return n < 0 ? DESAFIOS.length : n; };
export const pieDe = (a: Avance) => ETAPAS[Math.floor(pasados(a) / POR_ETAPA)]?.pie ?? PIE_FINAL;

const RIVAL: Kit = { a: '#e9edef', b: '#5b6770', shorts: '#5b6770', pattern: 'liso' };
/** El pateador: siempre el mismo, con tu nombre. Lo único que cambia es el Pie. */
function pateador(nombre: string, pie: number, gender: Gender): Player {
    const p = makePlayer(createRng(hashSeed('pateador')), 'pateador', 'AP', 70, gender, 22); return { ...p, first: '', last: nombre, energy: 100, inj: 0, sk: { ...p.sk, pie } };
}
/** Todo lo que necesita la pantalla del partido. El club pone la camiseta y la gente; cómo salen las patadas no depende de cuál sea. */
export function armar(d: Desafio, pie: number, nombre: string, club: Club): { home: MatchTeam; away: MatchTeam; opt: Pick<MatchOptions, 'seed' | 'seconds' | 'difficulty' | 'weather'> & { serie: Serie } } {
    const base = toMatchTeam('rugby', club), at = slotsOf('rugby', base.tactics.formation).findIndex((q) => q.pos === 'AP'), tactics = defaultTactics('rugby');
    // Nadie más patea: los otros tienen menos Pie que él.
    const players = base.players.map((p, i) => (i === at ? pateador(nombre, pie, club.gender) : { ...p, energy: 100, inj: 0, sk: { ...p.sk, pie: Math.min(p.sk.pie, 40) } }));
    return {
        home: { ...base, players, ficha: undefined, stadium: ETAPAS[d.etapa].stadium, ground: undefined },
        away: { id: 'pateador-rival', name: 'Visitante', short: 'VIS', kit: RIVAL, tactics, players: makeSquad('rugby', 'pateador-rival', 60, club.gender, tactics.formation), stadium: 1 },
        opt: { seed: hashSeed(`pateador:${d.id}`) >>> 1, seconds: 360, difficulty: d.difficulty, weather: d.lluvia ? 'lluvia' : 'seco', serie: { tiros: d.tiros, piden: d.piden, ...(d.partido ? { partido: d.partido } : {}) } },
    };
}
