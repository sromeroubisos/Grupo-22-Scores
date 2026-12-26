/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { Arrow } from './menu';
import { SIDEWAYS } from './ui';
import s from './carrusel.module.css';

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Cuántas cartas se dibujan a cada lado, desde cuántas da la vuelta entera y cuántas pasa como mucho un envión. */
const SIDE = 3, LOOP = 2 * SIDE + 2, FAR = 24;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/**
 * Las cartas en ronda: se arrastran, se tiran con envión, se pasan con las flechas o con la rueda. Solo se dibujan las
 * que se ven, así que da igual que sean ocho o dos mil. Es un resorte: se lo puede agarrar a mitad de camino.
 * `pie`: lo que va abajo, de la que está al frente.
 */
export default function Carrusel<T extends { id: string }>({ items, label, name, card, onOpen, pie }: { items: T[]; label: string; name: (q: T) => string; card: (q: T) => ReactNode; onOpen: (q: T) => void; pie: (q: T, i: number) => ReactNode }) {
    const n = items.length, loop = n >= LOOP, wrap = (j: number) => ((j % n) + n) % n;
    const [mid, setMid] = useState(0), [was, setWas] = useState(items), [jump, setJump] = useState(0);
    // Si la lista cambia (uno se vendió, entró una tanda), queda al frente el mismo.
    if (items !== was) { const id = was[((mid % was.length) + was.length) % was.length]?.id, i = items.findIndex((q) => q.id === id); setWas(items); setMid(i >= 0 ? i : clamp(mid, 0, Math.max(0, n - 1))); setJump(jump + 1); }
    const box = useRef<HTMLDivElement>(null), slots = useRef(new Map<number, HTMLElement>()), st = useRef({ x: 0, v: 0, to: 0, raf: 0, last: 0, moved: false, grab: null as null | { from: number; x: number; trail: [number, number][] } });

    const paint = useCallback(() => {
        const { x } = st.current;
        for (const [j, el] of slots.current) {
            const d = j - x, a = Math.abs(d), near = Math.min(a, 1), way = Math.sign(d) * (near * 84 + Math.max(0, a - 1) * 56);
            el.style.transform = `translate(-50%, -50%) translateX(${way.toFixed(2)}%) scale(${(1 - near * 0.22 - Math.max(0, Math.min(a, SIDE) - 1) * 0.1).toFixed(4)}) rotateY(${(-clamp(d, -1, 1) * 32).toFixed(2)}deg)`;
            el.style.zIndex = String(100 - Math.round(a * 10)); el.style.opacity = clamp(SIDE + 0.4 - a, 0, 1).toFixed(3);
        }
    }, []);
    const put = useCallback((x: number) => { st.current.x = x; setMid(Math.round(x)); paint(); }, [paint]);
    const run = useCallback((to: number) => {
        const q = st.current; q.to = to; cancelAnimationFrame(q.raf); if (still()) { q.v = 0; put(to); return; }
        q.last = performance.now(); const w = (2 * Math.PI) / 0.42;
        const tick = (now: number) => {
            let dt = Math.min(0.1, Math.max(0, (now - q.last) / 1000)); q.last = now;
            for (; dt > 0; dt -= 0.004) { const h = Math.min(dt, 0.004); q.v += (-w * w * (q.x - to) - 2 * w * q.v) * h; q.x += q.v * h; }
            if (Math.abs(q.x - to) < 0.002 && Math.abs(q.v) < 0.02) { q.v = 0; put(to); return; }
            put(q.x); q.raf = requestAnimationFrame(tick);
        };
        q.raf = requestAnimationFrame(tick);
    }, [put]);
    const seat = useCallback((x: number) => (loop ? Math.round(x) : clamp(Math.round(x), 0, n - 1)), [loop, n]), step = useCallback((by: number) => run(seat(Math.round(st.current.to) + by)), [run, seat]);

    const at = useRef(mid); useLayoutEffect(() => { at.current = mid; });
    // La lista cambió: el resorte arranca de donde quedó.
    useLayoutEffect(() => { const q = st.current; cancelAnimationFrame(q.raf); q.x = q.to = at.current; q.v = 0; paint(); }, [jump, paint]);
    useLayoutEffect(paint);
    useEffect(() => { const q = st.current; return () => cancelAnimationFrame(q.raf); }, []);
    // La rueda del mouse y el panel táctil. Va a mano: la de React no deja frenar la página.
    useEffect(() => {
        const el = box.current; if (!el) return; let sum = 0, at = 0;
        const wheel = (e: WheelEvent) => { e.preventDefault(); if (e.timeStamp - at > 200) sum = 0; at = e.timeStamp; sum += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (Math.abs(sum) >= 40) { step(Math.sign(sum)); sum = 0; } };
        el.addEventListener('wheel', wheel, { passive: false }); return () => el.removeEventListener('wheel', wheel);
    }, [step]);

    /** Con el juego girado en el celular, el costado de la pantalla es el largo del vidrio. */
    const along = (e: PointerEvent) => (matchMedia(SIDEWAYS).matches ? e.clientY : e.clientX);
    /** Cuánto hay que correr el dedo para pasar una carta. */
    const pace = () => (slots.current.values().next().value?.offsetWidth ?? 150) * 0.8;
    const down = (e: PointerEvent<HTMLDivElement>) => { if (e.button) return; const q = st.current; cancelAnimationFrame(q.raf); q.moved = false; q.grab = { from: along(e), x: q.x, trail: [[e.timeStamp, along(e)]] }; };
    const drag = (e: PointerEvent<HTMLDivElement>) => {
        const q = st.current, g = q.grab; if (!g) return; const at = along(e), by = g.from - at;
        if (!q.moved) { if (Math.abs(by) < 7) return; q.moved = true; e.currentTarget.setPointerCapture(e.pointerId); }
        g.trail.push([e.timeStamp, at]); if (g.trail.length > 12) g.trail.shift();
        let x = g.x + by / pace(); if (!loop) { const end = clamp(x, 0, n - 1); x = end + (x - end) * 0.3; } put(x);
    };
    const up = (e: PointerEvent<HTMLDivElement>) => {
        const q = st.current, g = q.grab; if (!g) return; q.grab = null;
        const l = g.trail.filter(([t]) => e.timeStamp - t < 90), a = l[0], b = l[l.length - 1]; q.v = q.moved && a && b && b[0] > a[0] ? ((a[1] - b[1]) / (b[0] - a[0]) / pace()) * 1000 : 0;
        run(seat(q.x + clamp(q.v * 0.32, -FAR, FAR)));
    };
    const keys = (e: KeyboardEvent) => { const by = { ArrowRight: 1, ArrowLeft: -1, PageDown: 10, PageUp: -10 }[e.key]; if (by) { e.preventDefault(); step(by); } };

    if (!n) return null;
    const front = wrap(mid), view = Array.from({ length: 2 * SIDE + 1 }, (_, i) => mid - SIDE + i).filter((j) => loop || (j >= 0 && j < n));
    return <div className={s.ronda} role="group" aria-label={label} onKeyDown={keys}>
        <div ref={box} className={s.stage} onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={up}>
            {view.map((j) => { const q = items[wrap(j)], on = j === mid; return <button key={`${j}:${q.id}`} ref={(el) => { if (el) slots.current.set(j, el); else slots.current.delete(j); }} type="button" className={s.slot} aria-hidden={!on || undefined} tabIndex={on ? undefined : -1} aria-label={`Ver a ${name(q)}`} onClick={(e) => { if (st.current.moved && e.detail) return; if (on) onOpen(q); else run(seat(j)); }}>{card(q)}</button>; })}
        </div>
        <div className={s.pie}>
            <button type="button" className={s.go} aria-label="La anterior" disabled={!loop && front === 0} onClick={() => step(-1)}><Arrow back /></button>
            <div>{pie(items[front], front)}</div>
            <button type="button" className={s.go} aria-label="La siguiente" disabled={!loop && front === n - 1} onClick={() => step(1)}><Arrow /></button>
        </div>
    </div>;
}
