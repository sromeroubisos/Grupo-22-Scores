/*
 * Valoración de 0 a 99 con handicap.
 *
 * Cada liga del juego tiene su escala LOCAL (la que calibra los partidos entre sus clubes): en la
 * argentina, Newman está arriba de todo porque es el mejor del país, no del mundo. Esa escala sigue
 * mandando cuando se enfrentan dos clubes del mismo grupo.
 *
 * La escala MUNDIAL es la que se muestra y la que vale cuando se cruzan grupos: el mejor de la URBA
 * queda cerca de 56, un club de la última división en 20, y una franquicia de Super Rugby Americas
 * arranca en 65. Así un club amateur no le compite de igual a igual a un profesional.
 *
 * No cambia nada de lo guardado: las partidas siguen con su escala de siempre y se traduce al mostrar.
 */

import { AR_SEVEN_CLUBS, AR_SEVEN_DIVISIONS, type ArBranch } from './arClubs';
import { CLUB_LEAGUES, HISTORIC_CLUBS, SUPER_CUP_TEAMS } from './clubs';
import type { PlayerSkill } from './engine';
import type { SevenTeam } from './teams';

export type LevelGroup = 'sudamerica' | 'europa' | 'sra' | 'mlr' | 'supercopa' | 'mundo';

/** Las ramas de clubes amateurs de América. El resto de las ramas amateurs va con las de Europa. */
const AMERICA: ArBranch[] = ['urba', 'interior', 'fem', 'chile', 'uruguay', 'brasil', 'bolivia', 'peru', 'mexico', 'colombia'];

const GROUP = new Map<string, LevelGroup>();
{
    const branchOf = new Map(AR_SEVEN_DIVISIONS.map((d) => [d.id, d.branch]));
    for (const c of AR_SEVEN_CLUBS) {
        const b = branchOf.get(c.division);
        GROUP.set(c.id, !b || AMERICA.includes(b) ? 'sudamerica' : 'europa');
    }
    for (const l of CLUB_LEAGUES) for (const t of l.teams) GROUP.set(t.id, l.id === 'sra' ? 'sra' : l.id === 'us-mlr' ? 'mlr' : 'mundo');
    for (const h of HISTORIC_CLUBS) GROUP.set(h.team.id, h.league === 'sra' ? 'sra' : 'mlr');
    for (const t of SUPER_CUP_TEAMS) GROUP.set(t.id, 'supercopa');
}

/** Clubes que no están en el catálogo (Mi Club): los ubica la pantalla según la partida en curso. */
let EXTRA: Record<string, LevelGroup> = {};
export function setLevelGroups(extra: Record<string, LevelGroup>) {
    EXTRA = extra;
}

export const levelGroupOf = (id: string): LevelGroup => EXTRA[id] ?? GROUP.get(id) ?? 'mundo';

/** De la escala local de un grupo a la mundial. */
export function toWorld(group: LevelGroup, local: number): number {
    const v =
        group === 'sudamerica' ? 20 + (local - 38) * 0.706
        : group === 'europa' ? local - 10
        : group === 'sra' ? local + 9
        : group === 'mlr' ? local + 7
        : group === 'supercopa' ? local + 6
        : local;
    return Math.max(8, Math.min(99, v));
}

/** Nivel mundial de un equipo a partir del local (sin redondear, para ordenar). */
export const worldLevel = (id: string, local: number) => toWorld(levelGroupOf(id), local);

/** Los niveles con los que se enfrentan dos equipos: el local si son del mismo grupo, el mundial si se cruzan. */
export function pairLevels(a: string, la: number, b: string, lb: number): [number, number] {
    if (levelGroupOf(a) === levelGroupOf(b)) return [la, lb];
    return [worldLevel(a, la), worldLevel(b, lb)];
}

/** Valoración 0-99 de un jugador de club (interna de 1 a 10), según el grupo de su club. */
export const playerWorld = (group: LevelGroup, ovr: number) => Math.round(toWorld(group, 40 + (ovr - 1) * 6));

/** Valoración 0-99 de un jugador de selección: esa partida usa otra cuenta (30 + 7 por punto). */
export const intlWorld = (ovr: number) => Math.round(Math.max(1, Math.min(99, 30 + (ovr - 1) * 7)));

/** Un partido entre grupos distintos, con los niveles y las habilidades llevados a la escala mundial. */
export function crossMatch<T extends { home: SevenTeam; away: SevenTeam; skills?: [PlayerSkill[] | null, PlayerSkill[] | null] }>(cfg: T): T {
    const { home, away } = cfg;
    if (levelGroupOf(home.id) === levelGroupOf(away.id)) return cfg;
    const move = (t: SevenTeam) => {
        const local = t.rating ?? 70;
        return { rating: Math.round(worldLevel(t.id, local)), shift: (worldLevel(t.id, local) - local) / 6 };
    };
    const [h, a] = [move(home), move(away)];
    const c = (v: number) => Math.max(1, Math.min(10, v));
    const bend = (list: PlayerSkill[] | null, d: number) => list?.map((s) => ({ ...s, spd: c(s.spd + d), kick: c(s.kick + d), tkl: c(s.tkl + d), sta: c(s.sta + d) })) ?? null;
    return {
        ...cfg,
        home: { ...home, rating: h.rating },
        away: { ...away, rating: a.rating },
        ...(cfg.skills ? { skills: [bend(cfg.skills[0], h.shift), bend(cfg.skills[1], a.shift)] } : {}),
    };
}

/** Cuántos puntos de la escala 0-99 vale un punto de la interna (1 a 10) en un grupo. */
export const pointScale = (group: LevelGroup) => (group === 'sudamerica' ? 6 * 0.706 : 6);
