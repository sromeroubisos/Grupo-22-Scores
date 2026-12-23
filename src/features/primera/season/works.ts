/*
 * Las obras largas: se pagan al empezar y tardan fechas. Una por vez. Son datos; `club.ts` las aplica.
 */
import type { Facility } from './club.ts';

export type Work = 'popular' | 'lateral' | 'cabecera' | 'platea' | 'sede' | 'cancha';
export const WORKS: { id: Work; label: string; hint: string; /** Lo que hay que tener antes. */ need: { fac: Facility; lv: number }; stages: [string, string, string] }[] = [
    { id: 'popular', label: 'Tribuna popular', hint: 'Más gente de local.', need: { fac: 'estadio', lv: 2 }, stages: ['Escalones de cemento', 'Techo', 'Bandeja alta'] },
    { id: 'lateral', label: 'Tribuna lateral', hint: 'Más gente de local.', need: { fac: 'estadio', lv: 3 }, stages: ['Escalones de cemento', 'Butacas', 'Bandeja alta'] },
    { id: 'cabecera', label: 'Cabecera', hint: 'Más gente de local.', need: { fac: 'estadio', lv: 4 }, stages: ['Escalones de cemento', 'Techo', 'Pantalla gigante'] },
    { id: 'platea', label: 'Platea', hint: 'Más gente de local.', need: { fac: 'estadio', lv: 5 }, stages: ['Butacas', 'Palcos', 'Cabinas y museo'] },
    { id: 'sede', label: 'Sede social', hint: 'Los socios dejan créditos en todos los partidos.', need: { fac: 'inferiores', lv: 3 }, stages: ['Quincho y vestuarios', 'Gimnasio', 'Edificio propio'] },
    { id: 'cancha', label: 'Segunda cancha', hint: 'Más puntos de entrenamiento y piernas más frescas.', need: { fac: 'entrenamiento', lv: 3 }, stages: ['Terreno y riego', 'Luces', 'Superficie nueva'] },
];
export const MAX_STAGE = 3;
export const NO_WORKS = (): Record<Work, number> => ({ popular: 0, lateral: 0, cabecera: 0, platea: 0, sede: 0, cancha: 0 });
const COST = [3000, 7000, 13000], DAYS = [12, 18, 24];
export const workCost = (stage: number) => COST[stage] ?? 0;
export const workDays = (stage: number) => DAYS[stage] ?? 0;
/** Etapas de tribuna terminadas: cada una suma recaudación de local. */
export const stands = (w: Record<Work, number>) => w.popular + w.lateral + w.cabecera + w.platea;
export const builtAll = (w: Record<Work, number>) => WORKS.every((q) => w[q.id] >= MAX_STAGE);
