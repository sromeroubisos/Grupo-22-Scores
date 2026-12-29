/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import type { Dibujada, Tactics } from '@/features/primera/data/model';
import { PROPIAS, propiasDe, type IdPropia } from '@/features/primera/match/dibujadas';
import { dice, lasDe, SITIOS, sumar, todasDe, type Sitio } from '@/features/primera/match/pizarra';
import Dibujar, { Trazo } from './Dibujar';
import { Sheet } from './menu';
import s from './game.module.css';
import p from './premios.module.css';
import d from './dibujar.module.css';

const DONDE: Record<Sitio, string> = { ruck: 'En el ruck', scrum: 'En el scrum', line: 'En el line' };
/** Qué jugadas salen con el botón en cada lugar. Siempre son tres: la que se suma saca a la que estaba hace más. Arriba, las que dibujó. */
export default function Jugadas({ t, onChange, onClose }: { t: Tactics; onChange: (t: Tactics) => void; onClose: () => void }) {
    const mias = propiasDe(t), [abre, setAbre] = useState<IdPropia | null>(null), libre = PROPIAS.find((id) => !mias.some((q) => q.id === id)), de = mias.find((q) => q.id === abre);
    const guarda = (q: Dibujada) => { const n = { ...t, propias: PROPIAS.flatMap((id) => (id === q.id ? q : mias.find((x) => x.id === id)) ?? []) }; onChange(de ? n : sumar(n, 'ruck', q.id)); setAbre(null); };
    if (abre) return <Dibujar key={abre} de={de} id={abre} n={`Mi jugada ${PROPIAS.indexOf(abre) + 1}`} onSave={guarda} onDelete={de && (() => { onChange({ ...t, propias: mias.filter((q) => q.id !== abre) }); setAbre(null); })} onClose={() => setAbre(null)} />;
    return <Sheet wide title="Tus jugadas" onClose={onClose}><div className={p.jugadas}>
        <div role="group" aria-label="Dibujadas por vos"><h3>Dibujadas por vos</h3><ul>
            {mias.map((q) => <li key={q.id}><button type="button" onClick={() => setAbre(q.id)}><svg viewBox="-8 -13 40 24" className={d.muestra} aria-hidden="true"><Trazo q={q} /></svg><strong translate="no">{q.n}</strong></button></li>)}
            {libre && <li><button type="button" onClick={() => setAbre(libre)}><strong>Dibujar una jugada</strong><small>Hasta tres, para el ruck y el scrum</small></button></li>}
        </ul></div>
        <p className={s.note}>Tres por lugar, una por botón. Al tocar otra, sale la que elegiste hace más.{mias.length > 0 && ' En el celular, el botón Jugada aparece en tu ruck.'}</p>
        {SITIOS.map((q) => { const on = lasDe(t, q); return <div key={q} role="group" aria-label={DONDE[q]}><h3>{DONDE[q]}</h3><ul>{todasDe(t, q).map((id) => { const [n, que] = dice(t, id); return <li key={id}><button type="button" aria-pressed={on.includes(id)} onClick={() => onChange(sumar(t, q, id))}><strong>{n}</strong><small>{que}</small></button></li>; })}</ul></div>; })}
    </div></Sheet>;
}
