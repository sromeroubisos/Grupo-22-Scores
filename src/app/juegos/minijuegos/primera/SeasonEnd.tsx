/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { tr } from './idioma/tr';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ORDINAL, subeDe, ahead, closedYear, contiName, cupName, divisionName, extraName, hasPlayoffs, mixName, mixOf, isReg, leagueName, HOW_MANY, localName, ME, rounds, titleCut, type Career, sharedName } from '@/features/primera/season/club';
import { goalText } from '@/features/primera/season/office';
import { inConti } from '@/features/primera/season/continental';
import { delAnio, grandes, palmaresDe } from '@/features/primera/season/palmares';
import { cuantosSuben, dejan } from '@/features/primera/season/acercan';
import { Cambios, DejanSheet } from './Acercan';
import Campeones, { Ganaron } from './Campeones';
import { Trophy } from './CupWon';
import { Sheet } from './menu';
import { Objetivos, Ofertas, veredicto } from './Jefatura';
import { ofertasDe } from '@/features/primera/season/ofertas';
import Premios from './Premios';
import { Vencen } from './Prestamos';
import { vencen } from '@/features/primera/season/prestamos';
import { Champion, mineIn, YearDetail } from './Years';
import { useBack } from './ui';
import { Solapas } from './Medida';
import s from './game.module.css';
import m from './modes.module.css';
import { TURNOS } from '@/features/primera/season/comun';

/** Qué pasa con la división el año que viene. */
export const moveText = (c: Career): string => { const v = c.closed!.pasa ?? c.closed!.move; return c.closed!.pasa !== undefined ? (v > 0 ? 'Bajás de división por el cambio de formato.' : v < 0 ? 'Subís de división por el cambio de formato.' : 'Seguís en la división por el cambio de formato.') : c.real?.noa ? (v < 0 ? 'El año que viene jugás en un torneo más alto.' : v > 0 ? 'El año que viene jugás en un torneo más bajo.' : 'El año que viene se vuelve a clasificar desde cero.') : v < 0 ? 'Ascendiste.' : v > 0 ? 'Descendiste.' : 'Seguís en la división.'; };

/** El final del año, en una pantalla: cómo terminaste, quiénes ganaron y qué viene. Queda hasta que se cierra, aunque se recargue. */
/** Un partido o un torneo aparte, con la temporada ya cerrada. */
export interface Extra { label: string; onOpen: () => void; /** Es lo que sigue: va primero. */ main?: boolean }
export default function SeasonEnd({ c, due, extras, onDraft, onNext, onChange, onClose }: { onChange: (c: Career) => void; c: Career; /** Falta elegir en el draft: va antes de empezar otro año. */ onDraft?: () => void; /** Lo que se puede jugar antes de seguir. */ extras: Extra[]; /** Los que se quedan sin contrato. */ due: number; onNext: () => void; onClose: () => void }) {
    const y = c.closed!, title = useRef<HTMLHeadingElement>(null), [all, setAll] = useState(false), [who, setWho] = useState(false), [prizes, setPrizes] = useState(false), [bajas, setBajas] = useState(false), [jefa, setJefa] = useState(false), [llaman, setLlaman] = useState(false), [presta, setPresta] = useState(false), vuelven = vencen(c).length, echado = !!c.dt?.fuera, hay = ofertasDe(c).length, van = useMemo(() => dejan(c).length, [c]), rec = useMemo(() => closedYear(c)!, [c]), next = useMemo(() => ahead(c), [c]), fuera = grandes(delAnio(c, palmaresDe(c), y.n), rec.copas.map((q) => q.t)), won = !!rec.liga.won;
    useBack(onClose);
    useEffect(() => { title.current?.focus(); }, []);
    return <section className={m.yearEnd} aria-labelledby="fin">
        <div>
            <h2 id="fin" ref={title} tabIndex={-1}>Terminó la temporada {y.n}</h2>
            <p className={m.yearBig}>{won && <Trophy kit={c.you.kit} size={72} />}<strong>{won ? (c.gender === 'f' ? 'Campeonas' : 'Campeones') : `${y.pos}º`}</strong><span>{divisionName(y.div, c)}{!won && rec.liga.me?.length ? `. ${tr(mineIn(rec.liga))}.` : ''}</span></p>
            <p>{!echado && moveText(c)}{y.top && ` ${y.top.name} fue quien más anotó, con ${y.top.g}.`}{y.star && ` La figura del año: ${y.star}.`}</p>
            {c.dt && <p>{veredicto(c)} <button type="button" className={s.alt} onClick={() => setJefa(true)}>Ver objetivos</button></p>}
            {next && <p className={m.yearNext}><b>Temporada {c.season + 1}</b>{tr(next.div)}{next.cup && ` ${tr('y')} ${tr(next.cup)}`}</p>}
            {c.am && !echado && <p>{`Suben hasta ${cuantosSuben(c)} juveniles.`} {van > 0 && <button type="button" className={s.alt} onClick={() => setBajas(true)}>{van === 1 ? 'Uno deja de venir' : `${van} dejan de venir`}</button>}</p>}
            {vuelven > 0 && <p>{vuelven === 1 ? 'Termina un préstamo' : `Terminan ${vuelven} préstamos`}: podés comprarlo o devolverlo.</p>}
            {due > 0 && <p>{due === 1 ? 'Hay un jugador sin contrato' : `Hay ${due} jugadores sin contrato`}: resolvelo antes de empezar.</p>}
            <div className={s.actions}>{extras.filter((q) => q.main).map((q) => <button key={q.label} type="button" className={s.go} onClick={q.onOpen}>{q.label}</button>)}{echado ? <button type="button" className={s.go} onClick={() => setLlaman(true)}>Ver quién te llama</button> : <button type="button" className={extras.some((q) => q.main) ? s.alt : s.go} onClick={onDraft ?? (vuelven > 0 ? () => setPresta(true) : due > 0 ? onClose : onNext)}>{onDraft ? 'Ir al draft' : vuelven > 0 ? 'Ver los préstamos' : due > 0 ? 'Ver los contratos' : `Empezar la temporada ${c.season + 1}`}</button>}{!echado && hay > 0 && <button type="button" className={s.alt} onClick={() => setLlaman(true)}>{hay === 1 ? 'Un club te quiere' : `${hay} clubes te quieren`}</button>}{extras.filter((q) => !q.main).map((q) => <button key={q.label} type="button" className={s.alt} onClick={q.onOpen}>{q.label}</button>)}{(!due || onDraft) && <button type="button" className={s.alt} onClick={onClose}>Ver el club</button>}</div>
        </div>
        <div><h3>Los campeones del año</h3><ul className={m.champs}>{[rec.liga, ...rec.copas].map((q, i) => <li key={i}><Champion c={c} q={q} side={mineIn(q, i ? undefined : y.pos)} /></li>)}</ul>
            {fuera.length > 0 && <><h3>En el mundo</h3><Ganaron c={c} l={fuera} /></>}
            <div className={s.actions}><button type="button" className={s.alt} onClick={() => setWho(true)}>Todos los campeones</button><button type="button" className={s.alt} onClick={() => setAll(true)}>Tu temporada</button>{y.aw && <button type="button" className={s.alt} onClick={() => setPrizes(true)}>Premios de la liga</button>}</div></div>
        {who && <Sheet wide title={`Campeones de la temporada ${y.n}`} onClose={() => setWho(false)}><Campeones c={c} year={y.n} /></Sheet>}
        {bajas && <DejanSheet c={c} onChange={onChange} onClose={() => setBajas(false)} />}
        {presta && vuelven > 0 && <Sheet title="Préstamos que terminan" onClose={() => setPresta(false)}><Vencen c={c} onChange={onChange} /></Sheet>}
        {jefa && <Sheet title="Lo que pidió la jefatura" onClose={() => setJefa(false)}><Objetivos c={c} pos={y.pos} /></Sheet>}
        {llaman && <Ofertas c={c} onChange={onChange} onClose={() => setLlaman(false)} />}
        {prizes && <Premios c={c} onClose={() => setPrizes(false)} />}
        {all && <Sheet wide title={`Temporada ${y.n}`} onClose={() => setAll(false)}><YearDetail c={c} y={y} /></Sheet>}
    </section>;
}
/** Empieza otro año: dónde se juega, qué copas hay y qué cambió en el club. */
export function SeasonStart({ c, onClose }: { c: Career; onClose: () => void }) {
    const was = c.history.at(-1), cut = titleCut(c), days = rounds(c).length;
    const list: [string, string][] = [[leagueName(c), isReg(c, c.div) ? `${days} fechas y playoff por el ascenso` : `${days} fechas${mixOf(c) ? ` y playoffs cruzados con ${mixName(c)}` : subeDe(c) === 'espera' ? ` y playoffs por el ascenso del segundo al ${ORDINAL[cut + 1]}` : hasPlayoffs(c) ? ` y playoffs para los ${HOW_MANY[cut] ?? cut} primeros` : ''}`], ...(c.conti && inConti(c.conti, ME) ? [[contiName(c), 'Dieciséis clubes en cuatro grupos. Pasan dos'] as [string, string]] : []), ...(c.local ? [[localName(c, c.div), c.real ? (c.local.grp ? 'Compartida con otra liga: grupos y después el cuadro' : 'Compartida con otra liga, a un solo partido') : isReg(c, c.div) ? 'Con los clubes de tu grupo' : 'Con los clubes de tu división'] as [string, string]] : []), ...TURNOS.flatMap((k): [string, string][] => { const q = k === 'local' ? null : c[k]; return q ? [[sharedName(c, k), q.grp ? 'Con clubes de otras ligas: grupos y después el cuadro' : 'Con clubes de otras ligas, a un solo partido']] : []; }), ...(c.real ? [] : [[cupName(c), 'Con clubes de todas las divisiones'] as [string, string]]), ...(c.champs ? [[extraName(c), 'Te clasificaste el año pasado'] as [string, string]] : [])];
    const pide = !!c.dt && c.goals.length > 0, [hoja, setHoja] = useState('viene');
    return <Sheet wide title={`Empieza la temporada ${c.season}`} onClose={onClose}><div className={`${s.stack} ${m.fresh}`}>{c.news.length > 0 && <Solapas label="Qué ver" value={hoja} onChange={setHoja} options={[{ id: 'viene', label: 'Lo que viene' }, { id: 'cambios', label: 'Qué cambió' }]} />}
        {hoja === 'viene' ? <div className={m.arranque}>
        {was && <p className={s.lead}>{(was.pasa ?? was.move) < 0 ? 'Ascendiste: ' : (was.pasa ?? was.move) > 0 ? 'Descendiste: ' : 'Seguís en la misma división: '}este año jugás en {leagueName(c)}.</p>}
        {pide && <div><h3>Lo que pide la jefatura</h3><ul className={m.people}>{c.goals.map((g, i) => <li key={g.kind}><span>{goalText(g, c.sport)}</span>{i === 0 && <b>Lo principal</b>}</li>)}</ul></div>}
        <div><h3>Lo que jugás</h3><ul className={m.people} aria-label="Lo que jugás este año">{list.map(([t, q]) => <li key={t}><span>{t}<small>{q}</small></span></li>)}</ul></div></div>
            : <><Cambios c={c} /><ul className={s.news}>{c.news.map((q, i) => <li key={i}>{q}</li>)}</ul></>}
        <button type="button" className={s.go} onClick={onClose}>Empezar</button>
        </div></Sheet>;
}
/** Otro club salió campeón: un aviso corto. */
export function ChampionNote({ c, onClose }: { c: Career; onClose: () => void }) {
    const l = c.tell ?? [];
    return <Sheet title={l.length > 1 ? 'Hay campeones' : 'Hay campeón'} onClose={onClose}><div className={s.stack}><ul className={m.champs}>{l.map((q, i) => <li key={i}><Champion c={c} q={q} /></li>)}</ul><button type="button" className={s.go} onClick={onClose}>Seguir</button></div></Sheet>;
}
