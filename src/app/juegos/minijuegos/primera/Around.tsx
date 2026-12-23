'use client';

import { emblemOf } from '@/features/primera/data/emblems';
import { partOf, PARTS } from '@/features/primera/data/leagues';
import type { Kit, MatchTeam, Sport } from '@/features/primera/data/model';
import type { Around } from '@/features/primera/season/around';
import { winnerOf } from '@/features/primera/season/league';
import type { Cupos } from '@/features/primera/season/cupos';
import { leagueZone } from '@/features/primera/season/zones';
import { EmblemMark } from './emblem';
import Fixture from './Fixture';
import Scorers from './Scorers';
import { Crest, Table, TeamName } from './ui';
import s from './game.module.css';
import m from './modes.module.css';

const GROUP = { tuya: 'Tu pirámide', copa: 'Copas de las otras divisiones', pais: 'Argentina' };
interface Teams { name: (id: string) => string; kit: (id: string) => Kit; onTeam: (id: string) => void }

/** Los torneos que se juegan mientras tanto: quién va primero en cada uno. */
export function AroundList({ sport, list, name, onPick }: { sport: Sport; list: Around[]; name: (id: string) => string; onPick: (id: string) => void }) {
    return <>{[...(['tuya', 'copa', 'pais'] as const).map((g) => ({ g: GROUP[g], l: list.filter((t) => t.group === g) })), ...PARTS.map((g) => ({ g, l: list.filter((t) => t.group === 'mundo' && partOf(t.zone) === g) }))].map(({ g, l }) => { return l.length > 0 && <div key={g}><h3>{g}</h3><ul className={m.tours}>{l.map((t) => <li key={t.id}><button type="button" onClick={() => onPick(t.id)}>
        <EmblemMark emblem={emblemOf({ sport, name: t.name, zone: t.zone || undefined, tier: Math.max(0, t.tier) })} size={44} />
        <span><strong>{t.name}</strong>{t.group !== 'tuya' && t.zone && !t.name.includes(t.zone) && <small>{t.zone}</small>}<small>{t.champion ? <>Campeón: <b>{name(t.champion)}</b></> : t.knockout ? (t.ko.length ? `Quedan ${t.ids.length - t.ko.flat().length} clubes` : 'Todavía no empezó') : t.now ? <>Primero: <b>{name(t.rows[0].id)}</b>, {t.rows[0].pts} pts</> : 'Todavía no empezó'}</small></span>
        <em>{t.champion ? 'Terminó' : t.knockout ? 'Mata-mata' : `Fecha ${t.now} de ${t.rounds.length}`}</em></button></li>)}</ul></div>; })}</>;
}

const ROUND = (n: number) => (n === 1 ? 'Final' : n === 2 ? 'Semifinales' : 'Cuartos de final');
/** Un torneo por dentro. */
export function AroundView({ cupos, sport, t, part, name, kit, onTeam, female, seed, squad }: Teams & { cupos?: Cupos; sport: Sport; t: Around; part: 'tabla' | 'partidos' | 'goleo'; female: boolean; seed: number; squad: (id: string) => MatchTeam }) {
    if (part === 'goleo') return <Scorers sport={sport} female={female} results={t.results} squad={squad} seed={seed} name={name} kit={kit} />;
    if (part === 'tabla' && !t.knockout) return <Table sport={sport} rows={t.rows} name={name} kit={kit} mine={[]} onTeam={onTeam} zone={(_, i) => t.zones ? t.zones[i] ?? null : leagueZone({ sport, league: t.id, n: t.rows.length, cut: t.cut, up: t.up, down: t.down, to: t.to, cupos }, i)} />;
    const side = (id: string, won: boolean) => <span data-win={won || undefined}><Crest id={id} name={name(id)} kit={kit(id)} size={22} /> <TeamName onClick={() => onTeam(id)}>{name(id)}</TeamName></span>;
    // Terminado, lo primero que se ve es el título; mientras se juega, la última fecha.
    return <div className={s.cols} data-one={!t.ko.length || undefined}>
        {t.ko.length > 0 && <div className={s.stack}>{t.ko.slice().reverse().map((day, i) => <div key={i}><h3>{t.knockout && t.ids.length > 8 && i === t.ko.length - 1 ? 'Primera ronda' : t.ko.length === 3 && i === 2 && day.length === 2 ? 'Cuartos de final' : ROUND(day.length)}</h3><ul className={s.results}>{day.map((r) => <li key={r.h}>{side(r.h, winnerOf(r) === r.h)}<b>{r.hs}-{r.as}</b>{side(r.a, winnerOf(r) === r.a)}</li>)}</ul></div>)}</div>}
        {t.knockout ? !t.ko.length && <p className={s.lead}>Todavía no empezó. La juegan los {t.ids.length} clubes de la división.</p> : <Fixture key={t.now} rounds={t.rounds} results={t.results} now={Math.max(0, t.now - 1)} name={name} kit={kit} onTeam={onTeam} />}
    </div>;
}
