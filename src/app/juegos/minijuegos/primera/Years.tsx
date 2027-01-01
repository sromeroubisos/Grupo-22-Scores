/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useMemo, useState, type ReactNode } from 'react';
import type { Kit } from '@/features/primera/data/model';
import { REPECHAJE } from '@/features/primera/season/mundial';
import { closedYear, clubOf, ME, contiName, cupName, divisionName, localName, WORLD_CUP, type Career, type Season } from '@/features/primera/season/club';
import { reached, type CupRec, type Step } from '@/features/primera/season/memory';
import { palmaresDe, temporadas } from '@/features/primera/season/palmares';
import { confDe, filas, rondas, type Foto } from '@/features/primera/season/fotos';
import Bracket from './Bracket';
import Campeones from './Campeones';
import ConfTable from './ConfTable';
import { Solapas } from './Medida';
import { Trophy } from './CupWon';
import { Arrow, Sheet } from './menu';
import { Crest, Radio } from './ui';
import s from './game.module.css';
import m from './modes.module.css';

const kitOf = (c: Career, id: string): Kit => clubOf(c, id).kit;
/** El campeón de un torneo, con la final si la hubo. `side`: lo que va a la derecha. */
export function Champion({ c, q, side }: { c: Career; q: CupRec; side?: ReactNode }) {
    return <div className={m.champion} data-me={q.won ? true : undefined}><Crest id={q.w[0]} name={q.w[1]} kit={kitOf(c, q.w[0])} size={40} />
        <span><small>{q.t}</small><strong>{q.w[1]}</strong>{q.r && <small>{q.s} en la final contra {q.r[1]}</small>}</span>{side && <em>{side}</em>}</div>;
}
/** Cómo le fue al club en ese torneo, en dos palabras. */
export const mineIn = (q: CupRec, pos?: number) => { const at = reached(q); return q.won ? 'Lo ganaste' : at === 'Final' ? 'Perdiste la final' : at ? `Llegaste a ${at.toLowerCase()}` : pos ? `Terminaste ${pos}º` : ''; };
/** La temporada en un renglón. */
export function yearLine(c: Career, q: Season): string {
    const what = c.sport === 'rugby' ? 'tries' : 'goles';
    return [q.pre && `${divisionName(q.pre.div, c)}: ${q.pre.cup === 'Campeón' ? 'campeón' : `${q.pre.pos}º`}`, c.real ? (q.cup === 'No jugó' ? 'Sin playoffs' : `Playoffs: ${q.cup.toLowerCase()}`) : `${cupName(c)}: ${q.cup.toLowerCase()}`, q.asc && q.asc !== 'No jugó' && `Playoff por el ascenso: ${q.asc.toLowerCase()}`, q.sube && `${REPECHAJE}: ${q.sube.toLowerCase()}`, q.conti && `${contiName(c)}: ${q.conti.toLowerCase()}`, q.local && `${q.copaN ?? localName(c, q.div)}: ${q.local.toLowerCase()}`, ...[...(q.inter ? [q.inter] : []), ...(q.mas ?? [])].map(([t, out]) => `${t}: ${out.toLowerCase()}`), ...(q.cups ?? []).map((t) => `${t}: campeón`), q.champs && `${q.extra ?? WORLD_CUP}: ${q.champs.toLowerCase()}`,
        q.goals !== undefined && `Objetivos: ${q.goals} de 3`, q.top && `Más ${what}: ${q.top.name}, ${q.top.g}`, q.star && `Figura: ${q.star}`, q.aw && `Figura de la liga: ${q.aw.mvp[1]}`].filter(Boolean).join(' · ');
}
const Path = ({ l }: { l?: Step[] }) => (l?.length ? <ol className={m.path} aria-label="Tu camino">{l.map((q, i) => <li key={i} data-won={q.ok || undefined}><span>{q.r}</span><b>{q.s}</b><span>{q.vs[1]}</span></li>)}</ol> : null);
/** La tabla o el cuadro con que terminó ese año. Donde hubo más de uno, se elige. */
function Quedo({ c, q, cuadro }: { c: Career; q: Foto; cuadro?: boolean }) {
    const l = q.p.filter((p) => (cuadro ? p.k : p.f)), [at, setAt] = useState('0'), p = l[Number(at)] ?? l[0], club = { name: (id: string) => clubOf(c, id).name, kit: (id: string) => kitOf(c, id) };
    return <>{l.length > 1 && <Radio label={cuadro ? 'Torneo' : 'Tabla'} value={at} onChange={setAt} options={l.map((x, i) => ({ id: String(i), label: x.n ?? 'Liga' }))} />}
        {cuadro ? <Bracket key={at} stages={rondas(q, p)} me={ME} {...club} /> : <ConfTable key={at} conf={confDe(q)} sport={c.sport} rows={filas(q, p)} mine={[ME]} zone={() => null} {...club} />}</>;
}
/** Una temporada por dentro: cómo terminó, la tabla y los playoffs. */
export function YearDetail({ c, y }: { c: Career; y: Season }) {
    const [ver, setVer] = useState('resumen'), q = y.foto; if (!q) return <Resumen c={c} y={y} />;
    return <div className={s.stack}><Solapas label="Qué ver" value={ver} onChange={setVer} options={[{ id: 'resumen', label: 'Resumen' }, { id: 'tabla', label: 'Tabla' }, ...(q.p.some((p) => p.k) ? [{ id: 'cuadro', label: 'Playoffs' }] : [])]} />
        {ver === 'resumen' ? <Resumen c={c} y={y} /> : <Quedo key={ver} c={c} q={q} cuadro={ver === 'cuadro'} />}</div>;
}
/** La liga, las copas y los demás campeones. */
function Resumen({ c, y }: { c: Career; y: Season }) {
    const rec = useMemo(() => y.rec ?? (y === c.closed ? closedYear(c) : null), [c, y]), noted = temporadas(palmaresDe(c)).includes(y.n);
    if (!rec) return <div className={s.stack}><p className={s.lead}>{y.pos}º en {divisionName(y.div, c)}. {yearLine(c, y)}.</p><p className={s.note}>Es una temporada vieja: no quedó anotado quién ganó cada torneo.</p></div>;
    return <div className={s.stack}><p className={s.note}>{yearLine(c, y)}.</p><div className={s.cols}>
        <div><h3>La liga</h3><Champion c={c} q={rec.liga} side={mineIn(rec.liga, y.pos)} /><Path l={rec.liga.me} />
            <ol className={m.yearTop} aria-label="Cómo terminó la tabla">{rec.liga.top.map(([pos, id, name, pts]) => <li key={id} data-me={id === 'yo' || undefined}><u>{pos}</u><Crest id={id} name={name} kit={kitOf(c, id)} size={22} /><span>{name}</span><b>{pts}</b></li>)}</ol></div>
        <div><h3>Las copas</h3>{rec.copas.length ? rec.copas.map((q, i) => <div key={i} className={m.yearCup}><Champion c={c} q={q} side={mineIn(q) || undefined} /><Path l={q.me} /></div>) : <p className={s.note}>Ese año no jugaste ninguna copa.</p>}</div>
    </div>{noted ? <div><h3>Los campeones de cada torneo</h3><Campeones c={c} year={y.n} /></div> : rec.otros.length > 0 && <div><h3>Los otros campeones</h3><ul className={m.others}>{rec.otros.map(([t, w], i) => <li key={i}><span>{t}</span><b>{w}</b></li>)}</ul></div>}</div>;
}
/** Las temporadas jugadas, de la última a la primera. Cada una se abre. */
export function YearList({ c }: { c: Career }) {
    const [open, setOpen] = useState<Season | null>(null), all = [...c.history, ...(c.closed ? [c.closed] : [])].reverse();
    if (!all.length) return null;
    return <><ul className={m.years}>{all.map((q) => <li key={q.n}><button type="button" onClick={() => setOpen(q)}><span><strong>Temporada {q.n}</strong><small>{q.pos}º en {divisionName(q.div, c)}{q.rec && !q.rec.liga.won && ` · Campeón: ${q.rec.liga.w[1]}`}</small></span>{(q.rec?.liga.won || q.rec?.copas.some((t) => t.won)) && <Trophy kit={c.you.kit} size={30} />}<Arrow /></button></li>)}</ul>
        {open && <Sheet wide title={`Temporada ${open.n}`} onClose={() => setOpen(null)}><YearDetail c={c} y={open} /></Sheet>}</>;
}
