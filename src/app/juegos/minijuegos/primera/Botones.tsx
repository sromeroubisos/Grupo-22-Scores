/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import type { Sport } from '@/features/primera/data/model';
import { AYUDAS, type Ayuda, type Boton } from './ayudas';
import b from './botones.module.css';

export type Device = 'keys' | 'pad' | 'touch';
const TECLA: Record<Exclude<Device, 'touch'>, Record<Boton, string[]>> = {
    keys: { stick: ['WASD'], run: ['Shift'], lados: ['Q', 'E'], a: ['J'], b: ['K'], c: ['L'], x2: ['I'], x3: ['O'], opciones: ['J', 'K', 'L'] },
    pad: { stick: ['Stick'], run: ['RT'], lados: ['LB', 'RB'], a: ['A'], b: ['X'], c: ['Y'], x2: ['B'], x3: ['LT'], opciones: ['A', 'X', 'Y'] },
};
/** El botón tal como se ve en el partido: un círculo en el celular, la tecla en la computadora. */
function Tecla({ id, device }: { id: Boton; device: Device }) {
    if (device !== 'touch') return <span className={b.keys}>{TECLA[device][id].map((q) => <kbd key={q}>{q}</kbd>)}</span>;
    return <span className={b.dot} data-k={id} aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        {id === 'stick' || id === 'run' ? <><circle cx="12" cy="12" r="4" fill="currentColor" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></> : id === 'lados' ? <path d="M9 7l-5 5 5 5M15 7l5 5-5 5" /> : id === 'opciones' ? <path d="M4 6h16M4 12h16M4 18h16" /> : <circle cx="12" cy="12" r="5" fill="currentColor" stroke="none" />}
    </svg></span>;
}
export function Filas({ ayuda, device }: { ayuda: Ayuda; device: Device }) {
    return <ul className={b.rows}>{ayuda.rows.map(([id, name, text], i) => <li key={i}><Tecla id={id} device={device} /><div><strong>{name}</strong><span>{text}</span></div></li>)}</ul>;
}
export const aparato = (): Device => (matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys');

/** Todas las situaciones, para consultar desde el tutorial. */
export function TodosLosBotones({ sport }: { sport: Sport }) {
    const [device] = useState(aparato);
    return <div className={b.all}>{AYUDAS[sport].map((a) => <section key={a.id}><h3>{a.title}</h3><p>{a.what}</p><Filas ayuda={a} device={device} /></section>)}</div>;
}
