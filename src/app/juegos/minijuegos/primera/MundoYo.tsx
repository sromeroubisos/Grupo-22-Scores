/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

/* «Tu jugador», lo de alrededor: el plantel de cada división de su club, su liga por dentro y los otros torneos del año. */
import { useMemo, useState } from 'react';
import { findClub, nameOf, ovr, POS_LABEL, slotsOf } from '@/features/primera/data/model';
import type { Copa } from '@/features/primera/season/copas';
import { systemOf } from '@/features/primera/data/leagues';
import { campeonesRama, deLaRama, otroGenero, plantelRama, type Rama } from '@/features/primera/season/rama';
import { clubDe, divisiones, equipoDe, ligaDe, type Escalon, type Yo } from '@/features/primera/season/yo';
import { avance, campeones, CLAVE_VECO, claveDiv, conPlanilla, division, escalones, mundo, plantelDe } from '@/features/primera/season/yo-mundo';
import { AroundList, AroundView, inPlayoffs, VIEW_NAME, viewsOf, type View } from './Around';
import { usePaginas } from './paginas';
import { Ficha, Ganadores } from './OtraRama';
import s from './game.module.css';
import k from './menu.module.css';
import m from './modes.module.css';
import t from './tujugador.module.css';

const de = (id: string) => findClub('rugby', id)!, nombre = (id: string) => de(id).name, ropa = (id: string) => de(id).kit;
type Abre = (id: string, pid?: string) => void;
/** Un torneo con las planillas de él puestas en su lugar. Solo hace falta en sus divisiones. */
const enNumeros = (y: Yo, q: Copa) => { const d = escalones(y).find((x) => claveDiv(x) === q.id); return d === undefined ? q : conPlanilla(y, q, d); };

/** La ficha de un club en su mundo: en sus divisiones, con las planillas de él. */
function FichaYo({ y, q, id, pid, onClose }: { y: Yo; q: Copa; id: string; pid?: string; onClose: () => void }) {
    const num = useMemo(() => enNumeros(y, q), [y, q]), squad = useMemo(() => (x: string) => plantelDe(y, q, x), [y, q]);
    return <Ficha sport="rugby" seed={y.seed} q={num} squad={squad} id={id} pid={pid} onClose={onClose} />;
}
/** Un torneo por dentro, con sus solapas. */
function Torneo({ y, q, onBack }: { y: Yo; q: Copa; onBack?: () => void }) {
    const propia = escalones(y).some((d) => claveDiv(d) === q.id), vistas = viewsOf(q).filter((x) => x !== 'campeones' || (!propia && q.id !== CLAVE_VECO)), [asked, setView] = useState<View>(q.knockout ? 'partidos' : inPlayoffs(q) || (q.cut > 1 && q.champion) ? 'playoffs' : 'tabla'), view = vistas.includes(asked) ? asked : vistas[0], [team, setTeam] = useState<[string, string?] | null>(null);
    const num = view === 'goleo' ? enNumeros(y, q) : q, abre: Abre = (id, pid) => setTeam([id, pid]);
    return <>
        <nav className={k.sub} aria-label={q.name} data-many>{onBack && <button type="button" onClick={onBack}><span>Otros torneos</span></button>}<strong className={m.tourBar}>{q.name}</strong>{vistas.map((x) => <button key={x} type="button" aria-current={view === x ? 'page' : undefined} onClick={() => setView(x)}><span>{VIEW_NAME[x]}</span></button>)}</nav>
        {view === 'campeones' ? <GanadoresYo y={y} q={q} /> : <AroundView sport="rugby" t={num} part={view} female={clubDe(y).gender === 'f'} seed={y.seed} squad={(id) => plantelDe(y, q, id)} name={nombre} kit={ropa} onTeam={abre} mine={propia || q.id === CLAVE_VECO ? [y.club] : []} />}
        {team && <FichaYo y={y} q={q} id={team[0]} pid={team[1]} onClose={() => setTeam(null)} />}
    </>;
}
function GanadoresYo({ y, q }: { y: Yo; q: Copa }) { const l = useMemo(() => campeones(y, q), [y, q]); return <Ganadores sport="rugby" l={l} />; }
/** La otra rama: las ligas, las copas y las selecciones que no son de su género. */
function RamaYo({ y, onBack }: { y: Yo; onBack: () => void }) {
    const { r, l } = useMemo(() => { const r: Rama = { sport: 'rugby', gender: otroGenero(clubDe(y).gender), season: y.year + 1, done: avance(y), key: `yo:${y.seed}`, casa: systemOf('rugby', ligaDe(y.club)!.id).map((l) => l.id) }; return { r, l: deLaRama(r) }; }, [y]);
    const [at, setAt] = useState<string | null>(null), [lugar, setLugar] = useState<string | null>(null), [asked, setView] = useState<View>('tabla'), [team, setTeam] = useState<[string, string?] | null>(null), q = l.find((x) => x.id === at), squad = useMemo(() => (id: string) => plantelRama(r, q!, id), [r, q]), club = clubDe(y);
    if (!q) return <>{!lugar && <div className={k.rama}><button type="button" className={s.back} onClick={onBack}>Volver</button><h3>{r.gender === 'f' ? 'Torneos femeninos' : 'Torneos masculinos'}</h3></div>}<AroundList sport="rugby" gender={r.gender} season={r.season} list={l} own={[]} at={lugar} onAt={setLugar} onPick={(id) => { setView('tabla'); setAt(id); }} crest={{ id: club.id, name: club.name, kit: club.kit }} name={nombre} /></>;
    const vistas = viewsOf(q), view = vistas.includes(asked) ? asked : vistas[0];
    return <>
        <nav className={k.sub} aria-label={q.name} data-many><button type="button" onClick={() => setAt(null)}><span>Otros torneos</span></button><strong className={m.tourBar}>{q.name}</strong>{vistas.map((x) => <button key={x} type="button" aria-current={view === x ? 'page' : undefined} onClick={() => setView(x)}><span>{VIEW_NAME[x]}</span></button>)}</nav>
        {view === 'campeones' ? <Ganadores sport="rugby" l={campeonesRama(r, q)} /> : <AroundView sport="rugby" t={q} part={view} female={r.gender === 'f'} seed={y.seed} squad={squad} name={nombre} kit={ropa} onTeam={(id, pid) => setTeam([id, pid])} />}
        {team && <Ficha sport="rugby" seed={y.seed} q={q} squad={squad} id={team[0]} pid={team[1]} onClose={() => setTeam(null)} />}
    </>;
}
/** Su liga, en la división en la que juega. */
export function LigaYo({ y }: { y: Yo }) { const q = useMemo(() => division(y, y.div), [y]); return <Torneo key={q.id} y={y} q={q} />; }
/** Todo lo que se juega en el año. `at` y `lugar`: dónde se estaba mirando. */
export function TorneosYo({ y, onLiga }: { y: Yo; onLiga: () => void }) {
    const l = useMemo(() => mundo(y), [y]), [at, setAt] = useState<string | null>(null), [lugar, setLugar] = useState<string | null>(null), [otra, setOtra] = useState(false), q = l.find((x) => x.id === at), club = clubDe(y), mia = useMemo(() => division(y, y.div), [y]);
    if (otra) return <RamaYo y={y} onBack={() => setOtra(false)} />;
    if (q) return <Torneo key={q.id} y={y} q={q} onBack={() => setAt(null)} />;
    return <AroundList sport="rugby" gender={club.gender} season={y.year + 1} list={l} at={lugar} onAt={setLugar} onPick={setAt} crest={{ id: club.id, name: club.name, kit: club.kit }} name={nombre} otra={{ name: club.gender === 'm' ? 'Femenino' : 'Masculino', detail: 'Ligas, copas y selecciones', onOpen: () => setOtra(true) }} own={[{ id: 'liga', name: mia.name, detail: 'Tu liga', onOpen: onLiga }]} />;
}
/** Los planteles de su club, división por división, con él marcado donde juega. */
export function PlantelYo({ y }: { y: Yo }) {
    const [d, setD] = useState<Escalon>(y.div), l = useMemo(() => equipoDe(y, y.club, d, true), [y, d]), divs = divisiones(clubDe(y)), q = useMemo(() => division(y, d), [y, d]), [pid, setPid] = useState<string | null>(null);
    const slots = slotsOf('rugby', l.tactics.formation), filas = l.players.map((p, i) => ({ p, n: i + 1, pos: slots[i]?.pos ?? p.pos })), [ref, style, ver, pager] = usePaginas(filas, `plantel-${d}`, 230, 36);
    return <div className={t.plantel}>
        {escalones(y).length > 1 && <nav className={k.sub} aria-label="División">{escalones(y).map((x) => <button key={x} type="button" aria-current={d === x ? 'page' : undefined} onClick={() => setD(x)}><span>{divs[x]}</span></button>)}</nav>}
        <ul ref={ref} style={style}>{ver.map(({ p, n, pos }) => <li key={p.id} data-yo={p.id === y.p.id || undefined} data-banco={n > 15 || undefined}><button type="button" onClick={() => setPid(p.id)}><i>{n}</i><span><strong translate="no">{nameOf(p)}</strong><small>{POS_LABEL[pos]}</small></span><b>{ovr(p)}</b></button></li>)}</ul>{pager}
        {pid && <FichaYo y={y} q={q} id={y.club} pid={pid} onClose={() => setPid(null)} />}
    </div>;
}
