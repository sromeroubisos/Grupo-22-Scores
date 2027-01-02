/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import type { CSSProperties, ReactNode } from 'react';
import { leido, ovr, slotsOf, type MatchTeam, type Player, type Sport } from '@/features/primera/data/model';
import { contrast } from '@/features/primera/render/figure';
import Face from './Face';
import { useCompu } from './Figuras';
import { Crest } from './ui';
import q from './afiche.module.css';

/** El mejor de los que pueden jugar. */
const figura = (sport: Sport, t: MatchTeam): Player | undefined => { const l = t.players.slice(0, slotsOf(sport, t.tactics.formation).length), sanos = l.filter((p) => !p.inj); return (sanos.length ? sanos : l).slice().sort((a, b) => ovr(b) - ovr(a) || a.id.localeCompare(b.id))[0]; };
/** El afiche de un partido importante: la figura de cada club, de frente, con los colores de cada uno. `pie`: lo que va debajo del nombre. */
export default function Afiche({ sport, female, teams, pie }: { sport: Sport; female: boolean; teams: [MatchTeam, MatchTeam]; pie: (t: MatchTeam) => ReactNode }) {
    const compu = useCompu();
    return <div className={q.afiche} data-cuerpo={compu || undefined}>{teams.map((t, i) => { const p = figura(sport, t); return <div key={t.id} data-lado={i} style={{ '--a': t.kit.a, '--b': t.kit.b, '--ink': contrast(t.kit.a) } as CSSProperties}>
        {p && <b className={q.atras} style={{ '--n': Math.max(5, leido(p)[1].length) } as CSSProperties} aria-hidden="true" translate="no">{leido(p)[1]}</b>}
        {p && <span className={q.foto} aria-hidden="true"><Face shot={compu ? 'cuerpo' : 'busto'} grande={compu} sport={sport} female={female} kit={t.kit} p={p} /></span>}
        <span className={q.escudo}><Crest id={t.id} name={t.name} kit={t.kit} size={44} /></span>
        <p>{pie(t)}</p>
    </div>; })}<i aria-hidden="true">vs</i></div>;
}
