/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { nameOf, ovr, POS_LABEL } from '@/features/primera/data/model';
import { clubOf, shownIn, type Career } from '@/features/primera/season/club';
import { costoJoker, opciones, sinJoker, traerJoker } from '@/features/primera/season/joker';
import { Sheet } from './menu';
import s from './game.module.css';
import k from './menu.module.css';

/** A quién traer mientras dura una lesión larga. Con varios lesionados, se elige primero por cuál. */
export default function Joker({ c, onChange, onClose }: { c: Career; onChange: (c: Career) => void; onClose: () => void }) {
    const rotos = sinJoker(c), [id, setId] = useState(rotos.length === 1 ? rotos[0].id : ''), roto = rotos.find((p) => p.id === id), l = id ? opciones(c, id) : [], see = shownIn(c);
    if (!roto) return <Sheet title="Joker médico" onClose={onClose}><p className={s.note}>¿Por quién traés un reemplazo?</p><ul className={k.shop}>{rotos.map((p) => <li key={p.id}><button type="button" onClick={() => setId(p.id)}><b>{see(ovr(p))}</b><span>{nameOf(p)}<small>{POS_LABEL[p.pos]}</small></span><em>{`${p.inj} fechas afuera`}</em></button></li>)}</ul></Sheet>;
    return <Sheet title="Joker médico" onClose={onClose}>
        <p className={s.note}>{`${nameOf(roto)} no juega por ${roto.inj} ${roto.inj === 1 ? 'fecha' : 'fechas'}. El que elijas ocupa un lugar extra en el plantel y se va cuando él vuelva.`}</p>
        <ul className={k.shop}>{l.map(({ p, club, baja }) => { const v = costoJoker(p), falta = v - c.credits; return <li key={`${club}-${p.id}`}><button type="button" disabled={falta > 0} onClick={() => { const n = traerJoker(c, id, club); if (n !== c) { onChange(n); onClose(); } }}><b>{see(ovr(p))}</b><span>{nameOf(p)}<small>{POS_LABEL[p.pos]} · {p.age} · {clubOf(c, club).name}</small></span><em data-ok={falta <= 0 || undefined}>{falta > 0 ? `Faltan ${falta} créditos` : `${v} créditos`}<small>{baja === 1 ? 'Una división abajo' : 'Dos divisiones abajo'}</small></em></button></li>; })}</ul>
        {!l.length && <p className={s.empty}>No hay nadie de su puesto en las divisiones de abajo.</p>}
    </Sheet>;
}
