/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
import type { ReactNode } from 'react';
import type { Club } from '@/features/primera/data/model';
import { edicion, otraEdicion } from '@/features/primera/season/copa';
import type { League } from '@/features/primera/season/custom';
import { pasar } from './paso';
import s from './game.module.css';
import n from './start.module.css';

/** Lo que una copa o una liga propia suma al terminar: jugarla otra vez y la lista de campeones. */
export function ediciones(l: League, own: Club[], onChange: (l: League) => void): { about?: { title: string; body: ReactNode }; end: ReactNode } {
    const now = edicion(l, own), all = [...(l.past ?? []), ...(now ? [now] : [])];
    return {
        end: <button type="button" className={s.alt} onClick={() => pasar(() => onChange(otraEdicion(l, own, Math.floor(Math.random() * 2 ** 31))))}>Jugar otra edición</button>,
        ...(all.length ? { about: { title: 'Campeones', body: <ol className={n.campeones}>{all.map((q, i) => <li key={i}><b>{`Edición ${i + 1}`}</b><strong translate="no">{q.name}</strong>{q.runner && <small>{`${q.score} en la final contra ${q.runner}`}</small>}</li>).reverse()}</ol> } } : {}),
    };
}
