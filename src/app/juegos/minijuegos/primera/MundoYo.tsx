/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

/* «Tu jugador», lo de alrededor: el plantel de cada división de su club, su liga por dentro y los otros torneos del año. */
import { useMemo, useState } from 'react';
import { findClub, nameOf, ovr, POS_LABEL, slotsOf, type Player } from '@/features/primera/data/model';
import type { Copa } from '@/features/primera/season/copas';
import { scorers, works } from '@/features/primera/season/scorers';
import { clubDe, divisiones, equipoDe, type Escalon, type Yo } from '@/features/primera/season/yo';
import { campeones, CLAVE_VECO, claveDiv, conPlanilla, division, escalones, mundo, plantelDe } from '@/features/primera/season/yo-mundo';
import { AroundList, AroundView, inPlayoffs, VIEW_NAME, viewsOf, type View } from './Around';
import { usePaginas } from './paginas';
import TeamSheet from './TeamSheet';
import { Crest } from './ui';
import s from './game.module.css';
import k from './menu.module.css';
import g from './campeones.module.css';
import m from './modes.module.css';
import t from './tujugador.module.css';

const de = (id: string) => findClub('rugby', id)!, nombre = (id: string) => de(id).name, ropa = (id: string) => de(id).kit;
type Abre = (id: string, pid?: string) => void;
/** Un torneo con las planillas de él puestas en su lugar. Solo hace falta en sus divisiones. */
const enNumeros = (y: Yo, q: Copa) => { const d = escalones(y).find((x) => claveDiv(x) === q.id); return d === undefined ? q : conPlanilla(y, q, d); };

/** La ficha de un club, con lo que lleva cada uno en ese torneo. */
function Ficha({ y, q, id, pid, onClose }: { y: Yo; q: Copa; id: string; pid?: string; onClose: () => void }) {
    const team = useMemo(() => plantelDe(y, q, id), [y, q, id]), num = useMemo(() => enNumeros(y, q), [y, q]);
    const suyos = useMemo(() => { const l = [...num.results, ...num.ko.flat()].filter((r) => r.h === id || r.a === id), sq = (x: string) => (x === id ? team : plantelDe(y, q, x)); return { n: l.length, a: scorers('rugby', l, sq, y.seed).filter((x) => x.team === id), b: works('rugby', l, sq, y.seed).filter((x) => x.team === id) }; }, [num, id, team, y, q]);
    const rows = q.tables?.find((l) => l.some((r) => r.id === id)) ?? q.rows, i = rows.findIndex((r) => r.id === id);
    const extra = (p: Player) => { const a = suyos.a.find((x) => x.id === p.id), b = suyos.b.find((x) => x.id === p.id); return suyos.n > 0 && <small>{[`${a?.n ?? 0} tries`, `${a?.pts ?? 0} puntos`, `${b?.tackles ?? 0} tackles`, `${b?.metros ?? 0} metros`].join(', ')}</small>; };
    return <TeamSheet key={`${id}-${pid}`} pid={pid} extra={extra} sport="rugby" female={de(id).gender === 'f'} team={team} level={Math.round(team.players.slice(0, 15).reduce((v, p) => v + ovr(p), 0) / 15)} row={rows[i]} place={i >= 0 && rows[i].pj ? `${i + 1}.º de ${q.name}, con ${rows[i].pts} puntos` : q.name} onClose={onClose} />;
}
/** Un torneo por dentro, con sus solapas. */
function Torneo({ y, q, onBack }: { y: Yo; q: Copa; onBack?: () => void }) {
    const propia = escalones(y).some((d) => claveDiv(d) === q.id), vistas = viewsOf(q).filter((x) => x !== 'campeones' || (!propia && q.id !== CLAVE_VECO)), [asked, setView] = useState<View>(q.knockout ? 'partidos' : inPlayoffs(q) || (q.cut > 1 && q.champion) ? 'playoffs' : 'tabla'), view = vistas.includes(asked) ? asked : vistas[0], [team, setTeam] = useState<[string, string?] | null>(null);
    const num = useMemo(() => (view === 'goleo' ? enNumeros(y, q) : q), [y, q, view]), abre: Abre = (id, pid) => setTeam([id, pid]);
    return <>
        <nav className={k.sub} aria-label={q.name} data-many>{onBack && <button type="button" onClick={onBack}><span>Otros torneos</span></button>}<strong className={m.tourBar}>{q.name}</strong>{vistas.map((x) => <button key={x} type="button" aria-current={view === x ? 'page' : undefined} onClick={() => setView(x)}><span>{VIEW_NAME[x]}</span></button>)}</nav>
        {view === 'campeones' ? <Ganadores y={y} q={q} /> : <AroundView sport="rugby" t={num} part={view} female={clubDe(y).gender === 'f'} seed={y.seed} squad={(id) => plantelDe(y, q, id)} name={nombre} kit={ropa} onTeam={abre} mine={propia || q.id === CLAVE_VECO ? [y.club] : []} />}
        {team && <Ficha y={y} q={q} id={team[0]} pid={team[1]} onClose={() => setTeam(null)} />}
    </>;
}
function Ganadores({ y, q }: { y: Yo; q: Copa }) {
    const l = useMemo(() => campeones(y, q), [y, q]), n = new Map<string, number>(); for (const x of l) n.set(x.id, (n.get(x.id) ?? 0) + 1);
    if (!l.length) return <p className={s.lead}>Todavía no hay campeones anotados. Cuando termine la temporada, acá queda quién lo ganó.</p>;
    const club = (id: string) => <><Crest id={id} name={nombre(id)} kit={ropa(id)} size={26} /><strong>{nombre(id)}</strong></>;
    return <div className={g.past}>
        <div><h3>Año por año</h3><ol className={g.years}>{l.map((x) => <li key={x.year}><span>Temporada {x.year + 1}</span>{club(x.id)}</li>)}</ol></div>
        <div><h3>Más títulos</h3><ol className={g.years} data-top>{[...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 8).map(([id, v]) => <li key={id}>{club(id)}<b>{v}</b></li>)}</ol></div>
    </div>;
}
/** Su liga, en la división en la que juega. */
export function LigaYo({ y }: { y: Yo }) { const q = useMemo(() => division(y, y.div), [y]); return <Torneo key={q.id} y={y} q={q} />; }
/** Todo lo que se juega en el año. `at` y `lugar`: dónde se estaba mirando. */
export function TorneosYo({ y, onLiga }: { y: Yo; onLiga: () => void }) {
    const l = useMemo(() => mundo(y), [y]), [at, setAt] = useState<string | null>(null), [lugar, setLugar] = useState<string | null>(null), q = l.find((x) => x.id === at), club = clubDe(y), mia = useMemo(() => division(y, y.div), [y]);
    if (q) return <Torneo key={q.id} y={y} q={q} onBack={() => setAt(null)} />;
    return <AroundList sport="rugby" gender={club.gender} season={y.year + 1} list={l} at={lugar} onAt={setLugar} onPick={setAt} crest={{ id: club.id, name: club.name, kit: club.kit }} name={nombre} own={[{ id: 'liga', name: mia.name, detail: 'Tu liga', onOpen: onLiga }]} />;
}
/** Los planteles de su club, división por división, con él marcado donde juega. */
export function PlantelYo({ y }: { y: Yo }) {
    const [d, setD] = useState<Escalon>(y.div), l = useMemo(() => equipoDe(y, y.club, d, true), [y, d]), divs = divisiones(clubDe(y)), q = useMemo(() => division(y, d), [y, d]), [pid, setPid] = useState<string | null>(null);
    const slots = slotsOf('rugby', l.tactics.formation), filas = l.players.map((p, i) => ({ p, n: i + 1, pos: slots[i]?.pos ?? p.pos })), [ref, style, ver, pager] = usePaginas(filas, `plantel-${d}`, 230, 36);
    return <div className={t.plantel}>
        {escalones(y).length > 1 && <nav className={k.sub} aria-label="División">{escalones(y).map((x) => <button key={x} type="button" aria-current={d === x ? 'page' : undefined} onClick={() => setD(x)}><span>{divs[x]}</span></button>)}</nav>}
        <ul ref={ref} style={style}>{ver.map(({ p, n, pos }) => <li key={p.id} data-yo={p.id === y.p.id || undefined} data-banco={n > 15 || undefined}><button type="button" onClick={() => setPid(p.id)}><i>{n}</i><span><strong translate="no">{nameOf(p)}</strong><small>{POS_LABEL[pos]}</small></span><b>{ovr(p)}</b></button></li>)}</ul>{pager}
        {pid && <Ficha y={y} q={q} id={y.club} pid={pid} onClose={() => setPid(null)} />}
    </div>;
}
