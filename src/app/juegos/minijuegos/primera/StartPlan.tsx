/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { MODALIDADES } from '@/features/primera/data/model';
import { modalidadDe } from '@/features/primera/data/modalidad';
import { useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { emblemOf } from '@/features/primera/data/emblems';
import { crosses, leagueById, torneoDe, ONE_ROUND } from '@/features/primera/data/leagues';
import { esSemi, ligaConContrato } from '@/features/primera/data/profesional';
import { findClub, type Gender, type Kit, type Sport } from '@/features/primera/data/model';
import { eraName, ERAS, eraOf, hasPast, oldOf, type Conf, type Era } from '@/features/primera/data/eras';
import { cuts, maxCut } from '@/features/primera/data/past';
import { plansFor, type Plan } from '@/features/primera/season/caminos';
import type { Path } from '@/features/primera/season/clubcups';
import { DRAFT_LEAGUES, DRAFT_ROUNDS } from '@/features/primera/season/draft';
import { EmblemMark } from './emblem';
import { cutOf, teamsIn, usual, type Format } from './Format';
import type { Exigencia } from '@/features/primera/season/jefatura';
import { Datos } from './Jefatura';
import { Solapas } from './Medida';
import { Stepper } from './menu';
import { Crest, useBack } from './ui';
import s from './game.module.css';
import n from './start.module.css';

/** Lo que se eligió en la segunda etapa. */
export interface Setup { short: boolean; /** Quién dirige y cuánto le exigen. */ dt: { name: string; modo: Exigencia }; past?: string[]; cut?: number; /** El formato de otra época. */ era?: string; path?: Path; draft: boolean; /** Si el club es amateur o profesional; sin eso, como en la realidad. */ pago?: 'am' | 'pro'; /** Con cuántos se juega. */ modalidad?: string }
export const PAGO = [{ id: '', label: 'Como en la realidad' }, { id: 'am', label: 'Amateur' }, { id: 'pro', label: 'Profesional' }];
export const at = (i: number) => ({ '--i': i }) as CSSProperties;

/** Las maneras de jugar, explicadas. Se elige una. */
export function Plans({ sport, plans, value, onChange }: { sport: Sport; plans: Plan[]; value: Path | undefined; onChange: (p: Path | undefined) => void }) {
    const press = (e: KeyboardEvent<HTMLUListElement>) => {
        const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!by) return;
        e.preventDefault(); const i = (plans.findIndex((q) => q.path === value) + by + plans.length) % plans.length; onChange(plans[i].path); e.currentTarget.querySelectorAll('button')[i]?.focus();
    };
    return <ul className={n.plans} role="radiogroup" aria-label="Cómo se juega" onKeyDown={press}>{plans.map((q, i) => <li key={q.title} role="none" style={at(i)}><button type="button" role="radio" aria-checked={q.path === value} tabIndex={q.path === value ? 0 : -1} onClick={() => onChange(q.path)}>
        <strong>{q.title}{(q.real || q.cups.length > 0) && <em data-real={q.real || undefined}>{q.real ? 'Como en la realidad' : 'Con copas inventadas'}</em>}</strong><p>{q.text}</p>
        {q.cups.length > 0 && <span className={n.cups}>{q.cups.map((t) => <span key={t}><EmblemMark emblem={emblemOf({ sport, name: t })} size={28} />{t}</span>)}</span>}
    </button></li>)}</ul>;
}
export const cutText = (cut: number) => (cut > 8 ? `Clasifican ${cut}, con octavos, cuartos, semifinal y final.` : cut === 8 ? 'Cuartos de final, semifinal y final.' : cut === 6 ? 'Los dos primeros van directo a la semifinal. Del tercero al sexto juegan cuartos de final.' : cut === 4 ? 'Semifinal y final.' : cut === 2 ? 'Los dos primeros juegan la final.' : 'Sin playoffs: es campeón el primero de la tabla.');

/** Cómo se juega con conferencias, en una frase. */
export function confText(q: Pick<Conf, 'cross' | 'mode'>, laps: number): string {
    const two = laps > 1, juega = !q.cross ? (two ? 'Ida y vuelta con los de la misma conferencia.' : 'Una vez con los de la misma conferencia.') : q.cross === 1 ? (two ? 'Ida y vuelta con los de la misma conferencia y un rival de cada una de las otras.' : 'Una vez con los de la misma conferencia y un rival de cada una de las otras.') : two ? `Ida y vuelta con los de la misma conferencia y ${q.cross} rivales de cada una de las otras.` : `Una vez con los de la misma conferencia y ${q.cross} rivales de cada una de las otras.`;
    return `${juega} ${q.mode === 'general' ? 'La tabla es una sola: cuentan los puntos, no la conferencia.' : q.mode === 'grupos' ? 'Cada conferencia tiene su tabla, y clasifican los mejores de cada una.' : 'Cada conferencia tiene su tabla. Clasifican los punteros y después los mejores de todas, por puntos.'}`;
}
/** Cómo se jugaba ese año: los cruces, el corte y lo que tenía de distinto. */
export const eraText = (e: Era) => [e.conf ? confText(e.conf, e.laps) : e.laps > 1 ? 'Todos contra todos, ida y vuelta.' : 'Todos contra todos, una vez.', cutText(e.cut), e.how].filter(Boolean).join(' ');
/** La segunda etapa del alta: qué copas hay, cómo se define el título y quiénes juegan, antes de empezar. */
export default function StartPlan({ sport, gender, league, club, fixed, extra = false, go, note, onStart, onBack }: { sport: Sport; gender: Gender; league: string; club: { id: string; name: string; kit: Kit }; /** Un equipo de antes que se eligió para jugar: va sí o sí. */ fixed?: string; /** Se suma una franquicia nueva. */ extra?: boolean; go: string; note?: ReactNode; onStart: (q: Setup) => void; onBack: () => void }) {
    const l = leagueById(sport, league)!, plans = plansFor(sport, gender, league), old = sport === 'rugby' && gender === 'm' && hasPast(league) ? oldOf(league) : undefined, eras = old ? ERAS[league] ?? [] : [], drafts = sport === 'rugby' && gender === 'm' && DRAFT_LEAGUES.includes(torneoDe(league));
    const [path, setPath] = useState<Path | undefined>(plans[0].path), [short, setShort] = useState(ONE_ROUND.includes(league)), [draft, setDraft] = useState(false), [pago, setPago] = useState(''), suya = modalidadDe(league), [modalidad, setModalidad] = useState(suya), [when, setWhen] = useState(''), era = eraOf(league, when), [format, setFormat] = useState<Format>({ ...usual(league), past: fixed ? [fixed] : [] });
    const back = !!era && !extra && !era.teams.includes(club.id), teams = era ? era.teams.length + Number(extra || back) : old ? teamsIn(league, format, extra) : l.clubs.length + Number(extra), long = !era && teams > 10, cut = cutOf(format, teams), flip = (id: string) => setFormat({ ...format, past: format.past.includes(id) ? format.past.filter((q) => q !== id) : [...format.past, id] });
    // La liga con el formato cambiado en Crear se juega así.
    const mix = era ? undefined : crosses(sport).get(league), own = era ? undefined : l.fmt, how = [own?.conf ? confText(own.conf, own.laps ?? 2) : own?.laps ? [own.laps > 1 ? 'Todos contra todos, ida y vuelta.' : (own.mas ?? 0) < 0 ? 'Una sola rueda, sin llegar a jugar con todos.' : 'Todos contra todos, una vez.', (own.mas ?? 0) > 0 ? (own.mas === 1 ? 'Cada club repite un partido.' : `Cada club repite ${own.mas} partidos.`) : '', own.top ? `Después siguen los ${own.top} primeros, con los puntos que tienen.` : ''].filter(Boolean).join(' ') : '', mix ? `Playoffs cruzados con ${leagueById(sport, mix.with)!.name}: entran ${mix.n} de cada liga.` : own?.cut !== undefined ? (own.sube === 'espera' ? 'El primero es campeón y sube. Los que siguen juegan los playoffs por el otro lugar.' : cutText(own.cut)) : '', l.ac ? 'También hay play-out por un lugar arriba.' : ''].filter(Boolean);
    const [hoja, setHoja] = useState('vos'), [name, setName] = useState(''), [modo, setModo] = useState<Exigencia>('normal');
    const real = ligaConContrato(sport, league, l.clubs), firma = pago ? pago === 'pro' : real;
    useBack(onBack);
    return <section className={`${s.quick} ${n.alta} ${n.plan}`}>
        <header className={s.bar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>Cómo se juega</h2><Solapas label="Qué elegir" value={hoja} onChange={setHoja} options={[{ id: 'vos', label: 'Tu cargo' }, { id: 'liga', label: 'La temporada' }]} /></header>
        <div className={s.setup}>
            <div className={n.who}><Crest id={club.id} name={club.name} kit={club.kit} size={52} /><span><strong>{club.name}</strong><small>{l.name}, {teams} equipos</small></span></div>
            {hoja === 'vos' && <><Stepper label="Tu club es" value={pago} onChange={setPago} options={real ? [{ id: '', label: esSemi(league) ? 'Semiprofesional, como es' : 'Profesional, como es' }, { id: 'am', label: 'Amateur' }] : [{ id: '', label: 'Amateur, como es' }, { id: 'pro', label: 'Profesional' }]} />{sport === 'rugby' && <Stepper label="Jugadores por lado" value={modalidad} onChange={setModalidad} options={MODALIDADES.map((q) => ({ id: q.id, label: q.id === suya ? `${q.label}, como en la realidad` : q.label }))} />}<Datos pro={firma} name={name} modo={modo} onName={setName} onModo={setModo} /></>}
            {hoja === 'liga' && <>{eras.length > 0 && <><Stepper label="Formato de qué año" value={when} onChange={setWhen} options={[{ id: '', label: 'El de hoy' }, ...eras.map((q) => ({ id: q.id, label: eraName(q) }))]} />{era && <p className={s.note}>{eraText(era)}{back && ' Tu club no estaba ese año: entra igual.'}</p>}</>}
            {how.length > 0 && <p className={s.note}>{how.map((q, i) => <span key={q}>{i > 0 && ' '}{q}</span>)}</p>}
            {long && !own?.laps && <Stepper label="Temporada" value={short ? 'corta' : 'completa'} onChange={(v) => setShort(v === 'corta')} options={[{ id: 'completa', label: 'Completa, ida y vuelta' }, { id: 'corta', label: 'Corta, una rueda' }]} />}
            {old && !era && !mix && own?.cut === undefined && <><Stepper label="Clasifican a playoffs" value={String(cut)} onChange={(v) => setFormat({ ...format, cut: Number(v) })} options={cuts(teams).map((q) => ({ id: String(q), label: `${q} de ${teams}` }))} /><p className={s.note}>{cutText(cut)}{maxCut(teams) < 8 && ` Con ${teams} equipos pueden clasificar hasta ${maxCut(teams)}.`}</p></>}
            {drafts && <><Stepper label="Draft al final del año" value={draft ? 'si' : 'no'} onChange={(v) => setDraft(v === 'si')} options={[{ id: 'no', label: 'No' }, { id: 'si', label: 'Sí' }]} /><p className={s.note}>{draft ? `Al terminar la temporada, los equipos eligen por turno a los mejores jóvenes, en ${DRAFT_ROUNDS} vueltas. Arranca el que salió último.` : 'Los planteles cambian solo con fichajes.'}</p></>}
            {note}</>}
        </div>
        <div className={s.picker} data-tall><div className={n.scroll}>
            {hoja === 'vos' && <p className={s.note}>{firma ? 'Profesional: hay mercado, contratos y ventas.' : 'Amateur: nadie cobra. Se acercan jugadores al club y suben más juveniles.'}</p>}
            {plans.length > 1 && <div><h3>¿Qué copas querés jugar?</h3></div>}
            <Plans sport={sport} plans={plans} value={path} onChange={setPath} />
            {plans.find((q) => q.path === path)?.cups.length ? <p className={s.note}>El primer año es para clasificar: las copas se ganan en la tabla y se juegan al año siguiente.</p> : null}
            {era && (era.conf ? era.conf.names.map((q, i) => ({ q, l: era.conf!.of[i] })) : [{ q: 'Los equipos', l: era.teams }]).map(({ q, l }) => <div key={q}><h3>{q}</h3><ul className={n.teams}>{l.map((id, i) => { const c = findClub('rugby', id)!; return <li key={id} style={at(i)}><div data-me={id === club.id || undefined}><Crest id={id} name={c.name} kit={c.kit} size={34} /><span>{c.name}{id === club.id && <small>Es tu club</small>}</span><b>{c.level}</b></div></li>; })}</ul></div>)}
            {old && !era && <div><h3>Sumá clubes históricos</h3><ul className={n.teams}>{Object.entries(old).map(([id, q], i) => { const c = findClub('rugby', id)!; return <li key={id} style={at(i)}><button type="button" aria-pressed={format.past.includes(id)} disabled={id === fixed} onClick={() => flip(id)}><Crest id={id} name={c.name} kit={c.kit} size={34} /><span>{c.name}<small>{id === fixed ? 'Es tu club' : q.years}</small></span><b>{c.level}</b></button></li>; })}</ul></div>}
        </div></div>
        <div className={s.dock}><button type="button" className={s.go} onClick={() => onStart({ dt: { name, modo }, short: long && short, ...(era ? { era: era.id } : old ? { past: format.past, cut } : {}), path, draft, modalidad, ...(pago ? { pago: pago as 'am' | 'pro' } : {}) })}>{go}</button></div>
    </section>;
}
