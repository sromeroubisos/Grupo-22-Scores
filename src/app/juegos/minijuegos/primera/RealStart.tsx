/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { findClub, type Club, type Gender, type Kit, type Sport } from '@/features/primera/data/model';
import { fixedForm, LEAGUES, leagueById, partOf, PARTS, systemOf, tops, torneoDe, type RealLeague } from '@/features/primera/data/leagues';
import { landZone, zonesOf } from '@/features/primera/data/within';
import { newCareer, type Career } from '@/features/primera/season/club';
import { emblemOf } from '@/features/primera/data/emblems';
import ClubBackup from './ClubBackup';
import { tuyas } from '@/features/primera/season/mi-liga';
import { useBorrar } from './Borrar';
import DivisionEditor, { type Taller } from './DivisionEditor';
import MiLiga, { enJuego } from './MiLiga';
import { EmblemMark } from './emblem';
import { NewClub } from './ClubMode';
import { FRANCHISE, tourOf } from './franquicias';
import TorneoFranquicias from './TorneoFranquicias';
import { hasPast, oldOf } from '@/features/primera/data/eras';
import { Sheet, Stepper } from './menu';
import { Hojas } from './paginas';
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
export default function RealStart({ sport, taller, onCreate, onBack, onComunidad }: { /** Abre los formatos de la Comunidad. */ onComunidad?: () => void; taller: Taller; sport: Sport; onCreate: (c: Career) => void; onBack: () => void }) {
    const [gender, setGender] = useState<Gender>(sport === 'hockey' ? 'f' : 'm'), [league, setLeague] = useState<string | null>(null), [club, setClub] = useState<Club | null>(null), [plan, setPlan] = useState(false), [importing, setImporting] = useState(false), [mine, setMine] = useState<string | null>(null), [making, setMaking] = useState<true | string | null>(null), [liga, setLiga] = useState<{ de?: string; copia?: boolean } | null>(null), [bin, ask] = useBorrar('Se borran la liga y su formato. Los clubes siguen estando. No se puede deshacer.'), old = league && sport === 'rugby' && gender === 'm' && hasPast(league) ? oldOf(league) : undefined, [asked, setAsked] = useState<string>('Argentina'), [land, setLand] = useState<string | null>(null), [mios, setMios] = useState(false), [fran, setFran] = useState<{ torneo: string; de?: string } | null>(null);
    const mias = tuyas(LEAGUES[sport], gender), all = tops(sport, gender).filter((q) => !q.own), parts = PARTS.filter((p) => all.some((q) => partOf(q.zone) === p)), part = parts.find((p) => p === asked) ?? parts[0];
    // Afuera se elige primero el país, del más fuerte al más flojo, y si tiene varias ligas, la liga. Las argentinas conservan su orden.
    const force = (q: { clubs: string[] }) => q.clubs.reduce((v, id) => v + (findClub(sport, id)?.level ?? 0), 0) / q.clubs.length, shown = all.filter((q) => partOf(q.zone) === part);
    if (part !== 'Argentina') shown.sort((a, b) => force(b) - force(a));
    const lands = part === 'Argentina' ? [] : [...new Set(shown.map((q) => landZone(q.zone)))], inLand = (k: string) => { const z = zonesOf(k); return shown.filter((q) => landZone(q.zone) === k).sort((a, b) => z.indexOf(a.zone) - z.indexOf(b.zone)); };
    const leagueRow = (q: RealLeague) => { const all = systemOf(sport, q.id), n = all.length; return <li key={q.id}><button type="button" onClick={() => go(q.id)}><EmblemMark emblem={emblemOf({ sport, name: q.name, zone: q.zone })} size={52} /><span><strong>{part === 'Argentina' ? q.zone : q.name}</strong><small>{part !== 'Argentina' ? <>{q.zone}{n > 1 && ` · ${n} divisiones`}</> : n === 2 ? <>{all[0].name}{' y '}{all[1].name}</> : <>{q.name}{n > 1 && ` y ${n - 1} más abajo`}</>}</small></span></button></li>; };
    const landRow = (k: string) => { const l = inLand(k); return l.length === 1 ? leagueRow(l[0]) : <li key={k}><button type="button" onClick={() => pasar(() => setLand(k))}><EmblemMark emblem={emblemOf({ sport, name: k, zone: k })} size={52} /><span><strong>{k}</strong><small>{`${l.length} ligas para elegir`}</small></span></button></li>; };
    const l = league ? leagueById(sport, league)! : null, sys = l ? systemOf(sport, l.id) : [], mia = sys[0]?.own ? sys[0] : null, jugando = mia ? enJuego(sport, mia.id, taller) : undefined, up = l?.up ? leagueById(sport, l.up) : null;
    // Los históricos también se pueden elegir: van al final, con los años en que jugaron.
    const list = l ? [...l.clubs, ...Object.keys(old ?? {})].map((id) => findClub(sport, id)).filter((c): c is Club => !!c).sort((a, b) => Number(!!old?.[a.id]) - Number(!!old?.[b.id]) || b.level - a.level || a.name.localeCompare(b.name)) : [];
    const go = (id: string | null) => { setLeague(id); setClub(null); };
    const create = (q: Setup) => { void protect(); onCreate(newCareer({ sport, gender, club: club!, from: club!.id, league: l!.id, ...q, seed: freshSeed() })); };
    if (plan && l && club) return <StartPlan key={club.id} sport={sport} gender={gender} league={l.id} club={club} fixed={old?.[club.id] ? club.id : undefined} go="Empezar la temporada" onStart={create} onBack={() => pasar(() => setPlan(false), true)} />;
    if (making) return <DivisionEditor sport={sport} taller={taller} open={making === true ? undefined : making} onBack={() => pasar(() => { setMaking(null); setClub(null); }, true)} />;
    if (liga) return <MiLiga sport={sport} gender={gender} taller={taller} {...liga} onDone={(id) => pasar(() => { setLiga(null); go(id); })} onBack={() => pasar(() => setLiga(null), true)} />;
    if (fran) return <TorneoFranquicias taller={taller} {...fran} onDone={(id) => pasar(() => { setFran(null); go(id); })} onBack={() => pasar(() => setFran(null), true)} />;
    if (mine) return <NewClub taller={taller} franchise={mine} sport={sport} onCreate={onCreate} onBack={() => pasar(() => setMine(null), true)} />;
    return <section className={s.quick}>
        <header className={s.bar}><button type="button" className={s.back} onClick={l ? () => go(null) : land ? () => pasar(() => setLand(null), true) : onBack}>Volver</button><h2>Modo carrera</h2><button type="button" className={s.alt} onClick={() => setImporting(true)}>Traer una copia</button></header>
        <div className={s.setup}>
            {!l ? <><Stepper label="Rama" value={gender} onChange={(v) => { setGender(v as Gender); go(null); setLand(null); }} options={[{ id: 'f', label: 'Femenino' }, { id: 'm', label: 'Masculino' }]} />
                <Radio label="Formato" value={mios ? 'mios' : 'original'} onChange={(v) => { setMios(v === 'mios'); setLand(null); }} options={[{ id: 'original', label: 'El original' }, { id: 'mios', label: 'Mis formatos' }]} />
                {!mios && parts.length > 1 && <Stepper label="Región" value={part} onChange={(v) => { setAsked(v); setLand(null); }} options={parts.map((p) => ({ id: p, label: p }))} />}
                {mios ? <p className={s.note}>Los que armaste o bajaste. Valen solo para la carrera que empieces.</p> : land ? <p className={s.note}>{land}. Elegí la liga.</p> : <p className={s.note}>Un club real en su liga real. Subís y bajás por la pirámide de verdad, y tus jugadores crecen, envejecen y se retiran.</p>}</>
                : <>{sys.length > 1 && (sys.length < 5 ? <Radio label="División" value={l.id} onChange={go} options={sys.map((q) => ({ id: q.id, label: q.name }))} /> : <Stepper label="División" value={l.id} onChange={go} options={sys.map((q) => ({ id: q.id, label: q.name }))} />)}
                    <p className={s.note}>{l.zone}, {l.clubs.length} clubes.{up && ` Asciende a ${up.name}.`}{l.id.startsWith('ar-noa-') && l.id !== 'ar-noa-andina' && ' El año empieza con el Anual Tucumano, la Liga Norte Grande o el Desarrollo, según el club. De ahí se clasifica al Regional.'}{l.own && ' Está en Mis formatos.'}{l.est && ' Esta liga no publica tablas completas: el orden de fuerza es aproximado.'}</p>
                    {sport === 'rugby' && gender === 'm' && tourOf(l.id) && <button type="button" className={s.alt} onClick={() => pasar(() => setMine(l.id))}>Crear tu franquicia</button>}
                    {sport === 'rugby' && gender === 'm' && tourOf(l.id) && !jugando && <button type="button" className={s.alt} onClick={() => pasar(() => setFran(mia ? { torneo: torneoDe(mia.id), de: mia.id } : { torneo: l.id }))}>{mia ? 'Franquicias y divisiones' : 'Armar el torneo a tu medida'}</button>}
                    {mia ? <><div className={s.actions}>{!jugando && <button type="button" className={s.alt} onClick={() => pasar(() => setLiga({ de: mia.id }))}>Cambiar la liga</button>}<button type="button" className={s.alt} onClick={() => pasar(() => setLiga({ de: mia.id, copia: true }))}>Hacer otra parecida</button>{!jugando && bin(mia.name, () => { const ids = new Set(sys.map((q) => q.id)); go(null); taller.put({ divisions: taller.divisions.filter((d) => !ids.has(d.id)) }); })}</div>{jugando && <p className={s.note}>{`Se juega en ${jugando}: mientras tanto no se cambia ni se borra.`}</p>}</>
                        : !fixedForm(sport, l.id) && <button type="button" className={s.alt} onClick={() => pasar(() => setMaking(l.id))}>Editar esta liga</button>}
                    {club?.squad && <p className={s.note}>{club.group === 'propio' ? 'Es un club tuyo: arranca con su plantel.' : 'Retocaste este club: arranca con tus cambios.'}</p>}</>}
        </div>
        <div className={s.picker} data-tall>
            {!l ? <Hojas key="ligas" que={mios ? 'mios' : land ?? part} className={m.zones} label="Ligas" min={210} alto={60} items={land ? inLand(land).map(leagueRow) : mios ? [
                <li key="arma"><button type="button" onClick={() => pasar(() => setLiga({}))}><EmblemMark emblem={emblemOf({ sport, name: 'Mi liga', zone: 'Propia' })} size={52} /><span><strong>Armá tu liga</strong><small>Juntá ligas, hacé las divisiones y elegí el formato</small></span></button></li>,
                ...mias.map((q) => { const k = systemOf(sport, q.id).length; return <li key={q.id}><button type="button" onClick={() => go(q.id)}><EmblemMark emblem={emblemOf({ sport, name: q.name, zone: q.zone })} size={52} /><span><strong translate="no">{q.name.split(', ')[0]}</strong><small>{k > 1 ? `Tuya · ${k} divisiones` : `Tuya · ${q.clubs.length} clubes`}</small></span></button></li>; }),
                onComunidad && <li key="bajar"><button type="button" onClick={onComunidad}><EmblemMark emblem={emblemOf({ sport, name: 'Comunidad', zone: 'Comunidad' })} size={52} /><span><strong>Bajar un formato</strong><small>Elegí uno en la Comunidad</small></span></button></li>].filter(Boolean) : [
                sport === 'rugby' && gender === 'm' && <li key="fran"><button type="button" onClick={() => pasar(() => setMine(FRANCHISE[part]))}><Shield name="Tu Franquicia" kit={OWN} size={52} /><span><strong>Tu franquicia</strong><small>Creala y elegí el torneo y el año</small></span></button></li>,
                ...(part === 'Argentina' ? shown.map(leagueRow) : lands.map(landRow)),
                <li key="division"><button type="button" onClick={() => pasar(() => setMaking(true))}><EmblemMark emblem={emblemOf({ sport, name: 'Liga', zone: 'Propia' })} size={52} /><span><strong>Crear una división</strong><small>Con tus clubes, en la liga que quieras</small></span></button></li>].filter(Boolean)} />
                : <Hojas key="clubes" que={l.id} label="Clubes" min={178} alto={56} items={list.map((c) => <li key={c.id}><button type="button" aria-pressed={club?.id === c.id} onClick={() => setClub(c)}><Crest id={c.id} name={c.name} kit={c.kit} size={34} /><span>{c.name}{old?.[c.id] && <small>Histórico, {old[c.id].years}</small>}</span><b>{c.level}</b></button></li>)} />}
        </div>
        <div className={s.dock}><button type="button" className={s.go} disabled={!club} onClick={() => pasar(() => setPlan(true))}>{club ? 'Seguir: cómo se juega' : l ? 'Elegí un club' : 'Elegí una liga'}</button></div>
        {ask}{importing && <Sheet title="Traer un club guardado" onClose={() => setImporting(false)}><ClubBackup real sport={sport} career={null} onImport={onCreate} /></Sheet>}
    </section>;
}
