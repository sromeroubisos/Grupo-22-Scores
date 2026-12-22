'use client';

/* Piezas chicas que comparten el menú, el armado y la temporada. */
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ACTION, actionSprite, drawHockeyBall, fieldSprite, keeperSprite } from './sprites';
import { LEAGUES, NATIONS, teamOf, type Gender, type Team } from './teams';
import styles from './hockey.module.css';

export function Flag({ iso }: { iso: string }) {
    return <img src={`/flags/${iso}.svg`} alt="" width={20} height={14} loading="lazy" className={styles.flag} />;
}

/** Una jugadora del equipo en píxeles. */
export function Sprite({ team, i = 5, scale = 2 }: { team: Team; i?: number; scale?: number }) {
    const ref = useRef<HTMLCanvasElement>(null);
    useEffect(() => {
        const ctx = ref.current?.getContext('2d');
        if (!ctx) return;
        ctx.clearRect(0, 0, 16, 24);
        ctx.drawImage(i === 0 ? keeperSprite(team.looks[0], team.kit, 'idle') : fieldSprite(team.looks[i], team.kit, 'idle'), 0, 0);
    }, [team, i]);
    return <canvas ref={ref} width={16} height={24} style={{ width: 16 * scale, height: 24 * scale }} className={styles.sprite} aria-hidden="true" />;
}

export function TeamName({ team }: { team: Team }) {
    return (
        <span className={styles.teamName}>
            {team.flag ? <Flag iso={team.flag} /> : <i style={{ background: `linear-gradient(135deg, ${team.kit.shirt} 55%, ${team.kit.shirt2} 55%)` }} aria-hidden="true" />}
            <span>{team.name}</span>
        </span>
    );
}

/** Copa en píxeles para la vitrina. */
export function Trophy({ size = 24 }: { size?: number }) {
    return (
        <svg width={size} height={size} viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true" className={styles.sprite}>
            <path fill="#f0c419" d="M3 0h6v5H8v1H7v2H5V6H4V5H3zM3 9h6v1H3zM2 10h8v2H2zM1 1h2v1H2v2h1v1H1zM9 1h2v4H9V4h1V2H9z" />
            <path fill="#fff3b0" d="M4 1h1v3H4z" />
        </svg>
    );
}

/**
 * Flechas adentro de un grupo de opciones. Con `pick` además elige al moverse, como un radio nativo; sin él
 * solo mueve el foco (elegir un club cierra la lista: tiene que ser a propósito).
 */
export function onArrows(e: KeyboardEvent<HTMLElement>, pick: boolean) {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    const all = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
    const at = all.indexOf(document.activeElement as HTMLButtonElement);
    if (at < 0) return;
    e.preventDefault();
    const next = all[(at + step + all.length) % all.length];
    next.focus();
    if (pick) next.click();
}

export function Choice<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
    return (
        <div className={styles.choice} role="radiogroup" aria-label={label} onKeyDown={(e) => onArrows(e, true)}>
            <span>{label}</span>
            {options.map((o) => (
                <button key={o.id} type="button" role="radio" aria-checked={value === o.id} tabIndex={value === o.id ? 0 : -1} onClick={() => onChange(o.id)}>
                    {o.label}
                </button>
            ))}
        </div>
    );
}

/* ---------------- elegir equipo ---------------- */

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Elegir equipo: por liga o buscando por nombre. Con uno elegido se cierra y deja lugar para seguir. */
export function TeamPicker({ gender, value, onPick, only, random }: {
    gender: Gender;
    value: string | null;
    onPick: (id: string | null) => void;
    only?: 'clubes' | 'selecciones';
    /** Atajo para no elegir a mano. */
    random?: { label: string; pick: () => void };
}) {
    const leagues = LEAGUES.filter((l) => l.gender === gender);
    const [group, setGroup] = useState(only === 'selecciones' ? 'sel' : leagues[0].id);
    const [query, setQuery] = useState('');
    const change = useRef<HTMLButtonElement>(null);
    const list = useRef<HTMLDivElement>(null);
    const picked = useRef(false);
    useEffect(() => {
        // Al elegir (o cambiar) el botón tocado desaparece: el foco pasa a lo que quedó en su lugar.
        if (!picked.current) return;
        picked.current = false;
        (value ? change.current : list.current?.querySelector('button'))?.focus({ preventScroll: !!value });
    }, [value]);

    if (value) {
        const t = teamOf(value);
        const league = LEAGUES.find((l) => l.clubs.includes(value));
        return (
            <div className={styles.chosen}>
                <Sprite team={t} scale={3} />
                <div>
                    <TeamName team={t} />
                    <small>{league ? `${league.name} · ${league.region}` : 'Selección'} · Nivel {t.rating}</small>
                </div>
                <button
                    type="button" ref={change} className={styles.ghost}
                    onClick={() => {
                        picked.current = true;
                        onPick(null);
                    }}
                >
                    Cambiar
                </button>
            </div>
        );
    }
    const active = group === 'sel' ? group : leagues.some((l) => l.id === group) ? group : leagues[0].id;
    const q = plain(query.trim());
    const nations = NATIONS.filter((n) => n.gender === gender).sort((a, b) => b.rating - a.rating);
    const found = q
        ? [...(only === 'selecciones' ? [] : leagues.flatMap((l) => l.clubs.map((id) => ({ id, where: `${l.region} · ${l.name}` })))), ...(only === 'clubes' ? [] : nations.map((n) => ({ id: n.id, where: 'Selección' })))]
            .filter((x) => plain(teamOf(x.id).name).includes(q) || plain(x.where).includes(q))
        : (active === 'sel' ? nations.map((n) => n.id) : leagues.find((l) => l.id === active)?.clubs ?? []).map((id) => ({ id, where: '' }));
    return (
        <div className={styles.picker}>
            {only !== 'selecciones' && (
                <>
                    <div className={styles.search}>
                        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar club o región" aria-label="Buscar club o región" />
                        {random && <button type="button" className={styles.ghost} onClick={() => { picked.current = true; random.pick(); }}>{random.label}</button>}
                    </div>
                    {!q && (
                        <div className={styles.tabs} role="radiogroup" aria-label="Liga" onKeyDown={(e) => onArrows(e, true)}>
                            {leagues.map((l) => (
                                <button key={l.id} type="button" role="radio" aria-checked={active === l.id} tabIndex={active === l.id ? 0 : -1} onClick={() => setGroup(l.id)}>
                                    {l.name.startsWith(l.region) ? l.name : `${l.region}${leagues.some((x) => x !== l && x.region === l.region) ? ` · ${l.name}` : ''}`}
                                </button>
                            ))}
                            {!only && (
                                <button type="button" role="radio" aria-checked={active === 'sel'} tabIndex={active === 'sel' ? 0 : -1} onClick={() => setGroup('sel')}>Selecciones</button>
                            )}
                        </div>
                    )}
                </>
            )}
            <div ref={list} className={styles.teams} role="radiogroup" aria-label="Equipo" onKeyDown={(e) => onArrows(e, false)}>
                {found.map(({ id, where }, i) => {
                    const t = teamOf(id);
                    return (
                        <button key={id} type="button" role="radio" aria-checked={false} tabIndex={i === 0 ? 0 : -1} onClick={() => { picked.current = true; onPick(id); }}>
                            <Sprite team={t} />
                            <span className={styles.teamText}><TeamName team={t} />{where && <small>{where}</small>}</span>
                            <b aria-label={`Nivel ${t.rating}`}>{t.rating}</b>
                        </button>
                    );
                })}
            </div>
            {!found.length && <p className={styles.note} role="status">No hay ningún club con ese nombre en esta rama.</p>}
        </div>
    );
}

/* ---------------- la cancha del menú ---------------- */

const PITCH_H = 96;
/** Dónde corre cada una (fracción del largo, renglón) y para qué lado juega. */
const RUNNERS: [number, number, 0 | 1][] = [[0.12, 52, 0], [0.22, 78, 1], [0.38, 68, 0], [0.55, 46, 1], [0.66, 84, 0], [0.86, 60, 0], [0.95, 76, 1]];
const PASSES = [0, 2, 4, 5]; // la bocha va pasando entre las del primer equipo
const RUN = ['run0', 'run1', 'run2', 'run3'] as const;

/** Un ataque que no termina nunca. Con movimiento reducido queda una foto fija. */
export function MenuPitch({ teams }: { teams: [string, string] }) {
    const ref = useRef<HTMLCanvasElement>(null);
    const [a, b] = teams;
    useEffect(() => {
        const cv = ref.current;
        const ctx = cv?.getContext('2d');
        if (!cv || !ctx) return;
        const sides = [teamOf(a), teamOf(b)];
        const still = window.matchMedia('(prefers-reduced-motion: reduce)');
        const draw = (t: number) => {
            const w = cv.width;
            const scroll = t * 34;
            ctx.imageSmoothingEnabled = false;
            ctx.fillStyle = '#0f3a24';
            ctx.fillRect(0, 0, w, 30);
            // El agua: franjas anchas que corren hacia atrás.
            for (let x = -(scroll % 64) - 64; x < w; x += 64) {
                ctx.fillStyle = '#1f62ad';
                ctx.fillRect(Math.round(x), 30, 32, PITCH_H);
                ctx.fillStyle = '#2468b4';
                ctx.fillRect(Math.round(x) + 32, 30, 32, PITCH_H);
            }
            ctx.fillStyle = 'rgba(255,255,255,0.8)';
            ctx.fillRect(0, 32, w, 1);
            ctx.fillRect(Math.round(w - ((scroll * 1) % (w + 260))), 32, 2, PITCH_H);
            // La tribuna, con gente en puntos.
            for (let i = 0; i < w / 5 + 2; i++) for (let r = 0; r < 4; r++) {
                const n = (i + Math.floor((scroll * 0.4) / 5)) * 7 + r * 13;
                if (n % 5 === 0) continue;
                ctx.fillStyle = ['#c9b38a', '#e4574f', '#f0c419', '#7cc6ec', '#e8e4da'][n % 5];
                ctx.fillRect(i * 5 - Math.floor((scroll * 0.4) % 5), 5 + r * 6 + (Math.floor(t * 3 + n) % 4 === 0 ? -1 : 0), 3, 3);
            }
            const at = (i: number) => ({ x: Math.round(RUNNERS[i][0] * w + Math.sin(t * 0.7 + i * 2) * 9), y: Math.round(RUNNERS[i][1] + Math.sin(t * 0.9 + i) * 3) });
            const leg = Math.floor(t / 1.5);
            const f = (t / 1.5) % 1;
            const from = at(PASSES[leg % PASSES.length]);
            const to = at(PASSES[(leg + 1) % PASSES.length]);
            const k = Math.max(0, (f - 0.6) / 0.4); // la lleva un rato y la suelta
            const ball = { x: Math.round(from.x + 13 + (to.x - from.x) * k), y: Math.round(from.y + 1 + (to.y - from.y) * k) };
            const order = RUNNERS.map((_, i) => i).sort((p, q) => RUNNERS[p][1] - RUNNERS[q][1]);
            let shown = false;
            for (const i of order) {
                const team = sides[RUNNERS[i][2]];
                const p = at(i);
                if (!shown && p.y > ball.y) {
                    drawHockeyBall(ctx, ball.x, ball.y, 0);
                    shown = true;
                }
                const img = actionSprite(team.looks[1 + (i % 6)], team.kit, RUN[Math.floor(t * 9 + i) % 4], team.kit.shirt2, null);
                ctx.drawImage(img, p.x - ACTION.x, p.y - ACTION.y);
            }
            if (!shown) drawHockeyBall(ctx, ball.x, ball.y, 0);
        };
        const fit = () => {
            cv.width = Math.round(Math.min(480, Math.max(180, cv.clientWidth / 2)));
            draw(still.matches ? 1.1 : performance.now() / 1000);
        };
        const ro = new ResizeObserver(fit);
        ro.observe(cv);
        let raf = 0;
        let last = 0;
        const loop = (now: number) => {
            raf = requestAnimationFrame(loop);
            if (now - last < 32) return;
            last = now;
            draw(now / 1000);
        };
        const start = () => {
            cancelAnimationFrame(raf);
            if (still.matches) draw(1.1);
            else raf = requestAnimationFrame(loop);
        };
        start();
        still.addEventListener('change', start);
        return () => {
            cancelAnimationFrame(raf);
            ro.disconnect();
            still.removeEventListener('change', start);
        };
    }, [a, b]);
    return <canvas ref={ref} width={320} height={PITCH_H} className={styles.pitch} aria-hidden="true" />;
}
