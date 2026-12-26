/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import type { ReactNode } from 'react';
import { nameOf, type Player } from '@/features/primera/data/model';
import { Carta, type CardOf } from './PackOpening';
import s from './carrusel.module.css';

/** Un montón de cartas a la vista. `pie`: lo que va abajo de cada una. */
export default function Mosaico({ c, l, label, onOpen, pie }: { c: CardOf; l: Player[]; label: string; onOpen: (p: Player) => void; pie?: (p: Player) => ReactNode }) {
    return <ul className={s.mosaico} aria-label={label}>{l.map((p) => <li key={p.id}><button type="button" aria-label={`Ver a ${nameOf(p)}`} onClick={() => onOpen(p)}><Carta c={c} p={p} w="min(100cqi, 170px)" />{pie && <em>{pie(p)}</em>}</button></li>)}</ul>;
}
