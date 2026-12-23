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
import { NATIONS, teamOf } from './teams';
import { useOfflineReady, type OfflineState } from '../rugby-seven/offline';
import { Cuenta, type CuentaStatus } from './cuenta';
import { useAuth } from '@/context/AuthContext';
import styles from './hockey.module.css';

const pixel = Silkscreen({ subsets: ['latin'], weight: ['400', '700'] });

type Screen =
    | { id: 'menu' }
    | { id: 'ayuda' }
    | { id: 'practica' }
    | { id: 'partidas' }
    | { id: 'nueva'; slot: number }
    /** `slot`: la ranura elegida. Sin ranura, va a la primera libre. */
    | { id: 'armado'; kind: SetupKind; slot?: number }
    | { id: 'hub'; slot: number }
    | { id: 'partido'; cfg: MatchConfig; slot: number | null }
    | { id: 'final'; cfg: MatchConfig; slot: number | null; res: MatchResult };

/** Las banderas se ven recién al elegir selección: se guardan todas de entrada. */
const FLAGS = [...new Set(NATIONS.flatMap((t) => t.flag ?? []))];
const OFFLINE_TEXT: Record<OfflineState, string> = {
    off: '',
    preparing: 'Guardando para jugar sin conexión',
    ready: 'Listo para jugar sin conexión',
    partial: 'Falta guardar una parte para jugar sin conexión',
    offline: 'Sin conexión: se juega igual',
};

const clock = () => performance.now();
const newSeed = () => Math.floor(Math.random() * 2 ** 31);

export default function HockeyGame() {
    const [screen, setScreen] = useState<Screen>({ id: 'menu' });
    const [runs, setRuns] = useState<(RunState | null)[]>(() => Array(SLOTS).fill(null));
    const [ready, setReady] = useState(false);
    const [outdated, setOutdated] = useState(false);
    const [unsaved, setUnsaved] = useState(false);
    const offline = useOfflineReady(FLAGS, [], 'hockey-argento');
    const [touch, setTouch] = useState(false);
    const [prefs, setPrefs] = useState<Prefs>({ gender: 'damas', difficulty: 'facil', minutes: 4, cup: 'carrera' });
    const [guide, setGuide] = useState<'controles' | 'temporada'>('controles');
    const [more, setMore] = useState(false);
    const [erasing, setErasing] = useState<number | null>(null);
    const [cloud, setCloud] = useState<{ status: CuentaStatus; blocked: number[] }>({ status: 'off', blocked: [] });
    const cuenta = useRef<Cuenta | null>(null);
    const { user } = useAuth();
    const userId = user?.id ?? null;
    const mainRef = useRef<HTMLElement>(null);
    const first = useRef(true);
    const moved = useRef(0);

    useEffect(() => {
        const s = loadSaved();
        setRuns(s.runs);
        setOutdated(s.outdated);
        setReady(true);
        setTouch(window.matchMedia('(hover: none) and (pointer: coarse)').matches);
        const sync = new Cuenta((status, blocked) => setCloud({ status, blocked }), (next) => {
            setRuns(next);
            setUnsaved(!saveRuns(next));
        });
        sync.seen(s.runs);
        cuenta.current = sync;
        // Al irse sale lo pendiente; al volver, o con señal de nuevo, se trae lo que se jugó en otro lado.
        const look = () => void (document.visibilityState === 'hidden' ? sync.flush(true) : sync.sync());
        const out = () => void sync.flush(true);
        const online = () => void sync.sync();
        document.addEventListener('visibilitychange', look);
        window.addEventListener('pagehide', out);
        window.addEventListener('online', online);
        return () => {
            document.removeEventListener('visibilitychange', look);
            window.removeEventListener('pagehide', out);
            window.removeEventListener('online', online);
            sync.close();
        };
    }, []);

    useEffect(() => {
        void cuenta.current?.open(userId);
    }, [userId]);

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
        setErasing(null);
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
            if (e.key !== KEY && e.key !== null) return;
            setRuns((now) => {
                const next = loadSaved().runs.map((r, i) => (i === playing ? now[i] : r));
                cuenta.current?.seen(next);
                return next;
            });
        };
        window.addEventListener('storage', sync);
        return () => window.removeEventListener('storage', sync);
    }, [playing]);

    useEffect(() => {
        if (cuenta.current) cuenta.current.busy = playing;
    }, [playing]);

    // La partida abierta puede cambiar o borrarse desde otro dispositivo: ahí se vuelve a las ranuras.
    const openSeed = screen.id === 'hub' ? runs[screen.slot]?.seed ?? null : undefined;
    const wasOpen = useRef<number | null | undefined>(undefined);
    useEffect(() => {
        if (openSeed === null || (wasOpen.current != null && openSeed != null && openSeed !== wasOpen.current)) setScreen((s) => (s.id === 'hub' ? { id: 'partidas' } : s));
        wasOpen.current = openSeed;
    }, [openSeed]);

    /** El botón que avanza queda en el mismo lugar: un doble toque no puede jugar dos fechas. */
    const once = (fn: () => void) => {
        const now = clock();
        if (now - moved.current < 500) return;
        moved.current = now;
        fn();
    };

    const store = (slot: number, run: RunState | null) => {
        const next = runs.map((r, i) => (i === slot ? run : r));
        setRuns(next);
        setUnsaved(!saveRuns(next));
        cuenta.current?.changed(slot, next);
    };
    const free = runs.findIndex((r) => !r);
    const full = ready && free < 0;
    const toMenu = () => setScreen({ id: 'menu' });
    const practice = (kind: Practice) => setScreen({ id: 'partido', slot: null, cfg: { home: teamOf('nd-arg'), away: teamOf('nd-ned'), ratings: [90, 80], difficulty: 'normal', minutes: 4, knockout: false, seed: newSeed(), practice: kind } });
    /** La ranura donde queda la partida nueva. Si la elegida se ocupó desde otra pestaña, la primera libre. */
    const slotFor = (wanted?: number) => (wanted !== undefined && !runs[wanted] ? wanted : free);
    /** Con todas ocupadas no se puede empezar: lleva a las ranuras, a elegir cuál borrar. */
    const setup = (kind: SetupKind, slot?: number) => setScreen(slotFor(slot) < 0 ? { id: 'partidas' } : { id: 'armado', kind, slot });
    const start = (kind: SetupKind, wanted: number | undefined, mine: string, rival: string | null, found: Founding | null) => {
        const { difficulty, minutes, cup } = prefs;
        if (kind === 'amistoso') {
            if (rival) setScreen({ id: 'partido', slot: null, cfg: { home: teamOf(mine), away: teamOf(rival), difficulty, minutes, knockout: false, seed: newSeed() } });
            return;
        }
        const at = slotFor(wanted);
        if (at < 0) return setScreen({ id: 'partidas' });
        if (kind === 'miclub') {
            if (!found) return;
            store(at, createMyClub(found, difficulty, minutes, newSeed()));
        } else store(at, kind === 'club' ? createSeason(mine, difficulty, minutes, newSeed()) : createCup(kind === 'copa' ? 'copa' : cup, mine, difficulty, minutes, newSeed()));
        setScreen({ id: 'hub', slot: at });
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
    const only = count === 1 ? runs.findIndex(Boolean) : -1;
    const careers = (slot?: number) => (
        <>
            <button type="button" onClick={() => setup('miclub', slot)}><strong>Mi Club</strong><small>Fundalo, fichá y subí a Primera.</small></button>
            <button type="button" onClick={() => setup('club', slot)}><strong>Modo carrera</strong><small>Con un club real, liga y copa.</small></button>
            <button type="button" onClick={() => setup('seleccion', slot)}><strong>Selecciones</strong><small>Carrera, Mundial o Pro League.</small></button>
        </>
    );
    const cupCard = (slot?: number) => <button type="button" onClick={() => setup('copa', slot)}><strong>Copa relámpago</strong><small>Cuartos, semis y final.</small></button>;
    const hubRun = screen.id === 'hub' ? runs[screen.slot] : null;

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
            {unsaved && screen.id !== 'partido' && <p className={`${styles.warn} ${styles.unsaved}`} role="alert">No se pudo guardar en este navegador. Si cerrás el juego, se pierde lo último.</p>}
            {screen.id === 'menu' && (
                <div className={styles.menu}>
                    <nav className={styles.bar} aria-label="Juego"><Link className={styles.back} href="/juegos/minijuegos">← Minijuegos</Link><button type="button" className={styles.back} onClick={() => setScreen({ id: 'ayuda' })}>Cómo se juega</button></nav>
                    <header className={styles.hero}>
                        <MenuPitch teams={saved ? [saved.me, saved.rival ?? (saved.gender === 'damas' ? 'nd-ned' : 'nc-ned')] : ['nd-arg', 'nd-ned']} />
                        <h1 className={styles.title} data-start tabIndex={-1}>Hockey Argento</h1>
                        <p className={styles.offline} role="status">{OFFLINE_TEXT[offline]}</p>
                    </header>
                    <div className={styles.options}>
                        {outdated && <p className={styles.warn} role="status">Había una partida de una versión anterior que ya no se puede abrir. Podés empezar otra.</p>}
                        {ready && (
                            <section aria-label="Seguir jugando" className={styles.savedRow}>
                                {only >= 0 && saved && (
                                    <button type="button" className={styles.saved} onClick={() => setScreen({ id: 'hub', slot: only })}>
                                        <Sprite team={teamOf(saved.me)} />
                                        <span><small>Seguir · {modeOf(saved)}</small><strong>{teamOf(saved.me).name}</strong><small>{saved.year} · {roundName(saved)}</small></span>
                                    </button>
                                )}
                                <button type="button" className={styles.saved} onClick={() => setScreen({ id: 'partidas' })}>
                                    {count > 1 && saved && <Sprite team={teamOf(saved.me)} />}
                                    <span><small>{count > 1 ? 'Seguir' : 'Guardado'}</small><strong>Mis partidas</strong><small>{count} de {SLOTS} ranuras ocupadas</small></span>
                                </button>
                            </section>
                        )}
                        <section aria-labelledby="hockey-ya" className={styles.cards}>
                            <h2 id="hockey-ya">Jugar ahora</h2>
                            <button type="button" onClick={() => setScreen({ id: 'armado', kind: 'amistoso' })}><strong>Partido rápido</strong><small>Elegís los dos equipos.</small></button>
                            {cupCard()}
                            <button type="button" onClick={() => setScreen({ id: 'practica' })}><strong>Práctica</strong><small>Sin reloj.</small></button>
                        </section>
                        <section aria-labelledby="hockey-carreras" className={styles.cards}>
                            <h2 id="hockey-carreras">Carreras</h2>
                            {careers()}
                        </section>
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
                    {full && <p className={`${styles.note} ${styles.slotsNote}`}>Las {SLOTS} ranuras están ocupadas. Para empezar otra partida, borrá una.</p>}
                    <div className={styles.slots}>
                        {runs.map((r, i) => (
                            <section key={i} aria-label={`Partida ${i + 1}`} data-empty={r ? undefined : '1'}>
                                <h3>Partida {i + 1}</h3>
                                {r ? (
                                    <>
                                        <div className={styles.saved}>
                                            <Sprite team={teamOf(r.me)} />
                                            <span><small>{modeOf(r)}</small><strong>{teamOf(r.me).name}</strong><small>{r.year} · {roundName(r)}</small></span>
                                        </div>
                                        {erasing === i ? (
                                            <div className={styles.slotButtons} role="group" aria-label={`Borrar la partida ${i + 1}`}>
                                                <p className={styles.note}>Se borra para siempre.</p>
                                                <button type="button" className={styles.ghost} autoFocus onClick={() => setErasing(null)}>No</button>
                                                <button type="button" className={styles.danger} onClick={() => { store(i, null); setErasing(null); }}>Borrar</button>
                                            </div>
                                        ) : (
                                            <div className={styles.slotButtons}>
                                                <button type="button" className={styles.primary} onClick={() => setScreen({ id: 'hub', slot: i })}>Seguir</button>
                                                <button type="button" className={styles.linkBtn} aria-label={`Borrar la partida ${i + 1}`} onClick={() => setErasing(i)}>Borrar</button>
                                            </div>
                                        )}
                                    </>
                                ) : (
                                    <>
                                        <p className={styles.note}>Vacía</p>
                                        <div className={styles.slotButtons}>
                                            <button type="button" className={styles.ghost} aria-label={`Empezar en la partida ${i + 1}`} onClick={() => setScreen({ id: 'nueva', slot: i })}>Empezar</button>
                                        </div>
                                    </>
                                )}
                            </section>
                        ))}
                    </div>
                    <p className={`${styles.note} ${styles.slotsNote}`} role="status">
                        {cloud.blocked.length > 0
                            ? `La partida ${cloud.blocked.map((i) => i + 1).join(' y la ')} queda solo en este dispositivo: tu cuenta tiene otra en esa ranura. Borrá una partida para hacerle lugar.`
                            : !userId ? 'Iniciá sesión en G22 para guardarlas también en tu cuenta y seguir en otro dispositivo.'
                                : { off: '', syncing: 'Guardando en tu cuenta.', saved: 'Guardadas también en tu cuenta.', error: 'No se pudo guardar en tu cuenta: quedan en este dispositivo y se reintenta solo.' }[cloud.status]}
                    </p>
                </>
            )}

            {screen.id === 'nueva' && (
                <>
                    <Bar back="Partidas" onBack={() => setScreen({ id: 'partidas' })}><h2>Partida {screen.slot + 1}<small>Qué querés jugar</small></h2></Bar>
                    <div className={`${styles.cards} ${styles.drills}`}>{careers(screen.slot)}{cupCard(screen.slot)}</div>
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
                <Setup
                    key={screen.kind} kind={screen.kind} prefs={prefs} onPrefs={setPrefs} saveIn={screen.kind === 'amistoso' ? undefined : slotFor(screen.slot) + 1}
                    back={screen.slot === undefined ? 'Menú' : 'Partida'} onMenu={() => (screen.slot === undefined ? toMenu() : setScreen({ id: 'nueva', slot: screen.slot }))}
                    onStart={(mine, rival, found) => start(screen.kind, screen.slot, mine, rival, found)}
                />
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
