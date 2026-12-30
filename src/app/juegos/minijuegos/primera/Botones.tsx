/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import type { Sport } from '@/features/primera/data/model';
import { nombreDe, rotulo, type Situacion } from '@/features/primera/match/mando';
import { AYUDAS, type Ayuda, type Boton } from './ayudas';
import { enUso, laMarca } from './joystick';
import { Kbd } from './Kbd';
import { alDia } from './teclas';
import b from './botones.module.css';

export type Device = 'keys' | 'pad' | 'touch';
/** Con las teclas de fábrica; en la pantalla van las que la persona eligió. */
const TECLA: Record<Boton, string[]> = {
    stick: ['WASD'], run: ['Shift'], lados: ['Q', 'E'], a: ['J'], b: ['K'], c: ['L'], x2: ['I'], x3: ['O'], opciones: ['J', 'K', 'L'], rastron: ['K'], globo: ['K'], rs: ['L', 'O'],
};
/** A qué momento del partido corresponde cada explicación: con el joystick, el mismo botón cambia de trabajo. */
const EN: Record<string, Situacion> = { ataque: 'ataque', patada: 'ataque', defensa: 'defensa', ruck: 'ruck', salida: 'salida', pesca: 'pesca', scrum: 'uno', line: 'saque', penal: 'opciones', palos: 'patear', saque: 'patear', maul: 'maul' };
function enMando(sport: Sport, ayuda: string, id: Boton): string[] {
    const m = laMarca(), en = sport === 'rugby' ? EN[ayuda] : 'bocha', r = (...l: string[]) => l.map((q) => rotulo(q, m));
    if (id === 'stick') return ['Stick']; if (id === 'rs') return ['RS']; if (id === 'run') return r('RT'); if (id === 'lados') return r('LB', 'RB');
    if (id === 'opciones') return ayuda === 'line' ? r('A', 'B', 'Y') : r('A', 'X', 'Y');
    return [id === 'rastron' || id === 'globo' ? nombreDe(en, 'b', m, id) : nombreDe(en, id, m)];
}
/** El botón tal como se ve en el partido: un círculo en el celular, la tecla en la computadora. */
function Tecla({ id, device, sport, ayuda }: { id: Boton; device: Device; sport: Sport; ayuda: string }) {
    if (device !== 'touch') return <span className={b.keys}>{(device === 'pad' ? enMando(sport, ayuda, id) : TECLA[id].map((x) => alDia(x, sport))).map((q) => <Kbd key={q}>{q}</Kbd>)}</span>;
    return <span className={b.dot} data-k={id} aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        {id === 'stick' || id === 'run' ? <><circle cx="12" cy="12" r="4" fill="currentColor" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></> : id === 'lados' ? <path d="M9 7l-5 5 5 5M15 7l5 5-5 5" /> : id === 'opciones' ? <path d="M4 6h16M4 12h16M4 18h16" /> : <circle cx="12" cy="12" r="5" fill="currentColor" stroke="none" />}
    </svg></span>;
}
/** Las jugadas de los backs se llaman con un botón de verdad: en la pantalla del celular no están. */
export function Filas({ ayuda, device, sport }: { ayuda: Ayuda; device: Device; sport: Sport }) {
    return <ul className={b.rows}>{((device === 'pad' && ayuda.pad) || ayuda.rows).filter((q) => device !== 'touch' || q[1] !== 'Jugada').map(([id, name, text], i) => <li key={i}><Tecla id={id} device={device} sport={sport} ayuda={ayuda.id} /><div><strong>{name}</strong><span>{text}</span></div></li>)}</ul>;
}
export const aparato = (): Device => (enUso() ? 'pad' : matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys');

/** Todas las situaciones, para consultar desde el tutorial. */
export function TodosLosBotones({ sport }: { sport: Sport }) {
    const [device] = useState(aparato);
    return <div className={b.all}>{AYUDAS[sport].map((a) => <section key={a.id}><h3>{a.title}</h3><p>{a.what}</p><Filas ayuda={a} device={device} sport={sport} /></section>)}</div>;
}
