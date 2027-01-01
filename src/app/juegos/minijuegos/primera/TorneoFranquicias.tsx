/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useMemo, useState } from 'react';
import { isOwn, LEAGUES, LEAST, leagueById, systemOf, torneoDe, type OwnDivision } from '@/features/primera/data/leagues';
import { findClub, type Club } from '@/features/primera/data/model';
import { armarTorneo, crearVarias, enDivisiones, ocupadosDe } from '@/features/primera/season/franquicias';
import { comoEstaba, DIVISIONES, MAX_PROPIAS, nombreDe, parteDe, tuyas, type Corte } from '@/features/primera/season/mi-liga';
import { PAST } from '@/features/primera/data/past';
import { VINTAGE_TEAMS } from '@/features/primera/data/vintage-teams';
import { zonasDe, zoneById } from '@/features/primera/season/plantel';
import { esUnionXV } from '@/features/primera/season/uniones-sra';
import { NewTeam } from './Desarrollo';
import type { Taller } from './DivisionEditor';
import { tourOf } from './franquicias';
import LugarSheet, { LugarBtn } from './Lugar';
import { Solapas } from './Medida';
import { Sheet, Stepper } from './menu';
import { Hojas } from './paginas';
import { pasar } from './paso';
import { norm, TeamPicker } from './QuickMatch';
import Reparto from './Reparto';
import { Crest, useBack } from './ui';
import { UnionesSheet } from './Uniones';
import s from './game.module.css';
import n from './start.module.css';
import e from './miliga.module.css';

const LARGO = 22, code = () => Math.floor(Math.random() * 2 ** 31).toString(36), base = (name: string) => name.split(', ')[0].slice(0, LARGO);
/** De a cuántas se crean: tocando una flecha no hay que llegar de a una. */
const TANDAS = [1, 2, 3, 4, 6, 8, 10, 12, 16, 20, 30, 40];
/** Si lo nuevo entra en lo que queda libre para guardar. */
const hayLugar = (l: Club[]) => { const k = 'g22-primera-lugar'; try { localStorage.setItem(k, JSON.stringify(l)); return true; } catch { return false; } finally { try { localStorage.removeItem(k); } catch { /* Sin acceso: se juega en memoria. */ } } };
/** Los que ya no juegan: franquicias de otras épocas y equipos históricos. */
const VIEJOS = [...Object.values(PAST), VINTAGE_TEAMS].flatMap((l) => Object.keys(l)).filter((id, i, l) => l.indexOf(id) === i), viejosIds = new Set(VIEJOS);
const numeros = (de: number, a: number) => Array.from({ length: Math.max(1, a - de + 1) }, (_, i) => ({ id: String(i + de), label: String(i + de) }));

/** Un torneo de franquicias a medida: las que se crean, todas las que se quieran, y en cuántas divisiones se reparten. Queda en Mis formatos. */
export default function TorneoFranquicias({ torneo, de, taller, onDone, onBack }: { /** El torneo del juego del que sale. */ torneo: string; /** Uno ya guardado, para cambiarlo. */ de?: string; taller: Taller; /** Guardado: devuelve su primera división. */ onDone: (id: string) => void; onBack: () => void }) {
    const tour = tourOf(torneo)!, siempre = leagueById('rugby', torneo)!.clubs, guardadas = tuyas(LEAGUES.rugby, 'm').filter((q) => q.id !== de);
    const [was] = useState<OwnDivision[]>(() => (de ? systemOf('rugby', de).flatMap((q) => taller.divisions.find((d) => d.id === q.id) ?? []) : []));
    const [ver, setVer] = useState('fran'), [name, setName] = useState(() => { if (was.length) return base(was[0].name); const hay = guardadas.map((q) => norm(base(q.name))); const q = 'Mi torneo'; let k = 1; while (hay.includes(norm(k > 1 ? `${q} ${k}` : q))) k++; return k > 1 ? `${q} ${k}` : q; });
    const [divs, setDivs] = useState<string[][]>(() => (was.length ? was.map((d) => d.clubs) : [siempre.slice()])), [swap, setSwap] = useState(was[1] ? String(was[1].swap) : '1');
    const [crea, setCrea] = useState(false), [land, setLand] = useState(tour.lands[0].id), [zona, setZona] = useState(''), [cuantas, setCuantas] = useState('1'), [va, setVa] = useState(false), [mal, setMal] = useState(''), [donde, setDonde] = useState(false), [suma, setSuma] = useState(false), [unis, setUnis] = useState(false), [team, setTeam] = useState<Club | null>(null), [toca, setToca] = useState<string | null>(null), [mueve, setMueve] = useState<number | null>(null);
    const mias = taller.teams.filter((q) => q.gender === 'm'), own = (id: string) => mias.find((q) => q.id === id) ?? findClub('rugby', id) ?? undefined, todos = divs.flat(), dentro = new Set(todos), viejas = siempre.some((id) => dentro.has(id));
    const zonas = useMemo(() => zonasDe(land), [land]), k = Number(cuantas), region = zonas.some((z) => z.id === zona) ? zona : zonas.length > 1 && k > 1 ? '' : zonas[0].id;
    const historicos = useMemo(() => VIEJOS.flatMap((id) => findClub('rugby', id) ?? []), []);
    useBack(crea || suma || unis || toca || mueve !== null || team ? null : onBack);
    /** Reparte de nuevo, los más fuertes arriba. */
    const partir = (ids: string[], cuantasDivs = divs.length) => setDivs(enDivisiones(ids, cuantasDivs));
    /** El que llega va a la última. Si son muchos para una sola, se reparten todos de nuevo en las que hagan falta. */
    const entra = (ids: string[]) => (divs[divs.length - 1].length + ids.length > 14 ? partir([...new Set([...todos, ...ids])], Math.max(divs.length, Math.ceil((todos.length + ids.length) / 10))) : setDivs((d) => d.map((x, i) => (i === d.length - 1 ? [...x, ...ids.filter((id) => !d.flat().includes(id))] : x))));
    const saca = (id: string) => { const d = divs.map((x) => x.filter((q) => q !== id)); if (d.some((x) => x.length < LEAST)) partir(todos.filter((q) => q !== id)); else setDivs(d); };
    const crear = () => {
        if (va) return; setMal(''); setVa(true);
        // La primera vez se arman los planteles de todas las regiones: primero se pinta el aviso.
        setTimeout(() => {
            const l = crearVarias({ seed: code(), torneo, zonas: region ? [region] : zonas.filter((z) => !z.de).map((z) => z.id), cuantas: k, ocupados: ocupadosDe(torneo, [...mias.map((q) => q.id), ...todos.filter(esUnionXV)]), nombres: [...mias.map((q) => q.name), ...siempre.map((id) => own(id)?.name ?? '')], ...(tour.casa.includes(land) ? { sugeridos: tour.names } : {}) });
            setVa(false); if (!hayLugar(l)) { setMal('No entran más en este dispositivo. Probá con menos o borrá alguna.'); return; }
            setCrea(false); setCuantas('1');
            if (l.length === 1) { pasar(() => setTeam(l[0])); return; }
            taller.put({ teams: [...taller.teams, ...l] }); entra(l.map((q) => q.id));
        }, 60);
    };
    const mio = new Set(mias.map((q) => q.id)), lista = [...mias, ...todos.filter((id) => !mio.has(id)).flatMap((id) => own(id) ?? [])];
    const quedan = taller.divisions.filter((d) => !was.some((w) => w.id === d.id));
    const why = !name.trim() ? 'Falta el nombre' : guardadas.some((q) => norm(base(q.name)) === norm(name.trim())) ? 'Ya hay una liga con ese nombre' : todos.length < LEAST ? `Hacen falta ${LEAST} equipos` : divs.some((d) => d.length > 30) ? 'Hacé más divisiones' : quedan.filter((d) => isOwn(d.id)).length + divs.length > MAX_PROPIAS ? `Entran hasta ${MAX_PROPIAS} divisiones guardadas` : null;
    const guardar = () => {
        const viejo = /^mia-(\w+)-0$/.exec(was[0]?.id ?? '')?.[1], cada = divs.map((_, i): Corte => ({ swap: i ? Number(swap) : 0, ac: was[i]?.ac ?? 0, ...(was[i]?.fmt ? { fmt: was[i].fmt } : {}) }));
        const nuevas = comoEstaba(armarTorneo({ torneo: torneoDe(torneo), name: name.trim(), divs, code: viejo ?? code(), cada }), was);
        taller.put({ divisions: [...quedan, ...nuevas] }); onDone(nuevas[0].id);
    };
    if (team) return <NewTeam sport="rugby" club={team} taller={taller} onDone={(id) => pasar(() => { if (id && !dentro.has(id)) entra([id]); setTeam(null); }, true)} />;
    const nombre = (i: number) => (divs.length === was.length && parteDe(was[i].name)) || (divs.length > 1 ? nombreDe(i) : 'Todos'), t = toca ? own(toca) : undefined, juega = toca ? taller.busy(toca) : undefined;
    return <section className={`${s.form} ${n.wide}`}>
        <header className={s.bar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>{tour.label}</h2><Solapas label="Qué ver" value={ver} onChange={setVer} options={[{ id: 'fran', label: 'Franquicias' }, { id: 'divs', label: 'Divisiones' }]} /><button type="button" className={`${s.go} ${n.save}`} disabled={!!why} onClick={guardar}>{why ?? 'Guardar'}</button></header>
        {ver === 'fran' ? <Hojas alta que="fran" min={230} alto={60} className={n.teams} label="Tus franquicias" head={<><h3>{`Equipos: ${todos.length}`}</h3><button type="button" className={s.alt} onClick={() => setCrea(true)}>Crear</button><button type="button" className={s.alt} onClick={() => setSuma(true)}>Sumar</button>{torneoDe(torneo) === 'sra' && <button type="button" className={s.alt} onClick={() => setUnis(true)}>Uniones</button>}<button type="button" className={s.alt} disabled={viejas && todos.filter((id) => !siempre.includes(id)).length < LEAST} onClick={() => (viejas ? partir(todos.filter((id) => !siempre.includes(id))) : partir([...todos, ...siempre]))}>{viejas ? 'Sin los de siempre' : 'Con los de siempre'}</button></>}
            items={lista.length ? lista.sort((a, b) => Number(dentro.has(b.id)) - Number(dentro.has(a.id)) || b.level - a.level).map((q) => <li key={q.id}><button type="button" aria-pressed={dentro.has(q.id)} onClick={() => setToca(q.id)}><Crest id={q.id} name={q.name} kit={q.kit} size={32} /><span><span translate="no">{q.name}</span><small>{dentro.has(q.id) ? (q.zona && zoneById(q.zona)?.label) || (q.group === 'propio' ? 'Creado' : viejosIds.has(q.id) ? 'Histórico' : siempre.includes(q.id) ? 'De siempre' : 'Sumado') : 'No entra'}</small></span><b>{q.level}</b></button></li>) : [<li key="nada"><p className={s.note}>Todavía no hay equipos.</p></li>]} />
            : <div className={e.pisos}><div className={e.tres}><label className={n.field}>Nombre del torneo<input value={name} maxLength={LARGO} onChange={(x) => setName(x.target.value.replace(/,/g, ''))} /></label>
                <Stepper label="Divisiones" value={String(divs.length)} onChange={(v) => partir(todos, Number(v))} options={numeros(1, Math.max(divs.length, Math.min(DIVISIONES, Math.floor(todos.length / LEAST))))} />
                {divs.length > 1 && <Stepper label="Suben y bajan" value={swap} onChange={setSwap} options={[0, 1, 2, 3].map((x) => ({ id: String(x), label: x ? String(x) : 'Nadie' }))} />}</div>
                <Hojas alta que="divs" min={290} alto={52} className={e.divs} label="Las divisiones" items={divs.map((d, i) => <li key={i}><button type="button" disabled={divs.length < 2} onClick={() => setMueve(Math.min(i, divs.length - 2))}><strong>{nombre(i)}</strong><small>{`${d.length} equipos`}</small><span aria-hidden="true">{d.slice(0, 6).map((id) => { const c = own(id); return c && <Crest key={id} id={id} name={c.name} kit={c.kit} size={24} />; })}</span></button></li>)} /></div>}
        {suma && <Sheet wide title="Sumar clubes" onClose={() => setSuma(false)}><div className={n.sumar}><p className={s.note}>De cualquier país, con el nivel que tienen. Tocalos para que entren o salgan.</p><TeamPicker sport="rugby" gender="m" own={historicos} among={VIEJOS} rotulo="Históricos" skip="sel" value={todos} onPick={(q) => { if (!dentro.has(q.id)) entra([q.id]); else if (todos.length > LEAST) saca(q.id); }} /></div></Sheet>}
        {unis && <UnionesSheet value={todos} onPick={(id) => { if (!dentro.has(id)) entra([id]); else if (todos.length > LEAST) saca(id); }} onTodas={(ids, entran) => { if (entran) entra(ids); else { const q = todos.filter((id) => !ids.includes(id)); if (q.length >= LEAST) partir(q); } }} onClose={() => setUnis(false)} />}
        {donde && <LugarSheet lands={tour.lands} casa={tour.casa} varias={k > 1} onPick={(l, z) => { setLand(l); setZona(z); setDonde(false); }} onClose={() => setDonde(false)} />}
        {crea && !donde && <Sheet title="Crear franquicias" onClose={() => { if (!va) setCrea(false); }}>
            <div className={e.dos}><div><LugarBtn land={land} zona={region} lands={tour.lands} onOpen={() => setDonde(true)} />
            <Stepper label="Cuántas" value={cuantas} onChange={setCuantas} options={TANDAS.map((x) => ({ id: String(x), label: String(x) }))} />
            <p className={s.note}>{k > 1 ? 'Salen con nombre, camiseta y plantel. Después las cambiás de a una.' : 'Los jugadores salen de los clubes de esa región que no estén en otra franquicia.'}</p></div></div>
            {mal && <p role="alert" className={s.note}>{mal}</p>}<div className={s.actions} style={{ marginTop: 14 }}><button type="button" className={s.go} disabled={va} onClick={crear}>{va ? 'Armando los planteles' : k > 1 ? `Crear ${k} franquicias` : 'Seguir: nombre y camiseta'}</button></div></Sheet>}
        {t && <Sheet title={t.name} onClose={() => setToca(null)}><p className={s.note}>{t.zona ? `${zoneById(t.zona)?.label ?? ''}, valoración ${t.level}` : `Valoración ${t.level}`}</p>
            <div className={s.actions}>{mio.has(t.id) && <button type="button" className={s.go} onClick={() => pasar(() => { setTeam(t); setToca(null); })}>Editar</button>}
                <button type="button" className={s.alt} disabled={dentro.has(t.id) ? todos.length <= LEAST : false} onClick={() => { if (dentro.has(t.id)) saca(t.id); else entra([t.id]); setToca(null); }}>{dentro.has(t.id) ? 'Sacar del torneo' : 'Que entre al torneo'}</button>
                {mio.has(t.id) && !juega && todos.length > LEAST && <button type="button" className={s.erase} onClick={() => { if (dentro.has(t.id)) saca(t.id); taller.put({ teams: taller.teams.filter((q) => q.id !== t.id) }); setToca(null); }}>Borrar para siempre</button>}</div>
            {mio.has(t.id) && juega && <p className={s.note}>{`No se puede borrar: juega en ${juega}.`}</p>}</Sheet>}
        {mueve !== null && divs[mueve + 1] && <Sheet wide title="Mover de división" onClose={() => setMueve(null)}><Reparto min={LEAST} max={30} groups={[mueve, mueve + 1].map((x) => ({ name: nombre(x), ids: divs[x] }))} club={own} hint="Tocá un equipo y después la división a la que va, u otro equipo para cambiarlos." onChange={(g) => setDivs(divs.map((z, x) => (x === mueve ? g[0].ids : x === mueve + 1 ? g[1].ids : z)))} /></Sheet>}
    </section>;
}
