/*
 * Los escudos que sube cada uno: quedan guardados en este dispositivo y nada más. No viajan a ningún servidor ni entran
 * en la copia de seguridad: en otro teléfono, el club muestra el escudo armado con las listas.
 */
import { LADO, medidasPng } from '@/features/primera/data/pack';
import { CRESTS } from '@/features/primera/render/badge';

const KEY = 'g22-primera-escudos', SIDE = 160;
/** Cuántos entran, para no llenar el lugar que usan las partidas. */
export const MAX_ESCUDOS = 40;
type Store = Record<string, string>;
const listeners = new Set<() => void>();
let version = 0, started = false;
export const versionEscudos = () => version;
export const alCambiar = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
/** Hay escudos nuevos: los que están a la vista se vuelven a pintar. */
export const avisar = () => { version++; for (const f of [...listeners]) f(); };
const read = (): Store => { try { const q = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Store; return q && typeof q === 'object' && !Array.isArray(q) ? q : {}; } catch { return {}; } };
const write = (s: Store) => { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } };
const decode = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('imagen')); i.src = src; });

/** Al abrir, saca del dispositivo los que no nombra ninguna partida guardada, tampoco las apartadas. Mientras se juega no se toca nada. */
function limpiar(all: Store): Store {
    try {
        const rest = Object.keys(localStorage).filter((q) => q.startsWith('g22-primera-') && q !== KEY).map((q) => localStorage.getItem(q) ?? '').join('\n'), keep = Object.entries(all).filter(([id]) => rest.includes(`"${id}"`));
        if (keep.length === Object.keys(all).length) return all;
        const now = Object.fromEntries(keep); write(now); return now;
    } catch { return all; }
}
/** Prepara los guardados. Alcanza con llamarla una vez; los escudos se vuelven a pintar cuando están listos. */
export function cargarEscudos() {
    if (started || typeof window === 'undefined') return; started = true;
    const l = Object.entries(limpiar(read())).filter(([, v]) => typeof v === 'string' && v.startsWith('data:image/'));
    void Promise.all(l.map(([id, src]) => decode(src).then((i) => { CRESTS.set(id, i); }).catch(() => { /* Una imagen rota: queda el escudo armado. */ }))).then(() => { if (l.length) avisar(); });
}
/** Solo entra un PNG de 500 × 500: se mira lo que el archivo es, no cómo se llama. Le saca los márgenes vacíos y la guarda. Devuelve su nombre, o qué pasó. */
export async function subirEscudo(file: File): Promise<{ id: string } | { error: string }> {
    const m = medidasPng(new Uint8Array(await file.slice(0, 24).arrayBuffer().catch(() => new ArrayBuffer(0))));
    if (!m) return { error: 'Tiene que ser un PNG de 500 × 500.' };
    if (m[0] !== LADO || m[1] !== LADO) return { error: `Esa imagen mide ${m[0]} × ${m[1]}. Tiene que ser un PNG de 500 × 500.` };
    if (file.size > 2e6) return { error: 'La imagen pesa demasiado: hasta 2 MB.' };
    const all = read(); if (Object.keys(all).length >= MAX_ESCUDOS) return { error: `Entran hasta ${MAX_ESCUDOS} escudos subidos. Sacá alguno para sumar otro.` };
    const url = URL.createObjectURL(file);
    try {
        const pic = await decode(url), W = LADO, H = LADO;
        const a = document.createElement('canvas'); a.width = W; a.height = H; const g = a.getContext('2d', { willReadFrequently: true })!; g.drawImage(pic, 0, 0, W, H);
        const d = g.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = -1, y1 = -1;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 12) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        if (x1 < 0) return { error: 'La imagen está vacía.' };
        const cw = x1 - x0 + 1, ch = y1 - y0 + 1, z = SIDE / Math.max(cw, ch), b = document.createElement('canvas'); b.width = b.height = SIDE;
        const q = b.getContext('2d')!; q.imageSmoothingQuality = 'high'; q.drawImage(a, x0, y0, cw, ch, (SIDE - cw * z) / 2, (SIDE - ch * z) / 2, cw * z, ch * z);
        // WebP pesa bastante menos; el navegador que no lo sabe escribir devuelve un PNG.
        const src = b.toDataURL('image/webp', 0.88), id = `e${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
        const ready = await decode(src); if (!write({ ...all, [id]: src })) return { error: 'No queda lugar en este dispositivo para guardarlo.' };
        CRESTS.set(id, ready); avisar(); return { id };
    } catch { return { error: 'No se pudo abrir esa imagen.' }; } finally { URL.revokeObjectURL(url); }
}
