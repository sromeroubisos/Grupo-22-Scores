// Lo que muestra `/tablas`: el índice de torneos con posiciones y las tablas de
// un torneo ordenadas por fase y zona. Qué tablas hay sale de lo guardado en
// `tournament_standings`; las filas, del cálculo en vivo con los partidos (el
// mismo de la ficha), porque lo guardado puede quedar atrasado. Sin
// dependencias, para poder probarlo solo.

export type PublicTableTournament = {
    id: string;
    name: string;
    sport: string;
    /** Unión que lo organiza; sin unión, el país. */
    group: string;
    argentina: boolean;
    priority: number;
    updatedAt: string | null;
};

export type StandingInput = {
    club_id: string;
    position: number | null;
    played: number | null;
    won: number | null;
    drawn: number | null;
    lost: number | null;
    scored: number | null;
    conceded: number | null;
    bonus_points: number | null;
    points: number | null;
    stats: { difference?: number | null; team_name?: string | null; team_logo?: string | null } | null;
    club: { name: string | null; logo_url: string | null } | null;
    phase: { id: string; name: string | null; order_index: number | null; is_active: boolean | null } | null;
    group: { id: string; name: string | null; order_index: number | null } | null;
};

export type PublicTableRow = {
    clubId: string;
    team: string;
    logo: string | null;
    position: number;
    played: number;
    won: number;
    drawn: number;
    lost: number;
    scored: number;
    conceded: number;
    difference: number;
    bonus: number;
    points: number;
};

export type PublicTable = { id: string; name: string | null; rows: PublicTableRow[] };
export type PublicPhase = { id: string; name: string; active: boolean; tables: PublicTable[] };

type PhaseBucket = {
    info: NonNullable<StandingInput['phase']>;
    tables: Map<string, { group: StandingInput['group']; rows: PublicTableRow[] }>;
};

const byText = (a: string, b: string) => a.localeCompare(b, 'es', { sensitivity: 'base', numeric: true });

function toRow(row: StandingInput): PublicTableRow {
    const scored = row.scored ?? 0;
    const conceded = row.conceded ?? 0;
    return {
        clubId: row.club_id,
        team: row.club?.name || row.stats?.team_name || 'Equipo',
        logo: row.club?.logo_url || row.stats?.team_logo || null,
        position: row.position ?? 0,
        played: row.played ?? 0,
        won: row.won ?? 0,
        drawn: row.drawn ?? 0,
        lost: row.lost ?? 0,
        scored,
        conceded,
        difference: row.stats?.difference ?? scored - conceded,
        bonus: Number(row.bonus_points ?? 0),
        points: Number(row.points ?? 0),
    };
}

/** Una fila de `/api/db/standings`. */
export type LiveStanding = {
    team_id: string | null;
    team_name: string;
    team_logo: string | null;
    position: number;
    matches_total: number;
    wins_total: number;
    draws_total: number;
    losses_total: number;
    goals_for: number;
    goals_against: number;
    goal_difference: number;
    bonus_points: number | string;
    points_total: number | string;
};

/**
 * La tabla con las filas recién calculadas. Se queda con las guardadas si la
 * tabla se carga a mano (`persisted`) o si los partidos no alcanzan para armarla:
 * las temporadas viejas tienen la tabla oficial y no los resultados.
 */
export function withLiveRows(
    table: PublicTable,
    live: { source?: string; standings?: LiveStanding[] } | null,
): PublicTable {
    const rows = live?.source === 'calculated' ? live.standings ?? [] : [];
    if (!rows.some((row) => row.matches_total > 0)) return table;
    return {
        ...table,
        rows: rows.map((row) => ({
            clubId: row.team_id ?? '',
            team: row.team_name,
            logo: row.team_logo || null,
            position: row.position,
            played: row.matches_total,
            won: row.wins_total,
            drawn: row.draws_total,
            lost: row.losses_total,
            scored: row.goals_for,
            conceded: row.goals_against,
            difference: row.goal_difference,
            bonus: Number(row.bonus_points),
            points: Number(row.points_total),
        })),
    };
}

/** Agrupa por fase y zona. Una tabla donde nadie jugó todavía no se muestra. */
export function buildPhaseTables(rows: StandingInput[]): PublicPhase[] {
    const phases = new Map<string, PhaseBucket>();

    for (const row of rows) {
        if (!row.phase) continue;
        const phase: PhaseBucket = phases.get(row.phase.id) ?? { info: row.phase, tables: new Map() };
        phases.set(row.phase.id, phase);
        const key = row.group?.id ?? 'general';
        const table = phase.tables.get(key) ?? { group: row.group, rows: [] };
        phase.tables.set(key, table);
        table.rows.push(toRow(row));
    }

    return [...phases.values()]
        .sort((a, b) => (a.info.order_index ?? 0) - (b.info.order_index ?? 0) || byText(a.info.id, b.info.id))
        .map(({ info, tables }) => {
            const played = [...tables.entries()].filter(([, table]) => table.rows.some((row) => row.played > 0));
            return {
                id: info.id,
                name: info.name?.trim() || 'Fase única',
                active: info.is_active === true,
                tables: played
                    // La general (sin zona) va primero; después, las zonas en su orden.
                    .sort(([, a], [, b]) => (
                        Number(Boolean(a.group)) - Number(Boolean(b.group))
                        || (a.group?.order_index ?? 0) - (b.group?.order_index ?? 0)
                        || byText(a.group?.name ?? '', b.group?.name ?? '')
                    ))
                    .map(([id, table]) => ({
                        id,
                        name: table.group ? table.group.name?.trim() || 'Zona' : (played.length > 1 ? 'General' : null),
                        rows: table.rows.sort((a, b) => a.position - b.position || byText(a.team, b.team)),
                    })),
            };
        })
        .filter((phase) => phase.tables.length > 0);
}

/** La fase en juego; si ninguna está marcada, la última. */
export function pickPhase(phases: PublicPhase[]): PublicPhase | null {
    return phases.filter((phase) => phase.active).at(-1) ?? phases.at(-1) ?? null;
}

/** Cuál se abre sin elegir: Argentina primero, después la prioridad del catálogo y lo más reciente. */
export function pickDefaultTournament(list: PublicTableTournament[], sport: string): PublicTableTournament | null {
    return list
        .filter((item) => item.sport === sport)
        .sort((a, b) => (
            Number(b.argentina) - Number(a.argentina)
            || b.priority - a.priority
            || (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '')
            || byText(a.name, b.name)
        ))[0] ?? null;
}

/** Uniones de un deporte, las argentinas primero, con sus torneos ordenados. */
export function groupTournaments(list: PublicTableTournament[], sport: string) {
    const groups = new Map<string, PublicTableTournament[]>();
    for (const item of list) {
        if (item.sport !== sport) continue;
        const bucket = groups.get(item.group);
        if (bucket) bucket.push(item);
        else groups.set(item.group, [item]);
    }
    return [...groups.entries()]
        .map(([name, tournaments]) => ({
            name,
            argentina: tournaments.some((item) => item.argentina),
            tournaments: tournaments.sort((a, b) => b.priority - a.priority || byText(a.name, b.name)),
        }))
        .sort((a, b) => Number(b.argentina) - Number(a.argentina) || byText(a.name, b.name));
}
