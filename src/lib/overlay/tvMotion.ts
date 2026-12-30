/**
 * Fondos vivos y transiciones de la transmisión completa.
 *
 * Con un fondo vivo (`fondo=luces`) el overlay no necesita cámara: ocupa toda la
 * pantalla, el marcador pasa al centro y las gráficas rotan también durante el juego.
 */
import type { TvFamily } from './tvShow.ts';

export const TV_BACKDROPS = [
  ['luces', 'Luces en los colores de los clubes'],
  ['estadio', 'Reflectores de estadio'],
  ['cancha', 'Cancha en movimiento'],
  ['franjas', 'Franjas en diagonal'],
  ['escudos', 'Escudos que pasan'],
  ['nombres', 'Nombres gigantes'],
  ['ondas', 'Ondas que se abren'],
  ['velocidad', 'Líneas de velocidad'],
  ['confeti', 'Papelitos'],
  ['rombos', 'Rombos que laten'],
  ['trama', 'Trama de puntos'],
  ['marca', 'Logo del torneo'],
] as const;
export type TvBackdrop = (typeof TV_BACKDROPS)[number][0];
export const readBackdrop = (raw: string | null | undefined): TvBackdrop | null => TV_BACKDROPS.find(([id]) => id === raw)?.[0] ?? null;

export const TV_TRANSITIONS = [
  ['auto', 'La del diseño'],
  ['barrido', 'Barrido'],
  ['persiana', 'Persiana'],
  ['choque', 'Choque de escudos'],
  ['circulo', 'Círculo'],
  ['mosaico', 'Mosaico'],
  ['cinta', 'Cintas con nombres'],
  ['pelota', 'La pelota cruza'],
  ['diagonal', 'Diagonal'],
  ['tijera', 'Tijera'],
  ['rombo', 'Rombo'],
  ['rayos', 'Rayos'],
  ['telon', 'Telón'],
  ['ninguna', 'Sin transición'],
] as const;
export type TvTransition = (typeof TV_TRANSITIONS)[number][0];
export type TvStinger = Exclude<TvTransition, 'auto' | 'ninguna'>;
export const readTransition = (raw: string | null | undefined): TvTransition => TV_TRANSITIONS.find(([id]) => id === raw)?.[0] ?? 'auto';

const BY_FAMILY: Record<TvFamily, TvStinger> = {
  poster: 'diagonal', escudos: 'choque', linea: 'rayos', apilado: 'persiana', capsula: 'circulo', cristal: 'tijera',
  neon: 'rayos', retro: 'telon', claro: 'persiana', bloques: 'mosaico', diamante: 'rombo', cinta: 'cinta',
  bruma: 'cinta', fichas: 'mosaico', medallon: 'circulo', alas: 'choque', rayas: 'barrido', suelto: 'circulo',
};

/** La forma que se dibuja, o null si se eligió no usar ninguna. */
export const stingerFor = (transition: TvTransition, family: TvFamily): TvStinger | null =>
  transition === 'ninguna' ? null : transition === 'auto' ? BY_FAMILY[family] : transition;

/* ─── el tanto a pantalla completa ─── */

export const TV_BURSTS = [['grandes', 'Solo tries, goles y triples'], ['todos', 'Todos los tantos'], ['no', 'Ninguno']] as const;
export type TvBursts = (typeof TV_BURSTS)[number][0];
export const readBursts = (raw: string | null | undefined): TvBursts => TV_BURSTS.find(([id]) => id === raw)?.[0] ?? 'grandes';

const BIG = new Set(['try', 'penalty_try', 'goal', 'touchdown', 'point_3']);
export const burstsFor = (mode: TvBursts, type: string): boolean => mode === 'todos' || (mode === 'grandes' && BIG.has(type));

/** Ovalada en rugby y fútbol americano, redonda en el resto. */
export const isOvalBall = (sport: string | null | undefined): boolean => /rugby|american|amfoot/i.test(sport ?? '');
