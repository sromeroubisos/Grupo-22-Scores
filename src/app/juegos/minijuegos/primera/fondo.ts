/* La foto del estadio que va detrás de las pantallas del partido. Son vistas de nuestros propios estadios y crecen con el club. */
import type { CSSProperties } from 'react';
import type { Sport } from '@/features/primera/data/model';

/** De la canchita de barrio al estadio lleno. Se baja una sola por vez. */
export const fondo = (sport: Sport, size = 3): CSSProperties => ({ '--fondo': `url(/juegos/primera/fondos/${sport}-${Math.min(5, Math.max(1, Math.round(size)))}.webp)` } as CSSProperties);
