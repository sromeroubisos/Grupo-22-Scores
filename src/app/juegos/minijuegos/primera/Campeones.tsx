/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { emblemOf } from '@/features/primera/data/emblems';
import { flagOf } from '@/features/primera/data/flags';
import type { Career } from '@/features/primera/season/club';
import { clubOf, ME } from '@/features/primera/season/club';
import { delAnio, historial, masGanadores, palmaresDe, temporadas, type Ganador, type Sitio, type Torneo } from '@/features/primera/season/palmares';
import { EmblemMark } from './emblem';
import { Icon } from './menu';
import { Crest } from './ui';
import s from './game.module.css';
import k from './menu.module.css';
import g from './campeones.module.css';

const SITIO: Record<Sitio, string> = { mundo: 'Internacional', tuya: 'Tu pirámide', paises: 'Países' };
const emblema = (c: Career, t: Torneo) => emblemOf({ sport: c.sport, name: t.n.replace(' · ', ' '), zone: t.z, tier: t.t });
/** Un torneo y quién lo ganó. Tocándolo se ven los campeones de todos los años. */
export function Ganaron({ c, l, onPick }: { c: Career; l: Ganador[]; onPick?: (key: string) => void }) {
    return <ul className={g.list}>{l.map(({ key, t, w }) => { const q = clubOf(c, w), body = <><EmblemMark emblem={emblema(c, t)} size={34} /><span><small>{t.n}</small><strong>{q.name}</strong></span><Crest id={w} name={q.name} kit={q.kit} size={30} /></>; return <li key={key} data-me={w === ME || undefined}>{onPick ? <button type="button" onClick={() => onPick(key)}>{body}</button> : <div>{body}</div>}</li>; })}</ul>;
}
/** Los campeones de un torneo, año por año, y quiénes lo ganaron más veces. */
export function Historial({ c, t }: { c: Career; t: Torneo | undefined }) {
    const l = t ? historial(t) : [], top = t ? masGanadores(t) : [];
    if (!l.length) return <p className={s.lead}>Todavía no hay campeones anotados. Cuando termine la temporada, acá queda quién lo ganó.</p>;
    const club = (id: string, size: number) => { const q = clubOf(c, id); return <><Crest id={id} name={q.name} kit={q.kit} size={size} /><strong>{q.name}</strong></>; };
    return <div className={g.past}>
        <div><h3>Año por año</h3><ol className={g.years}>{l.map((q) => <li key={q.n} data-me={q.w === ME || undefined}><span>Temporada {q.n}</span>{club(q.w, 26)}</li>)}</ol></div>
        <div><h3>Más títulos</h3><ol className={g.years} data-top>{top.slice(0, 8).map((q) => <li key={q.w} data-me={q.w === ME || undefined}>{club(q.w, 26)}<b>{q.n}</b></li>)}</ol></div>
    </div>;
}
/** Todos los campeones de una temporada: lo internacional, la pirámide propia y país por país. `year`: solo de esa. */
export default function Campeones({ c, year }: { c: Career; year?: number }) {
    const p = palmaresDe(c), years = temporadas(p), [asked, setYear] = useState(0), at = year ?? (years.includes(asked) ? asked : years[0]), q = delAnio(c, p, at);
    const tabs = (Object.keys(SITIO) as Sitio[]).filter((x) => q[x].length), [want, setTab] = useState<Sitio>('mundo'), tab = tabs.includes(want) ? want : tabs[0], [open, setOpen] = useState<string | null>(null), t = open ? p[open] : undefined;
    if (t) return <div className={s.stack}><div className={g.head}><button type="button" className={s.back} onClick={() => setOpen(null)}>Volver</button><EmblemMark emblem={emblema(c, t)} size={36} /><h3>{t.n}</h3></div><Historial c={c} t={t} /></div>;
    if (!tab) return <p className={s.lead}>Todavía no hay campeones anotados. Cuando termine la temporada, acá queda quién ganó cada torneo.</p>;
    return <div>
        <div className={g.bar}><div className={k.sub} role="group" aria-label="Qué torneos">{tabs.map((x) => <button key={x} type="button" aria-current={x === tab || undefined} onClick={() => setTab(x)}><span>{SITIO[x]}</span></button>)}</div>
            {year === undefined && years.length > 1 && <label><span className={s.sr}>Temporada</span><select value={at} onChange={(e) => setYear(Number(e.target.value))}>{years.map((y) => <option key={y} value={y}>Temporada {y}</option>)}</select></label>}</div>
        {/* eslint-disable-next-line @next/next/no-img-element -- SVG local estático */}
        <div className={g.groups} data-paises={tab === 'paises' || undefined}>{q[tab].map((x) => <section key={x.id}><h3>{tab === 'paises' && (x.code && flagOf(x.code) ? <img src={flagOf(x.code)!} alt="" width={30} height={20} loading="lazy" decoding="async" className={s.flag} /> : <Icon name="mundo" size={22} />)}<span>{x.name}</span></h3><Ganaron c={c} l={x.l} onPick={setOpen} /></section>)}</div>
    </div>;
}
