'use client';

import { Fragment, useRef, useState, type MouseEvent } from 'react';
import { emblemOf } from '@/features/primera/data/emblems';
import { findClub, faceOff, toMatchTeam, type Club, type Gender, type Sport } from '@/features/primera/data/model';
import { DIFFICULTIES, type Side } from '@/features/primera/match/core';
import { LEAGUE_MAX, leagueBracket, leagueRounds, leagueTable, newLeague, nextGame, playGame, problem, skipToMine, type League } from '@/features/primera/season/custom';
import { roundName, winnerOf } from '@/features/primera/season/league';
import Bracket from './Bracket';
import CupWon from './CupWon';
import { Escala } from './escala';
import MatchScreen, { type MatchResult } from './MatchScreen';
import { pasar } from './paso';
import { Confirm, Rail, Sheet, Stepper, type IconName } from './menu';
import { TeamPicker } from './QuickMatch';
import type { Prefs } from './storage';
import Fixture from './Fixture';
import Scorers from './Scorers';
import TeamSheet from './TeamSheet';
import { titleZone } from '@/features/primera/season/zones';
import { BigCrest, Crest, Flag, MatchPrefs, rivalIn, Table, toResult, useBack } from './ui';
import s from './game.module.css';
import k from './menu.module.css';
import m from './modes.module.css';

export default function LeagueMode({ sport, leagues, own, prefs, onChange, onBack }: { sport: Sport; leagues: League[]; own: Club[]; prefs: Prefs; onChange: (l: League[]) => void; onBack: () => void }) {
    const [open, setOpen] = useState<string | null>(null), [creating, setCreating] = useState(false);
    const l = leagues.find((q) => q.id === open);
    const shut = () => pasar(() => { setCreating(false); setOpen(null); }, true);
    useBack(creating || l ? shut : null);
    if (creating) return <NewLeague sport={sport} own={own} prefs={prefs} onBack={shut} onCreate={(q) => pasar(() => { onChange([q, ...leagues]); setCreating(false); setOpen(q.id); })} />;
    if (l) return <LeagueView l={l} own={own} onBack={shut} onChange={(q) => onChange(leagues.map((x) => (x.id === q.id ? q : x)))} onDelete={() => { onChange(leagues.filter((x) => x.id !== l.id)); setOpen(null); }} />;
    return <section className={s.form}>
        <header className={s.bar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>Ligas propias</h2></header>
        {leagues.length > 0 ? <ul className={s.saves}>{leagues.map((q) => { const n = nextGame(q); return <li key={q.id}><button type="button" onClick={() => pasar(() => setOpen(q.id))}><strong>{q.name}</strong><small>{q.teams.length} equipos · {q.champion ? `Campeón: ${findClub(sport, q.champion, own)?.name ?? '-'}` : n?.label}</small></button></li>; })}</ul>
            : <p className={s.lead}>Elegí de cuatro a dieciséis equipos, el formato y cuáles manejás. Pueden ser varios, para jugar con amigos por turnos.</p>}
        <button type="button" className={s.go} onClick={() => pasar(() => setCreating(true))}>Crear una liga</button>
    </section>;
}

/** La semilla de una liga nueva: el único azar que no sale del motor. */
const freshSeed = () => Math.floor(Math.random() * 2 ** 31);

function NewLeague({ sport, own, prefs, onCreate, onBack }: { sport: Sport; own: Club[]; prefs: Prefs; onCreate: (l: League) => void; onBack: () => void }) {
    const [name, setName] = useState('Mi liga'), [gender, setGender] = useState<Gender>(sport === 'hockey' ? 'f' : 'm'), [teams, setTeams] = useState<Club[]>([]), [humans, setHumans] = useState<string[]>([]);
    const [legs, setLegs] = useState<0 | 1 | 2>(1), [playoff, setPlayoff] = useState<0 | 2 | 4 | 8>(4), [p, setP] = useState(prefs), [step, setStep] = useState(false);
    useBack(step ? () => setStep(false) : null);
    const ids = teams.map((t) => t.id), po = legs ? playoff : 0, why = problem({ name, teams: ids, legs, playoff: po });
    const toggle = (c: Club) => { if (ids.includes(c.id)) { setTeams(teams.filter((t) => t.id !== c.id)); setHumans(humans.filter((h) => h !== c.id)); } else if (teams.length < LEAGUE_MAX) { setTeams([...teams, c]); if (!teams.length) setHumans([c.id]); } };
    const create = () => { const seed = freshSeed(); onCreate(newLeague({ id: `liga-${seed.toString(36)}`, name: name.trim(), sport, gender, teams: ids, humans, legs, playoff: po, difficulty: p.difficulty, seconds: p.seconds }, seed)); };
    const few = teams.length < 4;
    if (!step) return <section className={s.quick}>
        <header className={s.bar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>Crear una liga: los equipos</h2></header>
        <div className={s.setup}>
            <Stepper label="Rama" value={gender} onChange={(g) => { setGender(g as Gender); setTeams([]); setHumans([]); }} options={[{ id: 'f', label: 'Femenino' }, { id: 'm', label: 'Masculino' }]} />
            <div><h3>{teams.length} de {LEAGUE_MAX}</h3>{teams.length > 0 ? <ul className={s.chosen}>{teams.map((t) => <li key={t.id}><label><Crest id={t.id} name={t.name} kit={t.kit} size={26} />{t.name}</label><button type="button" aria-label={`Sacar a ${t.name}`} onClick={() => toggle(t)}>×</button></li>)}</ul> : <p className={s.note}>Tocá los equipos de la lista para sumarlos.</p>}</div>
        </div>
        <TeamPicker key={gender} sport={sport} gender={gender} own={own} value={ids} onPick={toggle} tall />
        <div className={s.dock}><button type="button" className={s.go} disabled={few} onClick={() => setStep(true)}>{few ? 'Elegí al menos cuatro equipos' : 'Seguir'}</button></div>
    </section>;
    return <section className={s.quick}>
        <header className={s.bar}><button type="button" className={s.back} onClick={() => setStep(false)}>Volver</button><h2>Crear una liga: el formato</h2></header>
        <div className={s.setup}>
            <div className={s.fields}><label>Nombre<input value={name} maxLength={32} onChange={(e) => setName(e.target.value)} /></label></div>
            <div className={s.prefs}><Stepper label="Formato" value={String(legs)} onChange={(v) => setLegs(Number(v) as 0 | 1 | 2)} options={[{ id: '1', label: 'Una rueda' }, { id: '2', label: 'Ida y vuelta' }, { id: '0', label: 'Copa directa' }]} />
            {legs > 0 && <Stepper label="Playoffs" value={String(playoff)} onChange={(v) => setPlayoff(Number(v) as 0 | 2 | 4 | 8)} options={[{ id: '0', label: 'Sin playoffs' }, { id: '2', label: 'Final' }, { id: '4', label: 'Semifinales' }, { id: '8', label: 'Cuartos' }]} />}</div>
            <MatchPrefs prefs={p} onChange={setP} />
        </div>
        <div className={s.picker} data-tall><p className={s.note}>{humans.length ? 'Marcá los que manejás. El resto se simula.' : 'No manejás ninguno: la liga se simula entera.'}</p>
            <ul>{teams.map((t) => <li key={t.id}><button type="button" role="checkbox" aria-checked={humans.includes(t.id)} aria-pressed={undefined} data-on={humans.includes(t.id) || undefined} onClick={() => setHumans(humans.includes(t.id) ? humans.filter((h) => h !== t.id) : [...humans, t.id])}><Crest id={t.id} name={t.name} kit={t.kit} size={34} /><span>{t.name}</span><b>{humans.includes(t.id) ? 'Vos' : ''}</b></button></li>)}</ul></div>
        <div className={s.dock}><button type="button" className={s.go} disabled={!!why} onClick={create}>{why ?? 'Crear la liga'}</button></div>
    </section>;
}

type LeagueTab = 'inicio' | 'tabla' | 'cuadro' | 'goleo' | 'partidos';
function LeagueView({ l, own, onChange, onBack, onDelete }: { l: League; own: Club[]; onChange: (l: League) => void; onBack: () => void; onDelete: () => void }) {
    const [side, setSide] = useState<Side | null>(null), [sure, setSure] = useState(false), [tune, setTune] = useState(false), [tab, setTab] = useState<LeagueTab>('inicio'), [team, setTeam] = useState<string | null>(null), last0 = useRef(0);
    // Un segundo toque apurado no juega otro partido.
    const sim = (e: MouseEvent) => { if (e.timeStamp - last0.current < 700) return; last0.current = e.timeStamp; onChange(playGame(l, own)); };
    const g = nextGame(l), club = (id: string) => findClub(l.sport, id, own)!, name = (id: string) => club(id)?.name ?? 'Equipo borrado';
    if (side !== null && g) { const f = faceOff(l.sport, toMatchTeam(l.sport, club(g.h)), toMatchTeam(l.sport, club(g.a))); return <Escala local={f.local}><MatchScreen sport={l.sport} home={f.home} away={f.away} human={side} difficulty={l.difficulty} seconds={l.seconds} seed={(l.rng ^ (l.results.length * 7919)) >>> 0} knockout={g.knockout} female={l.gender === 'f'} title={`${l.name} · ${g.label}`} emblem={emblemOf({ sport: l.sport, name: l.name })}
        onEnd={(r: MatchResult) => pasar(() => { setSide(null); onChange(playGame(l, own, toResult(l.sport, g.h, g.a, r, g.knockout))); }, true)} onQuit={() => pasar(() => setSide(null), true)} /></Escala>; }
    if (l.champion && l.humans.includes(l.champion) && !l.cheered && club(l.champion)) { const end = l.ko.at(-1)?.results[0], home = end?.h === l.champion; return <CupWon id={l.champion} kit={club(l.champion).kit} club={name(l.champion)} female={l.gender === 'f'} where={name(l.champion)} title={l.name} score={end && (home ? `${end.hs}-${end.as}` : `${end.as}-${end.hs}`)} rival={end && name(home ? end.a : end.h)} onClose={() => onChange({ ...l, cheered: true })} />; }
    const stages = leagueBracket(l);
    const mine = g ? ([g.h, g.a] as const).map((id) => l.humans.includes(id)) : [false, false];
    const rows = l.legs > 0 ? leagueTable(l) : [], items: { id: LeagueTab; label: string; icon: IconName }[] = [{ id: 'inicio', label: 'Inicio', icon: 'inicio' }, ...(rows.length ? [{ id: 'tabla' as const, label: 'Tabla', icon: 'tabla' as const }] : []), ...(stages.length ? [{ id: 'cuadro' as const, label: l.legs ? 'Playoffs' : 'Cuadro', icon: 'ranking' as const }] : []), ...(rows.length ? [{ id: 'goleo' as const, label: 'Goleadores', icon: 'plantel' as const }] : []), { id: 'partidos', label: 'Partidos', icon: 'historia' }];
    const R = leagueRounds(l); let round = 0; for (let n = l.results.length; round < R.length && n >= R[round].length; round++) n -= R[round].length;
    const last = l.results.slice().reverse();
    const cups = l.ko.slice().reverse().map((q) => <div key={`ronda-${q.pairs.length}`}><h3>{roundName(q.pairs.length * 2)}</h3><ul className={s.results}>{q.pairs.map(([h, a], i) => { const r = q.results[i], w = r && winnerOf(r); return <li key={`cruce-${i}`}><span data-win={w === h || undefined}><Flag id={h} /> {name(h)}</span><b>{r ? `${r.hs}-${r.as}` : 'vs'}</b><span data-win={w === a || undefined}><Flag id={a} /> {name(a)}</span></li>; })}</ul></div>);
    return <section className={k.hub}>
        <header className={k.hubBar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>{l.name}<small>{l.teams.length} equipos</small></h2></header>
        <Rail<LeagueTab> label="Secciones de la liga" value={tab} onChange={setTab} items={items} />
        <div key={tab} className={k.pane} data-fix={tab === 'inicio' || undefined} data-board={tab === 'tabla' || undefined}>
            {tab === 'inicio' && <div className={k.start}><div data-foot={(g && l.humans.length > 0) || undefined}>
                {g ? <article className={k.big}><h3>{g.label}</h3>
                    <div className={k.fixture}>{[g.h, g.a].map((id, i) => <Fragment key={id}>{i === 1 && <b aria-hidden="true">vs</b>}<div><BigCrest id={id} name={name(id)} kit={club(id).kit} /><em>{name(id)}{l.humans.includes(id) ? ' · vos' : ''}</em></div></Fragment>)}</div>
                    <div className={k.acts} data-both={(mine[0] && mine[1]) || undefined}>{mine.map((m, i) => m && <button key={i} type="button" className={s.go} onClick={() => pasar(() => setSide(i as Side))}>{mine[0] && mine[1] ? `Jugar con ${club(i ? g.a : g.h).short}` : 'Jugar'}</button>)}
                        {!mine[0] && !mine[1] && <button type="button" className={s.go} onClick={() => onChange(skipToMine(l, own))}>{l.humans.length ? 'Ir a mi partido' : 'Simular todo'}</button>}
                        <button type="button" className={s.alt} onClick={sim}>Simular</button></div>
                </article> : l.champion && <article className={k.big}><h3>Campeón</h3><div className={k.fixture} data-one><div><BigCrest id={l.champion} name={name(l.champion)} kit={club(l.champion).kit} /><em>{name(l.champion)}</em></div></div></article>}
                {g && l.humans.length > 0 && <div className={m.quick}><button type="button" onClick={() => setTune(true)}>Dificultad: {DIFFICULTIES.find((q) => q.id === l.difficulty)?.label}</button></div>}</div>
                <div>{last[0] && <p className={k.said}>{name(last[0].h)} {last[0].hs}-{last[0].as} {name(last[0].a)}</p>}{rows.length > 0 && !l.ko.length ? <button type="button" className={k.mini} onClick={() => setTab('tabla')}><strong>Tabla<em>Ver todo</em></strong>{rows.slice(0, 5).map((r, i) => <span key={r.id} data-me={l.humans.includes(r.id) || undefined}><u>{i + 1}</u><Crest id={r.id} name={name(r.id)} kit={club(r.id).kit} size={20} />{name(r.id)}<b>{r.pts}</b></span>)}</button> : cups}</div>
            </div>}
            {tab === 'tabla' && <Table onTeam={setTeam} sport={l.sport} rows={rows} name={name} kit={(id) => club(id).kit} mine={l.humans} next={(id) => rivalIn(R[round], id)} zone={(_, i) => titleZone(l.playoff, i)} />}
            {tab === 'cuadro' && <>{l.legs > 0 && !l.ko.length && <p className={m.bracketNote}>{l.results.length ? 'Si la liga terminara hoy, se cruzarían así.' : 'El cuadro se arma con la tabla.'}</p>}<Bracket stages={stages} last={R.length} me={l.humans.length === 1 ? l.humans[0] : undefined} name={name} kit={(id) => club(id).kit} onTeam={setTeam} /></>}
            {tab === 'goleo' && <Scorers sport={l.sport} female={l.gender === 'f'} results={l.results} squad={(id) => toMatchTeam(l.sport, club(id))} seed={0} name={name} kit={(id) => club(id).kit} mine={l.humans} />}
            {tab === 'partidos' && <div className={s.cols}>{cups.length > 0 && <div className={s.stack}>{cups}</div>}{l.legs > 0 && <Fixture onTeam={setTeam} key={round} rounds={R} results={l.results} now={round} mine={l.humans.length === 1 ? l.humans[0] : undefined} name={name} kit={(id) => club(id).kit} />}<div className={s.stack}>
                <div className={s.actions}><button type="button" className={s.alt} onClick={() => setSure(true)}>Borrar la liga</button></div></div></div>}
        </div>
        {team && club(team) && <TeamSheet key={team} sport={l.sport} female={l.gender === 'f'} team={toMatchTeam(l.sport, club(team))} level={club(team).level} row={rows.find((r) => r.id === team)} place={rows.length ? `${rows.findIndex((r) => r.id === team) + 1}.º de ${l.name}` : undefined} onClose={() => setTeam(null)} />}
        {tune && <Sheet title="Cómo se juega" onClose={() => setTune(false)}><MatchPrefs prefs={l} onChange={({ difficulty, seconds }) => onChange({ ...l, difficulty, seconds })} /></Sheet>}
        {sure && <Confirm danger title={`Borrar ${l.name}`} text="Se pierden la tabla y los resultados. No se puede deshacer." yes="Borrar para siempre" onYes={onDelete} onClose={() => setSure(false)} />}
    </section>;
}
