/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { COMPLEMENTOS, otroPuesto, porAprender, POS_LABEL, susPuestos, tercerPuesto, type Player, type Pos } from '@/features/primera/data/model';
import { aprender, aprenderBlock, aprenderCosto, type Career } from '@/features/primera/season/club';
import { Stepper } from './menu';
import s from './game.module.css';
import k from './menu.module.css';

const nada = { id: '', label: 'Ningún otro puesto' };
/** Elegir a mano los otros puestos de un jugador: hasta dos más, de los que se complementan con el suyo. */
export function EligePuestos({ p, onSet }: { p: Player; onSet: (q: { pos2: Pos | null; pos3: Pos | null }) => void }) {
    const dos = otroPuesto(p), tres = tercerPuesto(p), l = COMPLEMENTOS[p.pos], con = (q: Pos | null, no?: Pos | null) => [nada, ...[...l, ...(q && !l.includes(q) ? [q] : [])].filter((x) => x !== no).map((x) => ({ id: x, label: POS_LABEL[x] }))];
    if (!l.length) return null;
    return <><Stepper label="También juega de" value={dos ?? ''} onChange={(x) => onSet({ pos2: (x || null) as Pos | null, pos3: x && x !== tres ? tres : null })} options={con(dos)} />
        {dos && l.length > 1 && <Stepper label="Y también de" value={tres ?? ''} onChange={(x) => onSet({ pos2: dos, pos3: (x || null) as Pos | null })} options={con(tres, dos)} />}</>;
}
/** Enseñarle otro puesto a uno del plantel. */
export function AprendePuesto({ c, p, onChange }: { c: Career; p: Player; onChange: (c: Career) => void }) {
    const l = porAprender(p), [pos, setPos] = useState<Pos | undefined>(l[0]), on = pos && l.includes(pos) ? pos : l[0], ya = susPuestos(p), { fechas, cuesta } = aprenderCosto(c, p), why = aprenderBlock(c, p);
    if (p.ap) return <p className={s.note}>{`Aprende a jugar de ${POS_LABEL[p.ap.pos].toLowerCase()}. ${p.ap.n === 1 ? 'Le falta 1 fecha.' : `Le faltan ${p.ap.n} fechas.`} Si juega ahí, aprende el doble de rápido.`}</p>;
    if (!on) return null;
    return <div className={k.aprende}><Stepper label="Aprender otro puesto" value={on} onChange={(x) => setPos(x as Pos)} options={l.map((x) => ({ id: x, label: POS_LABEL[x] }))} />
        <button type="button" className={s.alt} disabled={!!why} onClick={() => onChange(aprender(c, p.id, on))}>{why ?? (c.ut ? `Enseñarle: ${cuesta === 1 ? '1 mejora' : `${cuesta} mejoras`}` : `Enseñarle: ${cuesta} puntos`)}</button>
        <p className={s.note}>{`Lleva ${fechas} fechas. Si juega ahí, aprende el doble de rápido.`}{ya.length > 2 && ` Deja de jugar de ${POS_LABEL[ya[2]].toLowerCase()}: son tres como mucho.`}</p></div>;
}
