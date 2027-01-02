/*
 * Con cuántas se juega cada torneo de verdad. Lo que no está acá es de quince. Casi todo el rugby femenino argentino de
 * clubes se juega con menos: la carrera arranca así y se puede cambiar (`setModalidad`).
 */
import { DOCE, rearrange, SEVEN, TEN, type MatchTeam } from './model.ts';

const MODO: Record<string, string> = {
    // De doce en 2026: los regionales, el Nacional de Clubes y el Top 9. El NOA y el Patagónico clasifican a ese Nacional; la modalidad de su torneo no está publicada.
    'af-urba-top9': DOCE, 'af-centro': DOCE, 'af-litoral': DOCE, 'af-nea': DOCE, 'af-noa': DOCE, 'af-cuyo': DOCE, 'af-pampeana': DOCE, 'af-patagonia': DOCE,
    // La URBA tiene un torneo de diez y otro de siete, sin decir de qué categoría es cada uno: es una estimación, como los locales.
    'af-urba-primera': TEN, 'af-noa-santiago': TEN, 'af-urba-segunda': SEVEN, 'af-urba-desarrollo': SEVEN,
    // Afuera: la segunda de Portugal es de diez, y en estos países el torneo de clubes que se encontró es de siete.
    'ptf-1': TEN, 'plf-seven': SEVEN, 'czf-seven': SEVEN, 'dkf-seven': SEVEN, 'nof-seven': SEVEN, 'ruf-seven': SEVEN, 'aef-seven': SEVEN,
};
/** La modalidad de un torneo, como formación. */
export const modalidadDe = (league: string): string => MODO[league] ?? 'xv';
/** Un equipo de quince, con los que van a la cancha en esa modalidad. */
export const enModalidad = (t: MatchTeam, formation: string): MatchTeam => (formation === 'xv' ? t : { ...t, tactics: { ...t.tactics, formation }, players: rearrange('rugby', t.players, formation) });
/** Para las pruebas: que no quede ninguna liga que ya no exista. */
export const CON_MODALIDAD: readonly string[] = Object.keys(MODO);
