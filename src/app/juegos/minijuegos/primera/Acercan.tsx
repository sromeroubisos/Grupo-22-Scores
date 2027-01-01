/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { nameOf, ovr, POS_LABEL } from '@/features/primera/data/model';
import { ALTAS, dejan, promesas, proxima, queSiga, SALVAR, sumarBlock, sumarse, tope, type Viene } from '@/features/primera/season/acercan';
import { shownIn, type Career } from '@/features/primera/season/club';
import { Sheet } from './menu';
import s from './game.module.css';
import n from './acercan.module.css';

/* En un club amateur no se compra a nadie: se acercan tres y se suma a uno. */

const TIPO: Record<Viene['k'], string> = { juega: 'Quiere jugar', amigo: 'De confianza', pibe: 'Viene a estudiar' };
const pide = (v: Viene) => (v.k === 'juega' ? `Si no juega ${v.n} partidos este año, se va.` : v.k === 'pibe' ? `Se queda ${v.est} temporadas, quizá más.` : 'No pide nada.');
export default function Acercan({ c, onChange }: { c: Career; onChange: (c: Career) => void }) {
    const [done, setDone] = useState(''), see = shownIn(c), am = c.am!, falta = proxima(c), l = promesas(c), cuando = c.closed ? 'Terminó la temporada.' : falta === 1 ? 'Después del próximo partido se acercan otros tres.' : `En ${falta} partidos se acercan otros tres.`;
    return <div className={n.sumar}>
        <p role="status">{done && <><b>{done}</b> </>}<span>{`Sumaste ${am.got} de ${ALTAS} este año.`}</span> <span>{cuando}</span></p>
        {!c.closed && am.got < ALTAS && c.market.length > 0 && c.squad.length >= tope(c).sumar && <p>{`Son ${c.squad.length} y se puede sumar hasta ${tope(c).sumar - 1}. En Plantel, bajá a un suplente a la Intermedia o dale el pase.`}</p>}
        {c.market.length > 0 ? <ul className={n.tres} aria-label="Se acercaron al club">{c.market.map((p) => { const v = am.who[p.id]; if (!v) return null; const why = sumarBlock(c, p.id), best = Math.max(0, ...c.squad.filter((q) => q.pos === p.pos).map(ovr)); return <li key={p.id} data-k={v.k}>
            <header><b>{see(ovr(p))}</b><span><strong>{nameOf(p)}</strong><small>{POS_LABEL[p.pos]} · {p.age}</small></span></header>
            <em>{TIPO[v.k]}</em>
            <p><span>{v.why}</span> <span>{pide(v)}</span></p>
            <small>{p.pot > ovr(p) + 4 ? `Puede llegar a ${see(p.pot)}.` : best ? `Tu mejor ahí vale ${see(best)}.` : 'No tenés a nadie en ese puesto.'}</small>
            <button type="button" className={s.go} disabled={!!why} onClick={() => { onChange(sumarse(c, p.id)); setDone(`${nameOf(p)} ya entrena con el plantel.`); }}>{why ?? 'Sumar'}</button></li>; })}</ul>
            : !done && <p className={s.empty}>Hoy no hay nadie nuevo en el club.</p>}
        {l.length > 0 && <ul className={n.prom} aria-label="Lo que prometiste">{l.map((p) => { const q = c.files[p.id].prom!; return <li key={p.id} data-av={q.av || undefined}>{`${nameOf(p)}: jugó ${q.v} de los ${q.n} partidos prometidos.`}</li>; })}</ul>}
    </div>;
}
/** Al cerrar el año: quiénes casi no jugaron y dejan de venir. A dos se les puede pedir que sigan. */
export function DejanSheet({ c, onChange, onClose }: { c: Career; onChange: (c: Career) => void; onClose: () => void }) {
    const l = dejan(c), on = c.am?.siguen ?? [], see = shownIn(c);
    return <Sheet title="Dejan de venir" onClose={onClose}><div className={s.stack}>
        <p className={s.note}>{`Jugaron poco y se van sin ruido. Podés pedirle a ${SALVAR} que sigan.`}</p>
        <ul className={n.dejan}>{l.map((p) => { const si = on.includes(p.id); return <li key={p.id} data-si={si || undefined}><b>{see(ovr(p))}</b><span><strong>{nameOf(p)}</strong><small>{POS_LABEL[p.pos]} · {p.age} años</small></span><button type="button" className={s.alt} aria-pressed={si} disabled={!si && on.length >= SALVAR} onClick={() => onChange(queSiga(c, p.id))}>{si ? 'Se queda' : 'Que siga'}</button></li>; })}</ul>
        <button type="button" className={s.go} onClick={onClose}>Listo</button>
    </div></Sheet>;
}
/** Lo que cambió en el plantel al empezar un año nuevo. */
export function Cambios({ c }: { c: Career }) {
    const q = c.cierre; if (!q) return null;
    const l = ([['Suben de juveniles', q.suben], ['Se recibieron y se quedan', q.quedan], ['Se recibieron y vuelven a su ciudad', q.vuelven], ['Dejaron de venir', q.dejan], ['Se fueron porque no jugaron lo prometido', q.promesa], ['Se fueron, como habían avisado', q.vida], ['Pasaron al profesionalismo', q.pro ?? []]] as [string, string[]][]).filter(([, v]) => v.length);
    return l.length ? <div><h3>El plantel</h3><ul className={n.cambios}>{l.map(([t, v]) => <li key={t}><b>{t}</b><span>{v.join(', ')}</span></li>)}</ul></div> : null;
}
