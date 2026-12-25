import { leagueById } from '@/features/primera/data/leagues';
import { maxCut } from '@/features/primera/data/past';

/** Cómo se juega el torneo: los equipos de antes que vuelven y cuántos clasifican. */
export interface Format { past: string[]; cut: number }
/** El de hoy: en los dos Super Rugby clasifican seis; en el URC, ocho; en los demás, cuatro. */
const CUT: Record<string, number> = { sra: 6, 'super-rugby': 6, urc: 8 };
export const usual = (league: string): Format => ({ past: [], cut: CUT[league] ?? 4 });
/** Cuántos equipos juegan. `extra`, si se suma una franquicia nueva. */
export const teamsIn = (league: string, f: Format, extra: boolean) => leagueById('rugby', league)!.clubs.length + f.past.length + (extra ? 1 : 0);
/** Los que clasifican de verdad: si hay menos equipos, el tope baja. */
export const cutOf = (f: Format, teams: number) => Math.min(f.cut, maxCut(teams));
