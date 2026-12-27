/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import type { Tactics } from '@/features/primera/data/model';
import { DICE, lasDe, POOL, SITIOS, sumar, type Sitio } from '@/features/primera/match/pizarra';
import { Sheet } from './menu';
import s from './game.module.css';
import p from './premios.module.css';

const DONDE: Record<Sitio, string> = { ruck: 'En el ruck', scrum: 'En el scrum', line: 'En el line' };
/** Qué jugadas salen con el botón en cada lugar. Siempre son tres: la que se suma saca a la que estaba hace más. */
export default function Jugadas({ t, onChange, onClose }: { t: Tactics; onChange: (t: Tactics) => void; onClose: () => void }) {
    return <Sheet wide title="Tus jugadas" onClose={onClose}><div className={p.jugadas}>
        <p className={s.note}>Tres por lugar, una por botón. Al tocar otra, sale la que elegiste hace más.</p>
        {SITIOS.map((q) => { const on = lasDe(t, q); return <div key={q} role="group" aria-label={DONDE[q]}><h3>{DONDE[q]}</h3><ul>{POOL[q].map((id) => <li key={id}><button type="button" aria-pressed={on.includes(id)} onClick={() => onChange(sumar(t, q, id))}><strong>{DICE[id][0]}</strong><small>{DICE[id][1]}</small></button></li>)}</ul></div>; })}
    </div></Sheet>;
}
