/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { Sheet } from './menu';
import { cortes, olvidar, type Marca } from './cierre';
import s from './game.module.css';
import k from './menu.module.css';

/* Las veces que el juego se cerró solo en este dispositivo y qué estaba pasando. Se puede copiar para mandarlo. */

const dos = (n: number) => String(n).padStart(2, '0');
const cuando = (t: number) => { const d = new Date(t); return `${dos(d.getDate())}/${dos(d.getMonth() + 1)} ${dos(d.getHours())}:${dos(d.getMinutes())}`; };
const datos = (q: Marca) => [`Abierto ${Math.max(1, Math.round((q.hora - q.abrio) / 60000))} min`, ...(q.fase ? [q.fase] : []), ...(q.partido ? [`Partido al ${q.partido.min}%`, `Calidad ${q.partido.calidad}`, `${q.partido.fps} cuadros`] : []), ...(q.mb ? [`${q.mb} MB`] : []), ...(q.cortes3d ? [`3D perdido: ${q.cortes3d}`] : []), ...(q.salio === 'version' ? ['Se recargó por una versión nueva'] : [])];

export default function Registro() {
    const [l, setL] = useState(cortes), [open, setOpen] = useState(false), [dicho, setDicho] = useState<string | null>(null); if (!l.length) return null;
    const copiar = async () => { try { await navigator.clipboard.writeText([navigator.userAgent, `${screen.width}x${screen.height} @${devicePixelRatio}`, ...l.map((q) => [cuando(q.hora), q.deporte, q.donde, ...datos(q), q.error ?? ''].filter(Boolean).join(' | '))].join('\n')); setDicho('Copiado.'); } catch { setDicho('No se pudo copiar. Sacale una captura.'); } };
    return <><button type="button" className={s.alt} onClick={() => setOpen(true)}>{l.length === 1 ? 'El juego se cerró solo 1 vez' : `El juego se cerró solo ${l.length} veces`}</button>
        {open && <Sheet title="Cuando se cerró solo" onClose={() => setOpen(false)}><div className={s.stack}>
            <p className={s.note}>Queda en este dispositivo. Copialo y mandalo para que lo podamos arreglar.</p>
            <ul className={k.cierres}>{l.map((q) => <li key={q.hora}><strong>{cuando(q.hora)}</strong><small>{datos(q).map((t, i) => <span key={i}>{t}</span>)}</small>{q.error && <small translate="no">{q.error}</small>}</li>)}</ul>
            {dicho && <p role="status">{dicho}</p>}
            <button type="button" className={s.go} onClick={() => void copiar()}>Copiar</button>
            <button type="button" className={s.alt} onClick={() => { olvidar(); setL([]); setOpen(false); }}>Borrar el registro</button>
        </div></Sheet>}</>;
}
