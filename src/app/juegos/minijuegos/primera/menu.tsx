/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useEffect, useLayoutEffect, useRef, useState, type HTMLAttributes, type KeyboardEvent as Press, type ReactNode } from 'react';
import { useGlide } from './glide';
import { usePartes, useSecciones } from './paso';
import { useBack } from './ui';
import s from './game.module.css';
import k from './menu.module.css';

/* Las piezas de los menús: la columna de secciones, las flechas para elegir y la ventana que se abre encima. */

const PATHS = {
    inicio: 'M3 11.5 12 4l9 7.5M5.5 10v10h13V10M10 20v-6h4v6',
    plantel: 'M8.5 4 3 7l1.8 4.5L7 10.6V20h10v-9.4l2.2.9L21 7l-5.5-3c-.6 1.6-1.9 2.4-3.5 2.4S9.1 5.6 8.5 4Z',
    tactica: 'M3.5 5h17v14h-17zM12 5v14M6.5 9l2.5 2.5M9 9l-2.5 2.500M15 15.500c0-3 .8-5 3-6M16 8.600l2.2.7-.6 2.2',
    fichajes: 'M4 8.500h14M14.5 5 18 8.5 14.5 12M20 15.500H6M9.5 12 6 15.5 9.5 19',
    tabla: 'M4 6h2M9 6h11M4 12h2M9 12h11M4 18h2M9 18h11',
    club: 'M4 20V9l8-5 8 5v11M4 20h16M8 20v-6M12 20v-6M16 20v-6M7 10.500h10',
    historia: 'M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 4.5 3.3 5M17 6h3c0 3-1 4.5-3.3 5M12 14v3.500M8 20h8M9.5 17.500h5',
    ajustes: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5',
    escudo: 'M5 4h14v8c0 4.6-3.6 7-7 8.6C8.6 19 5 16.6 5 12ZM12 8v7M8.6 11.4h6.8',
    camiseta: 'M8.5 4 3 7l1.8 4.5L7 10.6V20h10v-9.4l2.2.9L21 7l-5.5-3c-.6 1.6-1.9 2.4-3.5 2.4S9.1 5.6 8.5 4ZM10 14h4',
    mundo: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3 12h18M12 3c3 2.6 4 5.600 4 9s-1 6.400-4 9c-3-2.600-4-5.600-4-9s1-6.400 4-9Z',
    ranking: 'M4 20v-7h5v7M9.5 20V5h5v15M15 20v-10h5v10M3 20h18',
} as const;
export type IconName = keyof typeof PATHS;
export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
    return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={PATHS[name]} /></svg>;
}

/** Las secciones de una pantalla, a la izquierda: acostado sobra ancho y falta alto. */
export function Rail<T extends string>({ label, value, onChange, items }: { label: string; value: T; onChange: (v: T) => void; items: { id: T; label: string; icon: IconName; /** Cuántas cosas esperan respuesta. */ badge?: number }[] }) {
    const nav = useRef<HTMLElement>(null); useSecciones(nav, items.findIndex((q) => q.id === value), items.length);
    return <nav ref={nav} className={k.rail} aria-label={label}>{items.map((q) => <button key={q.id} type="button" aria-current={value === q.id ? 'page' : undefined} onClick={() => onChange(q.id)}><Icon name={q.icon} /><span>{q.label}</span>{!!q.badge && <i>{q.badge}<span className={s.sr}> sin resolver</span></i>}</button>)}</nav>;
}

/** Una solapa que se abre: el botón dice qué se está mirando y abajo sale la lista. Se cierra al elegir, al tocar afuera y con Atrás. */
export function Desplegable({ label, value, items, onPick }: { label: string; /** Lo que se mira. Si no es de esta lista, el botón va apagado. */ value: string; items: { id: string; label: string }[]; onPick: (id: string) => void }) {
    const [open, setOpen] = useState(false), caja = useRef<HTMLDivElement>(null), at = items.find((q) => q.id === value); useBack(open ? () => setOpen(false) : null);
    useEffect(() => {
        if (!open) return;
        const out = (ev: PointerEvent) => { if (!caja.current?.contains(ev.target as Node)) setOpen(false); };
        document.addEventListener('pointerdown', out, true); return () => document.removeEventListener('pointerdown', out, true);
    }, [open]);
    const press = (e: Press) => {
        const by = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0; if (!by || !open) return;
        const l = [...caja.current!.querySelectorAll('button')]; e.preventDefault(); l[(l.indexOf(document.activeElement as HTMLButtonElement) + by + l.length) % l.length].focus();
    };
    if (items.length < 2) return items[0] ? <button type="button" aria-current={at ? 'page' : undefined} onClick={() => onPick(items[0].id)}><span>{items[0].label}</span></button> : null;
    return <div ref={caja} className={k.cae} data-open={open || undefined} onKeyDown={press}>
        <button type="button" aria-expanded={open} aria-current={at ? 'page' : undefined} onClick={() => setOpen(!open)}><span>{label}</span>{at && <small>{at.label}</small>}<Arrow /></button>
        {open && <><i aria-hidden="true" onClick={() => setOpen(false)} /><ul aria-label={label}>{items.map((q) => <li key={q.id}><button type="button" aria-current={q.id === value ? 'page' : undefined} onClick={() => { setOpen(false); onPick(q.id); }}>{q.label}</button></li>)}</ul></>}
    </div>;
}

/** Elegir con flechas. Da la vuelta al llegar al final. */
export function Stepper({ label, value, options, onChange }: { label: string; value: string; options: { id: string; label: string }[]; onChange: (v: string) => void }) {
    const i = Math.max(0, options.findIndex((o) => o.id === value)), go = (by: number) => onChange(options[(i + by + options.length) % options.length].id);
    const press = (e: Press) => { const by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (by) { e.preventDefault(); go(by); } };
    return <div className={k.step} data-dos={options.length === 2 || undefined} role="group" aria-label={label} onKeyDown={press}><span aria-hidden="true">{label}</span>
        <div><button type="button" aria-label={`${label}: anterior`} onClick={() => go(-1)}><Arrow back /></button><b aria-live="polite">{options[i]?.label}</b><button type="button" aria-label={`${label}: siguiente`} onClick={() => go(1)}><Arrow /></button></div></div>;
}
export function Arrow({ back }: { back?: boolean }) { return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={back ? 'M15 5 8 12l7 7' : 'm9 5 7 7-7 7'} /></svg>; }

export function Cross() { return <svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19" /></svg>; }

/** Una ventana encima de la pantalla. No es un <dialog>: el del navegador se dibuja afuera del juego y no gira con él. */
export function Sheet({ title, onClose, children, wide, hold = 0 }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean; /** Los primeros ms en que no se cierra. */ hold?: number }) {
    const veil = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null), born = useRef(0), glide = useGlide(box, onClose);
    useEffect(() => { born.current = performance.now(); }, []);
    // La pantalla de atrás puede estar corrida: la ventana se abre donde se está mirando y lo de atrás se queda quieto.
    useLayoutEffect(() => {
        const v = veil.current!, o = v.offsetParent as HTMLElement | null; if (!o) return;
        const y = o.scrollTop, was = o.style.overflow; v.style.top = `${y}px`; v.style.bottom = `${-y}px`; o.style.overflow = 'hidden';
        return () => { o.style.overflow = was; };
    }, []);
    const age = () => performance.now() - born.current;
    const leave = () => { if (age() >= hold) glide.leave(); }, close = useRef(leave);
    useBack(onClose);
    useEffect(() => { close.current = leave; });
    useEffect(() => {
        const was = document.activeElement as HTMLElement | null, el = box.current!; el.focus({ preventScroll: true });
        const key = (e: KeyboardEvent) => {
            // Con una ventana encima de otra, manda la de arriba.
            const all = document.querySelectorAll('[role="dialog"]'); if (all[all.length - 1] !== el) return;
            if (e.key === 'Escape') { e.preventDefault(); close.current(); return; }
            if (e.key !== 'Tab') return;
            const l = [...el.querySelectorAll<HTMLElement>('button:not(:disabled), input, select, textarea, a[href]')].filter((q) => q.offsetParent && q.tabIndex >= 0), first = l[0], last = l[l.length - 1];
            if (!first) return;
            if (e.shiftKey && (document.activeElement === first || document.activeElement === el)) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        };
        document.addEventListener('keydown', key);
        return () => { document.removeEventListener('keydown', key); if (was?.isConnected) was.focus({ preventScroll: true }); };
    }, []);
    return <div ref={veil} className={k.veil} data-velo onClick={(e) => { /* El segundo toque de un doble toque cae acá mientras la ventana sube: no la cierra. */ if (e.target === e.currentTarget && age() > 400) leave(); }}>
        <div ref={box} className={k.sheet} data-wide={wide || undefined} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}>
            <header {...glide.drag}><h3>{title}</h3><button type="button" className={k.close} aria-label="Cerrar" onClick={leave}><Cross /></button></header>
            <div className={k.sheetBody}>{children}</div>
        </div>
    </div>;
}

const HOLD = 500;
/** Preguntar antes de algo que no se deshace. Los botones tardan un instante en responder: un doble toque no confirma. */
export function Confirm({ title, text, yes, no = 'Dejarlo como está', danger, off, onYes, onNo, onClose }: { title: string; text?: ReactNode; yes: string; no?: string; danger?: boolean; /** `yes` explica por qué no se puede. */ off?: boolean; onYes: () => void; /** Si el segundo botón hace algo más que cerrar. */ onNo?: () => void; onClose: () => void }) {
    const born = useRef(0);
    useEffect(() => { born.current = performance.now(); }, []);
    const late = (f: () => void) => () => { if (performance.now() - born.current >= HOLD) f(); };
    return <Sheet title={title} hold={HOLD} onClose={onClose}>
        {text && <p className={k.say}>{text}</p>}
        <div className={k.ask}><button type="button" className={danger ? s.danger : s.go} disabled={off} onClick={late(onYes)}>{yes}</button><button type="button" className={s.alt} onClick={late(onNo ?? onClose)}>{no}</button></div>
    </Sheet>;
}

/** Lo que se ve de una sección. `at` es la parte abierta: al cambiarla, entra desde el lado de su pastilla. */
export function Pane({ at, ...rest }: { at: number } & HTMLAttributes<HTMLDivElement> & { [data: `data-${string}`]: unknown }) {
    const box = useRef<HTMLDivElement>(null); usePartes(box, at);
    return <div ref={box} className={k.pane} {...rest} />;
}
