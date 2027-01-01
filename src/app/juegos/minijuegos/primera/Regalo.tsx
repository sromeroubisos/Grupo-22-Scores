/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { nameOf, ovr, POS_LABEL, type Club, type Player } from '@/features/primera/data/model';
import { anioBlock, anioOpciones, takeAnio } from '@/features/primera/season/anio';
import { shownIn, type Career } from '@/features/primera/season/club';
import { giftBlock, giftOf, takeGift } from '@/features/primera/season/navidad';
import { Carta, PackArt } from './PackOpening';
import { usePaginas } from './paginas';
import Revelado, { Brillo } from './Revelado';
import { useBack } from './ui';
import s from './game.module.css';
import g from './packs.module.css';
import r from './regalo.module.css';

type Fiesta = 'navidad' | 'anio';
const TITULO: Record<Fiesta, string> = { navidad: 'Tu regalo de Navidad', anio: 'Tu regalo de Año Nuevo' };
/** Cuánto tarda el sobre en romperse, en ms. */
const ROMPE = 1150;
/** El sobre de un regalo: se rompe, el jugador a pantalla entera y la carta con sus datos. */
function Sobre({ de, c, p, club, full, nota, atras = 'Después', onTake, onBack }: { de: Fiesta; c: Career; p: Player; club: Club; /** Por qué no se puede sumar. */ full: string | null; nota?: ReactNode; /** Lo que dice el botón de la izquierda. */ atras?: string; onTake: () => void; onBack: () => void }) {
    const [step, setStep] = useState<'sobre' | 'abre' | 'revela' | 'carta'>('sobre'), go = useRef<HTMLButtonElement>(null), see = shownIn(c), open = step === 'carta';
    useBack(onBack);
    useEffect(() => { go.current?.focus({ preventScroll: true }); }, [step]);
    useEffect(() => {
        if (step !== 'abre') return;
        const t = setTimeout(() => setStep('revela'), ROMPE); return () => clearTimeout(t);
    }, [step]);
    const abrir = () => { try { navigator.vibrate?.(30); } catch { /* sin vibración */ } setStep(matchMedia('(prefers-reduced-motion: reduce)').matches ? 'carta' : 'abre'); };
    return <section className={r.page} data-de={de} onClick={step === 'abre' ? () => setStep('carta') : undefined}>
        <header className={s.bar}><h2>{TITULO[de]}</h2></header>
        <div className={r.stage} data-open={open || undefined}>
            {(step === 'sobre' || step === 'abre') && <div className={g.pack} data-out={step === 'abre' || undefined}><div className={g.top}><PackArt pack={de} sport={c.sport} /></div><div className={g.body}><PackArt pack={de} sport={c.sport} /></div></div>}
            {step === 'revela' && <Revelado c={c} p={p} onClose={() => setStep('carta')} />}
            {open && <>
                <span className={r.carta}><Carta c={c} p={p} w="var(--carta)" /><Brillo rayos /></span>
                <div className={r.data} role="status">
                    <strong translate="no">{nameOf(p)}</strong><b translate="no">{club.name}</b>
                    <span>{`${POS_LABEL[p.pos]} · ${p.age} años · ${see(ovr(p))} de valoración`}</span>
                    {nota}
                </div>
            </>}
        </div>
        <div className={r.foot}>
            {step === 'sobre' && <><button type="button" className={s.alt} onClick={onBack}>{atras}</button><button key="abrir" ref={go} type="button" className={s.go} onClick={abrir}>Abrir el regalo</button></>}
            {step === 'abre' && <button key="saltear" type="button" className={s.alt} onClick={() => setStep('carta')}>Saltear</button>}
            {open && <><button type="button" className={s.alt} onClick={onBack}>{atras}</button><button key="sumar" ref={go} type="button" className={s.go} disabled={!!full} onClick={onTake}>{full ?? 'Sumarlo al plantel'}</button></>}
        </div>
    </section>;
}
type Props = { c: Career; /** "AAAA-MM-DD". */ fecha: string; /** El club favorito. */ fav?: string; onChange: (c: Career) => void; onBack: () => void };
/** El regalo de Navidad de Mi Club: uno del club favorito, sin elegir. */
export default function Regalo({ c, fecha, fav, onChange, onBack }: Props) {
    const q = giftOf(c, fecha, fav); if (!q) return null;
    return <Sobre de="navidad" c={c} p={q.p} club={q.club} full={giftBlock(c, fecha)} onTake={() => { onChange(takeGift(c, fecha, fav)); onBack(); }} onBack={onBack}
        nota={<><span>Es intransferible: no se puede vender. Va a la reserva.</span>{q.made && <span>Este club no tiene plantel cargado: el jugador es inventado.</span>}</>} />;
}
/** El de Año Nuevo: se elige a uno del club favorito y sale en su sobre, de oro o mejorado. */
export function RegaloAnio({ c, fecha, fav, onChange, onBack }: Props) {
    const [id, setId] = useState<string | null>(null), q = anioOpciones(c, fecha, fav), one = q?.l.find((o) => o.p.id === id);
    if (!q) return null;
    if (!one) return <Elegir club={q.club} l={q.l} onPick={setId} onBack={onBack} />;
    return <Sobre key={one.p.id} de="anio" c={c} p={one.p} club={q.club} full={anioBlock(c, fecha)} atras="Elegir otro" onBack={() => setId(null)} onTake={() => { onChange(takeAnio(c, fecha, one.p.id, fav)); onBack(); }}
        nota={<><span>{one.ahora > one.antes ? `En su club vale ${one.antes}: sube ${one.ahora - one.antes}.` : 'Ya estaba en lo más alto.'}</span><span>Es intransferible: no se puede vender.</span></>} />;
}
function Elegir({ club, l, onPick, onBack }: { club: Club; l: NonNullable<ReturnType<typeof anioOpciones>>['l']; onPick: (id: string) => void; onBack: () => void }) {
    const [ref, style, ver, pager] = usePaginas(l, club.id, 232, 54, 8);
    useBack(onBack);
    return <section className={r.page} data-de="anio">
        <header className={`${s.bar} ${r.elige}`}><div><h2>{TITULO.anio}</h2><p>Elegí a uno de <b translate="no">{club.name}</b>. El que ya es de oro sale mejorado; el que no, sale de oro.</p></div>{pager}</header>
        <ul ref={ref} className={r.lista} style={style} aria-label="A quién querés">{ver.map((o) => <li key={o.p.id}><button type="button" disabled={o.tiene} onClick={() => onPick(o.p.id)}><span><strong translate="no">{nameOf(o.p)}</strong><small>{o.tiene ? 'Ya tenés una mejor' : POS_LABEL[o.p.pos]}</small></span><i aria-label={`En su club, ${o.antes}`}>{o.antes}</i><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12h16M13 5l7 7-7 7" /></svg><b aria-label={`La carta, ${o.ahora}`}>{o.ahora}</b></button></li>)}</ul>
        <div className={r.foot}><button type="button" className={s.alt} onClick={onBack}>Después</button></div>
    </section>;
}
