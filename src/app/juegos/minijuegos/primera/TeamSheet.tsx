/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState, type ReactNode } from 'react';
import { nameOf, ovr, SKILL_KEYS, skillLabel, type MatchTeam, type Player, type Sport } from '@/features/primera/data/model';
import type { Row } from '@/features/primera/season/league';
import { useEscala } from './escala';
import Face from './Face';
import { Sheet } from './menu';
import Puesto from './Puesto';
import { TeamBoard } from './squad';
import { Crest } from './ui';
import h from './historia.module.css';
import k from './menu.module.css';
import m from './modes.module.css';

/** Un equipo cualquiera por dentro: cuánto vale, cómo viene y quiénes juegan. Solo se mira. */
export default function TeamSheet({ velo, sport, team, female, level, row, place, note, pid, extra, historia, inferiores, onClose }: { /** Lo que se estima del que todavía no se conoce, o null. */ velo?: (p: Player) => string | null; /** Los equipos de sus inferiores, si se pueden ver. */ inferiores?: ReactNode; /** Lo que se ve en la solapa de la historia, si la tiene. */ historia?: ReactNode; /** El jugador que se abre primero. */ pid?: string; /** Lo que se agrega en la ficha de uno. */ extra?: (p: Player) => ReactNode; sport: Sport; team: MatchTeam; female: boolean; level: number; row?: Row; /** En qué puesto va y de qué torneo. */ place?: string; note?: string; onClose: () => void }) {
    const [sel, setSel] = useState(() => (pid ? team.players.findIndex((q) => q.id === pid) : -1)), p = team.players[sel], see = useEscala(), [ver, setVer] = useState<'plantel' | 'inferiores' | 'historia'>('plantel');
    return <Sheet wide title={team.name} onClose={onClose}>{(historia || inferiores) && <div className={h.tabs} role="group" aria-label="Qué ver"><button type="button" aria-pressed={ver === 'plantel'} onClick={() => setVer('plantel')}>Plantel</button>{inferiores && <button type="button" aria-pressed={ver === 'inferiores'} onClick={() => setVer('inferiores')}>Inferiores</button>}{historia && <button type="button" aria-pressed={ver === 'historia'} onClick={() => setVer('historia')}>Historia</button>}</div>}{ver === 'historia' ? historia : ver === 'inferiores' ? inferiores : <><div className={m.rival}>
        <TeamBoard velo={velo} sport={sport} formation={team.tactics.formation} squad={team.players} kit={team.kit} female={female} sel={sel} onTap={(i) => setSel(i === sel ? -1 : i)} onClear={() => setSel(-1)}>
            {p ? <div className={m.card} role="status"><strong><Face shot="cara" className={m.mug} sport={sport} female={female} kit={team.kit} p={p} /><span>{nameOf(p)}</span><b>{velo?.(p) ?? see(ovr(p))}</b></strong>{velo?.(p) ? <small><Puesto p={p} /> · {p.age} años</small> : <small><Puesto p={p} /> · {p.age} años · puede llegar a {see(p.pot)}</small>}
                {velo?.(p) ? <small>Es una estimación. Ojealo para descubrir cuánto vale y hasta dónde puede llegar.</small> : <dl>{SKILL_KEYS.map((q) => <div key={q}><dt>{skillLabel(sport, p.pos, q)}</dt><dd>{see(p.sk[q])}</dd></div>)}</dl>}{extra?.(p)}</div>
                : <div className={m.card}><strong><Crest id={team.id} name={team.name} kit={team.kit} size={40} /><span>Valoración</span><b>{see(level)}</b></strong>
                    {place && <small>{place}</small>}
                    {!!row?.pj && <small>{row.g} {row.g === 1 ? 'ganado' : 'ganados'}, {row.e} {row.e === 1 ? 'empatado' : 'empatados'}, {row.p} {row.p === 1 ? 'perdido' : 'perdidos'}</small>}
                    {!!row?.form.length && <span className={m.form} aria-label={`Últimos partidos: ${row.form.slice(-5).map((q) => ({ G: 'ganado', E: 'empatado', P: 'perdido' })[q]).join(', ')}`}>{row.form.slice(-5).map((q, i) => <i key={i} data-w={q} aria-hidden="true">{q}</i>)}</span>}
                    {note && <small>{note}</small>}</div>}
        </TeamBoard>
    </div><p className={k.hush}>Tocá a un jugador para ver cómo es.</p></>}</Sheet>;
}
