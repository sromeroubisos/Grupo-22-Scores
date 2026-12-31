/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { SIDEWAYS } from './entrada';
import { sheetOf, tallySide } from '@/features/primera/season/scorers';
import { tono, type Zone } from '@/features/primera/season/zones';
import { useEffect, useId, useRef, type KeyboardEvent, type PointerEvent, type RefObject, type CSSProperties, type ReactNode, useState } from 'react';
import { conDibujo, dibujo, PATTERNS, tercero, type Kit, type Pattern, type Sport } from '@/features/primera/data/model';
import { teamFlag } from '@/features/primera/data/flags';
import { difficultiesOf, type Difficulty } from '@/features/primera/match/core';
import { contrast } from '@/features/primera/render/figure';
import type { Result, Row } from '@/features/primera/season/league';
import type { MatchResult } from './MatchScreen';
import { Stepper } from './menu';
import { Shield } from './Shield';
import type { Prefs } from './storage';
import { idioma } from './idioma/tr';
import { LENGUAS } from './idioma/lenguas';
import s from './game.module.css';

/*
 * El botón Atrás (del navegador o del celular) vuelve un nivel del juego en vez de sacarte de la página.
 * Cada pantalla abierta anota cómo se vuelve de ella, y mientras haya alguna anotada hay una entrada de más en el
 * historial para que Atrás la consuma.
 */
const levels: { back: () => void }[] = [];
const guarded = () => !!(history.state as { g22?: boolean } | null)?.g22;
const guard = () => { if (levels.length && !guarded()) history.pushState({ g22: true }, ''); };
/** Va una vez, en la raíz del juego. */
export function useBackRoot() {
    useEffect(() => {
        const pop = () => {
            if (guarded()) return;
            const top = levels[levels.length - 1];
            // En la portada no hay de dónde volver: la entrada de más se saltea.
            if (!top) { history.back(); return; }
            top.back(); setTimeout(guard, 0);
        };
        // Escape es lo mismo que Atrás. En el partido lo maneja su pantalla, y en una ventana, la ventana.
        let keys = false;
        const key = (e: globalThis.KeyboardEvent) => { keys = true; if (e.key === 'Escape' && !e.defaultPrevented && levels.length && !document.querySelector('[data-phase], [role="dialog"]')) history.back(); };
        const touch = () => { keys = false; };
        // Con teclado, al cambiar de pantalla el foco va a lo principal en vez de volver al principio de la página.
        const seen = new MutationObserver(() => {
            if (!keys || document.activeElement !== document.body || document.querySelector('[data-phase]')) return;
            const page = document.querySelector('main[data-sport]'), to = page?.querySelector<HTMLElement>('[data-main]:not(:disabled)') ?? page?.querySelector<HTMLElement>('[class*="go"]:not(:disabled)') ?? page?.querySelector<HTMLElement>('button:not(:disabled)');
            to?.focus({ preventScroll: true });
        });
        addEventListener('popstate', pop); addEventListener('keydown', key); addEventListener('pointerdown', touch, true); seen.observe(document.body, { childList: true, subtree: true });
        return () => { removeEventListener('popstate', pop); removeEventListener('keydown', key); removeEventListener('pointerdown', touch, true); seen.disconnect(); };
    }, []);
}
/** `back` es null cuando la pantalla no está abierta. */
export function useBack(back: (() => void) | null) {
    const level = useRef({ back: () => {} }), on = !!back;
    useEffect(() => { if (back) level.current.back = back; });
    useEffect(() => {
        if (!on) return;
        const l = level.current; levels.push(l); guard();
        return () => { levels.splice(levels.indexOf(l), 1); };
    }, [on]);
}

export { SIDEWAYS };
/** Con el juego girado, bajar una lista es un gesto hacia el costado del vidrio: pasado el tope, el navegador lo toma como "atrás". */
export function useNoPull(page: RefObject<HTMLElement | null>) {
    useEffect(() => {
        const el = page.current; if (!el) return;
        let x = 0, y = 0;
        const at = (t: Touch) => (matchMedia(SIDEWAYS).matches ? [t.clientY, innerWidth - t.clientX] : [t.clientX, t.clientY]);
        const start = (e: TouchEvent) => { [x, y] = at(e.touches[0]); };
        const move = (e: TouchEvent) => {
            if (!e.cancelable || e.touches.length > 1 || (e.target as HTMLElement).matches('input[type=range]')) return; // la barra se arrastra sola
            const [nx, ny] = at(e.touches[0]), dx = x - nx, dy = y - ny, side = Math.abs(dx) > Math.abs(dy);
            for (let q = e.target as HTMLElement | null; q; q = q.parentElement) {
                const flow = getComputedStyle(q)[side ? 'overflowX' : 'overflowY'], pos = side ? q.scrollLeft : q.scrollTop, max = side ? q.scrollWidth - q.clientWidth : q.scrollHeight - q.clientHeight;
                if ((flow === 'auto' || flow === 'scroll') && max > 1 && ((side ? dx : dy) > 0 ? pos < max - 1 : pos > 0)) return;
                if (q === el) break;
            }
            e.preventDefault();
        };
        el.addEventListener('touchstart', start, { passive: true }); el.addEventListener('touchmove', move, { passive: false });
        return () => { el.removeEventListener('touchstart', start); el.removeEventListener('touchmove', move); };
    }, [page]);
}
/** Barra para elegir un valor. Con el juego girado se arrastra a mano: el control del navegador mira el otro eje. */
export function Dial({ label, value, min, max, step, lo, hi, onChange }: { label: string; value: number; min: number; max: number; step: number; lo: string; hi: string; onChange: (v: number) => void }) {
    const drag = (e: PointerEvent<HTMLInputElement>) => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId) || !matchMedia(SIDEWAYS).matches) return;
        const r = e.currentTarget.getBoundingClientRect(), v = min + Math.min(1, Math.max(0, (e.clientY - r.top - 8) / (r.height - 16))) * (max - min);
        const n = Number((min + Math.round((v - min) / step) * step).toFixed(3));
        if (n !== value) onChange(n);
    };
    return <label className={s.dial}><span>{label}</span><input type="range" min={min} max={max} step={step} value={value} onChange={(e) => { if (!matchMedia(SIDEWAYS).matches) onChange(Number(e.target.value)); }}
        onPointerDown={(e) => { if (!matchMedia(SIDEWAYS).matches) return; e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); drag(e); }} onPointerMove={drag} /><small>{lo}</small><small>{hi}</small></label>;
}
export const LENGTHS = [{ id: '240', label: '4 min' }, { id: '360', label: '6 min' }, { id: '600', label: '10 min' }];

/** La camiseta del equipo, con el mismo dibujo que lleva en la cancha. */
export function Jersey({ kit, size = 48, number }: { kit: Kit; size?: number; number?: number }) {
    const id = useId().replace(/:/g, '');
    return <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" className={s.jersey}>
        <defs><clipPath id={id}><path d="M34 8 Q50 20 66 8 L94 24 L84 48 L74 43 L74 94 L26 94 L26 43 L16 48 L6 24 Z" /></clipPath></defs>
        <g clipPath={`url(#${id})`}>
            <rect width="100" height="100" fill={kit.a} />
            {dibujo(kit) === 'aros' && [24, 52, 80].map((y) => <rect key={y} y={y} width="100" height="14" fill={kit.b} />)}
            {dibujo(kit) === 'bastones' && [12, 38, 64, 90].map((x) => <rect key={x} x={x - 4} width="12" height="100" fill={kit.b} />)}
            {kit.pattern === 'banda' && <path d="M16 16 L34 6 L92 76 L74 92 Z" fill={kit.b} />}
            {kit.pattern === 'mitades' && <rect x="50" width="50" height="100" fill={kit.b} />}
            {kit.pattern === 'franjas' && [22, 42, 62, 82].map((y) => <g key={y}><rect x="26" y={y - 2} width="48" height="14" fill={kit.c ?? kit.a} /><rect x="26" y={y} width="48" height="10" fill={kit.b} /></g>)}
            {kit.pattern === 'cuartos' && <><rect x="50" width="50" height="52" fill={kit.b} /><path d="M26 52H50V94H26Z" fill={kit.c ?? kit.b} /><path d="M50 52H74V94H50Z" fill={kit.d ?? kit.a} /></>}
            {kit.pattern === 'finos' && [18, 33, 48, 63, 78].map((y) => <rect key={y} y={y} width="100" height="4" fill={kit.b} />)}
            {kit.pattern === 'pecho' && <><rect x="26" y="45" width="48" height="22" fill={kit.c ?? kit.a} /><rect x="26" y="48" width="48" height="16" fill={kit.b} /></>}
            {(kit.pattern === 'canesu' || kit.pattern === 'mangas') && <path d="M0 0H26V60H0Z M74 0H100V60H74Z" fill={kit.b} />}
            {kit.pattern === 'canesu' && <rect width="100" height="32" fill={kit.b} />}
            {dibujo(kit) === 'tres' && [14, 50, 86].map((y) => <g key={y}><rect y={y} width="100" height="12" fill={kit.b} /><rect y={y + 12} width="100" height="12" fill={tercero(kit)} /></g>)}
            {dibujo(kit) === 'tresb' && [26, 62].map((x) => <g key={x}><rect x={x} width="12" height="100" fill={kit.b} /><rect x={x + 12} width="12" height="100" fill={tercero(kit)} /></g>)}
            {kit.pattern === 'degrade' && <><defs><linearGradient id={`${id}d`} x1="0" y1="0" x2="0" y2="1"><stop offset=".15" stopColor={kit.b} stopOpacity="0" /><stop offset=".9" stopColor={kit.b} /></linearGradient></defs><rect x="26" y="20" width="48" height="74" fill={`url(#${id}d)`} /></>}
            {kit.side && <path d="M26 43 L33 52 L33 94 L26 94 Z M74 43 L67 52 L67 94 L74 94 Z" fill={kit.side} />}
            {(kit.cuff || kit.side || kit.collar) && <path d="M4 20 L18 44 L14 52 L0 28 Z M96 20 L82 44 L86 52 L100 28 Z" fill={kit.cuff ?? kit.b} />}
            <path d="M34 8 Q50 20 66 8 L70 11 Q50 28 30 11 Z" fill={kit.collar ?? kit.b} />
            <path d="M74 43 L74 94 L64 94 L66 40 Z" fill="#000" opacity=".12" />
        </g>
        {/* El contorno: sin él, una camiseta blanca se pierde sobre una tarjeta blanca. */}
        <path d="M34 8 Q50 20 66 8 L94 24 L84 48 L74 43 L74 94 L26 94 L26 43 L16 48 L6 24 Z" fill="none" stroke="#14201b" strokeOpacity=".3" strokeWidth="2.5" strokeLinejoin="round" />
        {number !== undefined && <text x="50" y="72" textAnchor="middle" fontSize="36" fontWeight="900" fill={contrast(kit.a)} stroke={contrast(kit.a) === '#ffffff' ? '#111418' : '#ffffff'} strokeWidth="5" paintOrder="stroke" fontFamily="Outfit, sans-serif">{number}</text>}
    </svg>;
}

/** La bandera de una selección, al lado de su nombre. Un club no lleva nada. */
export function Flag({ id, h = 15 }: { id: string; h?: number }) {
    const src = teamFlag(id);
    // eslint-disable-next-line @next/next/no-img-element -- SVG local estático; next/image no aporta acá
    return src && <img src={src} alt="" width={Math.round(h * 1.4)} height={h} loading="lazy" decoding="async" className={s.flag} style={{ width: Math.round(h * 1.4), height: h }} />;
}
/** El equipo en grande, en la tarjeta de un partido: su escudo, o la bandera si es un país. */
export function BigCrest({ id, name, kit }: { id: string; name: string; kit: Kit }) {
    const src = teamFlag(id);
    // eslint-disable-next-line @next/next/no-img-element -- SVG local estático
    return src ? <img src={src} alt="" width={168} height={120} loading="lazy" decoding="async" className={s.flag} data-big /> : <Shield big name={name} kit={kit} size={190} />;
}
/** Con qué se reconoce a un equipo en una lista: la bandera si es un país, el escudo si es un club. */
export function Crest({ id, name, kit, size }: { id: string; name: string; kit: Kit; size: number }) { return teamFlag(id) ? <Flag id={id} h={Math.round(size * 0.72)} /> : <Shield name={name} kit={kit} size={size} />; }

export function Radio({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: { id: string; label: string; hint?: string }[] }) {
    // Un solo alto de Tab por grupo; adentro se elige con las flechas.
    const stop = options.some((o) => o.id === value) ? value : options[0]?.id;
    const move = (e: KeyboardEvent<HTMLDivElement>) => {
        const by = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
        if (!by) return;
        e.preventDefault();
        const i = (options.findIndex((o) => o.id === stop) + by + options.length) % options.length;
        (e.currentTarget.children[i] as HTMLElement).focus(); onChange(options[i].id);
    };
    return <div className={s.radio} role="radiogroup" aria-label={label}>
        <span aria-hidden="true">{label}</span>
        <div onKeyDown={move}>{options.map((o) => <button key={o.id} type="button" role="radio" aria-checked={value === o.id} tabIndex={o.id === stop ? 0 : -1} title={o.hint} onClick={() => onChange(o.id)}>{o.label}</button>)}</div>
    </div>;
}

export function KitColors({ kit, onChange }: { kit: Kit; onChange: (k: Kit) => void }) {
    return <div className={s.colors}>{([['a', 'Principal'], ['b', 'Detalle'], ['shorts', 'Pantalón'], ...(kit.c || ['cuartos', 'pecho', 'tres', 'tresb'].includes(kit.pattern) ? [['c', 'Tercer color'] as const] : []), ...(kit.d || kit.pattern === 'cuartos' ? [['d', 'Cuarto color'] as const] : [])] as const).map(([k, label]) => <label key={k}><input type="color" value={kit[k] ?? (k === 'c' ? (kit.pattern.startsWith('tres') ? tercero(kit) : kit.b) : kit.a)} onChange={(e) => onChange({ ...kit, [k]: e.target.value })} />{label}</label>)}</div>;
}
export function KitFields({ kit, onChange }: { kit: Kit; onChange: (k: Kit) => void }) {
    return <div className={s.kit}>
        <Radio label="Diseño" value={dibujo(kit)} onChange={(v) => onChange(conDibujo(kit, v as Pattern))} options={PATTERNS} />
        <KitColors kit={kit} onChange={onChange} />
    </div>;
}

export function MatchPrefs<T extends Pick<Prefs, 'difficulty' | 'seconds'>>({ sport, prefs, onChange, times = LENGTHS }: { sport: Sport; prefs: T; onChange: (p: T) => void; times?: { id: string; label: string }[] }) {
    return <div className={s.prefs}>
        <Stepper label="Dificultad" value={prefs.difficulty} options={difficultiesOf(sport)} onChange={(v) => onChange({ ...prefs, difficulty: v as Difficulty })} />
        <Stepper label="Duración" value={String(prefs.seconds)} options={times} onChange={(v) => onChange({ ...prefs, seconds: Number(v) })} />
    </div>;
}

/** El resultado de un partido jugado, como lo anotan las ligas. */
export function toResult(sport: Sport, h: string, a: string, r: MatchResult, knockout: boolean): Result {
    const tries = (t: number) => (sport === 'rugby' ? r.scores.filter((q) => q.team === t && q.kind.startsWith('Try')).length : 0);
    const out: Result = { h, a, hs: r.score[0], as: r.score[1], ht: tries(0), at: tries(1) };
    if (knockout) out.w = r.winner === 1 ? 1 : 0;
    out.sc = [sheetOf(sport, r.scores, 0), sheetOf(sport, r.scores, 1)];
    if (r.planilla && Object.keys(r.planilla).length) { const of = (t: 0 | 1) => tallySide(r.planilla!, t, r.players[t].map((p) => p.id)); out.nu = of(0); out.nr = of(1); }
    return out;
}

/** Una letra de la tabla, o de ganado, empatado y perdido, en el idioma de la pantalla. Sueltas en el diccionario chocarían con las de los grupos. */
export const letra = (t: string) => LENGUAS[idioma()].letras[t] ?? t;
const LONG: Record<string, string> = { PJ: 'Partidos jugados', G: 'Ganados', E: 'Empatados', P: 'Perdidos', PF: 'Puntos a favor', PC: 'Puntos en contra', GF: 'Goles a favor', GC: 'Goles en contra', Dif: 'Diferencia', Bon: 'Puntos bonus', Pts: 'Puntos' };
/** La tabla, siempre entera: las filas se achican para entrar en el alto que haya. Cada zona va pintada y con su etiqueta al costado. */
/** El nombre de un equipo que se puede tocar para verlo por dentro. */
export function TeamName({ onClick, children }: { onClick?: () => void; children: ReactNode }) { return onClick ? <button type="button" className={s.name} onClick={(e) => { e.stopPropagation(); onClick(); }}>{children}</button> : <>{children}</>; }
/** Los renglones de una etiqueta. Con la copa del país y la de América juntas, van las dos en uno, para que la tabla entre entera. Si cada una es de alguien ("Campeón: …"), va una por renglón. */
const zoneLines = (label: string) => {
    const l = label.split(' · '), i = l.findIndex((q) => q.startsWith('Torneo del Interior')), one = i >= 0 && !!l[i + 1] && !l[i + 1].includes(':');
    return (one ? [...l.slice(0, i), `${l[i]} · ${l[i + 1]}`, ...l.slice(i + 2)] : l).map((q) => (l.length > 2 || one ? q.replace('Torneo del Interior', 'TDI') : q));
};
/** El alto mínimo de un renglón para que se lea. */
const FILA_MINIMA = 15;
const FORM = { G: 'ganado', E: 'empatado', P: 'perdido' };
/** Con quién juega un equipo en una fecha. */
export const rivalIn = (round: [string, string][] | undefined, id: string) => { const g = round?.find((q) => q.includes(id)); return g && (g[0] === id ? g[1] : g[0]) || undefined; };
export function Table({ sport, rows, name, kit, mine, zone, next, group, onTeam }: { /** En qué conferencia está. */ group?: (id: string) => string; /** Abre la ficha de un equipo. */ onTeam?: (id: string) => void; sport: Sport; rows: Row[]; name: (id: string) => string; kit: (id: string) => Kit; mine: string[]; /** Contra quién juega la fecha que viene. */ next?: (id: string) => string | undefined; /** Qué se juega en ese puesto. */ zone: (r: Row, i: number) => Zone | null }) {
    const cols = ['PJ', 'G', 'E', 'P', ...(sport === 'rugby' ? ['PF', 'PC'] : ['GF', 'GC']), 'Dif', ...(sport === 'rugby' ? ['Bon'] : []), 'Pts'], groups: { z: Zone | null; list: { r: Row; i: number }[] }[] = [];
    const rivalOf = (id?: string) => id && <span title={name(id)}><Crest id={id} name={name(id)} kit={kit(id)} size={40} /><span className={s.sr}>{name(id)}</span></span>;
    // Siempre todo a la vista, sin tocar nada. La que no entra legible y es larga va en dos columnas, con los datos que importan. Donde ni así entra, se desliza adentro con el encabezado fijo y abre con el equipo propio a la vista. En una hoja se desliza la hoja.
    const caja = useRef<HTMLDivElement>(null), [{ alto, ancho }, setMide] = useState({ alto: 0, ancho: 0 }), larga = alto > 0 && (alto - 12) / (rows.length + 1) < FILA_MINIMA, dos = larga && rows.length > 16 && ancho >= 380, mitad = dos ? Math.ceil(rows.length / 2) : rows.length;
    useEffect(() => { const el = caja.current; if (!el || el.closest('[role="dialog"]')) return; const ro = new ResizeObserver(() => setMide((q) => (q.alto === el.clientHeight && q.ancho === el.clientWidth ? q : { alto: el.clientHeight, ancho: el.clientWidth }))); ro.observe(el); return () => ro.disconnect(); }, []);
    useEffect(() => { const el = caja.current, yo = larga && !dos ? el?.querySelector('tr[data-me]') : null; if (el && yo) el.scrollTop += yo.getBoundingClientRect().top - el.getBoundingClientRect().top - el.clientHeight / 2; }, [larga, dos]);
    rows.forEach((r, i) => { const z = zone(r, i), last = groups.at(-1); if (last && last.z?.label === z?.label && i !== mitad) last.list.push({ r, i }); else groups.push({ z, list: [{ r, i }] }); });
    const zs = rows.map(zone).filter((z, i, l): z is Zone => !!z && l.findIndex((q) => q?.label === z.label) === i), tags = zs.length > 0, form = !dos && rows.some((r) => r.form.length), ahead = !dos && !!next && rows.some((r) => next(r.id));
    const parte = (l: typeof groups) => <table className={s.table}>
        <thead><tr><th scope="col"><span className={s.sr}>Puesto</span></th><th scope="col"><span className={s.sr}>Escudo</span></th><th scope="col">Equipo</th>{(dos ? ['PJ', 'Dif', 'Pts'] : cols).map((q) => <th key={q} scope="col" data-chica={dos && q !== 'Pts' ? q : undefined}><abbr title={LONG[q]}><span translate="no">{letra(q)}</span></abbr></th>)}{ahead && <th scope="col" data-col="next">Próximo</th>}{form && <th scope="col" data-col="last">Últimos</th>}</tr></thead>
        {l.map(({ z, list }) => <tbody key={list[0].r.id} data-zone={z ? tono(z, zs) : undefined}>
            {list.map(({ r, i }) => <tr key={r.id} data-me={mine.includes(r.id) || undefined} data-tap={onTeam ? true : undefined} onClick={onTeam && (() => onTeam(r.id))}>
                <td><i>{i + 1}</i></td><td className={s.logo}><span><Crest id={r.id} name={name(r.id)} kit={kit(r.id)} size={46} /></span></td><th scope="row"><TeamName onClick={onTeam && (() => onTeam(r.id))}>{name(r.id)}</TeamName>{group && <small className={s.conf}>{group(r.id)}</small>}{r.menos && <small className={s.menos}>{`−${r.menos} puntos`}</small>}</th>{dos ? <><td data-chica="PJ">{r.pj}</td><td data-chica="Dif">{r.pf - r.pc > 0 ? '+' : ''}{r.pf - r.pc}</td></> : <><td data-col="pj">{r.pj}</td><td>{r.g}</td><td data-col="e">{r.e}</td><td>{r.p}</td><td data-col="pf">{r.pf}</td><td data-col="pc">{r.pc}</td><td>{r.pf - r.pc > 0 ? '+' : ''}{r.pf - r.pc}</td>{sport === 'rugby' && <td>{r.bonus}</td>}</>}<td className={s.pts}>{r.pts}</td>{ahead && <td className={s.ahead} data-col="next">{rivalOf(next(r.id))}</td>}{form && <td className={s.last} data-col="last"><span role="img" aria-label={`Últimos: ${r.form.slice(-5).map((q) => FORM[q]).join(', ') || 'todavía no jugó'}`}>{r.form.slice(-5).map((q, j) => <i key={j} data-w={q} />)}</span></td>}</tr>)}
        </tbody>)}
    </table>;
    return <div className={s.fit} data-dos={dos || undefined}><div ref={caja} className={s.cabe} data-larga={(larga && !dos) || undefined} data-dos={dos || undefined} style={{ '--n': mitad + 1, '--z': dos ? Math.ceil(groups.length / 2) : groups.length } as CSSProperties}>{dos ? <>{parte(groups.filter((q) => q.list[0].i < mitad))}{parte(groups.filter((q) => q.list[0].i >= mitad))}</> : parte(groups)}</div>{tags && <Zonas l={zs} />}</div>;
}
/** Qué se juega cada color, al costado: adentro de la tabla, los textos largos estiraban las filas. Lo que se repite va una vez, al final. */
function Zonas({ l }: { l: Zone[] }) {
    const unas = l.filter((z, i) => l.findIndex((q) => q.label === z.label) === i).map((z) => { const q = zoneLines(z.label); return z.kind === 'copa' ? { z, son: q, mas: [] } : { z, son: q.slice(0, 1), mas: q.slice(1) }; }), mas = [...new Set(unas.flatMap((q) => q.mas))];
    return <ul className={s.zonas} aria-label="Qué se juega">{unas.map(({ z, son }) => <li key={z.label} data-zone={tono(z, l)}>{son.map((q) => <span key={q}>{q}</span>)}</li>)}{mas.map((q) => <li key={q}>{q.includes(':') ? q : `Los de playoffs: ${q}`}</li>)}</ul>;
}
