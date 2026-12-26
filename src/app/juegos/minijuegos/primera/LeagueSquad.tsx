/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useMemo, useState } from 'react';
import { bestTeam, nameOf, POS_LABEL } from '@/features/primera/data/model';
import { clubIn, daySize, leagueSquad, setLeagueSquad, type League } from '@/features/primera/season/custom';
import type { Club } from '@/features/primera/data/model';
import { useEscala } from './escala';
import { TeamBoard } from './squad';
import { useBack } from './ui';
import s from './game.module.css';
import k from './menu.module.css';

/** El plantel de los equipos que manejás en una liga o un torneo de época: quiénes juegan y quiénes esperan. Tocar uno y después otro los cambia. */
export default function LeagueSquad({ l, own, onChange }: { l: League; own: Club[]; onChange: (l: League) => void }) {
    const mine = l.humans.filter((id) => clubIn(l, id, own)), [who, setWho] = useState(mine[0]), me = mine.includes(who) ? who : mine[0], [sel, setSel] = useState<string | null>(null), see = useEscala();
    const team = useMemo(() => leagueSquad(l, me, own), [l, me, own]), list = team.players, i = list.findIndex((p) => p.id === sel), p = list[i], day = daySize(l);
    useBack(p ? () => setSel(null) : null);
    const save = (ids: string[] | null) => { onChange(setLeagueSquad(l, me, ids)); setSel(null); };
    const tap = (j: number) => {
        if (i < 0) { setSel(list[j].id); return; }
        if (j === i) { setSel(null); return; }
        const n = list.map((q) => q.id); [n[i], n[j]] = [n[j], n[i]]; save(n);
    };
    return <>
        {mine.length > 1 && <nav className={k.sub} aria-label="Tus equipos">{mine.map((id) => <button key={id} type="button" aria-current={id === me ? 'page' : undefined} onClick={() => { setWho(id); setSel(null); }}><span>{clubIn(l, id, own)!.name}</span></button>)}</nav>}
        <TeamBoard sport={l.sport} formation={team.tactics.formation} squad={list} kit={team.kit} female={l.gender === 'f'} sel={i} onTap={tap} onClear={() => setSel(null)} day={list.length > day ? day : undefined}>
            {p ? <p role="status">{nameOf(p)}, {POS_LABEL[p.pos]}, {p.age} años, puede llegar a {see(p.pot)}. Tocá a otro para cambiarlos.</p> : <><button type="button" className={s.alt} onClick={() => save(bestTeam(l.sport, list, team.tactics.formation).map((q) => q.id))}>Armar el mejor</button>{l.xv?.[me] && <button type="button" className={s.alt} onClick={() => save(null)}>Volver al original</button>}</>}
        </TeamBoard>
    </>;
}
