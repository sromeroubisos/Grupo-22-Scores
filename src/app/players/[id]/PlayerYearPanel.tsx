'use client';

/**
 * La solapa del año: titular y totales, abanico de rivales, línea de tiempo y
 * torneos. "Reproducir" va destapando los partidos en orden, y todo (números,
 * abanico, línea) se vuelve a sumar con lo destapado. Las cuentas viven en
 * `lib/services/playerYear.ts`.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Pause, Play } from 'lucide-react';
import PlayerHeadIcon from '@/components/PlayerHeadIcon';
import TeamLogo from '@/components/TeamLogo';
import { useIdioma } from '@/idiomas/IdiomaProvider';
import type { PlayerProfileMatch } from '@/lib/services/localPlayerProfile';
import { totalsOf } from '@/lib/services/playerProfileAggregate';
import { rivalOf, scoreOf, yearHeadline, type PlayerYear } from '@/lib/services/playerYear';
import { formatMatchDate } from './PlayerProfile';
import styles from './PlayerYearPanel.module.css';


/* Geometría del abanico, en unidades de un lienzo de 400 × 400. */
const CENTER = 200;
const SWEEP = 280;
/** Con pocos partidos las porciones no se ensanchan más que esto. */
const MIN_SLOTS = 18;
const BAR_FROM = 62;
const BAR_MIN = 34;
const BAR_MAX = 100;
const CREST_AT = 177;
const TRY_AT = 194;

const RESULT_LABEL = { win: 'Ganado', draw: 'Empatado', loss: 'Perdido' } as const;

/** Grados desde las doce, en el sentido del reloj. */
function point(radius: number, degrees: number): [number, number] {
    const radians = (degrees * Math.PI) / 180;
    return [CENTER + radius * Math.sin(radians), CENTER - radius * Math.cos(radians)];
}

function slice(from: number, to: number, start: number, end: number): string {
    const p = (radius: number, degrees: number) => point(radius, degrees).map((n) => n.toFixed(2)).join(' ');
    return `M ${p(from, start)} L ${p(to, start)} A ${to} ${to} 0 0 1 ${p(to, end)} L ${p(from, end)} A ${from} ${from} 0 0 0 ${p(from, start)} Z`;
}

/** Dónde cae una fecha dentro del año, de 0 a 1. */
function yearFraction(date: string): number {
    const month = Number(date.slice(5, 7)) - 1;
    const day = Number(date.slice(8, 10)) - 1;
    return Math.min(1, Math.max(0, (month + day / 31) / 12));
}

function describe(match: PlayerProfileMatch): string {
    return [
        rivalOf(match)?.name,
        scoreOf(match),
        match.result ? RESULT_LABEL[match.result] : null,
        formatMatchDate(match.date),
    ]
        .filter(Boolean)
        .join(', ');
}

export default function PlayerYearPanel({ year, name, photo }: { year: PlayerYear; name: string; photo: string | null }) {
    const total = year.matches.length;
    // Los meses salen de Intl: sueltas, "Mar" o "Ago" no se pueden traducir por texto.
    const { idioma } = useIdioma();
    const months = useMemo(() => {
        const format = new Intl.DateTimeFormat(idioma, { month: 'short', timeZone: 'UTC' });
        return Array.from({ length: 12 }, (_, month) => format.format(new Date(Date.UTC(2026, month, 15))).replace('.', ''));
    }, [idioma]);
    const [shown, setShown] = useState(total);
    const [playing, setPlaying] = useState(false);
    const [picked, setPicked] = useState<string | null>(null);
    const wedges = useRef<Array<SVGGElement | null>>([]);

    useEffect(() => {
        if (!playing) return;
        const step = Math.min(600, Math.max(130, Math.round(9000 / total)));
        const timer = window.setTimeout(() => {
            if (shown >= total) setPlaying(false);
            else setShown(shown + 1);
        }, step);
        return () => window.clearTimeout(timer);
    }, [playing, shown, total]);

    const visible = useMemo(() => year.matches.slice(0, shown), [year.matches, shown]);
    const totals = useMemo(() => totalsOf(visible), [visible]);
    const headline = useMemo(() => yearHeadline(year.matches), [year.matches]);

    // La línea acumula puntos; quien no anotó en el año ve crecer sus partidos.
    const scores = useMemo(() => year.matches.some((match) => match.points > 0), [year.matches]);
    const line = useMemo(() => {
        const top = scores ? year.matches.reduce((sum, match) => sum + match.points, 0) : total;
        let sum = 0;
        const path = ['M 0 76'];
        for (const match of visible) {
            const x = (yearFraction(match.date as string) * 1000).toFixed(1);
            path.push(`H ${x}`);
            sum += scores ? match.points : 1;
            path.push(`V ${(76 - (sum / top) * 70).toFixed(1)}`);
        }
        return { path: path.join(' '), sum };
    }, [scores, total, visible, year.matches]);

    const slot = SWEEP / Math.max(total, MIN_SLOTS);
    const first = -(slot * total) / 2;
    const bestScore = Math.max(
        1,
        ...year.matches.map((match) => (match.side === 'away' ? match.away.score : match.home.score) ?? 0),
    );
    const crestSize = Math.min(24, ((CREST_AT * slot * Math.PI) / 180) * 0.92);
    // El lienzo termina donde termina el abanico: con pocos partidos no queda medio cuadro vacío.
    const spread = Math.min(180, -first + slot);
    const height = Math.max(CENTER + 62, point(TRY_AT, spread)[1] + 16);

    const current =
        visible.find((match) => match.id === picked) || (visible.length ? visible[visible.length - 1] : null);
    const currentRival = current ? rivalOf(current) : null;

    const move = (index: number, delta: number) => {
        const next = (index + delta + shown) % shown;
        setPicked(year.matches[next].id);
        wedges.current[next]?.focus();
    };

    const toggle = () => {
        if (playing) {
            setPlaying(false);
            return;
        }
        setPicked(null);
        if (shown >= total) setShown(0);
        setPlaying(true);
    };

    const stats = [
        { key: 'pj', label: totals.matches === 1 ? 'Partido' : 'Partidos', value: totals.matches },
        ...(year.matches.some((match) => match.minutes)
            ? [{ key: 'min', label: 'Minutos', value: totals.minutes }]
            : []),
        { key: 'tries', label: totals.tries === 1 ? 'Try' : 'Tries', value: totals.tries },
        { key: 'pts', label: 'Puntos', value: totals.points },
    ];

    return (
        <div className={styles.layout}>
            <section className={`${styles.card} ${styles.areaSummary}`} aria-label="Resumen del año">
                <p className={styles.eyebrow}>{`El ${year.year} de ${name}`}</p>
                <h2 className={styles.headline}>{headline}</h2>
                <dl className={styles.stats}>
                    {stats.map((stat) => (
                        <div key={stat.key} className={styles.stat}>
                            <dd className={styles.statValue}>{stat.value}</dd>
                            <dt className={styles.statLabel}>{stat.label}</dt>
                        </div>
                    ))}
                </dl>
                <button type="button" className={styles.play} onClick={toggle}>
                    {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
                    <span>{playing ? 'Pausar' : 'Reproducir el año'}</span>
                </button>
            </section>

            <section className={`${styles.card} ${styles.areaFan}`} aria-label="Abanico de rivales">
                <h2 className={styles.title}>Rivales</h2>
                <div className={styles.fan} style={{ aspectRatio: `400 / ${height}` }}>
                    <svg viewBox={`0 0 400 ${height}`} className={styles.fanSvg} role="group" aria-label="Partidos del año">
                        {visible.map((match, index) => {
                            const start = first + index * slot;
                            const gap = Math.min(0.6, slot * 0.1);
                            const middle = start + slot / 2;
                            const own = (match.side === 'away' ? match.away.score : match.home.score) ?? 0;
                            const length = BAR_MIN + (BAR_MAX - BAR_MIN) * (own / bestScore);
                            const score = scoreOf(match);
                            const [sx, sy] = point(BAR_FROM + BAR_MIN / 2, middle);
                            const [tx, ty] = point(TRY_AT, middle);
                            const selected = current?.id === match.id;
                            return (
                                <g
                                    key={match.id}
                                    ref={(node) => {
                                        wedges.current[index] = node;
                                    }}
                                    role="button"
                                    tabIndex={selected ? 0 : -1}
                                    aria-pressed={selected}
                                    aria-label={describe(match)}
                                    className={styles.wedge}
                                    onClick={() => {
                                        setPlaying(false);
                                        setPicked(match.id);
                                    }}
                                    onKeyDown={(event) => {
                                        if (event.key === 'ArrowRight') move(index, 1);
                                        else if (event.key === 'ArrowLeft') move(index, -1);
                                        else return;
                                        event.preventDefault();
                                    }}
                                >
                                    <path
                                        d={slice(BAR_FROM, 196, start + gap, start + slot - gap)}
                                        className={selected ? styles.hitSelected : styles.hit}
                                    />
                                    <path
                                        d={slice(BAR_FROM, BAR_FROM + length, start + gap, start + slot - gap)}
                                        className={styles[`bar_${match.result || 'none'}`]}
                                    />
                                    {/* Con muchos partidos los marcadores se pisan: se leen al tocar. */}
                                    {score && slot >= 9 && (
                                        <text
                                            x={sx}
                                            y={sy}
                                            className={match.result === 'win' ? styles.scoreOnWin : styles.score}
                                            transform={`rotate(${middle < 0 ? middle + 90 : middle - 90} ${sx} ${sy})`}
                                        >
                                            {score}
                                        </text>
                                    )}
                                    {match.stats.tries > 0 && (
                                        <>
                                            <circle cx={tx} cy={ty} r={Math.min(6, crestSize / 2.6)} className={styles.tryDot} />
                                            {match.stats.tries > 1 && (
                                                <text x={tx} y={ty} className={styles.tryCount}>
                                                    {match.stats.tries}
                                                </text>
                                            )}
                                        </>
                                    )}
                                </g>
                            );
                        })}
                    </svg>
                    {visible.map((match, index) => {
                        const rival = rivalOf(match);
                        if (!rival) return null;
                        const [x, y] = point(CREST_AT, first + index * slot + slot / 2);
                        return (
                            <span
                                key={match.id}
                                className={`${styles.crest} ${crestSize < 14 ? styles.crestTiny : ''}`}
                                aria-hidden="true"
                                style={{ left: `${x / 4}%`, top: `${(y / height) * 100}%`, width: `${crestSize / 4}%` }}
                            >
                                <TeamLogo name={rival.name} teamId={rival.id} shortName={rival.shortName} radius="round" />
                            </span>
                        );
                    })}
                    <span className={styles.face} style={{ top: `${(CENTER / height) * 100}%` }}>
                        {photo ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={photo} alt="" loading="lazy" className={styles.faceImg} />
                        ) : (
                            <PlayerHeadIcon size={36} />
                        )}
                    </span>
                </div>

                <ul className={styles.legend}>
                    <li><i className={styles.keyWin} />Ganado</li>
                    <li><i className={styles.keyDraw} />Empatado</li>
                    <li><i className={styles.keyLoss} />Perdido</li>
                    <li><i className={styles.keyTry} />Hizo try</li>
                </ul>

                {current && currentRival && (
                    <Link href={`/matches/${current.id}`} className={styles.detail}>
                        <span className={styles.detailCrest} aria-hidden="true">
                            <TeamLogo name={currentRival.name} teamId={currentRival.id} shortName={currentRival.shortName} size={32} />
                        </span>
                        <span className={styles.detailBody}>
                            <strong>{currentRival.name}</strong>
                            <span className={styles.detailMeta}>
                                {[formatMatchDate(current.date), current.tournamentName].filter(Boolean).join(' · ')}
                            </span>
                        </span>
                        <span className={styles.detailScore}>
                            <strong>{scoreOf(current) || '–'}</strong>
                            {current.points > 0 && (
                                <span className={styles.detailMeta}>
                                    {current.points === 1 ? '1 punto' : `${current.points} puntos`}
                                </span>
                            )}
                        </span>
                    </Link>
                )}
            </section>

            <section className={`${styles.card} ${styles.areaTimeline}`} aria-label="Línea de tiempo">
                <h2 className={styles.title}>Mes a mes</h2>
                <p className={styles.lineLabel}>
                    {scores ? `${line.sum} puntos acumulados` : `${line.sum} partidos jugados`}
                </p>
                <div className={styles.timeline}>
                    <svg viewBox="0 0 1000 80" preserveAspectRatio="none" className={styles.lineSvg} aria-hidden="true">
                        <path d={line.path} className={styles.line} vectorEffect="non-scaling-stroke" />
                    </svg>
                    <div className={styles.marks} aria-hidden="true">
                        {visible.map((match) => (
                            <span
                                key={match.id}
                                className={`${styles.mark} ${styles[`mark_${match.result || 'none'}`]} ${
                                    current?.id === match.id ? styles.markSelected : ''
                                }`}
                                style={{ left: `${yearFraction(match.date as string) * 100}%` }}
                            />
                        ))}
                    </div>
                    <div className={styles.months} aria-hidden="true" data-idioma-propio="">
                        {months.map((month) => (
                            <span key={month}>{month}</span>
                        ))}
                    </div>
                </div>
                <input
                    type="range"
                    min={0}
                    max={total}
                    value={shown}
                    className={styles.scrub}
                    aria-label="Recorrer el año partido por partido"
                    aria-valuetext={`${shown} de ${total} partidos`}
                    onChange={(event) => {
                        setPlaying(false);
                        setPicked(null);
                        setShown(Number(event.target.value));
                    }}
                />
            </section>

            <section className={`${styles.card} ${styles.areaTable}`} aria-label="Torneos del año">
                <h2 className={styles.title}>Torneos</h2>
                <table className={styles.table}>
                    <thead>
                        <tr>
                            <th scope="col">Torneo</th>
                            <th scope="col" data-idioma-tipo="columna">PJ</th>
                            <th scope="col" data-idioma-tipo="columna">G</th>
                            <th scope="col" data-idioma-tipo="columna">E</th>
                            <th scope="col" data-idioma-tipo="columna">P</th>
                            <th scope="col">Tries</th>
                        </tr>
                    </thead>
                    <tbody>
                        {year.competitions.map((competition) => {
                            const sum = totalsOf(competition.matches);
                            return (
                                <tr key={competition.key}>
                                    <th scope="row">
                                        {competition.tournamentId ? (
                                            <Link href={`/tournaments/${competition.tournamentId}`}>{competition.name || 'Torneo'}</Link>
                                        ) : (
                                            competition.name || 'Partidos sueltos'
                                        )}
                                    </th>
                                    <td>{sum.matches}</td>
                                    <td>{sum.wins}</td>
                                    <td>{sum.draws}</td>
                                    <td>{sum.losses}</td>
                                    <td>{sum.tries}</td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </section>
        </div>
    );
}
