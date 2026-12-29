/*
 * Los escudos de los clubes: genéricos y propios, con los colores de cada camiseta. No copian ningún escudo real.
 * Un escudo son cinco elecciones de listas cerradas; los colores salen de la camiseta y el contraste se resuelve
 * solo, así que cualquier combinación queda bien armada. Puro.
 */
import { createRng, hashSeed } from '../../career/engine/random.ts';
import type { Kit } from './model.ts';
import { yaNoJuega } from './past.ts';

export const SHAPES = [{ id: 'clasico', label: 'Clásico' }, { id: 'recto', label: 'Recto' }, { id: 'punta', label: 'En punta' }, { id: 'redondo', label: 'Redondo' }, { id: 'hexagono', label: 'Hexágono' }, { id: 'banderin', label: 'Banderín' }, { id: 'ovalo', label: 'Óvalo' }, { id: 'suizo', label: 'Suizo' }, { id: 'cuadrado', label: 'Cuadrado' }, { id: 'rombo', label: 'Rombo' }, { id: 'octogono', label: 'Octógono' }, { id: 'olas', label: 'Con puntas' }] as const;
export const FIELDS = [{ id: 'liso', label: 'Liso' }, { id: 'mitades', label: 'Mitades' }, { id: 'bastones', label: 'Bastones' }, { id: 'aros', label: 'Aros' }, { id: 'banda', label: 'Banda' }, { id: 'cuartos', label: 'Cuartos' }, { id: 'faja', label: 'Faja' }] as const;
export const SYMBOLS = [
    { id: 'sigla', label: 'Iniciales' }, { id: 'pelota', label: 'Pelota' }, { id: 'palos', label: 'Palos' }, { id: 'huella', label: 'Huella' }, { id: 'toro', label: 'Toro' }, { id: 'ave', label: 'Ave' }, { id: 'rayo', label: 'Rayo' },
    { id: 'torre', label: 'Torre' }, { id: 'ancla', label: 'Ancla' }, { id: 'cruz', label: 'Cruz' }, { id: 'herradura', label: 'Herradura' }, { id: 'estrella', label: 'Estrella' }, { id: 'corona', label: 'Corona' }, { id: 'sol', label: 'Sol' },
    { id: 'picos', label: 'Montañas' }, { id: 'sierras', label: 'Sierras' }, { id: 'olas', label: 'Olas' }, { id: 'arbol', label: 'Árbol' }, { id: 'hoja', label: 'Hoja' }, { id: 'trigo', label: 'Trigo' }, { id: 'uvas', label: 'Uvas' }, { id: 'cardon', label: 'Cardón' }, { id: 'faro', label: 'Faro' }, { id: 'rosa', label: 'Rosa de los vientos' },
] as const;
export const TOPS = [{ id: 'nada', label: 'Nada' }, { id: 'sigla', label: 'Iniciales' }, { id: 'estrellas', label: 'Estrellas' }] as const;
export const TONES = [{ id: 'camiseta', label: 'Camiseta' }, { id: 'invertido', label: 'Invertidos' }, { id: 'oscuro', label: 'Oscuros' }, { id: 'dorado', label: 'Dorados' }] as const;
type Id<T extends readonly { id: string }[]> = T[number]['id'];
export type BadgeShape = Id<typeof SHAPES>; export type Field = Id<typeof FIELDS>; export type Symbol = Id<typeof SYMBOLS>; export type Top = Id<typeof TOPS>; export type Tone = Id<typeof TONES>;
export interface Badge { shape: BadgeShape; field: Field; symbol: Symbol; top: Top; tone: Tone; /** Las iniciales, si no salen del nombre. */ text?: string; /** Una imagen subida: vive solo en ese dispositivo. Donde no está, se dibuja lo demás. */ img?: string }
/** Lo que se dibuja: el escudo con los colores resueltos. */
export interface Drawn extends Badge { text: string; /** Fondo, segundo color, borde, y tinta sobre el fondo. */ a: string; b: string; edge: string; ink: string; key: string }

/* ---------- colores ---------- */
const DARK = '#14203a', LIGHT = '#ffffff', GOLD = '#d9a93a';
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) || 0);
const lum = (h: string) => { const [r, g, b] = rgb(h).map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
/** Contraste entre dos colores, de 1 a 21. */
export const ratio = (x: string, y: string) => { const [p, q] = [lum(x), lum(y)].sort((m, n) => n - m); return (p + 0.05) / (q + 0.05); };
/** El primero que se lee sobre el fondo; si ninguno, blanco o azul oscuro. */
export const readable = (bg: string, ...from: string[]) => from.find((c) => ratio(bg, c) >= 4.2) ?? (ratio(bg, LIGHT) >= ratio(bg, DARK) ? LIGHT : DARK);
const apart = (x: string, y: string) => { const p = rgb(x), q = rgb(y); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) > 90; };

/* ---------- iniciales ---------- */
const DULL = /^(de|del|la|las|los|el|y|e|the|of|and|club|rugby|hockey|rc|r\.?c\.?|xv|a|b|c|d)$/i;
/** Hasta tres letras: las iniciales de lo que distingue al club, o el comienzo si es una sola palabra. */
export function initials(name: string): string {
    const words = name.replace(/["“”'’.()&]/g, ' ').split(/[\s-]+/).filter(Boolean), own = words.filter((w) => !DULL.test(w)), use = own.length ? own : words;
    if (!use.length) return '?';
    // "SIC" o "CASI" ya son la sigla.
    if (use.length === 1 || /^\p{Lu}{2,4}$/u.test(use[0])) return use[0].slice(0, /^\p{Lu}{2,4}$/u.test(use[0]) ? 4 : 3).toUpperCase();
    return use.slice(0, 3).map((w) => w[0]).join('').toUpperCase();
}

/* ---------- el de cada club ---------- */
/** Si el nombre dice algo, el símbolo lo cuenta. Gana el primero. */
const HINTS: [RegExp, Symbol][] = [
    [/toro|bulls?\b|novillo/i, 'toro'], [/puma|tigre|tiger|lions?\b|le[oó]n|panther|jaguar|dogos|lobo|zorro|\bbears?\b|gat[oa]|yaguaret/i, 'huella'], [/[aá]guila|eagle|hawk|falcon|halc[oó]n|tero|cuervo|c[oó]ndor|osprey|gallo|hornero|benteveo|[ñn]and[uú]|cardenal/i, 'ave'],
    [/hurricane|storm|rayo|rel[aá]mpago|thunder/i, 'rayo'], [/naval|mar[ií]tim|puerto|n[aá]utic|rowing|regatas|yacht|ancla/i, 'ancla'], [/faro|mar del plata/i, 'faro'], [/jockey|h[ií]pic|polo|gaucho|baguales/i, 'herradura'], [/castillo|torre|fort[ií]n|castle|tower|saracens|stade/i, 'torre'],
    [/\bsan\b|\bsanta\b|\bsanto\b|saint|sagrad|marista|christ|crusader|cristo|don bosco/i, 'cruz'], [/tala|olmos|roble|ceibo|tilo|pinar|monte\b|bosque|palermo|jard[ií]n|oak/i, 'arbol'], [/royal|king|\breal\b|queen/i, 'corona'], [/estrella|star\b/i, 'estrella'],
    [/andes|andin|cerro|cumbre|monta[ñn]|cordillera|bariloche|highland/i, 'picos'], [/sierras?|c[oó]rdoba/i, 'sierras'], [/\bmar\b|costa|\br[ií]o\b|lago|laguna|paran[aá]|delta|river/i, 'olas'], [/mendoza|vi[ñn]a/i, 'uvas'], [/campo|trigo|agr[ao]|pampa/i, 'trigo'], [/tucum[aá]n|salta|jujuy|cachi/i, 'cardon'], [/\bsol\b/i, 'sol'],
];
const FROM_KIT: Record<Kit['pattern'], Field[]> = { liso: ['liso', 'liso', 'faja', 'mitades'], aros: ['aros'], bastones: ['bastones'], banda: ['banda'], mitades: ['mitades'], franjas: ['aros'], cuartos: ['cuartos'], finos: ['aros'], pecho: ['faja'], canesu: ['liso', 'faja'], mangas: ['liso', 'mitades'], degrade: ['liso', 'mitades'], tres: ['aros'], tresb: ['bastones'] };
/** El escudo que le toca a un club por su nombre y su camiseta. Con `n`, otra propuesta. */
export function suggest(name: string, kit: Kit, n = 0): Badge {
    // El equipo B lleva el escudo del club.
    const base = name.replace(/\s+["“]?[A-D]["”]?$/, ''), rng = createRng(hashSeed(`escudo:${base}:${n}`)), hint = HINTS.find(([re]) => re.test(base))?.[1];
    const symbol = hint && n % 3 === 0 ? hint : rng.chance(n ? 0.25 : 0.6) ? 'sigla' : rng.pick(n ? SYMBOLS.slice(1).map((q) => q.id) : ['pelota', 'estrella'] as Symbol[]);
    const field = rng.pick<Field>(n % 2 ? FIELDS.map((q) => q.id) : FROM_KIT[kit.pattern] ?? ['liso']), shape = rng.pick(['clasico', 'clasico', 'recto', 'punta', 'redondo', 'hexagono', 'banderin'] as BadgeShape[]);
    return { shape, field, symbol, top: symbol === 'sigla' ? (rng.chance(0.3) ? 'estrellas' : 'nada') : rng.chance(0.6) ? 'sigla' : 'nada', tone: n ? rng.pick(TONES).id : 'camiseta' };
}
const pick = <T extends string>(l: readonly { id: T }[], v: unknown, or: T): T => l.find((q) => q.id === v)?.id ?? or;
const hex = (v: string, or: string) => (/^#[0-9a-f]{6}$/i.test(v) ? v : or);
/* ---------- los logos del pack ---------- */
/** Con esto empieza el nombre de una imagen del pack: así no se confunde con un escudo subido. */
export const LOGO = 'pack:';
const LOGOS = new Map<string, string>(), sello = (name: string, k: Kit) => [name, k.a, k.b, k.shorts, k.pattern].join('|');
/**
 * Qué logo lleva cada equipo. El escudo se pide con el nombre y la camiseta, así que se anota por eso; y por el nombre solo,
 * para la camiseta alternativa. Si dos equipos coinciden y no llevan el mismo logo, ninguno: es peor mostrar el de otro.
 * Uno que ya no juega y no tiene logo propio no cuenta: si se llama igual que un club de hoy, no le saca el suyo.
 */
export function vincularLogos(clubs: readonly { id: string; name: string; kit: Kit; group: string }[], equipos: Readonly<Record<string, string>> | undefined) {
    LOGOS.clear(); if (!equipos) return;
    const seen = new Map<string, Set<string>>();
    for (const c of clubs) if (c.group !== 'sel' && (equipos[c.id] || !yaNoJuega(c.id))) for (const key of [c.name, sello(c.name, c.kit)]) { const q = seen.get(key) ?? new Set(); q.add(equipos[c.id] ?? ''); seen.set(key, q); }
    for (const [key, q] of seen) { const [one] = q; if (q.size === 1 && one) LOGOS.set(key, one); }
}
/** El escudo listo para dibujar. Lo que venga roto de una partida guardada se reemplaza por lo que le toca. */
export function badgeOf(name: string, kit: Kit): Drawn {
    const own = suggest(name, kit), q = kit.badge ?? own, tone = pick(TONES, q.tone, 'camiseta');
    let a = hex(kit.a, DARK), b = hex(kit.b, LIGHT);
    // Una camiseta de un solo color: el segundo es el que mejor se le despega.
    if (!apart(a, b)) b = apart(a, hex(kit.shorts, a)) ? hex(kit.shorts, a) : readable(a);
    if (tone === 'invertido') [a, b] = [b, a];
    const edge = tone === 'dorado' ? (apart(a, GOLD) ? GOLD : DARK) : tone === 'oscuro' ? (lum(a) < 0.03 ? LIGHT : DARK) : apart(a, b) ? b : readable(a);
    const symbol = pick(SYMBOLS, q.symbol, own.symbol), text = (typeof q.text === 'string' && q.text.trim() ? q.text.trim().slice(0, 4) : initials(name)).toUpperCase();
    // El que armó alguien a mano manda sobre el del pack.
    const img = kit.badge ? (typeof q.img === 'string' ? q.img : '') : LOGOS.get(sello(name, kit)) ?? LOGOS.get(name);
    const d = { shape: pick(SHAPES, q.shape, own.shape), field: pick(FIELDS, q.field, own.field), symbol, top: symbol === 'sigla' && q.top === 'sigla' ? 'nada' as const : pick(TOPS, q.top, 'nada'), tone, text, a, b, edge, ink: readable(a, b), ...(img ? { img } : {}) };
    return { ...d, key: Object.values(d).join('|') };
}
/** El escudo que arma el juego con los colores, aunque haya una imagen cargada: es el que sale del dispositivo. */
export const sinImagen = (name: string, kit: Kit): Drawn => ({ ...badgeOf(name, kit), img: undefined });
