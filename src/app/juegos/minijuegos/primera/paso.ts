import { useLayoutEffect, useRef, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { anotar } from './cierre';
import './paso.css';

/* Cómo se pasa de una pantalla a otra. Adelante entra por la derecha y al volver, por la izquierda; las secciones de un
   club se mueven para el lado en que están en la columna. Nada traba los toques, y con movimiento reducido solo se funde. */

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/* En Safari, y en todo navegador del iPhone y el iPad, no se usa el barrido con foto de las dos pantallas. Hay cierres de la
   pestaña reportados al mirar las animaciones mientras dura (github.com/facebook/react/issues/35336), y las dos fotos, a la
   resolución entera, piden memoria justo cuando se arma el partido: el teléfono cierra la página sin avisar. */
const safari = () => /^Apple/.test(navigator.vendor);
type Band = (q: { n: number; back: boolean }) => void;
let last = 0, pending = false, calm: Promise<unknown> = Promise.resolve(), band: Band = () => { /* todavía no hay franja */ };
/** El que dibuja la franja de colores que va con el borde del barrido. */
export const onBand = (f: Band) => { band = f; };
/** Se cumple cuando no hay ningún barrido en curso: lo pesado (armar una camiseta en 3D) espera a que termine de pasar. */
export const quieto = async () => { for (let was; was !== calm;) { was = calm; await calm; } };
/** Cambia de pantalla con el barrido. Si el navegador no lo sabe hacer, cambia igual. Un segundo toque apurado no cuenta. */
export function pasar(change: () => void, back = false) {
    if (pending) return;
    const root = document.documentElement, n = ++last;
    if (typeof document.startViewTransition !== 'function' || still() || document.hidden) { change(); return; }
    if (safari()) {
        // Después del toque y antes de dibujar, como con el barrido: el cambio nunca corre en medio de otro.
        pending = true; anotar({ fase: 'Cambiando de pantalla' });
        calm = new Promise<void>((ok) => queueMicrotask(() => {
            const fin = () => { if (n === last) anotar({ fase: undefined }); ok(); };
            pending = false; try { flushSync(change); } catch (e) { fin(); throw e; }
            const el = document.querySelector('main[data-sport]'); if (!el) { fin(); return; }
            mover(el, `translateX(${back ? -42 : 42}px)`).finished.then(fin, fin);
        }));
        return;
    }
    // La pantalla nueva ya entra con el barrido: lo que tenga de entrada propia se da por hecho. Un partido trae la suya.
    const settle = () => { for (const a of document.querySelector('main[data-sport]')?.getAnimations({ subtree: true }) ?? []) if (a.effect?.getComputedTiming().endTime !== Infinity && !(a.effect as KeyframeEffect).target?.closest('[data-franja], [data-phase]')) a.finish(); };
    pending = true; root.dataset.paso = back ? 'vuelve' : 'entra';
    const t = document.startViewTransition(() => { pending = false; flushSync(() => { change(); band({ n, back }); }); settle(); }), quiet = () => { /* la cortó otro paso: la pantalla ya cambió */ };
    // Si el navegador está ocupado y no arranca, se cambia sin barrido: nunca queda esperando.
    setTimeout(() => { if (pending && n === last) t.skipTransition(); }, 300);
    t.ready.catch(quiet); t.updateCallbackDone.catch(quiet);
    calm = t.finished.catch(quiet).then(() => { if (n === last) delete root.dataset.paso; });
}

const EASE = 'cubic-bezier(.22, .8, .3, 1)';
const mover = (q: Element, from: string) => q.animate([{ opacity: 0, transform: still() ? 'none' : from }, { opacity: 1, transform: 'none' }], { duration: still() ? 140 : 280, easing: EASE });
/** La columna de secciones: la marca se desliza hasta la elegida y el contenido entra desde ese lado. */
export function useSecciones(nav: RefObject<HTMLElement | null>, at: number, count: number) {
    const was = useRef(at);
    useLayoutEffect(() => {
        const el = nav.current; if (!el) return;
        const put = () => { const b = el.querySelector<HTMLElement>('[aria-current]'); if (b) for (const [k, v] of [['x', b.offsetLeft], ['y', b.offsetTop], ['w', b.offsetWidth], ['h', b.offsetHeight]] as const) el.style.setProperty(`--m${k}`, `${v}px`); };
        put(); const o = new ResizeObserver(put); o.observe(el);
        if (was.current !== at && el.nextElementSibling) mover(el.nextElementSibling, `translateY(${at < was.current ? -34 : 34}px)`);
        was.current = at; return () => o.disconnect();
    }, [nav, at, count]);
}
/** Las partes de una sección: entra lo que está debajo de las pastillas, desde el lado de la que elegiste. */
export function usePartes(box: RefObject<HTMLElement | null>, at: number) {
    const was = useRef(at);
    useLayoutEffect(() => {
        const old = was.current; was.current = at;
        // La parte nueva se ve desde arriba.
        if (old !== at) box.current?.scrollTo(0, 0);
        if (box.current && old !== at) for (const q of box.current.children) if (q.tagName !== 'NAV') mover(q, `translateX(${at < old ? -42 : 42}px)`);
    }, [box, at]);
}
