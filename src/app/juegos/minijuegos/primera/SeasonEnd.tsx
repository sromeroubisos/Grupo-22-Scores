/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { tr } from './idioma/tr';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ahead, closedYear, contiName, cupName, divisionName, extraName, hasPlayoffs, mixName, mixOf, isReg, leagueName, HOW_MANY, interName, localName, ME, rounds, titleCut, type Career } from '@/features/primera/season/club';
import { inConti } from '@/features/primera/season/continental';
import { delAnio, grandes, palmaresDe } from '@/features/primera/season/palmares';
import { cuantosSuben, dejan } from '@/features/primera/season/acercan';
import { Cambios, DejanSheet } from './Acercan';
import Campeones, { Ganaron } from './Campeones';
import { Trophy } from './CupWon';
import { Sheet } from './menu';
import Premios from './Premios';
import { Champion, mineIn, YearDetail } from './Years';
import { useBack } from './ui';
import s from './game.module.css';
import m from './modes.module.css';

/** Qué pasa con la división el año que viene. */
export const moveText = (c: Career): string => { const v = c.closed!.move; return c.real?.noa ? (v < 0 ? 'El año que viene jugás en un torneo más alto.' : v > 0 ? 'El año que viene jugás en un torneo más bajo.' : 'El año que viene se vuelve a clasificar desde cero.') : v < 0 ? 'Ascendiste.' : v > 0 ? 'Descendiste.' : 'Seguís en la división.'; };

/** El final del año, en una pantalla: cómo terminaste, quiénes ganaron y qué viene. Queda hasta que se cierra, aunque se recargue. */
/** Un partido o un torneo aparte, con la temporada ya cerrada. */
export interface Extra { label: string; onOpen: () => void; /** Es lo que sigue: va primero. */ main?: boolean }
export default function SeasonEnd({ c, due, extras, onDraft, onNext, onChange, onClose }: { onChange: (c: Career) => void; c: Career; /** Falta elegir en el draft: va antes de empezar otro año. */ onDraft?: () => void; /** Lo que se puede jugar antes de seguir. */ extras: Extra[]; /** Los que se quedan sin contrato. */ due: number; onNext: () => void; onClose: () => void }) {
    const y = c.closed!, title = useRef<HTMLHeadingElement>(null), [all, setAll] = useState(false), [who, setWho] = useState(false), [prizes, setPrizes] = useState(false), [bajas, setBajas] = useState(false), van = useMemo(() => dejan(c).length, [c]), rec = useMemo(() => closedYear(c)!, [c]), next = useMemo(() => ahead(c), [c]), fuera = grandes(delAnio(c, palmaresDe(c), y.n), rec.copas.map((q) => q.t)), won = !!rec.liga.won;
    useBack(onClose);
    useEffect(() => { title.current?.focus(); }, []);
    return <section className={m.yearEnd} aria-labelledby="fin">
        <div>
            <h2 id="fin" ref={title} tabIndex={-1}>Terminó la temporada {y.n}</h2>
            <p className={m.yearBig}>{won && <Trophy kit={c.you.kit} size={72} />}<strong>{won ? (c.gender === 'f' ? 'Campeonas' : 'Campeones') : `${y.pos}º`}</strong><span>{divisionName(y.div, c)}{!won && rec.liga.me?.length ? `. ${tr(mineIn(rec.liga))}.` : ''}</span></p>
            <p>{moveText(c)}{y.top && ` ${y.top.name} fue quien más anotó, con ${y.top.g}.`}{y.star && ` La figura del año: ${y.star}.`}</p>
            {next && <p className={m.yearNext}><b>Temporada {c.season + 1}</b>{tr(next.div)}{next.cup && ` ${tr('y')} ${tr(next.cup)}`}</p>}
            {c.am && <p>{`Suben hasta ${cuantosSuben(c)} juveniles.`} {van > 0 && <button type="button" className={s.alt} onClick={() => setBajas(true)}>{van === 1 ? 'Uno deja de venir' : `${van} dejan de venir`}</button>}</p>}
            {due > 0 && <p>{due === 1 ? 'Hay un jugador sin contrato' : `Hay ${due} jugadores sin contrato`}: resolvelo antes de empezar.</p>}
            <div className={s.actions}>{extras.filter((q) => q.main).map((q) => <button key={q.label} type="button" className={s.go} onClick={q.onOpen}>{q.label}</button>)}<button type="button" className={extras.some((q) => q.main) ? s.alt : s.go} onClick={onDraft ?? (due > 0 ? onClose : onNext)}>{onDraft ? 'Ir al draft' : due > 0 ? 'Ver los contratos' : `Empezar la temporada ${c.season + 1}`}</button>{extras.filter((q) => !q.main).map((q) => <button key={q.label} type="button" className={s.alt} onClick={q.onOpen}>{q.label}</button>)}{(!due || onDraft) && <button type="button" className={s.alt} onClick={onClose}>Ver el club</button>}</div>
        </div>
        <div><h3>Los campeones del año</h3><ul className={m.champs}>{[rec.liga, ...rec.copas].map((q, i) => <li key={i}><Champion c={c} q={q} side={mineIn(q, i ? undefined : y.pos)} /></li>)}</ul>
            {fuera.length > 0 && <><h3>En el mundo</h3><Ganaron c={c} l={fuera} /></>}
            <div className={s.actions}><button type="button" className={s.alt} onClick={() => setWho(true)}>Todos los campeones</button><button type="button" className={s.alt} onClick={() => setAll(true)}>Tu temporada</button>{y.aw && <button type="button" className={s.alt} onClick={() => setPrizes(true)}>Premios de la liga</button>}</div></div>
        {who && <Sheet wide title={`Campeones de la temporada ${y.n}`} onClose={() => setWho(false)}><Campeones c={c} year={y.n} /></Sheet>}
        {bajas && <DejanSheet c={c} onChange={onChange} onClose={() => setBajas(false)} />}
        {prizes && <Premios c={c} onClose={() => setPrizes(false)} />}
        {all && <Sheet wide title={`Temporada ${y.n}`} onClose={() => setAll(false)}><YearDetail c={c} y={y} /></Sheet>}
    </section>;
}
/** Empieza otro año: dónde se juega, qué copas hay y qué cambió en el club. */
export function SeasonStart({ c, onClose }: { c: Career; onClose: () => void }) {
    const was = c.history.at(-1), cut = titleCut(c), days = rounds(c).length;
    const list: [string, string][] = [[leagueName(c), isReg(c, c.div) ? `${days} fechas y playoff por el ascenso` : `${days} fechas${mixOf(c) ? ` y playoffs cruzados con ${mixName(c)}` : hasPlayoffs(c) ? ` y playoffs para los ${HOW_MANY[cut] ?? cut} primeros` : ''}`], ...(c.conti && inConti(c.conti, ME) ? [[contiName(c), 'Dieciséis clubes en cuatro grupos. Pasan dos'] as [string, string]] : []), ...(c.local ? [[localName(c, c.div), c.real ? (c.local.grp ? 'Compartida con otra liga: grupos y después el cuadro' : 'Compartida con otra liga, a un solo partido') : isReg(c, c.div) ? 'Con los clubes de tu grupo' : 'Con los clubes de tu división'] as [string, string]] : []), ...(c.inter ? [[interName(c), c.inter.grp ? 'Con clubes de otras ligas: grupos y después el cuadro' : 'Con clubes de otras ligas, a un solo partido'] as [string, string]] : []), ...(c.real ? [] : [[cupName(c), 'Con clubes de todas las divisiones'] as [string, string]]), ...(c.champs ? [[extraName(c), 'Te clasificaste el año pasado'] as [string, string]] : [])];
    return <Sheet title={`Empieza la temporada ${c.season}`} onClose={onClose}><div className={`${s.stack} ${m.fresh}`}>
        {was && <p className={s.lead}>{was.move < 0 ? 'Ascendiste: ' : was.move > 0 ? 'Descendiste: ' : 'Seguís en la misma división: '}este año jugás en {leagueName(c)}.</p>}
        <ul className={m.people} aria-label="Lo que jugás este año">{list.map(([t, q]) => <li key={t}><span>{t}<small>{q}</small></span></li>)}</ul>
        <button type="button" className={s.go} onClick={onClose}>Empezar</button>
        <Cambios c={c} />
        {c.news.length > 0 && <div><h3>Qué cambió</h3><ul className={s.news}>{c.news.map((q, i) => <li key={i}>{q}</li>)}</ul></div>}
        </div></Sheet>;
}
/** Otro club salió campeón: un aviso corto. */
export function ChampionNote({ c, onClose }: { c: Career; onClose: () => void }) {
    const l = c.tell ?? [];
    return <Sheet title={l.length > 1 ? 'Hay campeones' : 'Hay campeón'} onClose={onClose}><div className={s.stack}><ul className={m.champs}>{l.map((q, i) => <li key={i}><Champion c={c} q={q} /></li>)}</ul><button type="button" className={s.go} onClick={onClose}>Seguir</button></div></Sheet>;
}
