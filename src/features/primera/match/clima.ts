/*
 * De dónde sale el clima de un partido. En el partido rápido se elige; en las carreras se sortea acá, por fecha y por país, siempre igual para la
 * misma carrera. Tiene su propio azar: no gasta el del partido ni el de la temporada. Puro.
 *
 * Los números son días de lluvia por mes, de enero a diciembre, de la Organización Meteorológica Mundial (worldweather.wmo.int), salvo Auckland, que
 * es de 1991 a 2020. Donde no hay, va el promedio de los países de la región.
 */
import { createRng, hashSeed } from '../../career/engine/random.ts';
import { regionInfo, REGIONS, type Region } from '../data/regions.ts';

export type Clima = 'seco' | 'lluvia';
const RAIN: Record<string, number[]> = {
    ARG: [9, 8, 8.8, 9.1, 7.1, 7.1, 7.2, 6.8, 7.4, 10.2, 9.8, 9.2], URU: [8, 8, 8, 8, 9, 9, 10, 8, 8, 10, 9, 8],
    CHI: [0, 0, 1, 3, 6, 7, 7, 6, 5, 3, 1, 0], BRA: [18, 16, 13, 9, 9, 6, 7, 7, 9, 11, 13, 16], PAR: [8, 7, 7, 8, 7, 7, 4, 5, 6, 8, 8, 8], COL: [8, 11, 14, 18, 20, 18, 17, 16, 16, 18, 17, 12],
    ENG: [11.4, 8.5, 9.8, 9, 9.2, 7.4, 6.3, 8.1, 8.6, 10.9, 10.9, 9.5], SCO: [12.5, 9.4, 9.9, 8.8, 9.6, 9.6, 9.5, 9.7, 10.2, 12.4, 11.2, 11.4], WAL: [15.7, 11.1, 13, 11.1, 11.2, 10.1, 10.7, 11, 11, 15.5, 14.5, 13.9],
    IRL: [12.9, 10.3, 11.3, 10.8, 11, 10.4, 10.6, 11.6, 10.2, 11.8, 11.7, 12.6], FRA: [9.6, 9, 9.5, 10.2, 10.2, 7.6, 5.3, 5.8, 6.7, 8, 8.7, 8.5], ITA: [7, 7.6, 7.6, 9.2, 6.2, 4.3, 2.1, 3.3, 6.2, 8.2, 9.7, 8],
    ESP: [8.3, 7.8, 6.6, 10.3, 10.5, 5.6, 2.6, 2.8, 5.3, 9.5, 9, 10], GEO: [4, 4.6, 5.9, 7.6, 9.7, 8.7, 5.7, 5.7, 5, 5.6, 4.4, 4],
    USA: [10.4, 9.2, 10.9, 11.5, 11.1, 11.2, 10.4, 9.5, 8.7, 8.9, 9.6, 10.6], CAN: [15.3, 11.7, 12.7, 12.1, 12.2, 11.1, 10.3, 10.5, 10.6, 11.4, 12.7, 14.5], MEX: [2.3, 2.1, 3.1, 7.9, 12.7, 17.7, 23.4, 22.8, 18.9, 9.5, 4.4, 2.6],
    JPN: [4.5, 5.2, 9.2, 9.5, 10.1, 11.6, 10.5, 7.9, 11, 10.5, 7.4, 5.2], HKG: [5.7, 8, 10.5, 11.4, 15.4, 19.3, 18.4, 17.5, 14.9, 7.8, 5.7, 5.3],
    NZL: [6.8, 6.5, 7.7, 9.6, 13, 14.3, 15.2, 14.7, 12.5, 11.5, 9.3, 9], AUS: [12.3, 12.7, 13.5, 11, 12.3, 10.4, 9.8, 8.4, 8.8, 10.9, 12.6, 11.2], FIJ: [18, 19, 19, 12, 7, 6, 5, 5, 7, 9, 11, 13],
    RSA: [15.9, 11.2, 11.9, 8.6, 2.9, 2, 1, 2.1, 3.7, 9.8, 15.2, 14.9], KEN: [4, 5, 9, 16, 13, 5, 3, 4, 4, 7, 15, 8], NAM: [12.5, 12, 10.8, 6.6, 1.5, 0.5, 0.1, 0.3, 1, 3.1, 6.1, 7.1],
};
/** La Argentina es larga: en invierno, en Buenos Aires llueve y en Córdoba o en Salta casi nunca. Por zona del club, como la da `zoneOf`. */
const ZONE: Record<string, number[]> = {
    'Córdoba': [11, 9.5, 9.6, 6.4, 4.3, 2, 2.7, 1.7, 3.7, 6.7, 8.9, 11.1], Cuyo: [6.1, 5.1, 4.9, 3.5, 3.2, 2.1, 2.7, 2.4, 3.8, 3, 4, 4.3],
    'Tucumán, Salta, Santiago y Jujuy': [16.3, 14.8, 14.2, 7.9, 3.9, 1.6, 2.1, 2.1, 2.7, 5.7, 9.5, 14], Pampeana: [8.3, 7.9, 9, 9.1, 8.6, 8.5, 8.8, 7.9, 7.9, 9.8, 9.6, 8.8],
    Nordeste: [10.3, 10.2, 8.1, 8.9, 8.8, 8.6, 8.3, 6.8, 9.6, 11.6, 9.4, 9.9], Patagonia: [3.8, 4.1, 5.4, 4.6, 7.1, 8, 6, 6.3, 6.1, 6, 4.7, 3.9],
};
/** Un día de lluvia no llueve todo el día, y el partido dura dos horas; pero si llovió a la mañana, la cancha está mojada igual. */
const SHARE = 0.6;
/** De qué mes a qué mes se juega, con enero en 0: Sudamérica, de marzo a octubre; Oceanía y África, de febrero a septiembre; el norte, de septiembre a mayo, que pasa de año. */
const SEASON: Record<Region, [number, number]> = { ar: [2, 9], sa: [2, 9], oc: [1, 8], af: [1, 8], eu: [8, 16], na: [8, 16], as: [8, 16] };

const homeOf = (land: string): Region => REGIONS.find((r) => r.lands.includes(land))?.id ?? 'eu';
function rainOf(land: string, zone: string): number[] {
    const own = (land === 'ARG' && ZONE[zone]) || RAIN[land]; if (own) return own;
    const l = regionInfo(homeOf(land)).lands.flatMap((q) => (RAIN[q] ? [RAIN[q]] : []));
    return Array.from({ length: 12 }, (_, m) => l.reduce((v, q) => v + q[m], 0) / l.length);
}
/** En qué mes cae la fecha `round` (la primera es 0) de un torneo de `rounds`, de 0 a 11. */
export function mesDe(land: string, round: number, rounds: number): number {
    const [a, b] = SEASON[homeOf(land)], k = rounds > 1 ? Math.min(1, Math.max(0, round / (rounds - 1))) : 0.5;
    return Math.min(b, a + Math.floor(k * (b - a + 1))) % 12;
}
/** Qué chance hay de que se juegue con lluvia, de 0 a 1. */
export const chanceDeLluvia = (land: string, month: number, zone = '') => Math.min(0.6, (rainOf(land, zone)[month] / 30.4) * SHARE);

export interface Cita {
    /** La semilla de la carrera. */ seed: number; season: number; /** Qué fecha es, desde 0, y cuántas tiene el torneo. */ round: number; rounds: number;
    /** El local: su club, el país donde se juega y, en la Argentina, la zona. */ home: string; land: string; zone?: string;
}
/** El clima de un partido de carrera: la misma carrera, la misma fecha y el mismo local dan siempre lo mismo, se lo pregunte cuando se lo pregunte. */
export function climaDe(q: Cita): Clima {
    const r = createRng(hashSeed(`clima:${q.seed}:${q.season}:${q.round}:${q.home}`));
    return r.chance(chanceDeLluvia(q.land, mesDe(q.land, q.round, q.rounds), q.zone)) ? 'lluvia' : 'seco';
}
