/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useEffect, useRef, useState } from 'react';
import { nameOf, ovr, POS_LABEL } from '@/features/primera/data/model';
import { shownIn, type Career } from '@/features/primera/season/club';
import { giftBlock, giftOf, takeGift } from '@/features/primera/season/navidad';
import { Carta } from './PackOpening';
import { useBack } from './ui';
import s from './game.module.css';
import r from './regalo.module.css';

/** El paquete cerrado: una caja lisa con su cinta. */
const Caja = () => <svg viewBox="0 0 200 210" className={r.caja} aria-hidden="true">
    <path d="M18 84h164v112a8 8 0 0 1-8 8H26a8 8 0 0 1-8-8Z" fill="#c62f3b" /><path d="M10 54h180v36H10z" fill="#e0424e" />
    <path d="M86 54h28v150H86z" fill="#ffe14d" /><path d="M100 54C76 58 42 48 46 26 50 6 88 12 100 54ZM100 54c24 4 58-6 54-28-4-20-42-14-54 28Z" fill="none" stroke="#ffe14d" strokeWidth="13" strokeLinejoin="round" />
</svg>;

/** El regalo de Navidad de Mi Club: se abre, se ve quién vino y se lo suma. `fecha`: "AAAA-MM-DD". `fav`: el club favorito. */
export default function Regalo({ c, fecha, fav, onChange, onBack }: { c: Career; fecha: string; fav?: string; onChange: (c: Career) => void; onBack: () => void }) {
    const [open, setOpen] = useState(false), go = useRef<HTMLButtonElement>(null), g = giftOf(c, fecha, fav), full = giftBlock(c, fecha), see = shownIn(c);
    useBack(onBack);
    useEffect(() => { go.current?.focus({ preventScroll: true }); }, [open]);
    if (!g) return null;
    const { p, club, made } = g;
    return <section className={r.page}>
        <header className={s.bar}><h2>Tu regalo de Navidad</h2></header>
        <div className={r.stage} data-open={open || undefined}>
            {!open ? <Caja /> : <>
                <Carta c={c} p={p} w="var(--carta)" />
                <div className={r.data} role="status">
                    <strong translate="no">{nameOf(p)}</strong><b translate="no">{club.name}</b>
                    <span>{`${POS_LABEL[p.pos]} · ${p.age} años · ${see(ovr(p))} de valoración`}</span>
                    <span>Firma por tres temporadas y va a la reserva. No se vende.</span>
                    {made && <span>Este club no tiene plantel cargado: el jugador es inventado.</span>}
                </div>
            </>}
        </div>
        <div className={r.foot}>
            <button type="button" className={s.alt} onClick={onBack}>Después</button>
            {open ? <button key="sumar" ref={go} type="button" className={s.go} disabled={!!full} onClick={() => { onChange(takeGift(c, fecha, fav)); onBack(); }}>{full ?? 'Sumarlo al plantel'}</button>
                : <button key="abrir" ref={go} type="button" className={s.go} onClick={() => setOpen(true)}>Abrir</button>}
        </div>
    </section>;
}
