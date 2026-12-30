/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { Fragment, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { emblemOf } from '@/features/primera/data/emblems';
import { enOrden, faceOff, type Club, type Kit } from '@/features/primera/data/model';
import { DIFFICULTIES, type Side } from '@/features/primera/match/core';
import { areasOf, clubIn, fate, firstTables, hasTable, leagueBracket, leagueRounds, leagueSquad, leagueTable, leagueTables, leagueTeam, nextGame, playGame, setLeagueSquad, settled, sideBrackets, skipToMine, through, zoned, type League } from '@/features/primera/season/custom';
import { golden, lastPhase, titleZones } from '@/features/primera/season/formato';
import { winnerOf, type Row } from '@/features/primera/season/league';
import { titleZone } from '@/features/primera/season/zones';
import Bracket from './Bracket';
import CupWon from './CupWon';
import { Escala } from './escala';
import Fixture from './Fixture';
import LeagueSquad from './LeagueSquad';
import MatchScreen, { type MatchResult } from './MatchScreen';
import { Confirm, Rail, Sheet, type IconName } from './menu';
import { pasar } from './paso';
import { SEVEN_TIME } from './QuickMatch';
import Scorers from './Scorers';
import Simulado from './Simulado';
import { deLiga, deTodas, type Simulado as Simulada } from './simulados';
import TeamSheet from './TeamSheet';
import { GroupCards } from './Torneos';
import { BigCrest, Crest, MatchPrefs, rivalIn, Table, toResult } from './ui';
import s from './game.module.css';
import k from './menu.module.css';
import m from './modes.module.css';

type LeagueTab = 'inicio' | 'plantel' | 'tabla' | 'cuadro' | 'goleo' | 'partidos' | 'editar';
/** Las estadísticas de la liga, con los playoffs incluidos. */
function LeagueScorers({ l, own, name, kit }: { l: League; own: Club[]; name: (id: string) => string; kit: (id: string) => Kit }) {
    const games = useMemo(() => [...l.results, ...l.ko.flatMap((x) => x.results.filter(Boolean))], [l]);
    return <Scorers sport={l.sport} female={l.gender === 'f'} results={games} squad={(id) => leagueTeam(l, id, own)} seed={0} name={name} kit={kit} mine={l.humans} />;
}
/** Una liga propia, un torneo de época o un seven de fin de temporada: el partido que viene, las tablas y los cuadros. */
export default function LeagueView({ l, own, onChange, onBack, onDelete, edit, about, end }: { l: League; own: Club[]; onChange: (l: League) => void; onBack: () => void; onDelete?: () => void; /** El editor, si el formato se puede cambiar. */ edit?: ReactNode; /** Cómo se juega, contado. */ about?: { title: string; body: ReactNode }; /** Lo que se puede hacer al terminar. */ end?: ReactNode }) {
    const [side, setSide] = useState<Side | null>(null), [sure, setSure] = useState(false), [tune, setTune] = useState(false), [how, setHow] = useState(false), [tab, setTab] = useState<LeagueTab>('inicio'), [asked, setView] = useState<string | null>(null), [team, setTeam] = useState<string | null>(null), last0 = useRef(0), [simulada, setSimulada] = useState<Simulada | null>(null);
    // Un segundo toque apurado no juega otro partido.
    const sim = (e: MouseEvent) => { if (e.timeStamp - last0.current < 700) return; last0.current = e.timeStamp; const n = playGame(l, own), ver = mine.some(Boolean) ? deLiga(l, n, own) : null; if (ver) pasar(() => { onChange(n); setSimulada(ver); }); else onChange(n); };
    /** Hasta mi partido, o la liga entera si ya no juego: ahí se ven los últimos resultados. */
    const todo = () => { const n = skipToMine(l, own), ver = n.champion ? deTodas(l, n, own) : null; if (ver) pasar(() => { onChange(n); setSimulada(ver); }); else onChange(n); };
    const g = nextGame(l), club = (id: string) => clubIn(l, id, own)!, name = (id: string) => club(id)?.name ?? 'Equipo borrado', kit = (id: string) => club(id).kit, played = l.results.length + [...l.ko, ...(l.side ?? []).flat()].reduce((n, q) => n + q.results.length, 0);
    if (side !== null && g) { const f = faceOff(l.sport, leagueTeam(l, g.h, own), leagueTeam(l, g.a, own)); return <Escala local={f.local}><MatchScreen ajustes={<MatchPrefs sport={l.sport} prefs={l} onChange={({ difficulty, seconds }) => onChange({ ...l, difficulty, seconds })} times={l.shape?.seven ? SEVEN_TIME : undefined} />} sport={l.sport} home={f.home} away={f.away} human={side} difficulty={l.difficulty} seconds={l.seconds} seed={(l.rng ^ (played * 7919)) >>> 0} knockout={g.knockout} female={l.gender === 'f'} tryPts={l.shape?.tryPts} bonus={l.shape?.plain ? 'no' : l.shape?.bonus} title={`${l.name} · ${g.label}`} torneo={l.copa ? 'copa' : 'liga'} emblem={emblemOf({ sport: l.sport, name: l.name })}
        onTeam={(q) => { const id = side ? g.a : g.h; onChange(setLeagueSquad(l, id, enOrden(leagueSquad(l, id, own).players, q).map((p) => p.id))); }}
        onEnd={(r: MatchResult) => pasar(() => { setSide(null); onChange(playGame(l, own, toResult(l.sport, g.h, g.a, r, g.knockout))); }, true)} onQuit={() => pasar(() => setSide(null), true)} /></Escala>; }
    if (simulada) return <Simulado q={simulada} onClose={() => setSimulada(null)} />;
    if (l.champion && l.humans.includes(l.champion) && !l.cheered && club(l.champion)) { const f = l.ko.at(-1)?.results[0], home = f?.h === l.champion; return <CupWon id={l.champion} kit={kit(l.champion)} club={name(l.champion)} female={l.gender === 'f'} where={name(l.champion)} title={l.name} metal={l.copa?.metal} score={f && (home ? `${f.hs}-${f.as}` : `${f.as}-${f.hs}`)} rival={f && name(home ? f.a : f.h)} onClose={() => onChange({ ...l, cheered: true })} />; }
    const stages = leagueBracket(l), more = sideBrackets(l), many = zoned(l), T = hasTable(l) ? leagueTables(l) : [], q = l.shape ?? {}, on = through(l), open = l.second ? firstTables(l) : [];
    const mine = g ? ([g.h, g.a] as const).map((id) => l.humans.includes(id)) : [false, false], one = l.humans.length === 1 ? l.humans[0] : undefined;
    // Con dos fases de zonas, la que terminó queda para mirarla.
    const areas = areasOf(l), areaName = (i: number) => (many ? areas[i].name : 'Tabla'), openName = (i: number) => (open.length > 1 ? q.zones![i].name : 'Primera fase'), aside = asked && /^[zp]\d+$/.test(asked) ? { first: asked[0] === 'p', i: Number(asked.slice(1)) } : null, went = new Map(l.second ? titleZones(lastPhase(q, l.second)).flatMap((z) => z.ids).map((id) => [id, 'sigue']) : []);
    const home = Math.max(0, T.findIndex((t) => t.some((r) => l.humans.includes(r.id))));
    const views = !many ? [] : [{ id: 'todas', label: l.second ? 'Segunda fase' : q.cross && T.length < 5 ? 'Conferencias' : 'Todas las zonas' }, ...(q.cross && T.length < 5 ? [{ id: 'general', label: 'General' }] : []), { id: `z${home}`, label: areaName(home) }, ...(aside && !aside.first && aside.i < T.length && aside.i !== home ? [{ id: asked!, label: areaName(aside.i) }] : []), ...(open.length ? [{ id: 'primera', label: 'Primera fase' }] : []), ...(aside?.first && open.length > 1 ? [{ id: asked!, label: openName(aside.i) }] : [])], view = views.some((v) => v.id === asked) ? asked! : 'todas';
    const items: { id: LeagueTab; label: string; icon: IconName }[] = [{ id: 'inicio', label: 'Inicio', icon: 'inicio' }, ...(l.humans.some((id) => club(id)) ? [{ id: 'plantel' as const, label: 'Plantel', icon: 'plantel' as const }] : []), ...(T.length ? [{ id: 'tabla' as const, label: 'Tabla', icon: 'tabla' as const }] : []), ...(stages.length ? [{ id: 'cuadro' as const, label: T.length ? 'Playoffs' : 'Cuadro', icon: 'ranking' as const }] : []), ...(l.results.length || l.ko.some((x) => x.results.length) ? [{ id: 'goleo' as const, label: 'Estadísticas', icon: 'ranking' as const }] : []), ...(T.length ? [{ id: 'partidos' as const, label: 'Partidos', icon: 'historia' as const }] : []), ...(edit ? [{ id: 'editar' as const, label: 'Editar', icon: 'ajustes' as const }] : [])];
    const R = leagueRounds(l); let round = 0; for (let n = l.results.length; round < R.length && n >= R[round].length; round++) n -= R[round].length;
    const lastDay = [...l.results, ...l.ko.flatMap((x) => x.results)], late = [...(l.side ?? []).flat().flatMap((x) => x.results), ...(l.third?.results ?? [])], last = l.champion ? l.ko.at(-1)?.results[0] ?? lastDay.at(-1) : (g?.knockout && late.length ? late.at(-1) : lastDay.at(-1));
    const out = one && g?.h !== one && g?.a !== one ? fate(l, one) : null, main = T[home], spot = main ? main.findIndex((r) => l.humans.includes(r.id)) : -1, from = main ? Math.max(0, Math.min(spot - 2, main.length - 5)) : 0;
    const zone = (r: Row, i: number) => (!many && !q.then ? titleZone(l.playoff, i) : on.best.includes(r.id) ? { kind: 'playoff2' as const, label: 'Entre los mejores que siguen' } : on.ids.has(r.id) ? { kind: 'playoff' as const, label: q.then && !l.second ? 'Pelean el título en la segunda fase' : 'Pasan de ronda' } : null), gone = (r: Row) => (went.has(r.id) ? { kind: 'playoff' as const, label: 'Pelearon el título en la segunda fase' } : null);
    const boards = [...(golden(q) ? [{ name: 'Copa de Oro', stages }] : stages.length ? [{ name: '', stages }] : []), ...more.filter((b) => b.name !== 'Tercer puesto' || l.third)];
    const erase = onDelete && <div className={s.actions}><button type="button" className={s.alt} onClick={() => setSure(true)}>{l.shape?.old ? 'Borrar el torneo' : l.copa ? 'Borrar la copa' : 'Borrar la liga'}</button></div>;
    return <section className={k.hub}>
        <header className={k.hubBar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>{l.name}<small>{l.teams.length} equipos{one ? ` · Jugás con ${name(one)}` : ''}</small></h2></header>
        <Rail<LeagueTab> label="Secciones de la liga" value={tab} onChange={setTab} items={items} />
        <div key={`${tab}-${view}`} className={k.pane} data-fix={tab === 'inicio' || undefined} data-board={tab === 'tabla' || undefined}>
            {tab === 'inicio' && <div className={k.start}><div data-foot={(g && l.humans.length > 0) || undefined}>
                {g ? <article className={k.big}><h3>{g.label}</h3>
                    <div className={k.fixture}>{[g.h, g.a].map((id, i) => <Fragment key={id}>{i === 1 && <b aria-hidden="true">vs</b>}<div><BigCrest id={id} name={name(id)} kit={kit(id)} /><em>{name(id)}{l.humans.includes(id) && !one ? ' · vos' : ''}</em></div></Fragment>)}</div>
                    <div className={k.acts} data-both={(mine[0] && mine[1]) || undefined}>{mine.map((x, i) => x && <button key={i} type="button" className={s.go} onClick={() => pasar(() => setSide(i as Side))}>{mine[0] && mine[1] ? `Jugar con ${club(i ? g.a : g.h).short}` : 'Jugar'}</button>)}
                        {!mine[0] && !mine[1] && <button type="button" className={s.go} onClick={todo}>{l.humans.length && !out ? 'Ir a mi partido' : 'Simular todo'}</button>}
                        <button type="button" className={s.alt} onClick={sim}>Simular</button></div>
                </article> : l.champion && <article className={k.big}><h3>{l.gender === 'f' ? 'Campeonas' : 'Campeón'}</h3><div className={k.fixture} data-one><div><BigCrest id={l.champion} name={name(l.champion)} kit={kit(l.champion)} /><em>{name(l.champion)}</em></div></div>{end && <div className={k.acts} data-end>{end}</div>}</article>}
                {(g || about) && <div className={m.quick}>{g && l.humans.length > 0 && <button type="button" onClick={() => setTune(true)}>Dificultad: {DIFFICULTIES.find((x) => x.id === l.difficulty)?.label}</button>}{about && <button type="button" onClick={() => setHow(true)}>{about.title}</button>}</div>}</div>
                <div>{out && <p className={k.said} role="status">{out === 'Campeón' ? 'Saliste campeón.' : /^(Ganaste|Perdiste|Mantuviste)/.test(out) ? `${out}.` : `Terminaste: ${out}.`}</p>}{last && <p className={k.said}>{name(last.h)} {last.hs}-{last.as} {name(last.a)}</p>}
                    {main && !l.ko.length ? <button type="button" className={k.mini} onClick={() => { setView(many ? `z${home}` : null); setTab('tabla'); }}><strong>{areaName(home)}<em>Ver todo</em></strong>{main.slice(from, from + 5).map((r, i) => <span key={r.id} data-me={l.humans.includes(r.id) || undefined}><u>{from + i + 1}</u><Crest id={r.id} name={name(r.id)} kit={kit(r.id)} size={20} />{name(r.id)}<b>{r.pts}</b></span>)}</button>
                        : l.ko.slice().reverse().slice(0, 2).map((x, i) => <button key={l.ko.length - i} type="button" className={k.mini} onClick={() => setTab('cuadro')}><strong>{stages[l.ko.length - 1 - i]?.name}<em>Ver el cuadro</em></strong>{x.pairs.slice(0, 4).map(([h, a], j) => <span key={h} data-cross data-me={l.humans.includes(h) || l.humans.includes(a) || undefined}><span data-won={(x.results[j] && winnerOf(x.results[j]) === h) || undefined}>{name(h)}</span><b>{x.results[j] ? `${x.results[j].hs}-${x.results[j].as}` : 'vs'}</b><span data-won={(x.results[j] && winnerOf(x.results[j]) === a) || undefined}>{name(a)}</span></span>)}</button>)}</div>
            </div>}
            {tab === 'plantel' && <LeagueSquad l={l} own={own} onChange={onChange} />}
            {tab === 'tabla' && (!many ? <Table onTeam={setTeam} sport={l.sport} rows={T[0]} name={name} kit={kit} mine={l.humans} next={(id) => rivalIn(R[round], id)} zone={zone} />
                : <><nav className={k.sub} aria-label="Zonas">{views.map((v) => <button key={v.id} type="button" aria-current={view === v.id ? 'page' : undefined} onClick={() => setView(v.id)}><span>{v.label}</span></button>)}</nav>
                    {view === 'todas' ? <GroupCards tables={T} title={areaName} pass={0} places={new Map([...on.ids].map((id) => [id, 'sigue']))} me={one ?? ''} name={name} kit={kit} onPick={(i) => setView(`z${i}`)} />
                        : view === 'primera' && open.length > 1 ? <GroupCards tables={open} title={openName} pass={0} places={went} me={one ?? ''} name={name} kit={kit} onPick={(i) => setView(`p${i}`)} />
                        : view === 'primera' || aside?.first ? <Table onTeam={setTeam} sport={l.sport} rows={open[aside?.first ? aside.i : 0]} name={name} kit={kit} mine={l.humans} zone={gone} />
                        : <Table onTeam={setTeam} sport={l.sport} rows={view === 'general' ? leagueTable(l) : T[Number(view.slice(1))]} name={name} kit={kit} mine={l.humans} next={(id) => rivalIn(R[round], id)} zone={view === 'general' ? () => null : zone} />}</>)}
            {tab === 'cuadro' && <>{T.length > 0 && !l.ko.length && <p className={m.bracketNote}>{settled(l) ? 'Si se terminara hoy, se cruzarían así.' : 'El cuadro se arma con las tablas.'}</p>}{boards.map((b) => <Fragment key={b.name}>{b.name && b.stages[0]?.name !== b.name && <h3>{b.name}</h3>}<Bracket stages={b.stages} cup={!b.name || /^Copa/.test(b.name)} last={R.length || undefined} me={one} name={name} kit={kit} onTeam={setTeam} /></Fragment>)}{!T.length && !edit && erase}</>}
            {tab === 'goleo' && <LeagueScorers l={l} own={own} name={name} kit={kit} />}
            {tab === 'editar' && <>{edit}{erase}</>}
            {tab === 'partidos' && <div className={s.cols}><Fixture onTeam={setTeam} key={round} rounds={R} results={l.results} now={round} mine={one} name={name} kit={kit} />{!edit && <div className={s.stack}>{erase}</div>}</div>}
        </div>
        {team && club(team) && <TeamSheet key={team} sport={l.sport} female={l.gender === 'f'} team={leagueTeam(l, team, own)} level={l.shape?.lv?.[team] ?? club(team).level} row={[...T, ...open].flat().find((r) => r.id === team)} place={[...T.map((t, i) => [t, many ? areaName(i) : l.name] as const), ...open.map((t, i) => [t, openName(i)] as const)].flatMap(([t, at]) => { const p = t.findIndex((r) => r.id === team); return p < 0 ? [] : [`${p + 1}.º de ${at}`]; })[0]} onClose={() => setTeam(null)} />}
        {tune && <Sheet title="Cómo se juega" onClose={() => setTune(false)}><MatchPrefs sport={l.sport} prefs={l} onChange={({ difficulty, seconds }) => onChange({ ...l, difficulty, seconds })} times={q.seven ? SEVEN_TIME : undefined} /></Sheet>}
        {how && about && <Sheet title={about.title} onClose={() => setHow(false)}>{about.body}</Sheet>}
        {sure && onDelete && <Confirm danger title={`Borrar ${l.name}`} text="Se pierden la tabla y los resultados. No se puede deshacer." yes="Borrar para siempre" onYes={onDelete} onClose={() => setSure(false)} />}
    </section>;
}
