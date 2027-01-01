/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { logroLabel, logroOf } from '@/features/primera/data/logros';
import { totOf } from '@/features/primera/data/tots';
import { totwOf } from '@/features/primera/data/totw';
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { findClub, nameOf, ovr, POS_LABEL, SKILL_KEYS, skillLabel, type Esp, type Player } from '@/features/primera/data/model';
import { freshCards, igualDe, peorQue, saleOf, shopOf, type Career } from '@/features/primera/season/club';
import { cardBlock, quickValue, trOf } from '@/features/primera/season/traspasos';
import { cardSale, cardTier, TIERS, type Pack } from '@/features/primera/season/packs';
import { contrast } from '@/features/primera/render/figure';
import { useEscala } from './escala';
import Face from './Face';
import { paraQue } from './Mejoras';
import { Icon } from './menu';
import Revelado, { Brillo } from './Revelado';
import { Shield } from './Shield';
import { teamFlag } from '@/features/primera/data/flags';
import Puesto from './Puesto';
import { useBack } from './ui';
import s from './game.module.css';
import g from './packs.module.css';

/** El sobre cerrado: envoltorio liso, con los bordes en zigzag. */
export function PackArt({ pack, sport }: { pack: Pack | 'navidad' | 'anio'; sport: string }) {
    const zig = (y: number, up: number) => Array.from({ length: 20 }, (_, i) => `L${(up > 0 ? 200 - i * 10 - 5 : i * 10 + 5)} ${y - 7} L${up > 0 ? 200 - i * 10 - 10 : i * 10 + 10} ${y}`).join('');
    return <svg viewBox="0 0 200 290" className={g.art} data-p={pack} aria-hidden="true">
        <path d={`M0 10 ${zig(10, -1)} V283 ${zig(283, 1)} Z`} fill="var(--c)" />
        {[52, 102, 152, 202].map((y) => <path key={y} d={`M0 ${y} 100 ${y + 46} 200 ${y} V${y + 22} L100 ${y + 68} 0 ${y + 22}Z`} fill="var(--c2)" />)}
        <path d="M0 10h200v30H0zM0 253h200v30H0z" fill="var(--k)" opacity=".16" />{[17, 24, 31, 260, 267, 274].map((y) => <path key={y} d={`M0 ${y}h200`} stroke="var(--k)" strokeOpacity=".28" />)}
        {pack === 'navidad' && <path d={COPOS_SOBRE} fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />}
        {pack === 'anio' && <Fuegos l={FUEGOS_SOBRE} w={3.4} />}
        <path d="M40 74h120v84c0 26-34 34-60 50-26-16-60-24-60-50Z" fill="var(--k)" />
        <text x="100" y="132" textAnchor="middle" fontSize="44" fontWeight="900" fill="var(--c)">G22</text><text x="100" y="155" textAnchor="middle" fontSize="13" fontWeight="800" fill="var(--c)">{sport === 'rugby' ? 'RUGBY' : 'HOCKEY'}</text>
        {pack === 'navidad' ? <><text x="100" y="225" textAnchor="middle" fontSize="20" fontWeight="900" fill="var(--k)">REGALO DE</text><text x="100" y="248" textAnchor="middle" fontSize="27" fontWeight="900" fill="var(--k)">NAVIDAD</text></>
            : pack === 'anio' ? <><text x="100" y="221" textAnchor="middle" fontSize="15" fontWeight="900" fill="var(--k)">REGALO DE</text><text x="100" y="248" textAnchor="middle" fontSize="26" fontWeight="900" fill="var(--k)">AÑO NUEVO</text></>
            : <text x="100" y="242" textAnchor="middle" fontSize="25" fontWeight="900" fill="var(--k)">{pack === 'basico' ? 'BÁSICO' : pack.toUpperCase()}</text>}
    </svg>;
}

const SHAPE = 'M0 26C18 26 26 16 28 4H172C174 16 182 26 200 26V234C200 250 150 252 100 277 50 252 0 250 0 234Z';
/** Lo que dice el pie de una carta especial, al lado del puesto: el color solo no alcanza. */
const PIE: Record<Esp, string> = { navidad: ' · Navidad', anio: ' · Año Nuevo', figura: ' · Figura', mejor: ' · 2026', semana: ' · TOTW', tots: ' · TOTS' };
/** El país de una leyenda: en su carta va la camiseta de su selección. */
export const landTeam = (p: Pick<Player, 'from'>) => findClub('rugby', `nat-${(p.from ?? 'ARG').toLowerCase()}`);
/** De quién es la carta: sirve la partida entera. */
export type CardOf = Pick<Career, 'sport' | 'gender'> & { you: Pick<Career['you'], 'kit'> & { name?: string } };
/** Un copo de seis puntas, con dos ramitas en cada una. */
const copo = (x: number, y: number, r: number) => [0, 60, 120, 180, 240, 300].map((g) => { const at = (d: number, t: number) => `${(x + d * r * Math.cos(((g + t) * Math.PI) / 180)).toFixed(1)} ${(y + d * r * Math.sin(((g + t) * Math.PI) / 180)).toFixed(1)}`; return `M${x} ${y}L${at(1, 0)}M${at(0.52, 0)}L${at(0.86, 24)}M${at(0.52, 0)}L${at(0.86, -24)}`; }).join('');
const COPOS = [[166, 36, 15], [181, 74, 10], [148, 62, 9], [50, 26, 10], [18, 134, 11], [187, 112, 9], [16, 166, 9]].map(([x, y, r]) => copo(x, y, r)).join('');
const COPOS_SOBRE = [[22, 66, 13], [178, 60, 15], [20, 118, 11], [181, 112, 12], [24, 172, 13], [177, 166, 11]].map(([x, y, r]) => copo(x, y, r)).join('');
const COPOS_CHICA = [[158, 48, 26], [32, 150, 22], [184, 112, 17]].map(([x, y, r]) => copo(x, y, r)).join('');
/** Un fuego artificial: rayos que se abren desde el centro, uno largo y uno corto, y una chispa en la punta de los largos. */
const fuego = (x: number, y: number, r: number) => Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6, at = (d: number) => `${(x + d * r * Math.cos(a)).toFixed(1)} ${(y + d * r * Math.sin(a)).toFixed(1)}`; return i % 2 ? `M${at(0.34)}L${at(0.66)}` : `M${at(0.34)}L${at(0.8)}M${at(1)}L${at(1.02)}`; }).join('');
/** Van de a dos colores: los pares, blancos; los impares, dorados. */
const fuegos = (l: number[][]) => [0, 1].map((k) => l.filter((_, i) => i % 2 === k).map(([x, y, r]) => fuego(x, y, r)).join(''));
const FUEGOS = fuegos([[160, 48, 32], [48, 34, 17], [22, 128, 20], [186, 108, 18], [100, 22, 12], [178, 158, 15]]), FUEGOS_SOBRE = fuegos([[28, 62, 19], [172, 60, 22], [16, 118, 13], [184, 116, 13], [24, 176, 17], [176, 172, 19]]), FUEGOS_CHICA = fuegos([[152, 52, 44], [30, 150, 32], [188, 130, 24]]);
const Fuegos = ({ l, w }: { l: string[]; w: number }) => <>{l.map((d, i) => <path key={i} d={d} fill="none" stroke={i ? '#ffe14d' : '#fff'} strokeWidth={w} strokeLinecap="round" />)}</>;
/** La nieve que se junta sobre el pie. */
const NIEVE = 'M0 188Q14 180 30 187T62 186T98 188T132 185T168 188T200 185V197Q184 203 170 197T138 198T104 197T70 200T36 197T0 199Z';
/** El dibujo del fondo, uno por cada diseño. Es el mismo en la carta grande y en la chica, donde los copos van menos y más gruesos para que se distingan. */
const Fondo = ({ de, chica }: { de: string; chica?: boolean }) => <>{de === 'navidad' ? <path d={chica ? COPOS_CHICA : COPOS} fill="none" stroke="#fff" strokeWidth={chica ? 6 : 2.2} strokeLinecap="round" /> : de === 'anio' ? <><path d="M0 196 200 76v44L0 240Z" fill="var(--c2)" /><Fuegos l={chica ? FUEGOS_CHICA : FUEGOS} w={chica ? 7 : 3} /></> : de === 'semana' ? [-120, -60, 0, 60, 120, 180].map((x) => <path key={x} d={`M${x} 200 L${x + 110} 0h16L${x + 16} 200Z`} fill="var(--c2)" />) : de === 'tots' ? [96, 74, 52, 30].map((r, i) => <path key={r} d={`M100 ${96 - r}L${100 + r} 96 100 ${96 + r} ${100 - r} 96Z`} fill={i % 2 ? 'var(--c)' : 'var(--c2)'} />) : de === 'mejor' ? <path d="M0 196V96L200 -34V66Z" fill="var(--c2)" /> : de === 'figura' ? [18, 58, 98, 138, 178].map((x) => <path key={x} d={`M${x} 0h20v280h-20z`} fill="var(--c2)" />) : [-40, 14, 68, 122, 176].map((y) => <path key={y} d={`M0 ${y + 40} 100 ${y} 200 ${y + 40} V${y + 64} L100 ${y + 24} 0 ${y + 64}Z`} fill="var(--c2)" />)}</>;
/** El color del pie y su borde: la nieve en Navidad, una línea en las otras. */
const Pie = ({ de }: { de: string }) => <><path d="M0 192h200v90H0z" fill="var(--pie, var(--k))" />{de === 'navidad' ? <path d={NIEVE} fill="#fff" /> : <path d="M0 192h200v5H0z" fill="var(--linea, var(--e))" />}</>;
/** La carta de un jugador: el color sale de su valoración y la cabeza asoma por arriba. La de una leyenda y las especiales tienen el suyo. */
export function PlayerCard({ c, p, rep }: { c: CardOf; p: Player; rep?: boolean }) {
    const see = useEscala(), id = useId(), v = ovr(p), land = p.leg || (p.esp === 'mejor' && !p.club), club = land ? landTeam(p) : p.club ? findClub(c.sport, p.club) : undefined, flag = land && club ? teamFlag(club.id) : undefined, t = cardTier(p, see(v), c.sport), logro = p.esp === 'mejor' ? logroOf(p.club, p) : undefined, kit = club?.kit ?? c.you.kit, clip = `url(#${id})`;
    return <span className={g.front} data-tier={t.id} data-esp={p.esp}>
        <svg viewBox="0 0 200 280" aria-hidden="true"><clipPath id={id}><path d={SHAPE} /></clipPath><g clipPath={clip}><path d="M0 0h200v280H0z" fill="var(--c)" />
            <Fondo de={t.id} /></g><path d={SHAPE} fill="none" stroke="var(--e)" strokeWidth="5" /></svg>
        <span className={g.shot}><Face shot="busto" sport={c.sport} female={c.gender === 'f'} kit={kit} p={p} /></span>
        <svg viewBox="0 0 200 280" aria-hidden="true"><g clipPath={clip}><Pie de={t.id} /></g></svg>
        <span className={g.rate}><b>{see(v)}</b></span>
        {/* eslint-disable-next-line @next/next/no-img-element -- SVG local estático */}
        {club && <span className={g.crest}>{flag ? <img src={flag} alt="" width={64} height={46} loading="lazy" decoding="async" /> : <Shield name={club.name} kit={club.kit} size={64} big />}</span>}
        {club && <span className={g.from}><span data-long={club.name.length > 15 || undefined}>{club.name}</span></span>}
        <span className={g.name}><b data-long={nameOf(p).length > 10 || undefined}>{nameOf(p)}</b><small data-rep={rep || undefined}>{rep ? 'Repetido' : <>{POS_LABEL[p.pos]}{logro ? <> · {logroLabel(logro)}</> : p.esp ? <>{PIE[p.esp]}{p.esp === 'semana' && ` ${totwOf(p.club, p)?.n ?? ''}`}</> : ''}</>}</small></span>
    </span>;
}
/** La carta en chico, para la cancha y el banco: el mismo diseño, con la cara y el puntaje. El nombre va afuera, que ahí adentro no se lee. */
export function CartaChica({ c, p, v, off }: { c: CardOf; p: Player; /** El puntaje que lleva escrito. */ v: number; /** Está fuera de su puesto: el puntaje va en rojo. */ off?: boolean }) {
    const see = useEscala(), id = useId(), club = p.leg || (p.esp === 'mejor' && !p.club) ? landTeam(p) : p.club ? findClub(c.sport, p.club) : undefined, t = cardTier(p, see(ovr(p)), c.sport), clip = `url(#${id})`;
    return <span className={`${g.front} ${g.chica}`} data-tier={t.id} aria-hidden="true">
        <svg viewBox="0 0 200 280"><clipPath id={id}><path d={SHAPE} /></clipPath><g clipPath={clip}><path d="M0 0h200v280H0z" fill="var(--c)" /><Fondo de={t.id} chica /></g></svg>
        <span className={g.shot}><Face shot="busto" sport={c.sport} female={c.gender === 'f'} kit={club?.kit ?? c.you.kit} p={p} /></span>
        <svg viewBox="0 0 200 280">{(p.leg || p.esp) && <g clipPath={clip}><g transform="translate(0 34)"><Pie de={t.id} /></g></g>}<path d={SHAPE} fill="none" stroke="var(--e)" strokeWidth="9" /></svg>
        <b className={g.vale} data-off={off || undefined}>{v}</b>
    </span>;
}
/** Una carta suelta, de `w` píxeles de ancho (o una medida de CSS). El color sale de su valoración o de `esp`. */
export const Carta = ({ p, c, w = 150 }: { p: Player; c: CardOf; w?: number | string }) => <span className={g.suelta} style={{ '--w': typeof w === 'number' ? `${w}px` : w } as CSSProperties}><PlayerCard c={c} p={p} /></span>;
const Back = ({ pack }: { pack: Pack }) => <span className={g.rear} data-p={pack}><svg viewBox="0 0 200 280" aria-hidden="true"><path d={SHAPE} fill="var(--c)" /><path d="M36 62h128v82c0 28-36 36-64 54-28-18-64-26-64-54Z" fill="var(--k)" /><text x="100" y="130" textAnchor="middle" fontSize="46" fontWeight="900" fill="var(--c)">G22</text><path d={SHAPE} fill="none" stroke="var(--c2)" strokeWidth="6" /></svg></span>;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v)), out = (v: number) => 1 - (1 - clamp01(v)) ** 3, both = (v: number) => { const x = clamp01(v); return x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2; }, mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** Los tiempos desde que se rompe el sobre, en ms: salen y giran; en `front` se para con la mejor a pantalla entera hasta que se toca; ahí aparece su carta, y después las otras. */
const T = { rise: 250, spin: 1900, front: 2000, flip: 2010, rest: 3000, end: 4200 };
const SMALL = 0.72, SEAT = [0, -1, 1, -2, 2];
/** Dónde va cada carta sobre la mesa, en anchos de carta. Cuando se vende una, las demás se acomodan al medio. */
const seatsOf = (n: number) => { const l = SEAT.slice(0, n).map((q) => (q ? Math.sign(q) * (0.92 + (Math.abs(q) - 1) * 0.78) : 0)), mid = (Math.min(...l) + Math.max(...l)) / 2; return l.map((x) => x - mid); };
type Step = 'sobre' | 'abre' | 'elegir';
/** Las cartas elegidas van volando a su lugar: el plantel, el mercado o la caja. `at` son sus lugares en la mesa; `pay`, lo que dan por cada una. */
interface Vuelo { a: 'plantel' | 'mercado' | 'venta'; at: number[]; pay: number[]; then: () => void }
/** En ms: cuándo sale la primera, cada cuánto las demás, cuánto tarda cada una y cuánto se ve el final. */
const V = { sale: 200, cada: 110, viaje: 660, queda: 460 };
const pose = (x: number, y: number, size: number, z = 0) => `translate(-50%, -50%) perspective(1100px) translate3d(${x}px, ${y}px, 0) scale(${size}) rotateY(0deg) rotate(${z}deg)`;
const quieta = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const better = (by: number) => (by > 0 ? `Mejora ${by} en su puesto.` : 'Mejora apenas en su puesto.');

/** Abrir un sobre: se toca, se rompe, las cartas giran y la mejor queda en el medio. Son todas tuyas: se toca una para verla o venderla. */
export default function PackOpening({ c, fresh, said, onKeep, onSell, onSwap, onList, onSellAll, onLater }: { c: Career; /** Recién abierto: con toda la animación. */ fresh: boolean; /** Lo que pasó con el último. */ said?: string; onKeep: () => void; onSell: (id: string) => void; /** De un repetido, la otra versión pasa al plantel. */ onSwap: (id: string) => void; /** A la lista de traspasos, a ponerle precio. */ onList: (id: string) => void; onSellAll: () => void; onLater: () => void }) {
    const see = useEscala(), open = c.ut!.open!, l = open.cards.slice().sort((a, b) => ovr(b) - ovr(a) || b.pot - a.pot || a.id.localeCompare(b.id));
    const [step, setStep] = useState<Step>(fresh ? 'sobre' : 'elegir'), rep = (id: string) => !!open.rep?.includes(id), [on, setOn] = useState((l.find((q) => !rep(q.id)) ?? l[0]).id), [sure, setSure] = useState<'una' | 'todas' | null>(null), [vuelo, setVuelo] = useState<Vuelo | null>(null), [llegan, setLlegan] = useState(0), [best, setBest] = useState(!fresh), [ver, setVer] = useState(false), host = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null), items = useRef<(HTMLButtonElement | null)[]>([]), start = useRef(0), vista = useRef(false), go = useRef<HTMLButtonElement>(null), caja = useRef<HTMLDivElement>(null), sitio = useRef<{ x: number; y: number; size: number }[]>([]), ya = useRef<(() => void) | null>(null);
    const count = l.length, left = freshCards(c), all = saleOf(c);
    useBack(vuelo ? () => ya.current?.() : onLater);
    useEffect(() => {
        if (!vuelo) return;
        const el = stage.current!, box = caja.current!, w = parseFloat(el.style.getPropertyValue('--w')), H = box.offsetHeight, n = vuelo.at.length, X = box.offsetLeft + box.offsetWidth / 2 - el.offsetLeft - el.clientWidth / 2, Y = box.offsetTop + H / 2 - el.offsetTop - el.clientHeight * 0.53, small = (H * 0.86) / (w * 1.4), clocks: ReturnType<typeof setTimeout>[] = [], moves: Animation[] = []; let done = false;
        const end = () => { if (done) return; done = true; vuelo.then(); setVuelo(null); };
        vuelo.at.forEach((i, j) => {
            const b = items.current[i], q = sitio.current[i], delay = V.sale + j * V.cada, lean = q && q.x > X ? 7 : -7; if (!b || !q) return;
            // Se levanta, va hasta arriba de la caja y se mete por atrás del frente.
            moves.push(b.animate([
                { transform: pose(q.x, q.y, q.size), easing: 'cubic-bezier(.3, 0, .3, 1)' }, { transform: pose(q.x * 0.94, q.y - w * 0.12, q.size * 1.05, lean), offset: 0.24, easing: 'cubic-bezier(.5, 0, .3, 1)' },
                { transform: pose(X, Y - H * 1.35, small * 1.35), offset: 0.76, easing: 'cubic-bezier(.5, 0, .9, .6)' }, { transform: pose(X, Y, small) },
            ], { duration: V.viaje, delay, fill: 'forwards' }));
            clocks.push(setTimeout(() => { setLlegan(j + 1); box.animate([{ transform: 'none' }, { transform: 'translateY(5px) scale(1.03, .95)' }, { transform: 'none' }], { duration: 190, easing: 'ease-out' }); }, delay + V.viaje * 0.94));
        });
        clocks.push(setTimeout(end, V.sale + (n - 1) * V.cada + V.viaje + V.queda)); ya.current = end;
        return () => { ya.current = null; for (const t of clocks) clearTimeout(t); for (const m of moves) m.cancel(); };
    }, [vuelo]);
    useEffect(() => { if (step !== 'abre') go.current?.focus({ preventScroll: true }); }, [step]);
    useEffect(() => {
        const el = stage.current!, seats = seatsOf(count); let raf = 0;
        const place = (t: number) => {
            const W = el.clientWidth, H = el.clientHeight, w = Math.min(W * 0.225, (H * 0.9) / 1.4); el.style.setProperty('--w', `${w}px`);
            const spin = out((t - T.rise) / (T.spin - T.rise)), rise = out((t - T.rise) / 700), front = both((t - T.spin) / (T.front - T.spin)), flip = clamp01((t - T.flip) / 1), pop = out((t - T.flip) / 420);
            items.current.forEach((b, i) => {
                if (!b) return;
                // En la ronda, la mejor termina adelante. Atrás van más chicas y más arriba.
                const a = (i / 5) * Math.PI * 2 + (1 - spin) * -Math.PI * 5, near = (Math.cos(a) + 1) / 2, ring = { x: Math.sin(a) * Math.min(W * 0.34, w * 1.9) * rise, y: mix(H * 0.12, 0, rise) - (1 - near) * H * 0.1 * rise, s: mix(0.3, mix(0.42, 0.74, near), rise) };
                const home = { x: seats[i] * w, y: i ? w * 0.1 : 0, s: i ? SMALL : 1 };
                const k = i ? both((t - T.rest - i * 110) / 620) : front, x = mix(ring.x, home.x, k), y = mix(ring.y, home.y, k), size = mix(ring.s, home.s, k) * (i ? 1 : mix(0.72, 1, pop));
                const turn = i ? both((t - T.rest - 180 - i * 110) / 620) : flip, ry = mix(180 - Math.sin(a) * 38 * (1 - k), 0, turn), up = Math.cos((ry * Math.PI) / 180) > 0;
                sitio.current[i] = { x, y, size }; b.style.transform = `translate(-50%, -50%) perspective(1100px) translate3d(${x}px, ${y}px, 0) scale(${size}) rotateY(${ry}deg)`;
                b.style.zIndex = String(i ? Math.round(near * 10) : 20); b.style.opacity = String(t < T.rise ? 0 : i ? mix(clamp01((t - T.rise) / 200), 0, clamp01((t - T.spin) / 200) * (1 - clamp01((t - T.rest - i * 110) / 160))) : t < T.flip ? clamp01((t - T.rise) / 200) * (1 - clamp01((t - T.spin) / 200)) : 1); b.dataset.up = up ? '1' : '0';
            });
        };
        const tick = () => {
            if (step === 'abre' && !start.current) start.current = performance.now();
            if (step === 'abre' && !vista.current && performance.now() - start.current > T.front) start.current = performance.now() - T.front;
            const t = step === 'elegir' ? T.end : performance.now() - start.current; place(t);
            if (step !== 'abre') return;
            setVer(t >= T.front && !vista.current); if (t >= T.flip) setBest(true);
            if (t >= T.end) { setStep('elegir'); return; }
            raf = requestAnimationFrame(tick);
        };
        if (step === 'sobre') place(0); else tick();
        const see = new ResizeObserver(() => { if (step === 'sobre') place(0); else if (step === 'elegir') place(T.end); }); see.observe(el);
        return () => { cancelAnimationFrame(raf); see.disconnect(); };
    }, [step, count]);
    const tear = () => { if (quieta()) { skip(); return; } start.current = 0; vista.current = false; try { navigator.vibrate?.(30); } catch { /* sin vibración */ } setStep('abre'); }, skip = () => { setVer(false); setBest(true); setStep('elegir'); };
    const p = l.find((q) => q.id === on) ?? l[0], v = ovr(p), was = Math.max(0, ...c.squad.filter((x) => x.pos === p.pos).map(ovr)), club = p.club ? findClub(c.sport, p.club) : undefined, done = step === 'elegir', mine = trOf(c).list.find((q) => q.p.id === p.id), pay = mine ? quickValue(mine) : cardSale(open.pack, p, shopOf(c)), full = mine ? null : cardBlock(c, p), at = igualDe(c, p), tuyo = c.squad[at >= 0 ? at : c.squad.findIndex((q) => p.club && q.club === p.club && q.id === p.id)], igual = (a?: Player, b?: Player) => !!a && !!b && a.esp === b.esp && SKILL_KEYS.every((q) => a.sk[q] === b.sk[q]), doble = !!mine?.rep && !!tuyo && !mine.net, misma = doble && igual(mine.p, tuyo), entro = doble && !misma && igual(p, tuyo);
    /** Primero se ve adónde van las cartas y recién después pasa. */
    const ir = (a: Vuelo['a'], cards: Player[], then: () => void) => { setSure(null); if (vuelo) return; if (quieta() || !cards.length) { then(); return; } setLlegan(0); setVuelo({ a, at: cards.map((q) => l.indexOf(q)), pay: cards.map((q) => (q.id === p.id ? pay : cardSale(open.pack, q, shopOf(c)))), then }); };
    // Al plantel van de la más floja a la mejor: la buena se guarda última.
    const keep = () => ir('plantel', left.slice().sort((a, b) => ovr(a) - ovr(b)), onKeep), cobra = vuelo ? vuelo.pay.slice(0, llegan).reduce((a, q) => a + q, 0) : 0;
    const key = (e: React.KeyboardEvent) => { if (e.key !== 'Tab') return; const q = [...host.current!.querySelectorAll<HTMLElement>('button:not(:disabled)')], a = q[0], z = q[q.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } };
    return <div ref={host} className={g.full} data-step={step} role="dialog" aria-modal="true" data-vuela={vuelo?.a} aria-label={open.pack === 'tots' ? 'Sobre TOTS' : `Sobre ${TIERS[c.sport].find((q) => q.id === open.pack)?.name ?? ''}`} onKeyDown={key} onClick={step === 'abre' ? skip : vuelo ? () => ya.current?.() : undefined}>
        <div ref={stage} className={g.stage}>
            {best && <i className={g.halo} data-tier={cardTier(l[0], see(ovr(l[0])), c.sport).id} data-live={!done || undefined} aria-hidden="true" />}
            {l.map((q, i) => <button key={q.id} ref={(b) => { items.current[i] = b; }} type="button" className={g.card} disabled={!done} aria-hidden={!done || undefined} data-va={vuelo?.at.includes(i) || undefined} aria-pressed={done && q.id === p.id} aria-label={`${nameOf(q)}, ${POS_LABEL[q.pos]}, ${see(ovr(q))}, ${cardTier(q, see(ovr(q)), c.sport).label}`} onClick={() => { if (vuelo) return; setSure(null); setOn(q.id); }}><PlayerCard c={c} p={q} rep={rep(q.id)} /><Back pack={open.pack} />{!i && fresh && best && <Brillo />}</button>)}
                        {step !== 'elegir' && <div className={g.pack} data-out={step === 'abre' || undefined}><div className={g.top}><PackArt pack={open.pack} sport={c.sport} /></div><div className={g.body}><PackArt pack={open.pack} sport={c.sport} /></div></div>}
        </div>
        {ver && <Revelado c={c} p={l[0]} onClose={() => { vista.current = true; start.current = performance.now() - T.flip; }} />}
        {vuelo && <><i className={g.boca} aria-hidden="true" /><div ref={caja} className={g.caja} style={vuelo.a === 'plantel' ? { '--f': c.you.kit.a, '--t': contrast(c.you.kit.a) } as CSSProperties : undefined} aria-hidden="true">
            {vuelo.a === 'plantel' ? <><Shield name={c.you.name} kit={c.you.kit} size={46} /><strong>Plantel</strong><b>{c.squad.length + llegan}</b></> : vuelo.a === 'mercado' ? <><Icon name="fichajes" size={34} /><strong>Mercado de traspasos</strong><b>{trOf(c).list.length + llegan}</b></> : <><strong>Créditos</strong><b>{(c.credits + cobra).toLocaleString('es-AR')}</b></>}
        </div></>}
        {done && !vuelo && (said ? <p className={g.said} role="status">{said}</p> : open.mej && <p className={g.mejora}><b>+1</b><span><strong>Una mejora</strong>{paraQue(c.sport, open.mej)}</span></p>)}
        {done && !vuelo && <div className={g.later}>{left.length > 1 && <button type="button" className={sure === 'todas' ? s.danger : s.alt} onClick={() => (sure === 'todas' ? ir('venta', left, onSellAll) : setSure('todas'))}>{sure === 'todas' ? `Sí, vender ${left.length} por ${all}` : 'Vender todos'}</button>}<button type="button" className={s.alt} onClick={onLater}>Después</button></div>}
        <div className={g.bar}>
            {step === 'sobre' && <button ref={go} type="button" className={s.go} onClick={tear}>Abrir el sobre</button>}
            {step === 'abre' && <button type="button" className={s.alt} onClick={skip}>Saltear</button>}
            {done && <><div role="status"><strong>{nameOf(p)} · <Puesto p={p} /> · {p.age} años</strong><span>{p.leg ? 'Leyenda del rugby. ' : logroOf(p.club, p) && p.esp === 'mejor' ? `${logroLabel(logroOf(p.club, p)!)} de 2026 en ${logroOf(p.club, p)!.of}. ` : p.esp === 'mejor' ? 'Lo mejor de 2026. ' : p.esp === 'tots' ? `Equipo de la temporada: ${totOf(p.club, p)?.of ?? '2026'}. ` : p.esp === 'semana' ? `Equipo de la semana ${totwOf(p.club, p)?.n ?? ''}. ` : ''}{!p.leg && club ? `${club.name}. ` : ''}{rep(p.id) ? (misma ? 'Es igual al que ya tenés.' : entro ? 'Te quedás con este. El de antes está en tu lista de traspasos.' : doble ? `Ya lo tenés, y el tuyo vale ${see(ovr(tuyo))}. ¿Con cuál te quedás?` : mine ? 'Ya lo tenés: pasó a tu lista de traspasos.' : 'Ya lo vendiste.') : v > was ? better(see(v) - see(was)) : 'No mejora a tu titular.'}{!rep(p.id) && at >= 0 && (peorQue(c, p) ? ' Tenés una carta mejor de este jugador: esta pasa a tu lista de traspasos.' : ' Entra por el que ya tenés, que pasa a tu lista de traspasos. Las mejoras que le pusiste siguen.')}</span><ul>{SKILL_KEYS.map((q) => <li key={q}>{skillLabel(c.sport, p.pos, q)} <b>{see(p.sk[q])}</b></li>)}</ul></div>
                {(mine ? !mine.net : !rep(p.id)) && <button type="button" className={sure === 'una' ? s.danger : s.alt} disabled={!!vuelo} onClick={() => (sure !== 'una' ? setSure('una') : entro ? onSell(p.id) : ir('venta', [p], () => onSell(p.id)))}>{sure === 'una' ? `Sí, vender por ${pay.toLocaleString('es-AR')}` : entro ? `Vender el de antes: ${pay.toLocaleString('es-AR')}` : `Venta rápida: ${pay.toLocaleString('es-AR')}`}</button>}
                {doble && !misma ? <button type="button" className={s.alt} disabled={!!vuelo} onClick={() => { setSure(null); onSwap(p.id); }}>{entro ? 'Volver al de antes' : 'Quedarme con este'}</button> : (mine || !rep(p.id)) && <button type="button" className={s.alt} disabled={!!vuelo || !!full} onClick={() => (mine ? onList(p.id) : ir('mercado', [p], () => onList(p.id)))}>{full ?? 'Mercado de traspasos'}</button>}<button ref={go} type="button" className={s.go} disabled={!!vuelo} onClick={keep}>{left.length > 1 ? `Quedarme con los ${left.length}` : left.length ? `Quedarme con ${nameOf(left[0])}` : 'Listo'}</button></>}
        </div>
    </div>;
}
/** Se dibuja sobre la pantalla entera del juego, girada o no. */
export const onTop = (node: React.ReactNode) => { const at = document.querySelector('main[data-sport], [data-sport]'); return at ? createPortal(node, at) : node; };
