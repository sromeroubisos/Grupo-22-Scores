/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { findClub, nameOf, ovr, POS_LABEL, type Pos } from '@/features/primera/data/model';
import { advise, DRAFT_ROUNDS, draftOver, draftTurns, left, onClock, worthOf } from '@/features/primera/season/draft';
import { clubOf, draftBlock, draftPick, ME, type Career } from '@/features/primera/season/club';
import { NEED } from '@/features/primera/season/plantel';
import { at } from './StartPlan';
import { Crest, useBack } from './ui';
import s from './game.module.css';
import n from './start.module.css';

/** El draft de fin de temporada: los equipos eligen por turno, del último al campeón. */
export default function DraftRoom({ c, onChange, onBack }: { c: Career; onChange: (c: Career) => void; onBack: () => void }) {
    const d = c.draft!.now!, [on, setOn] = useState<string | null>(null), [pos, setPos] = useState<Pos | 'todos'>('todos'), over = draftOver(d), size = d.order.length, round = Math.min(DRAFT_ROUNDS, Math.floor(d.at / size) + 1), why = over ? null : draftBlock(c);
    const best = over ? undefined : advise(d, c.squad), pick = left(d).find((q) => q.p.id === on), team = (id: string) => clubOf(c, id), of = (id: string | null) => d.pool.find((q) => q.p.id === id);
    const shown = left(d).sort((a, b) => worthOf(b.p) - worthOf(a.p) || a.p.id.localeCompare(b.p.id)).filter((q) => pos === 'todos' || q.p.pos === pos);
    // Mientras se juega, la vuelta en curso; al terminar, todo lo que eligió tu equipo.
    const from = over ? 0 : (round - 1) * size, turns = Array.from({ length: over ? draftTurns(d) : size }, (_, i) => from + i).filter((i) => !over || d.order[i % size] === ME);
    const take = (id: string | null) => { setOn(null); onChange(draftPick(c, id)); };
    useBack(onBack);
    return <section className={s.quick}>
        <header className={s.bar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>{over ? 'Terminó el draft' : `Draft: vuelta ${round} de ${DRAFT_ROUNDS}`}</h2></header>
        <div className={s.setup}>
            <p className={s.note} role="status">{over ? 'Los que elegiste ya están en tu plantel, con contrato por tres temporadas.' : onClock(d) === ME ? `Te toca elegir. Es el turno ${d.at + 1} de ${draftTurns(d)}.` : 'Esperá tu turno.'}</p>
            <ol key={round} className={n.turns} aria-label={over ? 'Tus elecciones' : 'Turnos de la vuelta'}>{turns.map((i, k) => { const id = d.order[i % size], q = i < d.at ? of(d.log[i]) : null; return <li key={i} data-me={id === ME || undefined} style={at(k)}><u>{i + 1}</u><Crest id={id} name={team(id).name} kit={team(id).kit} size={24} /><span>{q ? nameOf(q.p) : i < d.at ? 'Pasó' : team(id).name}</span><em>{q ? `${q.p.pos} · ${ovr(q.p)}` : i === d.at ? 'Elige' : ''}</em></li>; })}</ol>
        </div>
        <div className={s.picker} data-tall>
            {!over && <div className={n.pos} role="group" aria-label="Puestos"><button type="button" aria-pressed={pos === 'todos'} onClick={() => setPos('todos')}>Todos</button>{NEED.map(([p]) => <button key={p} type="button" aria-pressed={pos === p} aria-label={POS_LABEL[p]} onClick={() => setPos(p)}>{p}</button>)}</div>}
            <ul key={`${pos}-${d.at}`} className={n.people} aria-label={over ? 'Los que nadie eligió' : 'Se presentan al draft'}>{shown.map((q, i) => <li key={q.p.id} data-hint={q === best || q.p.id === best?.p.id || undefined} style={at(i)}><button type="button" disabled={over} aria-pressed={on === q.p.id} onClick={() => setOn(on === q.p.id ? null : q.p.id)}><b>{ovr(q.p)}</b><span>{nameOf(q.p)}<small>{POS_LABEL[q.p.pos]} · {q.club ? findClub('rugby', q.club)?.name : 'Universidad'} · {q.p.age} años</small></span><em>{q.p.id === best?.p.id ? 'El que más te sirve' : ''}<small>puede llegar a {q.p.pot}</small></em></button></li>)}</ul>
            {!shown.length && <p className={s.empty}>No queda nadie en ese puesto.</p>}
        </div>
        <div className={s.dock} data-pair={over ? undefined : true}>{over ? <button type="button" className={s.go} onClick={onBack}>Seguir</button> : <><button type="button" className={s.alt} onClick={() => take(null)}>Pasar</button><button type="button" className={s.go} disabled={!!why || !pick} onClick={() => take(on)}>{why ?? (pick ? `Elegir a ${nameOf(pick.p)}` : 'Tocá a un jugador')}</button></>}</div>
    </section>;
}
