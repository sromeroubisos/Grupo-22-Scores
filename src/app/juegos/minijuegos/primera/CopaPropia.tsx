/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { zoneOf } from '@/features/primera/data/leagues';
import { CLUBS, findClub, type Club, type Gender, type Sport } from '@/features/primera/data/model';
import { completar, cruces, deCruces, sortear, sortearZonas, type Relleno } from '@/features/primera/season/copa';
import { LEAGUE_MAX, newLeague, problem, type League, type Metal, type Sorteo } from '@/features/primera/season/custom';
import { shapeFrom, type Form } from '@/features/primera/season/forma';
import type { Area } from '@/features/primera/season/formato';
import { Trophy } from './CupWon';
import FormatFields from './FormatFields';
import { Stepper } from './menu';
import { pasar } from './paso';
import { SEVEN_TIME, TeamPicker } from './QuickMatch';
import Reparto from './Reparto';
import type { Prefs } from './storage';
import { Crest, MatchPrefs, useBack } from './ui';
import s from './game.module.css';
import n from './start.module.css';

const seedNow = () => Math.floor(Math.random() * 2 ** 31);
export const METALES: { id: Metal; label: string }[] = [{ id: 'oro', label: 'Oro' }, { id: 'plata', label: 'Plata' }, { id: 'bronce', label: 'Bronce' }, { id: 'rojo', label: 'Rojo' }, { id: 'azul', label: 'Azul' }, { id: 'verde', label: 'Verde' }];
const RELLENO: { id: Relleno; label: string }[] = [{ id: 'nivel', label: 'De ese nivel' }, { id: 'zona', label: 'De la misma zona' }, { id: 'mejores', label: 'Los mejores' }, { id: 'azar', label: 'Al azar' }];
const SORTEO: { id: Sorteo; label: string }[] = [{ id: 'nivel', label: 'Por nivel' }, { id: 'azar', label: 'Al azar' }, { id: 'mano', label: 'A mano' }];
const HINT: Record<Sorteo, string> = { nivel: 'Los más fuertes quedan separados: no se cruzan al principio.', azar: 'Le puede tocar cualquiera a cualquiera. En cada edición se sortea otra vez.', mano: 'Tocá un equipo y después otro para cambiarlos de lugar.' };
const SIZES = [4, 6, 8, 10, 12, 16, 20, 24, 32];
/** El formato con el que arranca según cuántos son: grupos si alcanzan, y después los cruces. */
const firstForm = (teams: number): Form => ({ legs: teams < 6 ? 0 : 1, zones: teams >= 12 ? 4 : teams >= 6 ? 2 : 1, cross: 0, playoff: teams >= 16 ? 8 : 4, third: false, cups: 0, rule: 'hoy', tryPts: 5, seven: false });

type Tipo = 'grupos' | 'llave' | 'todos';
const TIPOS: { id: Tipo; label: string }[] = [{ id: 'grupos', label: 'Grupos y playoffs' }, { id: 'llave', label: 'Mata-mata' }, { id: 'todos', label: 'Todos contra todos' }];

/** Armar una copa: los equipos, el formato, el sorteo y el trofeo. */
export default function NewCopa({ sport, own, prefs, onCreate, onBack }: { sport: Sport; own: Club[]; prefs: Prefs; onCreate: (l: League) => void; onBack: () => void }) {
    const [name, setName] = useState('Mi copa'), [metal, setMetal] = useState<Metal>('oro'), [gender, setGender] = useState<Gender>(sport === 'hockey' ? 'f' : 'm'), [teams, setTeams] = useState<Club[]>([]), [humans, setHumans] = useState<string[]>([]);
    const [form, setForm] = useState<Form | null>(null), [draw, setDraw] = useState<Sorteo>('nivel'), [seed, setSeed] = useState(1), [zones, setZones] = useState<Area[] | null>(null), [order, setOrder] = useState<string[] | null>(null);
    const [p, setP] = useState(prefs), [step, setStep] = useState(0), [upto, setUpto] = useState(8), [how, setHow] = useState<Relleno>('nivel'), [carrera, setCarrera] = useState(false);
    const f = form ?? firstForm(teams.length), raw = teams.map((t) => t.id), level = (id: string) => teams.find((t) => t.id === id)?.level ?? 50, grouped = f.zones > 1 && (f.legs > 0 || f.cross !== 0), direct = !f.legs && !grouped;
    const ids = order ?? sortear(raw, draw, level, seed), areas = grouped ? zones ?? sortearZonas(raw, f.zones, draw, level, seed) : undefined, o = shapeFrom(sport, f, ids, level, undefined, areas);
    const why = problem({ name, teams: ids, legs: o.legs, playoff: o.playoff, shape: o.shape }), seconds = f.seven ? p.seven ?? 180 : p.seconds, few = teams.length < 4;
    /** Lo movido a mano vale mientras no cambien los equipos ni los grupos. */
    const redraw = () => { setZones(null); setOrder(null); };
    const shape = (q: Form) => { redraw(); if (draw === 'mano') setDraw('nivel'); setForm(q); }, kind: Tipo = direct ? 'llave' : grouped ? 'grupos' : 'todos', plain = { cross: 0, cups: 0, next: 0 } as const, base = firstForm(teams.length);
    const KIND: Record<Tipo, Partial<Form>> = { grupos: { ...plain, legs: 1, zones: base.zones, playoff: base.playoff }, llave: { ...plain, legs: 0, zones: 1 }, todos: { ...plain, legs: 1, zones: 1, playoff: 0 } };
    const back = () => pasar(() => setStep(step - 1), true), go = () => pasar(() => setStep(step + 1));
    useBack(step ? back : null);
    const put = (l: Club[]) => { redraw(); setTeams(l); setHumans((h) => (!teams.length && l.length ? [l[0].id] : h.filter((id) => l.some((t) => t.id === id)))); };
    const toggle = (c: Club) => { if (teams.some((t) => t.id === c.id)) put(teams.filter((t) => t.id !== c.id)); else if (teams.length < LEAGUE_MAX) put([...teams, c]); };
    const fill = () => put(completar(CLUBS[sport].filter((c) => c.gender === gender), teams, upto, how, zoneOf, seedNow()));
    const pickDraw = (v: Sorteo) => { if (v === 'mano') { setOrder(ids); setZones(areas ?? null); } else { redraw(); if (v === 'azar') setSeed(seedNow()); } setDraw(v); };
    const create = () => { const x = seedNow(); onCreate(newLeague({ id: `copa-${x.toString(36)}`, name: name.trim(), sport, gender, teams: ids, humans, ...o, difficulty: p.difficulty, seconds, copa: { metal, draw }, ...(carrera ? { carrera } : {}) }, x)); };
    const bar = (title: string) => <header className={s.bar}><button type="button" className={s.back} onClick={step ? back : onBack}>Volver</button><h2>{title}</h2></header>;
    const next = <button type="button" className={s.go} disabled={!!why && (step === 3 || why !== 'Falta el nombre')} onClick={step === 3 ? create : go}>{why && (step === 3 || why !== 'Falta el nombre') ? why : step === 3 ? 'Crear la copa' : 'Seguir'}</button>;
    if (!step) return <section className={s.quick}>
        {bar('Armar una copa: los equipos')}
        <div className={s.setup}>
            <Stepper label="Rama" value={gender} onChange={(g) => { setGender(g as Gender); setTeams([]); setHumans([]); redraw(); }} options={[{ id: 'f', label: 'Femenino' }, { id: 'm', label: 'Masculino' }]} />
            <div className={s.prefs}><Stepper label="Completar hasta" value={String(upto)} onChange={(v) => setUpto(Number(v))} options={SIZES.map((v) => ({ id: String(v), label: `${v} equipos` }))} />
                <Stepper label="Con quiénes" value={how} onChange={(v) => setHow(v as Relleno)} options={RELLENO} /></div>
            <div className={s.actions}><button type="button" className={s.alt} disabled={!teams.length || teams.length >= upto} onClick={fill}>{!teams.length ? 'Elegí el primero para completar' : teams.length >= upto ? 'Ya están todos' : 'Completar la lista'}</button>{teams.length > 0 && <button type="button" className={s.alt} onClick={() => put([])}>Vaciar</button>}</div>
            <div><h3>{teams.length} de {LEAGUE_MAX}</h3>{teams.length > 0 ? <ul className={s.chosen}>{teams.map((t) => <li key={t.id}><label><Crest id={t.id} name={t.name} kit={t.kit} size={26} />{t.name}</label><button type="button" aria-label={`Sacar a ${t.name}`} onClick={() => toggle(t)}>×</button></li>)}</ul> : <p className={s.note}>Tocá los equipos de la lista para sumarlos.</p>}</div>
        </div>
        <TeamPicker key={gender} sport={sport} gender={gender} own={own} value={raw} onPick={toggle} tall />
        <div className={s.dock}><button type="button" className={s.go} disabled={few} onClick={go}>{few ? 'Elegí al menos cuatro equipos' : 'Seguir'}</button></div>
    </section>;
    if (step === 1) return <section className={s.form}>
        {bar('Armar una copa: el formato')}
        <div className={s.stack}><div className={n.fields}><div className={n.sorteo}><Stepper label="Tipo de copa" value={kind} onChange={(v) => shape({ ...f, ...KIND[v as Tipo] })} options={teams.length < 6 ? TIPOS.slice(1) : TIPOS} /></div><FormatFields sport={sport} form={f} teams={teams.length} onChange={shape} /></div></div>
        <div className={s.dock}>{next}</div>
    </section>;
    if (step === 2) return <section className={s.form}>
        {bar('Armar una copa: el sorteo')}
        {(areas || direct) && <div className={n.sorteo}><Stepper label="Sorteo" value={draw} onChange={(v) => pickDraw(v as Sorteo)} options={SORTEO} />{draw === 'azar' && <button type="button" className={s.alt} onClick={() => setSeed(seedNow())}>Sortear otra vez</button>}</div>}
        {areas ? <Reparto groups={areas} club={(id) => findClub(sport, id, own)} hint={HINT[draw]} onChange={(z) => { setZones(z); setDraw('mano'); setOrder(ids); }} />
            : direct ? <Reparto min={2} max={2} groups={cruces(ids)} club={(id) => findClub(sport, id, own)} hint={HINT[draw]} onChange={(z) => { setOrder(deCruces(z)); setDraw('mano'); }} />
            : <p className={s.note}>Es un solo grupo: juegan todos contra todos.</p>}
        <div className={s.dock}>{next}</div>
    </section>;
    return <section className={s.quick}>
        {bar('Armar una copa: a jugar')}
        <div className={s.setup}>
            <div className={s.fields}><label>Nombre<input value={name} maxLength={32} onChange={(e) => setName(e.target.value)} /></label></div>
            <div className={n.trofeo}><Trophy kit={(teams.find((t) => t.id === humans[0]) ?? teams[0]).kit} metal={metal} size={64} /><Stepper label="El trofeo" value={metal} onChange={(v) => setMetal(v as Metal)} options={METALES} /></div>
            <MatchPrefs sport={sport} prefs={{ ...p, seconds }} onChange={(q) => setP(f.seven ? { ...q, seconds: p.seconds, seven: q.seconds } : q)} times={f.seven ? SEVEN_TIME : undefined} />
            <div className={n.figura}><Stepper label="Figura en el Modo carrera" value={carrera ? 'si' : 'no'} onChange={(v) => setCarrera(v === 'si')} options={[{ id: 'no', label: 'No' }, { id: 'si', label: 'Sí' }]} />{carrera && <p className={s.note}>{f.seven ? 'Se juega todas las temporadas y aparece en Torneos. Si está tu club, hay seven antes de cada fecha: deja algo de plata, y algún jugador puede preferirlo al quince.' : 'Se juega todas las temporadas y aparece en Torneos. Si está tu club, lo jugás al terminar el año.'}</p>}</div>
        </div>
        <div className={s.picker} data-tall><p className={s.note}>{humans.length ? 'Marcá los que manejás. El resto se simula.' : 'No manejás ninguno: la copa se simula entera.'}</p>
            <ul>{teams.map((t) => <li key={t.id}><button type="button" role="checkbox" aria-checked={humans.includes(t.id)} data-on={humans.includes(t.id) || undefined} onClick={() => setHumans(humans.includes(t.id) ? humans.filter((h) => h !== t.id) : [...humans, t.id])}><Crest id={t.id} name={t.name} kit={t.kit} size={34} /><span>{t.name}</span><b>{humans.includes(t.id) ? 'Vos' : ''}</b></button></li>)}</ul></div>
        <div className={s.dock}>{next}</div>
    </section>;
}
