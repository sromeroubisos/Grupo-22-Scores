/*
 * Lo que no se mueve de un partido: cancha, tribuna, carteles, bancos y arcos. Todo se dibuja una sola vez
 * en lienzos aparte y cada cuadro solo los copia, así corre liviano en un celular.
 */
import { CIRCLE, CY, GOAL_HALF, L, W } from './engine.ts';
import { hash } from './random.ts';
import { canvasOf, OUTLINE } from './sprites.ts';
import { shade } from '../rugby-seven/sprites.ts';

type Ctx = CanvasRenderingContext2D;

export const VIEW_H = 270;
export const PX = 7; // píxeles por metro, a lo largo
export const PY = 3.6; // a lo ancho (vista inclinada)
export const TOP = 54;
/** Lo que se dibuja más allá de cada fondo, en metros: el lienzo del piso va corrido eso. */
export const BEYOND = 22;
export const GROUND_X = BEYOND * PX;
export const GROUND_Y = 24;
export const GOLD = '#f0c419';
const LINE = '#f2f7fd';

export type Clima = 'dia' | 'noche' | 'lluvia';
interface Paleta {
    turf: [string, string];
    runoff: [string, string];
    shine: string;
    stand: string;
}
export const PALETAS: Record<Clima, Paleta> = {
    dia: { turf: ['#1f63b0', '#1b58a0'], runoff: ['#3f9350', '#398748'], shine: 'rgba(255,255,255,0.13)', stand: '#2a3044' },
    noche: { turf: ['#174f94', '#134483'], runoff: ['#26683f', '#215d38'], shine: 'rgba(190,220,255,0.17)', stand: '#161a28' },
    lluvia: { turf: ['#2b639c', '#26598e'], runoff: ['#397a4d', '#336f45'], shine: 'rgba(225,238,255,0.2)', stand: '#232838' },
};

/** El tiempo sale de la semilla del partido: la misma semilla, la misma noche. */
export function climaDe(seed: number): Clima {
    const k = hash(`clima${seed}`) % 10;
    return k < 5 ? 'dia' : k < 8 ? 'noche' : 'lluvia';
}

/* ---------------- letras ---------------- */

const texts = new Map<string, HTMLCanvasElement>();
export const resetTexts = () => texts.clear();

/** Texto en píxeles duros: el lienzo suaviza las letras chicas y quedan borrosas al agrandar. */
export function pixelText(text: string, color: string, font: string, size = 8): HTMLCanvasElement {
    const key = `${text}|${color}|${size}`;
    const hit = texts.get(key);
    if (hit) return hit;
    const [probe, pc] = canvasOf(1, 1);
    if (!pc) return probe;
    pc.font = `${size}px ${font}`;
    const w = Math.max(1, Math.ceil(pc.measureText(text).width));
    const [cv, ctx] = canvasOf(w, size + 3);
    if (!ctx) return cv;
    ctx.font = pc.font;
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = color;
    ctx.fillText(text, 0, size);
    const img = ctx.getImageData(0, 0, cv.width, cv.height);
    for (let i = 3; i < img.data.length; i += 4) img.data[i] = img.data[i] > 110 ? 255 : 0;
    ctx.putImageData(img, 0, 0);
    if (texts.size > 200) texts.clear();
    texts.set(key, cv);
    return cv;
}

/* ---------------- cancha ---------------- */

const px = (x: number) => Math.round(x * PX);
const py = (y: number) => Math.round(TOP + y * PY);

/** Media luna del área que ataca hacia `gx`, renglón por renglón. */
function areaRows(gx: number, r: number, each: (y: number, from: number, to: number) => void) {
    const dir = gx === 0 ? 1 : -1;
    for (let y = py(CY - GOAL_HALF - r); y <= py(CY + GOAL_HALF + r); y++) {
        const off = Math.max(0, Math.abs((y - TOP) / PY - CY) - GOAL_HALF);
        if (off > r || y < py(0) || y > py(W)) continue;
        const at = (o: number) => px(gx + dir * Math.sqrt(Math.max(0, r * r - o * o)));
        each(y, at(off), at(Math.min(r, off + 1 / PY)));
    }
}

function bench(ctx: Ctx, x: number, color: string, shirt: string) {
    // Techito, respaldo y las suplentes sentadas.
    const y = 34;
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(x - 1, y, 72, 17);
    ctx.fillStyle = shade(color, -60);
    ctx.fillRect(x, y + 4, 70, 9);
    ctx.fillStyle = 'rgba(210,232,255,0.16)';
    ctx.fillRect(x, y + 4, 70, 3);
    ctx.fillStyle = color;
    ctx.fillRect(x, y + 1, 70, 3);
    ctx.fillStyle = shade(color, 40);
    ctx.fillRect(x, y + 1, 70, 1);
    for (let k = 0; k < 6; k++) {
        const bx = x + 5 + k * 11;
        ctx.fillStyle = ['#2a1d16', '#4a2f1d', '#7a4e2c', '#e3c06b'][(k * 5 + color.length + x) % 4];
        ctx.fillRect(bx, y + 5, 5, 3);
        ctx.fillStyle = ['#efc29c', '#c68a5e', '#dca57c'][k % 3];
        ctx.fillRect(bx + 1, y + 6, 4, 2);
        ctx.fillStyle = shirt;
        ctx.fillRect(bx - 1, y + 8, 7, 4);
        ctx.fillStyle = '#e9ecf4';
        ctx.fillRect(bx, y + 12, 5, 2);
    }
    ctx.fillStyle = '#8f96a8';
    ctx.fillRect(x, y + 14, 70, 1);
}

export interface Colores {
    home: string;
    home2: string;
    away: string;
    away2: string;
    homeShort: string;
    awayShort: string;
}

export function makeGround(clima: Clima, c: Colores, font: string): HTMLCanvasElement {
    const pal = PALETAS[clima];
    const width = (L + BEYOND * 2) * PX;
    const [cv, ctx] = canvasOf(width, VIEW_H + 6 - GROUND_Y);
    if (!ctx) return cv;
    ctx.translate(GROUND_X, -GROUND_Y);
    const x0 = -GROUND_X;
    // Alrededor: verde en franjas.
    for (let x = x0; x < width; x += 14) {
        ctx.fillStyle = pal.runoff[Math.abs(Math.round(x / 14)) % 2];
        ctx.fillRect(x, TOP - 12, 14, VIEW_H);
    }
    // Carteles.
    const boards = ['G22 SCORES', 'HOCKEY ARGENTO', 'SALIDA DE 22'];
    for (let n = 0; n * 12 < L + BEYOND * 2; n++) {
        const x = px(n * 12 - BEYOND);
        ctx.fillStyle = OUTLINE;
        ctx.fillRect(x, TOP - 18, 84, 13);
        ctx.fillStyle = ['#12141c', '#0e3a70', '#f4f4f4'][n % 3];
        ctx.fillRect(x + 1, TOP - 17, 82, 10);
        ctx.fillStyle = 'rgba(255,255,255,0.14)';
        ctx.fillRect(x + 1, TOP - 17, 82, 1);
        const t = pixelText(boards[n % 3], [GOLD, '#f4f4f4', '#12141c'][n % 3], font);
        ctx.drawImage(t, x + Math.round((84 - t.width) / 2), TOP - 16);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(x0, TOP - 5, width, 2);
    bench(ctx, px(L / 2) - 92, c.home, c.home2);
    bench(ctx, px(L / 2) + 22, c.away, c.away2);

    // El agua azul, en paños.
    const y0 = py(0);
    const y1 = py(W);
    for (let x = 0; x < L; x += 7) {
        ctx.fillStyle = pal.turf[Math.round(x / 7) % 2];
        ctx.fillRect(px(x), y0, px(Math.min(L, x + 7)) - px(x), y1 - y0);
    }
    // Trama: puntitos claros y oscuros, y charcos de brillo.
    for (let k = 0; k < 900; k++) {
        ctx.fillStyle = k % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,10,40,0.09)';
        ctx.fillRect((k * 7919) % px(L), y0 + ((k * 104729) % (y1 - y0)), 2, 1);
    }
    ctx.fillStyle = pal.shine;
    for (let k = 0; k < (clima === 'lluvia' ? 170 : 110); k++) {
        const x = (k * 3571) % (px(L) - 16);
        const y = y0 + 2 + ((k * 1741) % (y1 - y0 - 4));
        const w = 5 + (k % 5) * 3;
        ctx.fillRect(x, y, w, 1);
        if (k % 3 === 0) ctx.fillRect(x + 2, y + 1, w - 3, 1);
    }
    if (clima === 'noche') {
        // Las torres de luz dejan manchones claros sobre el agua.
        for (const fx of [0.12, 0.37, 0.63, 0.88]) {
            const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 105);
            g.addColorStop(0, 'rgba(170,210,255,0.3)');
            g.addColorStop(1, 'rgba(170,210,255,0)');
            ctx.save();
            ctx.translate(px(L * fx), (y0 + y1) / 2);
            ctx.scale(1, 0.85);
            ctx.fillStyle = g;
            ctx.fillRect(-110, -110, 220, 220);
            ctx.restore();
        }
    } else if (clima === 'dia') {
        // Una lonja de sol cruzada.
        ctx.fillStyle = 'rgba(255,250,210,0.05)';
        for (let y = y0; y < y1; y++) ctx.fillRect(px(18) + (y - y0), y, px(22), 1);
        for (let y = y0; y < y1; y++) ctx.fillRect(px(58) + (y - y0), y, px(12), 1);
    }

    // Líneas.
    ctx.fillStyle = LINE;
    ctx.fillRect(0, y0, px(L) + 2, 2);
    ctx.fillRect(0, y1 - 1, px(L) + 2, 2);
    for (const x of [0, 22.9, L / 2, L - 22.9, L]) ctx.fillRect(px(x), y0, 2, y1 - y0);
    for (const gx of [0, L]) {
        const dir = gx === 0 ? 1 : -1;
        // Adentro del área, un tono más claro: se lee de lejos desde dónde vale el tiro.
        ctx.fillStyle = 'rgba(150,205,255,0.13)';
        areaRows(gx, CIRCLE, (y, a) => ctx.fillRect(Math.min(px(gx), a), y, Math.abs(px(gx) - a), 1));
        ctx.fillStyle = LINE;
        areaRows(gx, CIRCLE, (y, a, b) => ctx.fillRect(Math.min(a, b), y, Math.max(2, Math.abs(a - b)), 1));
        ctx.fillStyle = 'rgba(242,247,253,0.75)';
        areaRows(gx, CIRCLE + 5, (y, a, b) => (y + 2) % 8 < 4 && ctx.fillRect(Math.min(a, b), y, Math.max(2, Math.min(5, Math.abs(a - b))), 1));
        ctx.fillStyle = LINE;
        ctx.fillRect(px(gx + dir * 6.4) - 2, py(CY) - 1, 4, 2);
        // Marcas de los cortos sobre el fondo.
        for (const o of [5, 10]) for (const s of [-1, 1]) ctx.fillRect(px(gx) - (gx === 0 ? 4 : -2), py(CY + s * (GOAL_HALF + o)), 4, 1);
    }
    return cv;
}

/** El área que atacás, encendida: se copia encima cuando ya podés tirar. */
export function makeAreaGlow(gx: number): { cv: HTMLCanvasElement; x: number; y: number } {
    const w = px(CIRCLE) + 6;
    const y = py(0);
    const [cv, ctx] = canvasOf(w, py(W) - y);
    const x = gx === 0 ? 0 : px(L) - w + 2;
    if (ctx) {
        ctx.translate(-x, -y);
        ctx.fillStyle = 'rgba(255,222,90,0.2)';
        areaRows(gx, CIRCLE, (yy, a) => ctx.fillRect(Math.min(px(gx), a), yy, Math.abs(px(gx) - a), 1));
        ctx.fillStyle = '#ffd93b';
        areaRows(gx, CIRCLE, (yy, a, b) => ctx.fillRect(Math.min(a, b), yy, Math.max(3, Math.abs(a - b)), 1));
    }
    return { cv, x, y };
}

/* ---------------- tribuna ---------------- */

export const CROWD_W = 960;
export const CROWD_H = 42;

/** Ocho lienzos: cuatro de gente tranquila y cuatro saltando con los brazos arriba. */
export function makeCrowd(clima: Clima, c: Colores, font: string): HTMLCanvasElement[] {
    const pal = PALETAS[clima];
    const neutral = ['#e9e4d8', '#8a8f98', '#3b4258', '#b8574e', '#5d7f9c', '#d9b16a'];
    const skins = ['#f0c8a2', '#dca57c', '#b97f55', '#8d5b3a'];
    const hairs = ['#2a1d16', '#4a2f1d', '#141414', '#7a4e2c', '#c9a456'];
    return Array.from({ length: 8 }, (_, f) => {
        const loud = f >= 4;
        const step = f % 4;
        const [cv, ctx] = canvasOf(CROWD_W, CROWD_H);
        if (!ctx) return cv;
        ctx.fillStyle = pal.stand;
        ctx.fillRect(0, 0, CROWD_W, CROWD_H);
        for (let row = 0; row < 6; row++) {
            const y = 5 + row * 6;
            ctx.fillStyle = shade(pal.stand, 14 + row * 3);
            ctx.fillRect(0, y + 5, CROWD_W, 1);
            for (let i = 0; i < CROWD_W / 6; i++) {
                const k = hash(`${row}-${i}`);
                const x = i * 6 + (row % 2) * 3;
                // Escaleras y algún asiento libre.
                if (i % 22 === 0 || k % 9 === 0) continue;
                const jump = loud ? ((k >> 3) % 4 === step ? 3 : (k >> 3) % 4 === (step + 1) % 4 ? 1 : 0) : (k >> 3) % 12 === step ? 1 : 0;
                const visit = i % 44 > 34;
                const fan = (k >> 5) % 10;
                const shirt = fan < 6 ? (visit ? [c.away, c.away2] : [c.home, c.home2])[fan % 4 === 3 ? 1 : 0] : neutral[(k >> 9) % neutral.length];
                const by = y - jump;
                ctx.fillStyle = shirt;
                ctx.fillRect(x, by + 2, 5, 3 + jump);
                ctx.fillStyle = shade(shirt, -28);
                ctx.fillRect(x, by + 4, 5, 1);
                ctx.fillStyle = skins[(k >> 12) % 4];
                ctx.fillRect(x + 1, by, 3, 2);
                ctx.fillStyle = hairs[(k >> 14) % 5];
                ctx.fillRect(x + 1, by - 1, 3, 1);
                if (loud && !visit && jump > 0) {
                    ctx.fillStyle = skins[(k >> 12) % 4];
                    ctx.fillRect(x - 1, by - 2, 1, 4);
                    ctx.fillRect(x + 5, by - 2, 1, 4);
                }
                if (clima === 'lluvia' && (k >> 16) % 4 === 0) {
                    ctx.fillStyle = [c.home, '#d9dce6', '#c8102e', '#232838'][(k >> 18) % 4];
                    ctx.fillRect(x - 2, by - 2, 9, 2);
                    ctx.fillRect(x, by - 3, 5, 1);
                }
            }
        }
        for (let x = 0; x < CROWD_W; x += 132) {
            ctx.fillStyle = shade(pal.stand, 30);
            for (let row = 0; row < 6; row++) ctx.fillRect(x + (row % 2) * 3, 5 + row * 6, 6, 5);
        }
        // Trapos colgados, que se mueven un píxel.
        const cloth = (x: number, text: string, bg: string, fg: string) => {
            const t = pixelText(text, fg, font);
            const w = t.width + 8;
            for (let i = 0; i < w; i++) {
                const dy = Math.round(Math.sin(i / 7 + step * 1.57) * (loud ? 1.4 : 0.6));
                ctx.fillStyle = OUTLINE;
                ctx.fillRect(x + i, 21 + dy, 1, 13);
                ctx.fillStyle = bg;
                ctx.fillRect(x + i, 22 + dy, 1, 11);
                if (i >= 4 && i - 4 < t.width) ctx.drawImage(t, i - 4, 0, 1, t.height, x + i, 23 + dy, 1, t.height);
            }
        };
        const ink = (bg: string) => (luz(bg) > 130 ? '#12141c' : '#f4f4f4');
        cloth(96, `VAMOS ${c.homeShort}`, c.home, ink(c.home));
        cloth(270, 'HOCKEY', c.home2, ink(c.home2));
        cloth(486, `VAMOS ${c.homeShort}`, c.home, ink(c.home));
        cloth(614, c.awayShort, c.away, ink(c.away));
        cloth(780, `VAMOS ${c.homeShort}`, c.home, ink(c.home));
        if (clima !== 'dia') {
            ctx.fillStyle = clima === 'noche' ? 'rgba(6,10,28,0.42)' : 'rgba(16,24,44,0.26)';
            ctx.fillRect(0, 0, CROWD_W, CROWD_H);
        }
        if (clima === 'noche') {
            // Celulares prendidos.
            ctx.fillStyle = '#fffbe0';
            for (let k = 0; k < (loud ? 46 : 14); k++) ctx.fillRect((k * 337 + step * 91) % CROWD_W, 5 + ((k * 53 + step * 17) % 34), 1, 1);
        }
        // Baranda.
        ctx.fillStyle = shade(pal.stand, 60);
        ctx.fillRect(0, CROWD_H - 3, CROWD_W, 1);
        return cv;
    });
}

export function luz(hex: string) {
    const n = parseInt(hex.slice(1), 16);
    return 0.3 * ((n >> 16) & 255) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255);
}

/* ---------------- arcos ---------------- */

export interface GoalArt {
    back: HTMLCanvasElement;
    front: HTMLCanvasElement;
}
export const GOAL_TALL = 16;
const DEPTH = 14;
/** Dónde cae la línea de gol dentro del lienzo del arco. */
export const goalAnchor = (left: boolean) => (left ? DEPTH + 6 : 2);

/** El arco en la cancha. `bulge` es cuánto se infla la red. */
export function makeGoal(left: boolean, bulge: number): GoalArt {
    const y0 = 2 + GOAL_TALL;
    const y1 = y0 + py(CY + GOAL_HALF) - py(CY - GOAL_HALF);
    const w = DEPTH + 8;
    const paint = (draw: (ctx: Ctx) => void) => {
        const [cv, ctx] = canvasOf(w, y1 + 2);
        if (ctx) {
            if (left) {
                ctx.translate(w, 0);
                ctx.scale(-1, 1);
            }
            draw(ctx);
        }
        return cv;
    };
    const swell = (y: number) => Math.round(bulge * Math.sin((Math.PI * (y - (y0 - GOAL_TALL))) / (y1 - y0 + GOAL_TALL)));
    return {
        back: paint((ctx) => {
            for (let y = y0 - GOAL_TALL; y < y1; y++) {
                const d = DEPTH + swell(y);
                ctx.fillStyle = 'rgba(6,12,28,0.42)';
                ctx.fillRect(2, y, d, 1);
                ctx.fillStyle = 'rgba(255,255,255,0.5)';
                for (let x = (y % 4 < 2 ? 0 : 2) + 3; x < d + 1; x += 4) ctx.fillRect(x, y, 1, 1);
                ctx.fillRect(d + 1, y, 1, 1);
            }
            ctx.fillStyle = '#16365f';
            ctx.fillRect(2, y0 - 5, DEPTH, 5);
            ctx.fillStyle = OUTLINE;
            ctx.fillRect(0, y0 - GOAL_TALL - 1, 4, GOAL_TALL + 1);
            ctx.fillStyle = '#f7f7f7';
            ctx.fillRect(1, y0 - GOAL_TALL, 2, GOAL_TALL);
            ctx.fillRect(2, y0 - GOAL_TALL, DEPTH, 1);
        }),
        front: paint((ctx) => {
            const top = y1 - GOAL_TALL;
            ctx.fillStyle = 'rgba(255,255,255,0.42)';
            for (let y = top + 1; y < y1 - 5; y++) for (let x = (y % 4 < 2 ? 0 : 2) + 3; x < DEPTH + swell(y); x += 4) ctx.fillRect(x, y, 1, 1);
            ctx.fillStyle = OUTLINE;
            ctx.fillRect(2, y1 - 6, DEPTH + 1, 7);
            ctx.fillStyle = '#2a5ea3';
            ctx.fillRect(2, y1 - 5, DEPTH, 5);
            ctx.fillStyle = '#5a8fd0';
            ctx.fillRect(2, y1 - 5, DEPTH, 1);
            ctx.fillStyle = '#d5dae6';
            ctx.fillRect(2, top, DEPTH, 1);
            // Travesaño y palo de adelante.
            ctx.fillStyle = OUTLINE;
            ctx.fillRect(0, y0 - GOAL_TALL - 1, 4, y1 - y0 + 3);
            ctx.fillRect(0, top, 4, GOAL_TALL + 1);
            ctx.fillStyle = '#f7f7f7';
            ctx.fillRect(1, y0 - GOAL_TALL, 2, y1 - y0 + 1);
            ctx.fillRect(1, top, 2, GOAL_TALL);
            ctx.fillStyle = '#c3c8d6';
            ctx.fillRect(2, top + 2, 1, GOAL_TALL - 2);
        }),
    };
}

/** Banderín del rincón, en dos cuadros. */
export function makeFlag(color: string): HTMLCanvasElement[] {
    return [0, 1].map((f) => {
        const [cv, ctx] = canvasOf(11, 17);
        if (ctx) {
            ctx.fillStyle = OUTLINE;
            ctx.fillRect(0, 0, 3, 17);
            ctx.fillRect(2, 0, 8, 7);
            ctx.fillStyle = '#f4f4f4';
            ctx.fillRect(1, 1, 1, 15);
            ctx.fillStyle = color;
            ctx.fillRect(2, 1, 4, 5);
            ctx.fillRect(6, f ? 2 : 1, 3, 4);
        }
        return cv;
    });
}
