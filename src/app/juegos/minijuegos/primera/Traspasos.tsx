/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import Link from 'next/link';
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useAuth } from '@/context/AuthContext';
import { nameOf, ovr, POS_LABEL, SKILL_KEYS, skillLabel, STARTERS, type Player } from '@/features/primera/data/model';
import { HOURS, MAX_LIVE, net } from '@/features/primera/season/carta';
import { shownIn, type Career } from '@/features/primera/season/club';
import { wageText } from '@/features/primera/season/office';
import { filtrar, GRUPOS, ordenar, puesta, type Filtros, type Orden, type Puesto } from '@/features/primera/season/filtros';
import { askFor, backBlock, buyBlock, buyCasa, fromList, LIST, listBlock, liveOf, quick, quickValue, rangeOf, salaryIn, toList, trOf, type Offer } from '@/features/primera/season/traspasos';
import { Escala, useEscala } from './escala';
import Carrusel from './Carrusel';
import FiltrosMercado from './FiltrosMercado';
import Mosaico from './Mosaico';
import { PlayerCard } from './PackOpening';
import { Confirm, Sheet } from './menu';
import { enVenta, falta, useCasa, type Mercado, type Venta } from './traspasosRed';
import { Radio } from './ui';
import s from './game.module.css';
import k from './menu.module.css';
import t from './traspasos.module.css';

/** Al girar pasan muchas: la que no cambió no se dibuja de nuevo. */
const Quieta = memo(PlayerCard);
const num = (n: number) => n.toLocaleString('es-AR');
/** El reloj de la pantalla: alcanza con que se mueva cada tanto. */
function useAhora() { const [at, setAt] = useState(0); useEffect(() => { const tick = () => setAt(Date.now()), id = setInterval(tick, 20_000), first = setTimeout(tick, 0); return () => { clearInterval(id); clearTimeout(first); }; }, []); return at; }

/** El mercado de traspasos de Mi Club: lo que venden el juego y otros usuarios, y tu lista. Lo de los usuarios es lo único que usa internet. */
export default function Traspasos({ c, onChange, red }: { c: Career; onChange: (c: Career) => void; red: Mercado }) {
    const [mine, setMine] = useState(false), n = trOf(c).list.length, { alDia } = red;
    useEffect(() => { void alDia(); }, [alDia]);
    const sides = <div className={t.sides} role="group" aria-label="Traspasos"><button type="button" aria-pressed={!mine} onClick={() => setMine(false)}>Comprar</button><button type="button" aria-pressed={mine} onClick={() => setMine(true)}>Mi lista{n > 0 && <b>{n}</b>}</button></div>;
    return mine ? <Mine c={c} onChange={onChange} red={red} sides={sides} /> : <Buy c={c} onChange={onChange} red={red} sides={sides} />;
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
const ORDER: { id: Orden; label: string }[] = [{ id: 'mejor', label: 'Mejores' }, { id: 'barato', label: 'Baratos' }, { id: 'cierra', label: 'Por vencer' }];
type Una = Puesto & { venta?: Venta };
function Buy({ c, onChange, red, sides }: { c: Career; onChange: (c: Career) => void; red: Mercado; sides: ReactNode }) {
    const signed = !!useAuth().user, [f, setF] = useState<Filtros>({}), [orden, setOrden] = useState<Orden>('mejor'), [filtrando, setFiltrando] = useState(false), [got, setGot] = useState<{ at: number; l: Venta[] } | null>(null), [bad, setBad] = useState<string | null>(null), [on, setOn] = useState<Una | null>(null), [said, setSaid] = useState<string | null>(null), now = useAhora(), casa = useCasa(c, now);
    const club = useRef(c); useEffect(() => { club.current = c; });
    const read = useCallback(async () => { const r = await enVenta(club.current); setBad(r.ok ? null : r.error); if (r.ok) setGot({ at: Date.now(), l: r.data.lista }); }, []);
    useEffect(() => { let off = false; void (async () => { await Promise.resolve(); if (!off) await read(); })(); return () => { off = true; }; }, [read]);
    const all = useMemo<Una[]>(() => [...(got?.l ?? []).map((v) => ({ ...puesta({ ...v, fin: got!.at + v.quedan * 1000 }), venta: v })), ...(casa ?? []).map(puesta)], [got, casa]);
    const list = useMemo(() => ordenar(filtrar(all, f, c.sport, c.credits), orden).filter((q) => q.fin > now) as Una[], [all, f, orden, c.sport, c.credits, now]), left = (q: Una) => (q.fin - now) / 1000;
    const p = on?.p, pend = trOf(c).buy, best = p ? Math.max(0, ...c.squad.filter((x) => x.pos === p.pos).map((x) => shownIn(c)(ovr(x)))) : 0, why = on && buyBlock(c, on.precio, on.casa), at = ORDER.findIndex((q) => q.id === orden), puestos = GRUPOS.filter((g) => f[g]), libre = !!on?.casa || signed;
    const comprar = async (q: Una) => {
        if (q.casa) { onChange(buyCasa(c, q.id, q.precio, q.carta)); setSaid(`${nameOf(q.p)} ya es de tu club.`); setOn(null); return; }
        const err = await red.comprar(q.venta!); setSaid(err ?? `${nameOf(q.p)} ya es de tu club.`); setOn(null); void read();
    };
    // Las cartas del mercado ya vienen como se ven.
    return <Escala>
        <div className={t.bar}>{sides}
            <button type="button" className={t.order} data-on={puestos.length > 0 || undefined} onClick={() => setFiltrando(true)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4" /></svg>Filtros{puestos.length > 0 && <b>{puestos.length}</b>}</button>
            <button type="button" className={t.order} aria-label={`Orden: ${ORDER[at].label}. Cambiar`} onClick={() => setOrden(ORDER[(at + 1) % ORDER.length].id)}>{ORDER[at].label}<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4" /></svg></button>
            {casa && <p className={t.cuantos}>{list.length === 1 ? '1 jugador' : `${num(list.length)} jugadores`}</p>}<p className={t.caja}>{`${num(c.credits)} créditos`}</p></div>
        {(said || pend || red.dicho || bad) && <p className={k.top} role="status">{said ?? (!pend ? red.dicho : null) ?? (pend ? `Hay una compra de ${num(pend.price)} créditos en curso. Se termina sola cuando haya señal.` : 'Sin conexión con los demás usuarios: se ven solo los que vende el juego.')}</p>}
        {!casa ? <p className={t.empty} role="status">Buscando jugadores</p>
            : !list.length ? <div className={t.empty} role="status"><strong>Nadie vende algo así ahora.</strong><span>Probá sacando algún filtro. Cada media hora entran jugadores nuevos.</span><button type="button" className={s.alt} onClick={() => setF({})}>Sacar los filtros</button></div>
                : <Carrusel key={`${JSON.stringify(f)}${orden}`} items={list} label="En venta" name={(q) => nameOf(q.p)} card={(q) => <Quieta c={c} p={q.p} />} onOpen={(q) => { setSaid(null); setOn(q); }} pie={(q) => <div className={t.frente}>
                    <div><b data-ok={q.precio <= c.credits || undefined}>{num(q.precio)}<small>créditos</small></b><span><i>{`${q.p.age} años`}</i> · <i>{falta(left(q))}</i></span>{q.apodo && <span data-de>{`Lo vende ${q.apodo}`}{q.casa && <em>Club del juego</em>}</span>}</div>
                    <button type="button" className={s.go} onClick={() => { setSaid(null); setOn(q); }}>Ver y comprar</button></div>} />}
        {filtrando && <FiltrosMercado sport={c.sport} l={all} f={f} credits={c.credits} onChange={setF} onClose={() => setFiltrando(false)} />}
        {on && p && <Sheet wide title={nameOf(p)} onClose={() => setOn(null)}><File c={c} p={p}>
            {on.apodo && <p className={t.de}>{`Lo vende ${on.apodo}`}{on.casa && <small>Club del juego</small>}</p>}
            <p>{best ? ovr(p) > best ? `Mejora ${ovr(p) - best} a tu mejor ${POS_LABEL[p.pos].toLowerCase()}.` : `Tu mejor ${POS_LABEL[p.pos].toLowerCase()} vale ${best}.` : 'No tenés a nadie en ese puesto.'} Quedan {falta(left(on)).toLowerCase()}.{` ${wageText(salaryIn(c, p))}`}{libre && ` Tenés ${num(c.credits)} créditos.`}</p>
            {libre ? <button type="button" className={s.go} disabled={!!why || red.ocupado} onClick={() => void comprar(on)}>{red.ocupado ? 'Un momento' : why ?? `Comprar por ${num(on.precio)}`}</button>
                : <><p>Para comprarle a otro usuario hace falta una cuenta, así sabemos a quién pagarle.</p><Enter c={c}>Entrar a tu cuenta</Enter></>}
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
            : <Mosaico c={c} label="Mi lista" l={tr.list.map((x) => x.p)} onOpen={(p) => { setSaid(null); setOn(p.id); }} pie={(p) => { const x = tr.list.find((y) => y.p.id === p.id)!; return x.net ? <><b data-ok="">{num(x.net.price)}</b><small>{x.net.live ? time(x) || 'En venta' : 'Sin señal'}</small></> : <small data-rep={x.rep || undefined}>{x.rep ? 'Repetido' : 'Sin precio'}</small>; }} />}
        {add && <Sheet wide title="Sumar del plantel" onClose={() => setAdd(false)}><p>Solo suplentes que no te dejan un puesto sin cubrir. Mientras están en la lista no juegan.</p><Mosaico c={c} label="Suplentes" l={bench} onOpen={(p) => { onChange(toList(c, p.id)); setAdd(false); setOn(p.id); }} pie={(p) => <b>{num(askFor(c, p))}</b>} /></Sheet>}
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
    const signed = !!useAuth().user, r = rangeOf(c, q.p), [ask, setAsk] = useState(() => askFor(c, q.p)), [hours, setHours] = useState('24'), [sure, setSure] = useState(false), back = backBlock(c, q), fast = quickValue(q), full = liveOf(c).length >= MAX_LIVE;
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
