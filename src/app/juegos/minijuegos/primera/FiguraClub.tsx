/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { nameOf, ovr, POS_LABEL, type Player } from '@/features/primera/data/model';
import { salaryOf, shownIn, type Career } from '@/features/primera/season/club';
import { figuraBlock, figuraCard, figuraDone, figuraGain, figuraGoalsOf, figuraOf, figuraPicks, figuraReady, giveFigura, pickFigura } from '@/features/primera/season/figura';
import { Sheet } from './menu';
import { Carta } from './PackOpening';
import { useBack } from './ui';
import s from './game.module.css';
import f from './figura.module.css';

const FEW = 5;
/** Los tres objetivos y cómo van. */
function Goals({ c, p }: { c: Career; p: Player }) {
    return <ul className={f.goals}>{figuraGoalsOf(c, p).map((g) => <li key={g.text} data-done={g.done || undefined}><span>{g.text}</span><b>{g.at}/{g.n}</b><i aria-hidden="true"><i style={{ width: `${(g.at / g.n) * 100}%` }} /></i></li>)}</ul>;
}
/** La figura del club: se elige a uno, cumple tres objetivos en la cancha y se gana su carta. */
export default function FiguraClub({ c, onChange, onBack }: { c: Career; onChange: (c: Career) => void; onBack: () => void }) {
    const see = shownIn(c), now = figuraOf(c), picks = figuraPicks(c), [other, setOther] = useState(false), [all, setAll] = useState(false), [on, setOn] = useState('');
    useBack(other && now ? () => setOther(false) : onBack);
    const bar = <header className={s.bar}><button type="button" className={s.back} onClick={other && now ? () => setOther(false) : onBack}>Volver</button><h2>La figura del club</h2></header>;
    if (now && figuraReady(c)) {
        const next = figuraCard(c, now), was = salaryOf(c, now), pay = salaryOf(c, next), v = see(ovr(now)), to = see(ovr(next));
        return <section className={f.page}>
            {bar}
            <div className={f.pair}><Carta c={c} p={now} w="var(--ancho)" /><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 24h34M27 10l14 14-14 14" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /></svg><div className={f.nueva}><Carta c={c} p={next} w="var(--ancho)" /></div>
                <div className={f.side} role="status"><strong>{nameOf(now)} cumplió los tres objetivos.</strong><p>Pasa de {v} a {to} de valoración.</p>{!c.ut && <p>Su techo pasa de {see(now.pot)} a {see(next.pot)}.</p>}{!c.ut && pay.plays > was.plays && <p>Va a cobrar {pay.plays} por partido. Hoy cobra {was.plays}.</p>}<p>Con esta carta no se vende.</p></div></div>
            <div className={f.foot}><button type="button" className={s.go} onClick={() => onChange(giveFigura(c))}>Darle su carta</button></div>
        </section>;
    }
    if (now && !other) return <section className={f.page}>
        {bar}
        <div className={f.now}><Carta c={c} p={now} w="var(--ancho)" /><div className={f.side}><strong>Si cumple los tres, sube {figuraGain(c, now)} de valoración.</strong><Goals c={c} p={now} /><p>Cuentan los partidos que jugás vos, con {nameOf(now)} en la cancha. Los simulados no cuentan.</p></div></div>
        <div className={f.foot}>{picks.length > 0 && !c.closed && <button type="button" className={s.alt} onClick={() => setOther(true)}>Elegir a otro</button>}<button type="button" className={s.go} onClick={onBack}>Listo</button></div>
    </section>;
    const star = figuraDone(c) ? c.squad.find((q) => q.id === c.fig?.id) : undefined;
    if (figuraDone(c) || !picks.length) return <section className={f.page}>
        {bar}
        <div className={f.now} data-solo={!star || undefined}>{star && <Carta c={c} p={star} w="var(--ancho)" />}<div className={f.side}><strong>{star ? `${nameOf(star)} es la figura de esta temporada.` : figuraDone(c) ? 'Ya elegiste la figura de esta temporada.' : c.closed ? 'Se elige cuando empiece la temporada.' : 'No hay a quién elegir en tu plantel.'}</strong>{figuraDone(c) && <p>El año que viene podés elegir a otro.</p>}</div></div>
        <div className={f.foot}><button type="button" className={s.go} onClick={onBack}>Volver al club</button></div>
    </section>;
    // El del año pasado que no llegó va primero: conserva el avance.
    const left = c.fig && !c.fig.got && c.fig.n !== c.season && c.fig.a?.some((v) => v > 0) ? picks.find((q) => q.id === c.fig!.id) : undefined, order = left ? [left, ...picks.filter((q) => q !== left)] : picks;
    const p = order.find((q) => q.id === on) ?? order[0], few = order.slice(0, FEW), shown = few.includes(p) ? few : [...few.slice(0, FEW - 1), p];
    return <section className={f.page}>
        {bar}
        <div className={f.cards} role="radiogroup" aria-label="A quién podés elegir">{shown.map((q) => <button key={q.id} type="button" role="radio" aria-checked={q === p} aria-label={`${nameOf(q)}, ${POS_LABEL[q.pos]}, ${see(ovr(q))}`} onClick={() => setOn(q.id)}><Carta c={c} p={q} w="var(--ancho)" /></button>)}</div>
        <div className={f.pick}><p role="status"><strong>{nameOf(p)} sube {figuraGain(c, p)} de valoración si cumple esto en la temporada.</strong>{p === left && ' Sigue donde quedó.'}{other && now && ' Si cambiás, se borra el avance.'}</p><Goals c={c} p={p} /></div>
        <div className={f.foot}>{order.length > shown.length && <button type="button" className={s.alt} onClick={() => setAll(true)}>Ver el resto</button>}<button type="button" className={s.go} disabled={!!figuraBlock(c, p.id)} onClick={() => { setOther(false); onChange(pickFigura(c, p.id)); }}>Elegir a {nameOf(p)}</button></div>
        {all && <Sheet wide title="A quién podés elegir" onClose={() => setAll(false)}><ul className={f.list}>{order.map((q) => <li key={q.id}><button type="button" aria-pressed={q === p} onClick={() => { setOn(q.id); setAll(false); }}><b>{see(ovr(q))}</b><span><strong translate="no">{nameOf(q)}</strong><small>{POS_LABEL[q.pos]}</small></span><em>+{figuraGain(c, q)}</em></button></li>)}</ul></Sheet>}
    </section>;
}
