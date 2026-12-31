/*
 * Las obras largas: se pagan al empezar y tardan fechas. Una por vez. Son datos; `club.ts` las aplica.
 */
import type { Site } from '../data/ground.ts';
import type { Facility } from './club.ts';

export type Work = 'cesped' | 'luces' | 'popular' | 'lateral' | 'cabecera' | 'platea' | 'sede' | 'cancha';
export const WORKS: { id: Work; label: string; hint: string; /** Lo que hace en Mi Club, si es otra cosa. */ ut?: string; /** Lo que hay que tener antes. */ need: { fac: Facility; lv: number }; stages: [string, string, string] }[] = [
    { id: 'cesped', label: 'Césped', hint: 'Los jugadores se cansan menos.', need: { fac: 'estadio', lv: 1 }, stages: ['Riego y resiembra', 'Drenaje nuevo', 'Césped híbrido'] },
    { id: 'luces', label: 'Luces', hint: 'Se juega de noche y va más gente.', need: { fac: 'estadio', lv: 1 }, stages: ['Cuatro torres', 'Torres altas', 'Luces de televisión'] },
    { id: 'popular', label: 'Tribuna popular', hint: 'Más gente de local.', need: { fac: 'estadio', lv: 2 }, stages: ['Escalones de cemento', 'Techo', 'Bandeja alta'] },
    { id: 'lateral', label: 'Tribuna lateral', hint: 'Más gente de local.', need: { fac: 'estadio', lv: 3 }, stages: ['Escalones de cemento', 'Butacas', 'Bandeja alta'] },
    { id: 'cabecera', label: 'Cabecera', hint: 'Más gente de local.', need: { fac: 'estadio', lv: 4 }, stages: ['Escalones de cemento', 'Techo', 'Pantalla gigante'] },
    { id: 'platea', label: 'Platea', hint: 'Más gente de local.', need: { fac: 'estadio', lv: 5 }, stages: ['Butacas', 'Palcos', 'Cabinas y museo'] },
    { id: 'sede', label: 'Sede social', hint: 'Los socios dejan créditos en todos los partidos.', need: { fac: 'inferiores', lv: 3 }, stages: ['Quincho y vestuarios', 'Gimnasio', 'Edificio propio'] },
    { id: 'cancha', label: 'Segunda cancha', hint: 'Más puntos de entrenamiento y piernas más frescas.', ut: 'Piernas más frescas entre partido y partido.', need: { fac: 'entrenamiento', lv: 3 }, stages: ['Terreno y riego', 'Luces', 'Superficie nueva'] },
];
/** Dónde queda cada obra en el estadio. */
export const PLACE: Record<Work, Site['at']> = { cesped: 'pasto', luces: 'luces', platea: 'n', lateral: 's', popular: 'w', cabecera: 'e', sede: 'sede', cancha: 'cancha' };
/** Lo que se puede estar construyendo: una obra o el estadio entero, que pasa al tamaño que sigue. */
export type Build = Work | 'estadio';
/** Las fechas que tarda en agrandarse el estadio, según el tamaño que tiene. */
const GROWTH = [0, 6, 9, 12, 15];
export const MAX_STAGE = 3;
export const NO_WORKS = (): Record<Work, number> => ({ cesped: 0, luces: 0, popular: 0, lateral: 0, cabecera: 0, platea: 0, sede: 0, cancha: 0 });
/** El precio, en fechas de ingresos: así una obra pesa lo mismo en cualquier división. */
const COST = [7, 12, 18], DAYS = [6, 9, 12];
/** El césped y las luces son obras chicas: un club nuevo ya las puede hacer. */
const SMALL: Partial<Record<Work, { cost: number[]; days: number[] }>> = { cesped: { cost: [3, 5, 8], days: [3, 5, 7] }, luces: { cost: [4, 6, 10], days: [3, 5, 7] } };
/** `purse`: lo que mueve una fecha en la división. */
export const workCost = (id: Work, stage: number, purse: number) => Math.round((purse * ((SMALL[id]?.cost ?? COST)[stage] ?? 0)) / 10) * 10;
export const workDays = (id: Work, stage: number) => (SMALL[id]?.days ?? DAYS)[stage] ?? 0;
export const buildDays = (id: Build, stage: number) => (id === 'estadio' ? GROWTH[stage] ?? 0 : workDays(id, stage));
/** Dónde se ve la obra en marcha. */
export const placeOf = (id: Build): Site['at'] => (id === 'estadio' ? 's' : PLACE[id]);
/** Etapas de tribuna terminadas: cada una suma recaudación de local. Las luces, la mitad. */
export const stands = (w: Record<Work, number>) => w.popular + w.lateral + w.cabecera + w.platea + (w.luces ?? 0) * 0.5;
/** Las etapas que hay que mantener: las de las obras grandes. */
export const kept = (w: Record<Work, number>) => WORKS.reduce((n, q) => n + (SMALL[q.id] ? 0 : w[q.id]), 0);
/** Las partidas de antes no tenían el césped y las luces aparte: arrancan con lo que ya mostraba su estadio. */
export const withParts = (w: Record<Work, number>, estadio: number): Record<Work, number> => { const had = Math.min(MAX_STAGE, Math.max(0, (estadio || 1) - 2)); return { ...w, cesped: w.cesped ?? had, luces: w.luces ?? had }; };
export const builtAll = (w: Record<Work, number>) => WORKS.every((q) => w[q.id] >= MAX_STAGE);
