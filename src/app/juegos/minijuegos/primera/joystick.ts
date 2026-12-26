'use client';

import { useEffect, useState } from 'react';
import type { Marca } from '@/features/primera/match/mando';
import { conocido, marcaDe, ordenar, type Lectura } from '@/features/primera/match/mapas';

/* El joystick fuera de la cancha: el stick o la cruceta mueven el foco, A elige, B vuelve y los de arriba cambian de sección.
   Adentro del partido lo lee la pantalla del partido, que usa esto mismo para sus ventanas. */

let marca: Marca = 'xbox', uso = false;
export const laMarca = () => marca;
/** Lo último que se tocó fue el joystick. */
export const enUso = () => uso;
export function usarJoystick(on: boolean) { uso = on; if (on) document.documentElement.dataset.joystick = ''; else delete document.documentElement.dataset.joystick; }
export const todos = () => [...(navigator.getGamepads?.() ?? [])].filter((g): g is Gamepad => !!g?.connected);

/* Lo que la persona configuró, en este dispositivo: cómo se lee cada joystick y qué dibujos quiere ver. */
export type Dibujos = 'auto' | 'xbox' | 'ps';
interface Guardado { lecturas: Record<string, Lectura>; dibujos: Dibujos }
const KEY = 'g22-primera-joystick'; let guardado: Guardado | null = null;
function lo(): Guardado {
    if (!guardado) { let q: Partial<Guardado> = {}; try { q = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; } catch { /* sin acceso: de fábrica */ } guardado = { lecturas: q.lecturas ?? {}, dibujos: q.dibujos ?? 'auto' }; }
    return guardado;
}
function anotar(q: Partial<Guardado>) { guardado = { ...lo(), ...q }; try { localStorage.setItem(KEY, JSON.stringify(guardado)); } catch { /* dura lo que dure la página */ } dispatchEvent(new Event(CAMBIO)); }
export const CAMBIO = 'g22-joystick';
export const losDibujos = () => lo().dibujos;
export const elegirDibujos = (dibujos: Dibujos) => anotar({ dibujos });
export const configurado = (id: string) => !!lo().lecturas[id];
export function guardarLectura(id: string, l: Lectura | null) { const q = { ...lo().lecturas }; if (l) q[id] = l; else delete q[id]; anotar({ lecturas: q }); }
/** Mientras se configura uno, sus botones no mueven el menú. */
let configurando = false; export const configurar = (on: boolean) => { configurando = on; };

/** Lo que manda, en orden estándar: primero lo configurado a mano, después lo que ordena el navegador y después los de Sony que conocemos. */
export function leer(g: Gamepad): Gamepad | null {
    const l = lo().lecturas[g.id] ?? (g.mapping === 'standard' ? null : conocido(g)); if (!l) return g.mapping === 'standard' ? g : null;
    return { ...ordenar(g, l), index: g.index, connected: true, timestamp: g.timestamp, vibrationActuator: g.vibrationActuator } as unknown as Gamepad;
}
let elegido = -1;
/** El que se está usando. Con más de uno enchufado, manda el último que apretó algo. */
export function elMando(): Gamepad | null {
    let l = todos(); if (l.length > 1) l = l.filter((g) => leer(g)); const toca = (g: Gamepad) => leer(g)!.buttons.some((b) => b.pressed);
    let g = l.find((q) => q.index === elegido) ?? l[0]; if (l.length > 1 && !toca(g)) g = l.find(toca) ?? g;
    const q = g ? leer(g) : null; if (!q) return null;
    elegido = q.index; const d = lo().dibujos, m = marcaDe(q.id); marca = d === 'auto' ? m : d === 'xbox' ? 'xbox' : m === 'xbox' ? 'ps' : m; return q;
}

/** Los botones apretados. El stick izquierdo cuenta como la cruceta: arriba, abajo, izquierda y derecha son 12, 13, 14 y 15. */
export function apretados(g: Gamepad, stick = true): Set<number> {
    const now = new Set<number>(); g.buttons.forEach((b, i) => { if (b.pressed) now.add(i); });
    if (stick) { const [x, y] = g.axes; if (Math.abs(y) > 0.6 && Math.abs(y) >= Math.abs(x)) now.add(y < 0 ? 12 : 13); else if (Math.abs(x) > 0.6) now.add(x < 0 ? 14 : 15); }
    return now;
}

const FOCO = 'button:not(:disabled), a[href], select:not(:disabled), input:not(:disabled):not([type="hidden"]), textarea, summary, [role="radio"]';
const cajaDe = (e: Element) => { const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 ? r : (e.closest('label') ?? e).getBoundingClientRect(); };
const visibles = (root: Element) => [...root.querySelectorAll<HTMLElement>(FOCO)].filter((e) => !e.closest('[inert], [aria-hidden="true"]') && e.checkVisibility?.({ visibilityProperty: true }) !== false && cajaDe(e).width > 0);
const primero = (l: HTMLElement[]) => l.find((e) => e.matches('[data-first], [data-main]')) ?? l.find((e) => e.matches('[class*="go"]')) ?? l[0];
function enfocar(e?: HTMLElement) { if (!e) return; e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
/** El que está más cerca para ese lado: cuenta lo que hay que avanzar y, bastante más, lo que hay que correrse. */
function hacia(l: HTMLElement[], de: Element, dx: number, dy: number) {
    const a = cajaDe(de), hueco = (p: number, q: number, r: number, s: number) => Math.max(0, r - q, p - s); let best: HTMLElement | undefined, min = Infinity;
    for (const e of l) {
        if (e === de) continue;
        const b = cajaDe(e), ex = (b.left + b.right - a.left - a.right) / 2, ey = (b.top + b.bottom - a.top - a.bottom) / 2, along = ex * dx + ey * dy; if (along < 3) continue;
        const gap = dx ? hueco(a.left, a.right, b.left, b.right) : hueco(a.top, a.bottom, b.top, b.bottom), side = dx ? hueco(a.top, a.bottom, b.top, b.bottom) : hueco(a.left, a.right, b.left, b.right);
        if (!gap && side) continue; // al lado y no para donde se pidió
        const s = gap + side * 3 + Math.abs(dx ? ey : ex) * 0.3; if (s < min) { min = s; best = e; }
    }
    return best;
}
/** Un desplegable o una barra cambian con izquierda y derecha: el navegador no deja abrirlos desde el joystick. */
function cambiar(e: Element | null, by: number) {
    if (e instanceof HTMLSelectElement) { const n = e.selectedIndex + by; if (n >= 0 && n < e.options.length) { e.selectedIndex = n; e.dispatchEvent(new Event('change', { bubbles: true })); } return true; }
    if (e instanceof HTMLInputElement && e.type === 'range') {
        const was = e.value; if (by > 0) e.stepUp(); else e.stepDown(); const v = e.value; if (v === was) return true;
        e.value = was; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); return true;
    }
    return false;
}
const quieto = { dir: 0, at: 0 };
/** Un cuadro de menú: mueve el foco (y repite si se mantiene), elige con A y corre lo que no entra con el stick derecho. */
export function navegar(root: Element, g: Gamepad, now: Set<number>, was: Set<number>) {
    const dir = [12, 13, 14, 15].find((i) => now.has(i)) ?? 0, t = performance.now(); let go = false;
    if (dir !== quieto.dir) { quieto.dir = dir; quieto.at = t + 380; go = !!dir && !was.has(dir); } else if (dir && t > quieto.at) { quieto.at = t + 120; go = true; }
    const el = document.activeElement, dentro = !!el && el !== root && root.contains(el) && el.matches(FOCO);
    if (go) {
        const dx = dir === 14 ? -1 : dir === 15 ? 1 : 0, dy = dir === 12 ? -1 : dir === 13 ? 1 : 0;
        if (!dentro) enfocar(primero(visibles(root))); else if (!(dx && cambiar(el, dx))) enfocar(hacia(visibles(root), el, dx, dy));
    }
    if (now.has(0) && !was.has(0)) { if (dentro) (el as HTMLElement).click(); else enfocar(primero(visibles(root))); }
    const y = g.axes[3] ?? 0;
    if (Math.abs(y) > 0.2) {
        // Se corre la lista donde está el foco; si no está en ninguna, la más grande que haya a la vista.
        const corre = (e: Element) => e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY);
        let e: Element | null = dentro ? el : null; while (e && e !== root && !corre(e)) e = e.parentElement;
        if (!e || !corre(e)) e = [root, ...root.querySelectorAll('*')].filter(corre).sort((a, b) => b.clientHeight * b.clientWidth - a.clientHeight * a.clientWidth)[0] ?? null;
        e?.scrollBy(0, y * 16);
    }
}

/** Va una vez, en la raíz del juego. Devuelve si hay enchufado uno que no se sabe leer. */
export function useJoystick(): boolean {
    const [raro, setRaro] = useState(false);
    useEffect(() => {
        let raf = 0, was: Set<number> | null = null;
        const loop = () => {
            const g = elMando(); if (!g) { raf = 0; was = null; return; }
            raf = requestAnimationFrame(loop);
            const now = apretados(g), hit = (i: number) => now.has(i) && !!was && !was.has(i);
            if (document.querySelector('[data-phase]') || document.hidden || configurando) { was = now; return; }
            if (now.size && !uso) usarJoystick(true);
            const page = document.querySelector('main[data-sport]'), root = [...document.querySelectorAll('[role="dialog"]')].filter((e) => e.checkVisibility?.() !== false).pop() ?? page;
            // Al cambiar de pantalla o abrirse una ventana, lo principal ya queda marcado.
            const el = document.activeElement; if (root && uso && (!el || el === root || !root.contains(el))) enfocar(primero(visibles(root)));
            if (root && was) {
                if (hit(1)) (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }));
                else if (hit(4) || hit(5)) {
                    const nav = [...root.querySelectorAll('nav')].find((n) => n.querySelector('[aria-current]') && n.checkVisibility?.() !== false), l = nav ? visibles(nav) : [], i = l.findIndex((e) => e.hasAttribute('aria-current')), to = l[i + (hit(5) ? 1 : -1)];
                    if (i >= 0 && to) { enfocar(to); to.click(); }
                } else navegar(root, g, now, was);
            }
            was = now;
        };
        const mirar = () => { if (!raf && elMando()) raf = requestAnimationFrame(loop); const x = !elMando() && todos().some((g) => g.buttons.length > 3 && g.axes.length > 1); setRaro(x); };
        const otro = (e: Event) => { if (e.isTrusted && uso) usarJoystick(false); };
        mirar(); addEventListener('gamepadconnected', mirar); addEventListener('gamepaddisconnected', mirar); addEventListener(CAMBIO, mirar); addEventListener('pointerdown', otro, true); addEventListener('keydown', otro, true);
        return () => { cancelAnimationFrame(raf); removeEventListener(CAMBIO, mirar); removeEventListener('gamepadconnected', mirar); removeEventListener('gamepaddisconnected', mirar); removeEventListener('pointerdown', otro, true); removeEventListener('keydown', otro, true); usarJoystick(false); };
    }, []);
    return raro;
}
