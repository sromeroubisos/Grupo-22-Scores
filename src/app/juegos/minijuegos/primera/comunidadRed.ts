/* La Comunidad desde la pantalla: ver lo que comparten otros, bajarlo y publicar lo propio. */
import { MIME, type Publicacion, type Tipo } from '@/features/primera/data/comunidad';
import type { Clase } from '@/features/primera/data/base';
import type { Sport } from '@/features/primera/data/model';
import type { Lista } from './nombres';
import { comoEsta, packLeido } from './packLogos';

const API = '/api/juegos/comunidad', SIN = 'Estás sin conexión.', MAL = 'La Comunidad no está disponible ahora.';
export type Vuelta<T> = { ok: true; d: T } | { ok: false; why: string; /** Hay que entrar con la cuenta. */ sin?: boolean };
/** Cuánto va, de 0 a 1. */
export type Parte = (v: number) => void;

async function pedir<T>(q: string | object): Promise<Vuelta<T>> {
    try {
        const r = await (typeof q === 'string' ? fetch(`${API}?${q}`, { cache: 'no-store' }) : fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(q) })), d = await r.json().catch(() => null) as (T & { error?: string }) | null;
        return r.ok && d ? { ok: true, d } : { ok: false, why: d?.error ?? MAL, sin: r.status === 401 };
    } catch { return { ok: false, why: SIN }; }
}
export const listar = (tipo: Tipo, sport: Sport, nuevas: boolean, clase?: Clase) => pedir<{ lista: Publicacion[] }>(`tipo=${tipo}&sport=${sport}${clase ? `&clase=${clase}` : ''}${nuevas ? '&orden=nuevas' : ''}`);
/** Si el pack de logos que está puesto tiene una versión más nueva. Sin pack no pregunta nada. */
export const hayVersionNueva = async (sport: Sport, n: Lista | null): Promise<boolean> => { if (!(await packLeido())) return false; const r = await listar('logos', sport, false); return r.ok && r.d.lista.some((x) => comoEsta(x, n) === 'viejo'); };
export const mias = () => pedir<{ lista: Publicacion[]; apodo: string | null }>('mias=1');
export const puntuar = (id: string, estrellas: number) => pedir<{ votos: number; estrellas: number }>({ hacer: 'puntuar', id, estrellas });
export const avisar = (id: string) => pedir<{ ok: true }>({ hacer: 'avisar', id });
export const borrar = (id: string) => pedir<{ ok: true }>({ hacer: 'borrar', id });

export async function bajar(q: Publicacion, va: Parte): Promise<Vuelta<Blob>> {
    const r = await pedir<{ url: string }>({ hacer: 'bajar', id: q.id }); if (r.ok === false) return r;
    try {
        const f = await fetch(r.d.url); if (!f.ok || !f.body) return { ok: false, why: MAL };
        const flow = f.body.getReader(), parts: Uint8Array<ArrayBuffer>[] = []; let n = 0;
        for (;;) { const { done, value } = await flow.read(); if (done) break; parts.push(value as Uint8Array<ArrayBuffer>); n += value.length; va(Math.min(1, n / Math.max(1, q.peso))); }
        return { ok: true, d: new Blob(parts, { type: MIME[q.tipo] }) };
    } catch { return { ok: false, why: SIN }; }
}
/** Sube el archivo derecho al depósito. `fetch` no dice cuánto lleva subido. */
const subir = (url: string, file: Blob, tipo: Tipo, va: Parte) => new Promise<boolean>((ok) => {
    const x = new XMLHttpRequest(); x.open('PUT', url); x.setRequestHeader('Content-Type', MIME[tipo]);
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY; if (key) x.setRequestHeader('apikey', key);
    x.upload.onprogress = (e) => { if (e.lengthComputable) va(e.loaded / e.total); }; x.onload = () => ok(x.status >= 200 && x.status < 300); x.onerror = x.onabort = () => ok(false); x.send(file);
});
export async function publicar(tipo: Tipo, sport: Sport, titulo: string, file: Blob, va: Parte): Promise<Vuelta<{ estado: 'revision' | 'publicado' }>> {
    const r = await pedir<{ id: string; url: string }>({ hacer: 'empezar', tipo, sport, titulo, peso: file.size }); if (r.ok === false) return r;
    if (!(await subir(r.d.url, file, tipo, va))) return { ok: false, why: 'No se pudo subir el archivo. Probá de nuevo.' };
    return pedir({ hacer: 'listo', id: r.d.id });
}
