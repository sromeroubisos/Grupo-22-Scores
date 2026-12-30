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
  ['ninguna', 'Sin transición'],
] as const;
export type TvTransition = (typeof TV_TRANSITIONS)[number][0];
export type TvStinger = Exclude<TvTransition, 'auto' | 'ninguna'>;
export const readTransition = (raw: string | null | undefined): TvTransition => TV_TRANSITIONS.find(([id]) => id === raw)?.[0] ?? 'auto';

const BY_FAMILY: Record<TvFamily, TvStinger> = {
  poster: 'choque', escudos: 'choque', linea: 'barrido', apilado: 'persiana', capsula: 'circulo', cristal: 'persiana',
  neon: 'barrido', retro: 'mosaico', claro: 'persiana', bloques: 'mosaico', diamante: 'choque', cinta: 'cinta',
  bruma: 'cinta', fichas: 'mosaico', medallon: 'circulo', alas: 'choque', rayas: 'barrido', suelto: 'circulo',
};

/** La forma que se dibuja, o null si se eligió no usar ninguna. */
export const stingerFor = (transition: TvTransition, family: TvFamily): TvStinger | null =>
  transition === 'ninguna' ? null : transition === 'auto' ? BY_FAMILY[family] : transition;
