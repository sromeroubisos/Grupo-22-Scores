/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { badgeOf } from '@/features/primera/data/badges';
import { FACILITIES } from '@/features/primera/season/club';
import { PLACE, WORKS } from '@/features/primera/season/works';
import { ahead, capacity, gate, HOURS, LIGHTS, MAX_SIZE, PAINTS, people, sizeFor, SIZES, TURFS, usualFill, type Ground, type Hour, type Site } from '@/features/primera/data/ground';
import type { Kit, MatchTeam, Sport } from '@/features/primera/data/model';
import type { Match } from '@/features/primera/match/core';
import { conImagen, drawBadge } from '@/features/primera/render/badge';
import { spotOf, type Place } from '@/features/primera/render/predio';
import { density, edgesOf, Scene, TIER } from '@/features/primera/render/scene';
import { cargarEscudos } from './escudos';
import { Cross, Stepper } from './menu';
import { onTop } from './PackOpening';
import { SIDEWAYS, useBack } from './ui';
import { Ajuste, arranque } from './ajuste';
import { guess, loadRitmo, loadVideo } from './video';
import e from './estadio.module.css';

/** Desde dónde se mira: una parte desde afuera, sentado en la platea o parado en el medio de la cancha. */
type Look = Place | 'asiento' | 'medio';
type Crowd = 'partido' | 'lleno' | 'vacio';
/** El recorrido, parte por parte. */
const STOPS: { id: string; at: Look; label: string }[] = [{ id: 'todo', at: 'todo', label: 'Todo el club' }, { id: 'estadio', at: 'estadio', label: 'Estadio' }, ...WORKS.map((w) => ({ id: w.id as string, at: PLACE[w.id], label: w.label })), ...FACILITIES.filter((f) => f.id !== 'estadio').map((f) => ({ id: f.id as string, at: f.id as Place, label: f.label })), { id: 'asiento', at: 'asiento', label: 'Desde la tribuna' }, { id: 'medio', at: 'medio', label: 'Desde la cancha' }];
const CROWDS: { id: Crowd; label: string }[] = [{ id: 'partido', label: 'Un partido' }, { id: 'lleno', label: 'Lleno' }, { id: 'vacio', label: 'Vacío' }];
const AWAY: Kit = { a: '#dfe4e8', b: '#8d98a3', shorts: '#8d98a3', pattern: 'liso' };

/** Una parte del estadio que se puede mejorar. */
export interface Part {
    id: string; at: Site['at'] | 'estadio'; label: string; hint: string; /** Etapas hechas y cuántas hay. */ n: number; of: number;
    /** La etapa que sigue, si queda alguna, y las fechas que tarda. */ next?: string; days?: number; cost: number;
    /** Por qué no se puede empezar, o null. */ why: string | null; /** Le falta un nivel antes. */ locked?: boolean; /** Se está haciendo. */ busy?: boolean; start: () => void;
}
/** La capacidad que pide la división, y cuánto falta. */
export interface Rule { title: string; text: string; ok: boolean; next?: string }
/** Lo que se está mirando de cerca: una parte, como está o como quedaría. */
interface Glance { id: string; next: boolean }

/** El estadio en 3D, con el club alrededor: se gira con el dedo y se acerca con dos. */
function View({ sport, name, kit, size, ground, at = 'todo', solo = false, full = false }: { sport: Sport; name: string; kit: Kit; size: number; ground: Ground; at?: Look; /** Solo esa parte, sin lo demás. */ solo?: boolean; /** A pantalla completa. */ full?: boolean }) {
    const ref = useRef<HTMLCanvasElement>(null), scene = useRef<Scene | null>(null), [error, setError] = useState(false), alone = solo && at !== 'asiento' && at !== 'medio' ? at : null;
    const cam = useRef({ look: null as Look | null, yaw: 0.9, pitch: 0.5, far: 130, at: [0, 1, 0] as [number, number, number], zoom: 1, near: 1, touched: false, vx: 0, vy: 0, last: 0 }), fingers = useRef(new Map<number, [number, number]>()), size0 = useRef(size), wide = useRef({ full, alone: !!alone }), sig = JSON.stringify([kit, size, ground, alone]);
    const teams = () => { const t = (id: string, k: Kit): MatchTeam => ({ id, name, short: '', kit: k, players: [], tactics: {} as MatchTeam['tactics'], stadium: size, ground }); return [t('yo', kit), t('otro', AWAY)] as Match['teams']; };
    const now = useRef(teams); useEffect(() => { now.current = teams; size0.current = size; wide.current = { full, alone: !!alone }; });
    useEffect(() => {
        const c = cam.current, inside = at === 'asiento' || at === 'medio', was = c.look === 'asiento' || c.look === 'medio';
        cam.current = { ...c, look: at, touched: false, vx: 0, vy: 0, zoom: 1, ...(inside ? { yaw: at === 'medio' ? 0.5 : 0, pitch: at === 'asiento' ? -0.22 : -0.12 } : spotOf(edgesOf(sport, size0.current, ground.more), at, !!alone, ground.club?.sede)) };
        // Moverse por afuera es un viaje; meterse adentro o salir, un corte.
        if (inside || was) scene.current?.cut();
        // La cámara se acomoda al elegir qué mirar, no con cada cambio de color.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [at, !!alone, sport]);
    const turn = (dx: number, dy: number) => { const c = cam.current, out = c.look !== 'asiento' && c.look !== 'medio'; c.touched = true; c.yaw += out ? dx * 0.006 : dx * -0.005; c.pitch = out ? Math.min(1.45, Math.max(wide.current.alone ? 0.05 : 0.12, c.pitch + dy * 0.005)) : Math.min(0.6, Math.max(-0.6, c.pitch + dy * 0.004)); if (c.look === 'asiento') c.yaw = Math.min(1.25, Math.max(-1.25, c.yaw)); };
    const near = (k: number) => { const c = cam.current; c.touched = true; c.zoom = Math.min(1.7, Math.max(0.35, c.zoom * k)); };
    useEffect(() => {
        const cv = ref.current!, q = loadVideo().quality, touch = matchMedia('(pointer: coarse)').matches, top = q === 'auto' ? guess(touch) : q, ritmo = new Ajuste(top, q === 'auto' ? arranque(top, touch, cv.clientWidth * cv.clientHeight, loadRitmo()) : null), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
        let sc: Scene; try { sc = new Scene(cv, { sport, teams: now.current() }, { female: false, quality: ritmo.quality, signs: [name, name], outside: true }); } catch { setError(true); return; }
        scene.current = sc; cargarEscudos();
        const Z = sport === 'rugby' ? 42 : 34; let raf = 0, prev = performance.now(), time = 0;
        // Sin getBoundingClientRect: con el juego girado, el ancho y el alto vienen cambiados.
        const fit = () => { const k = density(cv, TIER[ritmo.quality].scale) * ritmo.res; cv.width = Math.max(1, Math.round(cv.clientWidth * k)); cv.height = Math.max(1, Math.round(cv.clientHeight * k)); sc.cut(); };
        const seen = new ResizeObserver(fit); seen.observe(cv); fit();
        const wheel = (w: WheelEvent) => { w.preventDefault(); near(Math.exp(Math.max(-90, Math.min(90, w.deltaY)) * 0.0022)); }; cv.addEventListener('wheel', wheel, { passive: false });
        const loop = (t: number) => {
            raf = requestAnimationFrame(loop); const real = (t - prev) / 1000, dt = Math.min(0.05, real); prev = t; if (document.hidden) return; if (q === 'auto' && ritmo.paso(real)) { sc.quality = ritmo.quality; fit(); } if (!still) time += dt;
            const c = cam.current, out = c.look !== 'asiento' && c.look !== 'medio';
            // Al soltar sigue girando un poco, como algo que pesa. Sin tocarlo, gira solo.
            if (!fingers.current.size && (c.vx || c.vy)) { turn(c.vx * dt, c.vy * dt); const f = Math.exp(-dt * 4.2); c.vx *= f; c.vy *= f; if (Math.hypot(c.vx, c.vy) < 6) c.vx = c.vy = 0; }
            if (out && !c.touched && !still && (c.look === 'todo' || c.look === 'estadio' || wide.current.full)) c.yaw += dt * (c.look === 'todo' ? 0.05 : 0.09);
            c.near += (c.zoom - c.near) * (1 - Math.exp(-dt * 12));
            const cp = Math.cos(c.pitch), sp = Math.sin(c.pitch); let eye: [number, number, number], to: [number, number, number], fov = 0.62;
            if (out) {
                const far = c.far * c.near; eye = [c.at[0] + Math.cos(c.yaw) * cp * far, Math.max(1.2, c.at[1] + sp * far), c.at[2] + Math.sin(c.yaw) * cp * far];
                // Lo que va escrito abajo tapa un pedazo: lo que se mira queda más arriba.
                to = [c.at[0], c.at[1] - (c.look === 'todo' && !wide.current.full ? 0 : far * (wide.current.full ? 0.035 : 0.09)), c.at[2]];
            } else {
                // Sentado a mitad de la platea, o parado en el medio de la cancha.
                const row = [1, 3, 6, 9, 12][size0.current - 1]; eye = c.look === 'asiento' ? [0, 1 + row * 0.62 + 2.1, -(Z + row + 0.4)] : [0, 1.75, 0]; fov = 0.95 * Math.min(1.15, c.near);
                to = [eye[0] + Math.sin(c.yaw) * cp, eye[1] + sp, eye[2] + Math.cos(c.yaw) * cp];
            }
            sc.hype = c.look === 'todo' ? 0.12 : 0.35; sc.draw({ views: [], ball: { x: 0, y: 0.2, z: 0, vx: 0, vy: 0, vz: 0, holder: -1 } }, { mode: 'tv', at: null, shake: 0, id: 'tv', zoom: 1, attack: 1, tight: false, fly: { eye, look: to, fov } } as Parameters<Scene['draw']>[1], [], time, dt);
        };
        raf = requestAnimationFrame(loop);
        return () => { cancelAnimationFrame(raf); seen.disconnect(); cv.removeEventListener('wheel', wheel); sc.dispose(); scene.current = null; };
        // El nombre de los carteles y el deporte no cambian con la pantalla abierta.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sport]);
    // Cada cambio vuelve a levantar las tribunas, sin rearmar la escena.
    useEffect(() => {
        const sc = scene.current; if (!sc) return; sc.build({ teams: now.current() }, alone);
        const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); if (!g) return;
        let on = true; const stamp = () => { if (on && scene.current) { drawBadge(g, badgeOf(name, kit), 512, sport === 'rugby'); scene.current.setEmblem(c); } };
        stamp(); void document.fonts.load('900 40px Outfit').catch(() => {}).then(stamp); void conImagen(badgeOf(name, kit)).then(stamp); return () => { on = false; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sig, sport]);
    // Con el celular parado el juego se dibuja girado: el dedo también se da vuelta.
    const spot = (q: PointerEvent): [number, number] => (matchMedia(SIDEWAYS).matches ? [q.clientY, innerWidth - q.clientX] : [q.clientX, q.clientY]);
    const move = (q: PointerEvent) => {
        const l = fingers.current, was = l.get(q.pointerId); if (!was) return; const p = spot(q), c = cam.current, dx = p[0] - was[0], dy = p[1] - was[1];
        if (l.size > 1) { const other = [...l].find(([id]) => id !== q.pointerId)![1], a = Math.hypot(was[0] - other[0], was[1] - other[1]), b = Math.hypot(p[0] - other[0], p[1] - other[1]); if (a > 8 && b > 8) near(a / b); turn(dx / 2, dy / 2); c.vx = c.vy = 0; }
        else { turn(dx, dy); const ms = Math.max(4, q.timeStamp - c.last); c.vx = c.vx * 0.4 + ((dx * 1000) / ms) * 0.6; c.vy = c.vy * 0.4 + ((dy * 1000) / ms) * 0.6; }
        c.last = q.timeStamp; l.set(q.pointerId, p);
    };
    const lift = (q: PointerEvent) => { const c = cam.current; fingers.current.delete(q.pointerId); if (q.timeStamp - c.last > 60 || matchMedia('(prefers-reduced-motion: reduce)').matches) c.vx = c.vy = 0; const top = 900, v = Math.hypot(c.vx, c.vy); if (v > top) { c.vx *= top / v; c.vy *= top / v; } };
    return <div className={e.view} data-full={full || undefined}>
        <canvas ref={ref} tabIndex={0} role="img" aria-label="Tu estadio. Se gira arrastrando o con las flechas." onPointerDown={(q) => { q.currentTarget.setPointerCapture(q.pointerId); const c = cam.current; fingers.current.set(q.pointerId, spot(q)); c.vx = c.vy = 0; c.last = q.timeStamp; }} onPointerMove={move} onPointerUp={lift} onPointerCancel={lift}
            onKeyDown={(q) => { const v = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, 18], ArrowDown: [0, -18] }[q.key]; if (v) { q.preventDefault(); turn(v[0], v[1]); } else if (q.key === '+' || q.key === '-') near(q.key === '+' ? 0.85 : 1.18); }} />
        {error && <p className={e.error}>Este navegador no puede mostrar el estadio en 3D.</p>}
        {full && <div className={e.zoom}><button type="button" aria-label="Acercar" onClick={() => near(0.8)}><Sign plus /></button><button type="button" aria-label="Alejar" onClick={() => near(1.25)}><Sign /></button></div>}
    </div>;
}
const Sign = ({ plus }: { plus?: boolean }) => <svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d={plus ? 'M5 12h14M12 5v14' : 'M5 12h14'} /></svg>;
const Expand = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>;

/** El recorrido a pantalla completa: se gira, se acerca y se mira cada parte sola. */
function Tour({ sport, name, kit, ground, parts, from, onClose }: { sport: Sport; name: string; kit: Kit; ground: Ground; parts?: Part[]; from: string; onClose: () => void }) {
    const host = useRef<HTMLDivElement>(null), row = useRef<HTMLDivElement>(null), [id, setId] = useState(from), [solo, setSolo] = useState(true), [soon, setSoon] = useState(false);
    const stop = STOPS.find((q) => q.id === id) ?? STOPS[0], part = parts?.find((q) => q.id === id), single = !['todo', 'asiento', 'medio'].includes(stop.at), later = soon && !!part?.next, next = later ? ahead(ground, part!.at) : ground;
    useBack(onClose);
    useEffect(() => { const was = document.activeElement as HTMLElement | null; host.current?.focus({ preventScroll: true }); return () => { if (was?.isConnected) was.focus({ preventScroll: true }); }; }, []);
    // La elegida, siempre a la vista en la fila.
    useEffect(() => { const l = row.current, b = l?.querySelector<HTMLElement>('[aria-checked="true"]'); if (l && b) l.scrollTo({ left: b.offsetLeft - (l.clientWidth - b.offsetWidth) / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }, [id]);
    const key = (q: KeyboardEvent) => {
        if (q.key === 'Escape') { q.preventDefault(); q.stopPropagation(); onClose(); return; } if (q.key !== 'Tab') return;
        const l = [...host.current!.querySelectorAll<HTMLElement>('button, canvas')], a = l[0], z = l[l.length - 1]; if (q.shiftKey && (document.activeElement === a || document.activeElement === host.current)) { q.preventDefault(); z.focus(); } else if (!q.shiftKey && document.activeElement === z) { q.preventDefault(); a.focus(); }
    };
    return <div ref={host} className={e.tour} role="dialog" aria-modal="true" aria-label="El estadio en 3D" tabIndex={-1} onKeyDown={key}>
        <View sport={sport} name={name} kit={kit} size={Math.min(MAX_SIZE, next.size ?? 1)} ground={stop.at === 'luces' ? { ...next, hour: 'noche' } : next} at={stop.at} solo={single && solo} full />
        <header><button type="button" aria-label="Cerrar" onClick={onClose}><Cross /></button><div><h3>{stop.label}</h3>{part && (later ? <p role="status">{`Así queda: ${part.next}`}</p> : <Pips p={part} />)}</div></header>
        {single && <div className={e.modes}><button type="button" aria-pressed={solo} onClick={() => setSolo(!solo)}>Solo esta parte</button>{part?.next && !part.busy && <button type="button" aria-pressed={soon} onClick={() => setSoon(!soon)}>{soon ? 'Ver cómo está' : 'Ver cómo queda'}</button>}</div>}
        <div ref={row} className={e.stops} role="radiogroup" aria-label="Qué parte se mira">{STOPS.map((q) => <button key={q.id} type="button" role="radio" aria-checked={q.id === stop.id} onClick={() => { setId(q.id); setSoon(false); }}>{q.label}</button>)}</div>
    </div>;
}

const Lock = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 11h14v9H5zM8 11V7.500a4 4 0 0 1 8 0V11" /></svg>;
const Pips = ({ p }: { p: Part }) => <span className={e.pips} role="img" aria-label={`Etapa ${p.n} de ${p.of}`}>{Array.from({ length: p.of }, (_, i) => <i key={i} data-on={i < p.n || undefined} data-now={(p.busy && i === p.n) || undefined} />)}</span>;

/** Ver y cambiar el estadio de un club. */
export default function Estadio({ sport, name, kit, level, ground, fixed, parts, credits, rule, onChange }: { sport: Sport; name: string; kit: Kit; level: number; ground: Ground | undefined; /** El tamaño y la gente que tiene por sus obras: no se eligen. */ fixed?: Ground; /** Lo que se puede ir mejorando. */ parts?: Part[]; credits?: number; rule?: Rule; onChange: (g: Ground) => void }) {
    const [who, setWho] = useState<Crowd>('partido'), [glance, setGlance] = useState<Glance | null>(null), [tour, setTour] = useState(false), size = fixed?.size ?? ground?.size ?? sizeFor(level), fill = fixed?.fill ?? usualFill(size), put = (q: Partial<Ground>) => { const g = { ...ground, ...q }; for (const k of Object.keys(g) as (keyof Ground)[]) if (g[k] === undefined || g[k] === '' || g[k] === 'auto') delete g[k]; onChange(g); };
    const paints = PAINTS.map((q) => ({ id: q.id || 'club', label: q.label })), pick = (v: string) => (v === 'club' ? undefined : v), part = parts?.find((q) => q.id === glance?.id), soon = !!glance?.next && !!part?.next;
    const built: Ground = { ...ground, ...fixed, size, fill: who === 'lleno' ? 1 : who === 'vacio' ? 0 : fill }, next = soon ? ahead(built, part!.at) : built, big = Math.min(MAX_SIZE, next.size ?? size);
    // Las luces se miran de noche.
    const shown: Ground = part?.at === 'luces' ? { ...next, hour: 'noche' } : next;
    return <div className={e.wrap}>
        <div className={e.left}>
            {tour ? <div className={e.view} /> : <View sport={sport} name={name} kit={kit} size={big} ground={shown} at={part?.at ?? 'todo'} />}
            <button type="button" className={e.open} onClick={() => setTour(true)}><Expand />Recorrer en 3D</button>
            {part && <section key={part.id} className={e.card} aria-label={part.label}>
                <div><h3>{part.label}</h3><Pips p={part} /></div>
                <p aria-live="polite">{soon ? `Así queda: ${part.next}` : <>{part.hint}{part.next && !!part.days && ` Sigue: ${part.next.toLowerCase()}, ${part.days} fechas.`}</>}</p>
                <div>{part.next && !part.busy && <button type="button" aria-pressed={soon} onClick={() => setGlance({ id: part.id, next: !soon })}>{soon ? 'Ver cómo está' : 'Ver cómo queda'}</button>}
                    <button type="button" data-go disabled={!!part.why} onClick={() => { part.start(); setGlance({ id: part.id, next: false }); }}>{part.why ?? (part.days ? `Empezar por ${part.cost}` : `Mejorar por ${part.cost}`)}</button></div>
            </section>}
        </div>
        {tour && onTop(<Tour sport={sport} name={name} kit={kit} ground={built} parts={parts} from={part?.id ?? 'todo'} onClose={() => setTour(false)} />)}
        <div className={e.side}>
            {rule && <section className={e.rule} data-ok={rule.ok || undefined} aria-label="Capacidad que pide tu división"><h3>{rule.title}</h3><p>{rule.text}</p>{rule.next && <p>{rule.next}</p>}</section>}
            {parts && <div className={e.parts} role="group" aria-label="Elegí qué mejorar"><h3>Elegí qué mejorar</h3>{parts.map((q) => <button key={q.id} type="button" aria-pressed={part?.id === q.id} data-locked={q.locked || undefined} onClick={() => setGlance(part?.id === q.id ? null : { id: q.id, next: false })}><b>{q.label}</b><Pips p={q} />{q.locked && <Lock />}</button>)}</div>}
            <dl className={e.facts}>{credits !== undefined && <div data-wide><dt>Créditos</dt><dd>{credits}</dd></div>}<div><dt>Capacidad</dt><dd>{people(capacity(big, shown.more))}</dd></div><div><dt>Van por partido</dt><dd>{people(gate(big, shown.more, soon && part!.at === 'luces' ? Math.min(0.97, fill + 0.02) : fill))}</dd></div>{!parts && <><div><dt>La cancha</dt><dd data-word>{TURFS[big - 1]}</dd></div><div><dt>Luces</dt><dd data-word>{LIGHTS[big - 1]}</dd></div></>}</dl>
            <label>Nombre del estadio<input value={ground?.name ?? ''} maxLength={28} placeholder={`Estadio de ${name}`} onChange={(q) => put({ name: q.target.value })} /></label>
            {!fixed && <Stepper label="Tamaño" value={String(size)} onChange={(v) => put({ size: Number(v) })} options={SIZES.map((label, i) => ({ id: String(i + 1), label }))} />}
            <Stepper label="Gente" value={who} onChange={(v) => setWho(v as Crowd)} options={CROWDS} />
            <Stepper label="A qué hora se juega" value={ground?.hour ?? 'auto'} onChange={(v) => put({ hour: v as Hour })} options={HOURS} />
            <Stepper label="Butacas" value={ground?.seats ?? 'club'} onChange={(v) => put({ seats: pick(v) })} options={paints} />
            <Stepper label="Techos" value={ground?.roof ?? 'club'} onChange={(v) => put({ roof: pick(v) })} options={paints} />
        </div>
    </div>;
}
