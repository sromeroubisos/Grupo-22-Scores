/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { POS_LABEL, type MatchTeam } from '@/features/primera/data/model';
import type { Match, Side } from '@/features/primera/match/core';
import { detalle, figuraDe, puntuaciones, type Fila } from '@/features/primera/season/puntuaciones';
import Nota from './Nota';
import { Crest } from './ui';
import s from './puntuaciones.module.css';

/** La pelota del deporte: el botón de las puntuaciones. */
export const Pelota = ({ sport }: { sport: Match['sport'] }) => sport === 'rugby'
    ? <svg className={s.pelota} viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20c-2-6 1-12 6-15 3.500-2 7-2 10-1 1 3 1 6.500-1 10-3 5-9 8-15 6z" /><path d="M9 15l6-6M10 11.500l2.500 2.500M12 9.500l2.500 2.500" /></svg>
    : <svg className={s.pelota} viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M8 9h.1M12 8h.1M16 9h.1M8 13h.1M12 12h.1M16 13h.1M10 16.500h.1M14 16.500h.1" /></svg>;

type Club = Pick<MatchTeam, 'id' | 'name' | 'kit'>;
/** Las del partido que se está jugando. */
export default function Puntuaciones({ m, mio, ...r }: { m: Match; home: Club; away: Club; propio: Side | -1; mio?: { id: string; nota: number }; onBack: () => void }) {
    const [todas] = useState(() => puntuaciones(m, mio));
    return <Planteles {...r} sport={m.sport} todas={todas} gano={m.over ? (m.winner() as Side | -1) : -1} mio={mio?.id} />;
}
/** Qué sacó cada uno: un equipo por vez, en dos columnas, y abajo lo que hizo el que se toca. */
export function Planteles({ sport, todas, gano, home, away, propio, mio, onBack }: { sport: Match['sport']; todas: [Fila[], Fila[]]; gano: Side | -1; home: Club; away: Club; /** El tuyo, para mostrarlo primero. */ propio: Side | -1; /** Quién está elegido al abrir. */ mio?: string; onBack: () => void }) {
    const [fig] = useState(() => figuraDe(todas, gano));
    const [lado, setLado] = useState<Side>(propio < 0 ? 0 : (propio as Side)), l = todas[lado], [id, setId] = useState<string | null>(mio ?? null);
    const ver = l.find((q) => q.id === id) ?? (fig?.side === lado ? l.find((q) => q.id === fig.id) : undefined) ?? l.slice().sort((a, b) => (b.nota ?? 0) - (a.nota ?? 0) || a.num - b.num)[0];
    const fila = (q: Fila) => <li key={q.id}><button type="button" aria-pressed={q.id === ver?.id} onClick={() => setId(q.id)}><u>{q.num}</u><b translate="no">{q.name}</b>
        {fig?.id === q.id && <i className={s.figura} role="img" aria-label="Figura del partido" title="Figura del partido">★</i>}
        {q.n > 0 && <i title={sport === 'rugby' ? 'Tries' : 'Goles'}>{sport === 'rugby' ? 'T' : 'G'}{q.n > 1 && q.n}</i>}{q.q.asistencias > 0 && <i data-a title="Asistencias">A{q.q.asistencias > 1 && q.q.asistencias}</i>}
        {q.nota === null ? <em aria-label="Jugó poco">–</em> : <Nota v={q.nota} />}</button></li>;
    return <div className={s.todo}>
        <div className={s.clubes} role="group" aria-label="De qué club">{([home, away] as const).map((t, i) => <button key={t.id} type="button" data-first={i === lado || undefined} aria-pressed={i === lado} onClick={() => { setLado(i as Side); setId(null); }}><Crest id={t.id} name={t.name} kit={t.kit} size={24} /><span>{t.name}</span></button>)}</div>
        <ol className={s.lista} style={{ gridTemplateRows: `repeat(${Math.ceil(l.length / 2)}, auto)` }}>{l.map(fila)}</ol>
        {ver && <div className={s.que} aria-live="polite"><strong><span translate="no">{ver.name}</span><small>{POS_LABEL[ver.pos]}</small></strong><dl>{detalle(sport, ver).map((d) => <div key={d.label}><dt>{d.label}</dt><dd>{d.v}</dd></div>)}</dl></div>}
        <button type="button" className={s.volver} onClick={onBack}>Volver al resultado</button>
    </div>;
}
