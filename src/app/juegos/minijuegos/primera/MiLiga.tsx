/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { emblemOf } from '@/features/primera/data/emblems';
import { isOwn, LEAGUES, LEAST, partOf, PARTS, systemOf, tops, type Fmt, type OwnDivision } from '@/features/primera/data/leagues';
import { findClub, type Gender, type Sport } from '@/features/primera/data/model';
import { armar, conMolde, convienen, DIVISIONES, juntar, MAX_PROPIAS, moldeDe, nombreDe, poner, POR_DIVISION, repartir, tuyas } from '@/features/primera/season/mi-liga';
import { Formato, type Taller } from './DivisionEditor';
import { EmblemMark } from './emblem';
import { Sheet, Stepper } from './menu';
import { pasar } from './paso';
import { norm, TeamPicker } from './QuickMatch';
import Reparto from './Reparto';
import { Crest, useBack } from './ui';
import s from './game.module.css';
import m from './modes.module.css';
import n from './start.module.css';
import e from './miliga.module.css';

const code = () => Math.floor(Math.random() * 2 ** 31).toString(36), LARGO = 18;
/** Las divisiones de una liga guardada, de la primera a la última. */
const deLiga = (sport: Sport, id: string, l: OwnDivision[]) => systemOf(sport, id).flatMap((q) => l.find((d) => d.id === q.id) ?? []);
const base = (name: string) => name.split(', ')[0].slice(0, LARGO);

/** «Armá tu liga»: juntar ligas en una sola, repartir los clubes en divisiones y decidir cómo se juega. Queda guardada para volver a usarla. */
export default function MiLiga({ sport, gender, taller, de, copia, onDone, onBack }: { sport: Sport; gender: Gender; taller: Taller; /** La liga guardada de la que se parte. */ de?: string; /** Es para hacer otra parecida, no para cambiar esa. */ copia?: boolean; /** Guardada: devuelve su primera división. */ onDone: (id: string) => void; onBack: () => void }) {
    const [was] = useState(() => (de ? deLiga(sport, de, taller.divisions) : [])), [step, setStep] = useState<'ligas' | 'armar'>(was.length ? 'armar' : 'ligas'), [ligas, setLigas] = useState<string[]>([]), [asked, setAsked] = useState('Argentina');
    const [name, setName] = useState(was.length ? (copia ? `${base(was[0].name).slice(0, LARGO - 2)} 2` : base(was[0].name)) : 'Mi liga'), [divs, setDivs] = useState<string[][]>(was.map((d) => d.clubs)), [por, setPor] = useState(0), [swap, setSwap] = useState(was[1]?.swap ?? 2), [fmt, setFmt] = useState<Fmt | undefined>(was[0]?.fmt), [open, setOpen] = useState<number | null>(null), [suma, setSuma] = useState(false), [molde, setMolde] = useState('');
    const own = (id: string) => taller.teams.find((q) => q.id === id) ?? findClub(sport, id) ?? undefined, all = tops(sport, gender).filter((q) => !q.own), parts = PARTS.filter((p) => all.some((q) => partOf(q.zone) === p)), part = parts.find((p) => p === asked) ?? parts[0], here = all.filter((q) => partOf(q.zone) === part), todas = here.every((q) => ligas.includes(q.id));
    const pool = juntar(sport, ligas, divs.flat()), junta = juntar(sport, ligas, was.flatMap((d) => d.clubs)), afuera = pool.length - divs.flat().length, guardadas = tuyas(LEAGUES[sport], gender).filter((q) => q.id !== de);
    const back = () => (open !== null || suma ? undefined : step === 'armar' && !was.length ? pasar(() => setStep('ligas'), true) : step === 'ligas' && was.length ? pasar(() => setStep('armar'), true) : onBack()); useBack(open !== null || suma ? null : back);
    const flip = (id: string) => setLigas((l) => (l.includes(id) ? l.filter((q) => q !== id) : [...l, id]));
    const partir = (l: string[], k: number, cuantos: number) => { setDivs(repartir(l, k, cuantos || undefined)); setPor(cuantos); };
    const sigue = () => pasar(() => { partir(junta, was.length && !ligas.length ? divs.length : convienen(junta.length), 0); setStep('armar'); });
    const copiar = (id: string) => { setMolde(id); const l = deLiga(sport, id, taller.divisions); if (!l.length) return; const d = repartir(pool, l.length, l[0].clubs.length); setDivs(d); setPor(l[0].clubs.length); setSwap(l[1]?.swap ?? 2); setFmt(conMolde(sport, moldeDe(l[0].fmt), d[0])); };
    const mias = new Set(copia ? [] : was.map((d) => d.id)), quedan = taller.divisions.filter((d) => !mias.has(d.id)), uno = divs[0] ?? [];
    const why = !name.trim() ? 'Falta el nombre' : guardadas.some((q) => norm(base(q.name)) === norm(name.trim())) || (copia && was.length > 0 && norm(base(was[0].name)) === norm(name.trim())) ? 'Ya hay una liga con ese nombre' : quedan.filter((d) => isOwn(d.id)).length + divs.length > MAX_PROPIAS ? `Entran hasta ${MAX_PROPIAS} divisiones guardadas` : null;
    const guardar = () => {
        // Al cambiar una, las divisiones conservan su lugar y las copas que tuvieran.
        const viejo = !copia && /^mia-(\w+)-0$/.exec(was[0]?.id ?? '')?.[1], nuevas = armar({ sport, gender, name: name.trim(), ligas, divs, swap, molde: moldeDe(fmt), code: viejo || code() }).map((d, i) => ({ ...d, ...(was[i] && !ligas.length ? { zone: was[i].zone } : {}), ...(!copia && was[i]?.cup ? { cup: was[i].cup } : {}), ...(!copia && was[i]?.inter ? { inter: was[i].inter } : {}) }));
        taller.put({ divisions: [...quedan, ...nuevas] }); onDone(nuevas[0].id);
    };
    if (step === 'ligas') return <section className={s.quick}>
        <header className={s.bar}><button type="button" className={s.back} onClick={back}>Volver</button><h2>¿Qué ligas juntás?</h2></header>
        <div className={s.setup}>{parts.length > 1 && <Stepper label="Región" value={part} onChange={setAsked} options={parts.map((p) => ({ id: p, label: p }))} />}
            <div className={s.actions}><button type="button" className={s.alt} aria-pressed={todas} onClick={() => setLigas((l) => (todas ? l.filter((id) => !here.some((q) => q.id === id)) : [...new Set([...l, ...here.map((q) => q.id)])]))}>{todas ? 'Sacar todas' : 'Todas las de acá'}</button></div>
            <p className={s.note} role="status">{ligas.length ? `${ligas.length} ligas, ${junta.length} clubes.` : 'Tocá las ligas que querés en la tuya. Pueden ser de distintos países.'}</p></div>
        <div className={s.picker} data-tall><ul className={`${m.zones} ${e.ligas}`} aria-label="Ligas">{here.map((q) => { const k = systemOf(sport, q.id), c = new Set(k.flatMap((x) => x.clubs)).size; return <li key={q.id}><button type="button" aria-pressed={ligas.includes(q.id)} onClick={() => flip(q.id)}><EmblemMark emblem={emblemOf({ sport, name: q.name, zone: q.zone })} size={44} /><span><strong>{part === 'Argentina' ? q.zone : q.name}</strong><small>{part === 'Argentina' ? q.name : q.zone} · {c} clubes</small></span></button></li>; })}</ul></div>
        <div className={s.dock}><button type="button" className={s.go} disabled={junta.length < LEAST} onClick={sigue}>{junta.length < LEAST ? 'Elegí al menos una liga' : 'Seguir: las divisiones'}</button></div>
    </section>;
    const cerca = open === null ? [] : [open - 1, open, open + 1].filter((i) => divs[i]), nombre = (i: number) => (divs.length > 1 ? nombreDe(i) : name.trim() || 'Mi liga');
    return <section className={`${s.form} ${n.wide}`}>
        <header className={s.bar}><button type="button" className={s.back} onClick={back}>Volver</button><h2>{name.trim() || 'Mi liga'}</h2><button type="button" className={`${s.go} ${n.save}`} disabled={!!why} onClick={guardar}>{why ?? 'Guardar y elegir club'}</button></header>
        <div className={s.cols}>
            <div className={s.stack}><div className={n.form}><label className={n.field}>Nombre de la liga<input value={name} maxLength={LARGO} onChange={(x) => setName(x.target.value.replace(/,/g, ''))} /></label>
                {guardadas.length > 0 && <Stepper label="Copiar el formato de" value={molde} onChange={copiar} options={[{ id: '', label: 'Ninguna' }, ...guardadas.map((q) => ({ id: q.id, label: base(q.name) }))]} />}
                <Stepper label="Divisiones" value={String(divs.length)} onChange={(v) => partir(pool, Number(v), por)} options={Array.from({ length: Math.max(divs.length, Math.min(DIVISIONES, Math.floor(pool.length / LEAST))) }, (_, i) => ({ id: String(i + 1), label: String(i + 1) }))} />
                <Stepper label="Clubes en cada una" value={String(por)} onChange={(v) => partir(pool, divs.length, Number(v))} options={[{ id: '0', label: 'Parejo' }, ...Array.from({ length: POR_DIVISION - LEAST + 1 }, (_, i) => String(i + LEAST)).filter((x) => Number(x) <= pool.length).map((x) => ({ id: x, label: x }))]} />
                {divs.length > 1 && <Stepper label="Suben y bajan" value={String(swap)} onChange={(v) => setSwap(Number(v))} options={[1, 2, 3, 4].map((x) => ({ id: String(x), label: String(x) }))} />}</div>
                <Formato solo sport={sport} d={{ id: '', name, zone: '', gender, up: null, swap: 0, down: null, clubs: uno, ...(fmt ? { fmt } : {}) }} club={own} onChange={setFmt} /></div>
            <div><h3>Los clubes</h3>{afuera > 0 && <p className={s.note}>{afuera === 1 ? 'Queda 1 club afuera, el de menos nivel.' : `Quedan ${afuera} clubes afuera, los de menos nivel.`}</p>}
                <ul className={e.divs}>{divs.map((d, i) => <li key={i}><button type="button" onClick={() => setOpen(i)}><strong>{nombre(i)}</strong><small>{d.length} clubes</small><span aria-hidden="true">{d.slice(0, 7).map((id) => { const c = own(id); return c && <Crest key={id} id={id} name={c.name} kit={c.kit} size={24} />; })}</span></button></li>)}</ul>
                <div className={s.actions}><button type="button" className={s.alt} onClick={() => pasar(() => setStep('ligas'))}>Sumar ligas</button></div></div>
        </div>
        {open !== null && !suma && <Sheet wide title={nombre(open)} onClose={() => setOpen(null)}><div className={s.actions}><button type="button" className={s.alt} onClick={() => setSuma(true)}>Elegir clubes</button></div><Reparto min={LEAST} max={POR_DIVISION} groups={cerca.map((i) => ({ name: nombre(i), ids: divs[i] }))} club={own} hint="Tocá un club y después la división a la que va, u otro club para cambiarlos." onChange={(g) => setDivs(divs.map((d, i) => (cerca.includes(i) ? g[cerca.indexOf(i)].ids : d)))} /></Sheet>}
        {open !== null && suma && <Sheet wide title={`${nombre(open)}: ${divs[open].length} clubes`} onClose={() => setSuma(false)}><div className={n.sumar}><p className={s.note}>{`Entran de ${LEAST} a ${POR_DIVISION}. El que ya juega en otra de tus divisiones se pasa a esta.`}</p><TeamPicker sport={sport} gender={gender} own={taller.teams} skip="sel" value={divs[open]} onPick={(q) => setDivs(poner(divs, open, q.id))} /></div></Sheet>}
    </section>;
}
/** Si una liga armada a mano se puede cambiar: mientras se juega, no. */
export const enJuego = (sport: Sport, id: string, taller: Taller) => systemOf(sport, id).map((q) => taller.busy(q.id)).find(Boolean);
