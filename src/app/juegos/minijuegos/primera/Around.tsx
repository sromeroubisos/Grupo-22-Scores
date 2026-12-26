/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { emblemOf } from '@/features/primera/data/emblems';
import { partOf, PARTS } from '@/features/primera/data/leagues';
import type { Kit, MatchTeam, Sport } from '@/features/primera/data/model';
import { REGIONS } from '@/features/primera/data/regions';
import type { Around } from '@/features/primera/season/around';
import { bracketOf, emptyBracket } from '@/features/primera/season/bracket';
import { winnerOf } from '@/features/primera/season/league';
import { leagueZone, type Places } from '@/features/primera/season/zones';
import Bracket from './Bracket';
import { EmblemMark } from './emblem';
import Fixture from './Fixture';
import Scorers from './Scorers';
import { Crest, rivalIn, Table, TeamName } from './ui';
import s from './game.module.css';
import m from './modes.module.css';

/** Terminó la liga y faltan los playoffs. */
export const inPlayoffs = (t: Around) => !t.knockout && t.cut > 1 && !t.champion && t.now === t.rounds.length;
export type View = 'tabla' | 'partidos' | 'goleo' | 'playoffs';
interface Teams { name: (id: string) => string; kit: (id: string) => Kit; onTeam: (id: string) => void }

/** Los torneos que se juegan mientras tanto: primero los de la pirámide propia y después el resto del mundo.
    `home`: la región de Mi Club, y ahí van región por región. Sin eso es el Modo carrera. */
export function AroundList({ sport, home, list, name, onPick }: { sport: Sport; home?: string; list: Around[]; name: (id: string) => string; onPick: (id: string) => void }) {
    const of = (g: Around['group']) => list.filter((t) => t.group === g), far = of('mundo');
    const zones = home ? REGIONS.map((r) => ({ g: r.label, l: far.filter((t) => t.region === r.id) })) : [{ g: 'Argentina', l: of('pais') }, ...PARTS.map((g) => ({ g, l: far.filter((t) => partOf(t.zone) === g) }))];
    return <>{[{ g: home ? `Tu pirámide: ${home}` : 'Tu pirámide', l: of('tuya').filter((t) => !t.past && !t.sub) }, ...[...new Set(of('tuya').flatMap((t) => t.sub ?? []))].map((g) => ({ g, l: of('tuya').filter((t) => t.sub === g) })), { g: 'La primera etapa: ya terminó', l: of('tuya').filter((t) => t.past) }, { g: 'Copas de las otras divisiones', l: of('copa') }, ...zones].map(({ g, l }) => { return l.length > 0 && <div key={g}><h3>{g}</h3><ul className={m.tours}>{l.map((t) => <li key={t.id}><button type="button" onClick={() => onPick(t.id)}>
        <EmblemMark emblem={emblemOf({ sport, name: t.name.replace(' · ', ' '), zone: t.zone || undefined, tier: Math.max(0, t.tier) })} size={44} />
        <span><strong>{t.name}</strong>{t.id === 'continental' && <small>Con clubes de otros países</small>}{t.group !== 'tuya' && t.zone && !t.name.includes(t.zone) && <small>{t.zone}</small>}<small>{t.champion ? (t.sub && !t.cut && !t.knockout ? <>Ganó el grupo: <b>{name(t.champion)}</b></> : <>Campeón: <b>{name(t.champion)}</b></>) : inPlayoffs(t) ? `Siguen ${t.cut - t.ko.flat().length} clubes por el título` : t.knockout ? (t.ko.length ? `Quedan ${t.ids.length - t.ko.flat().length} clubes` : 'Todavía no empezó') : t.now ? <>Primero: <b>{name(t.rows[0].id)}</b>, {t.rows[0].pts} pts</> : 'Todavía no empezó'}</small></span>
        <em>{t.champion ? 'Terminó' : t.knockout ? 'Mata-mata' : inPlayoffs(t) ? 'Playoffs' : `Fecha ${t.now} de ${t.rounds.length}`}</em></button></li>)}</ul></div>; })}</>;
}

const ROUND = (n: number) => (n === 1 ? 'Final' : n === 2 ? 'Semifinales' : 'Cuartos de final');
/** Un torneo por dentro. */
export function AroundView({ places, sport, t, part, name, kit, onTeam, female, seed, squad }: Teams & { /** Con qué se reparten las copas del año que viene. */ places?: Places; sport: Sport; t: Around; part: View; female: boolean; seed: number; squad: (id: string) => MatchTeam }) {
    if (part === 'goleo') return <Scorers sport={sport} female={female} results={t.results} squad={squad} seed={seed} name={name} kit={kit} />;
    if (part === 'tabla' && !t.knockout) return <Table sport={sport} rows={t.rows} name={name} kit={kit} mine={[]} onTeam={onTeam} next={(id) => rivalIn(t.rounds[t.now], id)} zone={(_, i) => t.zones ? t.zones[i] ?? null : leagueZone({ sport, league: t.id, n: t.rows.length, cut: t.cut, up: t.up, down: t.down, to: t.to, ...places }, i)} />;
    if (part === 'playoffs') { const on = t.now === t.rounds.length; return <>{!on && <p className={m.bracketNote}>{t.now ? 'Si la liga terminara hoy, se cruzarían así.' : 'El cuadro se arma con la tabla.'}</p>}<Bracket stages={t.now ? bracketOf(t.rows.slice(0, t.cut).map((r) => r.id), t.ko) : emptyBracket(t.cut)} last={t.rounds.length} name={name} kit={kit} onTeam={onTeam} /></>; }
    const side = (id: string, won: boolean) => <span data-win={won || undefined}><Crest id={id} name={name(id)} kit={kit(id)} size={22} /> <TeamName onClick={() => onTeam(id)}>{name(id)}</TeamName></span>;
    return <div className={s.cols} data-one={!t.knockout || !t.ko.length || undefined}>
        {t.knockout && t.ko.length > 0 && <div className={s.stack}>{t.ko.slice().reverse().map((day, i) => <div key={i}><h3>{t.knockout && t.ids.length > 8 && i === t.ko.length - 1 ? 'Primera ronda' : t.ko.length === 3 && i === 2 && day.length === 2 ? 'Cuartos de final' : ROUND(day.length)}</h3><ul className={s.results}>{day.map((r) => <li key={r.h}>{side(r.h, winnerOf(r) === r.h)}<b>{r.hs}-{r.as}</b>{side(r.a, winnerOf(r) === r.a)}</li>)}</ul></div>)}</div>}
        {t.knockout ? !t.ko.length && <p className={s.lead}>Todavía no empezó. La juegan los {t.ids.length} clubes de la división.</p> : <Fixture key={t.now} rounds={t.rounds} results={t.results} now={Math.max(0, t.now - 1)} name={name} kit={kit} onTeam={onTeam} />}
    </div>;
}
