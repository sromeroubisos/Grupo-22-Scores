/*
 * El pack de logos de este dispositivo. Vive en IndexedDB: son cientos de imágenes y en localStorage no entran junto con las
 * partidas. No viaja a ningún servidor ni entra en la copia de seguridad. Cada logo se abre recién cuando hay que dibujarlo.
 */
import { LOGO, vincularLogos } from '@/features/primera/data/badges';
import { conLogo, type Sport } from '@/features/primera/data/model';
import type { Publicacion } from '@/features/primera/data/comunidad';
import type { Pack } from '@/features/primera/data/pack';
import { CRESTS, TRAER } from '@/features/primera/render/badge';
import { avisar } from './escudos';
import type { Lista } from './nombres';

const DB = 'g22-primera-logos', BOX = 'pack', META = 'indice', SIDE = 256;
/** Cuántos quedan abiertos a la vez: a 256 px, 160 son unos 40 MB, y en un celular 64 son 16. El que sale se vuelve a abrir si hace falta. */
const tope = () => (matchMedia('(pointer: coarse)').matches ? 64 : 160);
/** De qué publicación de la Comunidad salió, para avisar cuando hay una más nueva. */
export interface Origen { id: string; fecha: string }
export interface Instalado { nombre: string; equipos: Record<string, string>; de?: Origen }
let puesto: Instalado | null = null, leido: Promise<void> | null = null;
const vivos = new Set<string>(), yendo = new Map<string, Promise<void>>();

const abrir = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(BOX); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error ?? new Error('logos')); });
/** Una operación entera: si algo falla, queda lo que había. */
async function con<T>(mode: IDBTransactionMode, f: (o: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
    const db = await abrir();
    try { return await new Promise<T | undefined>((ok, no) => { const t = db.transaction(BOX, mode), r = f(t.objectStore(BOX)); t.oncomplete = () => ok(r ? r.result : undefined); t.onerror = t.onabort = () => no(t.error ?? new Error('logos')); }); } finally { db.close(); }
}
const olvidar = () => { for (const id of vivos) CRESTS.delete(id); vivos.clear(); yendo.clear(); };

/** Abre un logo y lo deja listo para dibujar. */
function traer(id: string): Promise<void> {
    if (!id.startsWith(LOGO) || !puesto) return Promise.resolve();
    const had = yendo.get(id); if (had) return had;
    const de = puesto, p = (async () => {
        const b = await con<ArrayBuffer>('readonly', (o) => o.get(id)); if (!b || de !== puesto) return;
        const pic = await createImageBitmap(new Blob([b], { type: new Uint8Array(b, 0, 1)[0] === 0x52 ? 'image/webp' : 'image/png' })), c = document.createElement('canvas'); c.width = c.height = SIDE;
        const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(pic, 0, 0, SIDE, SIDE); pic.close(); if (de !== puesto) return;
        CRESTS.set(id, c); vivos.add(id); if (vivos.size > tope()) { const old = vivos.values().next().value!, v = CRESTS.get(old); vivos.delete(old); CRESTS.delete(old); if (v instanceof HTMLCanvasElement) v.width = v.height = 0; }
    })().catch(() => { /* Un logo que no abre: queda el escudo del juego. */ }).finally(() => { yendo.delete(id); });
    yendo.set(id, p); return p;
}
export const packInstalado = () => puesto;
/** Una publicación de logos que ya está en el dispositivo: si es la de ahora o salió una más nueva. Lo bajado antes de que se anotara la fecha cuenta como viejo. */
export function comoEsta(x: Publicacion, n: Lista | null): 'viejo' | 'puesto' | null {
    const q = puesto; if (x.tipo !== 'logos' || !q || !x.fecha || (q.de ? q.de.id !== x.id : !q.nombre || q.nombre !== x.titulo)) return null;
    return q.de?.fecha === x.fecha && !(n && n.nombre === x.titulo && n.autor === x.autor && n.fecha !== x.fecha) ? 'puesto' : 'viejo';
}
/** Espera a saber qué pack hay puesto. */
export const packLeido = async () => { await leido; return puesto; };
/** Le pone a cada equipo de este deporte su logo. Se vuelve a llamar si cambian los equipos. */
export async function cargarLogos(sport: Sport) {
    TRAER.crest = traer;
    leido ??= con<Instalado>('readonly', (o) => o.get(META)).then((q) => { puesto = q ?? null; }).catch(() => { /* Sin acceso (modo privado): se juega con los escudos del juego. */ });
    await leido; vincularLogos(conLogo(sport), puesto?.equipos); if (puesto) avisar();
}
/** Guarda el pack en lugar del que haya. `suma`: es el mismo, más nuevo, así que los logos puestos a mano se quedan. Devuelve si pudo. */
export async function instalarLogos(p: Pack, sport: Sport, de?: Origen, suma = false): Promise<boolean> {
    const equipos = Object.fromEntries(Object.entries(p.equipos).map(([id, f]) => [id, LOGO + f])), q: Instalado = { nombre: p.nombre, equipos, ...(de ? { de } : {}) }, mano = new Map<string, ArrayBuffer>();
    try {
        if (suma && puesto) for (const [id, f] of Object.entries(puesto.equipos)) if (f.startsWith(`${LOGO}de-`)) { const b = mano.get(f) ?? await con<ArrayBuffer>('readonly', (o) => o.get(f)); if (b) { mano.set(f, b); equipos[id] = f; } }
        await con('readwrite', (o) => { o.clear(); o.put(q, META); for (const [f, b] of p.logos) o.put(b.buffer, LOGO + f); for (const [f, b] of mano) o.put(b, f); });
    } catch { return false; }
    olvidar(); puesto = q; vincularLogos(conLogo(sport), equipos); avisar(); return true;
}
export async function quitarLogos(): Promise<boolean> {
    try { await con('readwrite', (o) => { o.clear(); }); } catch { return false; }
    olvidar(); puesto = null; vincularLogos([], undefined); avisar(); return true;
}

/* ---------- de a uno o de a muchos ---------- */
/** Le saca el fondo liso a una imagen sin transparencia, desde los bordes para adentro. Si se llevaría casi todo, queda como estaba. */
function sinFondo(im: ImageData): boolean {
    const { data: d, width: w, height: h } = im, at = (x: number, y: number) => (y * w + x) * 4, esquinas = [at(0, 0), at(w - 1, 0), at(0, h - 1), at(w - 1, h - 1)], [o] = esquinas, fondo = [d[o], d[o + 1], d[o + 2]];
    const igual = (i: number) => d[i + 3] > 250 && Math.abs(d[i] - fondo[0]) + Math.abs(d[i + 1] - fondo[1]) + Math.abs(d[i + 2] - fondo[2]) < 48;
    if (!esquinas.every(igual)) return false;
    const visto = new Uint8Array(w * h), cola: number[] = [], ver = (n: number) => { if (!visto[n] && igual(n * 4)) { visto[n] = 1; cola.push(n); } };
    for (let x = 0; x < w; x++) { ver(x); ver((h - 1) * w + x); } for (let y = 0; y < h; y++) { ver(y * w); ver(y * w + w - 1); }
    for (let i = 0; i < cola.length; i++) { const n = cola[i], x = n % w; if (x) ver(n - 1); if (x < w - 1) ver(n + 1); if (n >= w) ver(n - w); if (n < w * (h - 1)) ver(n + w); }
    if (cola.length > w * h * 0.9) return false;
    for (const n of cola) d[n * 4 + 3] = 0; return true;
}
/** Deja cualquier imagen lista para usar: le saca los márgenes vacíos y la centra en un cuadrado. Null si no es una imagen. */
export async function prepararFoto(b: Blob): Promise<Uint8Array<ArrayBuffer> | null> {
    try {
        const pic = await createImageBitmap(b), z = Math.min(1, 512 / Math.max(pic.width, pic.height)), w = Math.max(1, Math.round(pic.width * z)), h = Math.max(1, Math.round(pic.height * z));
        const a = document.createElement('canvas'); a.width = w; a.height = h; const g = a.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingQuality = 'high'; g.drawImage(pic, 0, 0, w, h); pic.close();
        const im = g.getImageData(0, 0, w, h), d = im.data; if (sinFondo(im)) g.putImageData(im, 0, 0); let x0 = w, y0 = h, x1 = -1, y1 = -1;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 12) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        if (x1 < 0) return null;
        const cw = x1 - x0 + 1, ch = y1 - y0 + 1, k = SIDE / Math.max(cw, ch), o = document.createElement('canvas'); o.width = o.height = SIDE;
        const q = o.getContext('2d')!; q.imageSmoothingQuality = 'high'; q.drawImage(a, x0, y0, cw, ch, (SIDE - cw * k) / 2, (SIDE - ch * k) / 2, cw * k, ch * k);
        const out = await new Promise<Blob | null>((ok) => { o.toBlob(ok, 'image/webp', 0.9); }); return out && new Uint8Array(await out.arrayBuffer());
    } catch { return null; }
}
/** Suma logos a los que ya hay: cada imagen va a todos los clubes de su lista. Devuelve si pudo. */
export async function sumarLogos(l: readonly { ids: readonly string[]; data: Uint8Array<ArrayBuffer> }[], sport: Sport): Promise<boolean> {
    const equipos = { ...puesto?.equipos }; for (const q of l) for (const id of q.ids) equipos[id] = `${LOGO}de-${q.ids[0]}`;
    const q: Instalado = { nombre: '', ...puesto, equipos };
    try { await con('readwrite', (o) => { o.put(q, META); for (const x of l) o.put(x.data.buffer, `${LOGO}de-${x.ids[0]}`); }); } catch { return false; }
    olvidar(); puesto = q; vincularLogos(conLogo(sport), equipos); avisar(); return true;
}
/** Esos clubes vuelven al escudo del juego. */
export async function sacarLogo(ids: readonly string[], sport: Sport): Promise<boolean> {
    if (!puesto) return true; const equipos = Object.fromEntries(Object.entries(puesto.equipos).filter(([id]) => !ids.includes(id))); if (!Object.keys(equipos).length) return quitarLogos();
    const q: Instalado = { ...puesto, equipos }; try { await con('readwrite', (o) => { o.put(q, META); }); } catch { return false; }
    olvidar(); puesto = q; vincularLogos(conLogo(sport), equipos); avisar(); return true;
}
