/* La parte en línea de Mi Club: los pedidos al mercado de traspasos y su paso a la partida. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { sinRepetir, TANDAS, tanda, vueltaDe, type DeCasa } from '@/features/primera/season/casa';
import { enVara, MARKET, type Card } from '@/features/primera/season/carta';
import { cuna, type Career } from '@/features/primera/season/club';
import { bidded, cardIn, endBuy, fromMarket, liveOf, publish, published, settleBids, settleSales, startBid, startBuy, toMarket, trOf, varaHoy, type BidState, type Offer, type State } from '@/features/primera/season/traspasos';

const API = '/api/juegos/traspasos';
/** Uno en venta, de otro usuario. `precio`: en los créditos de esta partida. `quedan`: segundos. */
export interface Venta { id: string; precio: number; quedan: number; carta: Card; apodo: string | null; /** Lo que hay que poner para pujar, en estos créditos y en los del mercado. Null: va solo a precio fijo. */ minimo: number | null; minimoM: number | null; /** Lo de compra rápida, en los del mercado. */ precioM: number; pujas: number; /** Vas ganando la puja. */ tuya: boolean }
type Estados = Record<string, { estado: State; quedan: number; precio?: number | null; puja?: number | null; pujas?: number }>;
interface Dio<T> { ok: boolean; /** Solo si `ok`. */ data: T; /** 0: sin señal. */ code: number; error: string }
async function pedir<T>(url: string, body?: object): Promise<Dio<T>> {
    try {
        const r = await fetch(url, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' }), q = (await r.json().catch(() => null)) as (T & { error?: string }) | null;
        return { ok: r.ok && !!q, data: q as T, code: r.status, error: q?.error ?? 'El mercado no está disponible ahora.' };
    } catch { return { ok: false, data: null as T, code: 0, error: 'Estás sin conexión. El resto de Mi Club sigue andando.' }; }
}
/** Los que venden otros usuarios. Se filtran acá, junto con los del juego. */
export async function enVenta(c: Career) {
    const r = await pedir<{ lista: Venta[] }>(`${API}?${new URLSearchParams({ sport: c.sport, gender: c.gender, orden: 'mejor' })}`);
    return r.ok ? { ...r, data: { lista: r.data.lista.map((v) => ({ ...v, carta: enVara(v.carta, varaHoy(c)), precio: fromMarket(c, v.carta, v.precio), precioM: v.precio, minimoM: v.minimo ?? null, minimo: v.minimo == null ? null : fromMarket(c, v.carta, v.minimo), pujas: v.pujas ?? 0, tuya: !!v.tuya })) } } : r;
}
/** Las tandas del juego que ya se armaron. Se guardan mientras la pestaña esté abierta. */
const armadas = new Map<string, DeCasa[]>();
/** Los que vende el juego ahora, o null mientras se arman. Va de a una tanda, para no trabar el celular. `now`: 0 hasta que haya reloj. */
export function useCasa(c: Career, now: number): DeCasa[] | null {
    const base = `${c.sport}:${c.gender}:${c.season}:${c.open?.seed ?? 0}:${cuna(c)}`, turnos = now ? Array.from({ length: TANDAS }, (_, b) => vueltaDe(b, now)).join() : '', club = useRef(c), [listas, setListas] = useState<{ key: string; l: DeCasa[] } | null>(null), key = `${base}|${turnos}`;
    useEffect(() => { club.current = c; });
    useEffect(() => {
        if (!turnos) return; let off = false;
        void (async () => {
            const l: DeCasa[] = [], keys = turnos.split(',').map((v, b) => `${base}:${b}:${v}`);
            for (const [b, id] of keys.entries()) { let t = armadas.get(id); if (!t) { await new Promise((r) => setTimeout(r, 0)); if (off) return; t = tanda(club.current, b, Number(id.slice(id.lastIndexOf(':') + 1))); armadas.set(id, t); } l.push(...t); }
            for (const id of [...armadas.keys()]) if (!keys.includes(id)) armadas.delete(id);
            await Promise.resolve(); if (!off) setListas({ key, l });
        })();
        return () => { off = true; };
    }, [base, turnos, key]);
    const l = listas?.l; return useMemo(() => (l ? sinRepetir(c, l) : null), [l, c]);
}
/** El servidor contestó que no: lo que se pidió no pasó ni va a pasar. */
const nunca = (code: number) => code === 400 || code === 409 || code === 428;

const par = (a: number, ua: string, b: number, ub: string) => `${Math.floor(a)} ${ua}${b >= 1 ? ` ${Math.floor(b)} ${ub}` : ''}`;
/** Cuánto falta, en palabras cortas. */
export const falta = (s: number) => (s <= 0 ? 'Terminó' : s < 60 ? 'Menos de 1 min' : s < 3600 ? `${Math.floor(s / 60)} min` : s < 86400 ? par(s / 3600, 'h', (s % 3600) / 60, 'min') : par(s / 86400, 'd', (s % 86400) / 3600, 'h'));

export interface Mercado {
    /** Cuándo termina cada publicación propia, en el reloj de este dispositivo. */ fin: Record<string, number>;
    /** La puja más alta por cada publicación propia. */ puja: Record<string, { monto: number; n: number }>;
    ocupado: boolean; /** Lo que se vendió o venció en la última puesta al día. */ dicho: string | null;
    alDia: () => Promise<void>; vender: (pid: string, precio: number, horas: number, /** Desde cuánto se puja. */ desde?: number) => Promise<string | null>; retirar: (id: string) => Promise<string | null>; comprar: (v: Venta) => Promise<string | null>; /** `monto`: en créditos del mercado. */ pujar: (v: Venta, monto: number, nombre: string) => Promise<string | null>;
}
/** Todo lo que se pide queda anotado antes en la partida: si se corta en el medio, la próxima vez se termina. `aviso`: lo que pasó mientras no estabas. */
export function useMercado(career: Career | null, onChange: (c: Career) => void, aviso: (t: string) => void): Mercado {
    const now = useRef(career), out = useRef({ onChange, aviso }), alive = useRef(false), busy = useRef(false), [fin, setFin] = useState<Record<string, number>>({}), [puja, setPuja] = useState<Mercado['puja']>({}), [ocupado, setOcupado] = useState(false), [dicho, setDicho] = useState<string | null>(null);
    useEffect(() => { now.current = career; out.current = { onChange, aviso }; });
    useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
    const put = useCallback((f: (c: Career) => Career) => { const was = now.current; if (!was || !alive.current) return; const n = f(was); if (n !== was) { now.current = n; out.current.onChange(n); } }, []);
    /** De a un pedido por vez. */
    const turno = useCallback(async <T,>(f: () => Promise<T>, no: T): Promise<T> => { if (busy.current) return no; busy.current = true; setOcupado(true); try { return await f(); } finally { busy.current = false; if (alive.current) setOcupado(false); } }, []);

    const mandar = useCallback(async (q: Offer): Promise<string | null> => {
        const c = now.current, n = q.net; if (!c || !n) return null; const carta = cardIn(c, q.p);
        if (!carta) { put((x) => published(x, n.id, false)); return 'Ese nombre lo escribiste vos: en el mercado van solo jugadores del juego.'; }
        const precio = toMarket(c, q.p, n.price), desde = n.start === undefined ? undefined : Math.min(precio - 1, toMarket(c, q.p, n.start));
        const r = await pedir(API, { hacer: 'publicar', v: MARKET, id: n.id, sport: c.sport, gender: c.gender, precio, ...(desde !== undefined ? { desde } : {}), horas: n.hours, carta });
        if (r.ok) { put((x) => published(x, n.id, true)); setFin((f) => ({ ...f, [n.id]: Date.now() + n.hours * 3600_000 })); return null; }
        if (nunca(r.code)) { put((x) => published(x, n.id, false)); return r.error; }
        return r.code === 401 ? 'Entrá a tu cuenta para publicarlo.' : `${r.error} Se publica solo cuando vuelvas a entrar.`;
    }, [put]);
    const cobrar = useCallback((estados: Estados) => {
        const c = now.current; if (!c) return; const como = Object.fromEntries(Object.entries(estados).map(([id, q]) => [id, q.estado])), pago = Object.fromEntries(Object.entries(estados).map(([id, q]) => [id, q.precio ?? 0]));
        const said = settleSales(c, como, pago).said; put((x) => settleSales(x, como, pago).c);
        setPuja((f) => ({ ...f, ...Object.fromEntries(Object.entries(estados).flatMap(([id, q]) => { const o = liveOf(c).find((x) => x.net!.id === id); return o && q.puja && q.precio ? [[id, { monto: Math.round((q.puja * o.net!.price) / q.precio), n: q.pujas ?? 1 }]] : []; })) }));
        setFin((f) => ({ ...f, ...Object.fromEntries(Object.entries(estados).filter(([, q]) => q.estado === 'activo').map(([id, q]) => [id, Date.now() + q.quedan * 1000])) }));
        if (said.length && alive.current) { setDicho(said.join(' ')); out.current.aviso(said.join(' ')); }
    }, [put]);
    const cerrarCompra = useCallback(async (id: string, first: boolean): Promise<string | null> => {
        const r = await pedir<{ carta: Card }>(API, { hacer: 'comprar', v: MARKET, id });
        if (r.ok) { put((x) => endBuy(x, id, r.data.carta)); return null; }
        if (nunca(r.code) || (first && r.code === 401)) { put((x) => endBuy(x, id, null)); return r.error; }
        return `${r.error} Los créditos quedan apartados y la compra se termina sola cuando vuelvas a entrar.`;
    }, [put]);

    /** Cómo van las pujas propias: la ganada trae al jugador, la superada devuelve los créditos. */
    const misPujas = useCallback(async (): Promise<boolean> => {
        const c = now.current, l = c ? trOf(c).pujas ?? [] : []; if (!c || !l.length) return true;
        const r = await pedir<{ pujas: Record<string, BidState & { quedan: number }> }>(API, { hacer: 'pujas', ids: l.map((q) => q.id) }); if (!r.ok) return false;
        const said = settleBids(now.current ?? c, r.data.pujas).said; put((x) => settleBids(x, r.data.pujas).c);
        setFin((f) => ({ ...f, ...Object.fromEntries(Object.entries(r.data.pujas).map(([id, q]) => [id, Date.now() + q.quedan * 1000])) }));
        if (said.length && alive.current) { setDicho(said.join(' ')); out.current.aviso(said.join(' ')); }
        return true;
    }, [put]);
    const alDia = useCallback(() => turno(async () => {
        const c = now.current; if (!c?.ut) return;
        const buy = trOf(c).buy; if (buy) await cerrarCompra(buy.id, false);
        for (const q of liveOf(now.current ?? c).filter((x) => !x.net!.live)) await mandar(q);
        await misPujas();
        const ids = liveOf(now.current ?? c).filter((x) => x.net!.live).map((x) => x.net!.id); if (!ids.length) return;
        const r = await pedir<{ estados: Estados }>(API, { hacer: 'estado', ids }); if (r.ok) cobrar(r.data.estados);
    }, undefined), [turno, cerrarCompra, mandar, cobrar, misPujas]);
    const vender = useCallback((pid: string, precio: number, horas: number, desde?: number) => turno(async () => {
        const id = crypto.randomUUID(); put((x) => publish(x, pid, id, precio, horas, desde));
        const q = now.current && liveOf(now.current).find((x) => x.net!.id === id); return q ? mandar(q) : 'No se puede poner en venta.';
    }, 'Esperá un momento.'), [turno, put, mandar]);
    const retirar = useCallback((id: string) => turno(async () => {
        const r = await pedir<{ estados: Estados }>(API, { hacer: 'retirar', ids: [id] });
        if (r.ok) { cobrar(r.data.estados); return r.data.estados[id]?.estado === 'ajeno' ? 'Lo publicaste con otra cuenta. Entrá con esa para sacarlo.' : r.data.estados[id]?.estado === 'activo' ? 'Ya tiene una puja: sigue en venta hasta que termine.' : null; } return r.code === 401 ? 'Entrá a tu cuenta para retirarlo.' : r.error;
    }, 'Esperá un momento.'), [turno, cobrar]);
    const comprar = useCallback((v: Venta) => turno(async () => {
        put((x) => startBuy(x, v.id, v.precio)); return now.current && trOf(now.current).buy?.id === v.id ? cerrarCompra(v.id, true) : 'No se puede comprar ahora.';
    }, 'Esperá un momento.'), [turno, put, cerrarCompra]);
    const pujar = useCallback((v: Venta, monto: number, nombre: string) => turno(async () => {
        const c = now.current; if (!c) return null;
        // Si ya tenía una por ese jugador, primero se cierra la de antes: así vuelven esos créditos.
        if (trOf(c).pujas?.some((q) => q.id === v.id) && !(await misPujas())) return 'El mercado no está disponible ahora.';
        put((x) => startBid(x, v.id, fromMarket(x, v.carta, monto), monto, nombre)); const mia = now.current && trOf(now.current).pujas?.find((q) => q.id === v.id);
        if (!mia || mia.m !== monto) return mia ? 'Ya vas ganando esa puja.' : 'No se puede pujar ahora.';
        const r = await pedir<{ quedan: number }>(API, { hacer: 'pujar', v: MARKET, id: v.id, monto });
        if (r.ok) { put((x) => bidded(x, v.id, true)); setFin((f) => ({ ...f, [v.id]: Date.now() + r.data.quedan * 1000 })); return null; }
        if (nunca(r.code) || r.code === 401) { put((x) => bidded(x, v.id, false)); return r.error; }
        return `${r.error} Los créditos quedan apartados hasta saber si la puja entró.`;
    }, 'Esperá un momento.'), [turno, put, misPujas]);
    return { fin, puja, ocupado, dicho, alDia, vender, retirar, comprar, pujar };
}
