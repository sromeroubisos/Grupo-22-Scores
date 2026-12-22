/*
 * El arco de frente: córner corto, penal y definición. Se mira desde atrás de la que remata.
 * Acá solo se dibuja; la mira, el vuelo y la atajada los decide el motor.
 */
import type { Duel, HockeyMatch, Side } from './engine.ts';
import { clamp } from './random.ts';
import { CROWD_H, GOLD, luz, PALETAS, pixelText, VIEW_H, type Clima } from './escenario.ts';
import { ACTION, actionSprite, canvasOf, drawHockeyStick, limb, OUTLINE } from './sprites.ts';
import { HAIR_COLORS, shade, SKIN_TONES, type Kit } from '../rugby-seven/sprites.ts';

type Ctx = CanvasRenderingContext2D;

/** El arco en pantalla: entra completo en un lienzo de 300 de ancho. */
export const ARCO = { w: 236, h: 104, y: 92 } as const;
const FLOOR = ARCO.y + ARCO.h;
const SPOT_Y = 246;

export interface DuelScene {
    m: HockeyMatch;
    d: Duel;
    w: number;
    kits: [Kit, Kit];
    crowd: HTMLCanvasElement;
    clima: Clima;
    font: string;
    time: number;
    /** Tiempo desde que terminó el tiro. */
    since: number;
    calm: boolean;
    /** Cómo le fue a cada una en la definición. */
}

function disc(ctx: Ctx, x: number, y: number, r: number, color: string) {
    ctx.fillStyle = color;
    for (let k = -r; k <= r; k++) {
        const half = Math.round(Math.sqrt(r * r - k * k + r * 0.6));
        ctx.fillRect(x - half, y + k, half * 2 + 1, 1);
    }
}

function bigBall(ctx: Ctx, x: number, y: number, r: number) {
    disc(ctx, x, y, r + 1, OUTLINE);
    disc(ctx, x, y, r, '#ffe32e');
    if (r < 3) return;
    ctx.fillStyle = '#d99a14';
    ctx.fillRect(x - Math.round(r * 0.5), y + r - 1, r, 1);
    ctx.fillStyle = '#fffde0';
    ctx.fillRect(x - Math.round(r * 0.5), y - Math.round(r * 0.6), Math.max(1, Math.round(r * 0.5)), Math.max(1, Math.round(r * 0.35)));
}

let back: { key: string; cv: HTMLCanvasElement } | null = null;
export const resetDuel = () => {
    back = null;
};

/** Fondo fijo: carteles, piso y el arco sin la red. */
function backdrop(w: number, clima: Clima, font: string) {
    const key = `${w}|${clima}`;
    if (back?.key === key) return back.cv;
    const [cv, ctx] = canvasOf(w, VIEW_H);
    back = { key, cv };
    if (!ctx) return cv;
    const pal = PALETAS[clima];
    const x0 = Math.round(w / 2 - ARCO.w / 2);
    // Carteles detrás del arco.
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(0, 74, w, 26);
    const ads = ['HOCKEY ARGENTO', 'G22 SCORES'];
    for (let k = -2; k < 3; k++) {
        const x = Math.round(w / 2 - 80 + k * 162);
        ctx.fillStyle = k % 2 ? '#0e3a70' : '#12141c';
        ctx.fillRect(x, 76, 160, 22);
        const t = pixelText(ads[Math.abs(k) % 2], k % 2 ? '#8fb6e6' : '#a98c1e', font, 16);
        ctx.drawImage(t, x + Math.round((160 - t.width) / 2), 78);
    }
    ctx.fillStyle = pal.runoff[1];
    ctx.fillRect(0, 100, w, FLOOR - 100);
    ctx.fillStyle = pal.runoff[0];
    for (let y = 100, k = 6; y < FLOOR; y += k * 2, k += 4) ctx.fillRect(0, y, w, k);
    // El agua, en franjas que se ensanchan hacia vos.
    ctx.fillStyle = pal.turf[1];
    ctx.fillRect(0, FLOOR - 6, w, VIEW_H);
    ctx.fillStyle = pal.turf[0];
    for (let y = FLOOR + 6, k = 6; y < VIEW_H; y += k * 2, k += 5) ctx.fillRect(0, y, w, k);
    ctx.fillStyle = pal.shine;
    for (let k = 0; k < 40; k++) ctx.fillRect((k * 397) % w, FLOOR + 4 + ((k * 61) % 70), 8 + (k % 4) * 6, 1);
    ctx.fillStyle = '#f2f7fd';
    ctx.fillRect(0, FLOOR - 1, w, 3);
    ctx.fillRect(Math.round(w / 2) - 9, SPOT_Y + 6, 18, 3);
    // Adentro del arco, oscuro: la bocha y la arquera se recortan.
    ctx.fillStyle = '#0d1a30';
    ctx.fillRect(x0, ARCO.y, ARCO.w, ARCO.h);
    ctx.fillStyle = '#12233f';
    ctx.fillRect(x0 + 14, ARCO.y + 10, ARCO.w - 28, ARCO.h - 24);
    ctx.fillStyle = '#16365f';
    ctx.fillRect(x0, FLOOR - 15, ARCO.w, 14);
    ctx.fillStyle = '#2f64a8';
    ctx.fillRect(x0, FLOOR - 15, ARCO.w, 2);
    return cv;
}

/** La red, con el bulto donde pegó la bocha. */
function net(ctx: Ctx, x0: number, hit: { x: number; y: number; amp: number } | null) {
    const pull = (x: number, y: number): [number, number] => {
        if (!hit) return [x, y];
        const dx = x - hit.x;
        const dy = y - hit.y;
        const g = hit.amp * Math.exp(-(dx * dx + dy * dy) / 700);
        return [x + dx * g * 0.09, y + dy * g * 0.09 + g * 0.8];
    };
    ctx.fillStyle = 'rgba(255,255,255,0.24)';
    ctx.beginPath();
    for (let x = x0 + 7; x < x0 + ARCO.w; x += 9) {
        for (let y = ARCO.y; y < FLOOR - 15; y += 3) {
            const [a, b] = pull(x, y);
            ctx.rect(Math.round(a), Math.round(b), 1, 3);
        }
    }
    for (let y = ARCO.y + 7; y < FLOOR - 15; y += 9) {
        for (let x = x0; x < x0 + ARCO.w; x += 4) {
            const [a, b] = pull(x, y);
            ctx.rect(Math.round(a), Math.round(b), 4, 1);
        }
    }
    ctx.fill();
}

function posts(ctx: Ctx, x0: number) {
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(x0 - 7, ARCO.y - 7, ARCO.w + 14, 8);
    ctx.fillRect(x0 - 7, ARCO.y - 7, 8, ARCO.h + 9);
    ctx.fillRect(x0 + ARCO.w - 1, ARCO.y - 7, 8, ARCO.h + 9);
    ctx.fillStyle = '#f7f7f7';
    ctx.fillRect(x0 - 6, ARCO.y - 6, ARCO.w + 12, 6);
    ctx.fillRect(x0 - 6, ARCO.y - 6, 6, ARCO.h + 7);
    ctx.fillRect(x0 + ARCO.w, ARCO.y - 6, 6, ARCO.h + 7);
    ctx.fillStyle = '#c3c8d6';
    ctx.fillRect(x0 - 1, ARCO.y - 1, ARCO.w + 2, 1);
    ctx.fillRect(x0 - 2, ARCO.y, 1, ARCO.h);
    ctx.fillRect(x0 + ARCO.w + 4, ARCO.y, 1, ARCO.h);
}

/**
 * La arquera de frente. (tx, ty) es el centro de lo que tapa: guantes, pads y cuerpo cubren más o menos
 * lo mismo que cuenta el motor como atajada.
 */
function bigKeeper(ctx: Ctx, tx: number, ty: number, dive: number, kit: Kit, mine: boolean, time: number, mid: number) {
    const body = kit.shirt2 === '#1c1c20' ? '#33343e' : luz(kit.shirt2) > 170 ? shade(kit.shirt, luz(kit.shirt) > 80 ? -70 : 45) : kit.shirt2;
    // Arriba y contra los palos llegan los guantes; el cuerpo queda adentro del arco.
    const up = clamp((134 - ty) / 34, 0, 1);
    const cx = Math.round(mid + (tx - mid) * 0.86);
    const cy = ty + Math.round(up * 26);
    const low = clamp((cy - 166) / 26, 0, 1); // abajo, abre las piernas
    const air = Math.max(0, 164 - cy);
    const foot = FLOOR + 5 - air;
    const sway = dive === 0 ? Math.round(Math.sin(time * 5) * 1.2) : 0;
    const hx = cx + sway + dive * 17;
    const hy = cy - 25 + low * 7 + Math.abs(dive) * 9;
    const hip: [number, number] = [cx - dive * 8, Math.min(foot - 18, cy + 7)];
    const spread = 11 + low * 13;
    const gloveC = mine ? GOLD : shade(kit.shirt, 25);
    ctx.fillStyle = 'rgba(4,14,34,0.45)';
    ctx.fillRect(cx - 28, FLOOR + 4, 56, 3);
    // Pads.
    for (const s of [-1, 1]) {
        const lift = s === Math.sign(-dive) ? Math.abs(dive) * 12 : 0;
        const fx = cx - dive * 15 + s * spread;
        const fy = foot - lift;
        limb(ctx, hip[0] + s * 6, hip[1], fx, fy - 8, 17, OUTLINE);
        limb(ctx, hip[0] + s * 6, hip[1], fx, fy - 8, 15, '#f7f7f2');
        limb(ctx, hip[0] + s * 6 + 5, hip[1] + 2, fx + 5, fy - 8, 3, '#c3c8d6');
        ctx.fillStyle = kit.shirt;
        ctx.fillRect(Math.round(fx) - 7, Math.round(fy) - 14, 15, 3);
        ctx.fillRect(Math.round((hip[0] + s * 6 + fx) / 2) - 7, Math.round((hip[1] + fy - 8) / 2) - 3, 15, 2);
        ctx.fillStyle = OUTLINE;
        ctx.fillRect(Math.round(fx) - 9, Math.round(fy) - 4, 19, 6);
        ctx.fillStyle = shade(kit.shirt, -20);
        ctx.fillRect(Math.round(fx) - 8, Math.round(fy) - 3, 17, 4);
    }
    // Pechera.
    limb(ctx, hx, hy + 17, hip[0], hip[1] - 5, 29, OUTLINE);
    limb(ctx, hx, hy + 17, hip[0], hip[1] - 5, 27, body);
    limb(ctx, hx, hy + 14, hx, hy + 15, 13, shade(body, 22));
    limb(ctx, hip[0] - 1, hip[1] - 1, hip[0] + 1, hip[1] - 1, 13, shade(body, -26));
    // Brazos y guantes: abiertos, y el del lado de la volada va a buscar.
    for (const s of [-1, 1]) {
        const lead = dive !== 0 && s === Math.sign(dive);
        const gx = lead ? tx + dive * 24 : tx + s * (28 - up * 10) - dive * 4;
        const gy = lead ? ty - 6 - up * 8 : ty - 5 - up * 10 - Math.abs(dive) * 14 + (dive === 0 ? Math.round(Math.sin(time * 5 + s)) : 0);
        limb(ctx, hx + s * 11, hy + 14, gx, gy, 11, OUTLINE);
        limb(ctx, hx + s * 11, hy + 14, gx, gy, 9, body);
        if (s === 1) drawHockeyStick(ctx, gx - 2, gy - 8, gx + 5, gy + 24, '#33343e', false, 3);
        ctx.fillStyle = OUTLINE;
        ctx.fillRect(Math.round(gx) - 8, Math.round(gy) - 9, 17, 18);
        ctx.fillStyle = gloveC;
        ctx.fillRect(Math.round(gx) - 7, Math.round(gy) - 8, 15, 16);
        ctx.fillStyle = shade(gloveC, 60);
        ctx.fillRect(Math.round(gx) - 7, Math.round(gy) - 8, 15, 2);
        ctx.fillStyle = shade(gloveC, -50);
        for (const k of [-3, 1, 5]) ctx.fillRect(Math.round(gx) + k, Math.round(gy) - 4, 1, 8);
    }
    // Casco con reja.
    const x = Math.round(hx);
    const y = Math.round(hy);
    disc(ctx, x, y, 12, OUTLINE);
    disc(ctx, x, y, 11, kit.shirt);
    ctx.fillStyle = shade(kit.shirt, 45);
    ctx.fillRect(x - 6, y - 9, 8, 2);
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(x - 8, y - 3, 17, 11);
    ctx.fillStyle = '#d9a27c';
    ctx.fillRect(x - 7, y - 2, 15, 9);
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(x - 4, y, 2, 3);
    ctx.fillRect(x + 3, y, 2, 3);
    ctx.fillStyle = '#e4e7ef';
    for (const k of [-7, -1, 1, 7]) ctx.fillRect(x + k, y - 3, 1, 11);
    ctx.fillRect(x - 8, y - 3, 17, 1);
    ctx.fillRect(x - 8, y + 4, 17, 1);
}

/** La que remata, de espaldas, con el palo atrás de la bocha. */
function shooter(ctx: Ctx, s: DuelScene, at: number, swing: number) {
    const { d, m } = s;
    const team = d.side === 0 ? m.cfg.home : m.cfg.away;
    const kit = s.kits[d.side];
    const look = team.looks[d.shooter.i];
    const skin = SKIN_TONES[look.skin % SKIN_TONES.length];
    const hair = HAIR_COLORS[look.hair % HAIR_COLORS.length];
    const y = VIEW_H + 2;
    const bob = swing === 0 ? Math.round(Math.sin(s.time * 4)) : 0;
    ctx.fillStyle = 'rgba(4,14,34,0.45)';
    ctx.fillRect(at - 20, y - 6, 44, 4);
    for (const [a, b] of [[-6, -11], [6, 12]]) {
        limb(ctx, at + a, y - 24, at + b, y - 6, 9, OUTLINE);
        limb(ctx, at + a, y - 24, at + b, y - 6, 7, skin);
        limb(ctx, at + (a + b) / 2 + 1, y - 14, at + b, y - 6, 7, kit.socks);
    }
    // Antes de pegar acomoda el cuerpo para un lado: es la pista de la que ataja.
    const lean = swing === 0 ? Math.sign(d.look) : 0;
    const x = at + lean * 9;
    const ty = y - 47 + bob;
    // Pollera o short, y la camiseta con el número.
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(x - 14, ty + 20, 29, 11);
    ctx.fillStyle = kit.shorts;
    ctx.fillRect(x - 13, ty + 20, 27, 9);
    ctx.fillStyle = shade(kit.shorts, kit.shorts === '#1c1c20' ? 24 : -30);
    for (const k of look.fem ? [-9, -4, 1, 6, 11] : [0]) ctx.fillRect(x + k, ty + 21, 1, 8);
    // Brazos y palo: atrás en la carga, adelante después del golpe.
    const hx = x + 14 + swing * 6;
    const hy = ty + 22 - swing * 8;
    const [ex, ey] = swing > 0 ? [x + 34 + swing * 6, y - 26 - swing * 34] : [x + 25, y - 7];
    limb(ctx, x + 9, ty + 7, hx, hy, 8, OUTLINE);
    limb(ctx, x - 8, ty + 7, hx - 2, hy + 3, 8, OUTLINE);
    limb(ctx, x - 8, ty + 7, hx - 2, hy + 3, 6, skin);
    drawHockeyStick(ctx, hx - 3, hy - 5, ex, ey, kit.shirt2, swing > 0.4, 3);
    limb(ctx, x + 9, ty + 7, hx, hy, 6, skin);
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(x - 13, ty + 1, 27, 20);
    ctx.fillRect(x - 10, ty - 1, 21, 3);
    ctx.fillStyle = kit.shirt;
    ctx.fillRect(x - 12, ty + 2, 25, 18);
    ctx.fillRect(x - 9, ty, 19, 3);
    if (kit.pattern !== 'liso') {
        ctx.fillStyle = kit.shirt2;
        if (kit.pattern === 'bastones') for (const k of [-9, -3, 3, 9]) ctx.fillRect(x + k - 1, ty + 2, 3, 18);
        else if (kit.pattern === 'cuartos') {
            ctx.fillRect(x - 12, ty + 2, 12, 9);
            ctx.fillRect(x, ty + 11, 13, 9);
        } else for (const k of kit.pattern === 'aros' ? [3, 9, 15] : [8]) ctx.fillRect(x - 12, ty + k, 25, 3);
    }
    const num = pixelText(String([1, 4, 5, 8, 10, 9, 11][d.shooter.i] ?? 10), kit.pattern === 'liso' ? kit.shirt2 : OUTLINE, s.font, 16);
    ctx.drawImage(num, x - Math.floor(num.width / 2), ty + 1);
    // La nuca.
    const cy = ty - 9 + Math.abs(lean) * 2;
    const nx = x + 1 + lean * 7;
    disc(ctx, nx, cy, 11, OUTLINE);
    disc(ctx, nx, cy, 10, look.fem || look.style !== 7 ? hair : skin);
    ctx.fillStyle = shade(hair, 38);
    ctx.fillRect(nx - 6, cy - 7, 9, 2);
    if (look.fem) {
        const wag = Math.round(Math.sin(s.time * 6) * 2);
        limb(ctx, nx, cy, nx + wag - lean * 6, cy + 17, 8, OUTLINE);
        limb(ctx, nx, cy, nx + wag - lean * 6, cy + 16, 6, shade(hair, -22));
        ctx.fillStyle = kit.shirt2;
        ctx.fillRect(nx - 4, cy, 9, 3);
    } else {
        ctx.fillStyle = skin;
        ctx.fillRect(nx - 6, cy + 6, 13, 4);
    }
}

/** Las que salen a tapar el corto: arrancan chiquitas en los palos y se te vienen encima. */
function rushers(ctx: Ctx, s: DuelScene, x0: number) {
    const { d, m } = s;
    const side: Side = d.side === 0 ? 1 : 0;
    const team = side === 0 ? m.cfg.home : m.cfg.away;
    const q = d.stage === 'set' ? 0 : clamp(1 - d.left / 3.4, 0, 1);
    const blocked = d.result === 'tapada';
    [1, 2].forEach((i) => {
        const right = i === 2;
        const scale = blocked && right ? 3 : q < 0.38 ? 1 : q < 0.76 ? 2 : 3;
        const from = right ? x0 + ARCO.w + 14 : x0 - 14;
        const to = right ? s.w / 2 + 92 : s.w / 2 - 92;
        const x = Math.round(blocked && right ? s.w / 2 + 16 : from + (to - from) * q);
        const y = Math.round(FLOOR + 5 + q * 62);
        const pose = blocked && right ? 'barrer' : d.stage === 'set' ? 'quieta' : (['run0', 'run1', 'run2', 'run3'] as const)[Math.floor(s.time * 11 + i) % 4];
        const img = actionSprite(team.looks[i], s.kits[side], pose, OUTLINE, null);
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(right ? -1 : 1, 1);
        ctx.drawImage(img, -ACTION.x * scale, -ACTION.y * scale, ACTION.w * scale, ACTION.h * scale);
        ctx.restore();
    });
}

/** La mira: línea con borde oscuro para que se vea arriba de la arquera, y la cruz en el cruce. */
function aimLines(ctx: Ctx, d: Duel, X: (v: number) => number, Y: (v: number) => number) {
    const ok = Math.abs(d.x) < 0.97 && (d.stage === 'aimX' || d.z < 0.97);
    const color = ok ? '#ffe32e' : '#ff5d4f';
    const x = X(d.x);
    const top = ARCO.y - 12;
    const tall = ARCO.h + 15;
    ctx.fillStyle = 'rgba(8,8,14,0.8)';
    ctx.fillRect(x - 2, top, 5, tall);
    ctx.fillStyle = color;
    ctx.fillRect(x - 1, top, 3, tall);
    for (let k = 0; k < 6; k++) {
        ctx.fillRect(x - 5 + k, top - 6 + k, 11 - k * 2, 1);
        ctx.fillRect(x - 5 + k, top + tall + 5 - k, 11 - k * 2, 1);
    }
    if (d.stage !== 'aimZ') return;
    const y = Y(d.z);
    ctx.fillStyle = 'rgba(8,8,14,0.8)';
    ctx.fillRect(x - 19, y - 2, 39, 5);
    disc(ctx, x, y, 8, 'rgba(8,8,14,0.8)');
    disc(ctx, x, y, 6, color);
    disc(ctx, x, y, 4, '#12141c');
    ctx.fillStyle = color;
    ctx.fillRect(x - 18, y - 1, 37, 3);
    ctx.fillRect(x - 1, y - 8, 3, 17);
}

export function drawDuel(ctx: Ctx, s: DuelScene) {
    const { d, m, w } = s;
    const x0 = Math.round(w / 2 - ARCO.w / 2);
    const X = (v: number) => Math.round(w / 2 + (v * ARCO.w) / 2);
    const Y = (v: number) => Math.round(FLOOR - v * ARCO.h);
    ctx.drawImage(s.crowd, 60, 0, Math.ceil(w / 2), CROWD_H, 0, -8, Math.ceil(w / 2) * 2, CROWD_H * 2);
    ctx.drawImage(backdrop(w, s.clima, s.font), 0, 0);
    const scored = d.result === 'gol';
    net(ctx, x0, d.stage === 'out' && scored ? { x: X(d.x), y: Y(d.z), amp: s.calm ? 5 : 9 * Math.exp(-s.since * 1.6) * (0.65 + 0.35 * Math.cos(s.since * 17)) + 3 } : null);

    const def: Side = d.side === 0 ? 1 : 0;
    const iKeep = d.side === 1 && !m.cfg.auto;
    const flying = d.stage === 'fly' || d.stage === 'out';
    const q = d.stage === 'out' ? 1 : d.stage === 'fly' ? clamp(1 - d.t / d.fly, 0, 1) : 0;
    const startX = Math.round(w / 2) + 4;
    let bx = Math.round(startX + (X(d.x) - startX) * q);
    let by = Math.round(SPOT_Y + (Y(d.z) - SPOT_Y) * q);
    let r = Math.round(8 - q * 3);
    if (d.stage === 'out') {
        const t = Math.min(1, s.since * 2.2);
        if (d.result === 'gol') by = Math.round(by + (FLOOR - 6 - by) * Math.min(1, Math.max(0, s.since - 0.25) * 2) ** 2);
        else if (d.result === 'atajada') {
            bx = Math.round(bx + (d.x >= 0 ? 1 : -1) * t * 34);
            by = Math.round(by + t * t * (FLOOR + 14 - by));
        } else if (d.result === 'afuera') {
            by = Math.round(by - t * 14);
            r = Math.max(3, r - Math.round(t * 2));
        } else {
            bx = startX + Math.round(t * 60);
            by = SPOT_Y + 4;
            r = 8;
        }
    }
    const behind = d.stage === 'out' && (scored || d.result === 'afuera');
    if (behind) bigBall(ctx, bx, by, r);
    // La arquera juega adelante de la línea: los palos quedan atrás de los guantes.
    posts(ctx, x0);
    if (behind && !scored && (Math.abs(d.x) > 0.97 || d.z > 0.97)) bigBall(ctx, bx, by, r);
    const kx = X(d.kx);
    const ky = Y(d.kz);
    const dive = flying && !(iKeep && d.stage === 'fly') ? clamp(d.kx * 1.3, -1, 1) : iKeep ? clamp(m.input.x * 0.45, -1, 1) : 0;
    bigKeeper(ctx, kx, ky, dive, s.kits[def], def === 0 && !m.cfg.auto, s.time, w / 2);
    const aiming = (d.stage === 'aimX' || d.stage === 'aimZ') && d.side === 0 && !m.cfg.auto;
    if (d.kind === 'corto') rushers(ctx, s, x0);
    if (iKeep && d.stage !== 'out') {
        // Hasta acá llegás: cuatro esquinas, sin tapar la bocha.
        const pulse = s.calm ? 0 : Math.round(Math.sin(s.time * 6) + 1);
        ctx.fillStyle = GOLD;
        for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
            const cx = kx + sx * (34 + pulse);
            const cy = Math.min(FLOOR + 6, ky + sy * (42 + pulse));
            ctx.fillRect(sx < 0 ? cx : cx - 8, cy, 9, 2);
            ctx.fillRect(cx, sy < 0 ? cy : cy - 7, 2, 9);
        }
    }
    const swing = d.stage === 'fly' ? clamp(q * 3, 0.15, 1) : d.stage === 'out' && d.result !== 'tapada' ? 1 : 0;
    // Cuando la bocha ya salió vuela por detrás de quien remata; antes, está adelante de sus pies.
    const gone = flying && q > 0.1;
    if (!gone) shooter(ctx, s, startX - 34, swing);
    if (d.stage === 'fly') {
        // Estela.
        for (let k = 3; k > 0; k--) {
            const p = Math.max(0, q - k * 0.07);
            ctx.globalAlpha = 0.34 - k * 0.08;
            disc(ctx, Math.round(startX + (X(d.x) - startX) * p), Math.round(SPOT_Y + (Y(d.z) - SPOT_Y) * p), Math.round(7 - p * 3), '#ffe32e');
        }
        ctx.globalAlpha = 1;
    }
    if (!behind) {
        ctx.fillStyle = 'rgba(4,14,34,0.45)';
        if (q < 0.15) ctx.fillRect(bx - 8, SPOT_Y + 8, 17, 2);
        bigBall(ctx, bx, by, r);
    }
    if (gone) shooter(ctx, s, startX - 34, swing);
    if (d.stage === 'out' && d.result === 'atajada' && s.since < 0.35) {
        ctx.fillStyle = '#fffde0';
        for (let k = 0; k < 8; k++) {
            const a = (k * Math.PI) / 4;
            const o = 14 + s.since * 60;
            ctx.fillRect(Math.round(X(d.x) + Math.cos(a) * o), Math.round(Y(d.z) + Math.sin(a) * o), 3, 3);
        }
    }

    if (aiming) {
        // Lo que falta para que te tapen, debajo del arco y arriba de las corredoras.
        const left = clamp(d.left / (d.kind === 'corto' ? 3.4 : 5), 0, 1);
        const y = FLOOR + 9;
        ctx.fillStyle = OUTLINE;
        ctx.fillRect(x0 - 2, y, ARCO.w + 4, 8);
        ctx.fillStyle = '#2b3550';
        ctx.fillRect(x0, y + 2, ARCO.w, 4);
        ctx.fillStyle = d.kind === 'corto' ? (d.risk <= 0 ? '#4fce6b' : d.risk < 0.2 ? GOLD : '#ff5d4f') : left > 0.5 ? '#4fce6b' : left > 0.25 ? GOLD : '#ff5d4f';
        ctx.fillRect(x0, y + 2, Math.round(ARCO.w * left), 4);
    }
    if (aiming) aimLines(ctx, d, X, Y);
}
