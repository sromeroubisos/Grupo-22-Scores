/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useMemo } from 'react';
import type { Kit, MatchTeam, Sport } from '@/features/primera/data/model';
import type { Result } from '@/features/primera/season/league';
import { scorers, topBy, type Mark } from '@/features/primera/season/scorers';
import { Crest } from './ui';
import s from './game.module.css';
import m from './modes.module.css';

/** Las tablas de goleo de un torneo: en rugby, por puntos y por tries. */
export default function Scorers({ sport, female, results, squad, seed, name, kit, mine }: { sport: Sport; female: boolean; results: Result[]; squad: (id: string) => MatchTeam; seed: number; name: (id: string) => string; kit: (id: string) => Kit; /** Tu equipo, para marcar a los tuyos. */ mine?: string[] }) {
    // Rearmar los planteles es caro: solo cuando se jugó algo nuevo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const all = useMemo(() => scorers(sport, results, squad, seed), [sport, results, seed]);
    if (!all.length) return <p className={s.note}>Todavía no anotó nadie. La tabla se arma con la primera fecha.</p>;
    const list = (title: string, by: 'pts' | 'n', unit: string) => <div><h3>{title}</h3><ol className={m.scorers}>{topBy(all, by).map((q: Mark, i) => <li key={`${q.team}-${q.id}`} data-me={mine?.includes(q.team) || undefined}><u>{i + 1}</u><Crest id={q.team} name={name(q.team)} kit={kit(q.team)} size={24} /><span>{q.name}<small>{name(q.team)}</small></span><b aria-label={`${q[by]} ${unit}`}>{q[by]}</b></li>)}</ol></div>;
    return <div className={s.cols}>{sport === 'rugby' ? <>{list('Máximos anotadores', 'pts', 'puntos')}{list('Más tries', 'n', 'tries')}</> : list(female ? 'Goleadoras' : 'Goleadores', 'n', 'goles')}</div>;
}
