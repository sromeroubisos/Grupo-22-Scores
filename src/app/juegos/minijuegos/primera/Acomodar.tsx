/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useRef, useState, type CSSProperties, type PointerEvent as RPE } from 'react';
import type { Sport } from '@/features/primera/data/model';
import { adentro, CHICO, correr, corridoDe, DE_FABRICA, GRANDE, lugarDe, tocada, type Corrido, type Mano } from './mano';
import { SIDEWAYS } from './ui';
import type { PassId } from './video';
import s from './match.module.css';
import t from './acomodar.module.css';

type Uno = [k: string, clase: string, rotulo: string];
const PASES: Uno[] = [['pl', 'pl', 'Pase'], ['pr', 'pr', 'Pase']];
/** Los momentos en que los botones se reparten distinto, con los que aparecen en cada uno. */
export const MOMENTOS: Record<Sport, { grip: string; nombre: string; pases?: boolean; btn: Uno[] }[]> = {
    rugby: [
        { grip: 'pases', nombre: 'Con la pelota', pases: true, btn: [['c', 'kc', 'Finta'], ['b', 'kb', 'Patear'], ['x3', 'ke', 'Choque'], ['x2', 'kd', 'Drop']] },
        { grip: 'defensa', nombre: 'Defendiendo', btn: [['a', 'ka', 'Cambiar'], ['b', 'kb', 'Tackle'], ['c', 'kc', 'Presionar']] },
        { grip: 'mio', nombre: 'En tu ruck', pases: true, btn: [['a', 'ka', 'Sumar gente'], ['c', 'kc', 'Entrar con ella'], ['x3', 'ke', 'Jugada'], ['x2', 'kd', 'Drop']] },
        { grip: 'pesca', nombre: 'En el ruck rival', btn: [['a', 'ka', 'Sumar gente'], ['b', 'kb', 'Pescar']] },
        { grip: 'uno', nombre: 'Un solo botón', btn: [['b', 'kb', 'Patear']] },
    ],
    hockey: [
        { grip: 'bocha', nombre: 'Con la bocha', btn: [['a', 'ka', 'Pase'], ['b', 'kb', 'Tirar'], ['c', 'kc', 'Regate'], ['x2', 'kd', 'Arrastrada']] },
        { grip: 'defensa', nombre: 'Defendiendo', btn: [['a', 'ka', 'Cambiar'], ['b', 'kb', 'Quite'], ['c', 'kc', 'Presión']] },
        { grip: 'uno', nombre: 'Un solo botón', btn: [['b', 'kb', 'Tirar']] },
    ],
};
const girado = () => matchMedia(SIDEWAYS).matches;
/** Dónde está en el juego, no en el vidrio: con el celular parado, el juego va acostado. */
export const caja = (e: Element) => { const r = e.getBoundingClientRect(); return girado() ? { x: r.top, y: innerWidth - r.right, w: r.height, h: r.width } : { x: r.left, y: r.top, w: r.width, h: r.height }; };
export const punto = (e: { clientX: number; clientY: number }) => (girado() ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY });
/** La franja de arriba es del marcador y de la pausa. */
const ARRIBA = 62, BORDE = 4;
export const estiloDe = (m: Mano, grip: string, k: string): CSSProperties | undefined => { const [x, y, z] = corridoDe(m, grip, k); return x || y || z !== 1 ? ({ '--dx': x, '--dy': y, '--tam': z } as CSSProperties) : undefined; };
export const estiloStick = (m: Mano): CSSProperties | undefined => (m.stick[0] || m.stick[1] ? ({ '--dx': m.stick[0], '--dy': m.stick[1] } as CSSProperties) : undefined);

/** Los mismos botones del partido, para llevarlos con el dedo a donde quedan cómodos. */
export default function Acomodar({ sport, pass, pad, mano, onChange, onDone }: { sport: Sport; pass: PassId; pad: number; mano: Mano; onChange: (m: Mano) => void; onDone: () => void }) {
    const [i, setI] = useState(0), [sel, setSel] = useState<string>('stick'), [m, setM] = useState(mano);
    const root = useRef<HTMLDivElement>(null), drag = useRef<{ id: number; k: string; x: number; y: number; de: Mano; el: HTMLElement } | null>(null), last = useRef(m);
    const l = MOMENTOS[sport], q = l[i], uno = sport === 'rugby' && pass === 'stick';
    const btn: Uno[] = [...(q.pases ? (uno && q.grip === 'pases' ? [['a', 'ka', 'Pase'] as Uno] : uno ? [] : PASES) : []), ...q.btn];
    const poner = (n: Mano, guardar = true) => { last.current = n; setM(n); if (guardar) onChange(n); };
    const ir = (d: number) => { setI((i + d + l.length) % l.length); setSel('stick'); };
    const down = (k: string) => (e: RPE) => { e.preventDefault(); e.stopPropagation(); if (drag.current) return; setSel(k); drag.current = { id: e.pointerId, k, ...punto(e), de: last.current, el: e.currentTarget as HTMLElement }; e.currentTarget.setPointerCapture(e.pointerId); };
    const move = (e: RPE) => {
        const d = drag.current, r = root.current; if (!d || d.id !== e.pointerId || !r) return;
        const at = punto(e), W = r.clientWidth, H = r.clientHeight, sg = m.zurdo ? -1 : 1, dx = ((at.x - d.x) / W) * sg, dy = (at.y - d.y) / H;
        if (d.k === 'stick') poner({ ...d.de, stick: [d.de.stick[0] + dx, d.de.stick[1] + dy] }, false);
        else { const c = corridoDe(d.de, q.grip, d.k); poner(correr(d.de, q.grip, d.k, [c[0] + dx, c[1] + dy, c[2]]), false); }
    };
    /** Al soltarlo, si quedó afuera o abajo del cartel, vuelve a donde se pueda tocar. */
    const acotar = (k: string, el: HTMLElement) => {
        const r = root.current!, W = r.clientWidth, H = r.clientHeight, o = caja(r), c = caja(el), n = last.current, sg = n.zurdo ? -1 : 1;
        const [x0, x1] = k !== 'stick' ? [0, W] : n.zurdo ? [W / 2, W] : [0, W / 2];
        const b = { ...c, x: c.x - o.x, y: c.y - o.y }, [ax, ay] = adentro(b, { x0: x0 + BORDE, x1: x1 - BORDE, y0: ARRIBA, y1: H - BORDE }); let y = ay;
        const p = r.querySelector('[data-cartel]'), z = p && caja(p);
        if (z) { const zx = z.x - o.x, zy = z.y - o.y; if (b.x + ax < zx + z.w && b.x + ax + b.w > zx && b.y + y < zy + z.h) y = Math.min(H - BORDE - b.h, zy + z.h + BORDE) - b.y; }
        if (k === 'stick') poner({ ...n, stick: [n.stick[0] + (ax / W) * sg, n.stick[1] + y / H] });
        else { const v = corridoDe(n, q.grip, k); poner(ax || y ? correr(n, q.grip, k, [v[0] + (ax / W) * sg, v[1] + y / H, v[2]]) : n); }
    };
    const up = (e: RPE) => { const d = drag.current; if (!d || d.id !== e.pointerId) return; drag.current = null; if (last.current !== d.de) acotar(d.k, d.el); };
    const agrandar = (d: number) => {
        const v = corridoDe(last.current, q.grip, sel), n: Corrido = [v[0], v[1], Math.round((v[2] + d) * 10) / 10]; poner(correr(last.current, q.grip, sel, n));
        const el = root.current?.querySelector<HTMLElement>(`[data-m="${sel}"]`); if (el) requestAnimationFrame(() => { if (el.isConnected) acotar(sel, el); });
    };
    const tam = sel === 'stick' ? 1 : corridoDe(m, q.grip, sel)[2], mueve = (k: string) => ({ 'data-m': k, 'data-sel': sel === k || undefined, onPointerDown: down(k), onPointerMove: move, onPointerUp: up, onPointerCancel: up });
    return <div ref={root} className={t.todo} data-panel data-zurdo={m.zurdo || undefined} role="dialog" aria-modal="true" aria-label="Acomodar los botones" onContextMenu={(e) => e.preventDefault()}>
        <div className={t.cartel} data-cartel>
            <strong>Arrastrá cada botón a donde te quede cómodo</strong>
            <div className={t.fila}><button type="button" aria-label="Momento anterior" onClick={() => ir(-1)}>‹</button><b aria-live="polite">{q.nombre}</b><button type="button" aria-label="Momento siguiente" onClick={() => ir(1)}>›</button></div>
            <div className={t.fila}><button type="button" aria-label="Achicar el botón" disabled={sel === 'stick' || tam <= CHICO} onClick={() => agrandar(-0.1)}>−</button><span>{sel === 'stick' ? 'Tocá un botón para cambiarle el tamaño' : `Tamaño ${Math.round(tam * 100)}%`}</span><button type="button" aria-label="Agrandar el botón" disabled={sel === 'stick' || tam >= GRANDE} onClick={() => agrandar(0.1)}>+</button></div>
            <div className={t.fila}><button type="button" aria-pressed={m.zurdo} onClick={() => poner({ ...m, zurdo: !m.zurdo })}>Zurdo</button><button type="button" disabled={!tocada(m)} onClick={() => { setSel('stick'); poner(DE_FABRICA); }}>Como venía</button><button type="button" className={t.listo} onClick={onDone}>Listo</button></div>
        </div>
        <span className={`${s.base} ${t.mueve}`} data-on="true" style={estiloStick(m)} {...mueve('stick')}><i /></span>
        <div className={s.btns} data-sport={sport} data-grip={q.grip} data-pass={q.pases ? pass : undefined} data-zurdo={m.zurdo || undefined} style={{ '--pad': pad } as CSSProperties}>
            {btn.map(([k, clase, rotulo]) => <button key={k} type="button" className={`${s[k === 'pl' || k === 'pr' ? lugarDe(k, m.zurdo) : clase]} ${t.mueve}`} style={estiloDe(m, q.grip, k)} {...mueve(k)}>
                {(k === 'pl' || k === 'pr') && <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" style={{ transform: k === 'pl' ? 'rotate(180deg)' : undefined }}><path d="M3 12h15M12 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /></svg>}{rotulo}</button>)}
        </div>
    </div>;
}
