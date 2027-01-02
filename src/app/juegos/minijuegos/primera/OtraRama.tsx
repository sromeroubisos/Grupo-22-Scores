/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

/* La ficha de un club y los campeones de un torneo que no dependen de la carrera: los usan «Tu jugador» y la otra rama (`season/rama.ts`). */
import { useMemo } from 'react';
import { findClub, ovr, slotsOf, type MatchTeam, type Player, type Sport } from '@/features/primera/data/model';
import type { Copa } from '@/features/primera/season/copas';
import { scorers, works } from '@/features/primera/season/scorers';
import TeamSheet from './TeamSheet';
import { Crest } from './ui';
import s from './game.module.css';
import g from './campeones.module.css';

/** La ficha de un club, con lo que lleva cada uno en ese torneo. `squad` tiene que ser estable. */
export function Ficha({ sport, seed, q, squad, id, pid, onClose }: { sport: Sport; seed: number; q: Copa; squad: (id: string) => MatchTeam; id: string; pid?: string; onClose: () => void }) {
    const team = useMemo(() => squad(id), [squad, id]), club = findClub(sport, id)!, once = slotsOf(sport, team.tactics.formation).length;
    const suyos = useMemo(() => { const l = [...q.results, ...q.ko.flat()].filter((r) => r.h === id || r.a === id), sq = (x: string) => (x === id ? team : squad(x)); return { n: l.length, a: scorers(sport, l, sq, seed).filter((x) => x.team === id), b: works(sport, l, sq, seed).filter((x) => x.team === id) }; }, [q, id, team, squad, sport, seed]);
    const rows = q.tables?.find((l) => l.some((r) => r.id === id)) ?? q.rows, i = rows.findIndex((r) => r.id === id);
    const extra = (p: Player) => { const a = suyos.a.find((x) => x.id === p.id), b = suyos.b.find((x) => x.id === p.id); return suyos.n > 0 && <small>{[...(sport === 'rugby' ? [`${a?.n ?? 0} tries`, `${a?.pts ?? 0} puntos`, `${b?.tackles ?? 0} tackles`] : [`${a?.n ?? 0} goles`, `${b?.tackles ?? 0} quites`]), `${b?.metros ?? 0} metros`].join(', ')}</small>; };
    return <TeamSheet key={`${id}-${pid}`} pid={pid} extra={extra} sport={sport} female={club.gender === 'f'} team={team} level={Math.round(team.players.slice(0, once).reduce((v, p) => v + ovr(p), 0) / once)} row={rows[i]} place={i >= 0 && rows[i].pj ? `${i + 1}.º de ${q.name}, con ${rows[i].pts} puntos` : q.name} onClose={onClose} />;
}
/** Quién lo ganó cada año, y los que más veces. */
export function Ganadores({ sport, l }: { sport: Sport; l: { year: number; id: string }[] }) {
    const n = new Map<string, number>(); for (const x of l) n.set(x.id, (n.get(x.id) ?? 0) + 1);
    if (!l.length) return <p className={s.lead}>Todavía no hay campeones anotados. Cuando termine la temporada, acá queda quién lo ganó.</p>;
    const club = (id: string) => { const q = findClub(sport, id)!; return <><Crest id={id} name={q.name} kit={q.kit} size={26} /><strong>{q.name}</strong></>; };
    return <div className={g.past}>
        <div><h3>Año por año</h3><ol className={g.years}>{l.map((x) => <li key={x.year}><span>Temporada {x.year + 1}</span>{club(x.id)}</li>)}</ol></div>
        <div><h3>Más títulos</h3><ol className={g.years} data-top>{[...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 8).map(([id, v]) => <li key={id}>{club(id)}<b>{v}</b></li>)}</ol></div>
    </div>;
}
