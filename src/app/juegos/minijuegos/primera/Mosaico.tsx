/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import type { ReactNode } from 'react';
import { nameOf, type Player } from '@/features/primera/data/model';
import { Carta, type CardOf } from './PackOpening';
import s from './carrusel.module.css';

/** Un montón de cartas a la vista. `pie`: lo que va abajo de cada una. */
export default function Mosaico({ c, l, label, onOpen, say, pie }: { c: CardOf; l: Player[]; label: string; /** Sin esto, las cartas son para mirar. */ onOpen?: (p: Player) => void; /** Lo que se lee de cada una, además del nombre. */ say?: (p: Player) => string; pie?: (p: Player) => ReactNode }) {
    return <ul className={s.mosaico} aria-label={label}>{l.map((p) => { const in_ = <><Carta c={c} p={p} w="min(100cqi, 170px)" />{pie && <em>{pie(p)}</em>}</>; return <li key={p.id}>{onOpen ? <button type="button" aria-label={`Ver a ${nameOf(p)}`} onClick={() => onOpen(p)}>{in_}</button> : <div role="img" aria-label={say ? `${nameOf(p)}, ${say(p)}` : nameOf(p)}>{in_}</div>}</li>; })}</ul>;
}
