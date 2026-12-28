/*
 * Un partido a medio jugar, guardado y vuelto a armar. Se copian los datos del motor y por dónde va el azar: el que se
 * retoma sigue exactamente igual que si no se hubiera cortado. Puro.
 */
import { rngFromState } from '../../career/engine/random.ts';
import type { MatchTeam, Sport } from '../data/model.ts';
import type { Match, MatchOptions } from './core.ts';
import { createMatch } from './run.ts';

/** Se sube cuando un partido guardado con el motor de antes ya no se puede seguir. */
const VERSION = 1;
export interface Copia { v: number; sport: Sport; equipos: [MatchTeam, MatchTeam]; opt: MatchOptions; azar: number; campos: Record<string, unknown> }
export function copiar(m: Match, equipos: [MatchTeam, MatchTeam], opt: MatchOptions): Copia {
    const campos: Record<string, unknown> = {}; for (const k of Object.keys(m).sort()) if (k !== 'rng') campos[k] = (m as unknown as Record<string, unknown>)[k];
    return structuredClone({ v: VERSION, sport: m.sport, equipos, opt, azar: m.rng.state, campos });
}
/** El partido, donde había quedado. Null si no se puede seguir. */
export function retomar(q: Copia | undefined): Match | null {
    if (!q || q.v !== VERSION) return null;
    try {
        const { equipos, opt, azar, campos } = structuredClone(q), m = createMatch(q.sport, equipos[0], equipos[1], opt);
        return Object.assign(m, campos, { rng: rngFromState(azar) });
    } catch { return null; }
}
