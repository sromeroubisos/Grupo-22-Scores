/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { findClub, type Club, type Gender, type Kit, type Sport } from '@/features/primera/data/model';
import { leagueById, partOf, PARTS, systemOf, tops } from '@/features/primera/data/leagues';
import { newCareer, type Career } from '@/features/primera/season/club';
import { emblemOf } from '@/features/primera/data/emblems';
import ClubBackup from './ClubBackup';
import DivisionEditor, { type Taller } from './DivisionEditor';
import { EmblemMark } from './emblem';
import { NewClub } from './ClubMode';
import { FRANCHISE, tourOf } from './franquicias';
import { hasPast, oldOf } from '@/features/primera/data/eras';
import { Sheet, Stepper } from './menu';
import { pasar } from './paso';
import { Shield } from './Shield';
import StartPlan, { type Setup } from './StartPlan';
import { protect } from './storage';
import { Crest, Radio } from './ui';
import s from './game.module.css';
import m from './modes.module.css';

const OWN: Kit = { a: '#0f4c5c', b: '#f2a541', shorts: '#0b2f3a', pattern: 'banda' };
const freshSeed = () => Math.floor(Math.random() * 2 ** 31);
/** Empezar el Modo carrera: rama, zona, liga y club. Las ligas y sus ascensos son los de verdad. */
export default function RealStart({ sport, taller, onCreate, onBack }: { taller: Taller; sport: Sport; onCreate: (c: Career) => void; onBack: () => void }) {
    const [gender, setGender] = useState<Gender>(sport === 'hockey' ? 'f' : 'm'), [league, setLeague] = useState<string | null>(null), [club, setClub] = useState<Club | null>(null), [plan, setPlan] = useState(false), [importing, setImporting] = useState(false), [mine, setMine] = useState<string | null>(null), [making, setMaking] = useState(false), old = league && sport === 'rugby' && gender === 'm' && hasPast(league) ? oldOf(league) : undefined, [asked, setAsked] = useState<string>('Argentina');
    const all = tops(sport, gender), parts = PARTS.filter((p) => all.some((q) => partOf(q.zone) === p)), part = parts.find((p) => p === asked) ?? parts[0];
    // Afuera, la liga más fuerte va primero. Las argentinas conservan su orden.
    const force = (q: { clubs: string[] }) => q.clubs.reduce((v, id) => v + (findClub(sport, id)?.level ?? 0), 0) / q.clubs.length, shown = all.filter((q) => partOf(q.zone) === part);
    if (part !== 'Argentina') shown.sort((a, b) => force(b) - force(a));
    const l = league ? leagueById(sport, league)! : null, sys = l ? systemOf(sport, l.id) : [], up = l?.up ? leagueById(sport, l.up) : null;
    // Los históricos también se pueden elegir: van al final, con los años en que jugaron.
    const list = l ? [...l.clubs, ...Object.keys(old ?? {})].map((id) => findClub(sport, id)).filter((c): c is Club => !!c).sort((a, b) => Number(!!old?.[a.id]) - Number(!!old?.[b.id]) || b.level - a.level || a.name.localeCompare(b.name)) : [];
    const go = (id: string | null) => { setLeague(id); setClub(null); };
    const create = (q: Setup) => { void protect(); onCreate(newCareer({ sport, gender, club: club!, from: club!.id, league: l!.id, ...q, seed: freshSeed() })); };
    if (plan && l && club) return <StartPlan key={club.id} sport={sport} gender={gender} league={l.id} club={club} fixed={old?.[club.id] ? club.id : undefined} go="Empezar la temporada" onStart={create} onBack={() => pasar(() => setPlan(false), true)} />;
    if (making) return <DivisionEditor sport={sport} taller={taller} onBack={() => pasar(() => setMaking(false), true)} />;
    if (mine) return <NewClub taller={taller} franchise={mine} sport={sport} onCreate={onCreate} onBack={() => pasar(() => setMine(null), true)} />;
    return <section className={s.quick}>
        <header className={s.bar}><button type="button" className={s.back} onClick={l ? () => go(null) : onBack}>Volver</button><h2>Modo carrera</h2><button type="button" className={s.alt} onClick={() => setImporting(true)}>Traer una copia</button></header>
        <div className={s.setup}>
            {!l ? <><Stepper label="Rama" value={gender} onChange={(v) => { setGender(v as Gender); go(null); }} options={[{ id: 'f', label: 'Femenino' }, { id: 'm', label: 'Masculino' }]} />
                {parts.length > 1 && <Stepper label="Región" value={part} onChange={setAsked} options={parts.map((p) => ({ id: p, label: p }))} />}
                <p className={s.note}>Un club real en su liga real. Subís y bajás por la pirámide de verdad, y tus jugadores crecen, envejecen y se retiran.</p></>
                : <>{sys.length > 1 && (sys.length < 5 ? <Radio label="División" value={l.id} onChange={go} options={sys.map((q) => ({ id: q.id, label: q.name }))} /> : <Stepper label="División" value={l.id} onChange={go} options={sys.map((q) => ({ id: q.id, label: q.name }))} />)}
                    <p className={s.note}>{l.zone}, {l.clubs.length} clubes.{up && ` Asciende a ${up.name}.`}{l.id.startsWith('ar-noa-') && l.id !== 'ar-noa-andina' && ' El año empieza con el Anual Tucumano, la Liga Norte Grande o el Desarrollo, según el club. De ahí se clasifica al Regional.'}{l.own && ' La armaste vos.'}{l.est && ' Esta liga no publica tablas completas: el orden de fuerza es aproximado.'}</p>
                    {sport === 'rugby' && gender === 'm' && tourOf(l.id) && <button type="button" className={s.alt} onClick={() => pasar(() => setMine(l.id))}>Crear tu franquicia</button>}
                    {club?.squad && <p className={s.note}>{club.group === 'propio' ? 'Es un club tuyo: arranca con su plantel.' : 'Retocaste este club: arranca con tus cambios.'}</p>}</>}
        </div>
        <div className={s.picker} data-tall>
            {!l ? <ul className={m.zones} aria-label="Ligas">{sport === 'rugby' && gender === 'm' && <li><button type="button" onClick={() => pasar(() => setMine(FRANCHISE[part]))}><Shield name="Tu Franquicia" kit={OWN} size={52} /><span><strong>Tu franquicia</strong><small>Creala y elegí el torneo y el año</small></span></button></li>}{shown.map((q) => { const all = systemOf(sport, q.id), n = all.length; return <li key={q.id}><button type="button" onClick={() => go(q.id)}><EmblemMark emblem={emblemOf({ sport, name: q.name, zone: q.zone })} size={52} /><span><strong>{part === 'Argentina' ? q.zone : q.name}</strong><small>{part !== 'Argentina' ? <>{q.zone}{n > 1 && ` · ${n} divisiones`}</> : n === 2 ? <>{all[0].name}{' y '}{all[1].name}</> : <>{q.name}{n > 1 && ` y ${n - 1} más abajo`}</>}</small></span></button></li>; })}<li><button type="button" onClick={() => pasar(() => setMaking(true))}><EmblemMark emblem={emblemOf({ sport, name: 'Liga', zone: 'Propia' })} size={52} /><span><strong>Crear una división</strong><small>Con tus clubes, en la liga que quieras</small></span></button></li></ul>
                : <ul aria-label="Clubes">{list.map((c) => <li key={c.id}><button type="button" aria-pressed={club?.id === c.id} onClick={() => setClub(c)}><Crest id={c.id} name={c.name} kit={c.kit} size={34} /><span>{c.name}{old?.[c.id] && <small>Histórico, {old[c.id].years}</small>}</span><b>{c.level}</b></button></li>)}</ul>}
        </div>
        <div className={s.dock}><button type="button" className={s.go} disabled={!club} onClick={() => pasar(() => setPlan(true))}>{club ? 'Seguir: cómo se juega' : l ? 'Elegí un club' : 'Elegí una liga'}</button></div>
        {importing && <Sheet title="Traer un club guardado" onClose={() => setImporting(false)}><ClubBackup real sport={sport} career={null} onImport={onCreate} /></Sheet>}
    </section>;
}
