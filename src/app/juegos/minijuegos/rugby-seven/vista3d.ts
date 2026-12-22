/*
 * La cancha vista desde adentro: una cámara en perspectiva parada en el campo. La usan la patada a los
 * palos (atrás del pateador) y la repetición del try (de frente y de atrás).
 *
 * Coordenadas del partido: x a lo largo (0 a 120), y a lo ancho (0 a 70), h la altura, todo en metros.
 */

import { drawBall, HAIR_COLORS, shade, SKIN_TONES, type Kit, type Look } from './sprites';

export interface Cam {
    x: number;
    y: number;
    h: number;
    /** Hacia dónde mira, en radianes: 0 es hacia x creciente. */
    yaw: number;
    /** Distancia focal, en píxeles. */
    f: number;
    cx: number;
    horizon: number;
}

export interface Projected {
    x: number;
    y: number;
    /** Píxeles por metro a esa distancia. */
    s: number;
    /** Metros hacia adelante de la cámara. */
    depth: number;
}

const NEAR = 0.6;

export function project(cam: Cam, x: number, y: number, h = 0): Projected | null {
    const dx = x - cam.x;
    const dy = y - cam.y;
    const c = Math.cos(cam.yaw);
    const n = Math.sin(cam.yaw);
    const depth = dx * c + dy * n;
    if (depth < NEAR) return null;
    const s = cam.f / depth;
    return { x: cam.cx + (dy * c - dx * n) * s, y: cam.horizon + (cam.h - h) * s, s, depth };
}

/** Polígono apoyado en el pasto, recortado contra el plano de la cámara. */
function groundPoly(ctx: CanvasRenderingContext2D, cam: Cam, pts: [number, number][], color: string) {
    const c = Math.cos(cam.yaw);
    const n = Math.sin(cam.yaw);
    const local = pts.map(([x, y]) => ({ f: (x - cam.x) * c + (y - cam.y) * n, v: (y - cam.y) * c - (x - cam.x) * n }));
    const out: { f: number; v: number }[] = [];
    for (let i = 0; i < local.length; i++) {
        const a = local[i];
        const b = local[(i + 1) % local.length];
        if (a.f >= NEAR) out.push(a);
        if (a.f >= NEAR !== b.f >= NEAR) {
            const t = (NEAR - a.f) / (b.f - a.f);
            out.push({ f: NEAR, v: a.v + (b.v - a.v) * t });
        }
    }
    if (out.length < 3) return;
    ctx.fillStyle = color;
    ctx.beginPath();
    out.forEach((p, i) => {
        const s = cam.f / p.f;
        const X = cam.cx + p.v * s;
        const Y = cam.horizon + cam.h * s;
        if (i) ctx.lineTo(X, Y);
        else ctx.moveTo(X, Y);
    });
    ctx.fill();
}

const LINE = '#eef4e8';
/** Raya pintada: un rectángulo de 20 cm, para que se vea también de lejos. */
const lineX = (ctx: CanvasRenderingContext2D, cam: Cam, x: number, y0 = 0, y1 = 70) => groundPoly(ctx, cam, [[x - 0.1, y0], [x + 0.1, y0], [x + 0.1, y1], [x - 0.1, y1]], LINE);
const lineY = (ctx: CanvasRenderingContext2D, cam: Cam, y: number, x0 = 0, x1 = 120) => groundPoly(ctx, cam, [[x0, y - 0.1], [x1, y - 0.1], [x1, y + 0.1], [x0, y + 0.1]], LINE);

const stands = new Map<number, HTMLCanvasElement>();
const STAND_H = 58;
/** La tribuna del fondo: se pinta una vez por ancho de pantalla. */
function stand(w: number, crowd: string[]): HTMLCanvasElement {
    const hit = stands.get(w);
    if (hit) return hit;
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = STAND_H;
    const g = cv.getContext('2d');
    if (g) {
        g.fillStyle = '#1b1e29';
        g.fillRect(0, 0, w, STAND_H);
        for (let r = 0; r < 14; r++) {
            for (let c = 0; c < w / 3; c++) {
                const k = c * 7 + r * 31;
                if ((k * 13) % 5 === 0) continue;
                g.fillStyle = crowd[k % crowd.length];
                g.fillRect(c * 3 + (r % 2), 3 + r * 3, 2, 2);
            }
        }
        for (let x = 0; x < w; x += 60) {
            g.fillStyle = (x / 60) % 2 === 0 ? '#1f3b73' : '#23262f';
            g.fillRect(x, STAND_H - 11, 59, 11);
            g.fillStyle = '#f0c419';
            g.fillRect(x + 5, STAND_H - 6, 49, 1);
        }
    }
    stands.set(w, cv);
    return cv;
}

export function drawField3d(ctx: CanvasRenderingContext2D, cam: Cam, w: number, h: number, crowd: string[]) {
    ctx.fillStyle = '#10131c';
    ctx.fillRect(0, 0, w, cam.horizon);
    ctx.drawImage(stand(w, crowd), 0, Math.round(cam.horizon - STAND_H + 3));
    ctx.fillStyle = '#2f3a2c';
    ctx.fillRect(0, cam.horizon + 2, w, h - cam.horizon);
    for (let m = 0; m < 120; m += 5) {
        const inGoal = m < 10 || m >= 110;
        const even = (m / 5) % 2 === 0;
        groundPoly(ctx, cam, [[m, -3], [m + 5, -3], [m + 5, 73], [m, 73]], inGoal ? (even ? '#3a7f35' : '#357631') : even ? '#469a40' : '#3f8f3a');
    }
    for (const x of [0, 10, 32, 60, 88, 110, 120]) lineX(ctx, cam, x);
    lineY(ctx, cam, 0);
    lineY(ctx, cam, 70);
}

/** Los palos (la H) en x = gx. Con `lit`, el hueco se tiñe: entró. */
export function drawPosts3d(ctx: CanvasRenderingContext2D, cam: Cam, gx: number, lit = false) {
    const TOP = 11;
    const a = project(cam, gx, 35 - 2.8);
    const b = project(cam, gx, 35 + 2.8);
    if (!a || !b) return;
    const up = (p: Projected, m: number) => p.y - m * p.s;
    if (lit) {
        ctx.fillStyle = 'rgba(240,196,25,0.22)';
        ctx.beginPath();
        ctx.moveTo(a.x, up(a, 3));
        ctx.lineTo(b.x, up(b, 3));
        ctx.lineTo(b.x, up(b, TOP));
        ctx.lineTo(a.x, up(a, TOP));
        ctx.fill();
    }
    for (const p of [a, b]) {
        const t = Math.max(2, Math.round(p.s * 0.14));
        ctx.fillStyle = '#f4f4f4';
        ctx.fillRect(Math.round(p.x - t / 2), Math.round(up(p, TOP)), t, Math.round(TOP * p.s));
        ctx.fillStyle = '#c9c9c9';
        ctx.fillRect(Math.round(p.x - t / 2) + t - 1, Math.round(up(p, TOP)), 1, Math.round(TOP * p.s));
        const pad = Math.max(4, Math.round(p.s * 0.45));
        ctx.fillStyle = '#1f3b73';
        ctx.fillRect(Math.round(p.x - pad / 2), Math.round(up(p, 1.7)), pad, Math.round(1.7 * p.s));
    }
    ctx.strokeStyle = '#f4f4f4';
    ctx.lineWidth = Math.max(2, Math.round(a.s * 0.12));
    ctx.beginPath();
    ctx.moveTo(a.x, up(a, 3));
    ctx.lineTo(b.x, up(b, 3));
    ctx.stroke();
}

/* ───────────── jugadores de frente y de espaldas ───────────── */

export type FigureView = 'front' | 'back';
/** Quieto, los dos pasos de la carrera, la patada y los brazos arriba. */
export type FigurePose = 'idle' | 'runA' | 'runB' | 'kick' | 'up';

const HEAD_BACK = ['...OOOOOO...', '..OHHLHHHO..', '.OHHHHHLHHO.', '.OHLHHHHHHO.', 'OSHHHHHHHHSO', 'OSHHHHHHHHSO', '.OHHHhhHHHO.', '.OhhhhhhhhO.', '..OOSSSSOO..'];
const HEAD_FRONT = ['...OOOOOO...', '..OHHLHHHO..', '.OHHHHHLHHO.', '.OHSSHSSHHO.', 'OSSSSSSSSSSO', 'OSSESSSSESSO', '.OSSSSSSSSO.', '.OVSSssSSVO.', '..OOVVVVOO..'];
const BODY = ['..OOJJCCJJOO..', '.OJJJJJJJJJJO.', 'OJJOJJJJJJOJJO', 'OJJOJJJJJJOJJO', 'OSSOJJJJJJOSSO', 'OSSOJJJJJJOSSO', '.OOOJJJJJJOOO.'];
const BODY_UP = ['OSOOJJCCJJOOSO', 'OSJJJJJJJJJJSO', '.OJJJJJJJJJJO.', '..OOJJJJJJOO..', '...OJJJJJJO...', '...OJJJJJJO...', '...OJJJJJJO...'];
const LEGS_3D: Record<Exclude<FigurePose, 'up'>, string[]> = {
    idle: ['...OQQQQQQO...', '...OQQQQQQO...', '...OQQOOQQO...', '...OSSOOSSO...', '...OWWOOWWO...', '...OWWOOWWO...', '...OBBOOBBO...'],
    runA: ['...OQQQQQQO...', '...OQQQQQQO...', '...OQQOOQQO...', '...OSSOOSSO...', '...OWWOOBBO...', '...OWWO.OOO...', '...OBBO.......'],
    runB: ['...OQQQQQQO...', '...OQQQQQQO...', '...OQQOOQQO...', '...OSSOOSSO...', '...OBBOOWWO...', '...OOO.OWWO...', '.......OBBO...'],
    kick: ['...OQQQQQQO...', '...OQQQQQQOO..', '...OQQOOQQSSO.', '...OSSO.OOWWBO', '...OWWO...OOO.', '...OWWO.......', '...OBBO.......'],
};

const FW = 14;
const FH = 24;
const figures = new Map<string, HTMLCanvasElement>();

function figure(look: Look, kit: Kit, view: FigureView, pose: FigurePose): HTMLCanvasElement {
    const key = `${view}|${pose}|${look.skin}.${look.hair}.${look.style}.${look.beard ? 1 : 0}${look.fem ? 'f' : ''}|${kit.shirt}${kit.shirt2}${kit.shorts}${kit.socks}${kit.pattern}`;
    const hit = figures.get(key);
    if (hit) return hit;
    const cv = document.createElement('canvas');
    cv.width = FW;
    cv.height = FH;
    const g = cv.getContext('2d');
    if (!g) return cv;
    const skin = SKIN_TONES[look.skin % SKIN_TONES.length];
    const bald = !look.fem && look.style === 7;
    const hair = bald ? skin : HAIR_COLORS[look.hair % HAIR_COLORS.length];
    const paint = (rows: string[], ox: number, oy: number) =>
        rows.forEach((line, r) => {
            for (let c = 0; c < line.length; c++) {
                const ch = line[c];
                const stripe = (kit.pattern === 'aros' && r % 3 === 1) || (kit.pattern === 'banda' && r === 3);
                const color =
                    ch === 'O' || ch === 'E' ? '#141218'
                    : ch === 'H' ? hair
                    : ch === 'h' ? shade(hair, -30)
                    : ch === 'L' ? shade(hair, 40)
                    : ch === 'S' ? skin
                    : ch === 's' ? shade(skin, -30)
                    : ch === 'V' ? (look.beard ? hair : skin)
                    : ch === 'J' ? (stripe ? kit.shirt2 : kit.shirt)
                    : ch === 'C' ? kit.shirt2
                    : ch === 'Q' ? kit.shorts
                    : ch === 'W' ? kit.socks
                    : ch === 'B' ? '#232329'
                    : null;
                if (!color) continue;
                g.fillStyle = color;
                g.fillRect(ox + c, oy + r, 1, 1);
            }
        });
    paint(LEGS_3D[pose === 'up' ? 'idle' : pose], 0, 16);
    paint(pose === 'up' ? BODY_UP : BODY, 0, 9);
    paint(view === 'back' ? HEAD_BACK : HEAD_FRONT, 1, 0);
    if (look.fem) {
        // Pelo largo: la colita cae por la espalda; de frente, asoma a los costados.
        if (view === 'back') paint(['OHHO', 'OHhO', 'OHHO', 'OhhO', '.OO.'], 5, 8);
        else {
            paint(['H', 'H', 'h'], 1, 6);
            paint(['H', 'H', 'h'], 12, 6);
        }
    }
    figures.set(key, cv);
    return cv;
}

/** Un jugador parado en la cancha, del tamaño que le toca por la distancia. `lie` lo acuesta (tackleado o en el try). */
export function drawFigure3d(ctx: CanvasRenderingContext2D, cam: Cam, at: { x: number; y: number }, look: Look, kit: Kit, view: FigureView, pose: FigurePose, lie = false) {
    const p = project(cam, at.x, at.y);
    if (!p || p.x < -80 || p.x > cam.cx * 2 + 80) return;
    // Algo más grandes que lo real (2,3 m): son cabezones, y de lejos se tienen que leer.
    const h = 2.3 * p.s;
    const w = (h * FW) / FH;
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(Math.round(p.x - w * 0.42), Math.round(p.y - 1), Math.round(w * 0.84), Math.max(2, Math.round(p.s * 0.12)));
    const img = figure(look, kit, view, pose);
    if (!lie) {
        ctx.drawImage(img, Math.round(p.x - w / 2), Math.round(p.y - h), Math.round(w), Math.round(h));
        return;
    }
    ctx.save();
    ctx.translate(Math.round(p.x), Math.round(p.y - w * 0.36));
    ctx.rotate(Math.PI / 2);
    ctx.drawImage(img, -w * 0.36, -h / 2, w * 0.72, h);
    ctx.restore();
}

let ballImg: HTMLCanvasElement | null = null;
/** La pelota en el aire o en el piso, con su sombra. `spin` la hace girar en cuartos de vuelta. */
export function drawBall3d(ctx: CanvasRenderingContext2D, cam: Cam, x: number, y: number, h: number, spin = 0) {
    const p = project(cam, x, y, h);
    const g = project(cam, x, y, 0);
    if (!p || !g) return;
    if (!ballImg) {
        ballImg = document.createElement('canvas');
        ballImg.width = 7;
        ballImg.height = 6;
        const c = ballImg.getContext('2d');
        if (c) drawBall(c, 3, 3);
    }
    const w = Math.max(5, 0.42 * p.s);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(Math.round(g.x - w / 2), Math.round(g.y - 1), Math.round(w), 2);
    ctx.save();
    ctx.translate(Math.round(p.x), Math.round(p.y - w * 0.4));
    ctx.rotate((Math.floor(spin) % 4) * (Math.PI / 2));
    ctx.drawImage(ballImg, -w / 2, -w * 0.43, w, w * 0.86);
    ctx.restore();
}
