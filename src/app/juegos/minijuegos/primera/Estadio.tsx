/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useEffect, useRef, useState } from 'react';
import { badgeOf } from '@/features/primera/data/badges';
import { capacity, gate, HOURS, PAINTS, people, sizeFor, SIZES, usualFill, type Ground, type Hour } from '@/features/primera/data/ground';
import type { Kit, MatchTeam, Sport } from '@/features/primera/data/model';
import type { Match } from '@/features/primera/match/core';
import { drawBadge } from '@/features/primera/render/badge';
import { Scene, TIER } from '@/features/primera/render/scene';
import { cargarEscudos } from './escudos';
import { Stepper } from './menu';
import { guess, loadVideo } from './video';
import s from './game.module.css';
import e from './estadio.module.css';

type Look = 'vuelta' | 'tribuna' | 'cancha';
type Crowd = 'partido' | 'lleno' | 'vacio';
const LOOKS: { id: Look; label: string }[] = [{ id: 'vuelta', label: 'Desde arriba' }, { id: 'tribuna', label: 'Desde la tribuna' }, { id: 'cancha', label: 'Desde la cancha' }];
const CROWDS: { id: Crowd; label: string }[] = [{ id: 'partido', label: 'Un partido' }, { id: 'lleno', label: 'Lleno' }, { id: 'vacio', label: 'Vacío' }];
const AWAY: Kit = { a: '#dfe4e8', b: '#8d98a3', shorts: '#8d98a3', pattern: 'liso' };

/** El estadio en 3D: se gira con el dedo. */
function View({ sport, name, kit, size, ground }: { sport: Sport; name: string; kit: Kit; size: number; ground: Ground }) {
    const ref = useRef<HTMLCanvasElement>(null), scene = useRef<Scene | null>(null), [error, setError] = useState(false), [look, setLook] = useState<Look>('vuelta');
    const cam = useRef({ look, yaw: 0.9, pitch: 0.46, held: false, touched: false }), size0 = useRef(size), sig = JSON.stringify([kit, size, ground]);
    const teams = () => { const t = (id: string, k: Kit): MatchTeam => ({ id, name, short: '', kit: k, players: [], tactics: {} as MatchTeam['tactics'], stadium: size, ground }); return [t('yo', kit), t('otro', AWAY)] as Match['teams']; };
    const now = useRef(teams); useEffect(() => { now.current = teams; size0.current = size; });
    useEffect(() => { cam.current = { ...cam.current, look, touched: false, yaw: look === 'vuelta' ? 0.9 : 0, pitch: look === 'vuelta' ? 0.46 : look === 'tribuna' ? -0.22 : 0.06 }; scene.current?.cut(); }, [look]);
    useEffect(() => {
        const cv = ref.current!, q = loadVideo().quality, quality = q === 'auto' ? guess(matchMedia('(pointer: coarse)').matches) : q, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
        let sc: Scene; try { sc = new Scene(cv, { sport, teams: now.current() }, { female: false, quality, signs: [name, name] }); } catch { setError(true); return; }
        scene.current = sc; cargarEscudos();
        const X = sport === 'rugby' ? 66 : 53, Z = sport === 'rugby' ? 42 : 34; let raf = 0, prev = performance.now(), time = 0;
        const fit = () => { const r = cv.getBoundingClientRect(), k = Math.min(devicePixelRatio, TIER[quality].scale); cv.width = Math.max(1, Math.round(r.width * k)); cv.height = Math.max(1, Math.round(r.height * k)); sc.cut(); };
        const seen = new ResizeObserver(fit); seen.observe(cv); fit();
        const loop = (t: number) => {
            raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (t - prev) / 1000); prev = t; if (document.hidden) return; if (!still) time += dt;
            const c = cam.current, cp = Math.cos(c.pitch), sp = Math.sin(c.pitch); if (c.look === 'vuelta' && !c.touched && !still) c.yaw += dt * 0.09;
            let eye: [number, number, number], at: [number, number, number], fov = 0.62;
            if (c.look === 'vuelta') { const far = X * 1.62 + size0.current * 5; eye = [Math.cos(c.yaw) * cp * far, sp * far + 4, Math.sin(c.yaw) * cp * far]; at = [0, 1, 0]; }
            else {
                // Sentado a mitad de la platea, o parado en el medio de la cancha.
                const row = [1, 3, 6, 9, 12][size0.current - 1]; eye = c.look === 'tribuna' ? [0, 1 + row * 0.62 + 2.1, -(Z + row + 0.4)] : [0, 1.75, 0]; fov = 0.95;
                at = [eye[0] + Math.sin(c.yaw) * cp, eye[1] + sp, eye[2] + Math.cos(c.yaw) * cp];
            }
            sc.hype = 0.35; sc.draw({ views: [], ball: { x: 0, y: 0.2, z: 0, vx: 0, vy: 0, vz: 0, holder: -1 } }, { mode: 'tv', at: null, shake: 0, id: 'tv', zoom: 1, attack: 1, tight: false, fly: { eye, look: at, fov } } as Parameters<Scene['draw']>[1], [], time, dt);
        };
        raf = requestAnimationFrame(loop);
        return () => { cancelAnimationFrame(raf); seen.disconnect(); sc.dispose(); scene.current = null; };
        // El nombre de los carteles y el deporte no cambian con la pantalla abierta.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sport]);
    // Cada cambio vuelve a levantar las tribunas, sin rearmar la escena.
    useEffect(() => {
        const sc = scene.current; if (!sc) return; sc.build({ teams: now.current() });
        const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); if (!g) return;
        let on = true; const stamp = () => { if (on && scene.current) { drawBadge(g, badgeOf(name, kit), 512, sport === 'rugby'); scene.current.setEmblem(c); } };
        stamp(); void document.fonts.load('900 40px Outfit').catch(() => {}).then(stamp); return () => { on = false; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sig, sport]);
    const turn = (dx: number, dy: number) => { const c = cam.current, up = c.look === 'vuelta'; c.touched = true; c.yaw += up ? dx * 0.006 : dx * -0.005; c.pitch = up ? Math.min(1.45, Math.max(0.2, c.pitch + dy * 0.005)) : Math.min(0.6, Math.max(-0.6, c.pitch + dy * 0.004)); if (c.look === 'tribuna') c.yaw = Math.min(1.25, Math.max(-1.25, c.yaw)); };
    return <div className={e.view}>
        <canvas ref={ref} tabIndex={0} role="img" aria-label="Tu estadio. Se gira arrastrando o con las flechas." onPointerDown={(q) => { q.currentTarget.setPointerCapture(q.pointerId); cam.current.held = true; }} onPointerMove={(q) => { if (cam.current.held) turn(q.movementX, q.movementY); }} onPointerUp={() => { cam.current.held = false; }} onPointerCancel={() => { cam.current.held = false; }}
            onKeyDown={(q) => { const v = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, 18], ArrowDown: [0, -18] }[q.key]; if (v) { q.preventDefault(); turn(v[0], v[1]); } }} />
        {error && <p className={e.error}>Este navegador no puede mostrar el estadio en 3D.</p>}
        <div className={e.views} role="radiogroup" aria-label="Desde dónde se mira">{LOOKS.map((q) => <button key={q.id} type="button" role="radio" aria-checked={look === q.id} onClick={() => setLook(q.id)}>{q.label}</button>)}</div>
    </div>;
}

/** Ver y cambiar el estadio de un club. */
export default function Estadio({ sport, name, kit, level, ground, fixed, note, onChange }: { sport: Sport; name: string; kit: Kit; level: number; ground: Ground | undefined; /** El tamaño y la gente que tiene por sus obras: no se eligen. */ fixed?: Ground; note?: string; onChange: (g: Ground) => void }) {
    const [who, setWho] = useState<Crowd>('partido'), size = fixed?.size ?? ground?.size ?? sizeFor(level), more = fixed?.more, fill = fixed?.fill ?? usualFill(size), put = (q: Partial<Ground>) => { const g = { ...ground, ...q }; for (const k of Object.keys(g) as (keyof Ground)[]) if (g[k] === undefined || g[k] === '' || g[k] === 'auto') delete g[k]; onChange(g); };
    const paints = PAINTS.map((q) => ({ id: q.id || 'club', label: q.label })), pick = (v: string) => (v === 'club' ? undefined : v);
    return <div className={e.wrap}>
        <View sport={sport} name={name} kit={kit} size={size} ground={{ ...ground, more, fill: who === 'lleno' ? 1 : who === 'vacio' ? 0 : fill }} />
        <div className={e.side}>
            <dl className={e.facts}><div><dt>Capacidad</dt><dd>{people(capacity(size, more))}</dd></div><div><dt>Van por partido</dt><dd>{people(gate(size, more, fill))}</dd></div></dl>
            <label>Nombre del estadio<input value={ground?.name ?? ''} maxLength={28} placeholder={`Estadio de ${name}`} onChange={(q) => put({ name: q.target.value })} /></label>
            {!fixed && <Stepper label="Tamaño" value={String(size)} onChange={(v) => put({ size: Number(v) })} options={SIZES.map((label, i) => ({ id: String(i + 1), label }))} />}
            <Stepper label="Gente" value={who} onChange={(v) => setWho(v as Crowd)} options={CROWDS} />
            <Stepper label="A qué hora se juega" value={ground?.hour ?? 'auto'} onChange={(v) => put({ hour: v as Hour })} options={HOURS} />
            <Stepper label="Butacas" value={ground?.seats ?? 'club'} onChange={(v) => put({ seats: pick(v) })} options={paints} />
            <Stepper label="Techos" value={ground?.roof ?? 'club'} onChange={(v) => put({ roof: pick(v) })} options={paints} />
            {note && <p className={s.note}>{note}</p>}
        </div>
    </div>;
}
