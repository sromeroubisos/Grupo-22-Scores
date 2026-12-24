'use client';

import { useState } from 'react';
import type { Kit } from '@/features/primera/data/model';
import { LAND_NAME } from '@/features/primera/season/cupos';
import type { Path } from '@/features/primera/season/clubcups';
import { canPath, clubOf, copaFor, cupName, cuposOf, cupRound, homeName, divisionName, extraName, HOW_MANY, localName, localRound, ME, setPath, standings, titleCut, type Career } from '@/features/primera/season/club';
import { roundName, winnerOf, type Result } from '@/features/primera/season/league';
import { titlePrizes } from '@/features/primera/season/zones';
import CuposTable, { CuposHelp } from './Cupos';
import { YearList } from './Years';
import { Sheet, Stepper } from './menu';
import { Crest, TeamName } from './ui';
import s from './game.module.css';
import m from './modes.module.css';

export interface CupState { id: string; title: string; /** Cómo viene tu club. */ state: string; /** Sigue en carrera. */ on: boolean; hint: string; next: { name: string; pairs: [string, string][] } | null; ko: { name: string; day: Result[] }[] }
const names = (ko: Result[][], first?: string) => ko.map((day, i) => ({ name: !i && first ? first : roundName(day.length * 2), day }));
const word = (out: string | null, on: boolean, now: string, wait: boolean) => (out === 'Campeón' ? 'La ganaste' : out ? `Quedaste afuera: ${out.toLowerCase()}` : !on ? 'No la jugás' : wait ? 'Pasaste directo a la ronda siguiente' : `Seguís en carrera: ${now.toLowerCase()}`);
/** Las copas del año, además de la liga: la de la división, la nacional y las de los campeones. */
export function cupsOf(c: Career): CupState[] {
    const out: CupState[] = [], l = c.local, cut = titleCut(c), mine = c.cup.pairs.some((p) => p.includes(ME)), wait = !!c.cup.byes?.includes(ME), ko = c.cup.ko ?? (c.cup.results.length ? [c.cup.results] : []);
    if (l) { const on = !l.out && [...l.byes, ...l.pairs.flat()].includes(ME); out.push({ id: 'local', title: localName(c, c.div), state: word(l.out, on, localRound(c), l.byes.includes(ME)), on, hint: 'La juegan los clubes de tu división.', next: l.pairs.length ? { name: localRound(c), pairs: l.pairs } : null, ko: names(l.ko, l.ko.length > 3 || l.ko[0]?.length === 2 ? 'Primera ronda' : undefined) }); }
    if (!c.real || cut > 0) out.push({ id: 'copa', title: c.real ? `${divisionName(c.div, c)}: por el título` : cupName(c), state: c.real && !c.cup.pairs.length && !ko.length ? 'Se juega al terminar la liga' : word(c.cup.out, mine || wait, cupRound(c), wait), on: !c.cup.out && (mine || wait), hint: c.real ? `Entran los ${HOW_MANY[cut] ?? cut} primeros de la tabla. El campeón es el que gana la final.` : `${c.cup.size} clubes de ${homeName(c)}, de todas las divisiones, a un solo partido.`, next: c.cup.pairs.length ? { name: cupRound(c), pairs: c.cup.pairs } : null, ko: names(ko, ko.length && cut === 6 && c.real ? 'Cuartos de final' : undefined) });
    return out;
}
/** El torneo que se ganó con la temporada anterior: un rival por ronda. */
function Extra({ c, name, onTeam }: { c: Career; name: (id: string) => string; onTeam: (id: string) => void }) {
    const q = c.champs, done = c.cal.slice(0, c.day).filter((d) => d.k === 'campeones').length - (q?.skip ?? 0), before = q?.before ?? [];
    if (!q) return c.real ? null : <div><h3>Copa de Campeones</h3><p className={s.note}>Es internacional: la juega el que sale campeón de Primera, el año siguiente, contra los campeones de otros países.</p></div>;
    const R = ['Cuartos de final', 'Semifinal', 'Final'].slice(-q.rivals.length), lost = q.out && q.out !== 'Campeón' ? R.indexOf(q.out) : -1;
    return <div>{before.map((t) => <p key={t} className={m.cupState} data-on>{t}: campeón</p>)}<h3>{extraName(c)}</h3>{q.then && <p className={s.note}>Después jugás la {q.then}.</p>}<p className={m.cupState}>{q.out === 'Campeón' ? 'La ganaste' : q.out ? `Quedaste afuera: ${q.out.toLowerCase()}` : `Seguís en carrera: ${R[done]?.toLowerCase()}`}</p>{q.lv && <p className={s.note}>Los rivales se acercan a tu nivel, para que se pueda ganar.</p>}
        <ul className={s.results}>{q.rivals.map((id, i) => (lost < 0 || i <= lost) && <li key={id}><span>{R[i]}</span><b>{i === lost ? 'Perdido' : i < done ? 'Ganado' : 'vs'}</b><span><Crest id={id} name={name(id)} kit={clubOf(c, id).kit} size={22} /> <TeamName onClick={() => onTeam(id)}>{name(id)}</TeamName></span></li>)}</ul></div>;
}
export const PATHS = [{ id: 'todas', label: 'Las argentinas y las de América' }, { id: 'pais', label: 'Solo las argentinas' }, { id: 'america', label: 'Solo las de América' }];
export const PATH_HINT: Record<string, string> = { todas: 'Más partidos: si clasificás a las dos, primero va la argentina y después la Libertadores o la Sudamericana.', pais: 'El Torneo del Interior y el Nacional de Clubes. Un calendario más corto, sin salir del país.', america: 'La Libertadores y la Sudamericana. No jugás el Interior ni el Nacional.' };
/** Qué copas se juegan, para las ligas argentinas. */
function PathPick({ c, onChange }: { c: Career; onChange: (c: Career) => void }) {
    const v = c.real?.path ?? 'todas'; if (!canPath(c)) return null;
    return <div className={s.stack}><Stepper label="Copas que jugás" value={v} options={PATHS} onChange={(q) => onChange(setPath(c, q === 'todas' ? undefined : q as Path))} /><p className={s.note}>{PATH_HINT[v]}{c.real?.path !== c.real?.on && ' Cambia el año que viene.'}</p></div>;
}
/** Los lugares del país en la Libertadores y la Sudamericana, y a cuál se iría hoy. */
function America({ c }: { c: Career }) {
    const [open, setOpen] = useState(false), q = cuposOf(c); if (!q) return null;
    if (c.real!.path === 'pais') return null;
    const land = c.real!.land, pos = standings(c).findIndex((r) => r.id === ME) + 1, played = c.results.length > 0, to = copaFor(c, pos, false), cut = titleCut(c), won = pos <= cut ? titlePrizes(cut, (p) => copaFor(c, p, p === 1)) : [];
    return <div><h3>Libertadores y Sudamericana</h3>{LAND_NAME[land] && <p className={m.cupState}>{LAND_NAME[land]}: {q.now.lib[land]} y {q.now.sud[land]} lugares</p>}
        <p className={s.note}>{won.length > 0 && played ? (won.length === 1 && !won[0].includes(':') ? `Con el puesto de hoy jugás los playoffs, y el año que viene, la ${won[0]}.` : `Con el puesto de hoy jugás los playoffs, y ahí se define el año que viene. ${won.join('. ')}.`) : to && played ? `Con el puesto de hoy, el año que viene jugás la ${to}.` : played ? 'Con el puesto de hoy no entrás el año que viene.' : cut > 0 ? 'El campeón de tu liga clasifica primero; después, el otro finalista, y el resto sale de la tabla.' : 'Los lugares del año que viene salen de la tabla de tu liga.'}</p>
        <button type="button" className={s.alt} onClick={() => setOpen(true)}>Ver los cupos de cada país</button>
        {open && <Sheet wide title="Cómo se reparten los cupos" onClose={() => setOpen(false)}><CuposTable q={q} land={land} /><CuposHelp /></Sheet>}</div>;
}
/** Cómo terminaron las copas de los años anteriores. */
const Before = ({ c }: { c: Career }) => (c.history.length ? <div><h3>Temporadas anteriores</h3><YearList c={c} /></div> : null);
export default function Cups({ c, onTeam, onChange }: { onChange: (c: Career) => void; c: Career; onTeam: (id: string) => void }) {
    const name = (id: string) => clubOf(c, id).name, kit = (id: string): Kit => clubOf(c, id).kit, l = cupsOf(c);
    const side = (id: string, won?: boolean) => <span data-win={won || undefined}><Crest id={id} name={name(id)} kit={kit(id)} size={22} /> <TeamName onClick={() => onTeam(id)}>{name(id)}</TeamName></span>, me = (h: string, a: string) => h === ME || a === ME || undefined;
    if (!l.length && !c.champs && !cuposOf(c)) return <div className={s.stack}><p className={s.lead}>En esta liga el campeón sale de la tabla y este año no clasificaste a otro torneo.</p><Before c={c} /></div>;
    return <div className={s.cols}>{!l.length && <PathPick c={c} onChange={onChange} />}{l.map((q, i) => <div key={q.id} className={s.stack}>
        {!i && <PathPick c={c} onChange={onChange} />}
        <div><h3>{q.title}</h3><p className={m.cupState} data-on={q.on || undefined}>{q.state}</p><p className={s.note}>{q.hint}</p></div>
        {q.next && <div><h3>Lo que viene: {q.next.name.toLowerCase()}</h3><ul className={s.results}>{q.next.pairs.slice().sort((a, b) => Number(b.includes(ME)) - Number(a.includes(ME))).map(([h, a]) => <li key={h} data-mine={me(h, a)}>{side(h)}<b>vs</b>{side(a)}</li>)}</ul></div>}
        {q.ko.slice().reverse().map((k, i) => <div key={q.ko.length - i}><h3>{k.name}</h3><ul className={s.results}>{k.day.slice().sort((a, b) => Number(!!me(b.h, b.a)) - Number(!!me(a.h, a.a))).map((r) => <li key={r.h} data-mine={me(r.h, r.a)}>{side(r.h, winnerOf(r) === r.h)}<b>{r.hs}-{r.as}</b>{side(r.a, winnerOf(r) === r.a)}</li>)}</ul></div>)}
    </div>)}<div className={s.stack}><Extra c={c} name={name} onTeam={onTeam} /><America c={c} /><Before c={c} /></div></div>;
}
