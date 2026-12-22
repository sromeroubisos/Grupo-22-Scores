'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { HockeyMatch, type GoalEvent, type Hud, type MatchConfig, type Sfx } from './engine';
import { awayKit, Renderer, VIEW_H } from './render';
import { SoundBox } from './sfx';
import styles from './match.module.css';

const MIN_W = 270;
const MAX_W = 640;
const STICK_R = 48; // recorrido de la palanca, en píxeles de pantalla
const LONG_MS = 170; // mantener el pase esto lo levanta
const NEAR = 60; // cuánto le podés errar a un botón, en píxeles
const MUTE_KEY = 'g22-hockey-argento-mute';
const HELP_KEY = 'g22-hockey-argento-ayuda';
const BUZZ_KEY = 'g22-hockey-argento-vibrar';
const BUZZ: Partial<Record<Sfx, number>> = { gol: 90, atajada: 30, palo: 30, golpe: 14, quite: 12 };
/** Botones del control de consola: A pasa, B y X tiran, Y regatea. */
const PADS: [number, Btn][] = [[0, 'pase'], [1, 'tiro'], [2, 'tiro'], [3, 'regate']];

/** Celular parado: hockey.module.css dibuja el juego girado un cuarto de vuelta. */
const SIDEWAYS = '(hover: none) and (pointer: coarse) and (orientation: portrait)';
/** Dónde cayó el dedo, en las coordenadas del juego. */
const spotOf = (e: { clientX: number; clientY: number }) => (window.matchMedia(SIDEWAYS).matches ? { x: e.clientY, y: window.innerWidth - e.clientX } : { x: e.clientX, y: e.clientY });

type Btn = 'pase' | 'tiro' | 'regate';
const KEYS: Record<string, Btn> = { j: 'pase', z: 'pase', ' ': 'pase', k: 'tiro', x: 'tiro', l: 'regate', c: 'regate' };
const DIRS: Record<string, [number, number]> = {
    arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0],
};

export interface MatchResult {
    score: [number, number];
    pens: [number, number] | null;
    log: GoalEvent[];
    stats: HockeyMatch['stats'];
}

interface Props {
    cfg: MatchConfig;
    fontFamily: string;
    /** Apenas termina, con el cartel de FINAL en pantalla: acá se guarda. */
    onResult?: (r: MatchResult) => void;
    /** Un rato después: a la pantalla del resultado. */
    onFinish: (r: MatchResult) => void;
    onQuit: () => void;
    /** Abandonar da el partido por perdido (temporada). En un amistoso no cuesta nada. */
    quitLoses?: boolean;
}

export function ControlsHelp({ touch }: { touch: boolean }) {
    const rows: [name: string, keys: string[], then: string, finger: string][] = [
        ['Moverte', ['Flechas', 'W A S D'], '', 'Palanca: apoyá el pulgar a la izquierda'],
        ['Pase', ['J', 'Z', 'Espacio'], 'Si lo mantenés, la bocha se levanta', 'PASE. Si lo mantenés, la bocha se levanta'],
        ['Tiro', ['K', 'X'], 'Mantené y soltá. Con arriba o abajo elegís el palo', 'Mantené TIRO y soltá. La palanca elige el palo'],
        ['De primera', ['K', 'X'], 'Apretalo y soltalo mientras viene la bocha. Con el pase, igual', 'Tocá TIRO o PASE mientras viene la bocha'],
        ['Regate', ['L', 'C'], 'Justo antes del quite. Se puede repetir, pero cada uno seguido protege menos', 'REGATE, justo antes del quite. Se puede repetir, pero cada uno seguido protege menos'],
        ['Quite (sin bocha)', ['K', 'X'], 'De atrás suele ser falta', 'QUITE. De atrás suele ser falta'],
        ['Cambiar (sin bocha)', ['J', 'L', 'Espacio'], '', 'CAMBIAR'],
        ['Córner corto y penal', ['Espacio'], 'Frená la mira a lo ancho y después a lo alto. Tirale a contrapierna: al palo contrario de donde se vuelca', 'FRENAR: la mira a lo ancho y después a lo alto. Tirale a contrapierna, al palo contrario de donde se vuelca'],
        ['Atajar', ['Flechas'], 'Llevá los guantes a la bocha. El cuerpo de quien remata da una pista, no siempre cierta', 'Llevá los guantes a la bocha con la palanca. El cuerpo de quien remata da una pista, no siempre cierta'],
        ['Pausa', ['P', 'Esc'], '', 'El botón de arriba a la derecha'],
    ];
    return (
        <>
            <dl className={styles.help}>
                {rows.map(([name, keys, then, finger]) => (
                    <div key={name}>
                        <dt>{name}</dt>
                        <dd>{touch ? finger : <>{keys.map((k) => <kbd key={k}>{k}</kbd>)} {then}</>}</dd>
                    </div>
                ))}
            </dl>
            <p className={styles.note}>El gol vale solo si rematás desde adentro del área. Cuando el área se enciende, ya podés tirar. Si la línea del tiro está en rojo, estás afuera.</p>
        </>
    );
}

/** Cartel que tapa el partido: el foco entra, da la vuelta adentro y no se escapa a lo de atrás. */
function Layer({ title, children }: { title: string; children: ReactNode }) {
    const trap = (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (e.key !== 'Tab') return;
        const list = e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled)');
        const edge = e.shiftKey ? list[0] : list[list.length - 1];
        if (document.activeElement !== edge) return;
        e.preventDefault();
        list[e.shiftKey ? list.length - 1 : 0]?.focus();
    };
    return (
        <div className={styles.layer} role="dialog" aria-modal="true" aria-label={title} onKeyDown={trap}>
            <strong className={styles.layerTitle}>{title}</strong>
            {children}
        </div>
    );
}

/** Cuánto grita la tribuna: sube cuando atacás y se calla si el gol es de ellas. */
function moodOf(m: HockeyMatch) {
    if (m.phase === 'goal') return m.log[m.log.length - 1]?.side === 0 ? 1 : 0.12;
    if (m.phase === 'end') return m.score[0] > m.score[1] ? 0.9 : 0.25;
    if (m.duel) return m.duel.result === 'gol' ? (m.duel.side === 0 ? 1 : 0.12) : 0.62;
    const push = m.ball.holder?.side === 0 || m.ball.last?.side === 0 ? Math.max(0, (m.ball.x - 52) / 39) : 0;
    return 0.26 + push * 0.5;
}

/** Lo que React necesita saber del partido: el resto se dibuja en el lienzo. */
interface Shown extends Hud {
    ready: boolean; // ya podés tirar
    scorer: 0 | 1;
    coming: boolean; // el pase viene en viaje: solo sirve jugar de primera
    shots: [boolean[], boolean[]] | null; // la serie de penales
}

/** La serie, contando el remate que se acaba de resolver. */
function seriesOf(m: HockeyMatch): Shown['shots'] {
    const d = m.duel;
    if (d?.kind !== 'definicion') return null;
    const now = (side: 0 | 1) => (d.stage === 'out' && d.side === side ? [d.result === 'gol'] : []);
    return [[...m.penLog[0], ...now(0)], [...m.penLog[1], ...now(1)]];
}

export default function MatchView({ cfg, fontFamily, onResult, onFinish, onQuit, quitLoses = false }: Props) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const screenRef = useRef<HTMLDivElement>(null);
    const matchRef = useRef<HockeyMatch | null>(null);
    const rendRef = useRef<Renderer | null>(null);
    const soundRef = useRef<SoundBox | null>(null);
    const keys = useRef(new Set<string>());
    const stick = useRef({ x: 0, y: 0 });
    const matchBox = useRef<HTMLDivElement>(null);
    const stickEl = useRef<HTMLDivElement>(null);
    const stickAt = useRef<{ id: number; x: number; y: number } | null>(null);
    const airRef = useRef(5);
    const held = useRef(new Set<Btn>());
    const passAt = useRef<number | null>(null);
    const stopped = useRef(false);
    const finishRef = useRef(onFinish);
    const resultRef = useRef(onResult);
    /** Qué botón apretó cada dedo. El botón puede desaparecer antes de que el dedo se levante. */
    const fingers = useRef(new Map<number, { b: Btn; el: HTMLElement }>());
    const helpRef = useRef(false);
    const [view, setView] = useState({ w: 480, cssW: 0, cssH: 0 });
    const [hud, setHud] = useState<Shown | null>(null);
    const [paused, setPaused] = useState(false);
    const [muted, setMuted] = useState(false);
    const [touch, setTouch] = useState(false);
    const [help, setHelp] = useState(false);
    const [buzz, setBuzz] = useState(true);
    const [sure, setSure] = useState(false);
    const buzzRef = useRef(false);

    useEffect(() => {
        finishRef.current = onFinish;
        resultRef.current = onResult;
    }, [onFinish, onResult]);

    useEffect(() => {
        setTouch(window.matchMedia('(hover: none) and (pointer: coarse)').matches);
        try {
            setMuted(localStorage.getItem(MUTE_KEY) === '1');
            setBuzz(localStorage.getItem(BUZZ_KEY) !== '0');
            if (localStorage.getItem(HELP_KEY) !== '1') setHelp(true);
        } catch {
            // Sin localStorage: arranca con sonido y sin la ayuda.
        }
    }, []);

    useEffect(() => {
        buzzRef.current = touch && buzz;
    }, [touch, buzz]);

    /** Suelta todo sin ejecutar nada: ni el tiro cargado ni el pase a medio apretar. */
    const letGo = useCallback(() => {
        keys.current.clear();
        held.current.clear();
        fingers.current.clear();
        passAt.current = null;
        stick.current = { x: 0, y: 0 };
        stickAt.current = null;
        if (stickEl.current) {
            stickEl.current.removeAttribute('style');
            delete stickEl.current.dataset.on;
            stickEl.current.querySelector('i')?.removeAttribute('style');
        }
        matchBox.current?.querySelectorAll<HTMLElement>('button[data-on]').forEach((b) => delete b.dataset.on);
        if (matchRef.current) matchRef.current.charge = null;
    }, []);

    useEffect(() => {
        const was = stopped.current;
        stopped.current = paused || help;
        helpRef.current = help;
        if (stopped.current) letGo();
        // Al volver, el foco queda en el partido: si no, Espacio apretaría el último botón.
        else if (was) matchBox.current?.focus({ preventScroll: true });
        if (!paused) setSure(false);
    }, [paused, help, letGo]);

    useEffect(() => {
        if (soundRef.current) soundRef.current.muted = muted;
    }, [muted]);

    // El lienzo toma la proporción del lugar que hay, siempre en 270 px de alto.
    useEffect(() => {
        const el = screenRef.current;
        if (!el) return;
        const fit = () => {
            const W = el.clientWidth;
            const H = el.clientHeight;
            if (!W || !H) return;
            const w = Math.round(Math.min(MAX_W, Math.max(MIN_W, (VIEW_H * W) / H)));
            const k = Math.min(W / w, H / VIEW_H);
            if (rendRef.current) rendRef.current.viewW = w;
            // En el celular los botones tapan las puntas: la cámara deja aire detrás de cada arco.
            airRef.current = touch ? 21 : 5;
            setView({ w, cssW: Math.floor(w * k), cssH: Math.floor(VIEW_H * k) });
        };
        fit();
        const ro = new ResizeObserver(fit);
        ro.observe(el);
        return () => ro.disconnect();
    }, [touch]);

    const press = useCallback((b: Btn) => {
        const m = matchRef.current;
        soundRef.current?.unlock();
        if (!m || stopped.current || held.current.has(b)) return;
        held.current.add(b);
        if (m.duel) {
            m.skill();
            return;
        }
        if (b === 'tiro') m.shootDown();
        else if (b === 'regate') m.skill();
        else if ((m.ball.holder ?? m.ball.target)?.side === 0) {
            // Sale al apretar, no al soltar. Si seguís apretando, se levanta.
            m.pass();
            passAt.current = performance.now();
        } else m.switchPlayer();
    }, []);

    /** Solo cuenta si el botón seguía apretado: soltarlo en la pausa o después de perder el foco no hace nada. */
    const release = useCallback((b: Btn, cancel = false) => {
        const m = matchRef.current;
        // En iPhone, el gesto que habilita el sonido es levantar el dedo.
        soundRef.current?.unlock();
        if (!held.current.delete(b) || !m) return;
        if (b === 'tiro') {
            if (cancel) m.charge = null;
            else if (!m.duel) m.shootUp();
        } else if (b === 'pase') passAt.current = null;
    }, []);

    // El dedo se escucha en la ventana: si el botón se fue mientras lo apretabas, igual queda suelto.
    useEffect(() => {
        const lift = (e: PointerEvent) => {
            const f = fingers.current.get(e.pointerId);
            if (!f) return;
            fingers.current.delete(e.pointerId);
            delete f.el.dataset.on;
            release(f.b, e.type === 'pointercancel' || !f.el.isConnected);
        };
        window.addEventListener('pointerup', lift);
        window.addEventListener('pointercancel', lift);
        // Al girar el teléfono, las coordenadas de la palanca ya no valen.
        const turn = window.matchMedia(SIDEWAYS);
        turn.addEventListener('change', letGo);
        return () => {
            window.removeEventListener('pointerup', lift);
            window.removeEventListener('pointercancel', lift);
            turn.removeEventListener('change', letGo);
        };
    }, [release, letGo]);

    const closeHelp = useCallback(() => {
        soundRef.current?.unlock();
        setHelp(false);
        try {
            localStorage.setItem(HELP_KEY, '1');
        } catch {
            // Sin localStorage: la próxima vez se vuelve a mostrar.
        }
    }, []);

    useEffect(() => {
        const match = new HockeyMatch(cfg);
        const rend = new Renderer(match);
        const sound = new SoundBox();
        rend.fontFamily = fontFamily;
        try {
            sound.muted = localStorage.getItem(MUTE_KEY) === '1';
        } catch {
            // Sin localStorage: con sonido.
        }
        matchRef.current = match;
        rendRef.current = rend;
        soundRef.current = sound;
        let timer = 0;
        match.onEnd = () => {
            const res: MatchResult = { score: match.score, pens: match.pens, log: match.log, stats: match.stats };
            resultRef.current?.(res);
            timer = window.setTimeout(() => finishRef.current(res), 2200);
        };
        const ctx = canvasRef.current?.getContext('2d');
        // Si venís de tocar un botón, el navegador ya deja sonar.
        if (navigator.userActivation?.hasBeenActive) sound.unlock();
        const less = window.matchMedia('(prefers-reduced-motion: reduce)');
        const still = () => {
            rend.calm = less.matches;
        };
        still();
        less.addEventListener('change', still);
        let alive = true;
        void document.fonts?.load(`8px ${fontFamily}`).then(() => {
            if (alive) rend.refresh();
        }).catch(() => {});
        let slowUntil = 0;
        let pads = new Set<number>();
        let raf = 0;
        let last = performance.now();
        let shown = '';
        const loop = (now: number) => {
            let dt = Math.min(0.1, (now - last) / 1000);
            last = now;
            // Con el gol, medio segundo en cámara lenta.
            if (now < slowUntil) dt *= 0.3;
            let { x, y } = stick.current;
            for (const k of keys.current) {
                const d = DIRS[k];
                if (!d) continue;
                x += d[0];
                y += d[1];
            }
            const gp = navigator.getGamepads?.().find((g) => g?.connected && g.mapping === 'standard');
            if (gp) {
                const on = (i: number) => !!gp.buttons[i]?.pressed;
                const [ax, ay] = gp.axes;
                if (Math.hypot(ax, ay) > 0.25) {
                    x += ax;
                    y += ay;
                }
                x += Number(on(15)) - Number(on(14));
                y += Number(on(13)) - Number(on(12));
                const next = new Set([0, 1, 2, 3, 9].filter(on));
                const fresh = (i: number) => next.has(i) && !pads.has(i);
                const reading = helpRef.current;
                if (reading && (fresh(0) || fresh(9))) closeHelp();
                for (const [i, b] of PADS) {
                    if (next.has(i) && !pads.has(i)) press(b);
                    if (!next.has(i) && pads.has(i)) release(b);
                }
                if (!reading && fresh(9) && match.phase !== 'end') setPaused((v) => !v);
                pads = next;
            }
            if (!stopped.current) {
                match.setMove(x, y);
                if (passAt.current !== null && now - passAt.current > LONG_MS) {
                    passAt.current = null;
                    match.loft();
                }
                match.update(dt);
            }
            for (const s of match.sfx.splice(0)) {
                const ours = (match.duel?.side ?? match.log[match.log.length - 1]?.side) === 0;
                if (s === 'gol') {
                    if (!match.duel) sound.play('tabla');
                    sound.play(ours ? 'gol' : 'golRival');
                    if (!less.matches) slowUntil = now + 480;
                } else sound.play(s);
                if (s === 'atajada' && !ours) sound.play('ovacion');
                if (buzzRef.current && BUZZ[s] && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(BUZZ[s]);
            }
            sound.mood(stopped.current ? 0 : moodOf(match));
            if (ctx && canvasRef.current) {
                rend.viewW = canvasRef.current.width;
                rend.air = airRef.current;
                rend.draw(ctx);
            }
            const h: Shown = {
                ...match.hud(),
                ready: match.phase === 'play' && match.ball.holder?.side === 0 && match.inCircle(0, match.ball.x, match.ball.y),
                scorer: match.duel?.side ?? match.log[match.log.length - 1]?.side ?? 0,
                coming: match.coming,
                shots: seriesOf(match),
            };
            // La carga cambia cada cuadro y se dibuja en el lienzo: no hace falta pasar por React.
            const key = JSON.stringify({ ...h, charge: null });
            if (key !== shown) {
                shown = key;
                setHud(h);
            }
            raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
        return () => {
            alive = false;
            less.removeEventListener('change', still);
            cancelAnimationFrame(raf);
            window.clearTimeout(timer);
            sound.close();
            matchRef.current = null;
            rendRef.current = null;
            soundRef.current = null;
        };
    }, [cfg, fontFamily, press, release, closeHelp]);

    const ended = hud?.phase === 'end';
    useEffect(() => {
        const down = (e: KeyboardEvent) => {
            const k = e.key.toLowerCase();
            if (k === 'escape' || k === 'p') {
                e.preventDefault();
                if (e.repeat || matchRef.current?.phase === 'end') return;
                if (help) closeHelp();
                else setPaused((v) => !v);
                return;
            }
            // En la pausa, Espacio y las flechas son de los botones del menú.
            if (stopped.current || !(k in KEYS || k in DIRS) || e.ctrlKey || e.metaKey) return;
            e.preventDefault();
            if (keys.current.has(k)) return;
            // Las direcciones se retoman si seguían apretadas al volver de la pausa; los botones, no.
            if (e.repeat && KEYS[k]) return;
            keys.current.add(k);
            if (KEYS[k]) press(KEYS[k]);
        };
        const up = (e: KeyboardEvent) => {
            const k = e.key.toLowerCase();
            if (!keys.current.delete(k)) return;
            if (KEYS[k]) release(KEYS[k]);
        };
        const blur = () => {
            letGo();
            if (!help && matchRef.current?.phase !== 'end') setPaused(true);
        };
        const hide = () => {
            if (document.hidden) blur();
        };
        window.addEventListener('keydown', down);
        window.addEventListener('keyup', up);
        window.addEventListener('blur', blur);
        document.addEventListener('visibilitychange', hide);
        return () => {
            window.removeEventListener('keydown', down);
            window.removeEventListener('keyup', up);
            window.removeEventListener('blur', blur);
            document.removeEventListener('visibilitychange', hide);
        };
    }, [help, press, release, letGo, closeHelp]);

    const moveStick = (e: React.PointerEvent<HTMLDivElement>) => {
        const at = stickAt.current;
        if (!at || at.id !== e.pointerId) return;
        const spot = spotOf(e);
        let x = (spot.x - at.x) / STICK_R;
        let y = (spot.y - at.y) / STICK_R;
        const m = Math.hypot(x, y);
        if (m > 1) {
            x /= m;
            y /= m;
        }
        stick.current = m < 0.2 ? { x: 0, y: 0 } : { x, y };
        const knob = stickEl.current?.querySelector('i');
        if (knob) knob.style.transform = `translate(${x * STICK_R}px, ${y * STICK_R}px)`;
    };
    const grabStick = (e: React.PointerEvent<HTMLDivElement>) => {
        soundRef.current?.unlock();
        if (stickAt.current || stopped.current) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        // La zona se mide sin el giro: su contenedor ocupa toda la pantalla.
        const { offsetLeft: left, offsetTop: top, offsetWidth: w, offsetHeight: h } = e.currentTarget;
        const spot = spotOf(e);
        // Nace en el pulgar, pero siempre entera adentro de la pantalla.
        const x = Math.max(left + STICK_R + 14, Math.min(left + w, spot.x));
        const y = Math.max(top + 20, Math.min(top + h - STICK_R - 10, spot.y));
        stickAt.current = { id: e.pointerId, x, y };
        if (stickEl.current) {
            stickEl.current.dataset.on = '';
            Object.assign(stickEl.current.style, { left: `${x}px`, top: `${y}px`, bottom: 'auto' });
        }
        moveStick(e);
    };
    const dropStick = (e: React.PointerEvent<HTMLDivElement>) => {
        if (stickAt.current?.id !== e.pointerId) return;
        stick.current = { x: 0, y: 0 };
        stickAt.current = null;
        if (!stickEl.current) return;
        stickEl.current.removeAttribute('style');
        delete stickEl.current.dataset.on;
        stickEl.current.querySelector('i')?.removeAttribute('style');
    };

    const save = (key: string, value: boolean) => {
        try {
            localStorage.setItem(key, value ? '1' : '0');
        } catch {
            // Sin localStorage: vale para este partido.
        }
    };
    const toggleMute = () => {
        soundRef.current?.unlock();
        setMuted(!muted);
        save(MUTE_KEY, !muted);
    };
    const toggleBuzz = () => {
        setBuzz(!buzz);
        save(BUZZ_KEY, !buzz);
        if (!buzz) navigator.vibrate?.(30);
    };
    const duel = hud?.duel ?? null;
    const labels: Record<Btn, string> = hud?.attacking ? { pase: 'PASE', tiro: 'TIRO', regate: 'REGATE' } : { pase: 'CAMBIAR', tiro: 'QUITE', regate: 'CAMBIAR' };
    // En el mano a mano atacando hay un botón solo; atajando, ninguno: se juega con la palanca.
    const aiming = duel?.stage === 'aimX' || duel?.stage === 'aimZ';
    const buttons: Btn[] = duel ? (duel.attacking && (aiming || duel.stage === 'set') ? ['tiro'] : []) : hud?.attacking ? ['regate', 'pase', 'tiro'] : ['pase', 'tiro'];
    const key = touch ? 'FRENAR' : 'Espacio';
    const hint = !duel || duel.stage === 'out' || duel.stage === 'fly'
        ? null
        : !duel.attacking
          ? duel.stage === 'set' ? null : <><b>{touch ? 'Palanca' : 'Flechas'}</b> Mirá el cuerpo y atajá</>
          : duel.stage === 'aimX'
            ? <><b>{key}</b> 1 de 2: frená la mira a lo ancho</>
            : duel.stage === 'aimZ'
              ? <><b>{key}</b> 2 de 2: ahora, la altura</>
              : null;
    /** A la vista pero apagado: todavía no hace nada. */
    const idle = () => !!duel && !aiming;
    /** El dedo cuenta para el botón más cercano: errarle por un poco también es apretarlo. */
    const grab = (e: React.PointerEvent<HTMLDivElement>) => {
        if (idle()) return;
        const spot = spotOf(e);
        const box = e.currentTarget;
        let best: HTMLButtonElement | null = null;
        let gap = NEAR;
        // Medido sin el giro ni el achique del botón apretado: el contenedor cuelga de la pantalla entera.
        for (const el of box.querySelectorAll('button')) {
            const r = el.offsetWidth / 2;
            const d = Math.hypot(spot.x - box.offsetLeft - el.offsetLeft - r, spot.y - box.offsetTop - el.offsetTop - r) - r;
            if (d < gap) {
                gap = d;
                best = el;
            }
        }
        const b = best?.dataset.b as Btn | undefined;
        if (!best || !b || held.current.has(b)) return;
        best.dataset.on = '';
        fingers.current.set(e.pointerId, { b, el: best });
        press(b);
    };
    const rest = hud?.phase === 'goal' || hud?.phase === 'break';
    const teams = [cfg.home, cfg.away];
    const goal = !!hud?.banner && /^gol\b/i.test(hud.banner);
    const colors = goal && hud ? ({ '--c1': teams[hud.scorer].kit.shirt } as CSSProperties) : undefined;

    return (
        <div
            ref={matchBox}
            tabIndex={-1}
            className={styles.match}
            onContextMenu={(e) => e.preventDefault()}
        >
            <div className={styles.bar}>
                <div className={styles.score}>
                    <span><i style={{ background: cfg.home.kit.shirt }} aria-hidden="true" />{cfg.home.short}</span>
                    <strong aria-live="polite">{hud ? `${hud.score[0]} - ${hud.score[1]}` : '0 - 0'}</strong>
                    <span>{cfg.away.short}<i style={{ background: awayKit(cfg.home.kit, cfg.away.kit).shirt }} aria-hidden="true" /></span>
                    <small>{hud?.pens ? `Penales ${hud.pens[0]} - ${hud.pens[1]}` : cfg.practice ? 'Práctica' : `${hud?.quarter ?? ''} · ${hud?.clock ?? ''}`}</small>
                    {!!hud?.cards[0] && <small className={styles.low}>Jugás con {hud.cards[0]} menos</small>}
                    {!!hud?.cards[1] && <small className={styles.more}>Rival con {hud.cards[1]} menos</small>}
                    {hud?.shots && (
                        <div className={styles.series} aria-hidden="true">
                            {([0, 1] as const).map((side) => {
                                const n = Math.max(5, hud.shots?.[0].length ?? 0, hud.shots?.[1].length ?? 0);
                                return (
                                    <div key={side}>
                                        {Array.from({ length: n }, (_, k) => hud.shots?.[side][k]).slice(-7).map((ok, k) => <b key={k} data-ok={ok === undefined ? undefined : ok ? '1' : '0'} />)}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
                <div className={styles.tools}>
                    <button type="button" className={styles.tool} onClick={toggleMute} aria-pressed={muted} aria-label="Silenciar">
                        <svg viewBox="0 0 10 10" shapeRendering="crispEdges" aria-hidden="true">
                            <path d="M0 3h2v4H0zM2 2h1v6H2zM3 1h1v8H3zM4 0h1v10H4z" />
                            {muted ? <path d="M6 3h1v1H6zM9 3h1v1H9zM7 4h2v2H7zM6 6h1v1H6zM9 6h1v1H9z" /> : <path d="M6 4h1v2H6zM7 2h1v1H7zM8 3h1v4H8zM7 7h1v1H7z" />}
                        </svg>
                    </button>
                    <button type="button" className={styles.tool} onClick={() => setPaused(true)} disabled={ended} aria-label="Pausa">
                        <svg viewBox="0 0 10 10" shapeRendering="crispEdges" aria-hidden="true"><path d="M2 1h2v8H2zM6 1h2v8H6z" /></svg>
                    </button>
                </div>
            </div>
            <div className={styles.screen} ref={screenRef}>
                <canvas
                    ref={canvasRef}
                    width={view.w}
                    height={VIEW_H}
                    className={styles.canvas}
                    style={view.cssW ? { width: view.cssW, height: view.cssH } : undefined}
                    role="img"
                    aria-label={`Partido: ${cfg.home.name} contra ${cfg.away.name}`}
                />
                {hud?.banner && (
                    <div className={goal ? `${styles.banner} ${styles.goal}` : styles.banner} style={colors} key={hud.banner + (hud.sub ?? '')} role="status">
                        <strong>{hud.banner}</strong>
                        {hud.sub && <span>{hud.sub}</span>}
                    </div>
                )}
                {hint && !hud?.banner && <p className={styles.hint}>{hint}</p>}
            </div>
            {touch && (
                <div className={styles.pad} data-off={ended ? '' : undefined} data-rest={rest ? '' : undefined}>
                    <div className={styles.zone} aria-hidden="true" onPointerDown={grabStick} onPointerMove={moveStick} onPointerUp={dropStick} onPointerCancel={dropStick} />
                    <div className={styles.stick} ref={stickEl} aria-hidden="true"><i /></div>
                    <div className={styles.buttons} onPointerDown={grab}>
                        {buttons.map((b) => (
                            <button
                                key={b}
                                type="button"
                                className={duel ? styles.frenar : styles[b]}
                                data-ready={b === 'tiro' && hud?.ready ? '' : undefined}
                                data-b={b}
                                aria-disabled={idle() || undefined}
                            >
                                {duel ? 'FRENAR' : labels[b]}
                            </button>
                        ))}
                    </div>
                </div>
            )}
            {paused && !help && (
                <Layer title="Pausa">
                    <div className={styles.layerBtns}>
                        <button type="button" className={styles.primary} onClick={() => setPaused(false)} autoFocus>Seguir</button>
                        {!cfg.practice && <button
                            type="button"
                            className={styles.ghost}
                            onClick={() => {
                                setPaused(false);
                                matchRef.current?.simulateRest();
                            }}
                        >
                            Simular el resto
                        </button>}
                        {touch && <button type="button" className={styles.ghost} onClick={toggleBuzz} aria-pressed={buzz}>Vibración: {buzz ? 'sí' : 'no'}</button>}
                        <button type="button" className={styles.ghost} data-sure={sure ? '' : undefined} onClick={() => (sure || cfg.practice ? onQuit() : setSure(true))}>
                            {cfg.practice ? 'Terminar la práctica' : sure ? (quitLoses ? '¿Seguro? Se pierde el partido' : '¿Salir del partido?') : 'Abandonar'}
                        </button>
                    </div>
                    <ControlsHelp touch={touch} />
                </Layer>
            )}
            {help && (
                <Layer title="Cómo se juega">
                    <button type="button" className={styles.primary} onClick={closeHelp} autoFocus>A jugar</button>
                    <ControlsHelp touch={touch} />
                </Layer>
            )}
        </div>
    );
}
