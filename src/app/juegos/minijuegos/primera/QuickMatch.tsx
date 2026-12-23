'use client';

import { Fragment, useMemo, useState, type ReactNode } from 'react';
import { awayKit, CLUBS, toMatchTeam, toSevenTeam, type Club, type Gender, type Sport } from '@/features/primera/data/model';
import { zoneOf } from '@/features/primera/data/leagues';
import { DIFFICULTIES, type Difficulty } from '@/features/primera/match/core';
import MatchScreen from './MatchScreen';
import { Arrow, Sheet, Stepper } from './menu';
import type { Prefs } from './storage';
import { teamFlag } from '@/features/primera/data/flags';
import { Shirt } from './Shirt';
import { BigCrest, Crest, LENGTHS, Radio } from './ui';
import s from './game.module.css';
import k from './menu.module.css';

export const SEVEN_TIME = [{ id: '120', label: '2 min' }, { id: '180', label: '3 min' }, { id: '240', label: '4 min' }];
const norm = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Buscador de equipos: el mismo para partido rápido y para armar ligas. */
export function TeamPicker({ sport, gender, value, onPick, own, only, skip, tall }: { /** Un grupo que no se ofrece. */ skip?: Club['group']; sport: Sport; gender: Gender; value?: string | string[]; onPick: (c: Club) => void; own: Club[]; only?: Club['group']; tall?: boolean }) {
    const [group, setGroup] = useState<Club['group']>(only ?? (skip === 'sel' ? 'club' : 'sel')), [q, setQ] = useState(''), [more, setMore] = useState(false);
    const all = useMemo(() => [...own, ...CLUBS[sport]].filter((c) => c.gender === gender && (!only || c.group === only) && c.group !== skip), [sport, gender, own, only, skip]);
    const groups = ([['sel', 'Selecciones'], ['pro', 'Franquicias'], ['club', 'Clubes'], ['propio', 'Propios']] as [Club['group'], string][]).filter(([g]) => all.some((c) => c.group === g));
    const found = all.filter((c) => (q ? norm(`${c.name} ${zoneOf(c.id)}`).includes(norm(q)) : c.group === (groups.some(([g]) => g === group) ? group : groups[0]?.[0]))).sort((a, b) => b.level - a.level || a.name.localeCompare(b.name)), list = more ? found : found.slice(0, 120);
    const on = (id: string) => (Array.isArray(value) ? value.includes(id) : value === id);
    return <div className={s.picker} data-tall={tall || undefined}>
        <div className={s.pickHead}>
            {groups.length > 1 && <Radio label="Grupo" value={group} onChange={(v) => { setGroup(v as Club['group']); setQ(''); }} options={groups.map(([id, label]) => ({ id, label }))} />}
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre o zona" aria-label="Buscar equipo por nombre o zona" />
        </div>
        <ul>{list.map((c) => <li key={c.id}><button type="button" aria-pressed={on(c.id)} onClick={() => onPick(c)}><Crest id={c.id} name={c.name} kit={c.kit} size={34} /><span>{c.name}</span><b>{c.level}</b></button></li>)}</ul>
        {found.length > list.length && <button type="button" className={s.alt} onClick={() => setMore(true)}>Ver los {found.length - list.length} que faltan</button>}
        {!list.length && <p className={s.empty}>No hay equipos con ese nombre ni de esa zona.</p>}
    </div>;
}

export default function QuickMatch({ sport, own, prefs, onPrefs, onBack, seven, extra, fav }: { /** Lo que va a la derecha del título. */ extra?: ReactNode; /** Siete contra siete. */ seven?: boolean; /** El club favorito: se arranca con ese. */ fav?: Club; sport: Sport; own: Club[]; prefs: Prefs; onPrefs: (p: Prefs) => void; onBack: () => void }) {
    const pick = (g: Gender, i: number) => CLUBS[sport].filter((c) => c.gender === g && c.group === 'sel').sort((a, b) => b.level - a.level)[i];
    const first: Gender = sport === 'hockey' ? 'f' : 'm';
    const [gender, setGender] = useState<Gender>(!seven && fav ? fav.gender : first);
    /** El primer partido va en Fácil, corto y contra un rival más flojo. Se puede cambiar. */
    const [fresh, setFresh] = useState(!prefs.met && !seven);
    const [teams, setTeams] = useState<[Club, Club]>(() => !seven && fav ? [fav, CLUBS[sport].filter((c) => c.gender === fav.gender && c.group === fav.group && c.id !== fav.id).sort((a, b) => Math.abs(a.level - fav.level) - Math.abs(b.level - fav.level) || a.name.localeCompare(b.name))[0]] : [CLUBS[sport].find((c) => c.name === 'Argentina' && c.gender === first && c.group === 'sel') ?? pick(first, 0), pick(first, !prefs.met && !seven ? 16 : 2)]);
    const [side, setSide] = useState<0 | 1>(0);
    /** De qué lado está abierta la lista de equipos. */
    const [open, setOpen] = useState<0 | 1 | null>(null);
    const [seed, setSeed] = useState<number | null>(null);
    const again = () => setSeed(Math.floor(Math.random() * 2 ** 31)), team = (c: Club) => (seven ? toSevenTeam(c) : toMatchTeam(sport, c)), seconds = seven ? prefs.seven ?? 180 : prefs.seconds;
    if (seed !== null) return <MatchScreen key={seed} sport={sport} home={team(teams[0])} away={team(teams[1])} human={side} difficulty={prefs.difficulty} seconds={seconds} knockout={seven} title={seven ? 'Seven' : undefined} seed={seed} female={gender === 'f'} onAgain={(easy) => { if (easy) onPrefs({ ...prefs, difficulty: 'facil' }); again(); }} onEnd={() => setSeed(null)} onQuit={() => setSeed(null)} />;
    const same = teams[0].id === teams[1].id;
    const diff = fresh ? 'facil' : prefs.difficulty, secs = fresh ? 240 : seconds;
    const set = (p: Partial<Prefs>) => { onPrefs({ ...prefs, ...(fresh ? { difficulty: 'facil' as const, seconds: 240 } : {}), ...p }); setFresh(false); };
    const put = (i: 0 | 1, c: Club) => setTeams((t) => (i ? [t[0], c] : [c, t[1]]));
    /** Las flechas pasan al equipo de al lado, por nivel, adentro del mismo grupo. */
    const turn = (i: 0 | 1, by: number) => { const l = [...own, ...CLUBS[sport]].filter((c) => c.gender === gender && c.group === teams[i].group).sort((a, b) => b.level - a.level || a.name.localeCompare(b.name)); put(i, l[(l.findIndex((c) => c.id === teams[i].id) + by + l.length) % l.length]); };
    return <section className={k.match}>
        <header><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>{seven ? 'Seven' : 'Partido rápido'}</h2>{extra}</header>
        <div className={k.face}>{([0, 1] as const).map((i) => <Fragment key={i}>{i === 1 && <b aria-hidden="true">vs</b>}
            <div className={k.half} data-me={side === i || undefined}>
                <button type="button" className={k.turn} aria-label={`${i ? 'Visitante' : 'Local'}: equipo anterior`} onClick={() => turn(i, -1)}><Arrow back /></button>
                <button type="button" className={k.who} aria-live="polite" onClick={() => setOpen(i)}><BigCrest id={teams[i].id} name={teams[i].name} kit={teams[i].kit} /><Shirt sport={sport} kit={i ? awayKit(teams[0].kit, teams[1].kit) : teams[0].kit} female={gender === 'f'} name={teamFlag(teams[i].id) ? undefined : teams[i].name} size={150} /><span><strong>{teams[i].name}</strong><span>{i ? 'Visitante' : 'Local'} · {teams[i].level}</span></span></button>
                <button type="button" className={k.turn} aria-label={`${i ? 'Visitante' : 'Local'}: equipo siguiente`} onClick={() => turn(i, 1)}><Arrow /></button>
            </div></Fragment>)}</div>
        <div className={k.opts}>
            <Stepper label="Jugás con" value={String(side)} onChange={(v) => setSide(Number(v) as 0 | 1)} options={[{ id: '0', label: teams[0].short }, { id: '1', label: teams[1].short }]} />
            <Stepper label="Rama" value={gender} onChange={(g) => { setGender(g as Gender); setTeams([pick(g as Gender, 0), pick(g as Gender, 1)]); }} options={[{ id: 'f', label: 'Femenino' }, { id: 'm', label: 'Masculino' }]} />
            <Stepper label="Dificultad" value={diff} onChange={(v) => set({ difficulty: v as Difficulty })} options={DIFFICULTIES} />
            <Stepper label="Duración" value={String(secs)} onChange={(v) => set(seven ? { seven: Number(v) } : { seconds: Number(v) })} options={seven ? SEVEN_TIME : LENGTHS} />
        </div>
        <div className={k.play}><button type="button" className={s.go} disabled={same} onClick={() => { if (!prefs.met && !seven) onPrefs({ ...prefs, met: true, ...(fresh ? { difficulty: 'facil', seconds: 240 } : {}) }); again(); }}>{same ? 'Elegí dos equipos distintos' : 'Jugar'}</button></div>
        {open !== null && <Sheet wide title={open ? 'Equipo visitante' : 'Equipo local'} onClose={() => setOpen(null)}><TeamPicker sport={sport} gender={gender} own={own} value={teams[open].id} onPick={(c) => { put(open, c); setOpen(null); }} /></Sheet>}
    </section>;
}
