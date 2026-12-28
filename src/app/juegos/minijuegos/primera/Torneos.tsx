/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useMemo, useState, type CSSProperties } from 'react';
import { emblemOf } from '@/features/primera/data/emblems';
import type { Kit, Sport } from '@/features/primera/data/model';
import { callSquad, canCall, cupRounds, cupTables, cupTeam, type Cup } from '@/features/primera/season/cups';
import type { Row } from '@/features/primera/season/league';
import { cupStages, leader, type CupTour } from '@/features/primera/season/tours';
import type { Zone } from '@/features/primera/season/zones';
import Bracket from './Bracket';
import { EmblemMark } from './emblem';
import Fixture from './Fixture';
import Scorers from './Scorers';
import { Crest, letra, Table, TeamName } from './ui';
import s from './game.module.css';
import k from './menu.module.css';
import m from './modes.module.css';

interface Teams { name: (id: string) => string; kit: (id: string) => Kit; onTeam: (id: string) => void }
const LETTER = 'ABCDEFGH';
export const groupName = (q: Cup, i: number) => (q.groups.length === 1 ? 'Tabla' : q.cross ? (i ? 'Sur' : 'Norte') : `Grupo ${LETTER[i]}`);
/** Cuántos pasan, en palabras. */
export const passText = (q: Cup) => (!q.advance || !q.groups.length ? '' : `${q.advance === 1 ? 'Pasa el primero' : q.advance === 4 ? 'Pasan los cuatro primeros' : 'Pasan los dos primeros'}${q.groups.length > 1 ? ' de cada grupo' : ''}${q.thirds ? ` y los ${q.thirds} mejores terceros` : ''}.`);
/** La fecha que se juega. */
export function dateOf(q: Cup): number { const R = cupRounds(q); let n = q.results.length, r = 0; while (r < R.length && n >= R[r].length) n -= R[r++].length; return r; }

/** Todos los grupos de un vistazo. Tocando uno se abre su tabla entera. */
export function Groups({ q, ...rest }: { q: Cup; me: string; /** Quién ya está en puestos de Mundial. */ places?: Map<string, string>; name: (id: string) => string; kit: (id: string) => Kit; onPick: (i: number) => void }) { return <GroupCards tables={cupTables(q)} title={(i) => groupName(q, i)} pass={q.advance} {...rest} />; }
export function GroupCards({ tables: T, title, pass, me, places, name, kit, onPick }: { tables: Row[][]; title: (i: number) => string; /** Cuántos pasan. */ pass: number; me: string; places?: Map<string, string>; name: (id: string) => string; kit: (id: string) => Kit; onPick: (i: number) => void }) {
    const n = T.length, size = Math.max(...T.map((t) => t.length));
    return <div className={m.groups} style={{ '--c': n < 4 ? n : n === 4 ? (size > 4 ? 4 : 2) : n < 7 ? 3 : 4, '--n': size + 1 } as CSSProperties}>
        {T.map((t, i) => <button key={i} type="button" onClick={() => onPick(i)} aria-label={`${title(i)}: ver la tabla`}>
            <strong>{title(i)}{['PJ', 'Dif', 'Pts'].map((q) => <small key={q} translate="no">{letra(q)}</small>)}</strong>
            {t.map((r, p) => { const d = r.pf - r.pc, id = r.id; return <span key={id} data-me={id === me || undefined} data-in={p < pass || places?.has(id) || undefined}><u>{p + 1}</u><Crest id={id} name={name(id)} kit={kit(id)} size={20} /><em>{name(id)}</em><i>{r.pj}</i><i>{d > 0 ? `+${d}` : d < 0 ? `−${-d}` : 0}</i><b>{r.pts}</b></span>; })}
        </button>)}
    </div>;
}

/** Las estadísticas de una copa o un torneo de selecciones, con los cruces incluidos. */
export function CupScorers({ q, me, name, kit }: { q: Cup; me: string; name: (id: string) => string; kit: (id: string) => Kit }) {
    const games = useMemo(() => [...q.results, ...q.ko.flatMap((x) => x.results.filter(Boolean))], [q]);
    return <Scorers sport={q.sport} female={q.gender === 'f'} results={games} squad={(id) => { const t = cupTeam(q, id); return id === q.me && q.call && canCall(q) ? { ...t, players: callSquad(q) } : t; }} seed={q.year} name={name} kit={kit} mine={me ? [me] : []} />;
}

/** Los torneos de un año: el tuyo, los que se juegan mientras tanto y los que ya terminaron. */
export function TourList({ sport, list, name, onPick }: { sport: Sport; list: CupTour[]; name: (id: string) => string; onPick: (id: string) => void }) {
    const [asked, setYear] = useState(0), years = [...new Set(list.map((t) => t.year))], year = years.includes(asked) ? asked : years[0], now = list.filter((t) => t.year === year);
    const line = (t: CupTour) => { const first = t.q && leader(t.q); return t.champion ? <>{/Repechaje|Clasificatorio|Ascenso/.test(t.title) ? 'Ganó' : 'Campeón'}: <b>{name(t.champion)}</b></> : first ? <>Primero: <b>{name(first.id)}</b></> : t.q ? (t.q.groups.length > 1 ? `${t.q.groups.length} grupos` : `${t.q.groups.flat().length || 2} equipos`) : `${t.loose.length} partidos`; };
    return <>
        {years.length > 1 && <div className={m.filter}><label><span className={s.sr}>Año</span><select value={year} onChange={(e) => setYear(Number(e.target.value))}>{years.map((y) => <option key={y} value={y}>{y}</option>)}</select></label></div>}
        {([['Los tuyos', now.filter((t) => t.mine)], ['Se juegan ahora', now.filter((t) => !t.mine && t.live)], ['Terminados', now.filter((t) => !t.mine && !t.live)]] as const).map(([g, l]) => l.length > 0 && <div key={g}><h3>{g}</h3><ul className={m.tours}>{l.map((t) => <li key={t.id}><button type="button" onClick={() => onPick(t.id)}>
            <EmblemMark emblem={emblemOf({ sport, name: t.title })} size={44} /><span><strong>{t.title}</strong><small>{line(t)}</small></span><em>{t.stage}</em></button></li>)}</ul></div>)}
    </>;
}

export type TourPart = 'grupos' | 'cuadro' | 'partidos' | 'goleo';
export const partsOf = (t: CupTour): TourPart[] => (!t.q ? ['partidos'] : [...(t.q.groups.length ? ['grupos' as const] : []), ...(t.q.advance || t.q.ko.length ? ['cuadro' as const] : []), ...(t.q.groups.length ? ['partidos' as const] : []), ...(t.q.results.length || t.q.ko.some((x) => x.results.length) ? ['goleo' as const] : [])]);
/** Un torneo por dentro. `group`: el grupo abierto, o -1 para verlos todos. */
export function TourView({ sport, t, part, group, onGroup, me, name, kit, onTeam }: Teams & { sport: Sport; t: CupTour; part: TourPart; group: number; onGroup: (i: number) => void; me: string }) {
    const q = t.q;
    if (!q) return <ul className={`${s.results} ${m.world}`}>{t.loose.map((r, i) => <li key={i} data-me={r.h === me || r.a === me || undefined}>{([r.h, r.a] as const).map((id, x) => <span key={id} style={{ gridColumn: x ? 3 : 1, gridRow: 1 }} data-win={(x ? r.as > r.hs : r.hs > r.as) || undefined}><Crest id={id} name={name(id)} kit={kit(id)} size={22} /> <TeamName onClick={() => onTeam(id)}>{name(id)}</TeamName></span>)}<b style={{ gridColumn: 2, gridRow: 1 }}>{r.hs}-{r.as}</b></li>)}</ul>;
    const T = cupTables(q), at = q.groups.length === 1 ? 0 : group, mine = me ? [me] : [];
    if (part === 'goleo') return <CupScorers q={q} me={me} name={name} kit={kit} />;
    if (part === 'cuadro') return <>{!q.ko.length && <p className={m.bracketNote}>{passText(q)} El cuadro se arma cuando terminan los grupos.</p>}<Bracket stages={cupStages(q)} me={me} name={name} kit={kit} onTeam={onTeam} /></>;
    if (part === 'partidos') { const R = cupRounds(q), d = dateOf(q); return <div className={s.cols} data-one><Fixture key={`${t.id}-${d}`} rounds={R} results={q.results} now={q.results.length ? Math.max(0, d - 1) : 0} name={name} kit={kit} onTeam={onTeam} /></div>; }
    const zone = (id: string, p: number): Zone | null => (p < q.advance ? { kind: 'playoff', label: 'Pasan de ronda' } : q.advance ? null : t.places.has(id) ? (t.places.get(id) === 'mundial' ? { kind: 'playoff', label: 'Al Mundial' } : { kind: 'playoff2', label: 'Repechaje' }) : null);
    if (at >= 0 && T[at]) return <Table key={at} sport={sport} rows={T[at]} name={name} kit={kit} mine={mine} onTeam={onTeam} zone={(r, p) => zone(r.id, p)} />;
    const text = t.hint || passText(q);
    return <>{text && <p className={m.bracketNote}>{text}</p>}<Groups q={q} me={me} places={q.advance ? undefined : t.places} name={name} kit={kit} onPick={onGroup} /></>;
}
/** La barra de un torneo abierto: volver, su nombre y las partes. Con un grupo abierto, se vuelve a todos los grupos. */
export function TourBar({ t, part, group, onBack, onPart }: { t: CupTour; part: TourPart; group: number; onBack: () => void; onPart: (p: TourPart) => void }) {
    const one = t.q?.groups.length === 1, l = partsOf(t), inside = part === 'grupos' && !one && group >= 0;
    if (inside) return <nav className={k.sub} aria-label={t.title}><button type="button" onClick={() => onPart('grupos')}><span>Grupos</span></button><strong className={m.tourBar}>{groupName(t.q!, group)} · {t.title} {t.year}</strong></nav>;
    return <nav className={k.sub} aria-label={t.title}><button type="button" onClick={onBack}><span>Torneos</span></button><strong className={m.tourBar}>{t.title} {t.year}</strong>{l.length > 1 && l.map((p) => <button key={p} type="button" aria-current={part === p ? 'page' : undefined} onClick={() => onPart(p)}><span>{p === 'grupos' ? (one ? 'Tabla' : 'Grupos') : p === 'cuadro' ? 'Cuadro' : p === 'goleo' ? 'Estadísticas' : 'Partidos'}</span></button>)}</nav>;
}
