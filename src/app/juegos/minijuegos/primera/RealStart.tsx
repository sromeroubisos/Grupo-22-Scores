'use client';

import { useState } from 'react';
import { findClub, type Club, type Gender, type Kit, type Sport } from '@/features/primera/data/model';
import { leagueById, partOf, PARTS, systemOf, tops } from '@/features/primera/data/leagues';
import type { Path } from '@/features/primera/season/clubcups';
import { newCareer, setPath, type Career } from '@/features/primera/season/club';
import { copaLand } from '@/features/primera/season/cupos';
import { emblemOf } from '@/features/primera/data/emblems';
import ClubBackup from './ClubBackup';
import { PATH_HINT, PATHS } from './Cups';
import { EmblemMark } from './emblem';
import { NewClub } from './ClubMode';
import { cutOf, FormatButton, teamsIn, usual, type Format } from './Format';
import { PAST } from '@/features/primera/data/past';
import { Sheet, Stepper } from './menu';
import { Shield } from './Shield';
import { protect } from './storage';
import { Crest, Radio } from './ui';
import s from './game.module.css';
import m from './modes.module.css';

const OWN: Kit = { a: '#0f4c5c', b: '#f2a541', shorts: '#0b2f3a', pattern: 'banda' };
const freshSeed = () => Math.floor(Math.random() * 2 ** 31);
/** Empezar el Modo carrera: rama, zona, liga y club. Las ligas y sus ascensos son los de verdad. */
export default function RealStart({ sport, onCreate, onBack }: { sport: Sport; onCreate: (c: Career) => void; onBack: () => void }) {
    const [gender, setGender] = useState<Gender>(sport === 'hockey' ? 'f' : 'm'), [league, setLeague] = useState<string | null>(null), [club, setClub] = useState<Club | null>(null), [short, setShort] = useState(false), [importing, setImporting] = useState(false), [mine, setMine] = useState<string | null>(null), [format, setFormat] = useState<Format>(usual('sra')), open = !!league && !!PAST[league], [asked, setAsked] = useState<string>('Argentina'), [path, choose] = useState('todas');
    const all = tops(sport, gender), parts = PARTS.filter((p) => all.some((q) => partOf(q.zone) === p)), part = parts.find((p) => p === asked) ?? parts[0];
    // Afuera, la liga más fuerte va primero. Las argentinas conservan su orden.
    const force = (q: { clubs: string[] }) => q.clubs.reduce((v, id) => v + (findClub(sport, id)?.level ?? 0), 0) / q.clubs.length, shown = all.filter((q) => partOf(q.zone) === part);
    if (part !== 'Argentina') shown.sort((a, b) => force(b) - force(a));
    const l = league ? leagueById(sport, league)! : null, sys = l ? systemOf(sport, l.id) : [], up = l?.up ? leagueById(sport, l.up) : null, long = !!l && l.clubs.length > 10, paths = sport === 'rugby' && gender === 'm' && sys.some((q) => copaLand(q.id) === 'ARG');
    const list = l ? [...l.clubs, ...(open ? format.past : [])].map((id) => findClub(sport, id)).filter((c): c is Club => !!c).sort((a, b) => b.level - a.level || a.name.localeCompare(b.name)) : [];
    const go = (id: string | null) => { setLeague(id); setClub(null); if (id) setFormat(usual(id)); };
    const create = () => {
        void protect();
        onCreate(setPath(newCareer({ sport, gender, club: club!, from: club!.id, league: l!.id, short: long && short, ...(open ? { past: format.past, cut: cutOf(format, teamsIn(l!.id, format, false)) } : {}), seed: freshSeed() }), path === 'todas' ? undefined : path as Path));
    };
    if (mine) return <NewClub franchise={mine} sport={sport} onCreate={onCreate} onBack={() => setMine(null)} />;
    return <section className={s.quick}>
        <header className={s.bar}><button type="button" className={s.back} onClick={l ? () => go(null) : onBack}>Volver</button><h2>Modo carrera</h2><button type="button" className={s.alt} onClick={() => setImporting(true)}>Traer una copia</button></header>
        <div className={s.setup}>
            {!l ? <><Stepper label="Rama" value={gender} onChange={(v) => { setGender(v as Gender); go(null); }} options={[{ id: 'f', label: 'Femenino' }, { id: 'm', label: 'Masculino' }]} />
                {parts.length > 1 && <Stepper label="Región" value={part} onChange={setAsked} options={parts.map((p) => ({ id: p, label: p }))} />}
                <p className={s.note}>Un club real en su liga real. Subís y bajás por la pirámide de verdad, y tus jugadores crecen, envejecen y se retiran.</p></>
                : <>{sys.length > 1 && (sys.length < 5 ? <Radio label="División" value={l.id} onChange={go} options={sys.map((q) => ({ id: q.id, label: q.name }))} /> : <Stepper label="División" value={l.id} onChange={go} options={sys.map((q) => ({ id: q.id, label: q.name }))} />)}
                    {long && <Stepper label="Temporada" value={short ? 'corta' : 'completa'} onChange={(v) => setShort(v === 'corta')} options={[{ id: 'completa', label: 'Completa' }, { id: 'corta', label: 'Corta' }]} />}
                    {paths && <><Stepper label="Copas que jugás" value={path} onChange={choose} options={PATHS} /><p className={s.note}>{PATH_HINT[path]}</p></>}
                    <p className={s.note}>{l.zone}, {list.length} clubes.{up && ` Asciende a ${up.name}.`}{l.id.startsWith('ar-noa-') && l.id !== 'ar-noa-andina' && ' El año empieza con el Anual Tucumano, la Liga Norte Grande o el Desarrollo, según el club. De ahí se clasifica al Regional.'}{long && ` ${short ? 'Se juega una rueda.' : 'Se juega ida y vuelta.'}`}{l.est && ' Esta liga no publica tablas completas: el orden de fuerza es aproximado.'}</p>
                    {open && <><FormatButton league={l.id} extra={false} value={format} onChange={(f) => { setFormat(f); if (club && PAST[l.id][club.id] && !f.past.includes(club.id)) setClub(null); }} /><button type="button" className={s.alt} onClick={() => setMine(l.id)}>Crear tu franquicia</button></>}
                    {club?.squad && <p className={s.note}>Retocaste este club: arranca con tus cambios.</p>}</>}
        </div>
        <div className={s.picker} data-tall>
            {!l ? <ul className={m.zones} aria-label="Ligas">{sport === 'rugby' && gender === 'm' && (part === 'Argentina' || part === 'América') && <li><button type="button" onClick={() => setMine('sra')}><Shield name="Tu Franquicia" kit={OWN} size={52} /><span><strong>Tu franquicia</strong><small>Creala y jugá el Super Rugby Américas o la MLR</small></span></button></li>}{shown.map((q) => { const all = systemOf(sport, q.id), n = all.length; return <li key={q.id}><button type="button" onClick={() => go(q.id)}><EmblemMark emblem={emblemOf({ sport, name: q.name, zone: q.zone })} size={52} /><span><strong>{q.zone}</strong><small>{n === 2 ? all.map((d) => d.name).join(' y ') : <>{q.name}{n > 1 && ` y ${n - 1} más abajo`}</>}</small></span></button></li>; })}</ul>
                : <ul aria-label="Clubes">{list.map((c) => <li key={c.id}><button type="button" aria-pressed={club?.id === c.id} onClick={() => setClub(c)}><Crest id={c.id} name={c.name} kit={c.kit} size={34} /><span>{c.name}</span><b>{c.level}</b></button></li>)}</ul>}
        </div>
        <div className={s.dock}><button type="button" className={s.go} disabled={!club} onClick={create}>{club ? 'Empezar la temporada' : l ? 'Elegí un club' : 'Elegí una liga'}</button></div>
        {importing && <Sheet title="Traer un club guardado" onClose={() => setImporting(false)}><ClubBackup real sport={sport} career={null} onImport={onCreate} /></Sheet>}
    </section>;
}
