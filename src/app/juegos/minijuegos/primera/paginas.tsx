/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import n from './inferiores.module.css';

/**
 * Una lista larga, de a páginas y sin correr la pantalla: entran los que entran, con renglones de `min` por `alto` como mínimo, y más grandes si sobra pantalla.
 * `que` dice qué lista es: al cambiar, se vuelve a la primera página.
 */
export function usePaginas<T>(l: T[], que: string, min: number, alto: number, gap = 5) {
    const ref = useRef<HTMLUListElement>(null), [at, setAt] = useState({ que, i: 0 }), [cabe, setCabe] = useState({ c: 2, r: 4 });
    useLayoutEffect(() => {
        const el = ref.current; if (!el) return;
        const fit = () => { const big = el.clientWidth > 760 && el.clientHeight > 420, w = big ? min * 1.75 : min, h = big ? alto * 1.45 : alto, c = Math.max(1, Math.floor((el.clientWidth + gap) / (w + gap))), r = Math.max(1, Math.floor((el.clientHeight + gap) / (h + gap))); setCabe((q) => (q.c === c && q.r === r ? q : { c, r })); };
        const ro = new ResizeObserver(fit); ro.observe(el); fit(); return () => ro.disconnect();
    });
    const per = cabe.c * cabe.r, total = Math.max(1, Math.ceil(l.length / per)), i = at.que === que ? Math.min(at.i, total - 1) : 0, go = (k: number) => setAt({ que, i: k });
    const style: CSSProperties = { gap, gridTemplateColumns: `repeat(${cabe.c}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${cabe.r}, minmax(0, 1fr))` };
    const pager: ReactNode = total > 1 ? <div className={n.pager} role="group" aria-label="Páginas">
        <button type="button" aria-label="Anterior" disabled={i === 0} onClick={() => go(i - 1)}><Flecha /></button><span role="status">{i + 1}/{total}</span>
        <button type="button" aria-label="Siguiente" disabled={i === total - 1} onClick={() => go(i + 1)}><Flecha right /></button></div> : null;
    return [ref, style, l.slice(i * per, (i + 1) * per), pager] as const;
}
/** Una lista ya dibujada, de a páginas. `head`: lo que va arriba, con las flechas al lado; sin eso, las flechas van abajo. `alta`: ocupa lo que queda de la pantalla. */
export function Hojas({ items, que, min, alto, head, alta, className = '', label }: { items: ReactNode[]; que: string; min: number; alto: number; head?: ReactNode; alta?: boolean; className?: string; label?: string }) {
    const [ref, style, ver, pager] = usePaginas(items, que, min, alto, 8), l = <ul ref={ref} className={`${className} ${n.hojas} ${alta ? n.alta : ''}`} style={style} aria-label={label}>{ver}</ul>;
    return head ? <><div className={n.cabeza}>{head}{pager}</div>{l}</> : <>{l}{pager && <div className={n.pie}>{pager}</div>}</>;
}
const Flecha = ({ right }: { right?: boolean }) => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={right ? 'm9 5 7 7-7 7' : 'm15 5-7 7 7 7'} /></svg>;
