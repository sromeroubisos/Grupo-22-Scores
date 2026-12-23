'use client';

import Link from 'next/link';
import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { applyEdits, CLUBS, type Sport } from '@/features/primera/data/model';
import { clubOf, divisionName, nextMatch, type Career } from '@/features/primera/season/club';
import ClubEdits from './ClubEdits';
import ClubMode from './ClubMode';
import CupMode, { kindOf } from './CupMode';
import LeagueMode from './LeagueMode';
import { doneSteps } from './MatchScreen';
import { OFFLINE_TEXT, useOffline } from './offline';
import { Arrow, Sheet } from './menu';
import { useMusic } from './music';
import ProMode from './ProMode';
import PracticeMode from './PracticeMode';
import QuickMatch from './QuickMatch';
import { emptySave, load, store, type Save } from './storage';
import TeamEditor from './TeamEditor';
import { BigCrest, useBack, useBackRoot, useNoPull } from './ui';
import { Shield } from './Shield';
import s from './game.module.css';
import k from './menu.module.css';

type Screen = 'home' | 'learn' | 'quick' | 'seven' | 'tour' | 'cup' | 'practice' | 'club' | 'pro' | 'nations' | 'leagues' | 'teams' | 'edits';

export default function PrimeraGame({ sport }: { sport: Sport }) {
    const [screen, setScreen] = useState<Screen>('home');
    const [save, setSave] = useState<Save | null>(null), [old, setOld] = useState(false), [lost, setLost] = useState(false), [making, setMaking] = useState(false);
    useEffect(() => { const l = load(sport); if (l.kind === 'outdated') setOld(true); const v = l.kind === 'ok' ? l.save : emptySave(sport); applyEdits(sport, v.edits); setSave(v); }, [sport]);
    const up = useCallback((patch: Partial<Save>) => setSave((p) => { const n = { ...p!, ...patch }; setLost(!store(n)); return n; }), []);
    const setPro = useCallback((i: number, c: Career | null) => setSave((p) => { const pros = p!.pros.slice(); if (c) pros[Math.min(i, pros.length)] = c; else pros.splice(i, 1); const n = { ...p!, pros }; setLost(!store(n)); return n; }), []), setCups = useCallback((cups: Save['cups']) => up({ cups }), [up]);
    const page = useRef<HTMLElement>(null);
    // El juego tapa el sitio entero: la cabecera y el pie quedan fuera del Tab y del lector de pantalla.
    useEffect(() => {
        const under = [...document.querySelectorAll<HTMLElement>('header, footer, nav')].filter((e) => !page.current?.contains(e) && !e.inert);
        for (const e of under) e.inert = true;
        return () => { for (const e of under) e.inert = false; };
    }, []);
    // Lo que se abre desde Crear vuelve a Crear.
    const home = () => setScreen('home'), made = () => { setScreen('home'); setMaking(true); }, leave = () => (['leagues', 'teams', 'edits'].includes(screen) ? made() : home());
    useNoPull(page); useBackRoot(); useBack(screen === 'home' ? null : leave);
    const offline = useOffline(sport), [music, toggleMusic] = useMusic();
    const c = save?.career, best = CLUBS[sport].filter((q) => q.group === 'sel' && q.gender === (sport === 'hockey' ? 'f' : 'm')).sort((a, b) => b.level - a.level).slice(0, 7), clubs = CLUBS[sport].filter((q) => q.group === (sport === 'rugby' ? 'pro' : 'club') && q.gender === best[0].gender).sort((a, b) => b.level - a.level).slice(0, 3);
    const count = (n: number | undefined, one: string, many: string) => (n ? `${n} ${n === 1 ? one : many}` : null), at = (q: NonNullable<Save['career']>) => `${q.you.name}: ${divisionName(q.div, q)}, temporada ${q.season}`;
    const cups = save?.cups.filter((q) => kindOf(q) === 'relampago').length, sel = save?.cups.filter((q) => kindOf(q) === 'sel').length, tours = save?.cups.filter((q) => kindOf(q) === 'siete').length;
    const R = sport === 'rugby', live = c && !c.closed ? nextMatch(c) : null;
    // Quien entra por primera vez ve destacado el tutorial.
    const fresh = !!save && screen === 'home' && !save.prefs.met && !save.career && !save.pros.length && !save.cups.length && !save.leagues.length && !doneSteps(sport).length;
    const LABEL: Partial<Record<Screen, string>> = { quick: 'Partido rápido', cup: 'Copa relámpago', practice: 'Tutorial', seven: 'Seven', tour: 'Circuito de seven', club: 'Mi Club', pro: 'Modo carrera', nations: 'Selecciones', leagues: 'Ligas propias', teams: 'Mis equipos', edits: 'Editar clubes', learn: 'Tutorial' };
    const tile = (id: Screen, sub: string, art?: ReactNode, main?: boolean) => <button type="button" className={k.tile} data-main={main || undefined} data-side={art ? true : undefined} disabled={!save} onClick={() => setScreen(id)}>{art && <span className={k.art} aria-hidden="true">{art}</span>}<strong>{LABEL[id]}</strong>{sub && <span>{sub}</span>}</button>;
    const sevens = (on: Screen) => <nav className={k.two} aria-label="Seven">{([['seven', 'Partido'], ['tour', 'Circuito']] as const).map(([id, label]) => <button key={id} type="button" aria-current={on === id ? 'page' : undefined} onClick={() => setScreen(id)}>{label}</button>)}</nav>;
    return <main ref={page} className={s.page} data-sport={sport} data-toques>
        {screen !== 'home' && <h1 className={s.sr}>Primera {sport === 'rugby' ? 'Rugby' : 'Hockey'}: {LABEL[screen]}</h1>}
        {screen === 'home' && <div className={k.home}>
            <header className={k.homeBar}><h1>Primera {R ? 'Rugby' : 'Hockey'}</h1>
                <div><p role="status">{OFFLINE_TEXT[offline.state]}</p>{offline.install && <button type="button" onClick={offline.install}>Instalar</button>}<button type="button" aria-pressed={music} onClick={toggleMusic}>Música: {music ? 'sí' : 'no'}</button><Link href="/juegos/minijuegos">Salir</Link></div></header>
            {old && <p role="alert">Tu partida guardada es de otra versión y no se puede abrir. Si jugás de nuevo, se reemplaza.</p>}
            <div className={k.tiles}>
                <button type="button" className={k.tile} data-big disabled={!save} onClick={() => setScreen('club')}>
                    <span className={k.fixture} aria-hidden="true">{c && live ? [live.h, live.a].map((id, i) => <Fragment key={id}>{i === 1 && <b>vs</b>}<span><BigCrest id={id} name={clubOf(c, id).name} kit={clubOf(c, id).kit} /><em>{clubOf(c, id).name}</em></span></Fragment>) : <><i /><Shield big name={c?.you.name ?? 'Los Teros'} kit={c?.you.kit ?? { a: '#14203a', b: '#ffd23f', shorts: '#14203a', pattern: 'aros' }} size={190} /><i /></>}</span>
                    <strong>Mi Club</strong><span>{!c ? 'Fundalo y llevalo a Primera' : live ? `${live.label} · ${divisionName(c.div, c)}, temporada ${c.season}` : at(c)}</span></button>
                {tile('quick', '', <>{clubs.slice(0, 2).map((q) => <BigCrest key={q.id} {...q} />)}</>, !fresh)}
                {tile('nations', count(sel, 'partida guardada', 'partidas guardadas') ?? 'Torneos y Mundial', <BigCrest {...(best.find((q) => q.name === 'Argentina') ?? best[2])} />)}
                {tile('pro', save?.pros.length === 1 ? at(save.pros[0]) : count(save?.pros.length, 'carrera guardada', 'carreras guardadas') ?? (R ? 'Un club real o tu franquicia' : 'Un club real en su liga'), <BigCrest {...(save?.pros[0]?.you ?? CLUBS[sport].filter((q) => q.group === 'club').sort((a, b) => b.level - a.level)[0])} />)}
                {R ? tile('seven', count(tours, 'circuito guardado', 'circuitos guardados') ?? 'Partido y circuito', <BigCrest {...best[3]} />) : tile('cup', count(cups, 'guardada', 'guardadas') ?? 'Cuartos, semifinal y final', <BigCrest {...clubs[2]} />)}
                <div className={k.foot}>{R && tile('cup', '')}{tile('practice', fresh ? 'Empezá por acá' : '', undefined, fresh)}<button type="button" className={k.tile} disabled={!save} onClick={() => setMaking(true)}><strong>Crear</strong></button></div>
            </div>
            {making && <Sheet title="Crear" onClose={() => setMaking(false)}><ul className={k.pick}>{([['leagues', count(save?.leagues.length, 'guardada', 'guardadas') ?? 'Con los equipos que quieras'], ['teams', count(save?.teams.length, 'armado', 'armados') ?? 'Camiseta, formación y plantel'], ['edits', count(save?.edits.length, 'retocado', 'retocados') ?? 'Nombre, camiseta y jugadores']] as [Screen, string][]).map(([id, sub]) => <li key={id}><button type="button" onClick={() => { setMaking(false); setScreen(id); }}><strong>{LABEL[id]}<small>{sub}</small></strong><Arrow /></button></li>)}</ul></Sheet>}
        </div>}
        {lost && <p className={s.lost} role="alert">No se pudo guardar en este navegador. Podés seguir, pero al cerrar se pierde.</p>}
        {save && screen === 'seven' && <QuickMatch key="seven" seven extra={sevens('seven')} sport={sport} own={save.teams} prefs={save.prefs} onPrefs={(prefs) => up({ prefs })} onBack={home} />}
        {save && screen === 'learn' && <PracticeMode sport={sport} learn onPlay={() => setScreen('quick')} onBack={() => setScreen('quick')} />}
        {save && screen === 'quick' && <QuickMatch onLearn={() => setScreen('learn')} sport={sport} own={save.teams} prefs={save.prefs} onPrefs={(prefs) => up({ prefs })} onBack={home} />}
        {save && screen === 'club' && <ClubMode sport={sport} career={save.career} prefs={save.prefs} onPrefs={(prefs) => up({ prefs })} onChange={(career) => up({ career })} onBack={home} />}
        {save && screen === 'pro' && <ProMode sport={sport} pros={save.pros} prefs={save.prefs} onPrefs={(prefs) => up({ prefs })} onChange={setPro} onBack={home} />}
        {save && (screen === 'cup' || screen === 'nations' || screen === 'tour') && <CupMode key={screen} extra={screen === 'tour' ? sevens('tour') : undefined} kind={screen === 'cup' ? 'relampago' : screen === 'tour' ? 'siete' : 'sel'} sport={sport} cups={save.cups} own={save.teams} prefs={save.prefs} onPrefs={(prefs) => up({ prefs })} onChange={setCups} onBack={home} />}
        {save && screen === 'practice' && <PracticeMode sport={sport} onPlay={() => setScreen('quick')} onBack={home} />}
        {save && screen === 'edits' && <ClubEdits sport={sport} edits={save.edits} onChange={(edits) => up({ edits })} onBack={made} />}
        {save && screen === 'leagues' && <LeagueMode sport={sport} leagues={save.leagues} own={save.teams} prefs={save.prefs} onChange={(leagues) => up({ leagues })} onBack={made} />}
        {save && screen === 'teams' && <TeamEditor sport={sport} teams={save.teams} leagues={save.leagues} onChange={(teams) => up({ teams })} onBack={made} />}
    </main>;
}
