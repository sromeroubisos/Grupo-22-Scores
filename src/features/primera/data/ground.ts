/* El estadio de un club: el tamaño, la hora, los colores y cuánta gente entra. Puro. */
export type Hour = 'auto' | 'dia' | 'tarde' | 'noche';
/** Las cuatro tribunas: platea, lateral, popular y cabecera. */
export type Stand = 'n' | 's' | 'w' | 'e';
export interface Ground {
    /** Sin nombre propio, lleva el del club. */ name?: string;
    /** De 1 a 5. En Mi Club y en las carreras manda la obra. */ size?: number;
    hour?: Hour; /** Butacas y techo, en hexadecimal. Sin elegir, los colores del club. */ seats?: string; roof?: string;
    /** Etapas de obra terminadas en cada tribuna. */ more?: Partial<Record<Stand, number>>;
    /** Qué parte se llena, de 0 a 1. Sin él, la que corresponde al tamaño. */ fill?: number;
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
/** Escalones que suma cada etapa de obra, y lo que eso agranda el estadio. */
export const STEP = 2;
export const capacity = (size: number, more: Ground['more'] = {}) => Math.round((SEATS[within(size, 1, MAX_SIZE) - 1] * (1 + 0.07 * ((more.n ?? 0) + (more.s ?? 0) + (more.w ?? 0) + (more.e ?? 0)))) / 100) * 100;
/** Qué parte se llena según la hinchada, de 0 a 100. Con 50 va algo más de la mitad. */
export const turnout = (fans: number) => within(0.25 + fans * 0.0072, 0.25, 0.97);
export const usualFill = (size: number) => FILL[within(size, 1, MAX_SIZE) - 1];
/** Cuánta gente va a un partido de local. */
export const gate = (size: number, more: Ground['more'], fill: number) => Math.round((capacity(size, more) * fill) / 50) * 50;
/** La hora a la que se juega: los estadios grandes juegan de noche. */
export const hourOf = (g: Ground | undefined, size: number): Exclude<Hour, 'auto'> => (g?.hour && g.hour !== 'auto' ? g.hour : size >= 4 ? 'noche' : size === 3 ? 'tarde' : 'dia');
/** "12.500": los miles con punto, igual en todos los navegadores. */
export const people = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
