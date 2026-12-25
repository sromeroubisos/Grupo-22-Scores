'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import ExportImage from '@/components/ExportImage';
import TeamLogo from '@/components/TeamLogo';
import { useSport } from '@/context/SportContext';
import {
    groupTournaments,
    pickDefaultTournament,
    pickPhase,
    type PublicPhase,
    type PublicTableRow,
    type PublicTableTournament,
} from '@/lib/standings/publicTables';
import styles from './page.module.css';

type TournamentTables = { id: string; season: string; phases: PublicPhase[] };
type Loaded<T> = { key: string; data: T | null };

const signed = (value: number) => (value > 0 ? `+${value}` : String(value));

async function readJson<T>(url: string, signal: AbortSignal): Promise<T> {
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`${url} respondió ${response.status}`);
    return response.json() as Promise<T>;
}

/** `data: null` con la misma `key` quiere decir que el pedido falló. */
function useJson<T>(url: string | null, attempt: number) {
    const key = `${url}#${attempt}`;
    const [loaded, setLoaded] = useState<Loaded<T> | null>(null);

    useEffect(() => {
        if (!url) return;
        const controller = new AbortController();
        readJson<T>(url, controller.signal)
            .then((data) => setLoaded({ key, data }))
            .catch((error) => {
                if (controller.signal.aborted) return;
                console.warn('[tablas]', error);
                setLoaded({ key, data: null });
            });
        return () => controller.abort();
    }, [url, key]);

    const current = loaded?.key === key ? loaded : null;
    return { data: current?.data ?? null, failed: current !== null && current.data === null };
}

function StandingsTable({ rows, sport }: { rows: PublicTableRow[]; sport: string }) {
    const rugby = sport.startsWith('rugby');
    const showBonus = rows.some((row) => row.bonus !== 0);
    return (
        <div className={styles.tableWrapper}>
            <table className={styles.table}>
                <thead>
                    <tr>
                        <th className={styles.thPos}>Pos</th>
                        <th className={styles.thTeam}>Equipo</th>
                        <th className={styles.thPoints}>Pts</th>
                        <th data-idioma-tipo="columna">PJ</th>
                        <th data-idioma-tipo="columna">G</th>
                        <th data-idioma-tipo="columna">E</th>
                        <th data-idioma-tipo="columna">P</th>
                        <th data-idioma-tipo="columna">{rugby ? 'PF' : 'GF'}</th>
                        <th data-idioma-tipo="columna">{rugby ? 'PC' : 'GC'}</th>
                        <th data-idioma-tipo="columna">Dif</th>
                        {showBonus && <th>Bonus</th>}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row) => (
                        <tr key={row.clubId} className={styles.tableRow}>
                            <td><span className={styles.position}>{row.position}</span></td>
                            <td>
                                <Link href={`/clubs/${row.clubId}`} className={styles.teamCell} prefetch={false}>
                                    <TeamLogo name={row.team} logoUrl={row.logo} teamId={row.clubId} size={26} />
                                    <span className={styles.teamName}>{row.team}</span>
                                </Link>
                            </td>
                            <td className={styles.points}>{row.points}</td>
                            <td>{row.played}</td>
                            <td>{row.won}</td>
                            <td>{row.drawn}</td>
                            <td>{row.lost}</td>
                            <td>{row.scored}</td>
                            <td>{row.conceded}</td>
                            <td className={row.difference > 0 ? styles.positive : row.difference < 0 ? styles.negative : undefined}>
                                {signed(row.difference)}
                            </td>
                            {showBonus && <td>{row.bonus}</td>}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function TableSkeleton() {
    return (
        <div className={styles.skeleton} role="status" aria-label="Cargando posiciones">
            {Array.from({ length: 12 }, (_, index) => <span key={index} className={styles.skeletonRow} />)}
        </div>
    );
}

function Retry({ text, onRetry }: { text: string; onRetry: () => void }) {
    return (
        <div className={styles.message} role="alert">
            <p>{text}</p>
            <button type="button" className={styles.retry} onClick={onRetry}>Reintentar</button>
        </div>
    );
}

export default function TablasPage() {
    const { activeSports, selectedSport, setSelectedSport } = useSport();
    const [attempt, setAttempt] = useState(0);
    const [chosenId, setChosenId] = useState<string | null>(null);
    const [chosenPhase, setChosenPhase] = useState<string | null>(null);

    // Un enlace compartido (`/tablas?torneo=…`) abre ese torneo. Se lee después de
    // montar: el servidor no conoce la dirección y tiene que pintar lo mismo.
    useEffect(() => {
        const fromUrl = new URLSearchParams(window.location.search).get('torneo');
        if (fromUrl) setChosenId(fromUrl);
    }, []);

    const index = useJson<{ tournaments: PublicTableTournament[] }>('/api/public/tablas', attempt);
    const list = useMemo(() => {
        const visible = new Set<string>(activeSports.map((sport) => sport.id));
        return (index.data?.tournaments ?? []).filter((item) => visible.has(item.sport));
    }, [index.data, activeSports]);
    const sports = useMemo(() => activeSports.filter((sport) => list.some((item) => item.sport === sport.id)), [activeSports, list]);

    const chosen = list.find((item) => item.id === chosenId) ?? null;
    const sportId = chosen?.sport ?? sports.find((sport) => sport.id === selectedSport.id)?.id ?? sports[0]?.id ?? '';
    const tournament = useMemo(() => chosen ?? pickDefaultTournament(list, sportId), [chosen, list, sportId]);
    const groups = useMemo(() => groupTournaments(list, sportId), [list, sportId]);
    const group = groups.find((item) => item.name === tournament?.group) ?? null;

    const tables = useJson<TournamentTables>(tournament ? `/api/public/tablas?torneo=${tournament.id}` : null, attempt);
    const phases = tables.data?.phases ?? [];
    const phase = phases.find((item) => item.id === chosenPhase) ?? pickPhase(phases);

    const choose = (next: PublicTableTournament | null | undefined) => {
        if (!next) return;
        setChosenId(next.id);
        setChosenPhase(null);
        window.history.replaceState(window.history.state, '', `/tablas?torneo=${next.id}`);
    };

    const retry = () => setAttempt((value) => value + 1);
    const empty = index.data !== null && !tournament;
    const missing = index.data !== null && chosenId !== null && !chosen && tournament !== null;
    const subtitle = [phases.length > 1 ? phase?.name : null, tables.data?.season && `Temporada ${tables.data.season}`]
        .filter(Boolean)
        .join(' · ');
    const exportRows = (rows: PublicTableRow[]) => rows.map((row) => ({
        pos: row.position,
        team: row.team,
        teamLogo: row.logo ?? undefined,
        played: row.played,
        won: row.won,
        lost: row.lost,
        diff: signed(row.difference),
        points: row.points,
    }));

    return (
        <div className={styles.page}>
            <section className={styles.header}>
                <div className="container">
                    <div className={styles.headerContent}>
                        <div>
                            <h1 className={styles.title}>Tablas de Posiciones</h1>
                            <p className={styles.subtitle}>
                                Las posiciones de cada torneo, con los resultados cargados hasta hoy.
                            </p>
                        </div>

                        <div className={styles.headerActions}>
                            {tournament && phase ? (
                                <ExportImage
                                    template="standings"
                                    tournamentId={tournament.id}
                                    data={{
                                        title: tournament.name,
                                        subtitle: subtitle || 'Clasificación',
                                        sport: tournament.sport,
                                        rows: exportRows(phase.tables.flatMap((table) => table.rows)),
                                        groups: phase.tables.length > 1
                                            ? phase.tables.map((table) => ({ name: table.name ?? 'Zona', rows: exportRows(table.rows) }))
                                            : undefined,
                                    }}
                                    filename={`tabla-${tournament.name}`}
                                />
                            ) : null}
                        </div>
                    </div>

                    <div className={styles.filters}>
                        <select
                            className={styles.select}
                            aria-label="Deporte"
                            value={sportId}
                            disabled={sports.length === 0}
                            onChange={(event) => {
                                const next = sports.find((sport) => sport.id === event.target.value);
                                if (!next) return;
                                setSelectedSport(next);
                                choose(pickDefaultTournament(list, next.id));
                            }}
                        >
                            {sports.length === 0 && <option value="">Deporte</option>}
                            {sports.map((sport) => <option key={sport.id} value={sport.id}>{sport.nameEs}</option>)}
                        </select>

                        <select
                            className={styles.select}
                            aria-label="Unión o federación"
                            value={group?.name ?? ''}
                            disabled={groups.length === 0}
                            onChange={(event) => choose(groups.find((item) => item.name === event.target.value)?.tournaments[0])}
                        >
                            {groups.length === 0 && <option value="">Unión</option>}
                            {groups.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}
                        </select>

                        <select
                            className={styles.select}
                            aria-label="Torneo"
                            value={tournament?.id ?? ''}
                            disabled={!group}
                            onChange={(event) => choose(list.find((item) => item.id === event.target.value))}
                        >
                            {!group && <option value="">Torneo</option>}
                            {group?.tournaments.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                        </select>
                    </div>
                </div>
            </section>

            <section className={styles.content}>
                <div className="container">
                    {missing && (
                        <p className={styles.notice} role="status">
                            El torneo del enlace no tiene posiciones publicadas. Te mostramos otro.
                        </p>
                    )}
                    <div className={styles.tableCard}>
                        <div className={styles.tableHeader}>
                            <div>
                                <h2 className={styles.tableTournament}>{tournament?.name ?? 'Posiciones'}</h2>
                                <p className={styles.tableMeta}>{subtitle}</p>
                            </div>
                            <div className={styles.tableTools}>
                                {phases.length > 1 && (
                                    <select
                                        className={styles.select}
                                        aria-label="Fase"
                                        value={phase?.id ?? ''}
                                        onChange={(event) => setChosenPhase(event.target.value)}
                                    >
                                        {phases.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                                    </select>
                                )}
                                {tournament && (
                                    <Link href={`/tournaments/${tournament.id}`} className={styles.tournamentLink}>Ver torneo</Link>
                                )}
                            </div>
                        </div>

                        {index.failed || tables.failed ? (
                            <Retry text="No pudimos traer las posiciones. Probá de nuevo en un rato." onRetry={retry} />
                        ) : empty ? (
                            <div className={styles.message}>
                                <p>Todavía no hay tablas cargadas.</p>
                                <Link href="/tournaments" className={styles.tournamentLink}>Ver los torneos</Link>
                            </div>
                        ) : !tables.data ? (
                            <TableSkeleton />
                        ) : !phase ? (
                            <div className={styles.message}><p>Este torneo todavía no tiene posiciones.</p></div>
                        ) : (
                            phase.tables.map((table) => (
                                <div key={table.id}>
                                    {table.name && <h3 className={styles.zone}>{table.name}</h3>}
                                    <StandingsTable rows={table.rows} sport={tournament?.sport ?? ''} />
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </section>
        </div>
    );
}
