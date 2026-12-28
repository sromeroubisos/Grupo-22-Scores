/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { findClub, type Club, type Sport } from '@/features/primera/data/model';
import { epocaCount } from '@/features/primera/data/epoca';
import { yaNoJuega } from '@/features/primera/data/past';
import { FAMILY, vintageById, vintageFor, type Family, type Vintage as Epoca } from '@/features/primera/data/vintage';
import { clubIn, leagueTeam, newLeague, nextGame, type League } from '@/features/primera/season/custom';
import { useBorrar } from './Borrar';
import { EditLeague } from './LeagueMode';
import LeagueView from './LeagueView';
import { Sheet, Stepper } from './menu';
import { pasar } from './paso';
import { SEVEN_TIME } from './QuickMatch';
import type { Prefs } from './storage';
import TeamSheet from './TeamSheet';
import { Crest, MatchPrefs, useBack } from './ui';
import s from './game.module.css';
import k from './menu.module.css';
import n from './vintage.module.css';

/** La semilla de un torneo nuevo: el único azar que no sale del motor. */
const freshSeed = () => Math.floor(Math.random() * 2 ** 31);
/** Lo que cambiaba en la cancha y en la tabla. */
function reglas(v: Epoca): string[] {
    const q = v.shape, win = q.pts?.[0] ?? (v.sport === 'rugby' ? 4 : 3);
    return [`${v.teams.length} equipos`, ...(v.sport === 'rugby' ? [`El try vale ${q.tryPts ?? 5}`] : []), ...(v.legs || q.cross || q.again ? [`Ganar suma ${win}`, ...(v.sport === 'rugby' ? [q.plain ? 'Sin punto bonus' : q.bonus === 'defensivo' ? 'Solo bonus defensivo' : q.bonus === 'tres' ? 'Bonus por tres tries de diferencia' : 'Con punto bonus'] : [])] : ['Eliminación directa']), ...(q.seven ? ['Siete contra siete'] : [])];
}
const nombre = (v: Epoca, id: string) => findClub(v.sport, id)?.name ?? '';
/** Quién lo ganó de verdad. */
const fue = (v: Epoca) => (v.real.both ? `Lo compartieron ${nombre(v, v.real.champ)} y ${nombre(v, v.real.runner!)}: ${v.real.score!.replace('-', ' a ')} en la final.` : v.real.runner ? `Lo ganó ${nombre(v, v.real.champ)}: ${v.real.score} a ${nombre(v, v.real.runner)} en la final.` : `Lo ganó ${nombre(v, v.real.champ)}, primero en la tabla.`);
/** Si terminó como en la realidad o si cambió la historia. */
const historia = (v: Epoca, l: League) => (l.champion === v.real.champ || (v.real.both && l.champion === v.real.runner) ? `Igual que en ${v.year}: ganó ${nombre(v, l.champion)}.` : v.real.both ? `Cambió la historia: en ${v.year} lo habían compartido ${nombre(v, v.real.champ)} y ${nombre(v, v.real.runner!)}.` : `Cambió la historia: en ${v.year} lo había ganado ${nombre(v, v.real.champ)}.`);
/** De dónde salen los jugadores de un equipo: si estaban de verdad ese año o si no se sabe quiénes eran. */
function quienes(v: Epoca, id: string): string {
    const n = epocaCount(v.sport, v.id, id), day = v.shape.seven ? 7 : v.sport === 'rugby' ? 15 : 11;
    return n >= day ? `Son los jugadores que tenía en ${v.year}. Las valoraciones son una estimación nuestra.` : n ? `De ${v.year} conocemos a ${n}. Los demás son inventados.` : `No encontramos la lista de ${v.year}: los jugadores son inventados.`;
}
/** Se puede jugar con los equipos de hoy si todos siguen existiendo. */
const siguen = (v: Epoca) => !v.teams.some(yaNoJuega);

export default function Vintage({ sport, leagues, own, prefs, onPrefs, onChange, onBack }: { sport: Sport; leagues: League[]; own: Club[]; prefs: Prefs; onPrefs: (p: Prefs) => void; onChange: (l: League[]) => void; onBack: () => void }) {
    const list = leagues.filter((q) => q.shape?.old && !q.guests?.length), all = vintageFor(sport), fams = (Object.keys(FAMILY) as Family[]).filter((f) => all.some((v) => v.family === f));
    const [open, setOpen] = useState<string | null>(null), [pick, setPick] = useState<Epoca | null>(null), [fam, setFam] = useState<Family | 'mis'>(list.length ? 'mis' : fams[0]), l = list.find((q) => q.id === open), v = l && vintageById(l.shape!.old!);
    const shut = () => pasar(() => { setOpen(null); setPick(null); }, true);
    useBack(l || pick ? shut : null);
    const [bin, ask] = useBorrar();
    if (l) return <LeagueView key={l.id} l={l} own={own} onBack={shut} onChange={(q) => onChange(leagues.map((x) => (x.id === q.id ? q : x)))} onDelete={() => { onChange(leagues.filter((x) => x.id !== l.id)); setOpen(null); setFam(list.length > 1 ? 'mis' : fams[0]); }}
        about={v && { title: 'Cómo era', body: <><p>{v.how}</p><p>{fue(v)}</p></> }} end={v && <><p className={s.note}>{historia(v, l)}</p><button type="button" className={s.alt} onClick={() => pasar(() => { setOpen(null); setPick(v); }, true)}>Jugarlo otra vez</button></>}
        edit={<EditLeague l={l} own={own} onChange={(q) => onChange(leagues.map((x) => (x.id === q.id ? q : x)))} />} />;
    if (pick) return <Ficha v={pick} prefs={prefs} onPrefs={onPrefs} onBack={shut} onPlay={(q) => pasar(() => { onChange([q, ...leagues]); setPick(null); setFam('mis'); setOpen(q.id); })} />;
    const won = new Set(list.filter((q) => q.champion && q.humans.includes(q.champion)).map((q) => q.shape!.old));
    const now = fam === 'mis' && !list.length ? fams[0] : fam;
    return <section className={`${s.form} ${n.wide}`}>
        <header className={s.bar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>Vintage</h2></header>
        <nav className={`${k.sub} ${n.fams}`} aria-label="Torneos">{[...(list.length ? [['mis', 'Mis torneos'] as const] : []), ...fams.map((f) => [f, FAMILY[f]] as const)].map(([id, label]) => <button key={id} type="button" aria-current={now === id ? 'page' : undefined} onClick={() => setFam(id)}><span>{label}</span></button>)}</nav>
        {now === 'mis' ? <><ul key="mis" className={s.saves}>{list.map((q) => { const e = vintageById(q.shape!.old!), g = nextGame(q), one = q.humans[0]; return <li key={q.id}><button type="button" onClick={() => pasar(() => setOpen(q.id))}>{one && clubIn(q, one, own) && <Crest {...clubIn(q, one, own)!} size={30} />}<strong>{q.name}</strong><small>{one && clubIn(q, one, own) && `${clubIn(q, one, own)!.name} · `}{q.champion ? `Campeón: ${clubIn(q, q.champion, own)?.name ?? '-'}` : g?.label ?? e?.span}</small></button>{bin(q.name, () => onChange(leagues.filter((x) => x.id !== q.id)))}</li>; })}</ul>{ask}</>
            : <ul key={now} className={n.cards}>{all.filter((q) => q.family === now).map((q, i) => { const c = findClub(sport, q.real.champ)!; return <li key={q.id} style={{ '--i': i } as React.CSSProperties}><button type="button" onClick={() => pasar(() => setPick(q))}>
                <b>{q.year}</b><span><strong>{q.name}</strong><small>{q.gender === 'f' && sport === 'hockey' ? 'Femenino' : sport === 'hockey' ? 'Masculino' : q.span === q.year ? `${q.teams.length} equipos` : q.span}{won.has(q.id) && ' · Ya lo ganaste'}</small></span><Crest id={c.id} name={c.name} kit={c.kit} size={38} /></button></li>; })}</ul>}
    </section>;
}

/** Un torneo por dentro: cómo era, quiénes estaban y con quién jugarlo. */
function Ficha({ v, prefs, onPrefs, onBack, onPlay }: { v: Epoca; prefs: Prefs; onPrefs: (p: Prefs) => void; onBack: () => void; onPlay: (l: League) => void }) {
    const arg = v.teams.find((id) => /^(nat|nc|nd)-arg$|^club-jaguares$/.test(id)), [me, setMe] = useState(arg ?? v.real.champ), [hoy, setHoy] = useState(false), [tune, setTune] = useState(false), [look, setLook] = useState(false);
    const seconds = v.shape.seven ? prefs.seven ?? 180 : prefs.seconds, team = findClub(v.sport, me)!, groups = v.shape.zones ?? [{ name: '', ids: v.teams }];
    const build = (seed: number) => { const { lv, ...rest } = v.shape; return newLeague({ id: `epoca-${v.id}-${seed.toString(36)}`, name: `${v.name} ${v.year}`, sport: v.sport, gender: v.gender, teams: v.teams, humans: [me], legs: v.legs, playoff: v.playoff, difficulty: prefs.difficulty, seconds, shape: hoy ? rest : { ...rest, lv } }, seed); };
    const play = () => onPlay(build(freshSeed()));
    return <section className={`${s.form} ${n.wide} ${n.sheet}`}>
        <header className={s.bar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>{v.name} {v.year}</h2></header>
        <div className={n.two}>
            <div className={n.about}><p className={n.how}>{v.how}</p><ul className={n.rules}>{reglas(v).map((r) => <li key={r}>{r}</li>)}</ul><p>{fue(v)}</p>
                {siguen(v) && <Stepper label="Planteles" value={hoy ? 'hoy' : 'epoca'} onChange={(x) => setHoy(x === 'hoy')} options={[{ id: 'epoca', label: 'De la época' }, { id: 'hoy', label: 'Los de hoy' }]} />}</div>
            <div className={n.teams} role="radiogroup" aria-label="Con quién jugás">{groups.map((z, i) => <section key={z.name || i} style={{ '--i': i } as React.CSSProperties}>{z.name && <h3>{z.name}</h3>}<div data-cols={groups.length === 1 || undefined}>{z.ids.map((id) => { const c = findClub(v.sport, id)!; return <button key={id} type="button" role="radio" aria-checked={me === id} onClick={() => setMe(id)}><Crest id={id} name={c.name} kit={c.kit} size={26} /><span>{c.name}</span></button>; })}</div></section>)}</div>
        </div>
        <div className={`${s.dock} ${n.dock}`}><button type="button" className={s.alt} onClick={() => setLook(true)}>Ver el plantel</button><button type="button" className={s.alt} onClick={() => setTune(true)}>Dificultad y tiempo</button><button type="button" className={s.go} onClick={play}>Jugar con {team.name}</button></div>
        {look && <TeamSheet sport={v.sport} female={v.gender === 'f'} team={leagueTeam(build(1), me, [])} level={hoy ? team.level : v.shape.lv![me]} note={hoy ? undefined : quienes(v, me)} onClose={() => setLook(false)} />}
        {tune && <Sheet title="Cómo se juega" onClose={() => setTune(false)}><MatchPrefs sport={v.sport} prefs={{ ...prefs, seconds }} onChange={(q) => onPrefs({ ...prefs, difficulty: q.difficulty, ...(v.shape.seven ? { seven: q.seconds } : { seconds: q.seconds }) })} times={v.shape.seven ? SEVEN_TIME : undefined} /></Sheet>}
    </section>;
}
