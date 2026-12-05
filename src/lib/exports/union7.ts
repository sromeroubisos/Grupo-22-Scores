// Diseño propio del Seven de la Unión (Unión Cordobesa de Rugby): bordó profundo
// con pinceladas rojas rasgadas, rombos oscuros, rayado vertical y grano; serif
// dorada de alto contraste para la palabra protagonista, repetida arriba (se
// desvanece hacia arriba) y espejada abajo (se desvanece hacia abajo). Rótulos en
// serif clara con la "v" en itálica: "LA CARLOTA v SANTA ROSA".
//
// Cubre las mismas cinco plantillas que el Seven de la Pava: partido, horarios del
// día, tabla, cuadro de playoff y campeón. El desvío vive en ExportImage (por id de
// torneo, antes de las familias).

import {
    ensureOlivos7Fonts,
    readBracketMatch,
    type BracketMatch,
    type O7BracketData,
    type O7ChampionData,
    type O7DailyData,
    type O7MatchData,
    type O7StandingsData,
} from './olivos7';

export const UNION7_TEMPLATES = ['matchStats', 'dailyMatches', 'standings', 'playoffBracket', 'champion'] as const;
export type Union7Template = (typeof UNION7_TEMPLATES)[number];

export function isUnion7Template(template: string): template is Union7Template {
    return (UNION7_TEMPLATES as readonly string[]).includes(template);
}

// "standings" también lo usan el palmarés, la ladder y el póster de ranking (`data.variant`).
export function union7Covers(template: string, data: unknown): template is Union7Template {
    if (!isUnion7Template(template)) return false;
    if (template !== 'standings') return true;
    return !(data as { variant?: string | null } | null)?.variant;
}

// Ids de la base (tournaments.id) y slugs de las dos ramas.
const UNION7_TOURNAMENTS = new Set([
    'dff4228c-4eb2-4806-9e6a-40245fcfb60e',
    '2ef44bea-8ea6-477d-b3b9-a647c84e1ccf',
    'seven-de-la-union-2026',
    'seven-de-la-union-2026-femenino',
]);

export function isUnion7Tournament(tournamentId: string | number | null | undefined): boolean {
    if (tournamentId == null) return false;
    return UNION7_TOURNAMENTS.has(String(tournamentId).trim().toLowerCase());
}

export type Union7DrawOptions = {
    loadImage: (url: string) => Promise<HTMLImageElement | null>;
};

type Ctx = CanvasRenderingContext2D;

// ---------------------------------------------------------------------------
// Paleta y tipografías

const BG_DEEP = '#1c0406';
const BG_MID = '#40080c';
const GOLD = '#d4a96a';
const GOLD_HI = '#efcb93';
const GOLD_DEEP = '#a67a45';
const CREAM = '#f4ebdf';
const MUTED = '#c9a9a0';
const TOURNAMENT_LOGO = 'https://vxsolicapdcpemfsahbk.supabase.co/storage/v1/object/public/tournaments/logos/55f28144-3d92-484b-a57d-646e06740808-1787176338921.png';
const DISPLAY = "'Gloock', 'Abril Fatface', 'Didot', 'Bodoni MT', serif";
const SERIF = "'Playfair Display', 'Didot', 'Georgia', serif";
const KICKER = 'SEVEN DE LA UNIÓN';
/** Marca para `text()`: pintar con el degradado dorado. */
const GOLD_FILL = 'gold-fill';

let fontsReady: Promise<void> | null = null;

function ensureUnionFonts(): Promise<void> {
    if (fontsReady) return fontsReady;
    fontsReady = (async () => {
        await ensureOlivos7Fonts();
        if (typeof document === 'undefined') return;
        const id = 'union7-export-fonts';
        if (!document.getElementById(id)) {
            const link = document.createElement('link');
            link.id = id;
            link.rel = 'stylesheet';
            link.href = 'https://fonts.googleapis.com/css2?family=Gloock&family=Playfair+Display:ital,wght@0,500;0,600;0,700;0,800;1,600;1,700&display=block';
            const loaded = new Promise<void>((resolve) => {
                link.onload = () => resolve();
                link.onerror = () => resolve();
                window.setTimeout(resolve, 4000);
            });
            document.head.appendChild(link);
            await loaded;
        }
        await Promise.all([
            `40px ${DISPLAY}`, `500 40px ${SERIF}`, `600 40px ${SERIF}`, `700 40px ${SERIF}`, `800 40px ${SERIF}`,
            `italic 600 40px ${SERIF}`, `italic 700 40px ${SERIF}`,
        ].map((face) => document.fonts.load(face).catch(() => undefined)));
    })();
    return fontsReady;
}

// ---------------------------------------------------------------------------
// Utilidades de dibujo

function isStory(canvas: HTMLCanvasElement) {
    return canvas.height > 1500;
}

function upper(value: string | undefined | null) {
    return String(value || '').trim().toUpperCase();
}

/** `Club La Tablada Femenino 7s` → "LA TABLADA": sin "Club", sin la rama ni el sufijo 7s. */
function club(value: string | undefined | null) {
    return upper(
        String(value || '')
            .replace(/\s+7s\b/i, '')
            .replace(/\s+femenino\b/i, '')
            .replace(/^club\s+/i, '')
            .replace(/["“”]/g, '')
            .replace(/\s+/g, ' '),
    );
}

/** Nombres cortos para la tabla: en una columna angosta el nombre largo se achica hasta perderse. */
const SHORT_NAMES: Record<string, string> = {
    'UNIVERSIDAD NACIONAL DE CÓRDOBA': 'UNC',
    'UNIVERSITARIO DE CÓRDOBA': 'UNIVERSITARIO',
    'CÓRDOBA ATHLETIC': 'ATHLETIC',
    'VILLA GENERAL BELGRANO': 'GRAL. BELGRANO',
    'SAN MARTÍN V. MARÍA': 'SAN MARTÍN VM',
};

function shortClub(value: string | undefined | null) {
    const name = club(value)
        .replace(/\s+RUGBY\s+CLUB$/, '')
        .replace(/\s+R\.?\s?C\.?(?=\s*\(|$)/, '')
        .replace(/\s+CLUB$/, '')
        .replace(/^C\.\s?S\.\s+/, '')
        .replace(/^JOCKEY CLUB\s+/, 'JOCKEY ')
        .replace(/RÍO CUARTO/, 'RÍO IV')
        .replace(/RÍO TERCERO/, 'RÍO III')
        .replace(/DE VILLA MARÍA/, 'V. MARÍA')
        .replace(/\s+/g, ' ')
        .trim();
    return SHORT_NAMES[name] ?? name;
}

function spacedWidth(ctx: Ctx, value: string, spacing: number) {
    if (!spacing) return ctx.measureText(value).width;
    let w = 0;
    for (const ch of value) w += ctx.measureText(ch).width + spacing;
    return w - spacing;
}

function measure(ctx: Ctx, value: string, font: string, spacing = 0) {
    ctx.font = font;
    return spacedWidth(ctx, value, spacing);
}

/**
 * Texto centrado en `cy` por el dibujo real de las mayúsculas. Si pasa de
 * `maxWidth` se angosta (no se achica). Devuelve el ancho dibujado.
 */
function text(
    ctx: Ctx, value: string, x: number, cy: number, font: string, color: string,
    align: 'left' | 'center' | 'right' = 'left', spacing = 0, maxWidth = 0,
): number {
    ctx.font = font;
    ctx.textBaseline = 'alphabetic';
    const m = ctx.measureText('H');
    const y = cy + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
    const w = spacedWidth(ctx, value, spacing);
    const scale = maxWidth > 0 && w > maxWidth ? maxWidth / w : 1;
    const left = align === 'center' ? x - (w * scale) / 2 : align === 'right' ? x - w * scale : x;
    ctx.save();
    ctx.translate(left, y);
    ctx.scale(scale, 1);
    // El degradado se arma DESPUÉS de mover el origen: se interpreta en las coordenadas
    // vigentes al pintar, así que va de la altura de mayúscula (arriba) a la base (0).
    ctx.fillStyle = color === GOLD_FILL ? goldGradient(ctx, -m.actualBoundingBoxAscent, 0) : color;
    ctx.textAlign = 'left';
    if (!spacing) {
        ctx.fillText(value, 0, 0);
    } else {
        let cx = 0;
        for (const ch of value) {
            ctx.fillText(ch, cx, 0);
            cx += ctx.measureText(ch).width + spacing;
        }
    }
    ctx.restore();
    return w * scale;
}

/** Nombre que primero se achica (hasta 62 %) y recién después se angosta. */
function fitName(ctx: Ctx, value: string, x: number, cy: number, weight: number, nominal: number, color: string, align: 'left' | 'center' | 'right', maxW: number, spacing = 1.5) {
    const w = measure(ctx, value, `${weight} ${nominal}px ${SERIF}`, spacing);
    const size = Math.round(Math.max(nominal * 0.62, Math.min(nominal, (nominal * maxW) / Math.max(1, w))));
    return text(ctx, value, x, cy, `${weight} ${size}px ${SERIF}`, color, align, spacing, maxW);
}

/** Un solo tamaño para todos los nombres de una lista: el que entra para el más largo. */
function sharedNameSize(ctx: Ctx, names: string[], weight: number, nominal: number, maxW: number, spacing = 1) {
    let size = nominal;
    for (const n of names) {
        const w = measure(ctx, n, `${weight} ${nominal}px ${SERIF}`, spacing);
        if (w > maxW) size = Math.min(size, (nominal * maxW) / w);
    }
    return Math.round(Math.max(nominal * 0.62, size));
}

function containImage(ctx: Ctx, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
    const r = Math.min(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * r;
    const dh = img.naturalHeight * r;
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

function initials(name: string) {
    return club(name).split(/\s+/).filter(Boolean).map((p) => p[0]).join('').slice(0, 3);
}

/** Escudo suelto con sombra; sin escudo, las iniciales doradas en un aro fino. */
function crest(ctx: Ctx, img: HTMLImageElement | null, name: string, x: number, y: number, s: number) {
    if (img) {
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.55)';
        ctx.shadowBlur = s * 0.12;
        ctx.shadowOffsetY = s * 0.04;
        containImage(ctx, img, x, y, s, s);
        ctx.restore();
        return;
    }
    ctx.save();
    ctx.strokeStyle = GOLD_DEEP;
    ctx.lineWidth = Math.max(2, s * 0.025);
    ctx.beginPath();
    ctx.arc(x + s / 2, y + s / 2, s * 0.44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    text(ctx, initials(name) || '?', x + s / 2, y + s / 2, `${Math.round(s * 0.32)}px ${DISPLAY}`, GOLD, 'center');
}

/** Logo de G22 Scores. Va siempre el logo, nunca el nombre escrito. */
const G22_WORDMARK = '/exports/olivos7/g22-wordmark.png';

/** Firma de G22: "POTENCIADO POR" y el logo, alineados a la derecha en la línea del pie. */
async function g22Signature(ctx: Ctx, o: Union7DrawOptions, right: number, cy: number, story: boolean) {
    const img = await o.loadImage(G22_WORDMARK);
    if (!img) return;
    const h = story ? 40 : 34;
    const w = h * (img.naturalWidth / img.naturalHeight);
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 10;
    ctx.drawImage(img, right - w, cy - h / 2, w, h);
    ctx.restore();
    text(ctx, 'POTENCIADO POR', right - w - 14, cy, `italic 600 ${story ? 17 : 15}px ${SERIF}`, GOLD, 'right', 1.5);
}

async function loadAll(o: Union7DrawOptions, urls: Array<string | null | undefined>) {
    const map = new Map<string, HTMLImageElement | null>();
    await Promise.all(urls.map(async (url) => {
        if (url && !map.has(url)) map.set(url, await o.loadImage(url));
    }));
    return (url: string | null | undefined) => (url ? map.get(url) ?? null : null);
}

/** Azar sembrado: las pinceladas y el grano caen siempre igual. */
function seeded(seed: number) {
    let s = seed;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function goldGradient(ctx: Ctx, top: number, bottom: number) {
    const g = ctx.createLinearGradient(0, top, 0, bottom);
    g.addColorStop(0, GOLD_HI);
    g.addColorStop(0.55, GOLD);
    g.addColorStop(1, GOLD_DEEP);
    return g;
}

// ---------------------------------------------------------------------------
// Fondo: bordó, pinceladas rasgadas, rombos oscuros, rayado vertical y grano

/** Una pincelada: un trazo largo con los bordes rasgados y un par de cerdas sueltas. */
function brush(ctx: Ctx, rnd: () => number, x: number, y: number, angle: number, len: number, width: number, color: string) {
    const steps = 14;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const nx = -sin, ny = cos;
    const top: Array<[number, number]> = [];
    const bottom: Array<[number, number]> = [];
    for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        // El trazo afina en las puntas.
        const taper = Math.sin(Math.PI * Math.min(1, t * 1.15)) * 0.8 + 0.2;
        const half = (width / 2) * taper;
        const px = x + cos * len * t;
        const py = y + sin * len * t;
        top.push([px + nx * (half + (rnd() - 0.5) * width * 0.55), py + ny * (half + (rnd() - 0.5) * width * 0.55)]);
        bottom.push([px - nx * (half + (rnd() - 0.5) * width * 0.55), py - ny * (half + (rnd() - 0.5) * width * 0.55)]);
    }
    ctx.fillStyle = color;
    ctx.beginPath();
    top.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    for (let i = bottom.length - 1; i >= 0; i--) ctx.lineTo(bottom[i][0], bottom[i][1]);
    ctx.closePath();
    ctx.fill();
    // Cerdas: rayas finas que se escapan del trazo.
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.2, width * 0.06);
    for (let k = 0; k < 3; k++) {
        const t0 = rnd() * 0.6;
        const off = (rnd() - 0.5) * width * 1.6;
        ctx.beginPath();
        ctx.moveTo(x + cos * len * t0 + nx * off, y + sin * len * t0 + ny * off);
        ctx.lineTo(x + cos * len * (t0 + 0.2 + rnd() * 0.4) + nx * off, y + sin * len * (t0 + 0.2 + rnd() * 0.4) + ny * off);
        ctx.stroke();
    }
}

/** Rayón en zigzag, como los arañazos del fondo de referencia. */
function scratch(ctx: Ctx, rnd: () => number, x: number, y: number, len: number, color: string) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2 + rnd() * 2.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    let cx = x, cy = y;
    const segs = 4 + Math.floor(rnd() * 3);
    for (let i = 0; i < segs; i++) {
        cx += (len / segs) * (0.7 + rnd() * 0.6);
        cy += (i % 2 ? -1 : 1) * len * (0.08 + rnd() * 0.12);
        ctx.lineTo(cx, cy);
    }
    ctx.stroke();
}

function diamond(ctx: Ctx, cx: number, cy: number, w: number, h: number) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - h / 2);
    ctx.lineTo(cx + w / 2, cy);
    ctx.lineTo(cx, cy + h / 2);
    ctx.lineTo(cx - w / 2, cy);
    ctx.closePath();
}

function grain(ctx: Ctx, W: number, H: number) {
    const tile = document.createElement('canvas');
    tile.width = 256;
    tile.height = 256;
    const g = tile.getContext('2d');
    if (!g) return;
    const img = g.createImageData(256, 256);
    const rnd = seeded(11);
    for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.floor(rnd() * 255);
        img.data[i] = v;
        img.data[i + 1] = v;
        img.data[i + 2] = v;
        img.data[i + 3] = Math.floor(rnd() * 30);
    }
    g.putImageData(img, 0, 0);
    const pattern = ctx.createPattern(tile, 'repeat');
    if (!pattern) return;
    ctx.save();
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
}

function background(ctx: Ctx, W: number, H: number, focusY: number) {
    const base = ctx.createLinearGradient(0, 0, 0, H);
    base.addColorStop(0, BG_DEEP);
    base.addColorStop(0.45, BG_MID);
    base.addColorStop(1, BG_DEEP);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);

    const rnd = seeded(97);
    // Pinceladas: primero las oscuras (profundidad), después las rojas encima.
    for (let i = 0; i < 26; i++) {
        brush(ctx, rnd, rnd() * W * 1.2 - W * 0.1, rnd() * H, -0.5 + rnd() * 0.25, W * (0.25 + rnd() * 0.45), W * (0.04 + rnd() * 0.07), `rgba(14, 1, 3, ${0.35 + rnd() * 0.35})`);
    }
    for (let i = 0; i < 46; i++) {
        const deep = rnd() > 0.55;
        const color = deep ? `rgba(122, 10, 18, ${0.5 + rnd() * 0.35})` : `rgba(196, 22, 30, ${0.45 + rnd() * 0.4})`;
        brush(ctx, rnd, rnd() * W * 1.2 - W * 0.1, rnd() * H, -0.55 + rnd() * 0.3, W * (0.12 + rnd() * 0.3), W * (0.012 + rnd() * 0.035), color);
    }
    for (let i = 0; i < 22; i++) {
        scratch(ctx, rnd, rnd() * W, rnd() * H, W * (0.05 + rnd() * 0.08), `rgba(210, 34, 40, ${0.45 + rnd() * 0.4})`);
    }

    // Rombos oscuros detrás de la palabra protagonista.
    ctx.save();
    ctx.fillStyle = 'rgba(12, 1, 3, 0.5)';
    diamond(ctx, W / 2, focusY, W * 1.05, H * 0.95);
    ctx.fill();
    ctx.fillStyle = 'rgba(70, 6, 10, 0.35)';
    diamond(ctx, W / 2, focusY, W * 0.7, H * 0.62);
    ctx.fill();
    ctx.restore();

    // Rayado vertical: más marcado en el centro, como la trama de la referencia.
    ctx.save();
    const mask = ctx.createLinearGradient(0, 0, W, 0);
    mask.addColorStop(0, 'rgba(0,0,0,0.05)');
    mask.addColorStop(0.5, 'rgba(0,0,0,0.22)');
    mask.addColorStop(1, 'rgba(0,0,0,0.05)');
    ctx.fillStyle = mask;
    for (let x = 0; x < W; x += 6) ctx.fillRect(x, 0, 2, H);
    ctx.restore();

    grain(ctx, W, H);

    // Viñeta.
    const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.8);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,0.6)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, W, H);
}

// ---------------------------------------------------------------------------
// La palabra protagonista con sus dos ecos

/**
 * Dibuja `word` dorada centrada en `cy`, con un eco arriba que se desvanece hacia
 * arriba y otro espejado abajo que se desvanece hacia abajo. Devuelve la altura
 * de mayúscula usada (para acomodar lo que sigue).
 */
type EchoOptions = {
    /** Eco de arriba (el que asoma por encima y se apaga hacia arriba). */
    top?: boolean;
    /** Qué parte de la altura de mayúscula se ve del reflejo de abajo (0-1). */
    reflect?: number;
    /** Opacidad con la que arranca el reflejo. */
    reflectAlpha?: number;
};

function echoWord(ctx: Ctx, word: string, cx: number, cy: number, size: number, maxW: number, opts: EchoOptions = {}): number {
    const { top = true, reflect = 0.6, reflectAlpha = 0.6 } = opts;
    const font = `${size}px ${DISPLAY}`;
    ctx.font = font;
    ctx.textBaseline = 'alphabetic';
    const m = ctx.measureText('H');
    const cap = m.actualBoundingBoxAscent;
    const w = ctx.measureText(word).width;
    const sx = w > maxW ? maxW / w : 1;
    const base = cy + cap / 2;

    const draw = (y: number, fill: CanvasGradient) => {
        ctx.save();
        ctx.translate(cx, y);
        ctx.scale(sx, 1);
        ctx.font = font;
        ctx.textAlign = 'center';
        ctx.fillStyle = fill;
        ctx.fillText(word, 0, 0);
        ctx.restore();
    };

    if (top) {
        // Eco de arriba: asoma por encima del principal y se apaga hacia arriba.
        const upBase = base - cap * 0.42;
        // Coordenadas locales: el origen queda en la base del eco.
        const up = ctx.createLinearGradient(0, -cap, 0, -cap * 0.58);
        up.addColorStop(0, 'rgba(212, 169, 106, 0)');
        up.addColorStop(1, 'rgba(212, 169, 106, 0.62)');
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, ctx.canvas.width, base - cap - cap * 0.03);
        ctx.clip();
        draw(upBase, up);
        ctx.restore();
    }

    if (reflect > 0) {
        // Eco de abajo, espejado: arranca bajo el principal y se apaga hacia abajo.
        const axis = base - cap * (1 - reflect);
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, base + cap * 0.03, ctx.canvas.width, ctx.canvas.height);
        ctx.clip();
        ctx.translate(0, axis);
        ctx.scale(1, -1);
        const down = ctx.createLinearGradient(0, -cap * (1 - reflect), 0, -cap);
        down.addColorStop(0, `rgba(212, 169, 106, ${reflectAlpha})`);
        down.addColorStop(1, 'rgba(212, 169, 106, 0)');
        ctx.translate(cx, 0);
        ctx.scale(sx, 1);
        ctx.font = font;
        ctx.textAlign = 'center';
        ctx.fillStyle = down;
        ctx.fillText(word, 0, 0);
        ctx.restore();
    }

    // El principal, con una sombra corta para despegarlo del fondo.
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = size * 0.06;
    ctx.shadowOffsetY = size * 0.02;
    draw(base, goldGradient(ctx, -cap, 0));
    ctx.restore();
    return cap;
}

/** "LA CARLOTA v SANTA ROSA": los nombres en serif clara y la "v" en itálica. */
function versusLine(ctx: Ctx, left: string, right: string, cx: number, cy: number, size: number, maxW: number, color = CREAM) {
    const nameFont = (s: number) => `700 ${s}px ${SERIF}`;
    const vFont = (s: number) => `italic 600 ${s}px ${SERIF}`;
    const width = (s: number) => measure(ctx, left, nameFont(s), s * 0.06) + measure(ctx, ' v ', vFont(s)) + measure(ctx, right, nameFont(s), s * 0.06);
    let s = size;
    while (s > size * 0.6 && width(s) > maxW) s -= 1;
    const full = width(s);
    const squeeze = full > maxW ? maxW / full : 1;
    let x = cx - (full * squeeze) / 2;
    x += text(ctx, left, x, cy, nameFont(s), color, 'left', s * 0.06, measure(ctx, left, nameFont(s), s * 0.06) * squeeze);
    x += text(ctx, ' v ', x, cy, vFont(s), GOLD, 'left', 0, measure(ctx, ' v ', vFont(s)) * squeeze);
    text(ctx, right, x, cy, nameFont(s), color, 'left', s * 0.06, measure(ctx, right, nameFont(s), s * 0.06) * squeeze);
}

/** Rótulo con aire y dos rayitas doradas a los costados: — GRUPO A — */
function kicker(ctx: Ctx, label: string, cx: number, cy: number, size: number, maxW: number) {
    const w = text(ctx, upper(label), cx, cy, `600 ${size}px ${SERIF}`, MUTED, 'center', size * 0.28, maxW - size * 5);
    ctx.fillStyle = GOLD_DEEP;
    const dash = size * 1.6;
    ctx.fillRect(cx - w / 2 - size * 0.8 - dash, cy - 1, dash, 2);
    ctx.fillRect(cx + w / 2 + size * 0.8, cy - 1, dash, 2);
}

/** Raya dorada fina que se apaga en las puntas. */
function rule(ctx: Ctx, x0: number, x1: number, y: number, alpha = 0.55) {
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, 'rgba(212,169,106,0)');
    g.addColorStop(0.5, `rgba(212,169,106,${alpha})`);
    g.addColorStop(1, 'rgba(212,169,106,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x0, y, x1 - x0, 1.5);
}

/** La hora sola: el horario del día a veces trae la fecha pegada ("20:00 27/11"). */
function hourOf(raw: string | undefined | null): string {
    const m = String(raw || '').match(/\d{1,2}:\d{2}/);
    return m ? m[0] : String(raw || '').trim();
}

type Frame = { W: number; H: number; L: number; R: number; story: boolean; top: number; bottom: number };

/**
 * Fondo, logo del torneo y rótulo arriba, firma abajo. `focus` es la altura (0-1)
 * donde caen los rombos, que acompañan a la palabra protagonista.
 */
async function frame(ctx: Ctx, canvas: HTMLCanvasElement, o: Union7DrawOptions, head: { kicker: string; focus?: number }): Promise<Frame> {
    const W = canvas.width, H = canvas.height;
    const story = isStory(canvas);
    const L = 70, R = W - 70;
    background(ctx, W, H, H * (head.focus ?? 0.5));

    const logo = await o.loadImage(TOURNAMENT_LOGO);
    const logoS = story ? 132 : 104;
    const logoY = story ? 110 : 56;
    if (logo) {
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.5)';
        ctx.shadowBlur = 18;
        containImage(ctx, logo, W / 2 - logoS / 2, logoY, logoS, logoS);
        ctx.restore();
    }
    const kickerY = logoY + (logo ? logoS : 0) + (story ? 44 : 34);
    kicker(ctx, head.kicker, W / 2, kickerY, story ? 24 : 21, R - L);

    // Firma: G22 a la derecha, la unión a la izquierda, sobre una raya dorada.
    const footCy = H - (story ? 96 : 60);
    rule(ctx, L, R, footCy - (story ? 44 : 36), 0.4);
    text(ctx, 'UNIÓN CORDOBESA DE RUGBY', L, footCy, `600 ${story ? 19 : 17}px ${SERIF}`, MUTED, 'left', 3, (R - L) * 0.55);
    await g22Signature(ctx, o, R, footCy, story);

    return { W, H, L, R, story, top: kickerY + (story ? 40 : 28), bottom: footCy - (story ? 70 : 54) };
}

// ---------------------------------------------------------------------------
// Partido: el marcador (o la hora) es la palabra protagonista

async function drawMatch(ctx: Ctx, canvas: HTMLCanvasElement, data: O7MatchData, o: Union7DrawOptions) {
    const scheduled = data.status === 'scheduled' || data.homeScore == null || data.awayScore == null;
    const live = data.status === 'live';
    const story = isStory(canvas);
    const focus = story ? 0.62 : 0.62;
    const stage = upper(data.roundLabel) || upper(data.tournament) || KICKER;
    const f = await frame(ctx, canvas, o, { kicker: stage, focus });
    const { W, L, R } = f;
    const logo = await loadAll(o, [data.homeLogo, data.awayLogo]);

    // Escudos con la "v" entre los dos.
    const s = story ? 250 : 190;
    const crestCy = f.top + (story ? 90 : 40) + s / 2;
    const gap = story ? 150 : 120;
    const home = data.homeScore ?? 0, away = data.awayScore ?? 0;
    const winner = scheduled || home === away ? -1 : home > away ? 0 : 1;
    ctx.globalAlpha = winner === 1 ? 0.6 : 1;
    crest(ctx, logo(data.homeLogo), data.homeTeam, W / 2 - gap / 2 - s, crestCy - s / 2, s);
    ctx.globalAlpha = winner === 0 ? 0.6 : 1;
    crest(ctx, logo(data.awayLogo), data.awayTeam, W / 2 + gap / 2, crestCy - s / 2, s);
    ctx.globalAlpha = 1;
    text(ctx, 'v', W / 2, crestCy, `italic 600 ${story ? 84 : 68}px ${SERIF}`, GOLD, 'center');

    const namesCy = crestCy + s / 2 + (story ? 70 : 52);
    versusLine(ctx, club(data.homeTeam), club(data.awayTeam), W / 2, namesCy, story ? 46 : 38, R - L);

    // La palabra protagonista: el marcador, o la hora si todavía no se jugó. Grande, sin eco
    // arriba y con un reflejo largo abajo. El bloque (número + reflejo + estado) se centra en
    // el espacio que queda entre los nombres y el pie.
    const hero = scheduled ? (hourOf(data.time) || 'A CONFIRMAR') : `${home}–${away}`;
    const heroSize = (story ? 440 : 370) * (/\d/.test(hero) ? 1 : 0.5);
    ctx.font = `${heroSize}px ${DISPLAY}`;
    const capH = ctx.measureText('H').actualBoundingBoxAscent;
    const reflect = 0.65;
    const stateGap = story ? 70 : 44;
    const dateGap = story ? 58 : 46;
    const blockH = capH + capH * reflect + stateGap + dateGap;
    const areaTop = namesCy + (story ? 60 : 40);
    const heroTop = areaTop + Math.max(0, (f.bottom + 20 - areaTop - blockH) / 2);
    const heroCy = heroTop + capH / 2;
    const cap = echoWord(ctx, hero, W / 2, heroCy, heroSize, R - L, { top: false, reflect, reflectAlpha: 0.66 });

    // Debajo, como el nombre y el minuto de la referencia: el estado y la fecha.
    const state = scheduled ? 'HORA DEL PARTIDO' : live ? 'EN JUEGO' : 'FINAL DEL PARTIDO';
    const when = [data.date, data.venue].filter((v) => v && !/por definir|a confirmar/i.test(v)).join(' · ');
    const lineCy = heroCy + cap / 2 + cap * reflect + stateGap;
    text(ctx, state, W / 2, lineCy, `700 ${story ? 50 : 42}px ${SERIF}`, CREAM, 'center', story ? 4 : 3, R - L);
    if (when) text(ctx, upper(when), W / 2, lineCy + dateGap, `600 ${story ? 24 : 20}px ${SERIF}`, MUTED, 'center', 3, R - L);
}

// ---------------------------------------------------------------------------
// Partido, versión degradé: "FINAL" arriba, el marcador con los clubes a los costados
// y la foto (o los escudos, si no hay foto) en la mitad de abajo, fundida con el bordó.

/** Datos del partido con lo que suma la versión degradé. */
export type Union7MatchData = O7MatchData & { layout?: 'classic' | 'degrade'; backgroundImage?: string | null };

/** Dibuja la imagen cubriendo el rectángulo (recorta lo que sobra, centrada arriba). */
function coverImage(ctx: Ctx, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
    const r = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * r;
    const dh = img.naturalHeight * r;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    // En una foto de partido las caras quedan en el tercio de arriba: se ancla al 20 % para no cortarlas.
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) * 0.2, dw, dh);
    ctx.restore();
}

async function drawMatchDegrade(ctx: Ctx, canvas: HTMLCanvasElement, data: Union7MatchData, o: Union7DrawOptions) {
    const W = canvas.width, H = canvas.height;
    const story = isStory(canvas);
    const L = 70, R = W - 70;
    const scheduled = data.status === 'scheduled' || data.homeScore == null || data.awayScore == null;
    const live = data.status === 'live';
    background(ctx, W, H, H * 0.3);

    const [logo, photo] = await Promise.all([
        o.loadImage(TOURNAMENT_LOGO),
        data.backgroundImage ? o.loadImage(data.backgroundImage) : Promise.resolve(null),
    ]);
    const crests = await loadAll(o, [data.homeLogo, data.awayLogo]);

    // Mitad de abajo: la foto, o los dos escudos grandes. Se dibujan en una capa aparte y se
    // les borra la parte de arriba con un degradé de transparencia: así se funden con las
    // pinceladas del fondo en vez de cortarse contra un bordó liso.
    const fadeTop = H * (story ? 0.44 : 0.46);
    const fadeEnd = H * (story ? 0.66 : 0.7);
    const layer = document.createElement('canvas');
    layer.width = W;
    layer.height = H;
    const lc = layer.getContext('2d');
    if (lc) {
        if (photo) {
            coverImage(lc, photo, 0, fadeTop, W, H - fadeTop);
            // Un velo bordó leve para que la foto entre en la paleta.
            lc.globalCompositeOperation = 'source-atop';
            lc.fillStyle = 'rgba(64, 8, 12, 0.28)';
            lc.fillRect(0, 0, W, H);
            lc.globalCompositeOperation = 'source-over';
        } else {
            const s = story ? 520 : 420;
            const cy = H * (story ? 0.72 : 0.75);
            lc.globalAlpha = 0.55;
            crest(lc, crests(data.homeLogo), data.homeTeam, W * 0.27 - s / 2, cy - s / 2, s);
            crest(lc, crests(data.awayLogo), data.awayTeam, W * 0.73 - s / 2, cy - s / 2, s);
            lc.globalAlpha = 1;
        }
        const mask = lc.createLinearGradient(0, fadeTop, 0, fadeEnd);
        mask.addColorStop(0, 'rgba(0, 0, 0, 0)');
        mask.addColorStop(0.5, 'rgba(0, 0, 0, 0.55)');
        mask.addColorStop(1, 'rgba(0, 0, 0, 1)');
        lc.globalCompositeOperation = 'destination-in';
        lc.fillStyle = mask;
        lc.fillRect(0, fadeTop, W, H - fadeTop);
        lc.clearRect(0, 0, W, fadeTop);
        lc.globalCompositeOperation = 'source-over';
        ctx.drawImage(layer, 0, 0);
    }
    // Pie oscuro para que la firma se lea sobre la foto.
    const foot = ctx.createLinearGradient(0, H - (story ? 320 : 240), 0, H);
    foot.addColorStop(0, 'rgba(10, 1, 2, 0)');
    foot.addColorStop(1, 'rgba(10, 1, 2, 0.85)');
    ctx.fillStyle = foot;
    ctx.fillRect(0, H - (story ? 320 : 240), W, story ? 320 : 240);

    // Cabecera: escudo de la unión y la instancia.
    const logoS = story ? 110 : 84;
    const logoY = story ? 100 : 44;
    if (logo) containImage(ctx, logo, W / 2 - logoS / 2, logoY, logoS, logoS);
    const kickerY = logoY + logoS + (story ? 40 : 30);
    kicker(ctx, upper(data.roundLabel) || KICKER, W / 2, kickerY, story ? 23 : 20, R - L);

    // "FINAL" como el FULLTIME de la referencia: dorado, enorme, sin ecos.
    const word = scheduled ? 'HOY' : live ? 'EN VIVO' : 'FINAL';
    const titleSize = story ? 300 : 250;
    ctx.font = `${titleSize}px ${DISPLAY}`;
    const titleCap = ctx.measureText('H').actualBoundingBoxAscent;
    const titleCy = kickerY + (story ? 60 : 44) + titleCap / 2;
    echoWord(ctx, word, W / 2, titleCy, titleSize, R - L, { top: false, reflect: 0 });

    // El marcador con los clubes a los costados (escudo chico arriba del nombre).
    const scoreSize = story ? 250 : 210;
    ctx.font = `${scoreSize}px ${DISPLAY}`;
    const scoreCap = ctx.measureText('H').actualBoundingBoxAscent;
    const scoreCy = titleCy + titleCap / 2 + (story ? 80 : 56) + scoreCap / 2;
    const score = scheduled ? (hourOf(data.time) || 'A CONFIRMAR') : `${data.homeScore} - ${data.awayScore}`;
    const scoreW = Math.min(measure(ctx, score, `${scoreSize}px ${DISPLAY}`), W * 0.5);
    echoWord(ctx, score, W / 2, scoreCy, scoreSize, W * 0.5, { top: false, reflect: 0 });

    const sideW = (W - scoreW) / 2 - 70;
    const nameSize = story ? 34 : 29;
    const cs = story ? 92 : 76;
    const sides: Array<[string, string | undefined, number]> = [
        [data.homeTeam, data.homeLogo, (L + (W / 2 - scoreW / 2 - 26)) / 2],
        [data.awayTeam, data.awayLogo, (R + (W / 2 + scoreW / 2 + 26)) / 2],
    ];
    const home = data.homeScore ?? 0, away = data.awayScore ?? 0;
    sides.forEach(([name, url, cx], i) => {
        const lost = !scheduled && home !== away && (i === 0 ? home < away : away < home);
        ctx.globalAlpha = lost ? 0.7 : 1;
        crest(ctx, crests(url), name, cx - cs / 2, scoreCy - cs - 10, cs);
        fitName(ctx, club(name), cx, scoreCy + nameSize * 0.9, 700, nameSize, CREAM, 'center', sideW, 1.5);
        ctx.globalAlpha = 1;
    });

    const footCy = H - (story ? 96 : 60);
    text(ctx, 'UNIÓN CORDOBESA DE RUGBY', L, footCy, `600 ${story ? 19 : 17}px ${SERIF}`, MUTED, 'left', 3, (R - L) * 0.55);
    await g22Signature(ctx, o, R, footCy, story);
}

// ---------------------------------------------------------------------------
// Horarios del día: palabra arriba, un partido por renglón

async function drawDaily(ctx: Ctx, canvas: HTMLCanvasElement, data: O7DailyData, o: Union7DrawOptions) {
    const matches = data.matches || [];
    const hasScore = (m: (typeof matches)[number]) => m.status !== 'scheduled' && m.homeScore != null && m.awayScore != null;
    const results = matches.some(hasScore);
    const story = isStory(canvas);
    const f = await frame(ctx, canvas, o, { kicker: data.date || data.tournament || KICKER, focus: 0.3 });
    const { W, L, R } = f;
    const logo = await loadAll(o, matches.flatMap((m) => [m.homeLogo, m.awayLogo]));

    const heroSize = story ? 190 : 150;
    const heroCy = f.top + heroSize * 0.75;
    const cap = echoWord(ctx, results ? 'RESULTADOS' : 'CRONOGRAMA', W / 2, heroCy, heroSize, R - L);
    const listTop = heroCy + cap / 2 + cap * 0.62 + (story ? 50 : 30);

    const n = Math.max(1, matches.length);
    const rowH = Math.max(40, Math.min(story ? 132 : 100, (f.bottom - listTop) / n));
    const s = Math.round(rowH * 0.6);
    const timeW = story ? 170 : 140;
    const timeSize = Math.round(Math.min(story ? 62 : 52, rowH * 0.56));
    const nameSize = Math.round(Math.min(story ? 34 : 29, rowH * 0.32));
    const left = L + timeW;
    const midX = left + (R - left) / 2;
    const y0 = listTop + Math.max(0, (f.bottom - listTop - rowH * n) / 2);
    const vMax = measure(ctx, '00–00', `${Math.round(nameSize * 1.5)}px ${DISPLAY}`) + 34;
    const shared = sharedNameSize(ctx, matches.flatMap((m) => [club(m.homeTeam), club(m.awayTeam)]), 700, nameSize, (R - left - vMax) / 2 - s - 14, 1.5);

    matches.forEach((m, i) => {
        const cy = y0 + i * rowH + rowH / 2;
        if (i > 0) rule(ctx, L, R, y0 + i * rowH, 0.32);
        const scored = hasScore(m);
        const played = scored && m.status === 'finished';
        const hour = /\d{1,2}:\d{2}/.test(String(m.time || '')) ? hourOf(m.time) : (played ? 'FIN' : m.status === 'live' ? 'VIVO' : '--:--');
        text(ctx, hour, L, cy, `${timeSize}px ${DISPLAY}`, GOLD_FILL, 'left', 0, timeW - 20);

        const mid = scored ? `${m.homeScore}–${m.awayScore}` : 'v';
        const midFont = scored ? `${Math.round(nameSize * 1.5)}px ${DISPLAY}` : `italic 600 ${Math.round(nameSize * 1.3)}px ${SERIF}`;
        const midW = measure(ctx, mid, midFont) + 34;
        text(ctx, mid, midX, cy, midFont, GOLD, 'center');
        const half = (R - left - midW) / 2;
        const nameMax = half - s - 14;
        const homeWin = played && (m.homeScore as number) > (m.awayScore as number);
        const awayWin = played && (m.awayScore as number) > (m.homeScore as number);

        crest(ctx, logo(m.homeLogo), m.homeTeam, left, cy - s / 2, s);
        ctx.globalAlpha = awayWin ? 0.55 : 1;
        text(ctx, club(m.homeTeam), midX - midW / 2, cy, `700 ${shared}px ${SERIF}`, CREAM, 'right', 1.5, nameMax);
        ctx.globalAlpha = homeWin ? 0.55 : 1;
        text(ctx, club(m.awayTeam), midX + midW / 2, cy, `700 ${shared}px ${SERIF}`, CREAM, 'left', 1.5, nameMax);
        ctx.globalAlpha = 1;
        crest(ctx, logo(m.awayLogo), m.awayTeam, R - s, cy - s / 2, s);
    });
}

// ---------------------------------------------------------------------------
// Tabla de posiciones: una zona o todas (en dos columnas si son muchas)

type StandRow = O7StandingsData['rows'][number] & { won?: number | string; lost?: number | string };

/** Recuadro de una zona: bordó oscuro translúcido con un filo dorado. */
function panel(ctx: Ctx, x: number, y: number, w: number, h: number) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 14);
    ctx.fillStyle = 'rgba(24, 3, 5, 0.72)';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 24;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(212, 169, 106, 0.32)';
    ctx.stroke();
    ctx.restore();
}

async function drawStandings(ctx: Ctx, canvas: HTMLCanvasElement, data: O7StandingsData, o: Union7DrawOptions) {
    const zones: Array<{ name: string; rows: StandRow[] }> = data.groups && data.groups.length > 0
        ? data.groups.map((g) => ({ name: g.name, rows: g.rows as StandRow[] }))
        : [{ name: data.subtitle || 'Zona', rows: data.rows as StandRow[] }];
    const story = isStory(canvas);
    const f = await frame(ctx, canvas, o, { kicker: data.title || KICKER, focus: 0.3 });
    const { W, L, R } = f;
    const logo = await loadAll(o, zones.flatMap((z) => z.rows.map((r) => r.teamLogo)));

    const heroSize = story ? 190 : 150;
    const heroCy = f.top + heroSize * 0.75;
    const cap = echoWord(ctx, 'POSICIONES', W / 2, heroCy, heroSize, R - L);
    const top = heroCy + cap / 2 + cap * 0.62 + (story ? 50 : 30);

    const twoCols = zones.length >= 4;
    const colGap = 56;
    const cols = twoCols ? 2 : 1;
    const colW = (R - L - colGap * (cols - 1)) / cols;
    const perCol: Array<typeof zones> = Array.from({ length: cols }, () => []);
    zones.forEach((z, i) => perCol[twoCols ? i % 2 : 0].push(z));

    const headH = story ? 64 : 50;
    // Cada zona va en un recuadro bordó translúcido: sobre las pinceladas, la tabla se perdía.
    const padX = 16;
    const padY = story ? 14 : 10;
    const zoneGap = story ? 40 : 28;
    const maxRows = Math.max(...perCol.map((c) => c.reduce((a, z) => a + z.rows.length, 0)));
    const maxZones = Math.max(...perCol.map((c) => c.length));
    const fixed = maxZones * headH + (maxZones - 1) * zoneGap;
    const single = zones.length === 1;
    const rowH = Math.min(single ? (story ? 150 : 120) : story ? 92 : 70, (f.bottom - top - fixed) / Math.max(1, maxRows));
    // Lo que sobra va arriba y abajo: una zona sola no queda pegada al título.
    const blockH = fixed + rowH * maxRows;
    const offset = Math.max(0, (f.bottom - top - blockH) / 2);
    const s = Math.round(rowH * 0.62);
    const numSize = Math.round(Math.min(twoCols ? 28 : story ? 40 : 36, rowH * 0.4));

    const heads = twoCols ? ['PJ', 'DIF', 'PTS'] : ['PJ', 'G', 'P', 'DIF', 'PTS'];
    const unit = twoCols ? 62 : story ? 86 : 78;
    const widths = heads.map((h) => (h === 'PTS' ? unit * 1.25 : h === 'DIF' ? unit * 1.15 : unit));
    const statsW = widths.reduce((a, b) => a + b, 0);

    const nameMaxW = colW - statsW - 50 - s - 22;
    const nameSize = sharedNameSize(ctx, zones.flatMap((z) => z.rows.map((r) => shortClub(r.team))), 700, numSize, nameMaxW);
    perCol.forEach((col, ci) => {
        const x0 = L + ci * (colW + colGap);
        const x1 = x0 + colW;
        let y = top + offset;
        col.forEach((zone) => {
            panel(ctx, x0 - padX, y - padY, colW + padX * 2, headH + rowH * zone.rows.length + padY * 2);
            const hcy = y + headH / 2;
            text(ctx, upper(zone.name), x0, hcy, `italic 700 ${Math.round(headH * 0.62)}px ${SERIF}`, GOLD, 'left', 1, x1 - x0 - statsW);
            let hx = x1 - statsW;
            heads.forEach((h, j) => {
                text(ctx, h, hx + widths[j] / 2, hcy + headH * 0.08, `600 ${twoCols ? 15 : story ? 20 : 17}px ${SERIF}`, MUTED, 'center', 2);
                hx += widths[j];
            });
            y += headH;
            rule(ctx, x0, x1, y - 2, 0.7);
            zone.rows.forEach((r, i) => {
                const cy = y + i * rowH + rowH / 2;
                if (i > 0) rule(ctx, x0, x1, y + i * rowH, 0.22);
                text(ctx, String(r.pos), x0 + 20, cy, `${Math.round(numSize * 1.35)}px ${DISPLAY}`, GOLD, 'center');
                crest(ctx, logo(r.teamLogo), r.team, x0 + 50, cy - s / 2, s);
                const nameX = x0 + 50 + s + 14;
                text(ctx, shortClub(r.team), nameX, cy, `700 ${nameSize}px ${SERIF}`, CREAM, 'left', 1, x1 - statsW - nameX - 8);
                const values = twoCols
                    ? [String(r.played), String(r.diff), String(r.points)]
                    : [String(r.played), String(r.won ?? ''), String(r.lost ?? ''), String(r.diff), String(r.points)];
                let vx = x1 - statsW;
                values.forEach((v, j) => {
                    const pts = j === values.length - 1;
                    text(ctx, v, vx + widths[j] / 2, cy, pts ? `${Math.round(numSize * 1.4)}px ${DISPLAY}` : `600 ${numSize}px ${SERIF}`, pts ? GOLD_HI : CREAM, 'center');
                    vx += widths[j];
                });
            });
            y += rowH * zone.rows.length + zoneGap;
        });
    });
}

// ---------------------------------------------------------------------------
// Cuadro: las últimas rondas, cada cruce con sus dos clubes

async function drawBracket(ctx: Ctx, canvas: HTMLCanvasElement, data: O7BracketData, o: Union7DrawOptions) {
    const rounds = data.rounds
        .filter((r) => r.matches && r.matches.length)
        .slice(-3)
        .map((r) => ({ name: r.name || r.round_name || r.ROUND_NAME || 'Ronda', matches: r.matches.map(readBracketMatch) }));
    const story = isStory(canvas);
    const f = await frame(ctx, canvas, o, { kicker: data.title || KICKER, focus: 0.3 });
    const { W, L, R } = f;
    const logo = await loadAll(o, rounds.flatMap((r) => r.matches.flatMap((m) => [m.a?.logo, m.b?.logo])));

    const heroSize = story ? 220 : 170;
    const heroCy = f.top + heroSize * 0.75;
    const cap = echoWord(ctx, 'FINALES', W / 2, heroCy, heroSize, R - L);
    const top = heroCy + cap / 2 + cap * 0.62 + (story ? 50 : 30);

    const headH = story ? 60 : 46;
    const roundGap = story ? 34 : 18;
    const matchGap = story ? 26 : 14;
    const nMatches = rounds.reduce((a, r) => a + r.matches.length, 0);
    const fixed = rounds.length * headH + (rounds.length - 1) * roundGap + Math.max(0, nMatches - rounds.length) * matchGap;
    const lineH = Math.min(story ? 130 : 100, (f.bottom - top - fixed) / Math.max(1, nMatches * 2));
    const s = Math.round(lineH * 0.7);
    const nominal = Math.round(Math.min(story ? 40 : 32, lineH * 0.42));
    const nameSize = sharedNameSize(ctx, rounds.flatMap((r) => r.matches.flatMap((m) => [club(m.a?.name || 'A definir'), club(m.b?.name || 'A definir')])), 800, nominal, R - L - s - 200);

    const side = (sl: BracketMatch['a'], cy: number, played: boolean) => {
        const name = sl?.name || 'A definir';
        ctx.globalAlpha = sl?.lost ? 0.55 : sl ? 1 : 0.6;
        // Un rótulo de avance ("1º Copa de Oro · Zona 1") todavía no es un club: sin escudo.
        const pending = !sl?.logo && /^\d+\s*[º°]/.test(name);
        if (sl && !pending) crest(ctx, logo(sl.logo), name, L, cy - s / 2, s);
        text(ctx, club(name), L + s + 20, cy, `${sl?.win ? 800 : 700} ${nameSize}px ${SERIF}`, sl ? CREAM : MUTED, 'left', 1, R - L - s - 200);
        if (played && sl?.score != null) {
            text(ctx, String(sl.score), R, cy, `${Math.round(lineH * 0.82)}px ${DISPLAY}`, GOLD_FILL, 'right');
        }
        ctx.globalAlpha = 1;
    };

    const blockH = fixed + lineH * nMatches * 2;
    let y = top + Math.max(0, (f.bottom - top - blockH) / 2);
    rounds.forEach((round) => {
        text(ctx, upper(round.name), W / 2, y + headH / 2, `italic 700 ${Math.round(headH * 0.62)}px ${SERIF}`, GOLD, 'center', 1, R - L);
        y += headH;
        round.matches.forEach((m, mi) => {
            side(m.a, y + lineH / 2, m.played);
            rule(ctx, L, R, y + lineH, 0.3);
            side(m.b, y + lineH * 1.5, m.played);
            if (!m.played && m.when) {
                text(ctx, m.when, R, y + lineH, `${Math.round(lineH * 0.62)}px ${DISPLAY}`, GOLD, 'right');
            }
            y += lineH * 2 + (mi < round.matches.length - 1 ? matchGap : 0);
        });
        y += roundGap;
    });
}

// ---------------------------------------------------------------------------
// Campeón: la palabra gigante, el escudo grande y el nombre del club

async function drawChampion(ctx: Ctx, canvas: HTMLCanvasElement, data: O7ChampionData, o: Union7DrawOptions) {
    const headline = upper(data.headline) || 'CAMPEÓN';
    const story = isStory(canvas);
    const f = await frame(ctx, canvas, o, { kicker: data.season ? `${KICKER} ${data.season}` : KICKER, focus: 0.42 });
    const { W, L, R } = f;
    const img = data.club.logo ? await o.loadImage(data.club.logo) : null;

    const heroSize = headline.length > 9 ? (story ? 190 : 160) : story ? 260 : 220;
    const heroCy = f.top + heroSize * 0.78;
    const cap = echoWord(ctx, headline, W / 2, heroCy, heroSize, R - L);

    const nameSize = story ? 70 : 56;
    const tagGap = story ? 64 : 48;
    const areaTop = heroCy + cap / 2 + cap * 0.62 + (story ? 50 : 26);
    const tail = (story ? 70 : 48) + nameSize / 2 + tagGap + 20;
    const s = Math.min(story ? 640 : 520, f.bottom - areaTop - tail);
    const crestTop = areaTop + Math.max(0, (f.bottom - areaTop - s - tail) / 2);
    const cx = W / 2;
    const cy = crestTop + s / 2;

    // Halo dorado detrás del escudo.
    const halo = ctx.createRadialGradient(cx, cy, s * 0.1, cx, cy, s * 0.75);
    halo.addColorStop(0, 'rgba(239, 203, 147, 0.28)');
    halo.addColorStop(1, 'rgba(239, 203, 147, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(cx - s, cy - s, s * 2, s * 2);
    crest(ctx, img, data.club.name, cx - s / 2, cy - s / 2, s);

    let y = cy + s / 2 + (story ? 70 : 48);
    fitName(ctx, club(data.club.name), cx, y, 800, nameSize, CREAM, 'center', R - L, story ? 4 : 3);
    y += nameSize / 2 + tagGap;
    const comp = upper(data.tag) || upper(data.tournament) || KICKER;
    kicker(ctx, comp, cx, y, story ? 26 : 22, R - L);
}

// ---------------------------------------------------------------------------
// Punto de entrada

export async function drawUnion7(ctx: Ctx, canvas: HTMLCanvasElement, template: Union7Template, data: unknown, o: Union7DrawOptions) {
    await ensureUnionFonts();
    ctx.save();
    try {
        ctx.filter = 'none';
        if (template === 'matchStats') {
            const match = data as Union7MatchData;
            if (match.layout === 'degrade') await drawMatchDegrade(ctx, canvas, match, o);
            else await drawMatch(ctx, canvas, match, o);
        }
        else if (template === 'dailyMatches') await drawDaily(ctx, canvas, data as O7DailyData, o);
        else if (template === 'standings') await drawStandings(ctx, canvas, data as O7StandingsData, o);
        else if (template === 'playoffBracket') await drawBracket(ctx, canvas, data as O7BracketData, o);
        else await drawChampion(ctx, canvas, data as O7ChampionData, o);
    } finally {
        ctx.restore();
    }
}
