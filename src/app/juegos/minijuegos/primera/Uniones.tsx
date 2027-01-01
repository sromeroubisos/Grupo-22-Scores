/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useMemo } from 'react';
import { UNIONES_XV, unionesXV } from '@/features/primera/season/uniones-sra';
import { Sheet } from './menu';
import { Hojas } from './paginas';
import { Crest } from './ui';
import s from './game.module.css';
import n from './start.module.css';
import e from './miliga.module.css';

/** Las uniones argentinas que no tienen equipo en el Super Rugby Américas: se tocan para que entren o salgan. `onTodas`: las que se pueden cambiar de una vez. */
export function Uniones({ value, tope = 99, onPick, onTodas, alta }: { /** Los que ya juegan. */ value: string[]; /** Cuántos equipos entran. */ tope?: number; onPick: (id: string) => void; onTodas?: (ids: string[], entran: boolean) => void; /** Ocupa toda la pantalla. */ alta?: boolean }) {
    const l = useMemo(() => unionesXV(), []), faltan = UNIONES_XV.filter((id) => !value.includes(id)), lleno = value.length >= tope;
    return <Hojas alta={alta} que="uniones" min={200} alto={50} className={`${n.teams} ${alta ? '' : e.lugares}`} label="Uniones argentinas" head={<><p className={s.note} style={{ margin: 0, flex: '1 1 260px' }}>Cada una sale con jugadores de sus clubes. Buenos Aires, Córdoba, Tucumán y el Litoral ya tienen equipo.</p>{onTodas && <button type="button" className={s.alt} disabled={!!faltan.length && value.length + faltan.length > tope} onClick={() => onTodas(faltan.length ? faltan : [...UNIONES_XV], !!faltan.length)}>{faltan.length ? 'Sumar todas' : 'Sacar todas'}</button>}</>}
        items={l.map((q) => <li key={q.id}><button type="button" aria-pressed={value.includes(q.id)} disabled={lleno && !value.includes(q.id)} onClick={() => onPick(q.id)}><Crest id={q.id} name={q.name} kit={q.kit} size={32} /><span translate="no">{q.name}</span><b>{q.level}</b></button></li>)} />;
}
export function UnionesSheet({ onClose, ...q }: Parameters<typeof Uniones>[0] & { onClose: () => void }) { return <Sheet wide title="Uniones argentinas" onClose={onClose}><Uniones {...q} /></Sheet>; }
