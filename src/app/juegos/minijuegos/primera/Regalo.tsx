/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useEffect, useRef, useState } from 'react';
import { nameOf, ovr, POS_LABEL } from '@/features/primera/data/model';
import { shownIn, type Career } from '@/features/primera/season/club';
import { giftBlock, giftOf, takeGift } from '@/features/primera/season/navidad';
import { Carta, PackArt } from './PackOpening';
import Revelado, { Brillo, R } from './Revelado';
import { useBack } from './ui';
import s from './game.module.css';
import g from './packs.module.css';
import r from './regalo.module.css';

/** Cuánto tarda el sobre en romperse, en ms. */
const ROMPE = 1150;
/** El regalo de Navidad de Mi Club: un sobre que se rompe, el escudo, el puesto, la valoración y la carta. `fecha`: "AAAA-MM-DD". `fav`: el club favorito. */
export default function Regalo({ c, fecha, fav, onChange, onBack }: { c: Career; fecha: string; fav?: string; onChange: (c: Career) => void; onBack: () => void }) {
    const [step, setStep] = useState<'sobre' | 'abre' | 'revela' | 'carta'>('sobre'), go = useRef<HTMLButtonElement>(null), q = giftOf(c, fecha, fav), full = giftBlock(c, fecha), see = shownIn(c), open = step === 'carta';
    useBack(onBack);
    useEffect(() => { go.current?.focus({ preventScroll: true }); }, [step]);
    useEffect(() => {
        if (step !== 'abre' && step !== 'revela') return;
        const t = setTimeout(() => setStep(step === 'abre' ? 'revela' : 'carta'), step === 'abre' ? ROMPE : R.fin); return () => clearTimeout(t);
    }, [step]);
    if (!q) return null;
    const { p, club, made } = q, abrir = () => { try { navigator.vibrate?.(30); } catch { /* sin vibración */ } setStep(matchMedia('(prefers-reduced-motion: reduce)').matches ? 'carta' : 'abre'); };
    return <section className={r.page} onClick={step === 'abre' || step === 'revela' ? () => setStep('carta') : undefined}>
        <header className={s.bar}><h2>Tu regalo de Navidad</h2></header>
        <div className={r.stage} data-open={open || undefined}>
            {(step === 'sobre' || step === 'abre') && <div className={g.pack} data-out={step === 'abre' || undefined}><div className={g.top}><PackArt pack="navidad" sport={c.sport} /></div><div className={g.body}><PackArt pack="navidad" sport={c.sport} /></div></div>}
            {step === 'revela' && <Revelado c={c} p={p} />}
            {open && <>
                <span className={r.carta}><Carta c={c} p={p} w="var(--carta)" /><Brillo rayos /></span>
                <div className={r.data} role="status">
                    <strong translate="no">{nameOf(p)}</strong><b translate="no">{club.name}</b>
                    <span>{`${POS_LABEL[p.pos]} · ${p.age} años · ${see(ovr(p))} de valoración`}</span>
                    <span>Es intransferible: no se puede vender. Firma por tres temporadas y va a la reserva.</span>
                    {made && <span>Este club no tiene plantel cargado: el jugador es inventado.</span>}
                </div>
            </>}
        </div>
        <div className={r.foot}>
            {step === 'sobre' && <><button type="button" className={s.alt} onClick={onBack}>Después</button><button key="abrir" ref={go} type="button" className={s.go} onClick={abrir}>Abrir el regalo</button></>}
            {(step === 'abre' || step === 'revela') && <button key="saltear" type="button" className={s.alt} onClick={() => setStep('carta')}>Saltear</button>}
            {open && <><button type="button" className={s.alt} onClick={onBack}>Después</button><button key="sumar" ref={go} type="button" className={s.go} disabled={!!full} onClick={() => { onChange(takeGift(c, fecha, fav)); onBack(); }}>{full ?? 'Sumarlo al plantel'}</button></>}
        </div>
    </section>;
}
