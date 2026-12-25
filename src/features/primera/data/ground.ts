/* El estadio de un club: el tamaño, la hora, los colores y cuánta gente entra. Puro. */
export type Hour = 'auto' | 'dia' | 'tarde' | 'noche';
/** Las cuatro tribunas: platea, lateral, popular y cabecera. */
export type Stand = 'n' | 's' | 'w' | 'e';
export interface Ground {
    /** Sin nombre propio, lleva el del club. */ name?: string;
    /** De 1 a 5. En Mi Club y en las carreras manda la obra. */ size?: number;
    hour?: Hour; /** Butacas y techo, en hexadecimal. Sin elegir, los colores del club. */ seats?: string; roof?: string;
    /** Etapas de obra terminadas en cada tribuna. */ more?: Partial<Record<Stand, number>>;
    /** El pasto y las luces, de 1 a 5. Sin ellos, los que corresponden al tamaño. */ turf?: number; lights?: number;
    /** Qué parte se llena, de 0 a 1. Sin él, la que corresponde al tamaño. */ fill?: number;
    /** La obra en marcha y lo que el club tiene alrededor: se ven, no cambian el juego. */ site?: Site; club?: Precinct;
}
/** Dónde se está construyendo y cuánto va, de 0 a 1. */
export interface Site { at: Stand | 'sede' | 'cancha' | 'pasto' | 'luces'; done: number }
/** Lo que hay afuera del estadio: etapas de la sede y de la segunda cancha, y niveles de las otras instalaciones. */
export interface Precinct { sede: number; cancha: number; entrenamiento: number; inferiores: number; medico: number }
/** Cuánto pasto hay y qué tan bueno es, de 0 a 1, y qué luces tiene, del nivel 1 al 5. */
export const TURF = [0, 0.32, 0.62, 0.84, 1];
export const TURFS = ['Pelada', 'Con manchones', 'Pareja', 'Muy buena', 'Perfecta'];
export const LIGHTS = ['Dos reflectores', 'Cuatro postes', 'Cuatro torres', 'Torres altas', 'Torres y techos'];
/** El nivel que deja cada etapa de obra del pasto y de las luces: la primera es la que más se nota. */
export const GRADE = [1, 3, 4, 5];
/** El nivel del pasto en la división más alta de cualquier torneo: ahí no hay canchas feas. */
export const LAWN = 4;
const better = (v: number) => GRADE.find((q) => q > v) ?? MAX_SIZE;
/** Lo que tendría alrededor un club de ese tamaño, si no se sabe. */
export const usualClub = (size: number): Precinct => { const up = within(size - 2, 0, 3); return { sede: up, cancha: up, entrenamiento: size, inferiores: size, medico: size }; };
/** El mismo estadio con la obra que sigue ya terminada. */
export function ahead(g: Ground, at: Site['at'] | 'estadio'): Ground {
    const { site: _, ...now } = g; void _;
    if (at === 'estadio') return { ...now, size: within((g.size ?? 1) + 1, 1, MAX_SIZE) };
    if (at === 'pasto') return { ...now, turf: better(g.turf ?? g.size ?? 1) };
    if (at === 'luces') return { ...now, lights: better(g.lights ?? g.size ?? 1) };
    if (at === 'sede' || at === 'cancha') { const club = g.club ?? usualClub(g.size ?? 1); return { ...now, club: { ...club, [at]: Math.min(3, club[at] + 1) } }; }
    return { ...now, more: { ...g.more, [at]: Math.min(3, (g.more?.[at] ?? 0) + 1) } };
}
export const MAX_SIZE = 5;
export const SIZES = ['Cancha de barrio', 'Cancha de club', 'Estadio chico', 'Estadio grande', 'Estadio mundialista'];
export const HOURS: { id: Hour; label: string }[] = [{ id: 'auto', label: 'La de siempre' }, { id: 'dia', label: 'De día' }, { id: 'tarde', label: 'Al atardecer' }, { id: 'noche', label: 'De noche' }];
export const PAINTS: { id: string; label: string }[] = [
    { id: '', label: 'Del club' }, { id: '#1f4fa8', label: 'Azul' }, { id: '#6fb1e4', label: 'Celeste' }, { id: '#c22f2f', label: 'Rojo' }, { id: '#7d1f36', label: 'Bordó' }, { id: '#1f7a45', label: 'Verde' },
    { id: '#e3b429', label: 'Amarillo' }, { id: '#e07b2c', label: 'Naranja' }, { id: '#6b3fa0', label: 'Violeta' }, { id: '#eceff2', label: 'Blanco' }, { id: '#7c858e', label: 'Gris' }, { id: '#1c2026', label: 'Negro' },
];
const SEATS = [1200, 3500, 9000, 19000, 36000], FILL = [0.4, 0.55, 0.72, 0.84, 0.93];
const within = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** El tamaño que le toca a un equipo por su nivel. */
export const sizeFor = (level: number, national = false) => (national ? MAX_SIZE : within(Math.round((level - 42) / 10), 1, MAX_SIZE));
/** Escalones que suma cada etapa de obra: la primera es la que más se nota. */
export const GROW = [0, 4, 6, 6];
export const capacity = (size: number, more: Ground['more'] = {}) => Math.round((SEATS[within(size, 1, MAX_SIZE) - 1] * (1 + 0.07 * ((more.n ?? 0) + (more.s ?? 0) + (more.w ?? 0) + (more.e ?? 0)))) / 100) * 100;
/** El tamaño más chico en el que entran `n`. */
export const sizeHolding = (n: number) => { const i = SEATS.findIndex((q) => q >= n); return i < 0 ? MAX_SIZE : i + 1; };
/** Lo que pide cada escalón de la pirámide de Mi Club, de la última división a la primera: cuánta gente tiene que entrar. */
export const ASKED = [0, 1000, 3000, 5000, 12000];
/** Hasta qué tamaño se puede agrandar en cada escalón, como mínimo: si la división de arriba pide más, se habilita también (sizeAllowed). */
export const PERMIT = [2, 3, 3, 4, 5];
/** Qué parte se llena según la hinchada, de 0 a 100. Con 50 va algo más de la mitad. */
export const turnout = (fans: number) => within(0.25 + fans * 0.0072, 0.25, 0.97);
export const usualFill = (size: number) => FILL[within(size, 1, MAX_SIZE) - 1];
/** Cuánta gente va a un partido de local. */
export const gate = (size: number, more: Ground['more'], fill: number) => Math.round((capacity(size, more) * fill) / 50) * 50;
/** La hora a la que se juega: con buenas luces, de noche. Los estadios grandes las tienen. */
export const hourOf = (g: Ground | undefined, size: number): Exclude<Hour, 'auto'> => (g?.hour && g.hour !== 'auto' ? g.hour : (g?.lights ?? size) >= 4 ? 'noche' : (g?.lights ?? size) === 3 ? 'tarde' : 'dia');
/** "12.500": los miles con punto, igual en todos los navegadores. */
export const people = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
