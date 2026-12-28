/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import type { CSSProperties } from 'react';
import { nameOf, POS_LABEL, type Player } from '@/features/primera/data/model';
import type { Career } from '@/features/primera/season/club';
import { ANTES, CIELOS, climaDe, conComa, ULTIMOS, type Cielo as Tipo, type Clima as Dato } from '@/features/primera/season/clima';
import s from './game.module.css';
import q from './clima.module.css';

const NUBE = 'M7 17a4 4 0 0 1 .4-8 5.4 5.4 0 0 1 10.3 1.3A3.4 3.4 0 0 1 17.5 17Z', RAYOS = 'M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1';
/** El dibujo del clima. `solo`: no hay texto al lado que lo nombre. */
export function Cielo({ de, size = 24, solo }: { de: Tipo; size?: number; solo?: boolean }) {
    return <svg className={q.cielo} viewBox="0 0 24 24" width={size} height={size} {...(solo ? { role: 'img', 'aria-label': CIELOS[de] } : { 'aria-hidden': true })}>
        {de === 'sol' && <><path d={RAYOS} stroke="#ffc928" strokeWidth="2.2" strokeLinecap="round" /><circle cx="12" cy="12" r="5.4" fill="#ffc928" /></>}
        {de === 'claro' && <><circle cx="15.5" cy="8.5" r="5" fill="#ffc928" /><path d={NUBE} fill="#eef3f5" transform="translate(-2 3)" /></>}
        {de === 'nubes' && <path d={NUBE} fill="#b9c6cc" />}
        {de === 'lluvia' && <><path d={NUBE} fill="#b9c6cc" transform="translate(0 -4)" /><path d="M8 15.5l-1.4 4M12.4 15.5l-1.4 4M16.8 15.5l-1.4 4" stroke="#6cb8ff" strokeWidth="2" strokeLinecap="round" /></>}
        {de === 'tormenta' && <><path d={NUBE} fill="#8d9aa6" transform="translate(0 -4)" /><path d="M13.4 12l-4 5.4h3l-1.4 5 5-6.6h-3.1l1.6-3.8Z" fill="#ffc928" /></>}
    </svg>;
}
/** El clima de uno del plantel. */
export const climaEn = (c: Career, p: Player): Dato | null => climaDe(c.files[p.id]?.ul);
const signo = (v: number) => (v > 0 ? `+${conComa(v)}` : v < 0 ? `−${conComa(-v)}` : '0');

/** Todo el plantel, los que vienen en alza y los que vienen en baja. */
export function ClimaPlantel({ c, onOpen }: { c: Career; onOpen: (p: Player) => void }) {
    const l = c.squad.flatMap((p) => { const d = climaEn(c, p); return d ? [{ p, d }] : []; }).sort((a, b) => b.d.dif - a.d.dif || a.p.id.localeCompare(b.p.id)), falta = c.squad.length - l.length;
    const lado = (title: string, r: typeof l, nada: string) => <div><h3>{title}</h3>{r.length ? <ul className={q.lista}>{r.map(({ p, d }) => <li key={p.id}><button type="button" onClick={() => onOpen(p)}><Cielo de={d.cielo} size={34} /><span><b translate="no">{nameOf(p)}</b><small>{POS_LABEL[p.pos]} · {CIELOS[d.cielo]}</small></span><em data-up={d.dif > 0 || undefined} data-down={d.dif < 0 || undefined}>{signo(d.dif)}</em></button></li>)}</ul> : <p className={s.note}>{nada}</p>}</div>;
    if (!l.length) return <p className={s.lead}>Todavía no hay clima. Aparece cuando un jugador suma {ULTIMOS + ANTES} partidos en la cancha: los simulados no cuentan.</p>;
    return <><div className={q.arriba}><p className={s.note}>Sus últimos {ULTIMOS} partidos contra cómo venía antes. No cambia lo que rinde.</p></div>
        <div className={s.cols}>{lado('En alza', l.filter((x) => x.d.dif > 0), 'Nadie por ahora.')}{lado('En baja', l.filter((x) => x.d.dif <= 0).reverse(), 'Nadie por ahora.')}</div>
        {falta > 0 && <p className={s.note}>A {falta} {falta === 1 ? 'jugador le faltan' : 'jugadores les faltan'} partidos para compararlos.</p>}</>;
}
/** Los puntajes de uno, partido por partido. */
export function Puntajes({ l }: { l: number[] | undefined }) {
    if (!l?.length) return null; const d = climaDe(l);
    return <div className={q.puntajes}><p>{d ? <><Cielo de={d.cielo} size={26} /><b>{CIELOS[d.cielo]}</b><span>{conComa(d.hoy)} en los últimos {ULTIMOS}, {conComa(d.antes)} antes</span></> : <b>Sus últimos partidos</b>}</p>
        <ol aria-label="Puntaje de cada partido, del más viejo al más nuevo">{l.map((v, i) => <li key={i} data-hoy={i >= l.length - ULTIMOS || undefined}><small>{conComa(v)}</small><i style={{ '--v': v / 10 } as CSSProperties} /></li>)}</ol></div>;
}
