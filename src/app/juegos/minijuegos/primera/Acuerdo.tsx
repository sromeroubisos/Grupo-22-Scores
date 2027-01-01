/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import type { Player } from '@/features/primera/data/model';
import { citado, cobra, enSra, type Career } from '@/features/primera/season/club';
import { hayFirma } from '@/features/primera/season/firma';
import s from './game.module.css';

/** En la ficha de uno del plantel: lo que cobra y lo que se le prometió. */
export default function Acuerdo({ c, p }: { c: Career; p: Player }) {
    if (!hayFirma(c)) return null;
    const q = c.files[p.id]?.cl, sel = enSra(c) ? citado(c, p) : null;
    return <><p className={s.note}>{cobra(c, p)}</p>
        {sel && <p className={s.note}>{`Los ${sel.nombre} lo tienen en cuenta: ${sel.pj} partidos este año, ${sel.tit} de titular.`} {`Con eso llega a ${sel.usd} dólares por mes: la diferencia la paga su unión.`}</p>}
        {q && <p className={s.note}>{`Tiene que jugar el ${Math.round(q.n * 100)}% de los partidos: lleva ${Math.round(q.v)} de ${q.t}.`} {`La multa es de ${q.m} créditos.`}</p>}</>;
}
