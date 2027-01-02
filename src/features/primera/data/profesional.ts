/*
 * En qué ligas se firma contrato. Son las profesionales y las semiprofesionales: las que le pagan a la mayoría de
 * su plantel. En todas las demás se juega por el club, y nadie se va por un papel. Lo que no está acá es amateur,
 * así una liga nueva no arranca con contratos por olvido. En hockey no hay ninguna: las del juego son todas de Argentina.
 */
import type { Sport } from './model.ts';
import { originalLeague, LEAGUES } from './leagues.ts';

const CON_CONTRATO = new Set([
    // De varios países
    'urc', 'super-rugby', 'sra', 'supercopa', 'cef-celtic',
    // Francia, hasta la cuarta división
    'top14', 'prod2', 'fr-nacional', 'fr-nacional-2', 'fr-nacional-2-este',
    // Inglaterra, hasta la tercera, y Gales
    'prem', 'en-challenger-union', 'en-nacional-1', 'fen-premier-union', 'wa-premier',
    // El resto de Europa: solo la primera
    'it-serie-a-elite', 'es-dh', 'ge-liga-gran10', 'ro-superliga', 'ru-liga-pro',
    // Sudáfrica, Japón, Corea del Sur, Estados Unidos y Oceanía
    'currie-premier', 'za-curry-ascenso', 'jpn-d1', 'jpn-d2', 'jpn-d3', 'kr-liga', 'us-mlr', 'usf-elite', 'nz-npc', 'nzf-aupiki', 'auf-super', 'ruf-seven',
]);
/** Las femeninas que pagan, pero no para vivir solo de eso. En la Élite 1 de Francia cobran solo las internacionales: es amateur. */
const SEMI = new Set(['fen-premier-union', 'usf-elite', 'nzf-aupiki', 'auf-super', 'cef-celtic']);
export const esSemi = (id: string) => SEMI.has(id);
/** Si en esa liga se firma contrato. Una armada a mano vale lo que valen sus clubes: profesional, si la mayoría viene de una que lo es. */
export function ligaConContrato(sport: Sport, id: string, clubs: readonly string[]): boolean {
    if (sport !== 'rugby') return false;
    if (CON_CONTRATO.has(id)) return true;
    if (originalLeague(sport, id)) return false;
    if (LEAGUES[sport].find((l) => l.id === id)?.fran) return true;
    const pagos = new Set(LEAGUES[sport].filter((l) => CON_CONTRATO.has(l.id)).flatMap((l) => l.clubs));
    return clubs.filter((c) => pagos.has(c)).length * 2 > clubs.length;
}
/** Para las pruebas: que no quede ninguna que ya no exista. */
export const LIGAS_CON_CONTRATO: readonly string[] = [...CON_CONTRATO];
