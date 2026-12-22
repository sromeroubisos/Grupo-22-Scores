'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Silkscreen } from 'next/font/google';
import Hub from './Hub';
import MatchView, { ControlsHelp, type MatchResult } from './MatchView';
import type { MatchConfig } from './engine';
import { Choice, MenuPitch, Sprite, TeamName, TeamPicker } from './piezas';
import {
    answerCall, baseLevel, createCup, createSeason, CUPS, forfeit, isKnockout, matchSeed, myGame, myTeam, nextEdition, nextSeason, openMatch, playRound, ratingOf, roundName, setPlan, skipAhead,
    WALKOVER, type CupId, type RunState,
} from './season';
import { KEY, loadSaved, saveRuns, SLOTS } from './storage';
import { CLUBS, DIFFICULTIES, MINUTES, NATIONS, teamOf, type Difficulty, type Gender } from './teams';
import styles from './hockey.module.css';

const pixel = Silkscreen({ subsets: ['latin'], weight: ['400', '700'] });

type Screen =
    | { id: 'menu' }
    | { id: 'ayuda' }
    | { id: 'amistoso' }
    | { id: 'nueva'; kind: 'club' | 'seleccion' }
    | { id: 'hub'; slot: number }
    | { id: 'partido'; cfg: MatchConfig; slot: number | null }
    | { id: 'final'; cfg: MatchConfig; slot: number | null; res: MatchResult };

const newSeed = () => Math.floor(Math.random() * 2 ** 31);
const GENDERS: { id: Gender; label: string }[] = [{ id: 'damas', label: 'Damas' }, { id: 'caballeros', label: 'Caballeros' }];

export default function HockeyGame() {
    const [screen, setScreen] = useState<Screen>({ id: 'menu' });
    const [runs, setRuns] = useState<(RunState | null)[]>(() => Array(SLOTS).fill(null));
    const [ready, setReady] = useState(false);
    const [outdated, setOutdated] = useState(false);
    const [touch, setTouch] = useState(false);
    const [gender, setGender] = useState<Gender>('damas');
    const [difficulty, setDifficulty] = useState<Difficulty>('facil');
    const [minutes, setMinutes] = useState<number>(4);
    const [mine, setMine] = useState<string | null>(null);
    const [rival, setRival] = useState<string | null>(null);
    const [cup, setCup] = useState<CupId>('mundial');
    const mainRef = useRef<HTMLElement>(null);
    const first = useRef(true);
    const moved = useRef(0);

    useEffect(() => {
        const s = loadSaved();
        setRuns(s.runs);
        setOutdated(s.outdated);
        setReady(true);
        setTouch(window.matchMedia('(hover: none) and (pointer: coarse)').matches);
    }, []);

    // Cada pantalla arranca de arriba y con el foco en su contenido, no en un botón que ya no está.
    useEffect(() => {
        moved.current = performance.now();
        if (first.current) {
            first.current = false;
            return;
        }
        if (screen.id === 'partido') return;
        mainRef.current?.scrollTo(0, 0);
        mainRef.current?.querySelector<HTMLElement>('[data-start]')?.focus({ preventScroll: true });
    }, [screen.id]);

    // Otra pestaña guardó: se toma lo suyo. Con un partido abierto, la partida que se está jugando no se toca.
    const playing = (screen.id === 'partido' || screen.id === 'final') ? screen.slot : null;
    useEffect(() => {
        const sync = (e: StorageEvent) => {
            if (e.key === KEY || e.key === null) setRuns((now) => loadSaved().runs.map((r, i) => (i === playing ? now[i] : r)));
        };
        window.addEventListener('storage', sync);
        return () => window.removeEventListener('storage', sync);
    }, [playing]);

    /** El botón que avanza queda en el mismo lugar: un doble toque no puede jugar dos fechas. */
    const once = (fn: () => void) => {
        const now = performance.now();
        if (now - moved.current < 500) return;
        moved.current = now;
        fn();
    };

    const store = (slot: number, run: RunState | null) => {
        const next = runs.map((r, i) => (i === slot ? run : r));
        setRuns(next);
        saveRuns(next);
    };
    const free = runs.findIndex((r) => !r);
    const full = ready && free < 0;
    const go = (s: Screen) => {
        setMine(null);
        setRival(null);
        setScreen(s);
    };
    const changeGender = (g: Gender) => {
        setGender(g);
        setMine(null);
        setRival(null);
    };
    /** Un rival de nivel parecido al tuyo, para no pensar. */
    const evenRival = () => {
        const base = mine ? teamOf(mine) : null;
        const pool = (base?.flag ? NATIONS : CLUBS).filter((t) => t.gender === gender && t.id !== mine).sort((a, b) => Math.abs(a.rating - (base?.rating ?? 75)) - Math.abs(b.rating - (base?.rating ?? 75)));
        setRival(pool[Math.floor(Math.random() * Math.min(8, pool.length))].id);
    };

    const playSeason = (slot: number) => {
        const run = runs[slot];
        const g = run && myGame(run);
        if (!run || !g) return;
        const now = openMatch(run);
        store(slot, now);
        const other = g.h === run.me ? g.a : g.h;
        setScreen({
            id: 'partido', slot,
            cfg: { home: myTeam(now), away: teamOf(other), ratings: [baseLevel(now), ratingOf(now, other)], difficulty: now.difficulty, minutes: now.minutes, knockout: isKnockout(now), seed: matchSeed(now) },
        });
    };

    /** Se guarda apenas termina: recargar con el cartel de FINAL en pantalla no puede perder el partido. */
    const keep = (slot: number | null, res: MatchResult) => {
        const run = slot === null ? null : runs[slot];
        if (slot !== null && run) {
            store(slot, playRound(run, {
                us: res.score[0], them: res.score[1], pens: res.pens ?? undefined,
                ourScorers: res.log.filter((e) => e.side === 0).map((e) => e.slot), theirScorers: res.log.filter((e) => e.side === 1).map((e) => e.slot),
            }));
        }
    };

    /** Avanza y vuelve arriba, a lo que pasó. Si el botón apretado ya no está, el foco va a las novedades. */
    const advance = (slot: number, run: RunState) => once(() => {
        store(slot, run);
        requestAnimationFrame(() => {
            const main = mainRef.current;
            main?.scrollTo(0, 0);
            const at = document.activeElement;
            if (!at || at === document.body || at.matches(':disabled')) main?.querySelector<HTMLElement>('[data-news]')?.focus({ preventScroll: true });
        });
    });

    /** Irse de un partido de temporada lo pierde. La pausa ya lo avisa y pide confirmar. */
    const leave = (slot: number) => {
        const run = runs[slot];
        if (run) store(slot, forfeit(run));
        setScreen({ id: 'hub', slot });
    };

    const settings = (
        <div className={styles.settings}>
            <Choice<Difficulty> label="Dificultad" value={difficulty} options={DIFFICULTIES} onChange={setDifficulty} />
            <p className={styles.note}>{DIFFICULTIES.find((d) => d.id === difficulty)?.hint}</p>
            <Choice<number> label="Duración" value={minutes} options={MINUTES.map((m) => ({ id: m as number, label: `${m} min` }))} onChange={setMinutes} />
        </div>
    );
    const saved = runs.find(Boolean);
    const hubRun = screen.id === 'hub' ? runs[screen.slot] : null;
    const fullHint = `Tenés las ${SLOTS} partidas ocupadas. Entrá a una y borrala para empezar otra.`;

    return (
        <main ref={mainRef} className={`${styles.page} ${pixel.className}`}>
            {screen.id !== 'menu' && <h1 className={styles.srOnly}>Hockey Argento</h1>}
            {screen.id === 'partido' && (
                <MatchView
                    cfg={screen.cfg}
                    fontFamily={pixel.style.fontFamily}
                    quitLoses={screen.slot !== null}
                    onResult={(res) => keep(screen.slot, res)}
                    onFinish={(res) => setScreen({ id: 'final', cfg: screen.cfg, slot: screen.slot, res })}
                    onQuit={() => (screen.slot === null ? go({ id: 'menu' }) : leave(screen.slot))}
                />
            )}
            {screen.id !== 'partido' && (
                <nav className={styles.bar} aria-label="Juego">
                    {screen.id === 'menu' ? <Link href="/juegos/minijuegos">← Minijuegos</Link> : <button type="button" data-start onClick={() => go({ id: 'menu' })}>← Menú</button>}
                </nav>
            )}

            {screen.id === 'menu' && (
                <div className={styles.menu}>
                    <header className={styles.hero}>
                        <MenuPitch teams={saved ? [saved.me, saved.rival ?? (saved.gender === 'damas' ? 'nd-ned' : 'nc-ned')] : ['nd-arg', 'nd-ned']} />
                        <h1 className={styles.title} data-start tabIndex={-1}>Hockey Argento</h1>
                    </header>
                    <p className={styles.lead}>Clubes y ligas del hockey argentino, en píxeles.</p>
                    {outdated && <p className={styles.warn} role="status">Había una partida de una versión anterior que ya no se puede abrir. Podés empezar otra.</p>}
                    {ready && saved && (
                        <section>
                            <h2>Seguir jugando</h2>
                            <div className={styles.cards}>
                                {runs.map((r, i) => r && (
                                    <button key={i} type="button" className={styles.saved} onClick={() => setScreen({ id: 'hub', slot: i })}>
                                        <Sprite team={teamOf(r.me)} />
                                        <span><strong>{teamOf(r.me).name}</strong><small>{r.title} {r.year}</small><small>{roundName(r)}</small></span>
                                    </button>
                                ))}
                            </div>
                        </section>
                    )}
                    <section>
                        <h2>Jugar</h2>
                        <div className={styles.cards}>
                            <button type="button" onClick={() => go({ id: 'nueva', kind: 'club' })} disabled={full}><strong>Temporada con tu club</strong><small>{full ? fullHint : 'Liga, playoff, Copa Nacional, ascensos y descensos.'}</small></button>
                            <button type="button" onClick={() => go({ id: 'nueva', kind: 'seleccion' })} disabled={full}><strong>Selecciones</strong><small>{full ? fullHint : 'Mundial o Pro League.'}</small></button>
                            <button type="button" onClick={() => go({ id: 'amistoso' })}><strong>Amistoso</strong><small>Dos equipos y a la cancha. No suma para ninguna temporada.</small></button>
                            <button type="button" onClick={() => go({ id: 'ayuda' })}><strong>Cómo se juega</strong><small>Controles, reglas y la semana de trabajo.</small></button>
                        </div>
                    </section>
                    <p className={styles.note}>Los clubes y las ligas son los de los torneos 2026 cargados en G22. Los nombres de jugadoras y jugadores son inventados.</p>
                </div>
            )}

            {screen.id === 'ayuda' && (
                <div className={styles.panel}>
                    <h2>Cómo se juega</h2>
                    <ControlsHelp touch={touch} />
                    <h2>La temporada</h2>
                    <ul className={styles.rules}>
                        <li>Antes de cada partido elegís qué trabajar. Entrenar mejora al equipo y gasta energía; descansar la recupera. Por debajo de 70, el equipo rinde menos.</li>
                        <li>Los cuatro primeros juegan el playoff por el título. Los mejores de cada primera van a la Copa Nacional.</li>
                        <li>Donde hay más de una categoría, el primero asciende y el último desciende. El anteúltimo juega la Promoción contra el ganador del playoff de abajo.</li>
                        <li>La dirigencia pide un puesto. Si lo cumplís, el refuerzo del receso es mejor.</li>
                        <li>Un partido empezado se termina: abandonarlo lo pierde 0-{WALKOVER}.</li>
                    </ul>
                </div>
            )}

            {screen.id === 'amistoso' && (
                <div className={styles.setup}>
                    <h2>Amistoso</h2>
                    <Choice<Gender> label="Rama" value={gender} options={GENDERS} onChange={changeGender} />
                    <div className={styles.pickers}>
                        <section aria-label="Tu equipo"><h3>Tu equipo</h3><TeamPicker gender={gender} value={mine} onPick={setMine} /></section>
                        {mine && <section aria-label="Rival"><h3>Rival</h3><TeamPicker gender={gender} value={rival} onPick={setRival} random={{ label: 'Uno parejo', pick: evenRival }} /></section>}
                    </div>
                    {settings}
                    <div className={styles.go}>
                        {(!mine || !rival || mine === rival) && <p className={styles.note} role="status">{!mine ? 'Elegí tu equipo para empezar.' : !rival ? 'Elegí un rival para empezar.' : 'Elegí dos equipos distintos.'}</p>}
                        <button
                            type="button" className={styles.primary} disabled={!mine || !rival || mine === rival}
                            onClick={() => mine && rival && setScreen({ id: 'partido', slot: null, cfg: { home: teamOf(mine), away: teamOf(rival), difficulty, minutes, knockout: false, seed: newSeed() } })}
                        >
                            Jugar
                        </button>
                    </div>
                </div>
            )}

            {screen.id === 'nueva' && (
                <div className={styles.setup}>
                    <h2>{screen.kind === 'club' ? 'Temporada con tu club' : 'Selecciones'}</h2>
                    {screen.kind === 'seleccion' && (
                        <>
                            <Choice<CupId> label="Torneo" value={cup} options={CUPS.map((c) => ({ id: c.id, label: c.name }))} onChange={setCup} />
                            <p className={styles.note}>{CUPS.find((c) => c.id === cup)?.hint}</p>
                        </>
                    )}
                    <Choice<Gender> label="Rama" value={gender} options={GENDERS} onChange={changeGender} />
                    <TeamPicker key={screen.kind} gender={gender} value={mine} onPick={setMine} only={screen.kind === 'club' ? 'clubes' : 'selecciones'} />
                    {settings}
                    <div className={styles.go}>
                        {!mine && <p className={styles.note} role="status">{screen.kind === 'club' ? 'Elegí un club para empezar.' : 'Elegí una selección para empezar.'}</p>}
                        <button
                            type="button" className={styles.primary} disabled={!mine || free < 0}
                            onClick={() => {
                                if (!mine || free < 0) return;
                                store(free, screen.kind === 'club' ? createSeason(mine, difficulty, minutes, newSeed()) : createCup(cup, mine, difficulty, minutes, newSeed()));
                                setScreen({ id: 'hub', slot: free });
                            }}
                        >
                            Empezar
                        </button>
                    </div>
                </div>
            )}

            {screen.id === 'hub' && hubRun && (
                <Hub
                    key={`${screen.slot}-${hubRun.stage}-${hubRun.year}`}
                    run={hubRun}
                    onPlay={() => once(() => playSeason(screen.slot))}
                    onSim={() => advance(screen.slot, playRound(hubRun, null))}
                    onSkip={() => advance(screen.slot, skipAhead(hubRun))}
                    onForfeit={() => advance(screen.slot, forfeit(hubRun))}
                    onPlan={(p) => store(screen.slot, setPlan(hubRun, p))}
                    onCall={(yes) => store(screen.slot, answerCall(hubRun, yes))}
                    onNext={(offer) => advance(screen.slot, hubRun.kind === 'club' ? nextSeason(hubRun, offer) : nextEdition(hubRun))}
                    onDelete={() => {
                        store(screen.slot, null);
                        go({ id: 'menu' });
                    }}
                />
            )}

            {screen.id === 'final' && (() => {
                const { cfg, res, slot } = screen;
                const [a, b] = res.score;
                const won = a !== b ? a > b : res.pens ? res.pens[0] > res.pens[1] : null;
                const poss = Math.round((100 * res.stats.poss[0]) / Math.max(1, res.stats.poss[0] + res.stats.poss[1]));
                const news = slot === null ? [] : runs[slot]?.news ?? [];
                const goals = (side: 0 | 1) => res.log.filter((g) => g.side === side).map((g, i) => {
                    // El reloj del partido, llevado a los 60 minutos reales.
                    const min = Math.min(60, Math.floor((g.t / (cfg.minutes * 60)) * 60) + 1);
                    return <li key={i}>{min}′ {(side === 0 ? cfg.home : cfg.away).names[g.slot]}{g.how === 'corto' ? ' (corto)' : g.how === 'penal' ? ' (penal)' : ''}</li>;
                });
                return (
                    <div className={styles.final}>
                        <h2>{won === null ? 'Empate' : won ? 'Ganaste' : 'Perdiste'}</h2>
                        <div className={styles.versus}>
                            <div><Sprite team={cfg.home} scale={3} /><TeamName team={cfg.home} /></div>
                            <b>{a} - {b}{res.pens && <small>Penales {res.pens[0]} - {res.pens[1]}</small>}</b>
                            <div><Sprite team={cfg.away} scale={3} /><TeamName team={cfg.away} /></div>
                        </div>
                        {res.log.length > 0 && (
                            <div className={styles.goals}>
                                <ul aria-label={`Goles de ${cfg.home.name}`}>{goals(0)}</ul>
                                <ul aria-label={`Goles de ${cfg.away.name}`}>{goals(1)}</ul>
                            </div>
                        )}
                        <table className={styles.stats}>
                            <tbody>
                                <tr><td>{poss}%</td><th scope="row">Posesión</th><td>{100 - poss}%</td></tr>
                                <tr><td>{res.stats.shots[0]}</td><th scope="row">Tiros</th><td>{res.stats.shots[1]}</td></tr>
                                <tr><td>{res.stats.corners[0]}</td><th scope="row">Cortos</th><td>{res.stats.corners[1]}</td></tr>
                                <tr><td>{res.stats.tackles[0]}</td><th scope="row">Quites</th><td>{res.stats.tackles[1]}</td></tr>
                            </tbody>
                        </table>
                        {news.length > 0 && <div className={styles.news}>{news.map((n) => <p key={n}>{n}</p>)}</div>}
                        <div className={styles.playRow}>
                            {slot !== null ? (
                                <button type="button" className={styles.primary} onClick={() => once(() => setScreen({ id: 'hub', slot }))}>Seguir</button>
                            ) : (
                                <>
                                    <button type="button" className={styles.primary} onClick={() => once(() => setScreen({ id: 'partido', slot: null, cfg: { ...cfg, seed: newSeed() } }))}>Revancha</button>
                                    <button type="button" className={styles.ghost} onClick={() => go({ id: 'menu' })}>Menú</button>
                                </>
                            )}
                        </div>
                    </div>
                );
            })()}
        </main>
    );
}
