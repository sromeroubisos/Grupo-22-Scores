/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { clubOf, conContrato, hasPlayoffs, leido, marcha, presentarse, trophies, isReg, type Career } from '@/features/primera/season/club';
import { EXIGENCIAS, LARGO, relacion, SIN_NOMBRE, type Exigencia } from '@/features/primera/season/jefatura';
import { budgetText, enTabla, fansWord, goalAt, goalDone, goalText, trustWord } from '@/features/primera/season/office';
import { aceptar, ligaDe, nivelMio, ofertasDe, terminarSinVos, type Oferta } from '@/features/primera/season/ofertas';
import { Confirm, Sheet, Stepper } from './menu';
import { Trophy } from './CupWon';
import { Shield } from './Shield';
import { Crest } from './ui';
import s from './game.module.css';
import n from './start.module.css';
import m from './modes.module.css';
import j from './jefatura.module.css';

const puesto = (c: Career, pos: number) => (c.closed ? c.closed.pos : pos);
/** Si un objetivo está cumplido hoy. Donde hay playoffs, el título no se gana en la tabla. */
export const cumple = (c: Career, i: number, pos: number) => { const g = c.goals[i], at = puesto(c, pos); return goalDone(g, marcha(c), g.kind === 'puesto' && g.n === 1 && (hasPlayoffs(c) || isReg(c, c.div)) ? ((hasPlayoffs(c) ? c.cup : c.asc)?.out === 'Campeón' ? 1 : 2) : at); };

/** Cómo se llama y cuánto le exigen. Se usa al crear la carrera y en los ajustes. */
export function Datos({ name, modo, pro, onName, onModo }: { /** Si el club es profesional: ahí no esperan a fin de año. */ pro: boolean; name: string; modo: Exigencia; onName: (v: string) => void; onModo: (v: Exigencia) => void }) {
    return <><label className={n.field}>Tu nombre<input value={name} maxLength={LARGO} placeholder={SIN_NOMBRE} autoComplete="off" onChange={(e) => onName(e.target.value)} /></label>
        <Stepper label="Exigencia de la jefatura" value={modo} onChange={(v) => onModo(v as Exigencia)} options={EXIGENCIAS} /><p className={s.note}>{EXIGENCIAS.find((q) => q.id === modo)!.hint}{modo !== 'libre' && <>{' '}{pro ? 'En un club profesional te van advirtiendo, y te pueden despedir a mitad de temporada.' : 'En un club amateur la revisión es una sola, a fin de año.'}</>}</p></>;
}
/** La confianza, como barra. */
export function Relacion({ c }: { c: Career }) {
    return <div className={j.rel}><p><strong>{trustWord(c.trust)}</strong><b>{c.trust} de 100</b></p><i data-mal={c.trust < 35 || undefined} data-duda={(c.trust >= 35 && c.trust < 45) || undefined} aria-hidden="true"><u style={{ width: `${c.trust}%` }} /></i>{c.dt && <small>{relacion(c.dt, c.trust)}</small>}</div>;
}
export function Objetivos({ c, pos }: { c: Career; pos: number }) {
    const run = marcha(c), at = puesto(c, pos);
    return <ul className={s.goalList}>{c.goals.map((g, i) => {
        const now = goalAt(g, run, at), ok = cumple(c, i, pos);
        return <li key={g.kind} data-ok={ok || undefined}><span>{goalText(g, c.sport)}<small>{c.dt && i === 0 ? `Lo principal · ${g.pay} créditos` : `${g.pay} créditos`}</small></span><b>{c.closed ? (ok ? 'Cumplido' : 'No se cumplió') : enTabla(g) ? `Vas ${now}º` : ok ? 'Cumplido' : `${now} de ${g.n}`}</b></li>;
    })}</ul>;
}
/** Con cuánta energía llega el plantel. */
const piernas = (e: number) => (e >= 85 ? 'Entero' : e >= 70 ? 'Bien' : e >= 55 ? 'Cargado' : 'Muy cansado');
/** El perfil: el club, cómo está con la jefatura, el plantel y la hinchada, y lo que ganó. */
function Perfil({ c }: { c: Career }) {
    const l = trophies(c), energia = Math.round(c.squad.reduce((a, p) => a + p.energy, 0) / Math.max(1, c.squad.length)), por = [...new Set(l.map((t) => t.label))].map((label) => ({ label, n: l.filter((t) => t.label === label).length }));
    const cosas: [string, string, number][] = [...(c.ut ? [] : [['Jefatura', trustWord(c.trust), c.trust] as [string, string, number]]), ['Plantel', piernas(energia), energia], ['Hinchada', fansWord(c.fans), c.fans]];
    return <section className={j.perfil} aria-label="Tu perfil">
        <div className={j.quien}><Shield name={c.you.name} kit={c.you.kit} size={84} /><p><strong translate="no">{c.dt?.name ?? c.you.name}</strong><span>{c.dt && <><span translate="no">{c.you.name}</span> · </>}Temporada {c.season}</span></p></div>
        <dl>{cosas.map(([t, como, v]) => <div key={t}><dt>{t}</dt><dd>{como}<b>{v}</b></dd><i data-mal={v < 35 || undefined} data-duda={(v >= 35 && v < 45) || undefined} aria-hidden="true"><u style={{ width: `${v}%` }} /></i></div>)}</dl>
        <div className={j.copas}><h3>Vitrina</h3>{por.length ? <ul>{por.slice(0, 4).map((t) => <li key={t.label}><Trophy kit={c.you.kit} size={46} /><span>{t.label}</span><b>{t.n}</b></li>)}</ul> : <p>Todavía no hay copas.</p>}</div>
    </section>;
}
/** La solapa: quién dirige, qué le piden y dónde estuvo. */
export default function Jefatura({ c, pos }: { c: Career; pos: number }) {
    const d = c.dt;
    return <>
        <Perfil c={c} />
        <div><h3>De la temporada</h3><Objetivos c={c} pos={pos} />{!d && !c.ut && <p className={s.note}>{budgetText(c.trust)}</p>}</div>
        {d && <div><h3>{d.name} y la jefatura</h3><p className={s.note}>{relacion(d, c.trust)}</p><p className={s.note}>{budgetText(c.trust)}</p>
            {d.clubes.length > 0 && <><h3>Clubes que dirigiste</h3><ul className={m.people}>{d.clubes.slice().reverse().map((q) => <li key={q.from}><span className={j.paso}><Shield name={q.name} kit={q.kit} size={30} /><span>{q.name}<small>{q.from === q.to ? `Temporada ${q.from}` : `Temporadas ${q.from} a ${q.to}`}{q.out ? ' · Terminó en despido' : ''}</small></span></span><b>{q.won === 1 ? '1 título' : `${q.won} títulos`}</b></li>)}</ul></>}</div>}
    </>;
}
/** Lo que dice la jefatura al cerrar el año, en una línea. */
export function veredicto(c: Career): string | null {
    if (!c.dt || !c.closed) return null;
    const ok = c.goals.filter((_, i) => cumple(c, i, c.closed!.pos)).length;
    if (c.dt.en) return `Te despidieron en la fecha ${c.dt.en}. El club terminó el año sin vos.`;
    return `Cumpliste ${ok} de ${c.goals.length} objetivos. ${relacion(c.dt, c.trust)}`;
}
/** Los clubes que llaman. Aceptar cierra la etapa en el club de hoy. */
export function Ofertas({ c, onChange, onClose }: { c: Career; onChange: (c: Career) => void; onClose: () => void }) {
    const l = ofertasDe(c), [sel, setSel] = useState<Oferta | null>(null), club = sel && clubOf(c, sel.club), mio = nivelMio(c);
    return <><Sheet title={c.dt?.fuera ? 'Te llaman otros clubes' : 'Hay clubes que te quieren'} onClose={onClose}><div className={s.stack}>
        <p className={s.lead}>{c.dt?.fuera ? 'La jefatura te despidió. Estos clubes te ofrecen dirigir la temporada que viene.' : 'Podés aceptar uno o quedarte en tu club.'}</p>
        <ul className={j.ofertas}>{l.map((o) => { const q = clubOf(c, o.club); return <li key={o.club}><Crest id={o.club} name={q.name} kit={q.kit} size={44} /><span><strong>{q.name}</strong><small>{ligaDe(c, o)}</small></span><b>{Math.round(o.level)}<small>{o.level > mio ? `+${Math.round(o.level) - Math.round(mio)}` : `−${Math.round(mio) - Math.round(o.level)}`}</small></b><button type="button" className={s.alt} aria-label={`Dirigir a ${q.name}`} onClick={() => setSel(o)}>Aceptar</button></li>; })}</ul>
    </div></Sheet>
        {sel && club && <Confirm title={`Dirigir a ${club.name}`} text={`Dejás ${c.you.name}: el plantel, los créditos y las obras quedan en el club. Empezás la temporada ${c.season + 1} con el plantel de ${club.name}.`} yes="Aceptar" no="Volver" onClose={() => setSel(null)} onYes={() => { onChange(aceptar(c, sel)); onClose(); }} />}</>;
}
/** La advertencia, con el año empezado. */
export function Aviso({ c, pos, onChange }: { c: Career; pos: number; onChange: (c: Career) => void }) {
    const ya = () => onChange(leido(c));
    return <Sheet title={c.dt!.aviso! > 1 ? 'La última advertencia' : 'La jefatura te advierte'} onClose={ya}><div className={s.stack}><p className={s.lead}>{c.dt!.aviso! > 1 ? 'La jefatura no ve mejoras. Si seguís lejos de lo principal, no esperan a fin de año.' : 'Los resultados no alcanzan. Si no levantás, tu puesto corre peligro antes de fin de año.'}</p><Relacion c={c} /><Objetivos c={c} pos={pos} /><button type="button" className={s.go} onClick={ya}>Entendido</button></div></Sheet>;
}
/** Lo echaron a mitad de temporada: no hay más partidos con este club. */
export function Despedido({ c, pos, onChange }: { c: Career; pos: number; onChange: (c: Career) => void }) {
    return <section className={m.yearEnd} aria-labelledby="echado"><div><h2 id="echado">La jefatura te despidió</h2><p>{`Fue en la fecha ${c.dt!.en}, después de advertirte. ${c.you.name} termina el año sin vos.`}</p><p>Cuando cierre la temporada te llaman otros clubes.</p><div className={s.actions}><button type="button" className={s.go} onClick={() => onChange(terminarSinVos(c))}>Ver cómo termina el año</button></div></div><div><h3>Lo que pidió la jefatura</h3><Objetivos c={c} pos={pos} /></div></section>;
}
/** Una carrera de antes todavía no tiene manager. */
export function Presentacion({ c, onChange, onClose }: { c: Career; onChange: (c: Career) => void; onClose: () => void }) {
    const [name, setName] = useState(c.dt?.name ?? ''), [modo, setModo] = useState<Exigencia>(c.dt?.modo ?? 'normal');
    return <Sheet title="La jefatura quiere conocerte" onClose={onClose}><div className={s.stack}><Datos pro={conContrato(c)} name={name} modo={modo} onName={setName} onModo={setModo} />{c.dt ? null : <p className={s.note}>{conContrato(c) ? 'Desde ahora los objetivos salen del nivel de tu plantel.' : 'Desde ahora los objetivos salen del nivel de tu plantel, aunque el club sea amateur.'}</p>}<button type="button" className={s.go} onClick={() => { onChange(presentarse(c, name, modo)); onClose(); }}>Listo</button></div></Sheet>;
}
