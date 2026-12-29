/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useRef, useState, type KeyboardEvent, type PointerEvent as RPE } from 'react';
import type { Dibujada } from '@/features/primera/data/model';
import { CAJA, MAX_NOMBRE, MAX_PASES, nueva, QUIENES, sana, suma, type IdPropia, type Punto } from '@/features/primera/match/dibujadas';
import { caja, punto } from './Acomodar';
import { Confirm, Sheet } from './menu';
import s from './game.module.css';
import d from './dibujar.module.css';

/** Lo que se ve de la cancha, en metros: desde dónde y cuánto. La pelota está en el cero y se ataca para arriba. */
const X0 = -8, Y0 = -16, ANCHO = 40, ALTO = 30;
const entre = (v: number, [a, b]: readonly [number, number]) => Math.min(b, Math.max(a, v)), medio = (v: number) => Math.round(v * 2) / 2;
type Asa = { k: number; de: boolean };
const en = (q: Dibujada, k: number, t: number): Punto => [q.de[k][0] + (q.a[k][0] - q.de[k][0]) * t, q.de[k][1] + (-q.a[k][1] - q.de[k][1]) * t];

/** El dibujo solo, sin nada para tocar: la muestra chica de la lista. */
export function Trazo({ q }: { q: Dibujada }) {
    const pases = q.pases.map((k, i) => ({ k, de: i ? en(q, q.pases[i - 1], i / q.pases.length) : ([0, 0.8] as Punto), a: en(q, k, i ? i / q.pases.length : 0) }));
    return <>
        <path d={`M${X0} 0H${X0 + ANCHO}`} className={d.raya} /><path d="M-3.500 -2.500h.01M4 -2.500h.01M10 -2.500h.01M16 -2.500h.01M22 -2.500h.01M28 -2.500h.01" className={d.rival} />
        {QUIENES.map((n, k) => { const [x0, b0] = q.de[k], [x1, f1] = q.a[k], D = Math.hypot(x1 - x0, -f1 - b0) || 1, ux = (x1 - x0) / D, uy = (-f1 - b0) / D; return <path key={n} d={`M${x0} ${b0}L${x1} ${-f1}M${x1 - ux * 1.5 - uy * 1.1} ${-f1 - uy * 1.5 + ux * 1.1}L${x1} ${-f1}L${x1 - ux * 1.5 + uy * 1.1} ${-f1 - uy * 1.5 - ux * 1.1}`} className={d.carrera} data-sin={!q.pases.includes(k) || undefined} />; })}
        {pases.map((p, i) => <path key={i} d={`M${p.de[0]} ${p.de[1]}L${p.a[0]} ${p.a[1]}`} className={d.pase} />)}
        <ellipse cx="0" cy="0" rx="1.3" ry=".9" className={d.pelota} />
    </>;
}

/** Dibujar una jugada: se arrastra dónde se para cada uno y hasta dónde corre, y se los toca en el orden en que la reciben. */
export default function Dibujar({ de, id, n, onSave, onDelete, onClose }: { /** La que se corrige. Sin ella, una nueva. */ de?: Dibujada; id: IdPropia; /** Cómo se llama si no le ponen nombre. */ n: string; onSave: (q: Dibujada) => void; onDelete?: () => void; onClose: () => void }) {
    const [q, setQ] = useState<Dibujada>(() => de ?? nueva(id, '')), [borra, setBorra] = useState(false), svg = useRef<SVGSVGElement>(null), lleva = useRef<{ id: number; asa: Asa; x: number; y: number; movio: boolean } | null>(null);
    const mover = ({ k, de: base }: Asa, x: number, y: number) => setQ((p) => { const c = base ? CAJA.de : CAJA.a, v: Punto = [medio(entre(x, c.z)), medio(entre(base ? y : -y, c.x))], l = base ? 'de' : 'a'; return { ...p, [l]: p[l].map((w, i) => (i === k ? v : w)) }; });
    const pasa = (k: number) => setQ((p) => suma(p, k));
    const asa = (a: Asa) => ({
        role: 'button', tabIndex: 0,
        onPointerDown: (e: RPE) => { e.preventDefault(); if (lleva.current) return; const p = punto(e); lleva.current = { id: e.pointerId, asa: a, x: p.x, y: p.y, movio: false }; e.currentTarget.setPointerCapture(e.pointerId); },
        onPointerMove: (e: RPE) => {
            const w = lleva.current; if (!w || w.id !== e.pointerId) return; const p = punto(e), r = caja(svg.current!);
            if (!w.movio && Math.hypot(p.x - w.x, p.y - w.y) < 7) return;
            w.movio = true; mover(a, X0 + ((p.x - r.x) / r.w) * ANCHO, Y0 + ((p.y - r.y) / r.h) * ALTO);
        },
        onPointerUp: (e: RPE) => { const w = lleva.current; if (!w || w.id !== e.pointerId) return; lleva.current = null; if (!w.movio && a.de) pasa(a.k); },
        onPointerCancel: () => { lleva.current = null; },
        onKeyDown: (e: KeyboardEvent) => {
            const go = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, Punto>)[e.key];
            if (go) { e.preventDefault(); const [x, y] = a.de ? q.de[a.k] : [q.a[a.k][0], -q.a[a.k][1]]; mover(a, x + go[0], y + go[1]); } else if (a.de && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pasa(a.k); }
        },
    });
    const falta = q.pases.length < 2, lista = sana({ ...q, n: q.n.trim() || n });
    return <Sheet wide title={de ? 'Cambiar la jugada' : 'Dibujar una jugada'} onClose={onClose}><div className={d.todo}>
        <svg ref={svg} viewBox={`${X0} ${Y0} ${ANCHO} ${ALTO}`} className={d.cancha} role="group" aria-label="La cancha, con los tres backs">
            <Trazo q={q} />
            {QUIENES.map((num, k) => <g key={`a${num}`} {...asa({ k, de: false })} aria-label={`Hasta dónde corre el ${num}`}><circle cx={q.a[k][0]} cy={-q.a[k][1]} r="2.6" fill="transparent" /><circle cx={q.a[k][0]} cy={-q.a[k][1]} r=".9" className={d.punta} /></g>)}
            {QUIENES.map((num, k) => <g key={num} {...asa({ k, de: true })} aria-label={`Dónde arranca el ${num}`}><circle cx={q.de[k][0]} cy={q.de[k][1]} r="2.7" fill="transparent" /><circle cx={q.de[k][0]} cy={q.de[k][1]} r="1.9" className={d.uno} /><text x={q.de[k][0]} y={q.de[k][1] + 0.75} className={d.num}>{num}</text></g>)}
        </svg>
        <div className={d.lado}>
            <label><span>Nombre</span><input value={q.n} maxLength={MAX_NOMBRE} placeholder={n} onChange={(e) => setQ({ ...q, n: e.target.value })} /></label>
            <p className={s.note}>Arrastrá a cada uno y la punta de su flecha. Tocalos en el orden en que la reciben.</p>
            <p className={d.orden} aria-live="polite" translate="no">{['9', ...q.pases.map((k) => QUIENES[k])].join(' → ')}</p>
            <div className={d.botones}><button type="button" className={s.alt} disabled={!q.pases.length} onClick={() => setQ({ ...q, pases: q.pases.slice(0, -1) })}>Sacar un pase</button>{onDelete && <button type="button" className={s.alt} onClick={() => setBorra(true)}>Borrar</button>}</div>
            <button type="button" className={s.go} disabled={!lista} onClick={() => lista && onSave(lista)}>{falta ? 'Falta otro pase' : 'Guardar'}</button>
            {q.pases.length >= MAX_PASES && <p className={s.note}>Hasta cuatro pases.</p>}
        </div>
        {borra && <Confirm danger title="Borrar la jugada" text="Deja de salir en tus partidos." yes="Borrar" onClose={() => setBorra(false)} onYes={() => onDelete!()} />}
    </div></Sheet>;
}
