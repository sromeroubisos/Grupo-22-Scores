/*
 * EL PACK DE LOGOS: un .zip que arma o consigue cada uno, con un PNG de 500 × 500 por equipo. Acá se abre y se revisa; dónde
 * se guarda es cosa de la pantalla. El juego no trae ninguno: el equipo que no está en el pack sigue con su escudo dibujado.
 *
 * Adentro lleva `pack.json`, que dice qué imagen es de quién. Sin él, cada PNG se llama como el id del equipo.
 *   { "formato": "g22-primera-logos", "version": 1, "nombre": "…", "equipos": { "ar-hindu-club": "logos/ar-hindu-club.png" } }
 */
export const LADO = 500, FORMATO = 'g22-primera-logos';
/** Topes: el archivo viene de afuera. */
export const MAX_PACK = 150e6, MAX_LOGO = 2e6, MAX_LOGOS = 4000;

export interface Pack { nombre: string; /** Id del equipo → nombre de su imagen. */ equipos: Record<string, string>; logos: Map<string, Uint8Array<ArrayBuffer>>; /** Las imágenes que no cumplen y quedaron afuera. */ malos: number }

/** El ancho y el alto de un PNG, leídos de su cabecera. Null si no es un PNG, se llame como se llame. */
export function medidasPng(b: Uint8Array): [number, number] | null {
    if (b.length < 24 || ![0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((q, i) => b[i] === q) || String.fromCharCode(...b.subarray(12, 16)) !== 'IHDR') return null;
    const v = new DataView(b.buffer, b.byteOffset, b.length); return [v.getUint32(16), v.getUint32(20)];
}
const sirve = (b: Uint8Array) => { const m = medidasPng(b); return !!m && m[0] === LADO && m[1] === LADO; };

/* ---------- el zip ---------- */
interface Entry { name: string; method: number; packed: number; at: number }
const bytes = async (z: Blob, from: number, to: number) => new Uint8Array(await z.slice(from, to).arrayBuffer()), view = (b: Uint8Array) => new DataView(b.buffer, b.byteOffset, b.length);
/** La lista de lo que hay adentro. Null si no es un zip que se pueda abrir. */
async function entries(z: Blob): Promise<Entry[] | null> {
    const from = Math.max(0, z.size - 65557), tail = await bytes(z, from, z.size), t = view(tail);
    let e = tail.length - 22; while (e >= 0 && t.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) return null;
    const count = t.getUint16(e + 10, true), size = t.getUint32(e + 12, true), start = t.getUint32(e + 16, true); if (start + size > z.size) return null;
    const dir = await bytes(z, start, start + size), d = view(dir), out: Entry[] = [], text = new TextDecoder();
    for (let i = 0, o = 0; i < count; i++) {
        if (o + 46 > dir.length || d.getUint32(o, true) !== 0x02014b50) return null;
        const n = d.getUint16(o + 28, true), name = text.decode(dir.subarray(o + 46, o + 46 + n));
        // Con contraseña no se puede leer; una carpeta no trae nada.
        if (!(d.getUint16(o + 8, true) & 1) && !name.endsWith('/') && !name.startsWith('__MACOSX')) out.push({ name, method: d.getUint16(o + 10, true), packed: d.getUint32(o + 20, true), at: d.getUint32(o + 42, true) });
        o += 46 + n + d.getUint16(o + 30, true) + d.getUint16(o + 32, true);
    }
    return out;
}
/** Lo que trae una entrada, hasta `max` bytes ya descomprimida. Null si no se puede o si se pasa. */
async function read(z: Blob, e: Entry, max: number): Promise<Uint8Array<ArrayBuffer> | null> {
    if (e.packed > max || (e.method !== 0 && e.method !== 8)) return null;
    const head = await bytes(z, e.at, e.at + 30); if (head.length < 30 || view(head).getUint32(0, true) !== 0x04034b50) return null;
    const o = e.at + 30 + view(head).getUint16(26, true) + view(head).getUint16(28, true);
    if (e.method === 0) return bytes(z, o, o + e.packed);
    const flow = z.slice(o, o + e.packed).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), parts: Uint8Array[] = []; let n = 0;
    for (;;) { const { done, value } = await flow.read(); if (done) break; n += value.length; if (n > max) { await flow.cancel(); return null; } parts.push(value); }
    const all = new Uint8Array(n); n = 0; for (const p of parts) { all.set(p, n); n += p.length; } return all;
}

/* ---------- el pack ---------- */
const plain = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
/** Abre el pack y se queda con lo que sirve. `es` dice si un id es de un equipo del juego; `entero`, cuánto pueden pesar todas las imágenes ya abiertas. */
export async function leerPack(z: Blob, es: (id: string) => boolean, entero = MAX_PACK): Promise<{ ok: true; pack: Pack } | { ok: false; why: string }> {
    const no = (why: string) => ({ ok: false as const, why });
    if (z.size > MAX_PACK) return no('El archivo pesa demasiado: hasta 150 MB.');
    try {
        const list = await entries(z); if (!list) return no('Ese archivo no es un pack de logos. Tiene que ser un .zip.');
        const index = list.filter((e) => /(^|\/)pack\.json$/.test(e.name)).sort((a, b) => a.name.length - b.name.length)[0], by = new Map(list.map((e) => [e.name, e])), want: [string, Entry][] = []; let nombre = '';
        if (index) {
            const raw = await read(z, index, 1e6), q: unknown = raw && JSON.parse(new TextDecoder().decode(raw));
            if (!plain(q) || q.formato !== FORMATO || !plain(q.equipos)) return no('El índice del pack no se entiende.');
            if (typeof q.version !== 'number' || q.version > 1) return no('Ese pack es de una versión más nueva del juego.');
            const dir = index.name.slice(0, -'pack.json'.length); if (typeof q.nombre === 'string') nombre = q.nombre.trim().slice(0, 40);
            for (const [id, file] of Object.entries(q.equipos)) { const e = typeof file === 'string' && by.get(dir + file); if (e && es(id)) want.push([id, e]); }
        } else for (const e of list) { const id = /([^/]+)\.png$/i.exec(e.name)?.[1]; if (id && es(id)) want.push([id, e]); }
        const files = [...new Set(want.map(([, e]) => e))].slice(0, MAX_LOGOS), logos: Pack['logos'] = new Map(); let malos = 0;
        // De a varias: abrir mil imágenes una por una tarda.
        let total = 0;
        for (let i = 0; i < files.length; i += 24) {
            await Promise.all(files.slice(i, i + 24).map(async (e) => { const b = await read(z, e, MAX_LOGO).catch(() => null); if (b && sirve(b)) { logos.set(e.name, b); total += b.length; } else malos++; }));
            // Un zip chico puede abrirse en algo enorme.
            if (total > entero) return no('El archivo pesa demasiado.');
        }
        if (!logos.size) return no('El pack no trae ningún PNG de 500 × 500 con el id de un equipo del juego.');
        return { ok: true, pack: { nombre, equipos: Object.fromEntries(want.filter(([, e]) => logos.has(e.name)).map(([id, e]) => [id, e.name])), logos, malos } };
    } catch { return no('No se pudo abrir el pack. Puede estar cortado o dañado.'); }
}

/* ---------- imágenes sueltas ---------- */
/** Lo que puede pesar una imagen cualquiera: después se achica. */
export const MAX_FOTO = 8e6;
/** Lo que puede pesar un complemento de nombres. */
export const MAX_TEXTO = 1.2e6;
/** Las imágenes de un .zip cualquiera, se llamen como se llamen. Se abren de a una, cuando hacen falta. `indice`: trae `pack.json` y se abre con `leerPack`. */
export async function imagenesZip(z: Blob): Promise<{ ok: true; indice: boolean; fotos: { name: string; abrir: () => Promise<Blob | null> }[]; /** Los complementos de nombres que trae al lado de las imágenes, sin abrir. */ textos: (() => Promise<string | null>)[] } | { ok: false; why: string }> {
    if (z.size > MAX_PACK) return { ok: false, why: 'El archivo pesa demasiado: hasta 150 MB.' };
    const list = await entries(z).catch(() => null); if (!list) return { ok: false, why: 'No se pudo abrir ese archivo .zip.' };
    return { ok: true, indice: list.some((e) => /(^|\/)pack\.json$/.test(e.name)), fotos: list.filter((e) => /\.(png|jpe?g|webp)$/i.test(e.name)).slice(0, MAX_LOGOS).map((e) => ({ name: e.name, abrir: async () => { const b = await read(z, e, MAX_FOTO).catch(() => null); return b && new Blob([b]); } })),
        textos: list.filter((e) => /\.json$/i.test(e.name) && !/(^|\/)pack\.json$/.test(e.name)).slice(0, 4).map((e) => async () => { const b = await read(z, e, MAX_TEXTO).catch(() => null); return b && new TextDecoder().decode(b); }) };
}
