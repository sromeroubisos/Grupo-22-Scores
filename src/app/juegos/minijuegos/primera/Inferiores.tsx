/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { nameOf, ovr, POS_LABEL, SKILL_KEYS, skillLabel } from '@/features/primera/data/model';
import { bet, betsLeft, clubOf, ME, raise, renamePlayer, riseBlock, youthNames, youthOf, youthTours, type Career } from '@/features/primera/season/club';
import { SUBIR } from '@/features/primera/season/acercan';
import { BETS, divisionOf, reportOf, type Kid } from '@/features/primera/season/inferiores';
import { useEscala } from './escala';
import { Sheet } from './menu';
import { PlayerName } from './squad';
import { StarCard } from './Star';
import { Table } from './ui';
import s from './game.module.css';
import k from './menu.module.css';
import n from './inferiores.module.css';

/* Las inferiores del club: cómo va cada división y el informe de los juveniles. En Mi Club y en el Modo carrera. */

/** Cada división con su puesto, y la tabla entera de la que se elige. */
export function Divisions({ c }: { c: Career }) {
    const tours = useMemo(() => youthTours(c), [c]), [at, setAt] = useState(0), t = tours[at];
    return <div className={n.split}>
        <ul className={n.divs} aria-label="Divisiones">{tours.map((q, i) => {
            const pos = q.rows.findIndex((r) => r.id === ME), r = q.rows[pos];
            return <li key={q.id}><button type="button" aria-pressed={i === at} onClick={() => setAt(i)}><span><strong>{q.name}</strong><small>{!q.now ? 'Todavía no empezó' : q.champion === ME ? 'Salió campeona' : `${r.g} G · ${r.e} E · ${r.p} P`}</small></span>{q.now > 0 && <b data-top={pos === 0 || undefined}>{pos + 1}º</b>}</button></li>;
        })}</ul>
        <div className={n.board}><Table sport={c.sport} rows={t.rows} name={(id) => clubOf(c, id).name} kit={(id) => clubOf(c, id).kit} mine={[ME]} zone={() => null} /></div>
    </div>;
}

/** Una ficha, como las del casino. */
export function Chip({ on, size = 30, star }: { on: boolean; size?: number; /** En un club amateur no hay fichas: se lo sigue de cerca. */ star?: boolean }) {
    if (star) return <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true"><path d="m20 5 4.600 9.900 10.900 1.300-8 7.400 2.100 10.700L20 29l-9.600 5.300 2.100-10.700-8-7.400 10.900-1.300z" fill={on ? '#ffe14d' : 'none'} stroke={on ? '#ffe14d' : 'currentColor'} strokeWidth="2.400" strokeLinejoin="round" /></svg>;
    return <svg className={n.chip} data-on={on || undefined} width={size} height={size} viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" /><circle cx="20" cy="20" r="15" fill="none" strokeWidth="6" strokeDasharray="7.850 7.858" /><circle cx="20" cy="20" r="9.500" data-in="" />{on ? <path d="m15.500 20.200 3.200 3.200 6-6.400" fill="none" strokeWidth="2.800" strokeLinecap="round" strokeLinejoin="round" /> : <path d="M20 15.500v9M15.500 20h9" fill="none" strokeWidth="2.800" strokeLinecap="round" />}</svg>;
}

/** El informe: quiénes vienen, hasta dónde pueden llegar y a quiénes se les pone una ficha. */
export function Prospects({ c, onChange }: { c: Career; onChange: (c: Career) => void }) {
    const see = useEscala(), y = youthOf(c), left = betsLeft(c), [open, setOpen] = useState<string | null>(null), [said, setSaid] = useState<string | null>(null), kid = y.kids.find((p) => p.id === open), label = (p: Kid) => { const id = divisionOf(c.sport, p, y.base); return youthNames(c).find((d) => d.id === id)!.label; };
    const list = y.kids.slice().sort((a, b) => b.pot - a.pot || ovr(b) - ovr(a) || a.id.localeCompare(b.id)), block = kid && riseBlock(c, kid);
    const flip = (p: Kid) => { setSaid(null); onChange(bet(c, p.id)); }, stuck = (p: Kid) => !y.bets.includes(p.id) && left < 1;
    const am = !!c.am, chipText = (p: Kid) => (am ? (y.bets.includes(p.id) ? 'Dejar de seguirlo' : c.closed ? 'Volvés a elegir el año que viene' : left < 1 ? `Ya seguís a ${BETS}` : 'Seguir de cerca') : y.bets.includes(p.id) ? 'Sacarle la ficha' : c.closed ? 'Las fichas vuelven el año que viene' : left < 1 ? 'No te quedan fichas' : 'Ponerle una ficha');
    return <>
        <div className={n.head}><span aria-hidden="true">{Array.from({ length: BETS }, (_, i) => <Chip key={i} star={am} on={i < BETS - left} />)}</span>
            <p role="status">{said ? <b>{said}</b> : am ? <><b>{`Seguís de cerca a ${BETS - left} de ${BETS}.`}</b> {`Crecen más rápido. Desde los 18, subís a Primera hasta ${SUBIR} por año; al cerrar la temporada suben más.`}</> : <><b>{c.closed ? 'Las fichas vuelven con la próxima temporada.' : left ? `Te ${left === 1 ? 'queda' : 'quedan'} ${left} de ${BETS} fichas.` : 'Ya pusiste todas tus fichas.'}</b> Con una ficha crecen más rápido y, desde los 18, los subís a Primera cuando quieras.</>}</p></div>
        <ul className={n.kids} aria-label="Prospectos">{list.map((p) => { const r = reportOf(c.sport, p, y.base), on = y.bets.includes(p.id), up = see(ovr(p)) - see(p.was); return <li key={p.id} data-on={on || undefined}>
            <button type="button" className={n.kid} onClick={() => setOpen(p.id)}><b>{see(ovr(p))}{up > 0 && <i>+{up}</i>}</b><span><strong>{nameOf(p)}</strong><small>{POS_LABEL[p.pos]} · {p.age} años</small><small>{label(p)}</small></span><em className={n.grade} data-grade={r.grade}><span>Techo {see(p.pot)}</span>{r.verdict}</em></button>
            <button type="button" className={n.put} aria-pressed={on} disabled={stuck(p)} aria-label={`${chipText(p)}: ${nameOf(p)}`} onClick={() => flip(p)}><Chip star={am} on={on} size={34} /></button></li>; })}</ul>
        {kid && <Sheet wide title={nameOf(kid)} onClose={() => setOpen(null)}><KidFile c={c} p={kid} label={label(kid)} onChange={onChange}>
            <button type="button" className={y.bets.includes(kid.id) ? s.alt : s.go} disabled={stuck(kid)} onClick={() => flip(kid)}>{chipText(kid)}</button>
            <button type="button" className={y.bets.includes(kid.id) && !block ? s.go : s.alt} disabled={!!block} onClick={() => { onChange(raise(c, kid.id)); setSaid(`${nameOf(kid)} ya está en el plantel de Primera.`); setOpen(null); }}>{block ?? 'Subir a Primera'}</button>
        </KidFile></Sheet>}
    </>;
}
/** La ficha de un juvenil: lo que tiene, lo que le falta y qué se puede hacer. */
function KidFile({ c, p, label, onChange, children }: { c: Career; p: Kid; label: string; onChange: (c: Career) => void; children: ReactNode }) {
    const see = useEscala(), r = reportOf(c.sport, p, youthOf(c).base), up = see(ovr(p)) - see(p.was);
    return <div className={k.player}>
        <div><StarCard sport={c.sport} female={c.gender === 'f'} kit={c.you.kit} p={p}><span>{label}</span></StarCard>
            <div className={s.facts}><span><b>{see(p.pot)}</b>puede llegar</span>{up > 0 && <span><b>+{up}</b>este año</span>}</div>
            <PlayerName key={p.id} p={p} onSave={(a, b) => onChange(renamePlayer(c, p.id, a, b))} /></div>
        <div><p className={`${n.verdict} ${n.grade}`} data-grade={r.grade}><strong>{r.verdict}</strong><span>{r.ready}. {r.text}</span></p>
            <ul className={n.skills}>{SKILL_KEYS.map((q) => <li key={q}><span>{skillLabel(c.sport, p.pos, q)}</span><b>{see(p.sk[q])}</b><i><u style={{ width: `${see(p.sk[q])}%` }} /></i></li>)}</ul>
            <div className={n.acts}>{children}</div></div>
    </div>;
}
