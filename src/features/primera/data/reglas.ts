/*
 * A quién puede citar cada selección según dónde juega. Son las reglas de cada unión a comienzos de 2027: Inglaterra,
 * Nueva Zelanda e Irlanda solo miran su liga, Gales pide 25 partidos al que se va y Australia lleva a pocos de afuera.
 * Con los años alguna cambia sola, y el usuario puede fijar la que quiera. Solo datos y cuentas. Puro.
 */
export type Regla = 'libre' | 'tres' | 'caps' | 'liga';
/** De la más abierta a la más cerrada. */
export const REGLA_ORDEN: Regla[] = ['libre', 'tres', 'caps', 'liga'];
export const REGLA_NOMBRE: Record<Regla, string> = { libre: 'Juegue donde juegue', tres: 'Hasta tres de afuera', caps: 'De afuera, con 25 partidos', liga: 'Solo los de su país' };
const DE: Record<string, Regla> = { ENG: 'liga', NZL: 'liga', IRL: 'liga', WAL: 'caps', AUS: 'tres' };
/** Las que se pueden cambiar. */
export const UNIONES: { land: string; name: string }[] = [{ land: 'ARG', name: 'Argentina' }, { land: 'AUS', name: 'Australia' }, { land: 'SCO', name: 'Escocia' }, { land: 'FRA', name: 'Francia' }, { land: 'WAL', name: 'Gales' }, { land: 'ENG', name: 'Inglaterra' }, { land: 'IRL', name: 'Irlanda' }, { land: 'ITA', name: 'Italia' }, { land: 'JPN', name: 'Japón' }, { land: 'NZL', name: 'Nueva Zelanda' }, { land: 'RSA', name: 'Sudáfrica' }, { land: 'URU', name: 'Uruguay' }];
/** Lo que cambió en esta carrera. `mia`: lo fijó el usuario. */
export interface Cambio { r: Regla; mia?: 1 }
export type Reglas = Record<string, Cambio>;
export const reglaDe = (q: Reglas | undefined, land: string): Regla => q?.[land]?.r ?? DE[land] ?? 'libre';
export const CAPS = 25;
export const soundReglas = (q: unknown): boolean => q === undefined || (!!q && typeof q === 'object' && !Array.isArray(q) && Object.values(q).every((v) => REGLA_ORDEN.includes((v as Cambio)?.r)));
