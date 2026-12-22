/*
 * Los sprites de hockey. La cabeza, el torso y las piernas son los de Rugby Argento (misma mano, mismos
 * peinados); acá se rearman agachadas, con los dos brazos en el palo, pollera, y la arquera con casco y pads.
 *
 * `fieldSprite` y `keeperSprite` son los retratos de los menús (16×24). `actionSprite` es la jugadora en la
 * cancha: un lienzo más grande, con el palo, la sombra y el reflejo en el agua ya dibujados, y se cachea entero.
 */
import { playerSprite, shade, SKIN_TONES, SPRITE_H, SPRITE_W, type Frame, type Kit, type Look } from '../rugby-seven/sprites.ts';

export { SPRITE_H, SPRITE_W };
export type { Frame };

type Ctx = CanvasRenderingContext2D;

export const OUTLINE = '#141218';
const cache = new Map<string, HTMLCanvasElement>();
const keyOf = (l: Look, k: Kit) => `${l.skin}.${l.hair}.${l.style}.${l.beard ? 1 : 0}${l.fem ? 'f' : ''}|${k.shirt}${k.shirt2}${k.shorts}${k.socks}${k.pattern}`;

export function canvasOf(w: number, h: number): [HTMLCanvasElement, Ctx | null] {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    return [cv, cv.getContext('2d')];
}

function compose(key: string, base: HTMLCanvasElement, paint: (ctx: Ctx) => void) {
    const hit = cache.get(key);
    if (hit) return hit;
    const [cv, ctx] = canvasOf(base.width, base.height);
    if (ctx) {
        ctx.drawImage(base, 0, 0);
        paint(ctx);
    }
    cache.set(key, cv);
    return cv;
}

/** Pollera: se abre abajo y se mueve con la carrera. `y` es la cintura. */
function skirt(ctx: Ctx, kit: Kit, x: number, y: number, sway: number) {
    const dark = shade(kit.shorts, kit.shorts === '#1c1c20' ? 24 : -30);
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(x + 2, y, 12, 1);
    ctx.fillRect(x + 1 + sway, y + 1, 14, 2);
    ctx.fillStyle = kit.shorts;
    ctx.fillRect(x + 3, y, 10, 1);
    ctx.fillRect(x + 2 + sway, y + 1, 12, 1);
    ctx.fillStyle = dark;
    for (let k = 4; k < 13; k += 3) ctx.fillRect(x + k + sway, y, 1, 2);
}

/** Jugadora o jugador de campo, mirando a la derecha. */
export function fieldSprite(look: Look, kit: Kit, frame: Frame): HTMLCanvasElement {
    const base = playerSprite(look, kit, frame);
    if (!look.fem) return base;
    return compose(`f|${keyOf(look, kit)}|${frame}`, base, (ctx) =>
        skirt(ctx, kit, 0, frame === 'run1' || frame === 'run3' ? 18 : 19, frame === 'run0' ? -1 : frame === 'run2' ? 1 : 0));
}

/** El casco: cáscara del color del club, visera y reja. */
function helmet(ctx: Ctx, kit: Kit, x: number, y: number) {
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(x + 2, y, 9, 1);
    ctx.fillRect(x + 1, y + 1, 11, 11);
    ctx.fillRect(x, y + 2, 13, 9);
    ctx.fillStyle = kit.shirt;
    ctx.fillRect(x + 2, y + 1, 9, 1);
    ctx.fillRect(x + 1, y + 2, 11, 3);
    ctx.fillRect(x + 1, y + 5, 5, 5);
    ctx.fillRect(x + 2, y + 10, 4, 1);
    ctx.fillStyle = shade(kit.shirt, 45);
    ctx.fillRect(x + 3, y + 2, 5, 1);
    ctx.fillStyle = shade(kit.shirt, -34);
    ctx.fillRect(x + 1, y + 8, 4, 2);
    ctx.fillStyle = '#d9dce6';
    ctx.fillRect(x + 6, y + 5, 6, 1);
    ctx.fillRect(x + 6, y + 7, 6, 1);
    ctx.fillRect(x + 6, y + 10, 5, 1);
    for (const k of [7, 9, 11]) ctx.fillRect(x + k, y + 5, 1, 6);
}

/** Un pad visto de frente: ancho, claro, con vivos del club y la zapatilla abajo. */
function pad(ctx: Ctx, kit: Kit, x: number, y: number, h = 9) {
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(x, y, 7, h);
    ctx.fillRect(x + 1, y - 1, 5, h + 1);
    ctx.fillStyle = '#f7f7f2';
    ctx.fillRect(x + 1, y, 5, h - 1);
    ctx.fillStyle = '#c3c8d6';
    ctx.fillRect(x + 5, y, 1, h - 1);
    ctx.fillStyle = kit.shirt;
    ctx.fillRect(x + 1, y + 2, 5, 1);
    ctx.fillRect(x + 1, y + h - 3, 5, 1);
}

const keeperKit = (kit: Kit): Kit => ({ ...kit, shirt: kit.shirt2, shirt2: kit.shirt, pattern: 'liso', socks: kit.shirt });

/** El arco: casco con reja, pechera del color alternativo y pads. */
export function keeperSprite(look: Look, kit: Kit, frame: Frame): HTMLCanvasElement {
    return compose(`k|${keyOf(look, kit)}|${frame}`, playerSprite(look, keeperKit(kit), frame), (ctx) => {
        helmet(ctx, kit, 2, frame === 'run1' || frame === 'run3' ? 0 : 1);
        pad(ctx, kit, 1, 17, 7);
        pad(ctx, kit, 8, 17, 7);
    });
}

/* ---------------- en la cancha ---------------- */

export type Pose =
    | 'quieta' | 'run0' | 'run1' | 'run2' | 'run3' | 'carga' | 'golpe' | 'final' | 'empuje' | 'barrer' | 'regate0' | 'regate1' | 'traspie' | 'festejo0' | 'festejo1' | 'suelo'
    | 'arco0' | 'arco1' | 'tirada';

/** El lienzo de una jugadora en la cancha y dónde apoya los pies. */
export const ACTION = { w: 56, h: 54, x: 24, y: 38 } as const;

interface PoseDef {
    legs: Frame;
    lean: number; // cuánto se va hacia adelante
    drop: number; // cuánto se agacha
    hand: [number, number];
    tip: [number, number];
    air?: boolean; // el palo no apoya: sin curva en el piso
}
/* Todo desde el punto donde pisa: x hacia adelante, y hacia arriba en negativo. */
const POSES: Partial<Record<Pose, PoseDef>> = {
    quieta: { legs: 'idle', lean: 1, drop: 0, hand: [7, -9], tip: [12, -2] },
    run0: { legs: 'run0', lean: 3, drop: 1, hand: [9, -9], tip: [15, -2] },
    run1: { legs: 'run1', lean: 3, drop: 0, hand: [9, -10], tip: [15, -2] },
    run2: { legs: 'run2', lean: 3, drop: 1, hand: [9, -9], tip: [15, -2] },
    run3: { legs: 'run3', lean: 3, drop: 0, hand: [9, -10], tip: [15, -2] },
    carga: { legs: 'run2', lean: 2, drop: 1, hand: [0, -10], tip: [-12, -19], air: true },
    golpe: { legs: 'run0', lean: 3, drop: 2, hand: [9, -8], tip: [18, -2] },
    final: { legs: 'run0', lean: 2, drop: 1, hand: [9, -12], tip: [17, -23], air: true },
    empuje: { legs: 'run0', lean: 4, drop: 2, hand: [11, -7], tip: [20, -2] },
    barrer: { legs: 'run0', lean: 5, drop: 3, hand: [13, -6], tip: [25, -2] },
    regate0: { legs: 'run2', lean: 4, drop: 2, hand: [9, -7], tip: [15, -2] },
    regate1: { legs: 'run0', lean: 1, drop: 2, hand: [5, -7], tip: [3, -1] },
    traspie: { legs: 'run2', lean: 5, drop: 3, hand: [4, -7], tip: [-6, -2] },
};

/** Línea gruesa en píxeles duros. */
export function limb(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, w: number, color: string) {
    ctx.fillStyle = color;
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    const o = Math.floor(w / 2);
    for (let i = 0; i <= n; i++) ctx.fillRect(Math.round(x0 + ((x1 - x0) * i) / n) - o, Math.round(y0 + ((y1 - y0) * i) / n) - o, w, w);
}

const WOOD = '#e9b45c';
const SHAFT = '#f6efdc';

/** El palo de hockey: puño con cinta, caña clara y la curva de madera. De (x0,y0), la punta del puño, a (x1,y1), donde dobla. */
export function drawHockeyStick(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, grip: string, air = false, w = 2) {
    // La curva sale hacia adelante si apoya, y hacia arriba si está en el aire.
    const k = w / 2;
    const hook: [number, number][] = air
        ? [[x1 + Math.sign(x1 - x0) * 2 * k, y1 - k], [x1 + Math.sign(x1 - x0) * 3 * k, y1 + 2 * k]]
        : [[x1 + 3 * k, y1 + k], [x1 + 5 * k, y1 - k]];
    const mid = 0.42;
    const mx = x0 + (x1 - x0) * mid;
    const my = y0 + (y1 - y0) * mid;
    limb(ctx, x0, y0, x1, y1, w + 2, OUTLINE);
    limb(ctx, x1, y1, hook[0][0], hook[0][1], w + 2, OUTLINE);
    limb(ctx, hook[0][0], hook[0][1], hook[1][0], hook[1][1], w + 2, OUTLINE);
    limb(ctx, mx, my, x1, y1, w, SHAFT);
    limb(ctx, x0, y0, mx, my, w, grip);
    limb(ctx, x1, y1, hook[0][0], hook[0][1], w, WOOD);
    limb(ctx, hook[0][0], hook[0][1], hook[1][0], hook[1][1], w, WOOD);
}

/** Cabeza y torso sin los brazos, que en el hockey van al palo. */
function upper(look: Look, kit: Kit, moving: boolean) {
    const base = playerSprite(look, kit, moving ? 'run1' : 'idle');
    const top = moving ? 0 : 1;
    const [cv, ctx] = canvasOf(16, 19);
    if (ctx) {
        ctx.drawImage(base, 0, -top);
        ctx.clearRect(0, 14, 4, 5);
        ctx.clearRect(12, 14, 4, 5);
        ctx.clearRect(0, 18, 16, 1);
    }
    return cv;
}

function paintField(ctx: Ctx, look: Look, kit: Kit, pose: Pose, grip: string) {
    const X = ACTION.x;
    const Y = ACTION.y;
    const skin = SKIN_TONES[look.skin % SKIN_TONES.length];
    if (pose === 'festejo0' || pose === 'festejo1') {
        const up = pose === 'festejo1' ? 4 : 0;
        drawHockeyStick(ctx, X + 6, Y - 14 - up, X + 11, Y - 31 - up, grip, true);
        ctx.drawImage(fieldSprite(look, kit, 'celebrate'), X - 8, Y - SPRITE_H - up);
        return;
    }
    if (pose === 'suelo') {
        drawHockeyStick(ctx, X - 4, Y + 1, X + 8, Y + 2, grip);
        ctx.save();
        ctx.translate(X - 13, Y - 15);
        ctx.rotate(Math.PI / 2);
        ctx.drawImage(fieldSprite(look, kit, 'run0'), 0, -SPRITE_H);
        ctx.restore();
        return;
    }
    const d = POSES[pose] ?? (POSES.quieta as PoseDef);
    const x = X - 8;
    const y = Y - SPRITE_H;
    // Piernas (de la cintura para abajo), torso inclinado, pollera y cabeza.
    const bob = d.legs === 'run1' || d.legs === 'run3' ? 1 : 0;
    ctx.drawImage(playerSprite(look, kit, d.legs), 0, 19 - bob, 16, 5 + bob, x, y + 19 - bob, 16, 5 + bob);
    const body = upper(look, kit, pose !== 'quieta');
    const back = pose === 'carga' ? -1 : 0;
    for (let r = 0; r < 6; r++) ctx.drawImage(body, 0, 12 + r, 16, 1, x + Math.round((d.lean * (5 - r)) / 5) + back, y + 13 + r + Math.min(1, d.drop), 16, 1);
    if (look.fem) skirt(ctx, kit, x, y + 19 - bob, pose === 'run0' ? -1 : pose === 'run2' ? 1 : 0);
    ctx.drawImage(body, 0, 0, 16, 13, x + d.lean, y + d.drop, 16, 13);
    // El palo pasa por las manos y sigue para arriba: el puño asoma.
    const [hx, hy] = [X + d.hand[0], Y + d.hand[1]];
    const [tx, ty] = [X + d.tip[0], Y + d.tip[1]];
    const m = Math.hypot(tx - hx, ty - hy) || 1;
    const sx = X + d.lean + 1;
    const sy = Y - 9 + Math.min(2, d.drop);
    const low: [number, number] = [hx + ((tx - hx) / m) * 2, hy + ((ty - hy) / m) * 2];
    drawHockeyStick(ctx, hx - ((tx - hx) / m) * 1.5, hy - ((ty - hy) / m) * 1.5, tx, ty, grip, d.air);
    // El contorno del brazo arranca en el codo: sobre el torso taparía la camiseta.
    const ex = sx + (hx - sx) * 0.45;
    const ey = sy + (hy - sy) * 0.45;
    limb(ctx, ex, ey, low[0], low[1], 4, OUTLINE);
    limb(ctx, sx - 1, sy + 2, ex, ey + 1, 2, shade(kit.shirt, luminous(kit.shirt) ? -52 : 40));
    limb(ctx, sx - 1, sy, ex, ey, 2, kit.shirt);
    limb(ctx, ex, ey, low[0], low[1], 2, skin);
}

const luminous = (hex: string) => parseInt(hex.slice(1, 3), 16) + parseInt(hex.slice(3, 5), 16) * 2 + parseInt(hex.slice(5, 7), 16) > 260;

function paintKeeper(ctx: Ctx, look: Look, kit: Kit, pose: Pose, grip: string) {
    const own = keeperKit(kit);
    const glove = shade(kit.shirt, 20);
    const draw = (c: Ctx, X: number, Y: number, step: number, dive: boolean) => {
        const body = upper(look, own, false);
        c.drawImage(body, 0, 12, 16, 6, X - 8, Y - 14, 16, 6);
        // Pechera más ancha que el cuerpo.
        c.fillStyle = OUTLINE;
        c.fillRect(X - 6, Y - 14, 13, 6);
        c.fillStyle = own.shirt;
        c.fillRect(X - 5, Y - 13, 11, 5);
        c.fillStyle = shade(own.shirt, own.shirt === '#1c1c20' ? 28 : -30);
        c.fillRect(X - 5, Y - 9, 11, 1);
        pad(c, kit, X - 8 - step, Y - 9);
        pad(c, kit, X + 1 + step, Y - 9 - (step ? 1 : 0));
        helmet(c, kit, X - 5, Y - 25);
        // La mano del palo y la manopla.
        if (dive) {
            limb(c, X + 4, Y - 13, X + 5, Y - 27, 5, OUTLINE);
            limb(c, X + 4, Y - 13, X + 5, Y - 26, 3, own.shirt);
        } else drawHockeyStick(c, X + 9, Y - 13, X + 12, Y - 2, grip);
        const [gx, gy] = dive ? [X + 5, Y - 29] : [X + 9, Y - 11];
        for (const [px, py] of [[gx, gy], [X - 9, Y - 13]]) {
            c.fillStyle = OUTLINE;
            c.fillRect(px - 3, py - 3, 7, 7);
            c.fillStyle = glove;
            c.fillRect(px - 2, py - 2, 5, 5);
            c.fillStyle = '#f7f7f2';
            c.fillRect(px - 2, py - 2, 5, 1);
        }
    };
    if (pose !== 'tirada') return draw(ctx, ACTION.x, ACTION.y, pose === 'arco1' ? 1 : 0, false);
    const [cv, c] = canvasOf(28, 36);
    if (!c) return;
    draw(c, 14, 35, 0, true);
    ctx.save();
    ctx.translate(ACTION.x - 16, ACTION.y - 20);
    ctx.rotate(Math.PI / 2);
    ctx.drawImage(cv, 0, -36);
    ctx.restore();
}

const actions = new Map<string, HTMLCanvasElement>();
/** Cada partido arma los suyos: así los de los rivales anteriores no quedan en memoria. */
export const resetActions = () => actions.clear();

/**
 * La jugadora lista para dibujar, mirando a la derecha, con sombra y reflejo. `rim` es el borde claro de
 * las camisetas que se pierden contra el azul del agua.
 */
export function actionSprite(look: Look, kit: Kit, pose: Pose, grip: string, rim: string | null): HTMLCanvasElement {
    const key = `${keyOf(look, kit)}|${pose}|${grip}${rim ?? ''}`;
    const hit = actions.get(key);
    if (hit) return hit;
    const { w, h, x, y } = ACTION;
    const [body, bc] = canvasOf(w, h);
    const [cv, ctx] = canvasOf(w, h);
    if (!bc || !ctx) return cv;
    if (pose === 'arco0' || pose === 'arco1' || pose === 'tirada') paintKeeper(bc, look, kit, pose, grip);
    else paintField(bc, look, kit, pose, grip);
    const lying = pose === 'suelo' || pose === 'tirada';
    // Reflejo en la cancha mojada: se va perdiendo hacia abajo.
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, y, w, h - y);
    ctx.clip();
    ctx.globalAlpha = 0.2;
    ctx.scale(1, -1);
    ctx.drawImage(body, 0, -2 * y);
    ctx.restore();
    ctx.globalCompositeOperation = 'destination-out';
    for (let r = 0; r < h - y; r++) {
        ctx.fillStyle = `rgba(0,0,0,${Math.min(1, r / 12)})`;
        ctx.fillRect(0, y + r, w, 1);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(4,14,34,0.42)';
    const r = lying ? 14 : 7;
    ctx.fillRect(x - r, y - 1, r * 2 + 1, 2);
    ctx.fillRect(x - r + 2, y - 2, r * 2 - 3, 4);
    if (rim) {
        const [tint, tc] = canvasOf(w, h);
        if (tc) {
            tc.drawImage(body, 0, 0);
            tc.globalCompositeOperation = 'source-in';
            tc.fillStyle = rim;
            tc.fillRect(0, 0, w, h);
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, -1], [0, 1]]) ctx.drawImage(tint, dx, dy);
        }
    }
    ctx.drawImage(body, 0, 0);
    actions.set(key, cv);
    return cv;
}

/** La bocha: amarilla, con contorno oscuro y sombra en el piso según la altura. */
export function drawHockeyBall(ctx: Ctx, x: number, y: number, z: number) {
    const lift = Math.round(z * 7);
    ctx.fillStyle = 'rgba(4,14,34,0.5)';
    ctx.fillRect(x - 2, y, 5, 1);
    if (lift > 3) ctx.fillRect(x - 1, y + 1, 3, 1);
    const by = y - lift - 2;
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(x - 3, by - 1, 7, 3);
    ctx.fillRect(x - 2, by - 2, 5, 5);
    ctx.fillRect(x - 1, by - 3, 3, 7);
    ctx.fillStyle = '#ffe32e';
    ctx.fillRect(x - 2, by - 1, 5, 3);
    ctx.fillRect(x - 1, by - 2, 3, 5);
    ctx.fillStyle = '#fffde0';
    ctx.fillRect(x - 1, by - 1, 2, 1);
    ctx.fillStyle = '#d99a14';
    ctx.fillRect(x, by + 2, 2, 1);
}
