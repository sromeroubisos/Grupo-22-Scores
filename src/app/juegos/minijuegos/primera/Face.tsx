/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useEffect, useRef, useState } from 'react';
import { badgeOf } from '@/features/primera/data/badges';
import { lookOf } from '@/features/primera/data/faces';
import type { Kit, Player, Sport } from '@/features/primera/data/model';
import { conImagen } from '@/features/primera/render/badge';
import { loadHuman } from '@/features/primera/render/human';
import { Studio, type Shirt, type Shot } from '@/features/primera/render/studio';
import { quieto } from './paso';
import { bodyLevel } from './video';
import s from './lineup.module.css';

/* Un estudio por cuerpo y las fotos ya sacadas. Se saca una por cuadro: así la pantalla no se traba. */
const studios = new Map<string, Promise<Studio>>(), shots = new Map<string, HTMLCanvasElement>();
const waiting: { shot: Shot | 'ropa'; run: () => Promise<void> }[] = []; let busy = false;
/** De a una, y primero las grandes: son las que están al frente. */
async function work() {
    if (busy) return; busy = true;
    while (waiting.length) { await quieto(); const i = waiting.findIndex((q) => q.shot === 'busto'); await waiting.splice(Math.max(0, i), 1)[0].run(); }
    busy = false;
}
/** Cuántas quedan guardadas: cada una es casi medio mega. En un celular entran pocas en la pantalla y volver a sacar una es un instante. */
const tope = () => (matchMedia('(pointer: coarse)').matches ? 24 : 90);
/** Guarda la foto y suelta en el momento las más viejas: el que la mostraba ya tiene su copia. */
function guardar(key: string, c: HTMLCanvasElement) { for (const [k, v] of shots) { if (shots.size < tope()) break; shots.delete(k); v.width = v.height = 0; } shots.set(key, c); }
/** Suelta las fotos y el estudio, justo antes de armar la cancha: en el partido no se usan, y en un teléfono son decenas de megas. Al volver se arman de nuevo. */
export const soltarFotos = () => { for (const c of shots.values()) c.width = c.height = 0; shots.clear(); for (const [k, q] of studios) { studios.delete(k); q.then((st) => st.suelta(), () => { /* nunca se armó */ }); } };
async function studio(female: boolean): Promise<Studio> {
    const key = female ? 'f' : 'm', had = studios.get(key), was = had && await had.catch(() => null);
    if (was && !was.lost) return was;
    const p = loadHuman(key, bodyLevel()).then(async (h) => { await quieto(); return new Studio(h); }); studios.set(key, p); p.catch(() => studios.delete(key)); return p;
}
/** Saca las fotos antes de que hagan falta. */
export const ready = (l: Who[]) => { for (const w of l) photo(w, 'busto').catch(() => { /* se vuelve a pedir al mostrarla */ }); };
export interface Who { sport: Sport; female: boolean; kit: Kit; p: Pick<Player, 'id' | 'look' | 'pos' | 'sk'>; num?: number; /** Cuánto está girado, en radianes. */ giro?: number }
const SIZE: Record<Shot, [number, number]> = { busto: [300, 330], cara: [132, 132], cuerpo: [300, 560] };
function photo({ sport, female, kit, p, num = 9, giro }: Who, shot: Shot, /** Si todavía hace falta cuando le llega el turno. */ quiere?: () => boolean, /** Cuántas veces la medida de siempre. */ por = 1): Promise<HTMLCanvasElement> {
    const look = lookOf(p), key = JSON.stringify([shot, female, num, look, kit, p.pos === 'AR', ...(por > 1 ? [por] : []), ...(giro === undefined ? [] : ['g', giro])]), had = shots.get(key); if (had) return Promise.resolve(had);
    const take = async () => {
        const again = shots.get(key); if (again) return again;
        const st = await studio(female); await new Promise((r) => setTimeout(r, 0));
        const c = st.take({ sport, female, kit, look, gk: p.pos === 'AR', num, fue: p.sk.fue / 100, giro }, SIZE[shot][0] * por, SIZE[shot][1] * por, shot);
        // Si el estudio se soltó mientras tanto, la foto salió vacía: no se guarda.
        if (st.lost) throw new Error('estudio suelto');
        guardar(key, c); return c;
    };
    return new Promise((ok, no) => { waiting.push({ shot, run: () => (!quiere || quiere() ? take().then(ok, no) : Promise.resolve(no(new Error('ya no hace falta')))) }); void work(); });
}
const escudo = (p: Shirt) => (p.name ? conImagen(badgeOf(p.name, p.kit)) : undefined);
/** La camiseta sola, ya guardada si alguien la pidió antes. Entra en la misma fila que las caras. */
export function shirtPhoto(p: Shirt, px: number): Promise<HTMLCanvasElement> {
    const key = JSON.stringify(['ropa', p, px, p.name && badgeOf(p.name, p.kit).img]), had = shots.get(key); if (had) return Promise.resolve(had);
    const take = async () => {
        const again = shots.get(key); if (again) return again;
        const st = await studio(p.female); await new Promise((r) => setTimeout(r, 0));
        await escudo(p); const c = st.shirt(p, px, px); if (st.lost) throw new Error('estudio suelto');
        guardar(key, c); return c;
    };
    return new Promise((ok, no) => { waiting.push({ shot: 'ropa', run: () => take().then(ok, no) }); void work(); });
}
/** La camiseta en este instante, sin guardarla: para girarla. */
export const shirtNow = async (p: Shirt, px: number, fast: boolean) => { const st = await studio(p.female); await escudo(p); return st.shirt(p, px, px, fast); };
/** La foto de un jugador. Hasta que está lista, o si el equipo no puede con el 3D, queda el lugar vacío. */
export default function Face({ shot, className, grande, ...who }: Who & { shot: Shot; className?: string; /** Con el doble de detalle: para verla a pantalla entera. */ grande?: boolean }) {
    const box = useRef<HTMLCanvasElement>(null), [ok, setOk] = useState(false), [cerca, setCerca] = useState(false), key = JSON.stringify([who.p.id, who.p.look, who.kit, who.num, who.giro]), at = useRef(who);
    useEffect(() => { at.current = who; });
    // Solo las que están a la vista: en un plantel de cientos, cada una es medio mega que el teléfono tiene abierto.
    useEffect(() => { const o = box.current; if (!o) return; const v = new IntersectionObserver((l) => setCerca(l[l.length - 1].isIntersecting), { rootMargin: '240px' }); v.observe(o); return () => v.disconnect(); }, []);
    useEffect(() => {
        const o = box.current; if (!cerca) { if (o) { o.width = Math.round(SIZE[shot][0] / 20); o.height = Math.round(SIZE[shot][1] / 20); } return; }
        let live = true;
        photo(at.current, shot, () => live, grande ? 2 : 1).then((c) => { const o = box.current; if (!live || !o) return; o.width = c.width; o.height = c.height; o.getContext('2d')?.drawImage(c, 0, 0); setOk(true); }).catch(() => { /* sin foto se ve igual quién es: el nombre está al lado */ });
        return () => { live = false; setOk(false); };
    }, [key, shot, grande, cerca]);
    // Al irse suelta su imagen en el momento: el iPhone la seguía contando, y con decenas de fotos cierra la página.
    useEffect(() => { const o = box.current; return () => { if (o) o.width = o.height = 0; }; }, []);
    return <canvas ref={box} width={SIZE[shot][0]} height={SIZE[shot][1]} className={`${s.photo} ${className ?? ''}`} data-ok={ok || undefined} aria-hidden="true" />;
}
