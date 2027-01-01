/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { findClub, type Club, type Gender, type Sport } from '@/features/primera/data/model';
import { clubIn, LEAGUE_MAX, reformat, restarts, type LeagueFormat, type Metal, newLeague, nextGame, problem, type League } from '@/features/primera/season/custom';
import type { Area } from '@/features/primera/season/formato';
import { formOf, shapeFrom, type Form } from '@/features/primera/season/forma';
import { useBorrar } from './Borrar';
import { ediciones } from './Ediciones';
import FormatFields from './FormatFields';
import { METALES } from './CopaPropia';
import LeagueView from './LeagueView';
import { pasar } from './paso';
import { Arrow, Confirm, Sheet, Stepper } from './menu';
import { SEVEN_TIME, TeamPicker } from './QuickMatch';
import Reparto from './Reparto';
import type { Prefs } from './storage';
import { Crest, MatchPrefs, useBack } from './ui';
import s from './game.module.css';
import n from './start.module.css';

export default function LeagueMode({ sport, leagues, own, prefs, onChange, onBack }: { sport: Sport; leagues: League[]; own: Club[]; prefs: Prefs; onChange: (l: League[]) => void; onBack: () => void }) {
    const [open, setOpen] = useState<string | null>(null), [creating, setCreating] = useState(false), [sorting, setSorting] = useState(false);
    // Los torneos de época y las copas tienen su propia lista.
    const list = leagues.filter((q) => !q.shape?.old && !q.copa), l = list.find((q) => q.id === open);
    const shut = () => pasar(() => { setCreating(false); setOpen(null); }, true);
    useBack(creating || l ? shut : null);
    const [bin, ask] = useBorrar();
    if (creating) return <NewLeague sport={sport} own={own} prefs={prefs} onBack={shut} onCreate={(q) => pasar(() => { onChange([q, ...leagues]); setCreating(false); setOpen(q.id); })} />;
    if (l) return <LeagueView l={l} own={own} onBack={shut} onChange={(q) => onChange(leagues.map((x) => (x.id === q.id ? q : x)))} onDelete={() => { onChange(leagues.filter((x) => x.id !== l.id)); setOpen(null); }} {...ediciones(l, own, (q) => onChange(leagues.map((x) => (x.id === q.id ? q : x))))} edit={<EditLeague l={l} own={own} onChange={(q) => onChange(leagues.map((x) => (x.id === q.id ? q : x)))} />} />;
    /** Sube o baja una liga en la lista, sin tocar las de época. */
    const shift = (i: number, by: number) => { const a = leagues.indexOf(list[i]), b = leagues.indexOf(list[i + by]), o = leagues.slice(); [o[a], o[b]] = [o[b], o[a]]; onChange(o); };
    return <section className={s.form}>
        <header className={s.bar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>Ligas propias</h2></header>
        {list.length > 0 ? <><ul className={s.saves} data-sort={sorting || undefined}>{list.map((q, i) => { const g = nextGame(q); return <li key={q.id}><button type="button" onClick={() => pasar(() => setOpen(q.id))}><strong>{q.name}</strong><small>{q.teams.length} equipos · {q.champion ? `Campeón: ${clubIn(q, q.champion, own)?.name ?? '-'}` : g?.label}</small></button>{!sorting && bin(q.name, () => onChange(leagues.filter((x) => x.id !== q.id)))}{sorting && <span className={n.order}><button type="button" disabled={!i} aria-label={`Subir ${q.name}`} onClick={() => shift(i, -1)}><Arrow back /></button><button type="button" disabled={i === list.length - 1} aria-label={`Bajar ${q.name}`} onClick={() => shift(i, 1)}><Arrow /></button></span>}</li>; })}</ul>{ask}</>
            : <p className={s.lead}>Elegí de cuatro a {LEAGUE_MAX} equipos, el formato y cuáles manejás. Pueden ser varios, para jugar con amigos por turnos.</p>}
        <div className={s.actions}><button type="button" className={s.go} onClick={() => pasar(() => setCreating(true))}>Crear una liga</button>{list.length > 1 && <button type="button" className={s.alt} aria-pressed={sorting} onClick={() => setSorting(!sorting)}>{sorting ? 'Listo' : 'Cambiar el orden'}</button>}</div>
    </section>;
}

/** La semilla de una liga nueva: el único azar que no sale del motor. */
const freshSeed = () => Math.floor(Math.random() * 2 ** 31);

const FIRST: Form = { legs: 1, zones: 1, cross: 0, playoff: 4, third: false, cups: 0, rule: 'hoy', tryPts: 5, seven: false };
function NewLeague({ sport, own, prefs, onCreate, onBack }: { sport: Sport; own: Club[]; prefs: Prefs; onCreate: (l: League) => void; onBack: () => void }) {
    const [name, setName] = useState('Mi liga'), [gender, setGender] = useState<Gender>(sport === 'hockey' ? 'f' : 'm'), [teams, setTeams] = useState<Club[]>([]), [humans, setHumans] = useState<string[]>([]);
    const [f, setF] = useState(FIRST), [areas, setAreas] = useState<Area[] | undefined>(), [p, setP] = useState(prefs), [step, setStep] = useState(0), [carrera, setCarrera] = useState(false);
    const ids = teams.map((t) => t.id), level = (id: string) => teams.find((t) => t.id === id)?.level ?? 50, o = shapeFrom(sport, f, ids, level, undefined, areas), zones = o.shape?.zones, why = problem({ name, teams: ids, legs: o.legs, playoff: o.playoff, shape: o.shape });
    const last = zones ? 3 : 2, back = () => pasar(() => setStep(step - 1), true);
    useBack(step ? back : null);
    const toggle = (c: Club) => { setAreas(undefined); if (ids.includes(c.id)) { setTeams(teams.filter((t) => t.id !== c.id)); setHumans(humans.filter((h) => h !== c.id)); } else if (teams.length < LEAGUE_MAX) { setTeams([...teams, c]); if (!teams.length) setHumans([c.id]); } };
    const seconds = f.seven ? p.seven ?? 180 : p.seconds;
    const create = () => { const seed = freshSeed(); onCreate(newLeague({ id: `liga-${seed.toString(36)}`, name: name.trim(), sport, gender, teams: ids, humans, ...o, difficulty: p.difficulty, seconds, ...(carrera ? { carrera } : {}) }, seed)); };
    const few = teams.length < 4, next = <button type="button" className={s.go} disabled={!!why} onClick={() => (step === last ? create() : pasar(() => setStep(step + 1)))}>{why ?? (step === last ? 'Crear la liga' : 'Seguir')}</button>;
    if (!step) return <section className={s.quick}>
        <header className={s.bar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>Crear una liga: los equipos</h2></header>
        <div className={s.setup}>
            <Stepper label="Rama" value={gender} onChange={(g) => { setGender(g as Gender); setTeams([]); setHumans([]); }} options={[{ id: 'f', label: 'Femenino' }, { id: 'm', label: 'Masculino' }]} />
            <div><h3>{teams.length} de {LEAGUE_MAX}</h3>{teams.length > 0 ? <ul className={s.chosen}>{teams.map((t) => <li key={t.id}><label><Crest id={t.id} name={t.name} kit={t.kit} size={26} />{t.name}</label><button type="button" aria-label={`Sacar a ${t.name}`} onClick={() => toggle(t)}>×</button></li>)}</ul> : <p className={s.note}>Tocá los equipos de la lista para sumarlos.</p>}</div>
        </div>
        <TeamPicker key={gender} sport={sport} gender={gender} own={own} value={ids} onPick={toggle} tall />
        <div className={s.dock}><button type="button" className={s.go} disabled={few} onClick={() => pasar(() => setStep(1))}>{few ? 'Elegí al menos cuatro equipos' : 'Seguir'}</button></div>
    </section>;
    if (step === 1) return <section className={s.form}>
        <header className={s.bar}><button type="button" className={s.back} onClick={back}>Volver</button><h2>Crear una liga: el formato</h2></header>
        <div className={s.stack}><div className={n.fields}><FormatFields sport={sport} form={f} teams={teams.length} onChange={(q) => { if (q.zones !== f.zones) setAreas(undefined); setF(q); }} /></div></div>
        <div className={s.dock}>{next}</div>
    </section>;
    if (step === 2 && zones) return <section className={s.form}>
        <header className={s.bar}><button type="button" className={s.back} onClick={back}>Volver</button><h2>Crear una liga: las zonas</h2></header>
        <Reparto groups={zones} club={(id) => findClub(sport, id, own)} onChange={setAreas} hint="Se repartieron por nivel. Tocá un equipo para moverlo de zona." />
        <div className={s.dock}>{next}</div>
    </section>;
    return <section className={s.quick}>
        <header className={s.bar}><button type="button" className={s.back} onClick={back}>Volver</button><h2>Crear una liga: a jugar</h2></header>
        <div className={s.setup}>
            <div className={s.fields}><label>Nombre<input value={name} maxLength={32} onChange={(e) => setName(e.target.value)} /></label></div>
            <MatchPrefs sport={sport} prefs={{ ...p, seconds }} onChange={(q) => setP(f.seven ? { ...q, seconds: p.seconds, seven: q.seconds } : q)} times={f.seven ? SEVEN_TIME : undefined} />
            <div className={n.figura}><Stepper label="Figura en el Modo carrera" value={carrera ? 'si' : 'no'} onChange={(v) => setCarrera(v === 'si')} options={[{ id: 'no', label: 'No' }, { id: 'si', label: 'Sí' }]} />{carrera && <p className={s.note}>{f.seven ? 'Se juega todas las temporadas y aparece en Torneos. Si está tu club, hay seven antes de cada fecha: deja algo de plata, y algún jugador puede preferirlo al quince.' : 'Se juega todas las temporadas y aparece en Torneos. Si está tu club, lo jugás al terminar el año.'}</p>}</div>
        </div>
        <div className={s.picker} data-tall><p className={s.note}>{humans.length ? 'Marcá los que manejás. El resto se simula.' : 'No manejás ninguno: la liga se simula entera.'}</p>
            <ul>{teams.map((t) => <li key={t.id}><button type="button" role="checkbox" aria-checked={humans.includes(t.id)} aria-pressed={undefined} data-on={humans.includes(t.id) || undefined} onClick={() => setHumans(humans.includes(t.id) ? humans.filter((h) => h !== t.id) : [...humans, t.id])}><Crest id={t.id} name={t.name} kit={t.kit} size={34} /><span>{t.name}</span><b>{humans.includes(t.id) ? 'Vos' : ''}</b></button></li>)}</ul></div>
        <div className={s.dock}>{next}</div>
    </section>;
}

type Draft = Pick<LeagueFormat, 'teams' | 'humans'> & { form: Form; zones?: Area[] };
/** Cambiar una liga ya creada: el formato, las zonas, los equipos y cuáles manejás. */
export function EditLeague({ l, own, onChange }: { l: League; own: Club[]; onChange: (l: League) => void }) {
    const take = (q: League): Draft => ({ teams: q.teams, humans: q.humans, form: formOf(q.sport, q), zones: q.shape?.zones }), was: LeagueFormat = { teams: l.teams, humans: l.humans, legs: l.legs, playoff: l.playoff, ...(l.shape ? { shape: l.shape } : {}) };
    const [q, setQ] = useState(() => take(l)), [name, setName] = useState(l.name), [metal, setMetal] = useState(l.copa?.metal), look = name.trim() !== l.name || metal !== l.copa?.metal, [sure, setSure] = useState(false), [adding, setAdding] = useState(false), [said, setSaid] = useState(''), club = (id: string) => clubIn(l, id, own);
    const touched = JSON.stringify(q) !== JSON.stringify(take(l)), f: LeagueFormat = touched ? { teams: q.teams, humans: q.humans, ...shapeFrom(l.sport, q.form, q.teams, (id) => l.shape?.lv?.[id] ?? club(id)?.level ?? 50, { ...l.shape, zones: q.zones }, undefined, l) } : was;
    const why = problem({ name, teams: f.teams, legs: f.legs, playoff: f.playoff, shape: f.shape }), again = restarts(l, f), played = l.results.length + l.ko.reduce((a, k) => a + k.results.length, 0) > 0;
    const put = (p: Partial<Draft>) => { setQ({ ...q, ...p }); setSaid(''); }, flip = (id: string) => (q.teams.includes(id) ? put({ teams: q.teams.filter((t) => t !== id), humans: q.humans.filter((t) => t !== id) }) : q.teams.length < LEAGUE_MAX && put({ teams: [...q.teams, id] }));
    const save = () => { const o = { ...(touched ? reformat(l, f, freshSeed()) : l), name: name.trim(), ...(l.copa && metal ? { copa: { ...l.copa, metal } } : {}) }; setSure(false); onChange(o); setQ(take(o)); setSaid(touched && again ? 'Listo. Arranca de nuevo con el formato nuevo.' : 'Listo. Sigue como iba.'); };
    return <><div className={s.cols}>
        <div className={s.stack}><div className={s.fields}><label>Nombre<input value={name} maxLength={32} onChange={(e) => { setName(e.target.value); setSaid(''); }} /></label></div>{l.copa && metal && <Stepper label="El trofeo" value={metal} onChange={(v) => { setMetal(v as Metal); setSaid(''); }} options={METALES} />}<div className={n.fields}><h3>Formato</h3><FormatFields sport={l.sport} form={q.form} teams={q.teams.length} onChange={(form) => put({ form, ...(form.zones !== q.form.zones ? { zones: undefined } : {}) })} /></div>
            <p className={s.note} role="status">{said || (touched && again && played ? 'Con ese cambio arranca de cero: se borran la tabla y los resultados.' : touched && played ? 'Ese cambio no borra nada.' : 'Podés cambiar el formato y los equipos cuando quieras.')}</p>
            <div className={s.actions}><button type="button" className={s.go} disabled={(!touched && !look) || !!why} onClick={() => (touched && again && played ? setSure(true) : save())}>{why ?? (touched || look ? 'Guardar los cambios' : 'Sin cambios')}</button>{(touched || look) && <button type="button" className={s.alt} onClick={() => { setQ(take(l)); setName(l.name); setMetal(l.copa?.metal); setSaid(''); }}>Deshacer</button>}</div></div>
        <div><h3>Equipos: {q.teams.length}</h3><p className={s.note}>Marcá los que manejás. La cruz los saca.</p><ul className={s.chosen}>{[...q.teams.filter((id) => l.humans.includes(id)), ...q.teams.filter((id) => !l.humans.includes(id))].map((id) => { const t = club(id); return <li key={id}><label><input type="checkbox" checked={q.humans.includes(id)} onChange={() => put({ humans: q.humans.includes(id) ? q.humans.filter((h) => h !== id) : [...q.humans, id] })} />{t && <Crest id={id} name={t.name} kit={t.kit} size={26} />}{t?.name ?? 'Equipo borrado'}</label><button type="button" aria-label={`Sacar a ${t?.name ?? 'equipo borrado'}`} onClick={() => flip(id)}>×</button></li>; })}</ul>
            <div className={s.actions}><button type="button" className={s.alt} disabled={q.teams.length >= LEAGUE_MAX} onClick={() => setAdding(true)}>{q.teams.length >= LEAGUE_MAX ? `Hasta ${LEAGUE_MAX} equipos` : 'Sumar equipos'}</button></div></div>
        </div>
        {f.shape?.zones && <div className={n.apart}><h3>Zonas</h3><Reparto groups={f.shape.zones} club={club} onChange={(zones) => put({ zones })} /></div>}
        {adding && <Sheet wide title="Sumar equipos" onClose={() => setAdding(false)}><TeamPicker sport={l.sport} gender={l.gender} own={own} value={q.teams} onPick={(t) => flip(t.id)} /></Sheet>}
        {sure && <Confirm danger title="Arranca de cero" text="Se borran la tabla y los resultados. No se puede deshacer." yes="Empezar con el formato nuevo" onYes={save} onClose={() => setSure(false)} />}
    </>;
}
