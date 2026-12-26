/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useMemo } from 'react';
import type { Kit, MatchTeam, Sport } from '@/features/primera/data/model';
import type { Result } from '@/features/primera/season/league';
import { scorers, topBy, topWork, works, type Mark, type Work } from '@/features/primera/season/scorers';
import { Crest } from './ui';
import s from './game.module.css';
import m from './modes.module.css';

/** Las tablas de goleo de un torneo: en rugby, por puntos y por tries. */
export default function Scorers({ sport, female, results, squad, seed, name, kit, mine, onPlayer }: { /** Abre la ficha de uno. */ onPlayer?: (team: string, id: string) => void; sport: Sport; female: boolean; results: Result[]; squad: (id: string) => MatchTeam; seed: number; name: (id: string) => string; kit: (id: string) => Kit; /** Tu equipo, para marcar a los tuyos. */ mine?: string[] }) {
    // Rearmar los planteles es caro: solo cuando se jugó algo nuevo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const all = useMemo(() => scorers(sport, results, squad, seed), [sport, results, seed]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const done = useMemo(() => works(sport, results, squad, seed), [sport, results, seed]);
    if (!all.length) return <p className={s.note}>Todavía no anotó nadie. La tabla se arma con la primera fecha.</p>;
    const rows = (title: string, l: { id: string; name: string; team: string; v: number }[], unit: string) => <div><h3>{title}</h3><ol className={m.scorers}>{l.map((q, i) => <li key={`${q.team}-${q.id}`} data-me={mine?.includes(q.team) || undefined}><u>{i + 1}</u><Crest id={q.team} name={name(q.team)} kit={kit(q.team)} size={24} /><span>{onPlayer ? <button type="button" className={m.link} onClick={() => onPlayer(q.team, q.id)}>{q.name}</button> : q.name}<small>{name(q.team)}</small></span><b aria-label={`${q.v} ${unit}`}>{q.v}</b></li>)}</ol></div>;
    const list = (title: string, by: 'pts' | 'n', unit: string) => rows(title, topBy(all, by).map((q: Mark) => ({ ...q, v: q[by] })), unit), work = (title: string, by: 'tackles' | 'metros', unit: string) => rows(title, topWork(done, by).map((q: Work) => ({ ...q, v: q[by] })), unit);
    return <div className={s.cols}>{sport === 'rugby' ? <>{list('Máximos anotadores', 'pts', 'puntos')}{list('Más tries', 'n', 'tries')}{work('Más tackles', 'tackles', 'tackles')}{work('Más metros', 'metros', 'metros')}</> : <>{list(female ? 'Goleadoras' : 'Goleadores', 'n', 'goles')}{work('Más quites', 'tackles', 'quites')}{work('Más metros', 'metros', 'metros')}</>}</div>;
}
