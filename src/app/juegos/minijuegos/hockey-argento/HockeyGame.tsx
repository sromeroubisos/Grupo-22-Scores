'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Silkscreen } from 'next/font/google';
import Hub from './Hub';
import MatchView, { ControlsHelp, type MatchResult } from './MatchView';
import type { MatchConfig, Practice } from './engine';
import type { Founding } from './club';
import { Bar, Choice, MenuPitch, Sprite, TeamName } from './piezas';
import Setup, { type Prefs, type SetupKind } from './Setup';
import {
    answerCall, baseLevel, createCup, createMyClub, createSeason, forfeit, isKnockout, matchSeed, myGame, myTeam, nextEdition, nextSeason, openMatch, playRound, ratingOf, roundName, setPlan, skipAhead, withClub,
    WALKOVER, type RunState,
} from './season';
import { KEY, loadSaved, saveRuns, SLOTS } from './storage';
import { teamOf } from './teams';
import styles from './hockey.module.css';

const pixel = Silkscreen({ subsets: ['latin'], weight: ['400', '700'] });

type Screen =
    | { id: 'menu' }
    | { id: 'ayuda' }
    | { id: 'practica' }
    | { id: 'partidas' }
    | { id: 'armado'; kind: SetupKind }
    | { id: 'hub'; slot: number }
    | { id: 'partido'; cfg: MatchConfig; slot: number | null }
    | { id: 'final'; cfg: MatchConfig; slot: number | null; res: MatchResult };

const newSeed = () => Math.floor(Math.random() * 2 ** 31);

export default function HockeyGame() {
    const [screen, setScreen] = useState<Screen>({ id: 'menu' });
    const [runs, setRuns] = useState<(RunState | null)[]>(() => Array(SLOTS).fill(null));
    const [ready, setReady] = useState(false);
    const [outdated, setOutdated] = useState(false);
    const [touch, setTouch] = useState(false);
    const [prefs, setPrefs] = useState<Prefs>({ gender: 'damas', difficulty: 'facil', minutes: 4, cup: 'carrera' });
    const [guide, setGuide] = useState<'controles' | 'temporada'>('controles');
    const [more, setMore] = useState(false);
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

    // La página de atrás queda quieta: en iPhone, si se mueve al deslizar, el juego girado se dibuja partido.
    useEffect(() => {
        const root = document.documentElement;
        const before = [root.style.overflow, document.body.style.overflow];
        root.style.overflow = 'hidden';
        document.body.style.overflow = 'hidden';
        return () => {
            [root.style.overflow, document.body.style.overflow] = before;
        };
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

    // Si queda algo más abajo, se avisa: en el celular no se ve la barra de deslizar.
    const inMatch = screen.id === 'partido';
    useEffect(() => {
        const main = mainRef.current;
        if (!main || inMatch) {
            setMore(false);
            return;
        }
        const look = () => setMore(main.scrollHeight - main.clientHeight - main.scrollTop > 28);
        look();
        main.addEventListener('scroll', look, { passive: true });
        const ro = new ResizeObserver(look);
        ro.observe(main);
        const mo = new MutationObserver(look);
        mo.observe(main, { childList: true, subtree: true });
        return () => {
            main.removeEventListener('scroll', look);
            ro.disconnect();
            mo.disconnect();
        };
    }, [inMatch]);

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
    const toMenu = () => setScreen({ id: 'menu' });
    const practice = (kind: Practice) => setScreen({ id: 'partido', slot: null, cfg: { home: teamOf('nd-arg'), away: teamOf('nd-ned'), ratings: [90, 80], difficulty: 'normal', minutes: 4, knockout: false, seed: newSeed(), practice: kind } });
    const start = (kind: SetupKind, mine: string, rival: string | null, found: Founding | null) => {
        const { difficulty, minutes, cup } = prefs;
        if (kind === 'amistoso') {
            if (rival) setScreen({ id: 'partido', slot: null, cfg: { home: teamOf(mine), away: teamOf(rival), difficulty, minutes, knockout: false, seed: newSeed() } });
            return;
        }
        if (free < 0) return;
        if (kind === 'miclub') {
            if (!found) return;
            store(free, createMyClub(found, difficulty, minutes, newSeed()));
        } else store(free, kind === 'club' ? createSeason(mine, difficulty, minutes, newSeed()) : createCup(kind === 'copa' ? 'copa' : cup, mine, difficulty, minutes, newSeed()));
        setScreen({ id: 'hub', slot: free });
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

    const saved = runs.find(Boolean);
    const count = runs.filter(Boolean).length;
    const modeOf = (r: RunState) => (r.club ? 'Mi Club' : r.cup === 'copa' ? 'Copa relámpago' : r.kind === 'club' ? 'Modo carrera' : r.world ? 'Carrera internacional' : r.title);
    const savedList = runs.map((r, i) => r && (
        <button key={i} type="button" className={styles.saved} onClick={() => setScreen({ id: 'hub', slot: i })}>
            <Sprite team={teamOf(r.me)} />
            <span><small>Seguir · {modeOf(r)}</small><strong>{teamOf(r.me).name}</strong><small>{r.year} · {roundName(r)}</small></span>
        </button>
    ));
    const hubRun = screen.id === 'hub' ? runs[screen.slot] : null;
    const fullHint = `Tenés las ${SLOTS} partidas ocupadas. Borrá una desde su Vitrina.`;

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
                    onQuit={() => (screen.slot === null ? toMenu() : leave(screen.slot))}
                />
            )}
            {screen.id === 'menu' && (
                <div className={styles.menu}>
                    <nav className={styles.bar} aria-label="Juego"><Link className={styles.back} href="/juegos/minijuegos">← Minijuegos</Link><button type="button" className={styles.back} onClick={() => setScreen({ id: 'ayuda' })}>Cómo se juega</button></nav>
                    <header className={styles.hero}>
                        <MenuPitch teams={saved ? [saved.me, saved.rival ?? (saved.gender === 'damas' ? 'nd-ned' : 'nc-ned')] : ['nd-arg', 'nd-ned']} />
                        <h1 className={styles.title} data-start tabIndex={-1}>Hockey Argento</h1>
                    </header>
                    <div className={styles.options}>
                        {outdated && <p className={styles.warn} role="status">Había una partida de una versión anterior que ya no se puede abrir. Podés empezar otra.</p>}
                        {ready && count === 1 && <section aria-label="Seguir jugando" className={styles.savedRow}>{savedList}</section>}
                        {ready && count > 1 && (
                            <section aria-label="Seguir jugando" className={styles.savedRow}>
                                <button type="button" className={styles.saved} onClick={() => setScreen({ id: 'partidas' })}>
                                    {saved && <Sprite team={teamOf(saved.me)} />}
                                    <span><small>Seguir</small><strong>Mis partidas</strong><small>{count} guardadas de {SLOTS}</small></span>
                                </button>
                            </section>
                        )}
                        <section aria-labelledby="hockey-ya" className={styles.cards}>
                            <h2 id="hockey-ya">Jugar ahora</h2>
                            <button type="button" onClick={() => setScreen({ id: 'armado', kind: 'amistoso' })}><strong>Partido rápido</strong><small>Elegís los dos equipos.</small></button>
                            <button type="button" onClick={() => setScreen({ id: 'armado', kind: 'copa' })} disabled={full}><strong>Copa relámpago</strong><small>Cuartos, semis y final.</small></button>
                            <button type="button" onClick={() => setScreen({ id: 'practica' })}><strong>Práctica</strong><small>Sin reloj.</small></button>
                        </section>
                        <section aria-labelledby="hockey-carreras" className={styles.cards}>
                            <h2 id="hockey-carreras">Carreras</h2>
                            <button type="button" onClick={() => setScreen({ id: 'armado', kind: 'miclub' })} disabled={full}><strong>Mi Club</strong><small>Fundalo, fichá y subí a Primera.</small></button>
                            <button type="button" onClick={() => setScreen({ id: 'armado', kind: 'club' })} disabled={full}><strong>Modo carrera</strong><small>Con un club real, liga y copa.</small></button>
                            <button type="button" onClick={() => setScreen({ id: 'armado', kind: 'seleccion' })} disabled={full}><strong>Selecciones</strong><small>Carrera, Mundial o Pro League.</small></button>
                        </section>
                        {full && <p className={styles.note} role="status">{fullHint}</p>}
                    </div>
                </div>
            )}

            {screen.id === 'ayuda' && (
                <>
                    <Bar back="Menú" onBack={toMenu}>
                        <Choice label="Qué mirar" hideLabel value={guide} options={[{ id: 'controles', label: 'Controles' }, { id: 'temporada', label: 'La temporada' }]} onChange={(g: 'controles' | 'temporada') => setGuide(g)} />
                    </Bar>
                    <div className={styles.panel}>
                        <h2>{guide === 'controles' ? 'Cómo se juega' : 'La temporada'}</h2>
                        {guide === 'controles' ? <ControlsHelp touch={touch} /> : (
                            <>
                                <ul className={styles.rules}>
                                    <li>Antes de cada partido elegís qué trabajar. Entrenar mejora al equipo y gasta energía; descansar la recupera. Por debajo de 70, el equipo rinde menos.</li>
                                    <li>Los cuatro primeros juegan el playoff por el título. Los mejores de cada primera van a la Copa Nacional.</li>
                                    <li>Donde hay más de una categoría, el primero asciende y el último desciende. El anteúltimo juega la Promoción contra el ganador del playoff de abajo.</li>
                                    <li>En Mi Club arrancás en la última categoría. Con los créditos que ganás jugando fichás, mejorás y ampliás el club.</li>
                                    <li>La dirigencia pide un puesto. Si lo cumplís, el refuerzo del receso es mejor.</li>
                                    <li>Un partido empezado se termina: abandonarlo lo pierde 0-{WALKOVER}.</li>
                                </ul>
                                <p className={styles.note}>Los clubes y las ligas son los de los torneos 2026 cargados en G22. Los nombres de jugadoras y jugadores son inventados.</p>
                            </>
                        )}
                    </div>
                </>
            )}

            {screen.id === 'partidas' && (
                <>
                    <Bar back="Menú" onBack={toMenu}><h2>Mis partidas</h2></Bar>
                    <div className={`${styles.savedRow} ${styles.drills}`}>{savedList}</div>
                </>
            )}

            {screen.id === 'practica' && (
                <>
                    <Bar back="Menú" onBack={toMenu}><h2>Práctica</h2></Bar>
                    <div className={`${styles.cards} ${styles.drills}`}>
                        <button type="button" onClick={() => practice('cancha')}><strong>Cancha libre</strong><small>Pases, regates y tiros sin reloj. Las rivales casi no marcan.</small></button>
                        <button type="button" onClick={() => practice('corto')}><strong>Córner corto</strong><small>Uno atrás del otro, antes de que te tape la salida.</small></button>
                        <button type="button" onClick={() => practice('penal')}><strong>Penales</strong><small>Frená la mira y tirale a contrapierna.</small></button>
                        <button type="button" onClick={() => practice('atajar')}><strong>Atajar</strong><small>Te patean córners cortos. El cuerpo avisa para dónde va.</small></button>
                    </div>
                </>
            )}

            {screen.id === 'armado' && (
                <Setup key={screen.kind} kind={screen.kind} prefs={prefs} onPrefs={setPrefs} onMenu={toMenu} onStart={(mine, rival, found) => start(screen.kind, mine, rival, found)} />
            )}

            {screen.id === 'hub' && hubRun && (
                <Hub
                    key={`${screen.slot}-${hubRun.stage}-${hubRun.year}`}
                    run={hubRun}
                    onMenu={toMenu}
                    onPlay={() => once(() => playSeason(screen.slot))}
                    onSim={() => advance(screen.slot, playRound(hubRun, null))}
                    onSkip={() => advance(screen.slot, skipAhead(hubRun))}
                    onForfeit={() => advance(screen.slot, forfeit(hubRun))}
                    onPlan={(p) => store(screen.slot, setPlan(hubRun, p))}
                    onClub={(fn) => store(screen.slot, withClub(hubRun, fn))}
                    onCall={(yes) => store(screen.slot, answerCall(hubRun, yes))}
                    onNext={(offer) => advance(screen.slot, hubRun.kind === 'club' ? nextSeason(hubRun, offer) : nextEdition(hubRun))}
                    onDelete={() => {
                        store(screen.slot, null);
                        toMenu();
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
                        <div>
                        <h2 data-start tabIndex={-1}>{won === null ? 'Empate' : won ? 'Ganaste' : 'Perdiste'}</h2>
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
                        </div>
                        <div>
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
                                    <button type="button" className={styles.ghost} onClick={toMenu}>Menú</button>
                                </>
                            )}
                        </div>
                        </div>
                    </div>
                );
            })()}
            {more && (
                <div className={styles.more}>
                    <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => mainRef.current?.scrollBy({ top: mainRef.current.clientHeight * 0.7, behavior: 'smooth' })}>▼ Hay más</button>
                </div>
            )}
        </main>
    );
}
