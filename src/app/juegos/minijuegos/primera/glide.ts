import { useEffect, useLayoutEffect, useRef, type PointerEvent, type RefObject } from 'react';
import { SIDEWAYS } from './ui';

/* La ventana sube desde abajo y se va por el mismo lado. Es un resorte y no una animación fija: se la puede agarrar
   a mitad de camino, sigue el dedo y conserva la velocidad con la que se la suelta. */

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** La altura del toque según cómo se ve el juego: en el celular parado está girado. */
const heightOf = (e: PointerEvent) => (matchMedia(SIDEWAYS).matches ? innerWidth - e.clientX : e.clientY);
/** Pasado el borde cede cada vez menos, en vez de frenar en seco. */
const rubber = (over: number, size: number) => (over * size * 0.55) / (size + 0.55 * Math.abs(over));
/** Dónde terminaría si siguiera con el envión, en px. */
const throwTo = (v: number) => (v / 1000) * (0.998 / 0.002);

/** `onGone` se llama cuando la ventana terminó de irse. */
export function useGlide(box: RefObject<HTMLDivElement | null>, onGone: () => void) {
    const st = useRef({ y: 0, v: 0, to: 0, damp: 1, raf: 0, last: 0, leaving: false, grab: null as null | { from: number; y: number; trail: [number, number][] } }), gone = useRef(onGone);
    useEffect(() => { gone.current = onGone; });
    /** Lo que hay que bajarla para que no se vea. */
    const span = () => { const el = box.current!, veil = el.parentElement!; return veil.clientHeight - el.offsetTop; };
    const paint = () => { const el = box.current; if (!el) return; const q = st.current; el.style.transform = q.y ? `translateY(${q.y}px)` : ''; el.parentElement!.style.setProperty('--shade', String(Math.min(1, Math.max(0, 1 - q.y / span())))); };
    const run = (to: number, damp = 1) => {
        const q = st.current; q.to = to; q.damp = damp; cancelAnimationFrame(q.raf); q.last = performance.now();
        const tick = (now: number) => {
            let dt = Math.min(0.12, Math.max(0, (now - q.last) / 1000)); q.last = now; const w = (2 * Math.PI) / 0.32;
            for (; dt > 0; dt -= 0.004) { const h = Math.min(dt, 0.004); q.v += (-w * w * (q.y - q.to) - 2 * q.damp * w * q.v) * h; q.y += q.v * h; }
            if (q.leaving && q.y > q.to * 0.94) { q.y = q.to; q.v = 0; paint(); q.leaving = false; gone.current(); return; }
            if (Math.abs(q.y - q.to) < 0.4 && Math.abs(q.v) < 8) { q.y = q.to; q.v = 0; paint(); return; }
            paint(); q.raf = requestAnimationFrame(tick);
        };
        q.raf = requestAnimationFrame(tick);
    };
    const leave = () => { if (still()) { gone.current(); return; } st.current.leaving = true; run(span()); };
    useLayoutEffect(() => {
        const q = st.current; if (!still()) { q.y = span(); q.v = 0; paint(); run(0); }
        return () => cancelAnimationFrame(q.raf);
        // Solo al abrirse: después la mueven el dedo y `leave`.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    const end = (e: PointerEvent) => {
        const q = st.current, g = q.grab; if (!g) return; q.grab = null;
        const now = e.timeStamp, l = g.trail.filter(([t]) => now - t < 90), a = l[0], b = l[l.length - 1]; q.v = a && b && b[0] > a[0] ? ((b[1] - a[1]) / (b[0] - a[0])) * 1000 : 0;
        if (e.type !== 'pointercancel' && q.y > 0 && q.y + throwTo(q.v) > span() / 2) { if (still()) gone.current(); else { q.leaving = true; run(span()); } } else if (still()) { q.y = 0; q.v = 0; paint(); } else run(0, Math.abs(q.v) > 300 ? 0.8 : 1);
    };
    /** Para la barra de arriba de la ventana. */
    const drag = {
        onPointerDown: (e: PointerEvent<HTMLElement>) => { if (e.button || (e.target as HTMLElement).closest('button')) return; const q = st.current; cancelAnimationFrame(q.raf); q.leaving = false; e.currentTarget.setPointerCapture(e.pointerId); const at = heightOf(e); q.grab = { from: at, y: q.y, trail: [[e.timeStamp, at]] }; },
        onPointerMove: (e: PointerEvent<HTMLElement>) => { const q = st.current, g = q.grab; if (!g) return; const at = heightOf(e), y = g.y + at - g.from; g.trail.push([e.timeStamp, at]); if (g.trail.length > 12) g.trail.shift(); q.y = y < 0 ? rubber(y, span()) : y; paint(); },
        onPointerUp: end, onPointerCancel: end,
    };
    return { drag, leave };
}
