/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import type { CSSProperties } from 'react';
import type { Kit } from '@/features/primera/data/model';
import type { Stage } from '@/features/primera/season/bracket';
import { winnerOf } from '@/features/primera/season/league';
import { Crest, TeamName } from './ui';
import m from './modes.module.css';

/** El cuadro de los playoffs: una columna por ronda, con la fecha, los cruces y los resultados. */
export default function Bracket({ stages, last, me, cup = true, name, kit, onTeam }: { stages: Stage[]; /** Se define un campeón. No es así en un tercer puesto ni en la permanencia. */ cup?: boolean; /** La última fecha de la liga: desde ahí se cuentan las de los playoffs. Sin ella, van sin fecha. */ last?: number; me?: string; name: (id: string) => string; kit: (id: string) => Kit; onTeam?: (id: string) => void }) {
    const end = stages.at(-1)?.games[0]?.r, champ = end && cup ? winnerOf(end) : null;
    return <div className={m.bracket} style={{ '--n': stages.length } as CSSProperties}>
        {stages.map((st) => <section key={st.name} aria-label={last === undefined ? st.name : `${st.name}, fecha ${last + st.day}`}><h3>{st.name}{last !== undefined && <small>Fecha {last + st.day}</small>}</h3>
            <ol>{st.games.map((g, i) => { const won = g.r && winnerOf(g.r); return <li key={i} data-mine={(!!me && (g.h === me || g.a === me)) || undefined}>
                {([[g.h, g.from[0], g.r?.hs], [g.a, g.from[1], g.r?.as]] as [string | null, string, number | undefined][]).map(([id, from, pts], k) => <span key={k} data-win={(!!id && won === id) || undefined} data-out={(!!won && won !== id) || undefined}>
                    {id ? <><Crest id={id} name={name(id)} kit={kit(id)} size={24} /><TeamName onClick={onTeam && (() => onTeam(id))}>{name(id)}</TeamName></> : <em>{from}</em>}<b>{pts ?? ''}</b></span>)}
                {g.r && g.r.hs === g.r.as && <small>Se definió en el desempate</small>}</li>; })}</ol>
            {champ && st === stages.at(-1) && <p>Campeón: <b>{name(champ)}</b></p>}</section>)}
    </div>;
}
