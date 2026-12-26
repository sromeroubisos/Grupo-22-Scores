/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useAuth } from '@/context/AuthContext';
import { findClub, nameOf, ovr, POS_LABEL, POSITIONS, SKILL_KEYS, skillLabel, STARTERS, type Player } from '@/features/primera/data/model';
import { HOURS, MAX_LIVE, net, playerOf, price } from '@/features/primera/season/carta';
import { shownIn, type Career } from '@/features/primera/season/club';
import { wageText } from '@/features/primera/season/office';
import { cardTier, TIERS } from '@/features/primera/season/packs';
import { backBlock, buyBlock, fromList, LIST, listBlock, liveOf, quick, quickValue, rangeOf, salaryIn, toList, trOf, type Offer } from '@/features/primera/season/traspasos';
import { Escala, useEscala } from './escala';
import { PlayerCard } from './PackOpening';
import { Confirm, Sheet, Stepper } from './menu';
import { enVenta, falta, type Filtro, type Mercado, type Venta } from './traspasosRed';
import { Radio } from './ui';
import s from './game.module.css';
import k from './menu.module.css';
import t from './traspasos.module.css';

const num = (n: number) => n.toLocaleString('es-AR');
/** El reloj de la pantalla: alcanza con que se mueva cada tanto. */
function useAhora() { const [at, setAt] = useState(0); useEffect(() => { const tick = () => setAt(Date.now()), id = setInterval(tick, 20_000), first = setTimeout(tick, 0); return () => { clearInterval(id); clearTimeout(first); }; }, []); return at; }

/** El mercado de traspasos de Mi Club: lo que venden otros usuarios y tu lista. Es lo único que usa internet. */
export default function Traspasos({ c, onChange, red }: { c: Career; onChange: (c: Career) => void; red: Mercado }) {
    const [mine, setMine] = useState(false), n = trOf(c).list.length, { alDia } = red;
    useEffect(() => { void alDia(); }, [alDia]);
    const sides = <div className={t.sides} role="group" aria-label="Traspasos"><button type="button" aria-pressed={!mine} onClick={() => setMine(false)}>Comprar</button><button type="button" aria-pressed={mine} onClick={() => setMine(true)}>Mi lista{n > 0 && <b>{n}</b>}</button></div>;
    return mine ? <Mine c={c} onChange={onChange} red={red} sides={sides} /> : <Buy c={c} red={red} sides={sides} />;
}

/** Una línea: la valoración con el color de su nivel, quién es y a la derecha lo que haga falta. */
function Row({ c, p, de, side, onClick }: { c: Career; p: Player; /** El usuario que lo vende. */ de?: string | null; side: ReactNode; onClick: () => void }) {
    const see = useEscala(), club = p.club ? findClub(c.sport, p.club) : undefined, v = see(ovr(p)), t = cardTier(p, v, c.sport);
    return <li><button type="button" onClick={onClick}><b data-tier={t.id} aria-label={`${v}, ${t.label}`}>{v}</b><span><strong>{nameOf(p)}</strong><small>{POS_LABEL[p.pos]} · {p.age} años{club ? ` · ${club.name}` : ''}</small>{de && <small data-de>{`Lo vende ${de}`}</small>}</span><em>{side}</em></button></li>;
}
/** La carta a la izquierda, lo que tiene y lo que se puede hacer. */
function File({ c, p, children }: { c: Career; p: Player; children: ReactNode }) {
    const see = useEscala();
    return <div className={t.file}><div className={t.card}><PlayerCard c={c} p={p} /></div><div>
        <ul className={t.skills}>{SKILL_KEYS.map((q) => <li key={q}>{skillLabel(c.sport, p.pos, q)} <b>{see(p.sk[q])}</b></li>)}<li>Techo <b>{see(p.pot)}</b></li></ul>
        {children}</div></div>;
}
const Enter = ({ c, children }: { c: Career; children: ReactNode }) => <Link className={`${s.go} ${t.enter}`} href={`/login?returnTo=/juegos/minijuegos/primera-${c.sport}`}><>{children}</></Link>;

/* ---------- comprar ---------- */
const ORDER: { id: Filtro['orden']; label: string }[] = [{ id: 'mejor', label: 'Mejores' }, { id: 'barato', label: 'Baratos' }, { id: 'cierra', label: 'Por vencer' }];
function Buy({ c, red, sides }: { c: Career; red: Mercado; sides: ReactNode }) {
    const signed = !!useAuth().user, [f, setF] = useState<Filtro>({ pos: '', nivel: '', orden: 'mejor' }), [got, setGot] = useState<{ at: number; l: Venta[] } | null>(null), [bad, setBad] = useState<string | null>(null), [wait, setWait] = useState(true), [on, setOn] = useState<Venta | null>(null), [said, setSaid] = useState<string | null>(null), now = useAhora();
    const club = useRef(c); useEffect(() => { club.current = c; });
    const read = useCallback(async (q: Filtro) => { setWait(true); const r = await enVenta(club.current, q); setWait(false); setBad(r.ok ? null : r.error); if (r.ok) setGot({ at: Date.now(), l: r.data.lista }); }, []);
    useEffect(() => { let off = false; void (async () => { await Promise.resolve(); if (!off) await read(f); })(); return () => { off = true; }; }, [read, f]);
    const left = (v: Venta) => v.quedan - Math.max(0, now - (got?.at ?? now)) / 1000, list = (got?.l ?? []).filter((v) => left(v) > 0), p = on && playerOf(on.carta, on.id), pend = trOf(c).buy;
    const best = p ? Math.max(0, ...c.squad.filter((x) => x.pos === p.pos).map((x) => shownIn(c)(ovr(x)))) : 0, why = on && buyBlock(c, on.precio), at = ORDER.findIndex((q) => q.id === f.orden);
    // En rugby son siete: no entran como botones.
    const levels = TIERS[c.sport];
    // Las cartas del mercado ya vienen como se ven.
    return <Escala>
        <div className={t.bar}>{sides}
            {levels.length > 4 ? <Stepper label="Nivel" value={f.nivel} onChange={(id) => setF({ ...f, nivel: levels.find((q) => q.id === id)?.id ?? '' })} options={[{ id: '', label: 'Nivel' }, ...levels.map((q) => ({ id: q.id, label: `${q.label}, ${q.low} a ${q.to}` }))]} />
                : <div className={t.tiers} role="group" aria-label="Nivel">{levels.map((q) => <button key={q.id} type="button" data-tier={q.id} aria-pressed={f.nivel === q.id} onClick={() => setF({ ...f, nivel: f.nivel === q.id ? '' : q.id })}>{q.label}</button>)}</div>}
            <Stepper label="Puestos" value={f.pos} onChange={(pos) => setF({ ...f, pos })} options={[{ id: '', label: 'Puestos' }, ...POSITIONS[c.sport].map((q) => ({ id: q, label: POS_LABEL[q] }))]} />
            <button type="button" className={t.order} aria-label={`Orden: ${ORDER[at].label}. Cambiar`} onClick={() => setF({ ...f, orden: ORDER[(at + 1) % ORDER.length].id })}>{ORDER[at].label}<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4" /></svg></button></div>
        {(said || pend || red.dicho) && <p className={k.top} role="status">{said ?? (!pend ? red.dicho : null) ?? `Hay una compra de ${num(pend!.price)} créditos en curso. Se termina sola cuando haya señal.`}</p>}
        {bad ? <div className={t.empty} role="status"><strong>{bad}</strong><button type="button" className={s.alt} onClick={() => void read(f)}>Probar de nuevo</button></div>
            : !got ? <p className={t.empty} role="status">Buscando jugadores</p>
                : !list.length ? <div className={t.empty} role="status"><strong>{f.pos || f.nivel ? 'Nadie vende algo así ahora.' : 'Todavía no hay nadie en venta.'}</strong><span>{f.pos || f.nivel ? 'Probá con otro nivel o con todos los puestos.' : 'Acá aparecen los jugadores que ponen en venta los demás. Podés publicar el primero.'}</span><button type="button" className={s.alt} disabled={wait} onClick={() => void read(f)}>Actualizar</button></div>
                    : <ul className={t.list} aria-label="En venta" aria-busy={wait}>{list.map((v) => <Row key={v.id} c={c} p={playerOf(v.carta, v.id)} de={v.apodo} onClick={() => { setSaid(null); setOn(v); }} side={<><b data-ok={v.precio <= c.credits || undefined}>{num(v.precio)}</b><small>{falta(left(v))}</small></>} />)}</ul>}
        {on && p && <Sheet wide title={nameOf(p)} onClose={() => setOn(null)}><File c={c} p={p}>
            {on.apodo && <p className={t.de}>{`Lo vende ${on.apodo}`}</p>}
            <p>{best ? ovr(p) > best ? `Mejora ${ovr(p) - best} a tu mejor ${POS_LABEL[p.pos].toLowerCase()}.` : `Tu mejor ${POS_LABEL[p.pos].toLowerCase()} vale ${best}.` : 'No tenés a nadie en ese puesto.'} Quedan {falta(left(on)).toLowerCase()}.{` ${wageText(salaryIn(c, p))}`}{signed && ` Tenés ${num(c.credits)} créditos.`}</p>
            {signed ? <button type="button" className={s.go} disabled={!!why || red.ocupado} onClick={async () => { const err = await red.comprar(on); setSaid(err ?? `${nameOf(p)} ya es de tu club.`); setOn(null); void read(f); }}>{red.ocupado ? 'Un momento' : why ?? `Comprar por ${num(on.precio)}`}</button>
                : <><p>Para comprar y vender hace falta una cuenta, así sabemos a quién pagarle.</p><Enter c={c}>Entrar a tu cuenta</Enter></>}
        </File></Sheet>}
    </Escala>;
}

/* ---------- mi lista ---------- */
function Mine({ c, onChange, red, sides }: { c: Career; onChange: (c: Career) => void; red: Mercado; sides: ReactNode }) {
    const tr = trOf(c), [on, setOn] = useState<string | null>(null), [add, setAdd] = useState(false), [said, setSaid] = useState<string | null>(null), now = useAhora(), q = tr.list.find((x) => x.p.id === on), live = liveOf(c).length;
    const bench = c.squad.slice(STARTERS[c.sport]).filter((p) => !listBlock(c, p.id)).sort((a, b) => ovr(b) - ovr(a) || a.id.localeCompare(b.id)), full = tr.list.length >= LIST;
    const time = (x: Offer) => (x.net && red.fin[x.net.id] ? falta((red.fin[x.net.id] - now) / 1000) : '');
    return <>
        <div className={t.bar}>{sides}<p>{live ? `${live} de ${MAX_LIVE} en venta` : 'Nadie en venta'}</p><button type="button" className={s.alt} disabled={full || !bench.length} onClick={() => setAdd(true)}>{full ? 'La lista está completa' : bench.length ? 'Sumar del plantel' : 'No te sobra nadie'}</button></div>
        {(said ?? red.dicho) && <p className={k.top} role="status">{said ?? red.dicho}</p>}
        {!tr.list.length ? <div className={t.empty}><strong>Tu lista está vacía.</strong><span>Acá caen solos los repetidos de los sobres. También podés sumar a los que te sobran y ponerles precio.</span></div>
            : <ul className={t.list} aria-label="Mi lista">{tr.list.map((x) => <Row key={x.p.id} c={c} p={x.p} onClick={() => { setSaid(null); setOn(x.p.id); }} side={x.net ? <><b data-ok="">{num(x.net.price)}</b><small>{x.net.live ? time(x) || 'En venta' : 'Sin señal'}</small></> : <small data-rep={x.rep || undefined}>{x.rep ? 'Repetido' : 'Sin precio'}</small>} />)}</ul>}
        {add && <Sheet wide title="Sumar del plantel" onClose={() => setAdd(false)}><p>Solo suplentes que no te dejan un puesto sin cubrir. Mientras están en la lista no juegan.</p><ul className={t.list}>{bench.map((p) => <Row key={p.id} c={c} p={p} side={<b>{num(price(p))}</b>} onClick={() => { onChange(toList(c, p.id)); setAdd(false); setOn(p.id); }} />)}</ul></Sheet>}
        {q && <Ponerle c={c} pid={q.p.id} red={red} onChange={onChange} onClose={(m) => { if (m) setSaid(m); setOn(null); }} />}
    </>;
}
/** La ventana para ponerle precio a uno de la lista, desde donde esté. */
export function Ponerle({ c, pid, red, onChange, onClose }: { c: Career; pid: string; red: Mercado; onChange: (c: Career) => void; onClose: (said: string | null) => void }) {
    const now = useAhora(), q = trOf(c).list.find((x) => x.p.id === pid); if (!q) return null;
    const time = q.net && red.fin[q.net.id] ? falta((red.fin[q.net.id] - now) / 1000) : '';
    return <Sheet wide title={nameOf(q.p)} onClose={() => onClose(null)}><File c={c} p={q.p}><Sell key={`${q.p.id}${q.net?.id ?? ''}`} c={c} q={q} red={red} time={time} onChange={onChange} onDone={onClose} /></File></Sheet>;
}
const LABEL: Record<number, string> = { 1: '1 hora', 6: '6 horas', 24: '1 día', 72: '3 días' };
/** Ponerle precio y tiempo a uno de la lista, o sacarlo. */
function Sell({ c, q, red, time, onChange, onDone }: { c: Career; q: Offer; red: Mercado; time: string; onChange: (c: Career) => void; onDone: (said: string | null) => void }) {
    const signed = !!useAuth().user, r = rangeOf(c, q.p), [ask, setAsk] = useState(() => Math.min(r.max, Math.max(r.min, price(q.p)))), [hours, setHours] = useState('24'), [sure, setSure] = useState(false), back = backBlock(c, q), fast = quickValue(q), full = liveOf(c).length >= MAX_LIVE;
    const step = (by: number) => setAsk((v) => Math.min(r.max, Math.max(r.min, Math.round((v * by) / 5) * 5 + (by > 1 ? 5 : -5))));
    if (q.net) return <><p>{q.net.live ? <>En venta por <b>{num(q.net.price)}</b>. {time && `Quedan ${time.toLowerCase()}. `}Si se vende, recibís {num(net(q.net.price))} créditos.</> : 'Falta señal para publicarlo. Se publica solo cuando vuelvas a entrar.'}</p>
        <button type="button" className={s.alt} disabled={red.ocupado} onClick={async () => { if (q.net!.live) onDone(await red.retirar(q.net!.id)); else { await red.alDia(); onDone(null); } }}>{red.ocupado ? 'Un momento' : q.net.live ? 'Sacarlo de la venta' : 'Probar de nuevo'}</button></>;
    return <>
        <div className={t.ask}><div><span>Precio. Recibís {num(net(ask))}</span><div className={t.price} role="group" aria-label="Precio"><button type="button" aria-label="Bajar el precio" disabled={ask <= r.min} onClick={() => step(0.9)}>−</button><b aria-live="polite">{num(ask)}</b><button type="button" aria-label="Subir el precio" disabled={ask >= r.max} onClick={() => step(1.1)}>+</button></div></div>
            <Radio label="Tiempo en venta" value={hours} onChange={setHours} options={HOURS.map((h) => ({ id: String(h), label: LABEL[h] }))} /></div>
        {signed ? <button type="button" className={s.go} disabled={red.ocupado || full} onClick={async () => { const err = await red.vender(q.p.id, ask, Number(hours)); onDone(err ?? `${nameOf(q.p)} está en venta por ${num(ask)}. Si se vende, recibís ${num(net(ask))}.`); }}>{red.ocupado ? 'Un momento' : full ? `Ya tenés ${MAX_LIVE} en venta` : 'Poner en venta'}</button> : <Enter c={c}>Entrar para venderlo a otros</Enter>}
        <div className={t.two}>{!q.rep && <button type="button" className={s.alt} disabled={!!back} onClick={() => { onChange(fromList(c, q.p.id)); onDone(`${nameOf(q.p)} volvió al plantel.`); }}>{back ?? 'Volver al plantel'}</button>}<button type="button" className={s.alt} onClick={() => setSure(true)}>Venta rápida: {num(fast)}</button></div>
        {sure && <Confirm danger title={`Vender a ${nameOf(q.p)}`} text={`Entran ${num(fast)} créditos ahora y no vuelve.`} yes={`Vender por ${num(fast)}`} no="Dejarlo en la lista" onClose={() => setSure(false)} onYes={() => { onChange(quick(c, q.p.id)); onDone(`Vendiste a ${nameOf(q.p)} por ${num(fast)}.`); }} />}
    </>;
}
