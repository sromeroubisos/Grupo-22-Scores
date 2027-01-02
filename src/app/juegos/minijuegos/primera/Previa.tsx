/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { ovr, slotsOf, type Kit, type MatchTeam, type Pos, type Sport } from '@/features/primera/data/model';
import { contrast } from '@/features/primera/render/figure';
import { useEscala } from './escala';
import q from './figuras.module.css';

const LINEAS: Record<Sport, [string, Pos[]][]> = { rugby: [['Forwards', ['PI', 'HO', 'SL', 'TL']], ['Medios', ['MS', 'AP']], ['Tres cuartos', ['CE', 'WI', 'FB']]], hockey: [['Ataque', ['DL']], ['Medio', ['VO']], ['Defensa', ['DF', 'AR']]] };
/** La previa en compu: los dos parados en la cancha y cómo se comparan, línea por línea. El de la izquierda va primero. */
export default function Previa({ sport, teams, kits }: { sport: Sport; teams: [MatchTeam, MatchTeam]; kits: [Kit, Kit] }) {
    const see = useEscala(), S = slotsOf(sport, teams[0].tactics.formation).length, media = (l: number[]) => (l.length ? Math.round(l.reduce((a, b) => a + b, 0) / l.length) : 0);
    // Cada titular cuenta en la línea del lugar que ocupa.
    const vale = (t: MatchTeam, pos: Pos[]) => { const lugar = slotsOf(sport, t.tactics.formation); return see(media(t.players.slice(0, S).filter((_, i) => pos.includes(lugar[i]?.pos)).map(ovr))); };
    const rows: [string, number, number][] = [...LINEAS[sport].map(([t, pos]): [string, number, number] => [t, vale(teams[0], pos), vale(teams[1], pos)]), ['Banco', ...(teams.map((t) => see(media(t.players.slice(S).map(ovr)))) as [number, number])]];
    return <div className={q.medio}>
        <div className={q.cancha} aria-hidden="true"><div>{teams.map((t, l) => slotsOf(sport, t.tactics.formation).map((x, i) => { const a = 3 + (1 - Math.min(1, Math.max(0, x.x))) * 45; return <b key={`${l}${i}`} style={{ left: `${l ? 100 - a : a}%`, top: `${50 + (l ? -1 : 1) * x.z * 46}%`, background: kits[l].a, color: contrast(kits[l].a), borderColor: kits[l].b }}>{x.label}</b>; }))}</div></div>
        <dl className={q.barras}>{rows.filter((r) => r[1] && r[2]).map(([t, a, b]) => <div key={t}><dd>{a}</dd><dt>{t}</dt><dd>{b}</dd><i aria-hidden="true">{/* La diferencia se exagera: entre 60 y 66 hay un abismo. */}<u style={{ flex: Math.max(1, 10 + (a - b)), background: kits[0].a }} /><u style={{ flex: Math.max(1, 10 + (b - a)), background: kits[1].a }} /></i></div>)}</dl>
    </div>;
}
