/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState, type ReactNode } from 'react';
import { awayWord, boardName, juegaDe, leido, nameOf, ovr, ovrAt, POS_LABEL, slotsOf, type Kit, type Player, type Sport } from '@/features/primera/data/model';
import type { Cielo as Tipo } from '@/features/primera/season/clima';
import { Cielo } from './Clima';
import { useEscala } from './escala';
import { CartaChica, type CardOf } from './PackOpening';
import Puesto from './Puesto';
import { Shirt } from './Shirt';
import q2 from './clima.module.css';
import s from './game.module.css';
import k from './menu.module.css';
import m from './modes.module.css';

/** Cuánto le queda en las piernas, o cuánto falta para que vuelva. */
export function Energy({ p }: { p: Player }) { return p.inj ? <em className={s.hurt}>{awayWord(p)}: {p.inj} {p.inj === 1 ? 'fecha' : 'fechas'}</em> : <i className={s.energy} title={`Energía ${p.energy}`}><u data-low={p.energy < 60 || undefined} style={{ width: `${p.energy}%` }} /></i>; }

/** El nombre de un jugador, para cambiarlo sin salir de la ficha: la inicial y el apellido. */
export function PlayerName({ p, onSave }: { p: Player; onSave: (first: string, last: string) => void }) {
    const [on, setOn] = useState(false), [first, setFirst] = useState(''), [last, setLast] = useState(''), was = p.aka, [inicial, apellido] = leido(p);
    const open = () => { setFirst(inicial); setLast(apellido); setOn(true); }, save = (a: string, b: string) => { onSave(a, b); setOn(false); };
    if (!on) return <button type="button" className={s.alt} onClick={open}>Cambiar el nombre</button>;
    return <form className={`${s.fields} ${m.rename}`} onSubmit={(e) => { e.preventDefault(); if (first === inicial && last === apellido) setOn(false); else if (last.trim()) save(first, last); }}>
        <label>Inicial<input value={first} maxLength={1} autoComplete="off" onChange={(e) => setFirst(e.target.value)} /></label>
        <label>Apellido<input value={last} maxLength={20} autoComplete="off" onChange={(e) => setLast(e.target.value)} /></label>
        <button type="submit" className={s.go} disabled={!last.trim()}>{last.trim() ? 'Guardar' : 'Falta el apellido'}</button>
        <button type="button" className={s.alt} onClick={() => setOn(false)}>Cancelar</button>
        {was && <button type="button" className={s.alt} onClick={() => save(...was)}>Volver a {nameOf({ first: was[0], last: was[1] })}</button>}
    </form>;
}

/** En la cancha de un celular chico no entra la inicial sin cortar el apellido: ahí va el apellido solo. */
const PizarraNombre = ({ p }: { p: Player }) => { const t = boardName(p), i = leido(p)[0]; return i ? <><small>{i}. </small>{t.slice(i.length + 2)}</> : <>{t}</>; };

/** El equipo: los titulares sobre la cancha y los suplentes al costado. Lo usan Mi Club y el editor de equipos. */
export function TeamBoard({ velo, cielo, cartas, sport, formation, squad, kit, female, sel, onTap, onClear, blocked, live, day, children }: { /** Lo que se estima del que todavía no se conoce, o null. */ velo?: (p: Player) => string | null; /** Cómo viene cada uno, si hay con qué saberlo. */ cielo?: (p: Player) => Tipo | undefined; /** Cada uno con su carta, en vez de la camiseta. */ cartas?: CardOf; sport: Sport; formation: string; squad: Player[]; kit: Kit; female?: boolean; /** El lugar elegido, o -1. */ sel: number; onTap: (i: number) => void; onClear?: () => void; blocked?: (i: number) => boolean; /** Muestra cansancio, lesiones y suspensiones. */ live?: boolean; /** Cuántos entran en la planilla del partido, si hay más gente. */ day?: number; /** Lo que va arriba del banco. */ children?: ReactNode }) {
    const slots = slotsOf(sport, formation), S = slots.length, see = useEscala(), ve = (p: Player) => { const t = cielo?.(p); return t === 'nubes' ? undefined : t; };
    return <div className={k.team}>
        <div className={k.pitch} data-cartas={!!cartas || undefined} data-seven={S === 7 || undefined} role="group" aria-label="Titulares" onClick={(e) => { if (e.target === e.currentTarget) onClear?.(); }}>{slots.map((q, j) => {
            const p = squad[j], v = see(ovrAt(p, q.pos)), off = !juegaDe(p, q.pos), low = !!live && !p.inj && p.energy < 60, hurt = !!live && !!p.inj;
            return <button key={j} type="button" aria-pressed={sel === j} disabled={blocked?.(j)} style={{ left: `${7 + q.x * 88}%`, top: `${S === 7 ? Math.min(84, 50 + q.z * 60) : 50 + q.z * 44}%` }} onClick={() => onTap(j)} aria-label={`${nameOf(p)}, ${POS_LABEL[q.pos]}, ${velo?.(p) ?? v}${off ? ', fuera de puesto' : ''}${low ? ', cansado' : ''}${hurt ? `, ${p.sel === 'SRA' ? 'en el Super Rugby Américas' : p.sel ? 'con su selección' : p.ban ? 'con suspensión' : 'con lesión'}, ${p.inj} ${p.inj === 1 ? 'fecha' : 'fechas'} afuera` : ''}`}>
                {cartas ? <i className={k.enCarta}><CartaChica c={cartas} p={p} v={v} off={off} /></i> : <><Shirt kit={kit} female={female} sport={sport} size={60} back={sport === 'rugby'} number={sport === 'rugby' ? j + 1 : undefined} /><b data-off={off || undefined}>{velo?.(p) ? '?' : v}</b></>}<span translate="no"><PizarraNombre p={p} /></span>{low && <Energy p={p} />}{hurt && <em>{p.sel === 'SRA' ? 'SRA' : p.sel ? 'Selec.' : p.ban ? 'Susp.' : 'Lesión'} {p.inj}</em>}{ve(p) && <span className={q2.enCancha}><Cielo de={ve(p)!} size={14} solo /></span>}</button>;
        })}</div>
        <div className={k.bench}><div className={k.benchHead}>{children}</div>
            <ul aria-label="Suplentes" data-cartas={!!cartas || undefined}>{squad.slice(S).map((q, n) => <li key={q.id}><button type="button" aria-pressed={sel === S + n} disabled={blocked?.(S + n)} onClick={() => onTap(S + n)}>{cartas && <i className={k.enCarta}><CartaChica c={cartas} p={q} v={see(ovr(q))} /></i>}{!cartas && <b>{velo?.(q) ? '?' : see(ovr(q))}</b>}<span>{nameOf(q)}{ve(q) && <span className={q2.enBanco}><Cielo de={ve(q)!} size={17} solo /></span>}<small><Puesto p={q} /> · {day && S + n >= day ? 'afuera de los ' + day : `${q.age} años`}</small></span>{live && (q.inj || q.energy < 80) && <Energy p={q} />}</button></li>)}</ul></div>
    </div>;
}
