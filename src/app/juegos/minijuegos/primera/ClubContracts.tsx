/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { nameOf, ovr, POS_LABEL, type Player } from '@/features/primera/data/model';
import { tienta } from '@/features/primera/season/firma';
import { answer, clubOf, conContrato, expiring, farewell, matchCost, pedirMas, maxYears, renew, renewAll, renewAllCost, renewCost, shownIn, SOUR, sueldoMes, weekPrize, type Career } from '@/features/primera/season/club';
import { isIdol } from '@/features/primera/season/legacy';
import { llevan, objetivosOf, WEEK_PRIZES, weeklyOf, weekOf } from '@/features/primera/season/weekly';
import Negociar from './Negociar';
import { Sheet } from './menu';
import { today } from './storage';
import s from './game.module.css';
import k from './menu.module.css';
import m from './modes.module.css';

type Change = (c: Career) => void;
const years = (n: number) => `${n} ${n === 1 ? 'temporada' : 'temporadas'}`;

/** Renovar a todos los que vencen, de mejor a peor, hasta donde alcance. */
export function RenewAll({ c, onChange }: { c: Career; onChange: Change }) {
    const n = expiring(c).length;
    if (!n) return null;
    return <div className={s.actions}>{[1, 2].map((y) => { const cost = renewAllCost(c, y), enough = c.credits >= cost; return <button key={y} type="button" className={s.alt} disabled={c.credits <= 0} onClick={() => onChange(renewAll(c, y))}>{c.credits <= 0 ? 'Sin fondos para renovar' : `${enough ? 'Todos' : 'Los mejores'}, ${y} ${y === 1 ? 'año' : 'años'}: ${enough ? `${cost} créditos` : `hasta ${c.credits} créditos`}`}</button>; })}</div>;
}
export default function ClubContracts({ c, onChange }: { c: Career; onChange: Change }) {
    const [said, setSaid] = useState(''), [on, setOn] = useState<string | null>(null), due = expiring(c), rest = c.squad.filter((p) => !due.includes(p)).sort((a, b) => c.files[a.id].end - c.files[b.id].end || ovr(b) - ovr(a) || a.id.localeCompare(b.id));
    const row = (p: Player) => <span>{nameOf(p)}<small>{POS_LABEL[p.pos]} · {p.age}{c.files[p.id].pr ? (c.files[p.id].pr!.jk ? ' · joker médico' : ' · a préstamo') : ''}{c.files[p.id].sour ? ' · quiere irse' : ''}{isIdol(c.files[p.id]) ? ' · ídolo' : ''}</small></span>, p = due.find((q) => q.id === on);
    return <>
        <p className={k.top} role="status">{said || (due.length ? `${due.length === 1 ? 'Vence un contrato' : `Vencen ${due.length} contratos`} este año. El que no renueva se va gratis.` : 'No vence ningún contrato este año.')}</p>
        <RenewAll c={c} onChange={onChange} />
        {due.length > 0 && <ul className={k.shop}>{due.map((q) => <li key={q.id}><button type="button" aria-label={`Renovar a ${nameOf(q)}`} onClick={() => setOn(q.id)}><b>{shownIn(c)(ovr(q))}</b>{row(q)}<em data-ok>Renovar</em></button></li>)}</ul>}
        <details className={k.more}><summary>Con contrato: {rest.length}</summary><ul className={m.people}>{rest.map((q) => <li key={q.id}>{row(q)}<b>Hasta la {c.files[q.id].end}</b></li>)}</ul></details>
        {p && <Sheet title={`Renovar a ${nameOf(p)}`} onClose={() => setOn(null)}><div className={k.years}>{[1, 2, 3].filter((y) => y <= maxYears(p)).map((y) => { const cost = renewCost(c, p, y); return <button key={y} type="button" className={s.go} disabled={cost > c.credits} aria-label={`Renovar a ${nameOf(p)} por ${years(y)}: ${cost} créditos`} onClick={() => { onChange(renew(c, p.id, y)); setSaid(`${nameOf(p)} firmó por ${years(y)}.`); setOn(null); }}>{y} {y === 1 ? 'temporada' : 'temporadas'}<small>{cost > c.credits ? `faltan ${cost - c.credits} créditos` : `${cost} créditos`}</small></button>; })}</div></Sheet>}
    </>;
}

/** Un rival viene por una figura. */
export function BidCard({ c, onChange, onMesa }: { c: Career; onChange: Change; /** Una propuesta: cambia la oferta y la ventana sigue abierta. */ onMesa: Change }) {
    const [mesa, setMesa] = useState(false), [fin, setFin] = useState('');
    const p = c.squad.find((q) => q.id === c.bid?.pid);
    if (fin && !c.bid) return <p className={s.lead} role="status">{fin}</p>;
    if (!c.bid || !p || c.closed) return null;
    const firma = conContrato(c), cost = matchCost(c, p), club = clubOf(c, c.bid.club).name, va = tienta(c, p, c.bid.club), enojo = va?.enojo ?? SOUR;
    return <article className={s.ask}><h3>{club} quiere a {nameOf(p)}</h3><p className={s.lead}>Ofrece {c.bid.pay} créditos por {nameOf(p)}: {POS_LABEL[p.pos].toLowerCase()}, {shownIn(c)(ovr(p))} de valoración, {p.age} años.</p>
        {va && <p className={s.lead}>{`Jugaría en ${va.liga} y cobraría ${va.usd} dólares por mes.`} {`Con vos cobra ${sueldoMes(c, p)} dólares.`}</p>}
        <div className={s.actions}>
            <button type="button" className={s.alt} onClick={() => onChange(answer(c, 'vender'))}><strong>Vender</strong><small>+{c.bid.pay} créditos y −4 de hinchada. Lo vas a tener enfrente.</small></button>
            {!c.bid.t?.fin && <button type="button" className={s.alt} onClick={() => setMesa(true)}><strong>Negociar</strong><small>Pedir más. Si te pasás, se levantan de la mesa.</small></button>}
            <button type="button" className={s.alt} disabled={cost > c.credits} onClick={() => onChange(answer(c, 'igualar'))}><strong>{firma ? 'Mejorarle el contrato' : 'Convencerlo de quedarse'}</strong><small>{cost > c.credits ? `Faltan ${cost - c.credits} créditos.` : firma ? `−${cost} créditos. Firma dos temporadas más.` : `−${cost} créditos. Sigue en el club.`}</small></button>
            <button type="button" className={s.alt} onClick={() => onChange(answer(c, 'rechazar'))}><strong>Decir que no</strong><small>Gratis. {enojo}%: queda con ganas de irse. {100 - enojo}%: no pasa nada.</small></button>
        </div><p className={s.note}>Si jugás sin contestar, cuenta como un no.</p>
        {mesa && <Negociar title={nameOf(p)} info={club} lado="venta" t={c.bid.t ?? { n: 0, pide: c.bid.pay, base: c.bid.pay }} creditos={c.credits} onProponer={(v) => { const n = pedirMas(c, v); if (!n.bid) { setMesa(false); setFin(n.news[0] ?? ''); } onMesa(n); }} onCerrar={() => { setMesa(false); onChange(answer(c, 'vender')); }} onClose={() => setMesa(false)} />}</article>;
}
/** Los que colgaron los botines al terminar el año. */
export function Farewell({ c, onChange }: { c: Career; onChange: Change }) {
    if (!c.byes.length) return null;
    const what = (g: number) => (c.sport === 'rugby' ? (g === 1 ? 'try' : 'tries') : g === 1 ? 'gol' : 'goles');
    return <article className={k.offer}>
        <ul className={m.people}>{c.byes.map((l) => <li key={l.id}><span>{l.name}<small>{POS_LABEL[l.pos]} · se retiró a los {l.age}{l.idol ? ' · ídolo del club' : ''}</small></span><b>{years(l.yrs)} · {l.pj} {l.pj === 1 ? 'partido' : 'partidos'} · {l.g} {what(l.g)}{l.titles > 0 && ` · ${l.titles} ${l.titles === 1 ? 'título' : 'títulos'}`}</b></li>)}</ul>
        <p className={s.lead}>{c.byes.some((l) => l.idol) ? 'La cancha se quedó de pie hasta que se apagaron las luces.' : 'Hubo aplausos, abrazos y una foto con todo el plantel.'}</p>
        <button type="button" className={s.go} onClick={() => onChange(farewell(c))}>Continuar</button></article>;
}
/** El desafío de la semana. La fecha la pone la pantalla. */
export function WeekCard({ c }: { c: Career }) {
    const [date] = useState(today), week = weekOf(date);
    if (week === null) return null;
    // En Mi Club son tres: cada uno deja una mejora y el primero, además, lo del desafío.
    if (c.ut) {
        const van = c.week.id === week ? llevan(c.week) : [0, 0, 0], quedan = (c.week.paid ?? 0) < WEEK_PRIZES || (c.week.id === week && c.week.done);
        return <div><h3>Objetivos de la semana</h3><ul className={s.goalList}>{objetivosOf(c.sport, week).map((q, i) => { const listo = van[i] >= q.n; return <li key={q.kind} data-ok={listo || undefined}><span>{q.title}<small>{q.text}</small></span><b>{listo ? 'Cumplido' : `${van[i]} de ${q.n}`}</b></li>; })}</ul>
            <p className={s.note}>{quedan ? `Cada uno deja una mejora. El primero, además, un sobre y ${weekPrize(c, weeklyOf(c.sport, week).pay)} créditos.` : 'Cada uno deja una mejora. El primero, además, un sobre.'} Lo simulado no cuenta. El lunes cambian.</p></div>;
    }
    const w = weeklyOf(c.sport, week), on = c.week.id === week ? c.week : { n: 0, done: false };
    return <div><h3>Desafío de la semana</h3><ul className={s.goalList}><li data-ok={on.done || undefined}><span>{w.title}<small>{w.text} {'Solo cuenta lo que jugás, no lo simulado.'} {(c.week.paid ?? 0) < WEEK_PRIZES || on.done ? `Premio: ${weekPrize(c, w.pay)} créditos y ${w.points} puntos.` : `Premio: ${w.points} puntos. Los créditos de esta temporada ya los ganaste.`}</small></span><b>{on.done ? 'Cumplido' : `${on.n} de ${w.n}`}</b></li></ul>
        <p className={s.note}>{on.done ? 'El lunes hay otro.' : 'Cierra el domingo a la noche.'}{c.weeks > 0 && ` Llevás ${c.weeks} ${c.weeks === 1 ? 'cumplido' : 'cumplidos'}.`}</p></div>;
}
