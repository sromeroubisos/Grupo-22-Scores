/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { CLUBS, toMatchTeam, type Sport } from '@/features/primera/data/model';
import { PRACTICES, type Practice } from '@/features/primera/match/core';
import { GESTOS, type GestoId } from '@/features/primera/match/gestos';
import { TodosLosBotones } from './Botones';
import Guide from './Guide';
import { WORDS, type Chapter } from './guideText';
import { rotulo } from '@/features/primera/match/mando';
import { laMarca } from './joystick';
import { ElJoystick, useCambio } from './ConfigurarJoystick';
import CambiarTeclas from './CambiarTeclas';
import { alDia } from './teclas';
import MatchScreen, { doneSteps, gestosHechos, GOAL, HELP, STEPS } from './MatchScreen';
import { Rail, Sheet, type IconName } from './menu';
import s from './game.module.css';
import k from './menu.module.css';
import m from './modes.module.css';
import b from './botones.module.css';

type Part = 'cancha' | 'jugadas' | 'controles' | 'glosario' | 'reglas' | 'motor' | 'modos';
const CHAPTERS: Partial<Record<Part, [title: string, id: Chapter][]>> = { reglas: [['Reglas', 'reglas']], motor: [['Partido', 'motor']], modos: [['Los modos', 'modos'], ['El club', 'club']] };
const PARTS: { id: Part; label: string; icon: IconName }[] = [
    { id: 'cancha', label: 'Lecciones', icon: 'camiseta' }, { id: 'jugadas', label: 'Práctica', icon: 'historia' }, { id: 'controles', label: 'Botones', icon: 'ajustes' }, { id: 'reglas', label: 'Reglas', icon: 'tabla' },
    { id: 'glosario', label: 'Glosario', icon: 'club' }, { id: 'motor', label: 'Partido', icon: 'tactica' }, { id: 'modos', label: 'Modos', icon: 'ranking' },
];
const coarse = () => matchMedia('(pointer: coarse)').matches;

/** El tutorial: las lecciones de cancha, las jugadas para practicar y cómo funciona cada cosa. */
export default function PracticeMode({ sport, onDebut, onPlay, onBack }: { sport: Sport; /** El partido tutorial, otra vez. */ onDebut: () => void; onPlay: () => void; onBack: () => void }) {
    const [on, setOn] = useState<{ id: Practice; label: string; seed: number; from?: number; gesto?: GestoId } | null>(null);
    const cambio = useCambio(), [teclas, setTeclas] = useState(false);
    const [part, setPart] = useState<Part>('cancha'), [done, setDone] = useState(() => doneSteps(sport)), [salen, setSalen] = useState(() => gestosHechos(sport));
    const gender = sport === 'hockey' ? 'f' : 'm', team = (id: string) => toMatchTeam(sport, CLUBS[sport].find((c) => c.id === id)!), guide = on?.from !== undefined || !!on?.gesto;
    const quit = () => { setDone(doneSteps(sport)); setSalen(gestosHechos(sport)); setOn(null); };
    const elegir = (q: { id: GestoId; title: string }) => setOn({ id: 'cancha', label: q.title, seed: 31 + (on?.seed ?? 0), gesto: q.id });
    /** El que viene después en la lista y todavía no salió. */
    const sigue = () => { const l = GESTOS[sport], at = l.findIndex((q) => q.id === on?.gesto), ya = gestosHechos(sport); return [...l.slice(at + 1), ...l.slice(0, at)].find((q) => !ya.includes(q.id)); };
    if (on) return <MatchScreen guide={guide} first={on.from} gesto={on.gesto} onSigue={on.gesto ? () => { const q = sigue(); if (q) elegir(q); else quit(); } : undefined} key={on.seed} sport={sport} home={team(sport === 'hockey' ? 'nd-arg' : 'nat-arg')} away={team(sport === 'hockey' ? 'nd-uru' : 'nat-uru')} human={0} difficulty="facil" seconds={600} seed={on.seed} female={gender === 'f'} practice={on.label} drill={on.id} onEnd={guide && !on.gesto ? onPlay : quit} onQuit={quit} />;
    const steps = STEPS[sport], next = steps.findIndex((q) => !done.includes(q[0])), begin = (from: number) => setOn({ id: 'cancha', label: 'Tutorial', seed: 22, from });
    return <section className={k.hub}>
        <header className={k.hubBar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>Tutorial</h2></header>
        <Rail<Part> label="Partes del tutorial" value={part} onChange={setPart} items={PARTS} />
        <div key={part} className={k.pane}>
            {part === 'cancha' && <div className={k.wide}><p className={k.top}>{GOAL[sport]}</p>
                <ol className={m.steps}>{steps.map(([id, title], i) => <li key={id}><button type="button" data-done={done.includes(id) || undefined} onClick={() => begin(i)}><b>{i + 1}</b><strong>{title}</strong><small>{done.includes(id) ? 'Hecha' : 'Sin hacer'}</small></button></li>)}</ol>
                <button type="button" className={s.go} onClick={() => begin(Math.max(0, next))}>{next < 0 ? 'Hacerlas de nuevo' : next === 0 ? 'Empezar' : `Seguir por la ${next + 1}`}</button> <button type="button" className={s.alt} onClick={onDebut}>Partido tutorial</button></div>}
            {part === 'jugadas' && <><div className={m.gestos} role="group" aria-label="De a un gesto, hasta que salga">{GESTOS[sport].map((q) => <button key={q.id} type="button" data-done={salen.includes(q.id) || undefined} onClick={() => elegir(q)}><strong>{q.title}</strong><small>{salen.includes(q.id) ? 'Te sale' : 'Practicar'}</small></button>)}</div><div className={m.drills}>{PRACTICES[sport].map((p) => <button key={p.id} type="button" onClick={() => setOn({ id: p.id, label: p.label, seed: Math.floor(Math.random() * 2 ** 31) })}><strong>{p.label}</strong><span>{p.hint}</span></button>)}</div></>}
            {part === 'controles' && <>{!coarse() && <section className={b.mando} aria-label="Teclado"><div><strong>Teclado</strong><button type="button" onClick={() => setTeclas(true)}>Cambiar las teclas</button></div></section>}{teclas && <Sheet wide title="Teclas" onClose={() => setTeclas(false)}><CambiarTeclas sport={sport} /></Sheet>}<ElJoystick sport={sport} /><TodosLosBotones key={cambio} sport={sport} /><table className={m.keys}>{!coarse() && <thead><tr><td /><th scope="col">Teclado</th><th scope="col">Joystick</th></tr></thead>}<tbody>{HELP[sport].filter((q) => !coarse() || q[3]).map(([what, key, pad, touch]) => <tr key={what}><th scope="row">{what}</th>{coarse() ? <td>{touch}</td> : <><td>{alDia(key, sport) || '-'}</td><td>{rotulo(pad, laMarca())}</td></>}</tr>)}</tbody></table></>}
            {part === 'glosario' && <><dl className={m.words}>{WORDS[sport].map(([w, d]) => <div key={w}><dt>{w}</dt><dd>{d}</dd></div>)}</dl><p className={s.note}>La forma de correr y de patear sale de movimientos de personas reales: mocap.cs.cmu.edu, base creada con fondos de la NSF (EIA-0196217).</p></>}
            {CHAPTERS[part]?.map(([title, id], _, l) => <div key={id} className={m.chapter}>{l.length > 1 && <h3>{title}</h3>}<Guide sport={sport} chapter={id} /></div>)}
        </div>
    </section>;
}
