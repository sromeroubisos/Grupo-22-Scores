/* Arma un partido del deporte que toque y lo puede jugar entero sin pantalla: para medir y para los tests. */
import { emptyInput, type Match, type MatchOptions } from './core.ts';
import { HockeyMatch } from './hockey.ts';
import { RugbyMatch } from './rugby.ts';
import type { MatchTeam, Sport } from '../data/model.ts';

export function createMatch(sport: Sport, home: MatchTeam, away: MatchTeam, opt: MatchOptions): Match {
    return sport === 'rugby' ? new RugbyMatch(home, away, opt) : new HockeyMatch(home, away, opt);
}

export function runMatch(m: Match, maxSeconds = 1800): Match {
    const inp = emptyInput();
    for (let i = 0; i < maxSeconds * 60 && !m.over; i++) {
        if (m.phase === 'half') m.resume();
        m.step(inp);
    }
    return m;
}
