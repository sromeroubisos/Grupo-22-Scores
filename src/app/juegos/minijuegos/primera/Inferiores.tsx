/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { nameOf, ovr, POS_LABEL, SKILL_KEYS, skillLabel, type Player } from '@/features/primera/data/model';
import { bet, betsLeft, clubOf, cupoLeft, ME, planteles, plantelesDe, raise, renamePlayer, riseBlock, selDe, setAuto, subir, subirBlock, youthNames, youthOf, youthTours, type Career, type Ficha } from '@/features/primera/season/club';
import { SUBIR } from '@/features/primera/season/acercan';
import { bracketOf } from '@/features/primera/season/bracket';
import { blankBracket } from '@/features/primera/season/around';
import { titleZone } from '@/features/primera/season/zones';
import { BETS, divisionOf, reportOf, type Kid } from '@/features/primera/season/inferiores';
import { Formacion } from './Quince';
import Bracket from './Bracket';
import ConfTable from './ConfTable';
import { useEscala } from './escala';
import { Sheet } from './menu';
import { usePaginas } from './paginas';
import { PlayerName } from './squad';
import { StarCard } from './Star';
import s from './game.module.css';
import m from './modes.module.css';
import k from './menu.module.css';
import n from './inferiores.module.css';

/* Las inferiores del club: cómo va cada división y el informe de los juveniles. En Mi Club y en el Modo carrera. */

/** Cada división con su puesto; al lado, sus treinta jugadores o la tabla. */
export function Divisions({ c, onChange }: { c: Career; onChange: (c: Career) => void }) {
    const see = useEscala(), tours = useMemo(() => youthTours(c), [c]), teams = useMemo(() => planteles(c), [c]), [at, setAt] = useState(0), [ver, setVer] = useState<'plantel' | 'quince' | 'tabla' | 'cuadro'>('plantel'), [open, setOpen] = useState<string | null>(null), [said, setSaid] = useState<string | null>(null);
    const t = tours[at], modo = ver === 'cuadro' && !t.cut ? 'tabla' : ver, club = { name: (id: string) => clubOf(c, id).name, kit: (id: string) => clubOf(c, id).kit }, name = youthNames(c)[at].label, l = teams[at].l, f = l.find((q) => q.p.id === open), block = f && subirBlock(c, f), auto = !!c.inf?.auto, [ref, style, page, pager] = usePaginas(l, t.id, 172, 46);
    const marca = (q: Ficha) => (q.sel ? `Con la ${selDe(c, q.p)}` : q.de === 'primera' ? 'Bajó de Primera' : q.de === 'prospecto' ? 'Prospecto' : '');
    return <div className={n.split}>
        <ul className={n.divs} aria-label="Divisiones">{tours.map((q, i) => {
            const pos = q.rows.findIndex((r) => r.id === ME), r = q.rows[pos], hoy = c.inf?.dia?.find((z) => `inf-${z.d}` === q.id);
            return <li key={q.id}><button type="button" aria-pressed={i === at} onClick={() => setAt(i)}><span><strong>{q.name}</strong><small>{!q.now ? 'Todavía no empezó' : q.champion === ME ? 'Salió campeona' : hoy ? `Última: ${hoy.r[0]}-${hoy.r[1]}` : `${r.g} G · ${r.e} E · ${r.p} P`}</small></span>{q.now > 0 && <b data-top={pos === 0 || undefined}>{pos + 1}º</b>}</button></li>;
        })}</ul>
        <div className={n.board}>
            <div className={n.bar}>
                <div role="group" aria-label="Qué ver"><button type="button" aria-pressed={modo === 'plantel'} onClick={() => setVer('plantel')}>Plantel</button><button type="button" aria-pressed={modo === 'quince'} onClick={() => setVer('quince')}>Formación</button><button type="button" aria-pressed={modo === 'tabla'} onClick={() => setVer('tabla')}>Tabla</button>{t.cut > 1 && <button type="button" aria-pressed={modo === 'cuadro'} onClick={() => setVer('cuadro')}>Playoffs</button>}</div>
                {modo === 'plantel' && pager}
                {modo === 'plantel' && <button type="button" className={n.auto} role="switch" aria-checked={auto} onClick={() => { onChange(setAuto(c, !auto)); setSaid(auto ? 'Ahora decidís vos quién sube y quién baja.' : 'Sube uno y baja uno por fecha, como mucho. A los titulares no los toca.'); }}><span>Subir y bajar solos</span><i aria-hidden="true" /></button>}
            </div>
            <p className={n.said} role="status">{said}</p>
            {modo === 'quince' ? <Formacion key={t.id} sport={c.sport} female={c.gender === 'f'} plantel={l.map((q) => q.p)} kit={c.you.kit} /> : modo === 'tabla' ? <ConfTable key={t.id} conf={t.conf} sport={c.sport} rows={t.rows} {...club} mine={[ME]} zone={(_, i) => titleZone(t.cut, i)} />
                : modo === 'cuadro' ? <div className={m.titleBox}>{!t.ko.length && <p className={m.bracketNote}>{t.now ? 'Si la liga terminara hoy, se cruzarían así.' : 'El cuadro se arma con la tabla.'}</p>}<Bracket stages={t.now ? bracketOf(t.seeds ?? t.rows.slice(0, t.cut).map((r) => r.id), t.ko) : blankBracket(t.cut, t.conf, t.form)} last={t.rounds.length} me={ME} {...club} /></div>
                : <ul ref={ref} style={style} className={n.team} aria-label={`Plantel de ${t.name}`}>{page.map((q) => <li key={q.p.id}><button type="button" onClick={() => setOpen(q.p.id)}><b>{see(ovr(q.p))}</b><span><strong>{nameOf(q.p)}</strong><small>{POS_LABEL[q.p.pos]} · {q.p.age} años</small>{marca(q) && <small data-de={q.sel ? 'sel' : q.de}>{marca(q)}</small>}</span></button></li>)}</ul>}
        </div>
        {f && <Sheet wide title={nameOf(f.p)} onClose={() => setOpen(null)}><KidFile c={c} p={f.p} label={name} onChange={f.de === 'prospecto' ? onChange : undefined}>
            <button type="button" className={`${s.go} ${n.solo}`} disabled={!!block} onClick={() => { onChange(subir(c, f)); setSaid(`${nameOf(f.p)} ya está en el plantel de Primera.`); setOpen(null); }}>{block ?? (f.de === 'primera' ? 'Volver a Primera' : 'Subir a Primera')}</button>
        </KidFile></Sheet>}
    </div>;
}

/** Las inferiores de otro club: qué equipo pondría en cada división. Solo se mira. */
export function OtrasInferiores({ c, id }: { c: Career; id: string }) {
    const teams = useMemo(() => plantelesDe(c, id), [c, id]), [at, setAt] = useState(0);
    return <div className={n.otras}><div className={n.bar}><div role="group" aria-label="Divisiones">{youthNames(c).map((d, i) => <button key={d.id} type="button" aria-pressed={i === at} onClick={() => setAt(i)}>{d.label}</button>)}</div></div>
        <Formacion key={at} sport={c.sport} female={c.gender === 'f'} plantel={teams[at].l} kit={clubOf(c, id).kit} /></div>;
}

/** Una ficha, como las del casino. */
export function Chip({ on, size = 30, star }: { on: boolean; size?: number; /** En un club amateur no hay fichas: se lo sigue de cerca. */ star?: boolean }) {
    if (star) return <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true"><path d="m20 5 4.600 9.900 10.900 1.300-8 7.400 2.100 10.700L20 29l-9.600 5.300 2.100-10.700-8-7.400 10.900-1.300z" fill={on ? '#ffe14d' : 'none'} stroke={on ? '#ffe14d' : 'currentColor'} strokeWidth="2.400" strokeLinejoin="round" /></svg>;
    return <svg className={n.chip} data-on={on || undefined} width={size} height={size} viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" /><circle cx="20" cy="20" r="15" fill="none" strokeWidth="6" strokeDasharray="7.850 7.858" /><circle cx="20" cy="20" r="9.500" data-in="" />{on ? <path d="m15.500 20.200 3.200 3.200 6-6.400" fill="none" strokeWidth="2.800" strokeLinecap="round" strokeLinejoin="round" /> : <path d="M20 15.500v9M15.500 20h9" fill="none" strokeWidth="2.800" strokeLinecap="round" />}</svg>;
}

/** El informe: quiénes vienen, hasta dónde pueden llegar y a quiénes se les pone una ficha. */
export function Prospects({ c, onChange }: { c: Career; onChange: (c: Career) => void }) {
    const see = useEscala(), y = youthOf(c), left = betsLeft(c), [open, setOpen] = useState<string | null>(null), [said, setSaid] = useState<string | null>(null), kid = y.kids.find((p) => p.id === open), label = (p: Kid) => { const id = divisionOf(c.sport, p, y.base); return youthNames(c).find((d) => d.id === id)!.label; };
    const list = y.kids.slice().sort((a, b) => b.pot - a.pot || ovr(b) - ovr(a) || a.id.localeCompare(b.id)), block = kid && riseBlock(c, kid), [ref, style, page, pager] = usePaginas(list, 'prospectos', 256, 48);
    const flip = (p: Kid) => { setSaid(null); onChange(bet(c, p.id)); }, stuck = (p: Kid) => !y.bets.includes(p.id) && left < 1;
    const am = !!c.am, chipText = (p: Kid) => (am ? (y.bets.includes(p.id) ? 'Dejar de seguirlo' : c.closed ? 'Volvés a elegir el año que viene' : left < 1 ? `Ya seguís a ${BETS}` : 'Seguir de cerca') : y.bets.includes(p.id) ? 'Sacarle la ficha' : c.closed ? 'Las fichas vuelven el año que viene' : left < 1 ? 'No te quedan fichas' : 'Ponerle una ficha');
    return <>
        <div className={n.head}><span aria-hidden="true">{Array.from({ length: BETS }, (_, i) => <Chip key={i} star={am} on={i < BETS - left} />)}</span>
            <p role="status">{said ? <b>{said}</b> : am ? <><b>{`Seguís de cerca a ${BETS - left} de ${BETS}.`}</b> {`Crecen más rápido. Desde los 18, subís a Primera hasta ${SUBIR} por año; al cerrar la temporada suben más.`}</> : <><b>{c.closed ? 'Las fichas vuelven con la próxima temporada.' : left ? `Te ${left === 1 ? 'queda' : 'quedan'} ${left} de ${BETS} fichas.` : 'Ya pusiste todas tus fichas.'}</b> {`Con una ficha crecen más rápido y suben a Primera desde los 18. Sin ficha, podés subir a ${cupoLeft(c)} más este año.`}</>}</p>{pager}</div>
        <ul ref={ref} style={style} className={n.kids} aria-label="Prospectos">{page.map((p) => { const r = reportOf(c.sport, p, y.base), on = y.bets.includes(p.id), up = see(ovr(p)) - see(p.was); return <li key={p.id} data-on={on || undefined}>
            <button type="button" className={n.kid} onClick={() => setOpen(p.id)}><b>{see(ovr(p))}{up > 0 && <i>+{up}</i>}</b><span><strong>{nameOf(p)}</strong><small>{POS_LABEL[p.pos]}</small><small>{label(p)}</small></span><em className={n.grade} data-grade={r.grade}><span>Techo {see(p.pot)}</span>{r.verdict}<small>{`${p.age} años`}</small></em></button>
            <button type="button" className={n.put} aria-pressed={on} disabled={stuck(p)} aria-label={`${chipText(p)}: ${nameOf(p)}`} onClick={() => flip(p)}><Chip star={am} on={on} size={34} /></button></li>; })}</ul>
        {kid && <Sheet wide title={nameOf(kid)} onClose={() => setOpen(null)}><KidFile c={c} p={kid} label={label(kid)} onChange={onChange}>
            <button type="button" className={y.bets.includes(kid.id) ? s.alt : s.go} disabled={stuck(kid)} onClick={() => flip(kid)}>{chipText(kid)}</button>
            <button type="button" className={y.bets.includes(kid.id) && !block ? s.go : s.alt} disabled={!!block} onClick={() => { onChange(raise(c, kid.id)); setSaid(`${nameOf(kid)} ya está en el plantel de Primera.`); setOpen(null); }}>{block ?? 'Subir a Primera'}</button>
        </KidFile></Sheet>}
    </>;
}
/** La ficha de un juvenil: lo que tiene, lo que le falta y qué se puede hacer. */
function KidFile({ c, p, label, onChange, children }: { c: Career; p: Kid | Player; label: string; /** Sin esto no se le puede cambiar el nombre. */ onChange?: (c: Career) => void; children: ReactNode }) {
    const see = useEscala(), r = reportOf(c.sport, p, youthOf(c).base), up = 'was' in p ? see(ovr(p)) - see(p.was) : 0;
    return <div className={k.player}>
        <div><StarCard sport={c.sport} female={c.gender === 'f'} kit={c.you.kit} p={p}><span>{label}</span></StarCard>
            <div className={s.facts}><span><b>{see(p.pot)}</b>puede llegar</span>{up > 0 && <span><b>+{up}</b>este año</span>}</div>
            {onChange && <PlayerName key={p.id} p={p} onSave={(a, b) => onChange(renamePlayer(c, p.id, a, b))} />}</div>
        <div>{p.age > 21 ? <p className={n.verdict}><span>{r.text}</span></p> : <p className={`${n.verdict} ${n.grade}`} data-grade={r.grade}><strong>{r.verdict}</strong><span>{r.ready}. {r.text}</span></p>}
            <ul className={n.skills}>{SKILL_KEYS.map((q) => <li key={q}><span>{skillLabel(c.sport, p.pos, q)}</span><b>{see(p.sk[q])}</b><i><u style={{ width: `${see(p.sk[q])}%` }} /></i></li>)}</ul>
            <div className={n.acts}>{children}</div></div>
    </div>;
}
