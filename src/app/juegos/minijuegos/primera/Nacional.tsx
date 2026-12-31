/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import type { Kit } from '@/features/primera/data/model';
import { clubOf, ME, type Career } from '@/features/primera/season/club';
import { fate, leagueBracket, nextGame } from '@/features/primera/season/custom';
import { nationalNow, nationalPay, qualified, setNational, YOU, type National, type Rank } from '@/features/primera/season/nacional';
import Bracket from './Bracket';
import LeagueView from './LeagueView';
import { Crest, TeamName } from './ui';
import s from './game.module.css';
import m from './modes.module.css';

/** El botón que lleva al nacional, según cómo viene. */
export const nationalLabel = (c: Career, name: string): string => { const q = nationalNow(c); return !qualified(c) || (q && !nextGame(q.l)) ? `Ver el ${name}` : q ? `Seguir con el ${name}` : `Jugar el ${name}`; };
/** Cómo viene el club en el ranking. */
export const nationalState = (c: Career, q: National): string => { const at = q.rank.findIndex((r) => r.id === ME) + 1, l = nationalNow(c)?.l; return l?.champion ? (l.champion === YOU ? 'Lo ganaste' : `Campeón: ${clubOf(c, l.champion).name}`) : `${at}.º del ranking. ${q.inn.includes(ME) ? (q.done ? 'Entraste' : 'Hoy entrás') : q.done ? 'No entraste' : 'Hoy no entrás'}`; };

/** El ranking del circuito: los primeros y, si está más abajo, el club propio. */
export function TopList({ c, q, onTeam }: { c: Career; q: National; onTeam: (id: string) => void }) {
    const top = q.circuit.top, mine = q.rank.findIndex((r) => r.id === ME), row = (r: Rank, i: number) => <li key={r.id} value={i + 1} data-me={r.id === ME || undefined}><u>{i + 1}</u><Crest id={r.id} name={clubOf(c, r.id).name} kit={clubOf(c, r.id).kit} size={22} /><span><TeamName onClick={() => onTeam(r.id)}>{clubOf(c, r.id).name}</TeamName><small>{r.at}</small></span>{r.up !== 0 && <i data-up={r.up > 0 || undefined}>{r.up > 0 ? `▲${r.up}` : `▼${-r.up}`}</i>}<b>{r.w}-{r.l}</b></li>;
    // Los campeones que están más abajo entran igual.
    const low = q.inn.filter((id) => q.rank.findIndex((r) => r.id === id) >= q.circuit.size);
    return <div className={m.rank}><h3>Top {top}</h3>
        <ol>{q.rank.slice(0, top).map(row)}{mine >= top && <><li className={m.gap} aria-hidden="true">…</li>{row(q.rank[mine], mine)}</>}</ol>
        {low.length > 0 && <p className={s.note}>{q.done ? 'También entran, por ser campeones' : 'También entrarían, por ir primeros en su liga'}: {low.map((id) => clubOf(c, id).name).join(', ')}.</p>}
    </div>;
}
/** La tarjeta de Copas: cómo se entra, el cuadro si ya se armó y el ranking. */
export function NationalCard({ c, q, onTeam }: { c: Career; q: National; onTeam: (id: string) => void }) {
    const l = nationalNow(c)?.l, real = (id: string) => (id === YOU ? ME : id);
    return <><p className={s.note}>Se juega al terminar la liga, a un partido. Entran los campeones de cada conferencia y los mejores del ranking, hasta {q.circuit.size}. El ranking se mueve en cada fecha: vale más ganarle a uno de arriba.</p>
        {l && <Bracket stages={leagueBracket(l)} me={YOU} name={(id) => clubOf(c, real(id)).name} kit={(id): Kit => clubOf(c, real(id)).kit} onTeam={(id) => onTeam(real(id))} />}
        <TopList c={c} q={q} onTeam={onTeam} /></>;
}
/** El nacional, para jugarlo o para mirarlo si el club no entró. */
export default function Nacional({ c, onChange, onBack }: { c: Career; onChange: (c: Career) => void; onBack: () => void }) {
    const l = nationalNow(c)?.l; if (!l) return null;
    const end = l.champion && l.humans.length ? fate(l, YOU) : null;
    return <LeagueView key={l.id} l={l} own={[]} onBack={onBack} onChange={(q) => onChange(setNational(c, q))}
        about={{ title: 'Cómo se juega', body: <><p>{l.teams.length} clubes, a un partido. El primero del ranking juega contra el último que entró, el segundo contra el anteúltimo, y así.</p><p>Es opcional: si no lo jugás, se simula. No cambia tu liga del año que viene. Da un premio y un título más.</p></> }}
        end={<>{end && <p className={s.note}>{end === 'Campeón' ? 'Ganaste el nacional' : `Terminaste: ${end}`}. Cobraste {nationalPay(c, l)} créditos.</p>}<button type="button" className={s.go} onClick={onBack}>Volver al club</button></>} />;
}
