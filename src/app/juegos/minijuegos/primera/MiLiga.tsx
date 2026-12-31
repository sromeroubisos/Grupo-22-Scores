/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { emblemOf } from '@/features/primera/data/emblems';
import { caben, isOwn, LEAGUES, LEAST, partOf, PARTS, systemOf, tops, type OwnDivision } from '@/features/primera/data/leagues';
import { findClub, type Gender, type Sport } from '@/features/primera/data/model';
import { aMedida, armar, calzar, cambian, comoEstaba, conMolde, convienen, DIVISIONES, hastaCuantos, juntar, MAX_PROPIAS, moldeDe, nombreDe, parteDe, poner, POR_DIVISION, repartir, tuyas, type Corte } from '@/features/primera/season/mi-liga';
import { Formato, type Taller } from './DivisionEditor';
import { EmblemMark } from './emblem';
import { Cambian, Solapas } from './Medida';
import { Cross, Sheet, Stepper } from './menu';
import { Hojas } from './paginas';
import { pasar } from './paso';
import { norm, TeamPicker } from './QuickMatch';
import Reparto from './Reparto';
import { Crest, useBack } from './ui';
import s from './game.module.css';
import m from './modes.module.css';
import n from './start.module.css';
import e from './miliga.module.css';

const code = () => Math.floor(Math.random() * 2 ** 31).toString(36), LARGO = 22;
/** Las divisiones de una liga guardada, de la primera a la última. */
const deLiga = (sport: Sport, id: string, l: OwnDivision[]) => systemOf(sport, id).flatMap((q) => l.find((d) => d.id === q.id) ?? []);
/** Cómo arranca una división: suben y bajan dos, y el formato queda automático. */
const nuevo = (i: number): Corte => ({ swap: i ? 2 : 0, ac: 0 });
const base = (name: string) => name.split(', ')[0].slice(0, LARGO);

/** «Armá tu liga»: juntar ligas en una sola, repartir los clubes en divisiones y decidir cómo se juega. Queda guardada para volver a usarla. */
export default function MiLiga({ sport, gender, taller, de, copia, onDone, onBack }: { sport: Sport; gender: Gender; taller: Taller; /** La liga guardada de la que se parte. */ de?: string; /** Es para hacer otra parecida, no para cambiar esa. */ copia?: boolean; /** Guardada: devuelve su primera división. */ onDone: (id: string) => void; onBack: () => void }) {
    const [was] = useState(() => (de ? deLiga(sport, de, taller.divisions) : [])), [hoja, setHoja] = useState('clubes'), [ver, setVer] = useState(de ? 'divs' : 'liga'), [step, setStep] = useState<'ligas' | 'armar'>(was.length ? 'armar' : 'ligas'), [ligas, setLigas] = useState<string[]>([]), [asked, setAsked] = useState('Argentina');
    const [name, setName] = useState(was.length ? (copia ? `${base(was[0].name).slice(0, LARGO - 2)} 2` : base(was[0].name)) : 'Mi liga'), [divs, setDivs] = useState<string[][]>(was.map((d) => d.clubs)), [por, setPor] = useState(0), [cortes, setCortes] = useState<Corte[]>(was.map((d) => ({ swap: d.swap, ac: d.ac ?? 0, ...(d.fmt ? { fmt: d.fmt } : {}) }))), [open, setOpen] = useState<number | null>(null), [suma, setSuma] = useState(false), [mueve, setMueve] = useState(false), [molde, setMolde] = useState('');
    const own = (id: string) => taller.teams.find((q) => q.id === id) ?? findClub(sport, id) ?? undefined, all = tops(sport, gender).filter((q) => !q.own), parts = PARTS.filter((p) => all.some((q) => partOf(q.zone) === p)), part = parts.find((p) => p === asked) ?? parts[0], here = all.filter((q) => partOf(q.zone) === part), todas = here.every((q) => ligas.includes(q.id));
    const pool = juntar(sport, ligas, [...was.flatMap((d) => d.clubs), ...divs.flat()]), junta = juntar(sport, ligas, was.flatMap((d) => d.clubs)), afuera = pool.length - divs.flat().length, guardadas = tuyas(LEAGUES[sport], gender).filter((q) => q.id !== de);
    const back = () => (open !== null ? pasar(() => setOpen(null), true) : step === 'armar' && !was.length ? pasar(() => setStep('ligas'), true) : step === 'ligas' && was.length ? pasar(() => setStep('armar'), true) : onBack()); useBack(suma || mueve ? null : back);
    const flip = (id: string) => setLigas((l) => (l.includes(id) ? l.filter((q) => q !== id) : [...l, id]));
    const partir = (l: string[], k: number, cuantos: number) => { const d = repartir(l, k, cuantos || undefined); setDivs(d); setPor(cuantos); setCortes(d.map((_, i) => cortes[i] ?? nuevo(i))); };
    const sizes = divs.map((d) => d.length), corta = (i: number, q: Partial<Corte>) => setCortes(cortes.map((x, j) => (j === i ? { ...x, ...q } : x)));
    // La cantidad de una división no mueve la de las otras: los que sobran pasan a la de abajo y los últimos quedan afuera.
    const medir = (i: number, k: number) => { const en = new Set(divs.flat()); setDivs(aMedida([...divs.flat(), ...pool.filter((id) => !en.has(id))], sizes.map((x, j) => (j === i ? k : x)))); setPor(-1); };
    const sigue = () => pasar(() => { partir(junta, was.length && !ligas.length ? divs.length : convienen(junta.length), 0); setStep('armar'); });
    const copiar = (id: string) => { setMolde(id); const l = deLiga(sport, id, taller.divisions); if (!l.length) return; const d = pool.length >= l.length * LEAST ? aMedida(pool, l.map((x) => x.clubs.length)) : repartir(pool, l.length); setDivs(d); setPor(-1); setCortes(d.map((x, i) => ({ swap: l[i].swap, ac: l[i].ac ?? 0, fmt: conMolde(sport, moldeDe(l[i].fmt), x) }))); };
    const mias = new Set(copia ? [] : was.map((d) => d.id)), quedan = taller.divisions.filter((d) => !mias.has(d.id)), pareja = Math.max(...sizes, 0) - Math.min(...sizes, 99) < 2, baja = cortes.slice(1), todasIgual = baja.every((x) => x.swap === baja[0].swap && !x.ac);
    const why = !name.trim() ? 'Falta el nombre' : guardadas.some((q) => norm(base(q.name)) === norm(name.trim())) || (copia && was.length > 0 && norm(base(was[0].name)) === norm(name.trim())) ? 'Ya hay una liga con ese nombre' : quedan.filter((d) => isOwn(d.id)).length + divs.length > MAX_PROPIAS ? `Entran hasta ${MAX_PROPIAS} divisiones guardadas` : null;
    const guardar = () => {
        // Al cambiar una, las divisiones conservan su lugar y las copas que tuvieran.
        const viejo = !copia && /^mia-(\w+)-0$/.exec(was[0]?.id ?? '')?.[1], nuevas = comoEstaba(armar({ sport, gender, name: name.trim(), ligas, divs, swap: 2, molde: {}, cada: cortes, code: viejo || code() }), was).map((d, i) => ({ ...d, ...(was[i] && !ligas.length ? { zone: was[i].zone } : {}), ...(was[0]?.fran ? { fran: was[0].fran } : {}), ...(!copia && was[i]?.cup ? { cup: was[i].cup } : {}), ...(!copia && was[i]?.inter ? { inter: was[i].inter } : {}) }));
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
    const nombre = (i: number) => (divs.length > 1 ? (divs.length === was.length && parteDe(was[i].name)) || nombreDe(i) : name.trim() || 'Mi liga');
    if (open !== null && divs[open]) {
        const i = open, d = divs[i], f = calzar(cortes[i].fmt, d), sigue = cortes[i + 1], cerca = [i - 1, i, i + 1].filter((x) => divs[x]), tope = caben(f);
        return <section className={`${s.form} ${n.wide}`}>
            <header className={s.bar}><button type="button" className={s.back} onClick={back}>Volver</button><h2>{nombre(i)}</h2><Solapas label="Qué ver" value={hoja} onChange={setHoja} options={[{ id: 'clubes', label: 'Clubes' }, { id: 'forma', label: 'Ascensos' }, { id: 'tabla', label: 'Tabla' }, { id: 'playoffs', label: 'Playoffs' }]} /></header>
            {hoja === 'forma' ? <div className={e.dos}><div><Stepper label="Clubes en esta división" value={String(d.length)} onChange={(v) => medir(i, Number(v))} options={Array.from({ length: Math.max(1, Math.max(d.length, hastaCuantos(pool.length, sizes, i, f)) - LEAST + 1) }, (_, x) => ({ id: String(x + LEAST), label: String(x + LEAST) }))} />
                    {!f?.conf && <p className={s.note}>{`Con una sola tabla entran hasta ${POR_DIVISION}. Con grupos, hasta ${caben({ conf: { names: [], of: [], cross: 0 } })}.`}</p>}
                    {sigue && <Cambian label="Descienden" swap={sigue.swap} ac={sigue.ac} max={cambian(d.length, divs[i + 1].length)} onChange={(q) => corta(i + 1, q)} />}</div></div>
                : hoja !== 'clubes' ? <div className={e.dos}><Formato solo ver={hoja} sport={sport} d={{ id: '', name: nombre(i), zone: '', gender, up: i ? 'arriba' : null, swap: 0, down: null, clubs: d, ...(f ? { fmt: f } : {}) }} club={own} onChange={(q) => corta(i, { fmt: q })} />
                    {divs.length > 1 && <div className={s.actions} style={{ marginTop: 16 }}><button type="button" className={s.alt} onClick={() => setCortes(cortes.map((x, j) => (j === i ? x : { ...x, fmt: conMolde(sport, moldeDe(f), divs[j]) })))}>Usar este formato en todas</button></div>}</div>
                : <Hojas alta que={`${i}`} min={230} alto={48} className={n.teams} label="Clubes" head={<><h3>Clubes: {d.length}</h3><button type="button" className={s.alt} disabled={d.length >= tope} onClick={() => setSuma(true)}>{d.length >= tope ? `Hasta ${tope} clubes` : 'Sumar clubes'}</button>{divs.length > 1 && <button type="button" className={s.alt} onClick={() => setMueve(true)}>Mover de división</button>}</>}
                    items={d.map((id) => { const c = own(id); return <li key={id}><button type="button" disabled={d.length <= LEAST} aria-label={`Sacar a ${c?.name ?? 'equipo borrado'}`} onClick={() => { setDivs(poner(divs, i, id)); setPor(-1); }}>{c && <Crest id={id} name={c.name} kit={c.kit} size={30} />}<span>{c?.name ?? 'Equipo borrado'}</span>{d.length > LEAST && <Cross />}</button></li>; })} />}
            {mueve && <Sheet wide title="Mover de división" onClose={() => setMueve(false)}><Reparto min={LEAST} max={Math.max(...cerca.map((x) => caben(cortes[x].fmt)))} groups={cerca.map((x) => ({ name: nombre(x), ids: divs[x] }))} club={own} hint="Tocá un club y después la división a la que va, u otro club para cambiarlos." onChange={(g) => { if (g.some((z, x) => z.ids.length > caben(cortes[cerca[x]].fmt))) return; setDivs(divs.map((z, x) => (cerca.includes(x) ? g[cerca.indexOf(x)].ids : z))); setPor(-1); }} /></Sheet>}
            {suma && <Sheet wide title={`${nombre(i)}: ${d.length} clubes`} onClose={() => setSuma(false)}><div className={n.sumar}><p className={s.note}>{`Entran de ${LEAST} a ${tope}. El que ya juega en otra de tus divisiones se pasa a esta.`}</p><TeamPicker sport={sport} gender={gender} own={taller.teams} skip="sel" value={d} onPick={(q) => { setDivs(poner(divs, i, q.id, tope)); setPor(-1); }} /></div></Sheet>}
        </section>;
    }
    return <section className={`${s.form} ${n.wide}`}>
        <header className={s.bar}><button type="button" className={s.back} onClick={back}>Volver</button><h2>{name.trim() || 'Mi liga'}</h2><Solapas label="Qué ver" value={ver} onChange={setVer} options={[{ id: 'liga', label: 'La liga' }, { id: 'divs', label: 'Divisiones' }]} /><button type="button" className={`${s.go} ${n.save}`} disabled={!!why} onClick={guardar}>{why ?? 'Guardar y elegir club'}</button></header>
        {ver === 'liga' ? <div className={e.dos}><div><label className={n.field}>Nombre de la liga<input value={name} maxLength={LARGO} onChange={(x) => setName(x.target.value.replace(/,/g, ''))} /></label>
                {guardadas.length > 0 && <Stepper label="Copiar el formato de" value={molde} onChange={copiar} options={[{ id: '', label: 'Ninguna' }, ...guardadas.map((q) => ({ id: q.id, label: base(q.name) }))]} />}
                <Stepper label="Divisiones" value={String(divs.length)} onChange={(v) => partir(pool, Number(v), Math.max(0, por))} options={Array.from({ length: Math.max(divs.length, Math.min(DIVISIONES, Math.floor(pool.length / LEAST))) }, (_, i) => ({ id: String(i + 1), label: String(i + 1) }))} />
                <Stepper label="Clubes en cada una" value={por < 0 && !pareja ? '-1' : String(Math.max(0, por))} onChange={(v) => { if (v !== '-1') partir(pool, divs.length, Number(v)); }} options={[...(por < 0 && !pareja ? [{ id: '-1', label: 'Distinta en cada una' }] : []), { id: '0', label: 'Parejo' }, ...Array.from({ length: POR_DIVISION - LEAST + 1 }, (_, i) => String(i + LEAST)).filter((x) => Number(x) <= pool.length).map((x) => ({ id: x, label: x }))]} />
                {divs.length > 1 && <Stepper label="Suben y bajan" value={todasIgual ? String(baja[0].swap) : '-1'} onChange={(v) => { if (v !== '-1') setCortes(cortes.map((x, i) => (i ? { ...x, swap: Number(v), ac: 0 } : x))); }} options={[...(todasIgual ? [] : [{ id: '-1', label: 'Distinto en cada una' }]), ...[0, 1, 2, 3, 4].map((x) => ({ id: String(x), label: x ? String(x) : 'Nadie' }))]} />}
                <div className={s.actions}><button type="button" className={s.alt} onClick={() => pasar(() => setStep('ligas'))}>Sumar ligas</button></div></div></div>
            : <Hojas alta que="divs" min={290} alto={52} className={e.divs} label="Las divisiones" head={<p className={s.note} style={{ margin: 0, flex: '1 1 260px' }}>Tocá una para cambiarla.{afuera > 0 && (afuera === 1 ? ' Queda 1 club afuera.' : ` Quedan ${afuera} clubes afuera.`)}</p>}
                items={divs.map((d, i) => { const g = calzar(cortes[i]?.fmt, d)?.conf?.of.length, po = cortes[i + 1]?.ac; return <li key={i}><button type="button" onClick={() => pasar(() => setOpen(i))}><strong>{nombre(i)}</strong><small>{d.length} clubes</small>{g ? <small>{`${g} grupos`}</small> : null}{po ? <small>{`${po} a play-out`}</small> : null}<span aria-hidden="true">{d.slice(0, 5).map((id) => { const c = own(id); return c && <Crest key={id} id={id} name={c.name} kit={c.kit} size={24} />; })}</span></button></li>; })} />}
    </section>;
}
/** Si una liga armada a mano se puede cambiar: mientras se juega, no. */
export const enJuego = (sport: Sport, id: string, taller: Taller) => systemOf(sport, id).map((q) => taller.busy(q.id)).find(Boolean);
