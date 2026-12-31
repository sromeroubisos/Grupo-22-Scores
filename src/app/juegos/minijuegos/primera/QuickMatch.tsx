/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { Fragment, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { awayKit, CLUBS, faceOff, toMatchTeam, toSevenTeam, type Club, type Gender, type Kit, type Sport } from '@/features/primera/data/model';
import { especiales } from '@/features/primera/data/especiales';
import { uniones } from '@/features/primera/data/uniones';
import { zoneOf } from '@/features/primera/data/leagues';
import { esClasico, rivalDe } from '@/features/primera/data/clasicos';
import { norm } from '@/features/primera/data/paises';
import { listed } from '@/features/primera/data/regions';
import { difficultiesOf, type Difficulty } from '@/features/primera/match/core';
import { Escala } from './escala';
import { Figuras, useCompu } from './Figuras';
import { fondo } from './fondo';
import MatchScreen from './MatchScreen';
import { viaja } from '@/features/primera/daily/reto';
import { MandarReto } from './RetoMode';
import { Arrow, Sheet, Stepper } from './menu';
import { PaisPicker } from './Paises';
import { pasar } from './paso';
import type { Prefs } from './storage';
import { teamFlag } from '@/features/primera/data/flags';
import { Shirt, warmShirt } from './Shirt';
import { BigCrest, Crest, LENGTHS, Radio } from './ui';
import s from './game.module.css';
import k from './menu.module.css';
import f3 from './figuras.module.css';

export const SEVEN_TIME = [{ id: '120', label: '2 min' }, { id: '180', label: '3 min' }, { id: '240', label: '4 min' }];
export { norm };

/** Buscador de equipos: el mismo para partido rápido y para armar ligas. */
export function TeamPicker({ pin, among, just, level, rotulo = 'Los del torneo', sport, gender, value, onPick, own, only, skip, tall }: { /** Uno que va primero en todas las listas. */ pin?: Club; /** Solo se puede elegir entre estos. */ just?: string[]; /** Cuánto valen, si en ese torneo rinden distinto. */ level?: (c: Club) => number; /** Los que ya juegan ese torneo: van primero, en su propia lista. */ among?: string[]; /** Cómo se llama esa lista. */ rotulo?: string; /** Un grupo que no se ofrece. */ skip?: Club['group']; sport: Sport; gender: Gender; value?: string | string[]; onPick: (c: Club) => void; own: Club[]; only?: Club['group']; tall?: boolean }) {
    const [group, setGroup] = useState<Club['group'] | 'torneo'>(among ? 'torneo' : only ?? (skip === 'sel' ? 'club' : 'sel')), [q, setQ] = useState(''), [more, setMore] = useState(false);
    const all = useMemo(() => [...own, ...CLUBS[sport]].filter((c) => c.gender === gender && (!only || c.group === only) && c.group !== skip && (!just || just.includes(c.id))).map((c) => (level ? { ...c, level: level(c) } : c)), [sport, gender, own, only, skip, just, level]);
    const groups = ([...(among ? [['torneo', rotulo]] : []), ['sel', 'Selecciones'], ['pro', 'Franquicias'], ['club', 'Clubes'], ['propio', 'Propios']] as [Club['group'] | 'torneo', string][]).filter(([g]) => g === 'torneo' || all.some((c) => c.group === g));
    const found = all.filter((c) => (q ? norm(`${c.name} ${zoneOf(c.id)}`).includes(norm(q)) : group === 'torneo' ? among?.includes(c.id) : c.group === (groups.some(([g]) => g === group) ? group : groups[0]?.[0]))).sort(listed(sport)), list = more ? found : found.slice(0, 120);
    const on = (id: string) => (Array.isArray(value) ? value.includes(id) : value === id);
    return <div className={s.picker} data-tall={tall || undefined}>
        <div className={s.pickHead}>
            {groups.length > 1 && <Radio label="Grupo" value={group} onChange={(v) => { setGroup(v as Club['group'] | 'torneo'); setQ(''); }} options={groups.map(([id, label]) => ({ id, label }))} />}
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre o zona" aria-label="Buscar equipo por nombre o zona" />
        </div>
        <ul>{[...(pin && (!q || norm(pin.name).includes(norm(q))) ? [pin] : []), ...list].map((c) => <li key={c.id}><button type="button" aria-pressed={on(c.id)} onClick={() => onPick(c)}><Crest id={c.id} name={c.name} kit={c.kit} size={34} /><span>{c.name}{c === pin && <small>Mi Club</small>}</span><b>{c.level}</b></button></li>)}</ul>
        {found.length > list.length && <button type="button" className={s.alt} onClick={() => setMore(true)}>Ver los {found.length - list.length} que faltan</button>}
        {!list.length && !pin && <><p className={s.empty}>No hay equipos con ese nombre ni de esa zona.</p><p className={s.empty}>En Crear podés cambiarles el nombre a los clubes.</p></>}
    </div>;
}

const SHIRT = 150;
interface Gone { club: Club; kit: Kit; /** 1: se corre a la izquierda; -1: a la derecha. */ by: number; n: number; on: boolean }

export default function QuickMatch({ sport, own, prefs, onPrefs, onBack, seven, extra, fav, nombre = '' }: { /** Cómo te llamás: va en el desafío que mandes. */ nombre?: string; /** Lo que va a la derecha del título. */ extra?: ReactNode; /** Siete contra siete. */ seven?: boolean; /** El club que dirigís, o tu favorito: se arranca con su clásico. */ fav?: Club; sport: Sport; own: Club[]; prefs: Prefs; onPrefs: (p: Prefs) => void; onBack: () => void }) {
    const pick = (g: Gender, i: number) => CLUBS[sport].filter((c) => c.gender === g && c.group === 'sel').sort((a, b) => b.level - a.level)[i];
    const first: Gender = sport === 'hockey' ? 'f' : 'm';
    const [gender, setGender] = useState<Gender>(!seven && fav ? fav.gender : first);
    /** El primer partido va en Fácil, corto y contra un rival más flojo. Se puede cambiar. */
    const [fresh, setFresh] = useState(!prefs.met && !seven);
    const [teams, setTeams] = useState<[Club, Club]>(() => !seven && fav ? [fav, rivalDe(sport, fav)] : [CLUBS[sport].find((c) => c.name === 'Argentina' && c.gender === first && c.group === 'sel') ?? pick(first, 0), pick(first, !prefs.met && !seven ? 16 : 2)]);
    const [side, setSide] = useState<0 | 1>(0);
    /** Ya eligió al rival: no se lo cambia más. */
    const [eligio, setEligio] = useState(!!seven);
    /** El equipo que se está yendo de cada lado y para dónde se mueve la fila. */
    const [gone, setGone] = useState<[Gone | null, Gone | null]>([null, null]);
    /** De qué lado está abierta la lista de equipos. */
    const [open, setOpen] = useState<0 | 1 | null>(null);
    const [seed, setSeed] = useState<number | null>(null), compu = useCompu();
    /** Los planteles solo hacen falta para pararlos frente a la tribuna. */
    const parados = useMemo(() => (compu ? teams.map((c) => (seven ? toSevenTeam(c) : toMatchTeam(sport, c)).players) : null), [compu, teams, seven, sport]);
    /** Los de al lado, por nivel, adentro del mismo grupo: a esos llevan las flechas. */
    const beside = (i: 0 | 1, by: number) => { const l = [...own, ...(teams[i].group === 'esp' ? especiales(sport) : teams[i].group === 'uni' ? uniones(sport) : CLUBS[sport])].filter((c) => c.gender === gender && c.group === teams[i].group).sort(listed(sport)); return l[(l.findIndex((c) => c.id === teams[i].id) + by + l.length * 4) % l.length]; };
    const near = seed === null ? ([0, 1] as const).flatMap((i) => [-1, 1].map((by) => ({ i, c: beside(i, by) }))).filter((q) => q.c) : [];
    /** Al cambiar tu equipo, enfrente se pone su clásico, salvo que ya hayas elegido con quién. */
    const versus = (i: 0 | 1, c: Club) => (i === side && !eligio ? rivalDe(sport, c) : null);
    useEffect(() => {
        const warm = (kit: Kit, c: Club) => warmShirt(kit, gender === 'f', teamFlag(c.id) ? undefined : c.name, SHIRT, sport);
        for (const { i, c } of near) { const rival = i ? null : versus(0, c); warm(i ? awayKit(teams[0].kit, c.kit) : c.kit, c); if (rival) warm(awayKit(c.kit, rival.kit), rival); } // eslint-disable-next-line react-hooks/exhaustive-deps -- alcanza con los equipos: los vecinos salen de ellos
    }, [teams, gender, sport]);
    const clasico = !seven && esClasico(sport, teams[0].id, teams[1].id);
    const again = () => pasar(() => setSeed(Math.floor(Math.random() * 2 ** 31))), team = (c: Club) => (seven ? toSevenTeam(c) : toMatchTeam(sport, c)), seconds = seven ? prefs.seven ?? 180 : prefs.seconds;
    if (seed !== null) { const f = faceOff(sport, team(teams[0]), team(teams[1])); return <Escala local={f.local}><MatchScreen key={seed} sport={sport} home={f.home} away={f.away} human={side} difficulty={prefs.difficulty} seconds={seconds} knockout={seven} title={seven ? 'Seven' : clasico ? 'El clásico' : undefined} seed={seed} weather={prefs.lluvia ? 'lluvia' : 'seco'} female={gender === 'f'} reto={teams.every((c) => viaja(sport, c)) ? (score) => <MandarReto suelto label="Desafiar a un amigo" reto={{ sport, seven: !!seven, home: teams[0].id, away: teams[1].id, side, seed, difficulty: prefs.difficulty, seconds, lluvia: !!prefs.lluvia, score, de: nombre }} /> : undefined} onAgain={(easy) => { if (easy) onPrefs({ ...prefs, difficulty: 'facil' }); again(); }} onEnd={() => pasar(() => setSeed(null), true)} onQuit={() => pasar(() => setSeed(null), true)} /></Escala>; }
    const same = teams[0].id === teams[1].id;
    const diff = fresh ? 'facil' : prefs.difficulty, secs = fresh ? 240 : seconds;
    const set = (p: Partial<Prefs>) => { onPrefs({ ...prefs, ...(fresh ? { difficulty: 'facil' as const, seconds: 240 } : {}), ...p }); setFresh(false); };
    const kitOf = (i: 0 | 1): Kit => (i ? awayKit(teams[0].kit, teams[1].kit) : teams[0].kit);
    const put = (i: 0 | 1, c: Club, by = 1) => {
        const rival = versus(i, c), next: [Club, Club] = i ? [rival ?? teams[0], c] : [c, rival ?? teams[1]]; if (i !== side) setEligio(true);
        setGone((g) => g.map((q, j) => (next[j].id === teams[j].id ? q : { club: teams[j], kit: kitOf(j as 0 | 1), by, n: (q?.n ?? 0) + 1, on: true })) as [Gone | null, Gone | null]);
        setTeams(next);
    };
    const left = (i: 0 | 1) => setGone((g) => { const o = g[i] && { ...g[i], on: false }; return i ? [g[0], o] : [o, g[1]]; });
    const card = (i: 0 | 1, c: Club, kit: Kit) => <><BigCrest id={c.id} name={c.name} kit={c.kit} />{parados ? (c.id === teams[i].id && <Figuras sport={sport} female={gender === 'f'} kit={kit} players={parados[i]} />) : <Shirt sport={sport} kit={kit} female={gender === 'f'} name={teamFlag(c.id) ? undefined : c.name} size={SHIRT} />}<span><strong>{c.name}</strong><span>{i ? 'Visitante' : 'Local'} · {c.level}</span></span></>;
    const turn = (i: 0 | 1, by: number) => put(i, beside(i, by), by);
    const pantalla = <section className={k.match}>
        <header><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>{seven ? 'Seven' : 'Partido rápido'}</h2>{extra}</header>
        <div className={k.face}>{([0, 1] as const).map((i) => <Fragment key={i}>{i === 1 && <b data-clasico={clasico || undefined}><span aria-hidden="true">vs</span>{clasico && <small>El clásico</small>}</b>}
            {/* La que sale es la misma tarjeta que ya estaba, con su clave: así la camiseta no se vuelve a armar. */}
            <div className={k.half} data-me={side === i || undefined}>
                <button type="button" className={k.turn} aria-label={`${i ? 'Visitante' : 'Local'}: equipo anterior`} onClick={() => turn(i, -1)}><Arrow back /></button>
                <button type="button" className={k.who} aria-live="polite" onClick={() => setOpen(i)}>{[...(gone[i]?.on ? [gone[i].club] : []), teams[i]].map((c) => { const out = c.id !== teams[i].id; return <span key={c.id} className={k.card} data-figuras={compu || undefined} data-out={out || undefined} data-in={(!out && !!gone[i]) || undefined} style={{ '--by': gone[i]?.by ?? 1 } as CSSProperties} aria-hidden={out || undefined} onAnimationEnd={out ? () => left(i) : undefined}>{card(i, c, out ? gone[i]!.kit : kitOf(i))}</span>; })}</button>
                <button type="button" className={k.turn} aria-label={`${i ? 'Visitante' : 'Local'}: equipo siguiente`} onClick={() => turn(i, 1)}><Arrow /></button>
                {compu && <div className={f3.fila}>{[-3, -2, -1, 0, 1, 2, 3].map((by) => { const c = by ? beside(i, by) : teams[i]; return !c ? null : by ? <button key={by} type="button" aria-label={`${i ? 'Visitante' : 'Local'}: ${c.name}`} title={c.name} onClick={() => put(i, c, Math.sign(by))}><Crest id={c.id} name={c.name} kit={c.kit} size={36} /></button> : <span key={by} aria-hidden="true"><Crest id={c.id} name={c.name} kit={c.kit} size={50} /></span>; })}</div>}
            </div></Fragment>)}</div>
        <div className={k.opts}>
            <Stepper label="Jugás con" value={String(side)} onChange={(v) => setSide(Number(v) as 0 | 1)} options={[{ id: '0', label: teams[0].short }, { id: '1', label: teams[1].short }]} />
            <Stepper label="Rama" value={gender} onChange={(g) => { setGender(g as Gender); const a = pick(g as Gender, 0); setGone([null, null]); setTeams([a, seven ? pick(g as Gender, 1) : rivalDe(sport, a)]); }} options={[{ id: 'f', label: 'Femenino' }, { id: 'm', label: 'Masculino' }]} />
            <Stepper label="Dificultad" value={diff} onChange={(v) => set({ difficulty: v as Difficulty })} options={difficultiesOf(sport)} />
            <Stepper label="Duración" value={String(secs)} onChange={(v) => set(seven ? { seven: Number(v) } : { seconds: Number(v) })} options={seven ? SEVEN_TIME : LENGTHS} />
            <Stepper label="Clima" value={prefs.lluvia ? 'lluvia' : 'seco'} onChange={(v) => onPrefs({ ...prefs, lluvia: v === 'lluvia' })} options={[{ id: 'seco', label: 'Seco' }, { id: 'lluvia', label: 'Lluvia' }]} />
        </div>
        <div className={k.play}><button type="button" className={s.go} disabled={same} onClick={() => { if (!prefs.met && !seven) onPrefs({ ...prefs, met: true, ...(fresh ? { difficulty: 'facil', seconds: 240 } : {}) }); again(); }}>{same ? 'Elegí dos equipos distintos' : 'Jugar'}</button></div>
        {open !== null && <Sheet wide title={open ? 'Equipo visitante' : 'Equipo local'} onClose={() => setOpen(null)}><PaisPicker sport={sport} gender={gender} own={own} value={teams[open].id} onPick={(c) => { put(open, c); setOpen(null); }} /></Sheet>}
    </section>;
    return compu ? <div className={`${k.foto} ${k.vest}`} data-elige style={fondo(sport, 5)}>{pantalla}</div> : pantalla;
}
