/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import type { Kit, Sport } from '@/features/primera/data/model';
import { SIDEWAYS } from './entrada';
import { shirtNow, shirtPhoto } from './Face';
import { Jersey } from './ui';
import s from './shirt.module.css';

/** De frente, apenas de costado para que se note el cuerpo; y de espaldas, para leer el número. */
const FRONT = -0.42, BACK = Math.PI - 0.3;
interface Props { kit: Kit; female?: boolean; /** Con nombre lleva el escudo del club en el pecho. */ name?: string; number?: number; /** Cuánto mide el dibujo mientras la foto no está. */ size: number; sport?: Sport }

/** La camiseta en 3D, quieta. Mientras se prepara, o si el equipo no puede con el 3D, queda la dibujada. */
export function Shirt({ kit, female = false, name, number, size, sport = 'rugby', back }: Props & { /** De espaldas, con el número. */ back?: boolean }) {
    const box = useRef<HTMLCanvasElement>(null), [ok, setOk] = useState(false), px = Math.round(size * 2.2), key = JSON.stringify([kit, female, name, number, back, px]);
    const at = useRef({ sport, kit, female, name, num: number, turn: back ? BACK : FRONT });
    useEffect(() => { at.current = { sport, kit, female, name, num: number, turn: back ? BACK : FRONT }; });
    useEffect(() => {
        let live = true;
        shirtPhoto(at.current, px).then((c) => { const o = box.current; if (!live || !o) return; o.width = c.width; o.height = c.height; o.getContext('2d')?.drawImage(c, 0, 0); setOk(true); }).catch(() => { /* queda la dibujada */ });
        return () => { live = false; };
    }, [key, px]);
    return <span className={s.shirt} data-ok={ok || undefined} style={{ '--w': `${size}px` } as CSSProperties} aria-hidden="true"><Jersey kit={kit} size={size} number={number} /><canvas ref={box} width={px} height={px} /></span>;
}

/** Prepara la foto de una camiseta que quizás venga: así al cambiar de equipo ya está. */
export function warmShirt(kit: Kit, female: boolean, name: string | undefined, size: number, sport: Sport) { shirtPhoto({ sport, kit, female, name, num: undefined, turn: FRONT }, Math.round(size * 2.2)).catch(() => { /* se verá la dibujada */ }); }

/** La camiseta en grande: se gira arrastrando, y con un toque muestra la espalda. */
export function ShirtTurn({ kit, female = false, name, number = 10, size, sport = 'rugby', className }: Props & { className?: string }) {
    const box = useRef<HTMLCanvasElement>(null), [ok, setOk] = useState(false), at = useRef({ turn: FRONT, to: FRONT, v: 0, raf: 0, drag: null as null | { id: number; x: number; from: number; far: boolean } });
    const who = useRef({ sport, kit, female, name, num: number }), key = JSON.stringify([kit, female, name, number, sport]);
    useEffect(() => { who.current = { sport, kit, female, name, num: number }; });
    const paint = useRef(async (fast: boolean) => {
        const o = box.current; if (!o) return;
        try { const c = await shirtNow({ ...who.current, turn: at.current.turn }, 560, fast); o.getContext('2d')!.clearRect(0, 0, o.width, o.height); o.getContext('2d')!.drawImage(c, 0, 0); setOk(true); } catch { /* queda la dibujada */ }
    });
    useEffect(() => { void paint.current(false); }, [key]);
    useEffect(() => { const q = at.current; return () => cancelAnimationFrame(q.raf); }, []);
    /** Va hacia `to` como un resorte sin rebote, desde donde esté y con la velocidad que traía. */
    const spin = () => {
        const q = at.current; cancelAnimationFrame(q.raf);
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) { q.turn = q.to; q.v = 0; void paint.current(false); return; }
        let was = performance.now();
        const go = (now: number) => {
            const dt = Math.min(0.033, (now - was) / 1000), w = 11; was = now;
            q.v += (w * w * (q.to - q.turn) - 2 * w * q.v) * dt; q.turn += q.v * dt;
            const rest = Math.abs(q.to - q.turn) < 0.004 && Math.abs(q.v) < 0.02; if (rest) q.turn = q.to;
            void paint.current(!rest); if (!rest) q.raf = requestAnimationFrame(go);
        };
        q.raf = requestAnimationFrame(go);
    };
    /** El lado más cerca de donde va: el pecho o la espalda, sin desandar la vuelta. */
    const near = (a: number) => [FRONT, BACK].map((f) => f + Math.round((a - f) / (Math.PI * 2)) * Math.PI * 2).sort((p, q) => Math.abs(p - a) - Math.abs(q - a))[0];
    const flip = () => { const q = at.current; q.to = near(q.to + Math.PI); spin(); };
    // El celular parado dibuja el juego girado: ahí el dedo que va al costado se mueve en vertical.
    const along = (e: PointerEvent) => (matchMedia(SIDEWAYS).matches ? e.clientY : e.clientX);
    const down = (e: PointerEvent<HTMLButtonElement>) => { const q = at.current; cancelAnimationFrame(q.raf); q.v = 0; e.currentTarget.setPointerCapture(e.pointerId); q.drag = { id: e.pointerId, x: along(e), from: q.turn, far: false }; };
    const move = (e: PointerEvent<HTMLButtonElement>) => {
        const q = at.current, d = q.drag; if (!d || d.id !== e.pointerId) return;
        const by = along(e) - d.x; if (!d.far && Math.abs(by) < 8) return; d.far = true;
        const to = d.from - by * 0.011; q.v = q.v * 0.6 + (to - q.turn) * 60 * 0.4; q.turn = to; void paint.current(true);
    };
    const up = (e: PointerEvent<HTMLButtonElement>) => {
        const q = at.current, d = q.drag; if (!d || d.id !== e.pointerId) return; q.drag = null;
        if (d.far) { q.to = near(q.turn + q.v * 0.18); spin(); } else if (e.type === 'pointerup') flip(); else spin();
    };
    const press = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } };
    return <button type="button" className={`${s.turn} ${className ?? ''}`} data-ok={ok || undefined} aria-label="Dar vuelta la camiseta" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={press}>
        <Jersey kit={kit} size={size} number={number} /><canvas ref={box} width={560} height={560} aria-hidden="true" /></button>;
}
