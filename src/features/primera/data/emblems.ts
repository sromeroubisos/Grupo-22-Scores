/*
 * Emblemas de las competencias: genéricos y propios. Cada zona tiene su forma, sus colores y su símbolo, y todas
 * las divisiones de una misma zona son de la misma familia. Los colores siguen a los de cada unión en nuestra base
 * (public/uniones), pero ningún dibujo copia un logo real: así no hay marcas ni sponsors adentro del juego. Puro.
 */
import type { Sport } from './model.ts';
import { landZone, zonesOf } from './within.ts';

export type Shape = 'escudo' | 'redondo' | 'hexagono' | 'banderin' | 'ovalo';
export type Mark = 'obelisco' | 'sierras' | 'picos' | 'olas' | 'uvas' | 'sol' | 'cardon' | 'hoja' | 'trigo' | 'arbol' | 'faro' | 'rosa' | 'globo' | 'copa' | 'corona' | 'estrella' | 'seis' | 'siete' | 'pelota';
export interface Emblem { /** Identifica el dibujo: dos iguales se ven iguales. */ key: string; name: string; lines: string[]; sub: string; shape: Shape; mark: Mark; /** Fondo, segundo color y detalle. */ colors: [string, string, string]; sport: Sport }

type Look = [Shape, Mark, string, string, string];
/** De lo particular a lo general: gana el primero que coincide con la zona. */
const ZONES: [RegExp, Look][] = [
    [/^Uruguay$/, ['redondo', 'sol', '#3f8fd0', '#ffffff', '#f2c230']],
    [/^Chile$/, ['escudo', 'picos', '#b8202c', '#ffffff', '#1f3f8a']],
    [/^Brasil$/, ['hexagono', 'hoja', '#0f7a43', '#fff6d0', '#f4cf1c']],
    [/^Paraguay$/, ['banderin', 'estrella', '#1f3f8a', '#ffffff', '#d2232a']],
    [/^Colombia$/, ['redondo', 'estrella', '#f4c91c', '#1c3f8a', '#c8202f']],
    [/^Perú$/, ['escudo', 'sol', '#c01a2b', '#ffffff', '#e2b13c']],
    [/^Bolivia$/, ['hexagono', 'picos', '#0f7a43', '#f7e06a', '#c8202f']],
    [/^México$/, ['redondo', 'cardon', '#0c5c3c', '#ffffff', '#c8202f']],
    [/^España$/, ['escudo', 'corona', '#b5121f', '#ffe08a', '#f2c230']],
    [/^Portugal$/, ['redondo', 'faro', '#0e6b3a', '#ffffff', '#d2232a']],
    [/^Italia$/, ['escudo', 'estrella', '#1c5fb8', '#ffffff', '#2f9a58']],
    [/^Irlanda$/, ['redondo', 'hoja', '#0b6b3f', '#ffffff', '#f0a03a']],
    [/^Gales$/, ['banderin', 'corona', '#c01a2b', '#ffffff', '#1f7a45']],
    [/^Escocia$/, ['escudo', 'cardon', '#1a2f6b', '#ffffff', '#9a7fd0']],
    [/^Alemania$/, ['hexagono', 'arbol', '#1b1b1f', '#ffffff', '#e0a52a']],
    [/^Polonia$/, ['banderin', 'corona', '#ffffff', '#c8202f', '#c8202f']],
    [/^Georgia$/, ['redondo', 'uvas', '#8f1a26', '#ffffff', '#d8c08a']],
    [/^Rusia$/, ['ovalo', 'estrella', '#1f4fa3', '#ffffff', '#d2232a']],
    [/^Rumania$/, ['escudo', 'picos', '#143c8c', '#ffe14a', '#d2232a']],
    [/^Bélgica$/, ['ovalo', 'corona', '#1b1b1f', '#ffe14a', '#d2232a']],
    [/^Países Bajos$/, ['redondo', 'olas', '#e8641c', '#ffffff', '#1f3f8a']],
    [/^Chequia$/, ['hexagono', 'corona', '#1a3f7a', '#ffffff', '#d2232a']],
    [/^Australia$/, ['escudo', 'sol', '#0f5a3e', '#ffffff', '#f2c230']],
    [/^Nueva Zelanda$/, ['redondo', 'hoja', '#15181c', '#ffffff', '#9fb4c0']],
    [/^Fiyi$/, ['ovalo', 'arbol', '#1f86ad', '#ffffff', '#f2c230']],
    [/^Universitario femenino$/, ['banderin', 'corona', '#14505c', '#ffffff', '#f2b632']],
    [/^Canadá$/, ['banderin', 'hoja', '#b5172a', '#ffffff', '#f3d9a0']],
    [/^Trinidad y Tobago$/, ['hexagono', 'olas', '#b5172a', '#ffffff', '#15181c']],
    [/^Suiza$/, ['escudo', 'picos', '#c8202f', '#ffffff', '#f3d9a0']],
    [/^Suecia$/, ['redondo', 'corona', '#1f5f9f', '#ffffff', '#ffe14a']],
    [/^Dinamarca$/, ['banderin', 'corona', '#a3182b', '#ffffff', '#f3d9a0']],
    [/^Noruega$/, ['escudo', 'picos', '#1b2f5c', '#ffffff', '#d2232a']],
    [/^Austria y Hungría$/, ['hexagono', 'corona', '#8f1d2c', '#ffffff', '#2f9a58']],
    [/^Ucrania$/, ['redondo', 'trigo', '#1f5fb0', '#ffffff', '#ffe14a']],
    [/^Croacia$/, ['escudo', 'olas', '#c8202f', '#ffffff', '#1f3f8a']],
    [/^Serbia$/, ['ovalo', 'corona', '#7a1f2e', '#ffffff', '#7fa6e0']],
    [/^Lituania$/, ['hexagono', 'arbol', '#1f6b3f', '#ffffff', '#ffe14a']],
    [/^Israel$/, ['redondo', 'olas', '#1f5fb0', '#ffffff', '#9fd0f0']],
    [/^Hong Kong$/, ['banderin', 'rosa', '#b5172a', '#ffffff', '#f3d9a0']],
    [/^Sri Lanka$/, ['ovalo', 'sol', '#7a1f2e', '#ffffff', '#e58a2b']],
    [/^Golfo$/, ['escudo', 'sol', '#0c5c3c', '#ffffff', '#e2b13c']],
    [/^Corea del Sur$/, ['redondo', 'picos', '#1c3f8a', '#ffffff', '#e0525a']],
    [/^Kenia$/, ['escudo', 'sierras', '#1c5c3a', '#ffffff', '#e0525a']],
    [/^Uganda$/, ['redondo', 'sol', '#1b1b1f', '#ffffff', '#ffe14a']],
    [/^Namibia$/, ['hexagono', 'sol', '#1c3f8a', '#ffffff', '#f2c230']],
    [/^Zambia$/, ['banderin', 'corona', '#b04f16', '#ffffff', '#1c5c3a']],
    [/^Madagascar$/, ['ovalo', 'arbol', '#1f7a45', '#ffffff', '#f3d9a0']],
    [/^Botsuana$/, ['redondo', 'olas', '#1f7fae', '#ffffff', '#15181c']],
    [/^Nigeria$/, ['escudo', 'hoja', '#0c6b3f', '#ffffff', '#d9b13b']],
    [/^Samoa$/, ['redondo', 'hoja', '#16387a', '#ffffff', '#c8202f']],
    [/^Papúa Nueva Guinea$/, ['ovalo', 'estrella', '#15181c', '#f2c230', '#c8202f']],
    [/^Mongolia$/, ['hexagono', 'sol', '#b3202c', '#f2c230', '#1f5fa8']],
    [/^Islas Caimán$/, ['banderin', 'olas', '#12446e', '#ffffff', '#e0b33a']],
    [/^Guatemala$/, ['escudo', 'hoja', '#3f93cf', '#ffffff', '#1f7a45']],
    [/^Finlandia$/, ['escudo', 'arbol', '#f2f5f8', '#174a8c', '#174a8c']],
    [/^Bulgaria$/, ['redondo', 'rosa', '#1d6b45', '#ffffff', '#c8303a']],
    [/^Bogotá$/, ['escudo', 'picos', '#c8202f', '#f6e27a', '#1c3f8a']],
    [/^Sídney$/, ['escudo', 'olas', '#0f4c81', '#ffffff', '#5ec0e8']],
    [/^Queensland$/, ['ovalo', 'sol', '#6b1230', '#ffffff', '#f2b632']],
    [/Ecuador/, ['redondo', 'picos', '#1f4f8f', '#f8e9a8', '#d8352f']],
    [/Venezuela/, ['hexagono', 'estrella', '#7a1f2e', '#fbf3dc', '#f0c13a']],
    [/Costa Rica/, ['ovalo', 'hoja', '#0f5f8a', '#ffffff', '#d2323a']],
    [/^Europa$/, ['redondo', 'estrella', '#1a3f8f', '#ffffff', '#f4c93c']],
    [/Mar del Plata/, ['escudo', 'faro', '#7c1f2f', '#f1e4c3', '#d9a441']],
    [/Bahía Blanca/, ['banderin', 'faro', '#123a6b', '#e9f1f7', '#e2b13c']],
    [/Viedma/, ['ovalo', 'faro', '#0f5e6e', '#e6f3f0', '#f0b64a']],
    [/bonaerense|Salado|Tandil|Pampeana/, ['hexagono', 'trigo', '#1f5a3a', '#f4ecd2', '#e3b23c']],
    [/La Pampa/, ['escudo', 'arbol', '#1d6f8c', '#f2f4ee', '#e6a63a']],
    [/Tucumán/, ['escudo', 'cardon', '#d9591c', '#15284b', '#ffffff']],
    [/Salta/, ['escudo', 'cardon', '#7a1420', '#f3e8d6', '#d8a53a']],
    [/Jujuy/, ['hexagono', 'picos', '#5a2d6b', '#f6e9d0', '#e58a2b']],
    [/Noroeste|NOA/, ['banderin', 'cardon', '#c4511d', '#1c2d4f', '#f7dfa8']],
    [/Santiago/, ['redondo', 'sol', '#2b7fb8', '#ffffff', '#f2c230']],
    [/Catamarca|La Rioja|Andino/, ['hexagono', 'picos', '#8c3b1f', '#f5ead6', '#e0a03c']],
    [/San Juan/, ['redondo', 'sol', '#0e4f7a', '#f7f1e0', '#f0a92e']],
    [/San Luis/, ['escudo', 'sierras', '#2f6b4a', '#f3f1e4', '#dfb246']],
    [/Mendoza|Cuyo/, ['escudo', 'uvas', '#4b2560', '#f3e9f5', '#d6a93d']],
    [/Córdoba/, ['redondo', 'sierras', '#b71f2e', '#ffffff', '#1c3773']],
    [/Paraná|Entre Ríos|Uruguay/, ['banderin', 'hoja', '#1f7a45', '#fbf6e6', '#d8352f']],
    [/Santa Fe|Rafaela|Venado/, ['banderin', 'olas', '#9c2024', '#f6f2ea', '#2a5ea8']],
    [/Litoral|Rosario/, ['escudo', 'olas', '#174a94', '#ffffff', '#e0b04a']],
    [/Misiones/, ['ovalo', 'hoja', '#8f2d1c', '#f8f0dc', '#f0a52f']],
    [/Chaco|Corrientes|Nordeste|NEA/, ['hexagono', 'hoja', '#17442b', '#f2ead0', '#d8ad3a']],
    [/Bariloche/, ['redondo', 'picos', '#175f8f', '#ffffff', '#f0c24a']],
    [/Alto Valle|Neuquén/, ['ovalo', 'arbol', '#a81f2c', '#ffffff', '#2f7d46']],
    [/Tierra del Fuego/, ['redondo', 'hoja', '#c8611a', '#fff4df', '#2b2b2b']],
    [/Santa Cruz|Comodoro|Chubut/, ['redondo', 'rosa', '#1b3f4f', '#eef4f3', '#4fb0a5']],
    [/Patagonia/, ['ovalo', 'picos', '#0f6a48', '#ffffff', '#1c1f22']],
    [/^Universitario de Buenos Aires$/, ['redondo', 'obelisco', '#1f3f7a', '#f7f2e4', '#d3a63f']],
    [/Buenos Aires/, ['escudo', 'obelisco', '#74192a', '#f4e8cc', '#d3a63f']],
    [/Francia/, ['hexagono', 'estrella', '#15151a', '#f4ead0', '#c9a24b']],
    [/Inglaterra/, ['escudo', 'corona', '#17324d', '#ffffff', '#c63a3a']],
    [/Estados Unidos/, ['banderin', 'estrella', '#1e3566', '#ffffff', '#c22f3b']],
    [/Japón/, ['redondo', 'sol', '#f6f3ec', '#1d1d22', '#c4262e']],
    [/Oceanía/, ['redondo', 'rosa', '#0c5a78', '#ffffff', '#f0b440']],
    [/Europa y Sudáfrica/, ['ovalo', 'globo', '#0a4b57', '#e8fbf8', '#33c1c9']],
    [/Sudáfrica/, ['escudo', 'pelota', '#1c5c3a', '#f7eccb', '#dba632']],
    [/Sudamérica/, ['redondo', 'sol', '#16356e', '#ffffff', '#f1bb35']],
];
/** La asociación de hockey de Buenos Aires es celeste y azul; la unión de rugby, bordó. */
const BA_HOCKEY: Look = ['escudo', 'obelisco', '#14568f', '#ffffff', '#9fdcf2'];
/** Las zonas de adentro de un país llevan sus colores, cada una con su forma y su símbolo. */
const FORMS: Shape[] = ['escudo', 'redondo', 'hexagono', 'banderin', 'ovalo'], SIGNS: Mark[] = ['olas', 'picos', 'arbol', 'sol', 'faro', 'hoja', 'sierras', 'estrella', 'rosa', 'trigo', 'corona'];
/** Las que juntan varias ligas a la par: ahí el símbolo cambia con cada una. */
const MANY = /^Universitario (D1A|NCR|D1AA|de Japón|de Canadá)$|^Clubes de Estados Unidos$/;
function inside(zone: string, name: string): Look | undefined {
    const land = landZone(zone), own = ZONES.find(([r]) => r.test(zone))?.[1];
    if (land === zone || (own && /^(Sídney|Queensland|Bogotá|Universitario femenino)$/.test(zone))) return own;
    const i = zonesOf(land).indexOf(zone), [form, , a, b, c] = ZONES.find(([r]) => r.test(land))![1], l = FORMS.filter((q) => q !== form);
    return [l[i % l.length], SIGNS[(i + (MANY.test(zone) ? hash(name) : 0)) % SIGNS.length], a, b, c];
}
/** Las de selecciones y las copas, por el nombre con que figuran en el juego. */
const NAMES: [RegExp, Look][] = [
    [/^Seven/, ['banderin', 'siete', '#1a1f4d', '#ffffff', '#f2b632']],
    [/^Libertadores/, ['escudo', 'copa', '#f2c230', '#14181c', '#ffffff']],
    [/^Sudamericana/, ['escudo', 'copa', '#7cc4ea', '#14181c', '#ffffff']],
    [/^Mundial/, ['redondo', 'globo', '#14225a', '#ffffff', '#e6b53c']],
    [/^Liga de Campeones|^Champions/, ['redondo', 'estrella', '#101a4f', '#ffffff', '#c9d4ff']],
    [/^Liga Europa|^Challenge/, ['hexagono', 'estrella', '#d9641b', '#ffffff', '#1a1f24']],
    [/^Liga Conferencia/, ['ovalo', 'estrella', '#1c7a4a', '#ffffff', '#c8f0a0']],
    [/^Campeón de Campeones/, ['escudo', 'copa', '#7a1f2b', '#ffffff', '#f0c04a']],
    [/^Copa (Continental|Intercontinental)/, ['escudo', 'globo', '#17407c', '#ffffff', '#f2bd36']],
    [/Seis Naciones/, ['hexagono', 'seis', '#12315c', '#ffffff', '#d8b04a']],
    [/Nations|Pro League/, ['redondo', 'globo', '#0c3b46', '#f3fbf7', '#b8d53a']],
    [/Rugby Championship/, ['escudo', 'rosa', '#0f3d2e', '#fbf4df', '#dba83a']],
    [/Pacific|Pacífico/, ['redondo', 'olas', '#0b5d86', '#ffffff', '#f3a63b']],
    [/Europ/, ['redondo', 'estrella', '#1a3f8f', '#ffffff', '#f4c93c']],
    [/Sudam|[Aa]mérica|[Cc]ontinental/, ['redondo', 'sol', '#17407c', '#ffffff', '#f2bd36']],
    [/África/, ['hexagono', 'sol', '#1f5b34', '#fdf5dc', '#e7a52e']],
    [/Asia/, ['redondo', 'sol', '#8f1d2c', '#fff6e4', '#f0b93b']],
    [/Oceanía/, ['redondo', 'rosa', '#0c5a78', '#ffffff', '#f0b440']],
    [/Interior/, ['ovalo', 'pelota', '#1d5a87', '#ffffff', '#e2a93a']],
    [/División/, ['escudo', 'estrella', '#1b2f5c', '#ffffff', '#f0b93b']],
    [/Amistoso/, ['redondo', 'pelota', '#1c2b3a', '#ffffff', '#ffdc45']],
    [/Entrenamiento/, ['redondo', 'pelota', '#33424f', '#ffffff', '#9fd86b']],
    [/Copa|Campeones|Desafío|Repechaje|repesca|Clasif/i, ['escudo', 'copa', '#1e2a44', '#ffffff', '#e3b341']],
];
/** Para las ligas que inventa el usuario y las divisiones de Mi Club. */
const FREE: Look[] = [
    ['escudo', 'estrella', '#1c3f77', '#ffffff', '#f0b93b'], ['hexagono', 'copa', '#1f5f48', '#ffffff', '#efc24a'], ['redondo', 'estrella', '#7b2434', '#fff6e2', '#e2ab42'],
    ['banderin', 'copa', '#473072', '#ffffff', '#f2bb48'], ['ovalo', 'pelota', '#0e5b6b', '#ffffff', '#f4b545'], ['hexagono', 'estrella', '#34393f', '#ffffff', '#ff8a3d'],
];
const hash = (t: string) => { let h = 0; for (const q of t) h = (h * 31 + q.charCodeAt(0)) >>> 0; return h; };
const light = (c: string) => { const n = parseInt(c.slice(1), 16); return ((n >> 16) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114) / 255; };
/** Blanco o casi negro, lo que se lea sobre ese fondo. */
export const inkOn = (c: string) => (light(c) > 0.6 ? '#15181c' : '#ffffff');

/** Uno o dos renglones parejos. Una palabra larguísima se corta con guion. */
export function split(name: string): string[] {
    const w = name.trim().split(/\s+/).flatMap((q) => (q.length > 14 ? [`${q.slice(0, Math.ceil(q.length / 2))}-`, q.slice(Math.ceil(q.length / 2))] : [q])); if (w.length < 2 || name.length <= 9) return [name.trim()];
    let best = [w.join(' ')], len = Infinity;
    for (let i = 1; i < w.length; i++) { const l = [w.slice(0, i).join(' '), w.slice(i).join(' ')], n = Math.max(l[0].length, l[1].length); if (n < len) { len = n; best = l; } }
    return best;
}
/** Los nombres de zona que no entran abajo del dibujo. */
const SHORT = (z: string) => z.replace('bonaerense', 'Bs. As.').replace('Santiago del', 'Sgo. del').replace('y La Rioja', 'y Rioja');
/** `tier` es el escalón: los impares dan vuelta los colores, para que una división no se confunda con la de arriba. */
export function emblemOf(o: { sport: Sport; name: string; zone?: string; tier?: number }): Emblem {
    const name = o.name.replace(/\s*\(.*\)/, '').trim() || 'Liga', zone = o.zone ?? '', tier = o.tier ?? 0;
    const look = (o.sport === 'hockey' && zone === 'Buenos Aires' ? BA_HOCKEY : null) ?? (zone ? inside(zone, name) : undefined) ?? NAMES.find(([r]) => r.test(name))?.[1] ?? FREE[hash(zone || name) % FREE.length];
    const [shape, mark, a, b, c] = look, odd = tier % 2 === 1, place = SHORT(zone.split(',')[0]);
    // Dado vuelta, el detalle claro no se lee sobre el fondo claro: pasa a ser el color de la zona.
    const colors: Emblem['colors'] = odd ? [b, a, light(b) > 0.6 && light(c) > 0.6 ? a : c] : [a, b, c];
    const sub = place.length > 18 || !place || name.includes(place) ? (o.sport === 'rugby' ? 'Rugby' : 'Hockey') : place;
    return { key: [o.sport, shape, mark, ...colors, name, sub].join('|'), name, lines: split(name), sub, shape, mark, colors, sport: o.sport };
}
