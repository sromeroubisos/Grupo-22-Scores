/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useEffect, useRef, useState } from 'react';
import type { Sport } from '@/features/primera/data/model';
import { MANDO, nombreDe, rotulo, type Situacion } from '@/features/primera/match/mando';
import { apretados, configurar, elMando, laMarca } from './joystick';
import { Sheet } from './menu';
import { Kbd } from './Kbd';
import { Radio } from './ui';
import q from './probar.module.css';

/** Dónde va cada botón en el dibujo, con su número estándar. */
const CARA: [i: number, x: number, y: number][] = [[0, 318, 128], [1, 344, 102], [2, 292, 102], [3, 318, 76]], CRUZ: [i: number, d: string][] = [[12, 'M136 134h20v17l-10 9-10-9z'], [13, 'M136 186h20v-17l-10-9-10 9z'], [14, 'M120 150h17l9 10-9 10h-17z'], [15, 'M172 150h-17l-9 10 9 10h17z']];
const XBOX = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Select', 'Start'];
type Que = [string, string?];
const DICE: Partial<Record<Situacion, Partial<Record<number, Que>>>> = {
    ataque: { 0: ['Patada al aire'], 1: ['Drop'], 2: ['Globo'], 3: ['Rastrón'], 4: ['Pase a la izquierda'], 5: ['Pase a la derecha'], 7: ['Correr'] },
    defensa: { 0: ['Tackle'], 2: ['Subir la línea'], 4: ['Cambiar de jugador'], 5: ['Cambiar de jugador'], 6: ['Cambiar de jugador'], 7: ['Correr'] },
    bocha: { 0: ['Primer botón de la jugada'], 1: ['Cuarto botón de la jugada'], 2: ['Segundo botón de la jugada'], 3: ['Tercer botón de la jugada'], 7: ['Correr'] },
};
/** El joystick dibujado: se prende lo que se aprieta y dice qué hace en la cancha. Mientras está abierto, los botones no mueven el menú. */
export default function ProbarJoystick({ sport, onClose }: { sport: Sport; onClose: () => void }) {
    const [en, setEn] = useState<Situacion>(sport === 'rugby' ? 'ataque' : 'bocha'), [v, setV] = useState<{ on: number[]; ejes: number[]; ultimo: number | null } | null>(null), cerrar = useRef(onClose);
    useEffect(() => { cerrar.current = onClose; });
    useEffect(() => {
        configurar(true); let raf = 0, antes = '', ultimo: number | null = null, desde = 0;
        const loop = (t: number) => {
            raf = requestAnimationFrame(loop); const g = elMando(); if (!g) { if (antes !== 'no') { antes = 'no'; setV(null); } return; }
            const on = [...apretados(g, false)], ejes = [0, 1, 2, 3].map((i) => Math.round((g.axes[i] ?? 0) * 10) / 10); if (on.length) ultimo = on[on.length - 1];
            // Con el joystick en la mano se sale manteniendo Start.
            if (on.includes(9)) { desde ||= t; if (t - desde > 900) { cerrar.current(); return; } } else desde = 0;
            const s = JSON.stringify([on, ejes]); if (s !== antes) { antes = s; setV({ on, ejes, ultimo }); }
        };
        raf = requestAnimationFrame(loop); return () => { cancelAnimationFrame(raf); configurar(false); };
    }, []);
    const m = laMarca(), nombre = (i: number) => (i < 10 ? rotulo(XBOX[i], m) : ''), on = (i: number) => v?.on.includes(i) || undefined, dice = v?.ultimo != null ? DICE[en]?.[v.ultimo] : undefined;
    const stick = (a: number, x: number, y: number, i: number) => <g data-on={on(i)}><circle cx={x} cy={y} r="27" className={q.pozo} /><circle cx={x + (v?.ejes[a] ?? 0) * 11} cy={y + (v?.ejes[a + 1] ?? 0) * 11} r="18" className={q.palo} data-mueve={v && Math.hypot(v.ejes[a], v.ejes[a + 1]) > 0.25 ? true : undefined} /></g>;
    const arriba = (i: number, x: number, y: number, w: number, h: number) => <g data-on={on(i)}><rect x={x} y={y} width={w} height={h} rx="9" className={q.boton} /><text x={x + w / 2} y={y + h / 2 + 5}>{nombre(i)}</text></g>;
    return <Sheet wide title="Probar el joystick" onClose={onClose}><div className={q.probar}>
        <svg viewBox="0 0 440 262" className={q.mando} data-quieto={!v || undefined} role="img" aria-label="Dibujo del joystick">
            {arriba(6, 74, 4, 62, 26)}{arriba(7, 304, 4, 62, 26)}{arriba(4, 66, 34, 84, 19)}{arriba(5, 290, 34, 84, 19)}
            <path className={q.cuerpo} d="M112 56h216c38 0 58 22 68 62l22 86c8 36-34 58-58 28l-34-42H114l-34 42c-24 30-66 8-58-28l22-86c10-40 30-62 68-62z" />
            {stick(0, 104, 102, 10)}{stick(2, 288, 164, 11)}
            {CRUZ.map(([i, d]) => <path key={i} d={d} className={q.boton} data-on={on(i)} />)}
            {[8, 9].map((i) => <rect key={i} x={i === 8 ? 184 : 234} y="92" width="22" height="12" rx="6" className={q.boton} data-on={on(i)} />)}
            {CARA.map(([i, x, y]) => <g key={i} data-on={on(i)}><circle cx={x} cy={y} r="15" className={q.boton} /><text x={x} y={y + 6}>{nombre(i)}</text></g>)}
        </svg>
        <div className={q.dice}><p role="status">{!v ? <strong>Conectá el joystick y apretá un botón.</strong> : v.ultimo === null ? <strong>Apretá cualquier botón.</strong> : <>{nombre(v.ultimo) && <Kbd>{nombre(v.ultimo)}</Kbd>}<strong>{dice?.[0] ?? (v.ultimo === 9 ? 'Pausa' : v.ultimo > 11 ? 'Jugadas' : 'No hace nada en este momento')}</strong></>}</p>
            {sport === 'rugby' && <Radio label="Momento del partido" value={en} onChange={(x) => setEn(x as Situacion)} options={[{ id: 'ataque', label: 'Con la pelota' }, { id: 'defensa', label: 'Defendiendo' }]} />}
            <small>Para salir con el joystick, mantené {nombre(9) || 'Start'}.</small></div>
    </div></Sheet>;
}
