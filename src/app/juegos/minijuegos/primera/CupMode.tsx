/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { Fragment, useCallback, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import { emblemOf, inkOn } from '@/features/primera/data/emblems';
import { enOrden, faceOff, findClub, nameOf, cycleOf, ovr, POS_LABEL, STARTERS, type Club, type Gender, type Sport } from '@/features/primera/data/model';
import { CONTINENTS } from '@/features/primera/data/names';
import { clubEnCopa, FORFEIT, type Career } from '@/features/primera/season/club';
import { DIFFICULTIES, difficultiesOf, type Difficulty, type Side } from '@/features/primera/match/core';
import { cupWin, advanceCup, agenda, beginCup, enRev, callClosed, callSquad, canCall, canPlay, compsFor, copasEnd, cupClub, cupGame, cupLevel, cupRounds, cupTables, cupTeam, finish, FOCUS, forfeitCup, inCircuit, inPlaces, landIn, moves, nations, cupEntry, newCup, nextCup, playCup, prepare, qualHint, ranking, rankOf, roadIn, roadPlan,  roadOut, roadTeams, setCall, titled, tourHint, tourName, tourOver, tourTable, type Cup, type CupMode as Mode, type Focus } from '@/features/primera/season/cups';
import { clubCups } from '@/features/primera/season/clubcups';
import { clubIn, nextGame, type League } from '@/features/primera/season/custom';
import { roundName, winnerOf, type Result } from '@/features/primera/season/league';
import { sevenCup, sevenCups, sevenLevel, startHint } from '@/features/primera/season/sietes';
import { isYouth, levelInYouth } from '@/features/primera/season/m20';
import { cupStages, toursOf } from '@/features/primera/season/tours';
import { codeOf, placeOf, regionOf, swaps } from '@/features/primera/season/world';
import { openCupos, SIDE_NAME, sideOf } from '@/features/primera/season/cupos';
import { CallSheet, NationalTeam } from './Callup';
import CuposTable, { CuposHelp } from './Cupos';
import { useBorrar } from './Borrar';
import NewCopa from './CopaPropia';
import { EmblemMark } from './emblem';
import CupWon, { Trophy } from './CupWon';
import { ediciones } from './Ediciones';
import { EditLeague } from './LeagueMode';
import LeagueView from './LeagueView';
import Simulado from './Simulado';
import { deCopa, type Uno } from './simulados';
import Bracket from './Bracket';
import Fixture from './Fixture';
import TeamSheet from './TeamSheet';
import { CupScorers, groupName as nameGroup, Groups, partsOf, passText, TourBar, TourList, TourView, type TourPart } from './Torneos';
import { Escala } from './escala';
import { fondo } from './fondo';
import MatchScreen, { type MatchResult } from './MatchScreen';
import { useSinTerminar, type Guardado } from './guardado';
import { pasar } from './paso';
import { Arrow, Confirm, Pane, Rail, Sheet, Stepper, type IconName } from './menu';
import { SEVEN_TIME, TeamPicker } from './QuickMatch';
import type { Prefs } from './storage';
import { BigCrest, Crest, MatchPrefs, Table, TeamName, toResult, useBack } from './ui';
import s from './game.module.css';
import k from './menu.module.css';
import m from './modes.module.css';

/** Copas guardadas a la vez, entre todos los modos. */
export const MAX_CUPS = 12;
type Kind = 'relampago' | 'sel' | 'siete';
const TITLE: Record<Kind, string> = { relampago: 'Copas', sel: 'Selecciones', siete: 'Torneos de seven' };
const LABEL: Record<Mode, string> = { relampago: 'Copa relámpago', siete: 'Circuito de seven', torneo: 'Torneo', carrera: 'Año tras año', camino: 'Camino al Mundial' };
export const kindOf = (c: Cup): Kind => (c.mode === 'relampago' || c.mode === 'siete' ? c.mode : 'sel');

/** Copas de clubes y selecciones: la lista de lo guardado, el armado y la copa abierta. */
export default function CupMode({ mi, extra, kind, sport, cups, own, prefs, onPrefs, onChange, onBack, leagues = NO_LEAGUES, onLeagues }: { /** La partida de Mi Club: su equipo también juega copas. */ mi?: Career | null; /** Lo que va a la derecha del título. */ extra?: ReactNode; /** Las ligas propias: entre ellas están las copas armadas por el usuario. */ leagues?: League[]; onLeagues?: (l: League[]) => void; kind: Kind; sport: Sport; cups: Cup[]; own: Club[]; prefs: Prefs; onPrefs: (p: Prefs) => void; onChange: (c: Cup[]) => void; onBack: () => void }) {
    const mio = useMemo(() => (mi && kind === 'relampago' ? clubEnCopa(mi) : undefined), [mi, kind]);
    const mine = cups.filter((c) => kindOf(c) === kind), copas = kind === 'relampago' && onLeagues ? leagues.filter((q) => q.copa) : [], some = mine.length + copas.length;
    const [open, setOpen] = useState<string | null>(null), [creating, setCreating] = useState(!some), [making, setMaking] = useState(false), [bin, ask] = useBorrar('Se pierde todo lo jugado. No se puede deshacer.');
    const c = mine.find((q) => q.id === open), full = cups.length >= MAX_CUPS;
    const mia = copas.find((q) => q.id === open), putLeague = (q: League) => onLeagues!(leagues.map((x) => (x.id === q.id ? q : x))), gone = () => { setOpen(null); setCreating(some === 1); };
    const back = creating && some ? () => setCreating(false) : onBack, unmake = () => pasar(() => setMaking(false), true);
    useBack(c || mia ? () => pasar(() => setOpen(null), true) : making ? unmake : creating && some ? () => setCreating(false) : null);
    const create = (q: Cup) => pasar(() => { onChange([q, ...cups]); setCreating(false); setOpen(q.id); }), shut = () => pasar(() => setOpen(null), true);
    if (c) return <CupView key={c.id} c={c} onBack={shut} onChange={(q) => onChange(cups.map((x) => (x.id === q.id ? q : x)))} onDelete={() => { onChange(cups.filter((x) => x.id !== c.id)); gone(); }} />;
    if (mia) return <LeagueView key={mia.id} l={mia} own={own} onBack={shut} onChange={putLeague} onDelete={() => { onLeagues!(leagues.filter((x) => x.id !== mia.id)); gone(); }} {...ediciones(mia, own, putLeague)} edit={<EditLeague l={mia} own={own} onChange={putLeague} />} />;
    if (making) return <NewCopa sport={sport} own={own} prefs={prefs} onBack={unmake} onCreate={(q) => pasar(() => { onLeagues!([q, ...leagues]); setMaking(false); setCreating(false); setOpen(q.id); })} />;
    if (creating) return kind === 'siete' ? <NewTour extra={extra} sport={sport} prefs={prefs} full={full} onPrefs={onPrefs} onCreate={create} onBack={back} /> : kind === 'relampago' ? <NewQuickCup onMake={onLeagues && (() => pasar(() => setMaking(true)))} mio={mio} sport={sport} own={own} prefs={prefs} full={full} onPrefs={onPrefs} onCreate={create} onBack={back} /> : <NewNations sport={sport} prefs={prefs} full={full} onPrefs={onPrefs} onCreate={create} onBack={back} />;
    return <section className={s.form}>
        <header className={s.bar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>{TITLE[kind]}</h2>{extra}</header>
        <ul className={s.saves}>{copas.map((q) => { const one = q.humans[0], t = one ? clubIn(q, one, own) : undefined; return <li key={q.id}><button type="button" onClick={() => pasar(() => setOpen(q.id))}>{t && <Trophy kit={t.kit} metal={q.copa!.metal} size={40} />}<strong>{q.name}</strong><small>{t && `${t.name} · `}{q.champion ? `Campeón: ${clubIn(q, q.champion, own)?.name ?? '-'}` : nextGame(q)?.label}</small></button>{bin(q.name, () => { onLeagues!(leagues.filter((x) => x.id !== q.id)); setCreating(some === 1); })}</li>; })}{mine.map((q) => <li key={q.id}><button type="button" onClick={() => pasar(() => setOpen(q.id))}><Crest id={q.me} name={cupClub(q, q.me).name} kit={cupClub(q, q.me).kit} size={40} /><strong>{cupClub(q, q.me).name}</strong><small>{q.mode === 'relampago' ? `${q.title} · ` : q.mode === 'siete' ? `${q.tour ? `${tourName(q)} · ` : ''}${q.title} ${q.year} · ` : `${LABEL[q.mode]} · ${q.title} ${q.year} · `}{q.champion ? finish(q) : cupGame(q)?.label}</small></button>{bin(q.mode === 'relampago' ? q.title : cupClub(q, q.me).name, () => { onChange(cups.filter((x) => x.id !== q.id)); setCreating(some === 1); })}</li>)}</ul>{ask}
        <button type="button" className={s.go} disabled={full} onClick={() => setCreating(true)}>{full ? `Tenés ${MAX_CUPS} copas guardadas. Borrá una para empezar otra` : 'Empezar otra'}</button>
        {kind === 'relampago' && onLeagues && <button type="button" className={s.alt} onClick={() => pasar(() => setMaking(true))}>Armar tu copa</button>}
    </section>;
}

const NONE: Club[] = [], NO_LEAGUES: League[] = [];
const seedNow = () => Math.floor(Math.random() * (2 ** 31 - 2)) + 1;
/** Dos perillas cortas en la misma fila, para que en el celular entre todo sin correr la pantalla. */
const Pair = ({ on, children }: { on: boolean; children: ReactNode }) => (on ? <div className={s.prefs}>{children}</div> : <>{children}</>);
const GENDERS = [{ id: 'f', label: 'Femenino' }, { id: 'm', label: 'Masculino' }];
interface NewProps { sport: Sport; prefs: Prefs; full: boolean; onPrefs: (p: Prefs) => void; onCreate: (c: Cup) => void; onBack: () => void }

function NewQuickCup({ sport, mio, own, prefs, full, onPrefs, onCreate, onBack, onMake }: NewProps & { /** El de Mi Club, con su plantel. */ mio?: Club; own: Club[]; /** Abre el armado de una copa propia. */ onMake?: () => void }) {
    const [gender, setGender] = useState<Gender>(sport === 'hockey' ? 'f' : 'm'), [me, setMe] = useState<Club | null>(null), [comp, setComp] = useState<string | null>(null), [places, setPlaces] = useState(false), [entra, setEntra] = useState<ReturnType<typeof cupEntry> | null>(null);
    const list = clubCups(sport, gender), k = list.find((q) => q.id === comp), pick = (id: string | null) => pasar(() => { setComp(id); setMe(null); }, id === null);
    useBack(comp && !places && !entra ? () => pick(null) : null);
    // El que no está clasificado entra por otro: se elige al empezar, con el más flojo primero.
    const start = (out?: string) => me && onCreate(newCup({ mode: 'relampago', comp: k?.id, out, sport, gender, me, difficulty: prefs.difficulty, seconds: prefs.seconds, seed: seedNow() }));
    const go = () => { const e = me && k ? cupEntry({ mode: 'relampago', comp: k.id, sport, gender, me, difficulty: 'normal', seconds: 240, seed: 1 }) : null; if (e?.sale) setEntra(e); else start(); };
    // Son más de veinte: todas a la vista, y después el club. Las del mundo van primero y las de un país al final.
    if (!comp) { const zones = ['Mundo', ...new Set(list.flatMap((q) => (q.zone ? [q.zone as string] : [])).sort((a, b) => Number(a === 'De un país') - Number(b === 'De un país')))], todas = [{ id: 'relampago', name: 'Copa relámpago', zone: 'Mundo', n: 8 }, ...zones.flatMap((z) => list.filter((q) => (q.zone ?? 'Mundo') === z).map((q) => ({ id: q.id, name: q.name, zone: z, n: q.teams?.length ?? 0 })))];
        return <section className={s.quick}>
            <header className={s.bar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>¿Qué copa jugás?</h2>{onMake && <button type="button" className={s.alt} onClick={onMake}>Armar tu copa</button>}</header>
            <div className={s.setup}><Stepper label="Rama" value={gender} onChange={(g) => setGender(g as Gender)} options={GENDERS} /><p className={s.note}>Todas se juegan con cualquier club, aunque no esté clasificado.</p></div>
            <div className={s.picker} data-tall><ul className={m.zones} aria-label="Copas">{todas.map((q) => <li key={q.id}><button type="button" onClick={() => pick(q.id)}><EmblemMark emblem={emblemOf({ sport, name: q.name, zone: q.zone })} size={44} /><span><strong>{q.name}</strong><small>{q.zone}{q.n > 0 && ` · ${q.n} clubes`}</small></span></button></li>)}</ul></div>
        </section>; }
    return <section className={s.quick}>
        <header className={s.bar}><button type="button" className={s.back} onClick={() => pick(null)}>Volver</button><h2>{k?.name ?? 'Copa relámpago'}</h2></header>
        <div className={s.setup}>
            <MatchPrefs sport={sport} prefs={prefs} onChange={onPrefs} />
            {k && sideOf(k.id) && <button type="button" className={s.alt} onClick={() => setPlaces(true)}>Ver los cupos de cada país</button>}
            <p className={s.note}>{k ? `${k.hint} Podés jugarla con cualquier club, aunque no esté clasificado.` : 'Ocho equipos de tu nivel. Si perdés, se terminó.'}</p>
        </div>
        <TeamPicker key={`${gender}-${comp}`} among={k?.teams} skip={k ? 'sel' : undefined} pin={mio?.gender === gender ? mio : undefined} sport={sport} gender={gender} own={own} value={me?.id} onPick={setMe} tall />
        <div className={s.dock}><button type="button" className={s.go} disabled={!me || full} onClick={go}>{full ? 'Borrá una copa guardada para empezar otra' : me ? `Jugar con ${me.name}` : 'Elegí tu equipo'}</button></div>
        {entra && <Sheet wide title="¿En lugar de quién entrás?" onClose={() => setEntra(null)}><div className={s.picker}><ul>{entra.ids.map((id) => findClub(sport, id)!).map((c) => <li key={c.id}><button type="button" data-on={c.id === entra.sale || undefined} onClick={() => start(c.id)}><Crest id={c.id} name={c.name} kit={c.kit} size={34} /><span>{c.name}</span><b>{c.level}</b></button></li>)}</ul></div></Sheet>}
        {places && <Sheet wide title="Cómo se reparten los cupos" onClose={() => setPlaces(false)}><CuposTable q={openCupos()} /><CuposHelp /></Sheet>}
    </section>;
}

function NewTour({ sport, prefs, full, onPrefs, onCreate, onBack, extra }: NewProps & { extra?: ReactNode }) {
    const [gender, setGender] = useState<Gender>('m'), [me, setMe] = useState<Club | null>(null), [comp, setComp] = useState('circuito'), seconds = prefs.seven ?? 180, one = sevenCup(comp, gender);
    const level = useCallback((q: Club) => sevenLevel(gender, codeOf(q.id), q.level), [gender]), just = useMemo(() => (one?.closed ? nations(sport, gender).filter((q) => one.teams.includes(codeOf(q.id))).map((q) => q.id) : undefined), [one, sport, gender]);
    // Primero la zona y después el torneo: en Europa hay tres divisiones y en total son más de diez.
    const cups = sevenCups(gender), zones = ['Mundo', ...new Set(cups.flatMap((q) => (q.zone ? [q.zone] : [])))], zone = one?.zone || 'Mundo', pick = (id: string) => { setComp(id); setMe(null); };
    const here = [...(zone === 'Mundo' ? [{ id: 'circuito', label: 'Circuito mundial' }] : []), ...cups.filter((q) => (q.zone || 'Mundo') === zone).map((q) => ({ id: q.id, label: q.name }))];
    const levels = useMemo(() => new Map(nations(sport, gender).map((q) => [codeOf(q.id), level(q)])), [sport, gender, level]);
    return <section className={s.quick}>
        <header className={s.bar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>Torneos de seven</h2>{extra}</header>
        <div className={s.setup}>
            <Pair on><Stepper label="Rama" value={gender} onChange={(g) => { setGender(g as Gender); setMe(null); }} options={GENDERS} />
                <Stepper label="Zona" value={zone} onChange={(z) => pick(z === 'Mundo' ? 'circuito' : cups.find((q) => q.zone === z)!.id)} options={zones.map((z) => ({ id: z, label: z }))} /></Pair>
            <Stepper label="Torneo" value={one?.id ?? 'circuito'} onChange={pick} options={here} />
            <div className={s.prefs}><Stepper label="Dificultad" value={prefs.difficulty} onChange={(v) => onPrefs({ ...prefs, difficulty: v as Difficulty })} options={difficultiesOf(sport)} />
                <Stepper label="Duración" value={String(seconds)} onChange={(v) => onPrefs({ ...prefs, seven: Number(v) })} options={SEVEN_TIME} /></div>
            <p className={s.note} aria-live="polite">{one ? one.hint : me ? startHint(gender, codeOf(me.id), (q) => levels.get(q) ?? 0) : 'Tres niveles, con ascensos y descensos. Al tercero se llega desde el torneo de tu zona. Al final del año, las mejores juegan el Mundial de seven.'}</p>
        </div>
        <TeamPicker key={`${gender}-${comp}`} just={just} level={level} sport={sport} gender={gender} own={NONE} only="sel" value={me?.id} onPick={setMe} tall />
        <div className={s.dock}><button type="button" className={s.go} disabled={!me || full} onClick={() => me && onCreate(newCup({ mode: 'siete', comp: one?.id, sport, gender, me, difficulty: prefs.difficulty, seconds, seed: seedNow() }))}>{full ? 'Borrá una copa guardada para empezar otra' : me ? `Empezar con ${me.name}` : 'Elegí una selección'}</button></div>
    </section>;
}

function NewNations({ sport, prefs, full, onPrefs, onCreate, onBack }: NewProps) {
    const [gender, setGender] = useState<Gender>(sport === 'hockey' ? 'f' : 'm'), [mode, setMode] = useState<Mode>('carrera'), [comp, setComp] = useState(''), [me, setMe] = useState<Club | null>(null), [where, setWhere] = useState('todas'), [find, setFind] = useState('');
    // Son muchos para pasarlos de a uno: primero de dónde es y después cuál.
    const every = compsFor(sport, gender), comp0 = every.find((q) => q.id === comp) ?? every[0], zoneIn = (q: typeof comp0): string => (q.juv ? 'Juveniles' : q.zone ?? 'Mundo'), zones = every.length > 6 ? ['Mundo', 'Juveniles', ...CONTINENTS].filter((z) => every.some((q) => zoneIn(q) === z)) : [], zone = zoneIn(comp0), comps = zones.length ? every.filter((q) => zoneIn(q) === zone) : every;
    const all = mode === 'camino' ? roadTeams(sport, gender) : nations(sport, gender).filter((q) => mode !== 'torneo' || canPlay(comp0, q.id));
    const plain = (q: string) => q.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), word = plain(find.trim());
    const young = mode === 'torneo' && isYouth(comp0.id), force = (q: Club) => (young ? levelInYouth(comp0.id, sport, q.id, q.level) : q.level), found = all.filter((q) => (word ? plain(q.name).includes(word) : where === 'todas' || regionOf(q.id) === where)), list = young ? found.sort((a, b) => force(b) - force(a) || a.name.localeCompare(b.name)) : found;
    const pick = me && all.some((q) => q.id === me.id) ? me : null;
    const first = useMemo(() => (pick && mode !== 'torneo' ? newCup({ mode, sport, gender, me: pick, difficulty: 'normal', seconds: 240, seed: 1 }) : null), [pick, mode, sport, gender]), way = first && mode === 'camino' ? roadPlan(first) : null;
    const modes: [Mode, string][] = [['carrera', 'Año tras año'], ['torneo', 'Un torneo'], ['camino', 'Al Mundial']];
    const hint = mode === 'torneo' ? comp0.hint : mode === 'camino' ? (way ? `Mundial ${way.year}. Empezás en ${first!.title}${way.steps.length > 3 ? `, a ${way.steps.length - 3} ${way.steps.length === 4 ? 'paso' : 'pasos'} de la clasificación` : ''}. Si no llegás, seguís para el próximo.` : 'Ganate el lugar en tu continente y jugá el Mundial. Si no llegás, seguís para el próximo.')
        : first ? `En 2027: ${agenda(first).join(' y ')}.` : 'Ascensos, clasificación al Mundial y un ranking que se mueve en cada fecha.';
    return <section className={s.quick}>
        <header className={s.bar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>Selecciones</h2><nav className={k.two} aria-label="Modo">{modes.map(([id, label]) => <button key={id} type="button" aria-current={mode === id ? 'page' : undefined} onClick={() => setMode(id)}>{label}</button>)}</nav></header>
        <div className={s.setup}>
            <Pair on={mode === 'torneo' && zones.length > 0}><Stepper label="Rama" value={gender} onChange={(g) => { setGender(g as Gender); setMe(null); }} options={GENDERS} />
                {mode === 'torneo' && zones.length > 0 && <Stepper label="Zona" value={zone} onChange={(z) => setComp(every.find((q) => zoneIn(q) === z)!.id)} options={zones.map((z) => ({ id: z, label: z }))} />}</Pair>
            {mode === 'torneo' && <Stepper label="Torneo" value={comp0.id} onChange={setComp} options={comps.map((q) => ({ id: q.id, label: q.name }))} />}
            <MatchPrefs sport={sport} prefs={prefs} onChange={onPrefs} />
            <p className={s.note} aria-live="polite">{hint}</p>
        </div>
        <div className={s.picker} data-tall>
            <div className={m.filter}><label><span className={s.sr}>Buscar selección</span><input type="search" value={find} placeholder={`Buscar entre ${all.length}`} onChange={(e) => setFind(e.target.value)} /></label>
                <label><span className={s.sr}>Continente</span><select value={where} onChange={(e) => { setWhere(e.target.value); setFind(''); }}><option value="todas">Todo el mundo</option>{CONTINENTS.map((q) => <option key={q} value={q}>{q}</option>)}</select></label></div>
            {!list.length && <p className={s.note}>{word ? 'Ninguna selección se llama así.' : 'No hay selecciones de ese continente en este torneo.'}</p>}
            <ul aria-label="Selecciones">{list.map((q) => <li key={q.id}><button type="button" aria-pressed={pick?.id === q.id} onClick={() => setMe(q)}><Crest id={q.id} name={q.name} kit={q.kit} size={34} /><span>{q.name}</span><b>{force(q)}</b></button></li>)}</ul></div>
        <div className={s.dock}><button type="button" className={s.go} disabled={!pick || full} onClick={() => pick && onCreate(newCup({ mode, sport, gender, me: pick, comp: comp0.id, difficulty: prefs.difficulty, seconds: prefs.seconds, seed: seedNow() }))}>{full ? 'Borrá una copa guardada para empezar otra' : pick ? `Empezar con ${pick.name}` : 'Elegí una selección'}</button></div>
    </section>;
}

/** El ranking, entero o de un continente. */
const where = (zone: string, l: string[]) => (zone === 'todas' ? l : l.filter((id) => regionOf(id) === zone));
type CupTab = 'inicio' | 'tabla' | 'ranking' | 'cupos' | 'mundo' | 'plantel' | 'historia';
function CupView({ c, onChange, onBack, onDelete }: { c: Cup; onChange: (c: Cup) => void; onBack: () => void; onDelete: () => void }) {
    const [playing, setPlaying] = useState<'juega' | 'dirige' | null>(null), [team, setTeam] = useState<string | null>(null), [sure, setSure] = useState(false), [tab, setTab] = useState<CupTab>('inicio'), [asked, setView] = useState<string | null>(null), [plan, setPlan] = useState(false), [calling, setCalling] = useState(false), [how, setHow] = useState(false), [tune, setTune] = useState(false), [zone, setZone] = useState('todas'), [tour, setTour] = useState<string | null>(null), [part, setPart] = useState<TourPart>('grupos'), [group, setGroup] = useState(-1), [said, setSaid] = useState<string | null>(null), last = useRef(0), list = useRef<HTMLOListElement>(null);
    /** El partido que se acaba de simular, a pantalla completa. */
    const [simulada, setSimulada] = useState<Uno | null>(null);
    /** Todos los torneos que se pueden mirar. En una copa suelta hay uno solo. */
    const tours = useMemo(() => (c.mode === 'relampago' ? [] : toursOf(c)), [c]);
    /** Cómo salió el último partido, en una línea. */
    const tell = (q: Result) => { const home = q.h === c.me, my = home ? q.hs : q.as, his = home ? q.as : q.hs; setSaid(`${my > his ? 'Ganaste' : my < his ? 'Perdiste' : 'Empataste'} ${my}-${his} con ${cupClub(c, home ? q.a : q.h).name}.`); };
    const sim = (e: MouseEvent) => {
        // Un segundo toque apurado no juega otra fecha.
        if (e.timeStamp - last.current < 700 || !g) return;
        last.current = e.timeStamp; const n = playCup(c), q = [...(n.rev?.results ?? []), ...n.results, ...n.ko.flatMap((x) => x.results)].filter((x) => x && (x.h === c.me || x.a === c.me)).at(-1);
        pasar(() => { if (q) { tell(q); setSimulada(deCopa(c, n, q, name)); } onChange(n); });
    };
    /** El partido que se cortó porque se cerró la página: se sigue desde ahí. */
    const [retoma, setRetoma] = useState<Guardado | undefined>(), modo = `copa:${c.sport}`, clave = `${c.title}:${c.results.length}:${c.ko.length}:${c.rng}`;
    const deja = useSinTerminar(!!c.live, !!playing, modo, clave, (q) => { if (!q.copia) { onChange({ ...c, live: false }); return; } setRetoma(q); setPlaying(q.modo); }, () => onChange(forfeitCup(c)));
    /** En las copas de América, cada club va con su país. */
    const g = cupGame(c), club = (id: string) => cupClub(c, id), name = (id: string) => { const land = c.cupos && id !== c.me ? landIn(c, id) : null; return land ? `${club(id).name} (${land})` : club(id).name; };
    /** La foto es de la cancha del local. */
    const foto = useMemo(() => { const q = cupGame(c); return q ? fondo(c.sport, cupTeam(c, q.h).stadium) : undefined; }, [c]);
    const closed = copasEnd(c), cupos = closed?.cupos ?? c.cupos;
    if (playing && g) {
        const side: Side = g.h === c.me ? 0 : 1;
        const end = (r: MatchResult) => { const q = toResult(c.sport, g.h, g.a, r, g.knockout); setRetoma(undefined); setPlaying(null); tell(q); onChange(playCup(c, q, { injured: r.injured, bans: r.bans })); };
        const f = faceOff(c.sport, cupTeam(c, g.h), cupTeam(c, g.a)), banco = playing === 'dirige';
        return <Escala local={f.local}><MatchScreen lugar={{ modo, clave, como: playing }} retoma={retoma} ajustes={<MatchPrefs sport={c.sport} prefs={c} onChange={({ difficulty, seconds }) => onChange({ ...c, difficulty, seconds })} times={c.mode === 'siete' ? SEVEN_TIME : undefined} />} sport={c.sport} home={f.home} away={f.away} human={banco ? -1 : side} dirige={banco ? side : undefined} difficulty={banco ? 'normal' : c.difficulty} seconds={c.seconds} seed={(c.rng ^ ((c.results.length + c.ko.length * 97) * 7919)) >>> 0} knockout={g.knockout} female={c.gender === 'f'} title={`${c.title} · ${g.label}`} torneo="copa" emblem={emblemOf({ sport: c.sport, name: c.title })}
            quitNote={`Si te vas, el partido se da por perdido 0-${FORFEIT[c.sport]}, como si no te hubieras presentado. Si no lo querés seguir jugando, desde la pausa podés simular lo que falta.`} onTeam={canCall(c) && c.call ? (q) => onChange(setCall(c, enOrden(callSquad(c), q).map((p) => p.id))) : undefined} onStart={() => onChange(beginCup(c))} onEnd={(r) => pasar(() => end(r), true)} onQuit={() => pasar(() => { deja(); setRetoma(undefined); setPlaying(null); }, true)} /></Escala>;
    }
    if (simulada) return <Simulado q={simulada} onClose={() => setSimulada(null)} />;
    const win = cupWin(c); if (win) return <CupWon key={win.key} id={c.me} kit={club(c.me).kit} club={name(c.me)} female={c.gender === 'f'} where={`${name(c.me)}${c.mode === 'relampago' && !c.cupos ? '' : ` · ${c.year}`}`} title={win.title} score={win.score} rival={win.rival} onClose={() => onChange({ ...c, cheered: win.key })} />;
    const prep = c.mode === 'carrera' && !!c.world && !c.world.focus, call = canCall(c) && !c.call?.seen && !callClosed(c);
    const next = nextCup(c), T = cupTables(c), at = c.groups.findIndex((q) => q.includes(c.me)), world = Object.keys(c.rank).length > 0;
    const up = moves(c), pos = ranking(c), ladder = c.world && (c.mode === 'carrera' || c.mode === 'camino') ? placeOf(c.world.ladders, c.me) : null;
    const regional = !!ladder && c.world!.plan[0] === 'regional', divs = ladder ? c.world!.ladders[ladder.region]! : [];
    const road = roadPlan(c), goal = !!c.road?.region || !!c.world?.duel;
    const upN = regional && !goal && c.groups.length === 1 && ladder.div ? swaps(divs[ladder.div - 1], divs[ladder.div]) : 0, downN = regional && !goal && c.groups.length === 1 && ladder.div + 1 < divs.length ? swaps(divs[ladder.div], divs[ladder.div + 1]) : 0;
    const arrow = (id: string) => (up[id] ? <i data-up={up[id] > 0 || undefined}>{up[id] > 0 ? '▲' : '▼'}{Math.abs(up[id])}<span className={s.sr}>{up[id] > 0 ? ' puestos arriba' : ' puestos abajo'}</span></i> : null);
    const row = (id: string) => <li key={id} value={pos.indexOf(id) + 1} data-me={id === c.me || undefined}><u>{pos.indexOf(id) + 1}</u><Crest id={id} name={name(id)} kit={club(id).kit} size={22} /><span>{name(id)}</span>{arrow(id)}<b>{c.rank[id].toFixed(1).replace('.', ',')}</b></li>;
    const inside = inPlaces(c), one = ['repechaje', 'previa', 'repesca'].includes(c.comp), shown = where(zone, pos), inTour = tab === 'mundo' ? tours.find((q) => q.id === tour) : undefined;
    const out = roadOut(c), groupName = (i: number) => nameGroup(c, i);
    const step = !!c.road && !!c.road.region || !!c.road && c.road.stage !== 'regional' || !!c.world?.qual;
    const verdict = out ? `No clasificaste. ${road?.why ?? ''}` : c.world?.duel ? (c.champion === c.world.duel[0] ? 'Nadie cambia de división.' : 'Cambian de división.') : step && !c.world?.direct.includes(c.me) ? `${roadIn(c) ? 'Clasificaste al Mundial.' : 'Todavía hay otra chance.'} ${road?.why ?? ''}` : c.champion === c.me || !titled(c) ? '' : `Campeón: ${c.champion && name(c.champion)}.`;
    // El cuadro va al lado del partido si no hay tablas: ninguna columna queda vacía.
    /** Un lado del cruce: la barra con los colores del club y su escudo. */
    const barra = (id: string, w: string | undefined) => { const kit = club(id).kit; return <span data-win={w === id || undefined} data-lost={(w && w !== id) || undefined} style={{ background: kit.a, color: inkOn(kit.a), '--orilla': kit.b } as CSSProperties}><Crest id={id} name={name(id)} kit={kit} size={24} /><em>{name(id)}</em><abbr title={name(id)}>{club(id).short}</abbr></span>; };
    const cruces = (k: Cup['ko'][number], titulo: string) => <div key={titulo} className={m.cruz}><h3>{titulo}</h3><ul className={m.cruces}>{k.pairs.map(([h, a], i) => { const r = k.results[i], w = r && winnerOf(r); return <li key={h} data-mine={h === c.me || a === c.me || undefined}>{barra(h, w)}<b>{r ? `${r.hs}-${r.as}` : 'vs'}</b>{barra(a, w)}</li>; })}</ul></div>, rev = c.rev && cruces(c.rev, 'Reválida');
    const bracket = enRev(c) ? rev : c.ko.slice().reverse().map((k) => cruces(k, c.comp === 'repechaje' ? 'Partido único' : roundName(k.pairs.length * 2)));
    const games = cupRounds(c); let date = 0; for (let n = c.results.length; date < games.length && n >= games[date].length; date++) n -= games[date].length;
    const main = T[at], here = main ? main.findIndex((r) => r.id === c.me) : -1, from5 = main ? Math.max(0, Math.min(here - 2, main.length - 5)) : 0;
    const items: { id: CupTab; label: string; icon: IconName }[] = ([['inicio', 'Inicio', 'inicio'], ['tabla', T.length ? 'Tabla' : 'Cuadro', 'tabla'], ...(world || c.tour ? [['ranking', c.tour ? 'Circuito' : 'Ranking', 'ranking'] as const] : []), ...(cupos ? [['cupos', 'Cupos', 'ranking'] as const] : []), ...(tours.length > 1 ? [['mundo', 'Torneos', 'mundo'] as const] : []), ...(c.mode !== 'relampago' ? [['plantel', 'Plantel', 'plantel'] as const] : []), ['historia', 'Historia', 'historia']] as [CupTab, string, IconName][]).map(([id, label, icon]) => ({ id, label, icon }));
    /** Lleva a tu fila moviendo solo la lista: `scrollIntoView` corre también la pantalla y corta el encabezado. */
    const seek = () => {
        const li = list.current?.querySelector<HTMLElement>('[data-me]'); let box = li?.parentElement ?? null;
        while (box && !(box.scrollHeight > box.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement;
        if (!li || !box) return;
        let y = 0; for (let e: HTMLElement | null = li; e && e !== box && box.contains(e); e = e.offsetParent as HTMLElement | null) y += e.offsetTop;
        if (getComputedStyle(box).position === 'static') y -= box.offsetTop;
        box.scrollTop = y - (box.clientHeight - li.offsetHeight) / 2;
    };
    const pick = <div className={m.filter}><label><span className={s.sr}>Continente</span><select value={zone} onChange={(e) => setZone(e.target.value)}><option value="todas">Todo el mundo: {pos.length}</option>{CONTINENTS.map((q) => <option key={q} value={q}>{q}</option>)}</select></label>{shown.includes(c.me) && <button type="button" className={m.seek} onClick={seek}>Tu puesto: {rankOf(c, c.me)}.º</button>}</div>;
    // El tuyo primero al entrar, y al lado todos juntos. Desde ahí se abre cualquiera.
    const home = Math.max(0, at), views = [...(T.length ? [{ id: `g${home}`, label: groupName(home) }] : []), ...(T.length > 1 ? [{ id: 'todos', label: 'Grupos' }] : []), ...(asked && /^g\d$/.test(asked) && asked !== `g${home}` && T[Number(asked[1])] ? [{ id: asked, label: groupName(Number(asked[1])) }] : []), ...(c.ko.length || c.advance ? [{ id: 'cuadro', label: 'Cuadro' }] : []), ...(games.length ? [{ id: 'partidos', label: 'Partidos' }] : []), ...(c.results.length || c.ko.some((x) => x.results.length) ? [{ id: 'goleo', label: 'Estadísticas' }] : [])];
    const view = views.some((q) => q.id === asked) ? asked! : views[0]?.id ?? 'cuadro', onGroup = view.startsWith('g'), shownGroup = Number(view.slice(1));
    return <section className={k.hub}>
        <header className={k.hubBar}>
            <button type="button" className={s.back} onClick={onBack}>Volver</button>
            <Crest id={c.me} name={name(c.me)} kit={club(c.me).kit} size={42} /><h2>{name(c.me)}<small>{c.title}{c.mode === 'relampago' && !c.cupos ? '' : ` ${c.year}`}</small></h2>
            <dl className={s.purse}><div><dt>Valoración</dt><dd>{cupLevel(c, c.me)}</dd></div>{world && <div><dt>Ranking</dt><dd className={m.pos}>{rankOf(c, c.me)}.º {arrow(c.me)}</dd></div>}</dl>
        </header>
        <Rail<CupTab> label="Secciones" value={tab} onChange={setTab} items={items} />
        <Pane key={tab} at={tab === 'tabla' ? views.findIndex((q) => q.id === view) : inTour ? 1 + partsOf(inTour).indexOf(part) * 10 + (part === 'grupos' ? group + 1 : 0) : 0} data-fix={tab === 'inicio' || undefined} data-board={(tab === 'tabla' && (onGroup || view === 'todos')) || (inTour?.q && part === 'grupos') || undefined}>
            {tab === 'inicio' && <div className={k.start}>
                <div data-foot={!!g || undefined}>{g ? <article className={`${k.big} ${k.foto}`} style={foto}>
                    <h3>{g.label}</h3>
                    <div className={k.fixture}>{[g.h, g.a].map((id, i) => <Fragment key={id}>{i === 1 && <b aria-hidden="true">vs</b>}<div data-tap onClick={() => setTeam(id)}><BigCrest id={id} name={name(id)} kit={club(id).kit} /><em><TeamName onClick={() => setTeam(id)}>{name(id)} · {cupLevel(c, id)}</TeamName></em></div></Fragment>)}</div>
                    <div className={k.acts} data-both style={{ gridTemplateColumns: 'minmax(0, 5fr) minmax(0, 4fr) minmax(0, 4fr)' }}><button type="button" className={s.go} onClick={() => pasar(() => { setPlaying('juega'); })}>Jugar</button><button type="button" className={s.alt} onClick={() => pasar(() => { setPlaying('dirige'); })}>Dirigir</button><button type="button" className={s.alt} onClick={sim}>Simular</button></div>
                </article> : <article className={s.next} data-top>
                    <h3>Terminó: {c.title}</h3>
                    <p className={s.lead}>{road?.why ? '' : `${finish(c)}. `}{verdict}</p>
                    {closed && <p className={s.note}>{closed.why}</p>}
                    {out && <p className={s.note}>Tu selección sigue: ahora empieza el camino a {(road?.year ?? c.year) + 4}.</p>}
                    {next && <button type="button" className={s.go} onClick={() => onChange(advanceCup(c))}>{next.label}</button>}
                </article>}
                {g && <div className={m.quick}>{road && <button type="button" onClick={() => setHow(true)}>Cómo llegar al Mundial</button>}<button type="button" onClick={() => setTune(true)}>Dificultad: {DIFFICULTIES.find((q) => q.id === c.difficulty)?.label}</button></div>}
                </div>
                <div>
                {(c.world?.note || (c.tour?.note && !c.tour.stop && !c.results.length)) && <p className={m.flag} role="status">{c.world?.note || c.tour?.note}</p>}
                    {closed && <button type="button" className={k.mini} onClick={() => setTab('cupos')}><strong>Cupos {c.year + 1}<em>Ver todo</em></strong>{closed.cupos.news.map((q) => <span key={q} data-text>{q}</span>)}</button>}
                    {said && <p className={k.said} role="status">{[said, ...(c.call?.news ?? [])].join(' ')}</p>}
                    {g && (prep || call) && <ul className={k.todo} aria-label="Para resolver">{call && <li><button type="button" onClick={() => setCalling(true)}><strong>Convocatoria<small>Si no la tocás, la arma el cuerpo técnico</small></strong><Arrow /></button></li>}{prep && <li><button type="button" onClick={() => setPlan(true)}><strong>Prepará {c.year}<small>Una vez por año</small></strong><Arrow /></button></li>}</ul>}
                    {main && <button type="button" className={k.mini} onClick={() => setTab('tabla')}><strong>{groupName(at)}<em>Ver todo</em></strong>
                        {main.slice(from5, from5 + 5).map((r, i) => <span key={r.id} data-me={r.id === c.me || undefined}><u>{from5 + i + 1}</u><Crest id={r.id} name={name(r.id)} kit={club(r.id).kit} size={20} />{name(r.id)}<b>{r.pts}</b></span>)}</button>}
                    {!T.length ? bracket : at < 0 && rev}
                {c.tour && <p className={s.note}>{tourOver(c) ? `${tourName(c)}: campeón, ${name(tourTable(c)[0].id)}.` : tourHint(c)}</p>}
                </div>
            </div>}
            {tab === 'tabla' && <><nav className={k.sub} aria-label="Grupos y cruces">{views.map((q) => <button key={q.id} type="button" aria-current={view === q.id ? 'page' : undefined} onClick={() => setView(q.id)}><span>{q.label}</span></button>)}</nav>
                {onGroup ? [shownGroup].map((i) => <Table onTeam={setTeam} key={i} sport={c.sport} rows={T[i]} name={name} kit={(id) => club(id).kit} mine={[c.me]} zone={(r, p) => (p < c.advance ? { kind: 'playoff', label: 'Pasan de ronda' } : inside.has(r.id) ? (inside.get(r.id) === 'mundial' ? { kind: 'playoff', label: 'Al Mundial' } : { kind: 'playoff2', label: 'Repechaje' }) : p < (c.advance ? 0 : one ? 1 : upN) ? { kind: one ? 'copa' : 'ascenso', label: c.comp === 'previa' ? 'Pasan de ronda' : one ? 'Clasifica al Mundial' : 'Ascenso' } : p >= T[i].length - downN ? { kind: 'baja', label: 'Descenso' } : null)} />) : view === 'todos' ? <>{(qualHint(c) || passText(c)) && <p className={m.bracketNote}>{qualHint(c) || passText(c)}</p>}<Groups q={c} me={c.me} places={inside} name={name} kit={(id) => club(id).kit} onPick={(i) => setView(`g${i}`)} /></> : view === 'cuadro' && enRev(c) ? <div className={s.narrow}>{rev}<p className={s.note}>Los que ganan entran al torneo.</p></div> : view === 'cuadro' ? <>{!c.ko.length && <p className={m.bracketNote}>{passText(c)} El cuadro se arma cuando terminan los grupos.</p>}<Bracket stages={cupStages(c)} me={c.me} name={name} kit={(id) => club(id).kit} onTeam={setTeam} />{rev && <div className={s.narrow}>{rev}</div>}</> : view === 'goleo' ? <CupScorers q={c} me={c.me} name={name} kit={(id) => club(id).kit} /> : <div className={s.cols}>{qualHint(c) && <p className={s.note}>{qualHint(c)}</p>}<Fixture onTeam={setTeam} key={date} rounds={games} results={c.results} now={date} mine={c.me} name={name} kit={(id) => club(id).kit} /></div>}</>}
            {tab === 'ranking' && <div className={s.narrow}>
                {c.tour && <div className={m.rank}><h3>{tourName(c)}</h3><ol>{tourTable(c).map((q, i) => <li key={q.id} value={i + 1} data-me={q.id === c.me || undefined}><u>{i + 1}</u><Crest id={q.id} name={name(q.id)} kit={club(q.id).kit} size={22} /><span>{name(q.id)}{inCircuit(c, q.id) && <small>Ya está en el circuito mundial</small>}</span><b>{q.points}</b></li>)}</ol></div>}
                {world && <div className={m.rank}><h3>Ranking mundial</h3>{pick}<ol ref={list}>{shown.map(row)}</ol></div>}
            </div>}
            {tab === 'cupos' && cupos && <div className={s.stack}><h3>Cupos {closed ? c.year + 1 : c.year}</h3><CuposTable q={cupos} land={landIn(c, c.me)} year={closed ? c.year + 1 : c.year} />{cupos.news.length > 0 && <p className={m.flag}>{cupos.news.join(' ')}</p>}<CuposHelp /></div>}
            {tab === 'mundo' && (inTour ? <><TourBar t={inTour} part={part} group={group} onBack={() => setTour(null)} onPart={(q) => { setPart(q); setGroup(-1); }} /><TourView sport={c.sport} t={inTour} part={part} group={group} onGroup={setGroup} me={c.me} name={name} kit={(id) => club(id).kit} onTeam={setTeam} /></>
                : <TourList sport={c.sport} list={tours} name={name} onPick={(id) => { if (id === 'hoy') { setTab('tabla'); return; } const q = tours.find((t) => t.id === id); setTour(id); setPart(q ? partsOf(q)[0] : 'grupos'); setGroup(-1); }} />)}
            {tab === 'plantel' && (canCall(c) ? <NationalTeam c={c} onChange={onChange} onCall={() => setCalling(true)} /> : <div className={s.narrow}><Squad c={c} /></div>)}
            {tab === 'historia' && <div className={s.narrow}>
                {c.world && (c.mode === 'carrera' || c.mode === 'camino') && <div><h3>Tu {c.year}</h3><ol className={m.plan}>{agenda(c).map((q, i) => <li key={q} data-on={!i || undefined}>{q}</li>)}</ol>{c.world.focus && <p className={s.note}>Preparación: {FOCUS[c.world.focus].label.toLowerCase()}.{c.world.grown > 0 && ` La selección creció ${String(c.world.grown).replace('.', ',')} puntos con tu trabajo.`}</p>}<p className={s.note}>Mejor puesto en el ranking: {c.world.best}.º{c.world.slots.length ? (c.world.slots.includes(c.me) ? '. Tenés lugar en el próximo Mundial.' : '. No estás en el próximo Mundial.') : c.world.direct.includes(c.me) ? '. Ya tenés lugar en el próximo Mundial.' : '. Al próximo Mundial hay que clasificar.'}</p></div>}
                {c.history.length > 0 && <div><h3>Palmarés</h3><ul className={m.history}>{c.history.map((h, i) => <li key={c.history.length - i}><b>{h.year}</b><span>{h.title}{h.pos ? ` · ${h.pos}.º del ranking` : ''}</span><em>{h.finish}</em></li>)}</ul></div>}
                {!!cupos?.champs.length && <div><h3>Campeones</h3><ul className={m.news}>{cupos.champs.map((q) => <li key={q.y}><span>{q.y}</span><b>{SIDE_NAME.lib}: {q.lib}</b><b>{SIDE_NAME.sud}: {q.sud}</b></li>)}</ul></div>}
                {!!c.world?.news.length && <div><h3>Campeones de {c.year - 1}</h3><ul className={m.news}>{c.world.news.map((q) => <li key={q.title}><span>{q.title}</span><b>{name(q.champion)}</b></li>)}</ul></div>}
                <div className={s.actions}><button type="button" className={s.alt} onClick={() => setSure(true)}>Borrar la partida</button></div>
            </div>}
        </Pane>
        {team && <TeamSheet key={team} sport={c.sport} female={c.gender === 'f'} team={cupTeam(c, team)} level={cupLevel(c, team)} row={T.flat().find((r) => r.id === team)} place={world ? `${rankOf(c, team)}.º del ranking mundial` : undefined} onClose={() => setTeam(null)} />}
        {calling && <CallSheet c={c} onChange={onChange} onClose={() => setCalling(false)} />}
        {tune && <Sheet title="Cómo se juega" onClose={() => setTune(false)}><MatchPrefs sport={c.sport} prefs={c} onChange={({ difficulty, seconds }) => onChange({ ...c, difficulty, seconds })} times={c.mode === 'siete' ? SEVEN_TIME : undefined} /></Sheet>}
        {how && road && <Sheet title={`Tu camino a ${road.year}`} onClose={() => setHow(false)}><ol className={m.way}>{road.steps.map((q) => <li key={q.text} data-on={q.on || undefined}><b>{q.when}</b><span>{q.on && <em>Ahora</em>}{q.text}</span></li>)}</ol></Sheet>}
        {plan && <Sheet title={`Cómo preparás ${c.year}`} onClose={() => setPlan(false)}><ul className={k.pick}>{(Object.keys(FOCUS) as Focus[]).map((f) => <li key={f}><button type="button" onClick={() => { onChange(prepare(c, f)); setPlan(false); }}><strong>{FOCUS[f].label}<small>{FOCUS[f].hint}</small></strong><Arrow /></button></li>)}</ul></Sheet>}
        {sure && <Confirm danger title="Borrar la partida" text={`Se pierde todo lo jugado con ${name(c.me)}. No se puede deshacer.`} yes="Borrar para siempre" onYes={onDelete} onClose={() => setSure(false)} />}
    </section>;
}

/** El plantel del año: quién debuta y quién se despide. */
function Squad({ c }: { c: Cup }) {
    const l = cupTeam(c, c.me).players, own = !!cupClub(c, c.me).squad || c.mode === 'siete' || isYouth(c.comp);
    const tag = (i: number) => { const q = cycleOf(c.me, i, c.year); return own ? '' : q.t === 0 ? 'Debuta' : q.t === q.span - 1 ? 'Último año' : ''; };
    return <div className={m.rank}><h3>Plantel {c.year}</h3><ol>{l.map((p, i) => <li key={p.id}><u>{i < (c.mode === 'siete' ? 7 : STARTERS[c.sport]) ? i + 1 : 'S'}</u><span>{nameOf(p)}<small>{POS_LABEL[p.pos]} · {p.age} años{tag(i) && ` · ${tag(i)}`}</small></span><b>{ovr(p)}</b></li>)}</ol></div>;
}
