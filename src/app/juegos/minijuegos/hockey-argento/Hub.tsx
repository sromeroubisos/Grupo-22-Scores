'use client';

/* La temporada entre partidos: qué viene, qué se trabaja en la semana y cómo está la competencia. */
import { useRef, useState } from 'react';
import { koName, winnerOf, type Game } from './comp';
import { Bar, Choice, onArrows, Roster, Sprite, TeamName, Trophy } from './piezas';
import { ClubHouse, ClubMarket, ClubSquad } from './ClubPanels';
import { baseLevel, nextEditionOf, ratingOf } from './season';
import type { Club } from './club';
import {
    applyWeek, callerName, canTrain, ENERGY_OK, FACET_INFO, firstKnockout, goalMet, isClasico, isKnockout, levelOf, MATCH_COST, MAX_OPEN, myGame, myGroup, myPos, myTeam, REFUSE_COST, REST_GAIN,
    roundName, scorerName, seasonOffers, squadNames, tableOf, topScorers, TRAIN_COST, TRAIN_MAX, WALKOVER, type Plan, type RunState,
} from './season';
import { FACETS, leagueById, POSITIONS, ratingsOf, teamOf } from './teams';
import styles from './hockey.module.css';

function Score({ g }: { g: Game }) {
    if (!g.s) return <b>vs</b>;
    return <b>{g.s[0]} - {g.s[1]}{g.p && <small>({g.p[0]}-{g.p[1]} pen.)</small>}</b>;
}

function GameRow({ g, run }: { g: Game; run: RunState }) {
    return (
        <li data-me={g.h === run.me || g.a === run.me ? '1' : undefined}>
            <TeamName team={teamOf(g.h)} />
            <Score g={g} />
            <TeamName team={teamOf(g.a)} />
            {isClasico(run, g) && <em>Clásico</em>}
        </li>
    );
}

function Table({ run, group }: { run: RunState; group: number }) {
    const league = leagueById(run.leagueId ?? '');
    const rows = tableOf(run, group);
    const n = rows.length;
    const zone = (i: number) => {
        if (!rows.some((r) => r.pj)) return undefined; // con la tabla en cero, el orden es el alfabético
        if (run.kind === 'seleccion') return i < (run.groups.length > 1 ? 2 : 1) ? 'in' : undefined;
        if (league?.up && i === 0) return 'up';
        if (i < 4) return 'in';
        if (league?.down && i === n - 1) return 'out';
        return league?.down && i === n - 2 ? 'promo' : undefined;
    };
    const legend: [string, string][] = run.kind === 'seleccion'
        ? [['in', run.groups.length > 1 ? 'Pasa a cuartos' : 'Campeón']]
        : [
            ...(league?.up ? [['up', `Asciende a ${leagueById(league.up)?.name} y juega el playoff`] as [string, string]] : []),
            ['in', 'Playoff por el título'],
            ...(league?.down ? [['promo', 'Promoción contra la categoría de abajo'], ['out', `Desciende a ${leagueById(league.down)?.name}`]] as [string, string][] : []),
        ];
    return (
        <div>
            <div className={styles.scrollX}>
                <table className={styles.table}>
                    <caption>{run.groups.length > 1 ? `Grupo ${'ABCD'[group]}` : run.title}</caption>
                    <thead>
                        <tr>
                            <th scope="col">#</th><th scope="col">Equipo</th>
                            {['PJ', 'G', 'E', 'P', 'DG', 'Pts'].map((h) => <th scope="col" key={h} data-min={'GEP'.includes(h) ? '1' : undefined}>{h}</th>)}
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((r, i) => (
                            <tr key={r.id} data-me={r.id === run.me ? '1' : undefined} data-zone={zone(i)}>
                                <td>{i + 1}</td><td><TeamName team={teamOf(r.id)} /></td>
                                <td>{r.pj}</td><td data-min="1">{r.g}</td><td data-min="1">{r.e}</td><td data-min="1">{r.p}</td><td>{r.gf - r.gc}</td><td><b>{r.pts}</b></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            {(run.groups.length === 1 || group === myGroup(run)) && (
                <ul className={styles.legend}>
                    {legend.map(([z, text]) => <li key={z} data-zone={z}>{text}</li>)}
                </ul>
            )}
            {(run.groups.length === 1 || group === myGroup(run)) && <p className={styles.note}>Tres puntos por ganar y uno por empatar. Si hay igualdad: diferencia de gol y goles a favor.</p>}
        </div>
    );
}

/** El cuadro entero, con los casilleros que faltan. Una columna por ronda, o una abajo de la otra en el celular. */
function Bracket({ run, rounds, title }: { run: RunState; rounds: Game[][]; title: string }) {
    const cols: (Game | null)[][] = [...rounds];
    while (cols.length && cols[cols.length - 1].length > 1) cols.push(Array(Math.floor(cols[cols.length - 1].length / 2)).fill(null));
    const side = (g: Game, id: string, i: 0 | 1) => {
        const w = winnerOf(g);
        return (
            <span data-me={id === run.me ? '1' : undefined} data-out={w && w !== id ? '1' : undefined}>
                <TeamName team={teamOf(id)} />
                <b>{g.s ? g.s[i] : ''}{g.p && <small>({g.p[i]})</small>}</b>
            </span>
        );
    };
    return (
        <div>
            <h3>{title}</h3>
            <div className={styles.bracket}>
                {cols.map((games, i) => (
                    <section key={i}>
                        <h4>{run.stage === 'promo' ? 'Partido único' : koName(games.length)}</h4>
                        <ol>
                            {games.map((g, j) => (
                                <li key={j}>{g ? <>{side(g, g.h, 0)}{side(g, g.a, 1)}</> : <span className={styles.tbd}>A definir</span>}</li>
                            ))}
                        </ol>
                    </section>
                ))}
            </div>
        </div>
    );
}

/* ---------------- la semana ---------------- */

function Week({ run, onPlan }: { run: RunState; onPlan: (p: Plan) => void }) {
    const after = applyWeek(run).energy;
    const options: { id: Plan; name: string; hint: string }[] = [
        ...FACETS.map((f) => ({ id: f as Plan, name: FACET_INFO[f].name, hint: `${FACET_INFO[f].hint} Cuesta ${TRAIN_COST} de energía.` })),
        { id: 'descanso', name: 'Descanso', hint: run.energy >= 100 ? 'El plantel está entero: descansar esta semana no suma nada.' : `Recuperás hasta ${REST_GAIN} de energía, pero no mejorás nada.` },
    ];
    const plan = run.plan;
    return (
        <section className={styles.week} aria-label="La semana">
            <h3>La semana</h3>
            <div className={styles.energy}>
                <span>Energía</span>
                <div role="meter" aria-label="Energía del plantel" aria-valuemin={0} aria-valuemax={100} aria-valuenow={run.energy} aria-valuetext={after === run.energy ? `${after}` : `${run.energy}, queda en ${after}`} data-low={after < ENERGY_OK ? '1' : undefined}>
                    <i style={{ width: `${Math.min(run.energy, after)}%` }} />
                    <s data-up={after > run.energy ? '1' : undefined} style={{ left: `${Math.min(run.energy, after)}%`, width: `${Math.abs(after - run.energy)}%` }} />
                    <u style={{ left: `${ENERGY_OK}%` }} />
                </div>
                <b>{after === run.energy ? after : `${run.energy} → ${after}`}</b>
            </div>
            {run.weekDone ? (
                <p className={styles.note}>La semana ya está trabajada. Falta jugar.</p>
            ) : (
                <>
                    <div className={styles.plans} role="radiogroup" aria-label="Qué trabajar" onKeyDown={(e) => onArrows(e, true)}>
                        {options.map((o) => (
                            <button key={o.id} type="button" role="radio" aria-checked={plan === o.id} tabIndex={plan === o.id ? 0 : -1} disabled={!canTrain(run, o.id)} onClick={() => onPlan(o.id)}>
                                <span>{o.name}</span>
                                {o.id === 'descanso' ? <small>+{REST_GAIN} energía</small> : canTrain(run, o.id) ? (
                                    <small className={styles.pips} aria-label={`${run.train[o.id]} de ${TRAIN_MAX}`}>
                                        {Array.from({ length: TRAIN_MAX }, (_, i) => <i key={i} data-on={i < run.train[o.id as keyof typeof run.train] ? '1' : undefined} data-next={plan === o.id && i === run.train[o.id as keyof typeof run.train] ? '1' : undefined} />)}
                                    </small>
                                ) : <small>Al máximo</small>}
                            </button>
                        ))}
                    </div>
                    <p className={styles.note}>
                        {options.find((o) => o.id === plan)?.hint} Cada partido gasta {MATCH_COST}. {after < ENERGY_OK ? `Por debajo de ${ENERGY_OK} el equipo rinde menos.` : ''}
                    </p>
                </>
            )}
        </section>
    );
}

/* ---------------- cierre de temporada ---------------- */

/** "Playoff: final" → "la final". */
const phase = (path: string) => path.split(': ')[1].replace(/^(final|fase)/, 'la $1');

function SeasonEnd({ run, onNext }: { run: RunState; onNext: (offer?: string) => void }) {
    const [pick, setPick] = useState<string | null>(null);
    const last = run.history[run.history.length - 1];
    const fem = run.gender === 'damas';
    const offers = seasonOffers(run);
    const met = goalMet(run);
    return (
        <>
            <h2>{run.titles.length ? (fem ? 'Campeonas' : 'Campeones') : run.note || ((run.groups.length > 1 || run.cup === 'copa') && last?.path[0] ? `Quedaste en ${phase(last.path[0])}` : `Terminaste ${last?.pos}.º`)}</h2>
            {run.titles.map((t) => <p key={t} className={styles.trophy}><Trophy /> {t}</p>)}
            {run.note && run.titles.length > 0 && <p>{run.note}</p>}
            {run.kind === 'club' && last?.path.map((p) => <p key={p} className={styles.note}>{p.split(': ')[0]}: quedaste en {phase(p)}.</p>)}
            {run.club ? (
                <>
                    <p>{met ? `Objetivo cumplido: pedían terminar ${run.goal}.º o mejor.` : `Pedían terminar ${run.goal}.º o mejor y no se dio.`}</p>
                    <p className={styles.note}>En el receso el plantel cumple un año, sube alguien de inferiores y se renueva el mercado. Se pierde la mitad de lo entrenado.</p>
                    <div className={styles.playRow}><button type="button" className={styles.primary} onClick={() => onNext()}>Empezar la temporada {run.year + 1}</button></div>
                </>
            ) : run.kind === 'club' ? (
                <>
                    <p>{met ? `Objetivo cumplido: pedían terminar ${run.goal}.º o mejor. La dirigencia se la juega con los refuerzos.` : `Pedían terminar ${run.goal}.º o mejor y no se dio. Hay menos para reforzarse.`}</p>
                    {run.titles.length > 0 && <p className={styles.note}>Al que gana lo salen a buscar: tus rivales también se refuerzan.</p>}
                    <h3 id="hockey-receso">El receso</h3>
                    <div className={styles.offers} role="radiogroup" aria-labelledby="hockey-receso" onKeyDown={(e) => onArrows(e, true)}>
                        {offers.map((o, i) => (
                            <button key={o.id} type="button" role="radio" aria-checked={pick === o.id} tabIndex={pick === o.id || (!pick && i === 0) ? 0 : -1} onClick={() => setPick(o.id)}>
                                <small>{o.title}</small><strong>{o.name}</strong><small>{o.hint}</small>
                            </button>
                        ))}
                    </div>
                    <p className={styles.note}>En el receso se pierde la mitad de lo entrenado.</p>
                    <div className={styles.playRow}>
                    {!pick && <p className={styles.note} role="status">Elegí cómo reforzarte para empezar la temporada {run.year + 1}.</p>}
                    <button type="button" className={styles.primary} disabled={!pick} onClick={() => pick && onNext(pick)}>Empezar la temporada {run.year + 1}</button>
                    </div>
                </>
            ) : (
                <div className={styles.playRow}>
                    <button type="button" className={styles.primary} onClick={() => onNext()}>{run.cup === 'copa' ? 'Jugar otra copa' : run.world ? `Seguir: ${nextEditionOf(run).cup === 'mundial' ? 'Mundial' : 'Pro League'} ${nextEditionOf(run).year}` : `Jugar la edición ${nextEditionOf(run).year}`}</button>
                </div>
            )}
        </>
    );
}

/* ---------------- la pantalla ---------------- */

type Tab = 'partido' | 'tabla' | 'fecha' | 'cuadro' | 'goleo' | 'plantel' | 'mercado' | 'club' | 'vitrina';
const COMP: Tab[] = ['tabla', 'fecha', 'cuadro', 'goleo'];

export interface HubActions {
    onMenu: () => void;
    onPlay: () => void;
    onSim: () => void;
    onSkip: () => void;
    onForfeit: () => void;
    onPlan: (p: Plan) => void;
    onClub: (fn: (c: Club) => Club) => void;
    onCall: (yes: boolean) => void;
    onNext: (offer?: string) => void;
    onDelete: () => void;
}

export default function Hub({ run, onMenu, onPlay, onSim, onSkip, onForfeit, onPlan, onClub, onCall, onNext, onDelete }: { run: RunState } & HubActions) {
    const [tab, setTab] = useState<Tab>('partido');
    const [look, setLook] = useState<number | null>(null);
    const [sure, setSure] = useState(false);
    const [side, setSide] = useState<'me' | 'rival'>('me');
    const erase = useRef<HTMLButtonElement>(null);
    const me = myTeam(run);
    const mine = myGame(run);
    const ready = mine ? applyWeek(run) : run;
    const rival = mine ? teamOf(mine.h === run.me ? mine.a : mine.h) : null;
    const over = run.stage === 'fin';
    const started = run.records.pj > 0 || run.round > 0;
    const calling = run.call?.state === 'pendiente';
    const lost = run.open >= MAX_OPEN;
    const place = (id: string) => (run.stage === 'liga' && run.round > 0 ? `${tableOf(run, myGroup(run)).findIndex((r) => r.id === id) + 1}.º · ` : '');
    const preview = run.stage === 'liga' ? firstKnockout(run) : [];
    const comp: [Tab, string][] = [
        ...(run.rounds.length ? [['tabla', 'Tabla'], ['fecha', 'Fixture']] as [Tab, string][] : []), ...(run.ko.length || preview.length ? [['cuadro', 'Cuadro'] as [Tab, string]] : []), ['goleo', 'Goleo'],
    ];
    // Mi Club suma dos solapas: para que entren todas, lo del torneo va junto.
    const { club } = run;
    const tabs: [Tab, string][] = [
        ['partido', over ? 'Cierre' : 'Partido'], ...(club ? [['tabla', 'Torneo'], ['plantel', 'Plantel'], ['mercado', 'Mercado'], ['club', 'Club']] as [Tab, string][] : [...comp, ['plantel', 'Plantel'] as [Tab, string]]), ['vitrina', 'Vitrina'],
    ];
    const at = club && COMP.includes(tab) ? 'tabla' : tab;
    const names = squadNames(run);
    const ovr = ratingsOf(me, baseLevel(run));
    const out = run.call?.state === 'afuera' ? run.call.slot : -1;
    const r = run.records;
    const now = Math.round(levelOf(run, run.me));
    const then = Math.round(levelOf(ready, run.me));
    const current = Math.min(run.round, run.rounds.length - 1);
    const seen = Math.min(look ?? current, run.rounds.length - 1);
    const titles = run.history.flatMap((h) => h.titles);
    const pos = started && run.stage === 'liga' && run.round > 0 ? myPos(run) : 0;
    return (
        <>
            <Bar back="Menú" onBack={onMenu}>
                <div className={styles.tabs} role="tablist" aria-label="La temporada" onKeyDown={(e) => onArrows(e, true)}>
                    {tabs.map(([id, label]) => (
                        <button key={id} type="button" role="tab" id={`hockey-tab-${id}`} aria-controls="hockey-panel" aria-selected={at === id} tabIndex={at === id ? 0 : -1} onClick={() => { setTab(id); setLook(null); }}>{label}</button>
                    ))}
                </div>
                {club && <b className={styles.credits}>{club.credits}<small>créditos</small></b>}
            </Bar>
            <div role="tabpanel" id="hockey-panel" aria-labelledby={`hockey-tab-${at}`}>
            {tab === 'partido' && (
            <div className={styles.hub} data-solo={over || !mine || lost ? '1' : undefined}>
            <section className={styles.next} aria-label="Próximo partido">
                <p className={styles.kicker}>{run.title} {run.year} · {roundName(run)}</p>
                {(run.last || run.news.length > 0) && (
                    <div className={styles.news} role="status" data-news tabIndex={-1}>
                        {run.last && <ul className={styles.games}><GameRow g={run.last} run={{ ...run, rival: null }} /></ul>}
                        {run.news.map((n) => <p key={n}>{n}</p>)}
                    </div>
                )}
                {over ? <SeasonEnd run={run} onNext={onNext} /> : mine && rival ? (
                    <>
                        {run.stage === 'promo' && <p className={styles.tag}>{mine.h === run.me ? 'Si perdés, bajás de categoría' : 'Si ganás, ascendés'}</p>}
                        {isClasico(run, mine) && <p className={styles.tag}>Clásico</p>}
                        <div className={styles.versus}>
                            <div><Sprite team={me} scale={3} /><TeamName team={me} /><small>{place(run.me)}Nivel {now === then ? now : `${now}→${then}`}</small></div>
                            <b>vs</b>
                            <div><Sprite team={rival} scale={3} /><TeamName team={rival} /><small>{place(rival.id)}Nivel {Math.round(levelOf(run, rival.id))}</small></div>
                        </div>
                        {isKnockout(run) && <p className={styles.note}>Partido único. Si empatan, se define por penales.</p>}
                        {lost ? (
                            <>
                                <p className={styles.warn}>Saliste dos veces a jugar este partido y no lo terminaste. Queda perdido 0-{WALKOVER}.</p>
                                <div className={styles.playRow}><button type="button" className={styles.primary} onClick={onForfeit}>Aceptar y seguir</button></div>
                            </>
                        ) : (
                            <>
                                {run.open > 0 && <p className={styles.warn}>Este partido quedó por la mitad. Podés empezarlo una vez más; si se vuelve a cortar, se pierde 0-{WALKOVER}.</p>}
                                <div className={styles.playRow}>
                                    {calling && <p className={styles.note}>Respondé la convocatoria para jugar.</p>}
                                    <button type="button" className={styles.primary} onClick={onPlay} disabled={calling}>Jugar</button>
                                    {run.open === 0 && <button type="button" className={styles.ghost} onClick={onSim} disabled={calling}>Simular la fecha</button>}
                                </div>
                            </>
                        )}
                    </>
                ) : (
                    <>
                        <h2>{isKnockout(run) ? (run.path.length ? 'Quedaste afuera' : 'No clasificaste') : 'Fecha libre'}</h2>
                        <p className={styles.note}>{isKnockout(run) ? `${run.koTitle} sigue sin tu equipo.` : 'Esta fecha no jugás.'}</p>
                        <div className={styles.playRow}><button type="button" className={styles.primary} onClick={onSkip}>{isKnockout(run) ? 'Ver cómo termina' : 'Seguir'}</button></div>
                    </>
                )}
            </section>
            {!over && mine && !lost && (
                <section className={styles.side} aria-label="Antes de jugar">
                    {calling && run.call ? (
                            <div className={styles.call}>
                                <strong>{names[run.call.slot]}, a {callerName(run)}</strong>
                                <p>{run.gender === 'damas' ? 'La llaman por sus goles. Se perdería' : 'Lo llaman por sus goles. Se perdería'} los próximos dos partidos.</p>
                                <button type="button" className={styles.ghost} onClick={() => onCall(true)}>
                                    {run.gender === 'damas' ? 'Cederla' : 'Cederlo'}<small>-3 de nivel por dos partidos. Vuelve con +2 de Técnica y +1 de Definición.</small>
                                </button>
                                <button type="button" className={styles.ghost} onClick={() => onCall(false)}>
                                    Pedir que se quede<small>Jugás con todo, pero el vestuario lo siente: -{REFUSE_COST} de energía.</small>
                                </button>
                            </div>
                        ) : <Week run={run} onPlan={onPlan} />}
                {run.goal > 0 && !over && run.stage === 'liga' && (
                    <p className={styles.goal}><b>La dirigencia pide</b> terminar {run.goal}.º o mejor.{pos > 0 && ` Hoy vas ${pos}.º.`}</p>
                )}
                </section>
            )}
            </div>
            )}
            {tab !== 'partido' && (
                <div className={`${styles.panel} ${styles.panelBody}`}>
                    {club && COMP.includes(tab) && <Choice<Tab> label="Torneo" hideLabel value={tab} options={comp.map(([id, label]) => ({ id, label }))} onChange={(t) => { setTab(t); setLook(null); }} />}
                    {club && tab === 'plantel' && <ClubSquad run={run} club={club} onClub={onClub} />}
                    {club && tab === 'mercado' && <ClubMarket run={run} club={club} onClub={onClub} />}
                    {club && tab === 'club' && <ClubHouse club={club} onClub={onClub} />}
                    {tab === 'tabla' && (
                        <div className={run.groups.length > 1 ? styles.groups : undefined}>
                            {[myGroup(run), ...run.groups.map((_, i) => i).filter((i) => i !== myGroup(run))].map((g) => <Table key={g} run={run} group={g} />)}
                        </div>
                    )}
                    {tab === 'fecha' && (
                        <div>
                            <div className={styles.stepper}>
                                <button type="button" aria-label="Fecha anterior" disabled={seen <= 0} onClick={() => setLook(seen - 1)}>◀</button>
                                <h3 aria-live="polite">Fecha {seen + 1} de {run.rounds.length}{seen < run.round ? ' · Jugada' : seen === current && run.stage === 'liga' ? ' · La que viene' : ''}</h3>
                                <button type="button" aria-label="Fecha siguiente" disabled={seen >= run.rounds.length - 1} onClick={() => setLook(seen + 1)}>▶</button>
                            </div>
                            <ul className={`${styles.games} ${styles.day}`}>{run.rounds[seen].map((g) => <GameRow key={g.h + g.a} g={g} run={run} />)}</ul>
                        </div>
                    )}
                    {tab === 'cuadro' && (run.ko.length
                        ? <Bracket run={run} rounds={run.ko} title={run.stage === 'playoff' && run.kind === 'club' ? `Playoff · ${run.koTitle}` : run.koTitle} />
                        : (
                            <>
                                <Bracket run={run} rounds={[preview]} title={run.round > 0 ? 'Si la fase terminara hoy' : 'Así se arma, con la tabla en cero'} />
                                <p className={styles.note}>{run.kind === 'club' ? 'Se cruzan 1.º con 4.º y 2.º con 3.º.' : 'El primero de cada grupo se cruza con un segundo de otro. Las dos de un mismo grupo recién pueden volver a verse en la final.'}</p>
                            </>
                        ))}
                    {tab === 'goleo' && (
                        Object.keys(run.scorers).length ? (
                            <ol className={styles.scorers}>
                                {topScorers(run, 12).map((s) => (
                                    <li key={`${s.team}#${s.slot}`} data-me={s.team === run.me ? '1' : undefined}>
                                        <span>{scorerName(run, s.team, s.slot)}<small>{teamOf(s.team).name}</small></span><b>{s.goals}</b>
                                    </li>
                                ))}
                            </ol>
                        ) : <p className={styles.note}>Todavía no hubo goles.</p>
                    )}
                    {!club && tab === 'plantel' && (
                        <>
                            {rival && <Choice label="Equipo" hideLabel value={side} options={[{ id: 'me', label: 'El tuyo' }, { id: 'rival', label: `El rival: ${rival.name}` }]} onChange={(v: 'me' | 'rival') => setSide(v)} />}
                            {rival && side === 'rival' ? <Roster team={rival} rating={ratingOf(run, rival.id)} /> : (
                            <>
                            <ul className={styles.squad}>
                                {names.map((n, i) => (i < 7 || out >= 0 || run.scorers[`${run.me}#7`]) && (
                                    <li key={n}>
                                        {i < 7 && <Sprite team={me} i={i} />}
                                        {i < 7 && <b aria-label={`Valoración ${ovr[i]}`}>{ovr[i]}</b>}
                                        <span>{n}<small>{i === 7 ? 'Suplente' : POSITIONS[i]} · {run.scorers[`${run.me}#${i}`] ?? 0} {run.scorers[`${run.me}#${i}`] === 1 ? 'gol' : 'goles'}{i === out ? ' · En la selección' : ''}{run.squad[i] ? ' · Refuerzo' : ''}</small></span>
                                    </li>
                                ))}
                            </ul>
                            <h3>Lo entrenado</h3>
                            <ul className={styles.facets}>
                                {FACETS.map((f) => <li key={f}><span>{FACET_INFO[f].name}</span><b>{run.train[f]} de {TRAIN_MAX}</b><small>{FACET_INFO[f].hint}</small></li>)}
                            </ul>
                            </>
                            )}
                        </>
                    )}
                    {tab === 'vitrina' && (
                        <>
                            <h3>Títulos</h3>
                            {titles.length ? <ul className={styles.shelf}>{titles.map((t) => <li key={t}><Trophy size={36} /><span>{t}</span></li>)}</ul> : <p className={styles.note}>La vitrina está vacía. El primer título va acá.</p>}
                            <h3>Récords</h3>
                            <dl className={styles.records}>
                                <div><dt>Partidos</dt><dd>{r.pj}</dd></div>
                                <div><dt>Ganados, empatados, perdidos</dt><dd>{r.g} · {r.e} · {r.p}</dd></div>
                                <div><dt>Goles a favor y en contra</dt><dd>{r.gf} · {r.gc}</dd></div>
                                <div><dt>Mejor racha sin perder</dt><dd>{r.best}</dd></div>
                                {r.big && <div><dt>Mayor goleada</dt><dd>{r.big.s[0]}-{r.big.s[1]} a {teamOf(r.big.rival).name}, {r.big.year}</dd></div>}
                                {run.rival && <div><dt>Clásicos. Hoy el rival es {teamOf(run.rival).name}</dt><dd>{r.clasico.join(' · ')}</dd></div>}
                            </dl>
                            {run.rival && <p className={styles.note}>El clásico lo arma el juego: el club de tu liga con el nivel más parecido al tuyo.</p>}
                            <h3>Año por año</h3>
                            {run.history.length ? (
                                <ul className={styles.history}>
                                    {[...run.history].reverse().map((h) => (
                                        <li key={h.year}>
                                            <b>{h.year}</b>
                                            <span>{h.league}{run.cup === 'copa' ? '' : `: ${h.pos}.º`}{run.groups.length > 1 ? ' del grupo' : ''}{h.note ? ` · ${h.note}` : ''}{h.path.map((p) => <small key={p}>{p}</small>)}{h.titles.map((t) => <em key={t}>{t}</em>)}</span>
                                        </li>
                                    ))}
                                </ul>
                            ) : <p className={styles.note}>Tu primera temporada está en juego.</p>}
                {sure ? (
                    <div className={styles.sure}>
                        <span>Se borra para siempre.</span>
                        <button type="button" className={styles.danger} onClick={onDelete}>Borrar</button>
                        <button type="button" className={styles.ghost} autoFocus onClick={() => { setSure(false); requestAnimationFrame(() => erase.current?.focus()); }}>No</button>
                    </div>
                ) : (
                    <button type="button" ref={erase} className={styles.linkBtn} onClick={() => setSure(true)}>Borrar partida</button>
                )}
                        </>
                    )}
                </div>
            )}
            </div>
        </>
    );
}
