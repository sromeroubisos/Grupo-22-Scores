/*
 * El pack de logos de este dispositivo. Vive en IndexedDB: son cientos de imágenes y en localStorage no entran junto con las
 * partidas. No viaja a ningún servidor ni entra en la copia de seguridad. Cada logo se abre recién cuando hay que dibujarlo.
 */
import { LOGO, vincularLogos } from '@/features/primera/data/badges';
import { conLogo, type Sport } from '@/features/primera/data/model';
import type { Pack } from '@/features/primera/data/pack';
import { CRESTS, TRAER } from '@/features/primera/render/badge';
import { avisar } from './escudos';

const DB = 'g22-primera-logos', BOX = 'pack', META = 'indice', SIDE = 256;
/** Cuántos quedan abiertos a la vez: a 256 px, unos 40 MB. El que sale se vuelve a abrir si hace falta. */
const MAX = 160;
export interface Instalado { nombre: string; equipos: Record<string, string> }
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
        const pic = await createImageBitmap(new Blob([b], { type: 'image/png' })), c = document.createElement('canvas'); c.width = c.height = SIDE;
        const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(pic, 0, 0, SIDE, SIDE); pic.close(); if (de !== puesto) return;
        CRESTS.set(id, c); vivos.add(id); if (vivos.size > MAX) { const old = vivos.values().next().value!; vivos.delete(old); CRESTS.delete(old); }
    })().catch(() => { /* Un logo que no abre: queda el escudo del juego. */ }).finally(() => { yendo.delete(id); });
    yendo.set(id, p); return p;
}
export const packInstalado = () => puesto;
/** Le pone a cada equipo de este deporte su logo. Se vuelve a llamar si cambian los equipos. */
export async function cargarLogos(sport: Sport) {
    TRAER.crest = traer;
    leido ??= con<Instalado>('readonly', (o) => o.get(META)).then((q) => { puesto = q ?? null; }).catch(() => { /* Sin acceso (modo privado): se juega con los escudos del juego. */ });
    await leido; vincularLogos(conLogo(sport), puesto?.equipos); if (puesto) avisar();
}
/** Guarda el pack en lugar del que haya. Devuelve si pudo. */
export async function instalarLogos(p: Pack, sport: Sport): Promise<boolean> {
    const equipos = Object.fromEntries(Object.entries(p.equipos).map(([id, f]) => [id, LOGO + f])), q: Instalado = { nombre: p.nombre, equipos };
    try { await con('readwrite', (o) => { o.clear(); o.put(q, META); for (const [f, b] of p.logos) o.put(b.buffer, LOGO + f); }); } catch { return false; }
    olvidar(); puesto = q; vincularLogos(conLogo(sport), equipos); avisar(); return true;
}
export async function quitarLogos(): Promise<boolean> {
    try { await con('readwrite', (o) => { o.clear(); }); } catch { return false; }
    olvidar(); puesto = null; vincularLogos([], undefined); avisar(); return true;
}
