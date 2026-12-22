/*
 * Dibuja un partido de hockey sobre un canvas de 270 px de alto, que la vista escala en píxeles duros.
 * Lo quieto (cancha, tribuna, arcos) y las jugadoras salen de lienzos ya armados: por cuadro hay unas
 * pocas decenas de copias, no miles de rectángulos.
 */
import { CY, GOAL_HALF, L, W, type HockeyMatch, type Player } from './engine.ts';
import { clamp } from './random.ts';
import { drawDuel, resetDuel } from './duelo.ts';
import {
    climaDe, CROWD_H, GOAL_TALL, goalAnchor, GOLD, GROUND_X, GROUND_Y, luz, makeAreaGlow, makeCrowd, makeFlag, makeGoal, makeGround, PALETAS, pixelText, PX, PY,
    resetTexts, TOP, VIEW_H, type Clima, type Colores, type GoalArt,
} from './escenario.ts';
import { ACTION, actionSprite, canvasOf, drawHockeyBall, OUTLINE, resetActions, SPRITE_H, type Pose } from './sprites.ts';
import type { Kit } from '../rugby-seven/sprites.ts';

export { VIEW_H };

type Ctx = CanvasRenderingContext2D;

function far(a: string, b: string) {
    const x = parseInt(a.slice(1), 16);
    const y = parseInt(b.slice(1), 16);
    return Math.hypot(((x >> 16) & 255) - ((y >> 16) & 255), ((x >> 8) & 255) - ((y >> 8) & 255), (x & 255) - (y & 255));
}

/** Si las dos camisetas se confunden, la visita juega con la alternativa. */
export function awayKit(home: Kit, away: Kit): Kit {
    if (far(home.shirt, away.shirt) > 115) return away;
    const shirt = [away.shirt2, '#f4f4f4', '#1c1c20', '#f0c419'].find((c) => far(home.shirt, c) > 115) ?? '#f4f4f4';
    return { ...away, shirt, shirt2: away.shirt, socks: shirt, pattern: 'liso' };
}

/** Gotas y papelitos. Las gotas viven en la cancha (x del mundo); los papelitos, en la pantalla. */
interface Bit {
    x: number;
    y: number;
    vx: number;
    vy: number;
    g: number;
    t: number;
    c: string;
    w: number;
    paper: boolean;
}

interface Item {
    y: number;
    kind: 'player' | 'ball' | 'back' | 'front' | 'flag';
    p: Player | null;
    n: number;
}

interface Stage {
    font: string;
    ground: HTMLCanvasElement;
    crowd: HTMLCanvasElement[];
    glow: ReturnType<typeof makeAreaGlow>;
    goals: GoalArt[][]; // [izquierda, derecha][red quieta, inflada, más inflada]
    flags: HTMLCanvasElement[];
    radar: HTMLCanvasElement;
    ring: HTMLCanvasElement;
    mate: HTMLCanvasElement;
}

const RADAR_W = 80;
const RADAR_H = 25;
const RUN: Pose[] = ['run0', 'run1', 'run2', 'run3'];

/** Anillo de píxeles bajo los pies. `dash` lo corta en cuatro. */
function ring(color: string, dash: boolean) {
    const [cv, ctx] = canvasOf(27, 13);
    if (!ctx) return cv;
    for (const [c, grow] of [[OUTLINE, 1], [color, 0]] as const) {
        ctx.fillStyle = c;
        for (let a = 0; a < 120; a++) {
            const t = (a * Math.PI) / 60;
            if (dash && a % 30 > 17) continue;
            ctx.fillRect(Math.round(13 + Math.cos(t) * 11) - grow, Math.round(6 + Math.sin(t) * 4.4) - grow, 1 + grow * 2, 1 + grow * 2);
        }
    }
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = `${color}30`;
    ctx.fillRect(6, 3, 15, 7);
    return cv;
}

export class Renderer {
    viewW = 480;
    fontFamily = 'monospace';
    /** Sin sacudidas ni lluvia de papelitos, para quien pidió menos movimiento. */
    calm = false;
    /** El pase está mantenido: se marca a quién le llega la bocha aérea. */
    long = false;
    /** Metros que la cámara puede mostrar detrás de cada fondo (hasta 21). */
    air = 5;
    readonly kits: [Kit, Kit];
    readonly clima: Clima;
    private cam = L / 2;
    private left = 0; // borde izquierdo de la vista, en píxeles del mundo
    private bits: Bit[] = [];
    private last = 0;
    private stage: Stage | null = null;
    private readonly items: Item[];
    private readonly rims: [string | null, string | null];
    private readonly grips: [string, string];
    private readonly swings: number[];
    private readonly steps: number[];
    private readonly hits: ('golpe' | 'empuje')[];
    private mateAt = 0;
    private mate: Player | null = null;
    private goalAt = -1;
    private outAt = -1;

    constructor(private m: HockeyMatch) {
        this.kits = [m.cfg.home.kit, awayKit(m.cfg.home.kit, m.cfg.away.kit)];
        this.clima = climaDe(m.cfg.seed);
        const turf = PALETAS[this.clima].turf[0];
        // Las camisetas azules se pierden contra el agua: llevan un borde claro.
        this.rims = this.kits.map((k) => (far(k.shirt, turf) < 105 ? '#d6e8ff' : null)) as [string | null, string | null];
        this.grips = this.kits.map((k) => (luz(k.shirt2) > 170 ? (luz(k.shirt) > 170 ? '#c8102e' : k.shirt) : k.shirt2)) as [string, string];
        this.swings = m.players.map(() => 0);
        this.steps = m.players.map(() => 0);
        this.hits = m.players.map(() => 'empuje');
        this.items = [
            ...m.players.map((p): Item => ({ y: 0, kind: 'player', p, n: 0 })),
            { y: 0, kind: 'ball', p: null, n: 0 },
            ...[0, 1].flatMap((n): Item[] => [{ y: CY - GOAL_HALF - 0.4, kind: 'back', p: null, n }, { y: CY + GOAL_HALF, kind: 'front', p: null, n }]),
            ...[0, 1, 2, 3].map((n): Item => ({ y: n < 2 ? 0 : W, kind: 'flag', p: null, n })),
        ];
        resetActions();
        resetTexts();
        resetDuel();
    }

    private build(): Stage {
        const { home, away } = this.m.cfg;
        const c: Colores = { home: home.kit.shirt, home2: home.kit.shirt2, away: this.kits[1].shirt, away2: this.kits[1].shirt2, homeShort: home.short, awayShort: away.short };
        const [radar, rc] = canvasOf(RADAR_W + 4, RADAR_H + 4);
        if (rc) {
            rc.fillStyle = OUTLINE;
            rc.fillRect(0, 0, RADAR_W + 4, RADAR_H + 4);
            rc.fillStyle = '#123765';
            rc.fillRect(1, 1, RADAR_W + 2, RADAR_H + 2);
            rc.fillStyle = 'rgba(255,255,255,0.34)';
            rc.fillRect(2 + RADAR_W / 2, 1, 1, RADAR_H + 2);
            for (let y = -8; y <= 8; y++) {
                const x = Math.round(Math.sqrt(1 - (y / 8.5) ** 2) * 14);
                rc.fillRect(1 + x, 14 + y, 1, 1);
                rc.fillRect(RADAR_W + 2 - x, 14 + y, 1, 1);
            }
        }
        return {
            font: this.fontFamily,
            ground: makeGround(this.clima, c, this.fontFamily),
            crowd: makeCrowd(this.clima, c, this.fontFamily),
            glow: makeAreaGlow(L),
            goals: [true, false].map((left) => [0, 3, 6].map((b) => makeGoal(left, b))),
            flags: makeFlag(luz(c.home) > 60 ? c.home : GOLD),
            radar,
            ring: ring(GOLD, false),
            mate: ring('#ffffff', true),
        };
    }

    /** Rehace los carteles y rótulos: se llama cuando terminó de cargar la tipografía. */
    refresh() {
        resetTexts();
        resetDuel();
        this.stage = null;
    }

    private sx(x: number) {
        return Math.round(x * PX) - this.left;
    }
    private sy(y: number) {
        return Math.round(TOP + y * PY);
    }

    draw(ctx: Ctx) {
        const m = this.m;
        if (!this.stage || this.stage.font !== this.fontFamily) this.stage = this.build();
        const st = this.stage;
        const dt = clamp(m.time - this.last, 0, 0.1);
        this.last = m.time;
        if (m.phase !== 'goal') this.goalAt = -1;
        else if (this.goalAt < 0) this.goalAt = m.time;
        if (m.duel?.stage !== 'out') this.outAt = -1;
        else if (this.outAt < 0) this.outAt = m.time;

        // La cámara mira un poco adelante de la jugada.
        const ev = this.goalAt >= 0 && m.time - this.goalAt > 0.6 ? m.log[m.log.length - 1] : null;
        const lead = m.ball.holder ? m.dirOf(m.ball.holder.side) * 5 : clamp(m.ball.vx * 0.22, -5, 5);
        const half = this.viewW / 2 / PX;
        const want = clamp(ev ? m.players[ev.side * 7 + ev.slot].x : m.ball.x + lead, half - this.air, L + this.air - half);
        this.cam += (want - this.cam) * clamp(dt * 4.5, 0, 1);
        this.left = Math.round(this.cam * PX - this.viewW / 2);
        this.effects(dt);

        ctx.imageSmoothingEnabled = false;
        const crowd = st.crowd[this.crowdFrame()];
        if (m.duel) {
            ctx.save();
            this.quake(ctx);
            drawDuel(ctx, {
                m, d: m.duel, w: this.viewW, kits: this.kits, crowd, clima: this.clima, font: this.fontFamily, time: m.time,
                since: this.outAt < 0 ? 0 : m.time - this.outAt, calm: this.calm,
            });
            this.papers(ctx);
            ctx.restore();
            if (this.clima === 'lluvia') this.rain(ctx);
            return;
        }

        ctx.save();
        this.quake(ctx);
        ctx.fillStyle = PALETAS[this.clima].stand;
        ctx.fillRect(-4, -4, this.viewW + 8, 10);
        ctx.drawImage(crowd, Math.round(this.left * 0.6) + 98, 0, this.viewW + 8, CROWD_H, -4, 0, this.viewW + 8, CROWD_H);
        ctx.drawImage(st.ground, this.left + GROUND_X - 4, 0, this.viewW + 8, st.ground.height, -4, GROUND_Y, this.viewW + 8, st.ground.height);

        const mine = !m.cfg.auto && m.phase === 'play' && m.ball.holder?.side === 0 && m.ball.holder.i > 0;
        const ready = mine && m.inCircle(0, m.ball.x, m.ball.y);
        if (ready) {
            ctx.globalAlpha = this.calm ? 0.85 : 0.7 + Math.sin(m.time * 7) * 0.3;
            ctx.drawImage(st.glow.cv, st.glow.x - this.left, st.glow.y);
            ctx.globalAlpha = 1;
        }
        this.glints(ctx);
        this.marks(ctx, st, mine);

        for (const it of this.items) if (it.kind === 'player' && it.p) it.y = this.spotOf(it.p).y;
        else if (it.kind === 'ball') it.y = m.ball.holder ? m.ball.holder.y + 0.05 + Math.max(0, m.ball.holder.fy) * 0.6 : m.ball.y + 0.05;
        this.items.sort((a, b) => a.y - b.y);
        for (const it of this.items) {
            if (it.kind === 'player' && it.p) this.player(ctx, it.p);
            else if (it.kind === 'ball') this.ball(ctx);
            else if (it.kind === 'flag') {
                const right = it.n % 2 === 1;
                ctx.drawImage(st.flags[Math.floor(m.time * 3 + it.n) % 2], this.sx(right ? L : 0) - 1, this.sy(it.y) - 15);
            } else this.goal(ctx, st, it.n, it.kind === 'back');
        }
        for (const b of this.bits) {
            if (b.paper) continue;
            ctx.fillStyle = b.c;
            ctx.fillRect(Math.round(b.x) - this.left, Math.round(b.y), b.w, b.w);
        }
        this.tags(ctx, mine, ready);
        this.papers(ctx);
        ctx.restore();
        if (this.clima === 'lluvia') this.rain(ctx);
        this.radar(ctx, st);
    }

    private quake(ctx: Ctx) {
        const { shake, time } = this.m;
        if (this.calm || shake <= 0.05) return;
        ctx.translate(Math.round(Math.sin(time * 90) * Math.min(3, shake)), Math.round(Math.cos(time * 70) * Math.min(3, shake) * 0.6));
    }

    /** La tribuna salta con un gol tuyo y se para cuando atacás cerca del área. */
    private crowdFrame() {
        const m = this.m;
        const mine = m.phase === 'goal' ? m.log[m.log.length - 1]?.side === 0 : m.duel?.result === 'gol' ? m.duel.side === 0 : m.phase === 'end' && m.score[0] > m.score[1];
        if (mine) return 4 + (Math.floor(m.time * (this.calm ? 4 : 9)) % 4);
        const hot = m.phase === 'play' && m.ball.holder?.side === 0 && m.ball.x > L - 26;
        return Math.floor(m.time * (hot ? 6 : 2.2)) % 4;
    }

    /* ---------------- gotas y papelitos ---------------- */

    private splash(x: number, y: number, n: number, power: number) {
        const max = this.calm ? 40 : 150;
        for (let i = 0; i < n && this.bits.length < max; i++) {
            const k = this.bits.length * 13 + i * 7 + Math.floor(this.m.time * 60);
            const a = ((k * 2.399) % 3.14) + 3.14;
            const v = power * (0.5 + ((k * 31) % 10) / 14);
            this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.9 - 8, g: 190, t: 0.24 + (k % 5) * 0.03, c: k % 3 ? '#d6ecff' : '#8fc4f5', w: k % 5 === 0 ? 2 : 1, paper: false });
        }
    }

    private effects(dt: number) {
        const m = this.m;
        const { ball, phase, duel } = m;
        const frame = Math.floor(m.time * 60);
        if (dt > 0 && !duel) {
            const speed = Math.hypot(ball.vx, ball.vy);
            // La bocha levanta una cola de agua.
            if (phase === 'play' && !ball.holder && ball.z <= 0.05 && speed > 10 && frame % 2 === 0) this.splash(ball.x * PX, this.sy(ball.y), speed > 20 ? 3 : 1, 22);
            m.players.forEach((p, i) => {
                const was = this.swings[i];
                this.swings[i] = p.swing;
                if (p.swing > was + 0.05) {
                    this.hits[i] = speed > 18.5 && ball.last === p ? 'golpe' : 'empuje';
                    this.splash(ball.x * PX, this.sy(ball.y), this.hits[i] === 'golpe' ? 14 : 5, this.hits[i] === 'golpe' ? 62 : 34);
                }
                const step = Math.floor(p.anim) % 4;
                if (step !== this.steps[i]) {
                    this.steps[i] = step;
                    if (phase === 'play' && p.off <= 0 && step % 2 === 0 && Math.hypot(p.vx, p.vy) > 5) this.splash(p.x * PX - Math.sign(p.vx) * 4, this.sy(p.y), 2, 26);
                }
                if ((p.dive > 0.44 || p.tackle > 0.26) && frame % 2 === 0) this.splash(p.x * PX, this.sy(p.y), 4, 46);
            });
        }
        const scored = phase === 'goal' ? m.log[m.log.length - 1]?.side : duel?.result === 'gol' ? duel.side : null;
        const since = phase === 'goal' ? m.time - this.goalAt : m.time - this.outAt;
        if (scored != null && dt > 0 && !this.calm && since < 1.5 && this.bits.length < 170) {
            const kit = this.kits[scored];
            const colors = [kit.shirt, kit.shirt2, '#f4f4f4', scored === 0 ? GOLD : kit.shirt];
            for (let i = 0; i < (scored === 0 ? 4 : 1); i++) {
                const k = frame * 7 + i * 137;
                this.bits.push({ x: (k * 71) % this.viewW, y: -4 - (k % 9), vx: ((k % 7) - 3) * 7, vy: 46 + (k % 5) * 16, g: 14, t: 2.6, c: colors[k % 4], w: k % 3 ? 2 : 3, paper: true });
            }
        }
        for (const b of this.bits) {
            b.t -= dt;
            b.vy += b.g * dt;
            b.x += (b.vx + (b.paper ? Math.sin(b.t * 9 + b.y * 0.1) * 16 : 0)) * dt;
            b.y += b.vy * dt;
        }
        if (this.bits.length) this.bits = this.bits.filter((b) => b.t > 0 && b.y < VIEW_H);
    }

    private papers(ctx: Ctx) {
        for (const b of this.bits) {
            if (!b.paper) continue;
            ctx.fillStyle = b.c;
            // Giran: a veces se ven de canto.
            ctx.fillRect(Math.round(b.x), Math.round(b.y), b.w, Math.sin(b.t * 11 + b.vx) > 0 ? b.w : 1);
        }
    }

    private rain(ctx: Ctx) {
        const t = this.calm ? 0 : this.m.time;
        ctx.fillStyle = 'rgba(214,232,255,0.34)';
        for (let k = 0; k < 70; k++) {
            const v = 250 + (k % 5) * 40;
            const y = (k * 97 + t * v) % (VIEW_H + 12);
            ctx.fillRect(Math.round((((k * 173 - y * 0.18) % this.viewW) + this.viewW) % this.viewW), Math.round(y) - 8, 1, 5 + (k % 3));
        }
    }

    /** Destellos que se prenden y apagan sobre el agua, y salpicones si llueve. */
    private glints(ctx: Ctx) {
        const t = this.m.time;
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        for (let k = 0; k < 22; k++) {
            const beat = Math.floor(t * 1.6 + k * 0.37);
            const phase = (t * 1.6 + k * 0.37) % 1;
            if (phase > 0.4) continue;
            const x = this.sx((k * 37 + beat * 53) % L);
            if (x < 0 || x > this.viewW) continue;
            const y = this.sy(1 + ((k * 23.7 + beat * 11) % (W - 2)));
            const w = phase < 0.1 || phase > 0.3 ? 2 : 4;
            ctx.fillRect(x - w / 2, y, w, 1);
            if (this.clima !== 'lluvia') continue;
            ctx.fillRect(x - 3, y - 1, 1, 1);
            ctx.fillRect(x + 3, y - 1, 1, 1);
        }
    }

    /* ---------------- marcas en el piso ---------------- */

    private marks(ctx: Ctx, st: Stage, mine: boolean) {
        const m = this.m;
        const c = m.ctrl;
        if (m.cfg.auto || m.phase === 'end' || m.phase === 'goal') return;
        // A quién iría el pase si lo soltás ahora.
        if (mine && m.ball.holder) {
            if (m.time > this.mateAt || m.time < this.mateAt - 1) {
                this.mateAt = m.time + 0.08;
                const h = m.ball.holder;
                this.mate = m['bestMate'](h, Math.hypot(m.input.x, m.input.y) > 0.3 ? m.input : { x: h.fx, y: h.fy }, this.long);
            }
            if (this.mate && m.charge === null) {
                const x0 = this.sx(c.x);
                const y0 = this.sy(c.y);
                const x1 = this.sx(this.mate.x);
                const y1 = this.sy(this.mate.y);
                const d = Math.hypot(x1 - x0, y1 - y0);
                ctx.fillStyle = 'rgba(255,255,255,0.5)';
                const slide = this.calm ? 0 : (m.time * 22) % 9;
                for (let o = 18 + slide; o < d - 14; o += 9) ctx.fillRect(Math.round(x0 + ((x1 - x0) * o) / d), Math.round(y0 + ((y1 - y0) * o) / d), 2, 1);
                ctx.drawImage(st.mate, x1 - 13, y1 - 7);
            }
        } else this.mate = null;
        const pulse = m.ball.holder === c || this.calm ? 0 : Math.round(Math.sin(m.time * 8));
        ctx.drawImage(st.ring, this.sx(c.x) - 13 - pulse, this.sy(c.y) - 7, 27 + pulse * 2, 13);
    }

    /** Nombre y flecha de la que manejás; flecha en el borde si la del pase quedó afuera de la vista. */
    private tags(ctx: Ctx, mine: boolean, ready: boolean) {
        const m = this.m;
        if (m.cfg.auto || m.phase === 'end' || m.phase === 'goal') return;
        const c = m.ctrl;
        const x = clamp(this.sx(c.x), 24, this.viewW - 24);
        const y = this.sy(c.y);
        const name = pixelText(m.cfg.home.names[c.i].split(' ').slice(1).join(' ').toUpperCase(), '#ffffff', this.fontFamily);
        const top = y - SPRITE_H - 17;
        ctx.fillStyle = 'rgba(5,10,20,0.8)';
        ctx.fillRect(x - Math.ceil(name.width / 2) - 3, top, name.width + 6, 10);
        ctx.fillStyle = GOLD;
        ctx.fillRect(x - Math.ceil(name.width / 2) - 3, top + 9, name.width + 6, 1);
        ctx.drawImage(name, x - Math.ceil(name.width / 2), top);
        for (let k = 0; k < 4; k++) {
            ctx.fillStyle = GOLD;
            ctx.fillRect(x - 3 + k, top + 11 + k, 7 - k * 2, 1);
        }
        if (mine && this.mate && m.charge === null) {
            const mx = this.sx(this.mate.x);
            if (mx < 4 || mx > this.viewW - 4) {
                const right = mx > this.viewW / 2;
                const my = this.sy(this.mate.y) - 10;
                for (const [color, g] of [[OUTLINE, 1], ['#ffffff', 0]] as const) {
                    ctx.fillStyle = color;
                    for (let k = 0; k < 6; k++) ctx.fillRect(right ? this.viewW - 5 - k - g : 4 + k - g, my - k - g, 1 + g * 2, k * 2 + 1 + g * 2);
                }
            }
        }
        if (m.charge !== null && !m.ball.holder) this.power(ctx, x, y, m.charge);
        if (m['first']) {
            const t = pixelText('DE PRIMERA', GOLD, this.fontFamily);
            ctx.fillStyle = 'rgba(5,10,20,0.8)';
            ctx.fillRect(x - Math.ceil(t.width / 2) - 3, this.under(y), t.width + 6, 10);
            ctx.drawImage(t, x - Math.ceil(t.width / 2), this.under(y));
        }
        if (mine && m.charge !== null && m.ball.holder) this.aim(ctx, m.ball.holder, m.charge, ready);
    }

    /** Lo que va abajo de la jugadora. Cerca de la banda de abajo taparía el radar: pasa arriba del nombre. */
    private under(y: number) {
        return y + 28 > VIEW_H - RADAR_H - 5 ? y - SPRITE_H - 38 : y + 7;
    }

    private power(ctx: Ctx, x: number, y: number, charge: number) {
        const top = this.under(y);
        ctx.fillStyle = OUTLINE;
        ctx.fillRect(x - 17, top, 35, 7);
        ctx.fillStyle = '#2b3550';
        ctx.fillRect(x - 16, top + 1, 33, 5);
        ctx.fillStyle = charge > 0.94 ? '#ff5d4f' : charge > 0.5 ? '#ffe32e' : '#4fce6b';
        ctx.fillRect(x - 16, top + 1, Math.round(33 * charge), 5);
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.fillRect(x + 15, top + 1, 1, 5);
    }

    /** Barra de potencia, línea hacia dónde va el tiro y a qué palo. */
    private aim(ctx: Ctx, p: Player, charge: number, ok: boolean) {
        const m = this.m;
        const x = this.sx(p.x);
        const y = this.sy(p.y);
        this.power(ctx, x, y, charge);
        const tx = this.sx(m.goalX(p.side));
        const ty = this.sy(CY + m.input.y * GOAL_HALF * 0.86);
        const bx = this.sx(m.ball.x);
        const by = this.sy(m.ball.y);
        const d = Math.hypot(tx - bx, ty - by) || 1;
        const color = ok ? '#ffe32e' : '#ff5d4f';
        for (let o = 10; o < d - 4; o += 8) {
            const px = Math.round(bx + ((tx - bx) * o) / d);
            const py = Math.round(by + ((ty - by) * o) / d);
            ctx.fillStyle = OUTLINE;
            ctx.fillRect(px - 1, py - 1, 5, 4);
            ctx.fillStyle = color;
            ctx.fillRect(px, py, 3, 2);
        }
        if (ok) {
            // Cruz en la boca del arco.
            ctx.fillStyle = OUTLINE;
            ctx.fillRect(tx - 6, ty - 6, 13, 3);
            ctx.fillRect(tx - 1, ty - 11, 3, 13);
            ctx.fillStyle = color;
            ctx.fillRect(tx - 5, ty - 5, 11, 1);
            ctx.fillRect(tx, ty - 10, 1, 11);
            return;
        }
        const t = pixelText('FUERA DEL ÁREA', '#ffb1a8', this.fontFamily);
        ctx.fillStyle = 'rgba(5,10,20,0.85)';
        ctx.fillRect(x - Math.ceil(t.width / 2) - 3, this.under(y) + 9, t.width + 6, 11);
        ctx.drawImage(t, x - Math.ceil(t.width / 2), this.under(y) + 9);
    }

    /* ---------------- arcos, bocha y jugadoras ---------------- */

    private goal(ctx: Ctx, st: Stage, n: number, back: boolean) {
        const x = this.sx(n === 0 ? 0 : L);
        if (x < -30 || x > this.viewW + 30) return;
        let bulge = 0;
        if (this.goalAt >= 0 && (this.m.ball.x > L / 2) === (n === 1)) {
            const t = this.m.time - this.goalAt;
            bulge = t < 0.12 ? 1 : t < 0.35 ? 2 : t < 0.6 ? 1 : t < 0.8 && !this.calm ? 2 : t < 1.1 ? 1 : 0;
        }
        const art = st.goals[n][bulge];
        ctx.drawImage(back ? art.back : art.front, x - goalAnchor(n === 0), this.sy(CY - GOAL_HALF) - GOAL_TALL - 2);
    }

    private ball(ctx: Ctx) {
        const b = this.m.ball;
        const h = b.holder;
        if (h && h.off <= 0) {
            // Pegada al palo de la que la lleva: dos toquecitos por zancada.
            const tap = Math.hypot(h.vx, h.vy) > 2 && Math.floor(h.anim) % 2 ? 1 : 0;
            const swap = h.dodge > 0 && Math.floor(h.dodge * 14) % 2 === 0;
            drawHockeyBall(ctx, this.sx(h.x) + this.face(h) * (swap ? 5 : 19 + tap), this.sy(h.y) + Math.round(h.fy * 1.5) + (swap ? 2 : 0), 0);
            return;
        }
        const x = this.sx(b.x);
        const y = this.sy(b.y);
        const speed = Math.hypot(b.vx, b.vy);
        if (speed > 9 && this.m.phase === 'play') {
            const n = speed > 20 ? 7 : 4;
            for (let k = n; k > 0; k--) {
                ctx.fillStyle = `rgba(255,248,190,${0.5 - k * 0.06})`;
                const w = k < 3 ? 3 : 2;
                ctx.fillRect(Math.round(x - (b.vx / speed) * k * 4) - 1, Math.round(y - (b.vy / speed) * k * 4 * (PY / PX) - b.z * 7) - 3, w, w);
            }
        }
        drawHockeyBall(ctx, x, y, b.z);
    }

    private face(p: Player): 1 | -1 {
        return p.fx < -0.15 || (Math.abs(p.fx) <= 0.15 && p.side === 1) ? -1 : 1;
    }

    /** En el gol, las compañeras se juntan con la que lo hizo. Es solo dibujo: el motor las tiene quietas. */
    private spotOf(p: Player): { x: number; y: number; going: boolean } {
        const m = this.m;
        const ev = this.goalAt >= 0 ? m.log[m.log.length - 1] : null;
        if (!ev || ev.side !== p.side || p.i === 0 || p.i === ev.slot) return { x: p.x, y: p.y, going: false };
        const star = m.players[ev.side * 7 + ev.slot];
        const a = p.i * 1.1 + 0.4;
        const tx = clamp(star.x + Math.cos(a) * 3.6, 2, L - 2);
        const ty = clamp(star.y + Math.sin(a) * 4.6, 2, W - 2);
        const d = Math.hypot(tx - p.x, ty - p.y) || 1;
        const k = Math.min(1, ((m.time - this.goalAt) * 11) / d);
        return { x: p.x + (tx - p.x) * k, y: p.y + (ty - p.y) * k, going: k < 1 };
    }

    private pose(p: Player, i: number, going: boolean): Pose {
        const m = this.m;
        const speed = Math.hypot(p.vx, p.vy);
        const beat = Math.floor(m.time * 5 + p.i * 1.7) % 2;
        if (p.i === 0) {
            if (p.dive > 0) return 'tirada';
            return speed > 0.8 && Math.floor(p.anim) % 2 ? 'arco1' : 'arco0';
        }
        const won = m.phase === 'end' && m.score[p.side] > m.score[p.side === 0 ? 1 : 0];
        if (this.goalAt >= 0 && m.log[m.log.length - 1]?.side === p.side) return going ? RUN[Math.floor(m.time * 10 + p.i) % 4] : beat ? 'festejo1' : 'festejo0';
        if (won) return beat ? 'festejo1' : 'festejo0';
        if (p.stun > 0.55) return 'suelo';
        if (p.tackle > 0) return 'barrer';
        if (p.swing > 0) return this.hits[i] === 'empuje' ? 'empuje' : p.swing > 0.16 ? 'golpe' : 'final';
        if (p.dodge > 0) return Math.floor(p.dodge * 14) % 2 ? 'regate0' : 'regate1';
        if (p.stun > 0) return 'traspie';
        if (m.ball.holder === p && m.charge !== null) return 'carga';
        if (m.phase !== 'play' || speed < 0.8) return 'quieta';
        return RUN[Math.floor(p.anim) % 4];
    }

    private player(ctx: Ctx, p: Player) {
        if (p.off > 0) return;
        const m = this.m;
        const at = this.spotOf(p);
        const x = this.sx(at.x);
        const y = this.sy(at.y);
        if (x < -30 || x > this.viewW + 30) return;
        const look = (p.side === 0 ? m.cfg.home : m.cfg.away).looks[p.i];
        const pose = this.pose(p, p.side * 7 + p.i, at.going);
        const img = actionSprite(look, this.kits[p.side], pose, this.grips[p.side], p.i === 0 ? null : this.rims[p.side]);
        const face = at.going ? (at.x < p.x ? -1 : 1) : this.face(p);
        ctx.save();
        ctx.translate(x, y);
        // La arquera se tira para el lado de la bocha.
        ctx.scale(face, 1);
        if (p.dodge > 0 && !this.calm) {
            ctx.globalAlpha = 0.3;
            ctx.drawImage(img, -ACTION.x - 8, -ACTION.y - Math.sign(p.vy) * 4);
            ctx.globalAlpha = 1;
        }
        ctx.drawImage(img, -ACTION.x, -ACTION.y + (pose === 'tirada' ? Math.round(clamp((m.ball.y - p.y) * PY, -7, 7)) : 0));
        ctx.restore();
        if (p.cards > 0) {
            // Amonestada: verde la primera, amarilla las que siguen.
            ctx.fillStyle = OUTLINE;
            ctx.fillRect(x + 7, y - SPRITE_H - 2, 6, 8);
            ctx.fillStyle = p.cards > 1 ? '#ffd21f' : '#35c759';
            ctx.fillRect(x + 8, y - SPRITE_H - 1, 4, 6);
        }
    }

    /** La cancha entera en chiquito, abajo al medio. */
    private radar(ctx: Ctx, st: Stage) {
        const m = this.m;
        const x0 = Math.round(this.viewW / 2 - RADAR_W / 2);
        const y0 = VIEW_H - RADAR_H - 3;
        ctx.globalAlpha = 0.82;
        ctx.drawImage(st.radar, x0 - 2, y0 - 2);
        ctx.fillStyle = 'rgba(255,255,255,0.13)';
        const from = clamp(this.left / PX / L, 0, 1) * RADAR_W;
        ctx.fillRect(Math.round(x0 + from), y0 - 1, Math.round(clamp((this.left + this.viewW) / PX / L, 0, 1) * RADAR_W - from), RADAR_H + 2);
        ctx.globalAlpha = 1;
        for (const p of m.players) {
            if (p.off > 0) continue;
            const x = x0 + Math.round((p.x / L) * (RADAR_W - 3));
            const y = y0 + Math.round((p.y / W) * (RADAR_H - 3));
            ctx.fillStyle = p === m.ctrl && !m.cfg.auto ? '#ffffff' : OUTLINE;
            ctx.fillRect(x - 1, y - 1, 5, 5);
            ctx.fillStyle = luz(this.kits[p.side].shirt) < 50 ? '#6d7282' : this.kits[p.side].shirt;
            ctx.fillRect(x, y, 3, 3);
        }
        const bx = x0 + Math.round((clamp(m.ball.x, 0, L) / L) * (RADAR_W - 1));
        const by = y0 + Math.round((clamp(m.ball.y, 0, W) / W) * (RADAR_H - 1));
        ctx.fillStyle = OUTLINE;
        ctx.fillRect(bx - 2, by - 2, 4, 4);
        ctx.fillStyle = '#ffe32e';
        ctx.fillRect(bx - 1, by - 1, 2, 2);
    }
}
