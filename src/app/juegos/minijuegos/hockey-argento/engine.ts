/*
 * Motor de Hockey Argento: siete contra siete en cancha de agua. Avanza con update(dt) y no sabe nada
 * del canvas (lo dibuja render.ts), así un partido entero corre en Node. Con `auto`, la máquina maneja
 * los dos lados: sirve para medir el equilibrio.
 *
 * Metros: x de 0 a 91 (largo), y de 0 a 55 (ancho). El usuario (lado 0) ataca siempre a la derecha.
 * El arco es más ancho que el real (6,4 m contra 3,66) para que se vea y se pueda apuntar.
 */
import { clamp, seeded, type Rand } from './random.ts';
import { skillsFor, type Difficulty, type Skills, type Team } from './teams.ts';

export const L = 91;
export const W = 55;
export const CY = W / 2;
export const GOAL_HALF = 3.2;
export const GOAL_H = 2.14;
export const CIRCLE = 15.5;

export type Side = 0 | 1;
export type Phase = 'ready' | 'play' | 'goal' | 'break' | 'duel' | 'end';

export interface Player {
    side: Side;
    i: number; // 0 es el arco
    x: number;
    y: number;
    vx: number;
    vy: number;
    /** Hacia dónde mira (vector unidad): ahí lleva la bocha. */
    fx: number;
    fy: number;
    sk: Skills;
    anim: number;
    swing: number; // golpe en curso (s)
    tackle: number; // quite en curso (s)
    tackleCd: number;
    dodge: number; // regate en curso (s)
    dodgeCd: number;
    spent: number; // regates encadenados: cada uno protege menos que el anterior
    stun: number;
    off: number; // segundos afuera por tarjeta
    think: number;
    dive: number; // atajada en curso (s)
    fouls: number;
    /** Tarjetas del partido: la primera es verde, las que siguen amarillas. */
    cards: number;
}

export interface Ball {
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    holder: Player | null;
    last: Player | null; // último que la jugó
    /** Hasta cuándo el que la soltó no la puede volver a agarrar. */
    lock: number;
    /** Tiro al arco pegado dentro del área: si entra, vale. */
    live: boolean;
    target: Player | null; // a quién va el pase
    tried: Set<Player>;
}

export type DuelKind = 'corto' | 'penal' | 'definicion';
/**
 * Mano a mano contra el arco (córner corto, penal y definición): se ve el arco de frente.
 * `x` va de -1 a 1 entre los palos y `z` de 0 a 1 hasta el travesaño.
 */
export interface Duel {
    kind: DuelKind;
    side: Side; // quién ataca
    stage: 'set' | 'aimX' | 'aimZ' | 'fly' | 'out';
    t: number; // lo que le queda a la etapa
    left: number; // tiempo para rematar antes de que tape la salida
    x: number;
    z: number;
    cursor: number; // fase de la mira
    fly: number;
    kx: number;
    kz: number;
    /** Adónde va el arquero de la máquina cuando sale el tiro. */
    gx: number;
    gz: number;
    result: 'gol' | 'atajada' | 'afuera' | 'tapada' | null;
    shooter: Player;
    /**
     * Para dónde acomoda el cuerpo la que remata: -1 o 1, y 0 mientras no lo muestra. Es la pista de la que
     * ataja: casi siempre dice la verdad, menos cuanto más difícil es el partido.
     */
    look: number;
    /** De 0 a 1: chance de que la corredora tape este corto si el remate sale ahora. Crece con la demora. */
    risk: number;
}

export interface GoalEvent {
    t: number;
    side: Side;
    slot: number;
    how: 'jugada' | 'corto' | 'penal';
}

export type Sfx = 'golpe' | 'pase' | 'quite' | 'silbato' | 'gol' | 'atajada' | 'palo' | 'fin' | 'mira';

export interface MatchConfig {
    home: Team; // el usuario
    away: Team;
    ratings?: [number, number]; // nivel de hoy, si cambió con las temporadas
    difficulty: Difficulty;
    minutes: number;
    knockout: boolean;
    seed: number;
    auto?: boolean;
    /** Práctica: sin reloj. En 'cancha' las rivales casi no marcan; en las otras se repite la misma jugada. */
    practice?: Practice;
}
export type Practice = 'cancha' | 'corto' | 'penal' | 'atajar';

export interface Hud {
    score: [number, number];
    pens: [number, number] | null;
    clock: string;
    quarter: string;
    banner: string | null;
    sub: string | null;
    phase: Phase;
    attacking: boolean;
    duel: { stage: Duel['stage']; attacking: boolean; kind: DuelKind } | null;
    player: string | null;
    charge: number | null;
    cards: [number, number];
    /** Hay un remate de primera cargado, esperando que llegue la bocha. */
    first: boolean;
}

interface Knobs {
    run: number; // velocidad de la máquina respecto de la tuya
    tackle: number; // qué tan seguido y qué tan bien quita
    userTackle: number;
    think: number; // cada cuánto decide
    aim: number; // error de sus tiros
    keeper: number; // cuánto ataja su arquera
    cut: number; // cuánto corta tus pases
    mate: number; // qué tan seguido quitan tus compañeras
    glove: number; // cuánto ataja tu arquera en juego
    fly: number; // lo que tarda su tiro en los mano a mano
    sweep: number; // qué tan rápido barre tu mira
    honest: number; // cuántas veces la que remata mira para donde va a tirar
}
const KNOBS: Record<Difficulty, Knobs> = {
    facil: { run: 0.87, tackle: 0.31, userTackle: 0.74, think: 0.6, aim: 2, keeper: 0.56, cut: 0.28, mate: 0.85, glove: 0.72, fly: 0.62, sweep: 0.85, honest: 0.9 },
    normal: { run: 0.97, tackle: 0.52, userTackle: 0.6, think: 0.36, aim: 1.02, keeper: 0.64, cut: 0.42, mate: 0.64, glove: 0.63, fly: 0.5, sweep: 1, honest: 0.78 },
    dificil: { run: 0.99, tackle: 0.54, userTackle: 0.57, think: 0.33, aim: 0.96, keeper: 0.655, cut: 0.45, mate: 0.62, glove: 0.62, fly: 0.47, sweep: 1.1, honest: 0.68 },
    leyenda: { run: 1.01, tackle: 0.58, userTackle: 0.54, think: 0.28, aim: 0.82, keeper: 0.68, cut: 0.51, mate: 0.62, glove: 0.62, fly: 0.45, sweep: 1.2, honest: 0.6 },
};
/** La máquina contra la máquina: los dos lados iguales. */
const EVEN = { tackle: 0.62, think: 0.35, aim: 0.9, keeper: 0.62, cut: 0.42 };

/** Lugar de cada puesto con la bocha en el medio, atacando a la derecha. */
const HOME: [number, number][] = [[2, CY], [20, 17], [20, 38], [38, 12], [38, 43], [57, 19], [57, 36]];
const STEP = 1 / 60;
const FRICTION = 0.62; // la bocha en cancha mojada frena poco
const REACH = 1.35;
const CARD_TIME = 20; // la verde; la amarilla dura el doble
const LINE_23 = 22.9;
const CORTO_TIME = 3.4;
/** Cuánto lee la arquera cada mano a mano. */
const READ: Record<DuelKind, number> = { corto: 1.45, penal: 0.75, definicion: 0.95 };
/** Una defensora en el camino del tiro lo tapa, y a veces con el pie; un pase que no corta también le puede pegar. */
const BLOCK = 0.55;
const FOOT_SHOT = 0.6;
const FOOT_AREA = 0.45;
const FOOT_FIELD = 0.03;
/** Cuánto recorre la bocha en t segundos, por cada m/s que lleva. */
const AHEAD = [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.4, 1.6].map((t) => [t, (1 - Math.exp(-FRICTION * t)) / FRICTION]);
/** Hacia dónde se desmarca una compañera respecto de su lugar en la formación. */
const RUNS: [number, number][] = [[0, 0], [6, 0], [3, 5.5], [-3, 5.5], [-6, 0], [-3, -5.5], [3, -5.5]];

/** Math.hypot cuesta varias veces más, y esto se llama miles de veces por segundo de partido. */
const len = (x: number, y: number) => Math.sqrt(x * x + y * y);
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => len(a.x - b.x, a.y - b.y);

export class HockeyMatch {
    readonly cfg: MatchConfig;
    readonly rand: Rand;
    readonly k: Knobs;
    readonly ratings: [number, number];
    players: Player[] = [];
    ball: Ball = { x: L / 2, y: CY, z: 0, vx: 0, vy: 0, vz: 0, holder: null, last: null, lock: 0, live: false, target: null, tried: new Set() };
    phase: Phase = 'ready';
    phaseT = 2;
    score: [number, number] = [0, 0];
    pens: [number, number] | null = null;
    private penShots: [number, number] = [0, 0];
    /** Cada penal de la definición, en orden: true si entró. */
    readonly penLog: [boolean[], boolean[]] = [[], []];
    quarter = 1;
    readonly quarterLen: number;
    clock: number;
    ctrl: Player;
    duel: Duel | null = null;
    log: GoalEvent[] = [];
    /** Sonidos pendientes: la vista los toca y vacía la lista. */
    sfx: Sfx[] = [];
    shake = 0;
    time = 0;
    /** Carga del tiro (0 a 1), o null. */
    charge: number | null = null;
    onEnd: (() => void) | null = null;
    input = { x: 0, y: 0 };
    stats = { shots: [0, 0], corners: [0, 0], tackles: [0, 0], poss: [0, 0] } as Record<'shots' | 'corners' | 'tackles' | 'poss', [number, number]>;
    private banner: { text: string; sub: string | null; t: number } | null = null;
    private acc = 0;
    private grace = 0; // al reanudar, nadie quita por un momento
    private startSide: Side = 0;
    /** Las que están en cancha de cada lado, sin el arco. Se rearma cuando entra o sale una. */
    private squad: [Player[], Player[]] = [[], []];
    /** Última que la tocó atacando adentro del área, mientras no salga: si entra, es gol suyo aunque rebote. */
    private legal: Player | null = null;
    /** La que ejecuta un tiro libre: hasta que lo juega, las rivales están a cinco metros. */
    private taker: Player | null = null;
    private turnT = 0; // recién recuperada: se sale rápido
    private possT = 0; // cuánto hace que la tiene el mismo equipo
    private holdT = 0; // cuánto hace que la tiene la misma jugadora
    private switchT = 0; // el cambio automático no salta de una a otra
    private passer: Player | null = null;
    /** Remate de primera: se cargó mientras venía el pase. */
    private first: { power: number; t: number } | null = null;
    private quick: { long: boolean; t: number } | null = null; // pase de primera
    /** Lo que apretaste cuando todavía no se podía: sale apenas se puede. */
    private want: { act: 'regate' | 'quite'; t: number } | null = null;
    private ownT = 0; // hasta hace cuánto la bocha era tuya
    private volley = false;
    private runs: { x: number; y: number; t: number }[] = [];
    /** Quién sale a buscar la bocha, quién presiona, quién releva y a quién marca cada una. */
    private plan = { t: 0, holder: null as Player | null, chaser: [null, null] as [Player | null, Player | null], press: null as Player | null, cover: null as Player | null, mark: [] as (Player | null)[] };

    constructor(cfg: MatchConfig) {
        this.cfg = cfg;
        this.rand = seeded(cfg.seed);
        this.k = cfg.practice === 'cancha' ? { ...KNOBS.facil, run: 0.6, tackle: 0.08, think: 1.1, cut: 0.08, keeper: 0.45 } : KNOBS[cfg.difficulty];
        this.ratings = cfg.ratings ?? [cfg.home.rating, cfg.away.rating];
        this.quarterLen = (cfg.minutes * 60) / 4;
        this.clock = this.quarterLen;
        for (const side of [0, 1] as Side[]) {
            const t = side === 0 ? cfg.home : cfg.away;
            (t.own ?? skillsFor(t.id, this.ratings[side])).forEach((sk, i) =>
                this.players.push({
                    side, i, sk, x: 0, y: 0, vx: 0, vy: 0, fx: side === 0 ? 1 : -1, fy: 0, anim: this.rand() * 4, swing: 0, tackle: 0, tackleCd: 0,
                    dodge: 0, dodgeCd: 0, spent: 0, stun: 0, off: 0, think: 0, dive: 0, fouls: 0, cards: 0,
                }),
            );
        }
        this.runs = this.players.map((_, i) => ({ x: 0, y: 0, t: i * 0.03 }));
        this.reSquad();
        this.ctrl = this.players[3];
        this.kickoff(0);
        this.say('COMIENZA EL PARTIDO', `${cfg.home.name} contra ${cfg.away.name}`, 2);
        if (cfg.practice === 'cancha') this.say('PRÁCTICA', 'Sin reloj. Salís desde la pausa', 2);
        else if (cfg.practice) this.drill();
    }

    /** La jugada que se repite en la práctica. */
    private drill() {
        const kind = this.cfg.practice;
        this.startDuel(kind === 'penal' ? 'penal' : 'corto', kind === 'atajar' ? 1 : 0);
    }

    /* ---------------- entradas ---------------- */

    /** Dirección del movimiento, de -1 a 1 en cada eje. */
    setMove(x: number, y: number) {
        const m = len(x, y);
        this.input = m > 1 ? { x: x / m, y: y / m } : { x, y };
    }

    private get mine(): Player | null {
        const h = this.ball.holder;
        return h && h.side === 0 && h.i > 0 ? h : null;
    }

    /** Pase al que mejor queda para donde apuntás. `long`: bocha aérea, pasa por arriba de los palos. */
    pass(long = false) {
        if (this.duel) return this.duelAction();
        const h = this.ball.holder;
        if (this.phase !== 'play') return;
        this.want = null;
        if (this.coming) {
            // Todavía viene: sale de primera apenas llega.
            this.quick = { long, t: 1.5 };
            this.first = null;
            this.charge = null;
            return;
        }
        if (!h || h.side !== 0) return;
        const dir = len(this.input.x, this.input.y) > 0.3 ? this.input : { x: h.fx, y: h.fy };
        const to = this.bestMate(h, dir, long);
        if (to) this.sendPass(h, to, long);
    }

    /** Seguís apretando el pase: la bocha recién salida se levanta y va larga. */
    loft() {
        if (this.quick) {
            this.quick.long = true;
            return;
        }
        const b = this.ball;
        const p = this.passer;
        if (this.phase !== 'play' || b.holder || !b.target || !p || p !== b.last || p.side !== 0) return;
        const to = this.bestMate(p, len(this.input.x, this.input.y) > 0.3 ? this.input : { x: p.fx, y: p.fy }, true);
        if (to && dist(b, to) > 14) this.sendPass(p, to, true);
    }

    /** ¿Viene un pase para la jugadora que manejás? */
    get coming() {
        return !this.ball.holder && this.ball.target === this.ctrl;
    }

    /** Apretar tiro: con la bocha carga (o mientras te llega, para rematar de primera); sin ella, tira el quite. */
    shootDown() {
        if (this.duel) return this.duelAction();
        if (this.phase !== 'play') return;
        this.want = null;
        if (this.mine || this.coming) this.charge = 0;
        else if (this.ball.holder?.side !== 0 && !this.tryTackle(this.ctrl)) this.want = { act: 'quite', t: 0.4 };
    }

    shootUp() {
        const power = this.charge;
        this.charge = null;
        const h = this.mine;
        if (power === null || this.phase !== 'play') return;
        if (h) this.shoot(h, power, this.input.y);
        else if (this.coming) {
            this.first = { power: Math.max(0.2, power), t: 0.9 };
            this.quick = null;
        }
    }

    /** Regate con la bocha; sin ella, cambia de jugadora. */
    skill() {
        if (this.duel) return this.duelAction();
        if (this.phase !== 'play') return;
        const h = this.mine;
        if (!h && !this.coming) return this.switchPlayer();
        this.quick = null;
        this.first = null;
        this.want = h && this.startDodge(h) ? null : { act: 'regate', t: h ? 0.4 : 1.2 };
    }

    /** Intenta de nuevo lo que quedó apretado. */
    private retry(dt: number) {
        const w = this.want;
        if (!w) return;
        const h = this.mine;
        if ((w.t -= dt) <= 0) this.want = null;
        else if (w.act === 'regate') {
            if (h ? this.startDodge(h) : !this.coming) this.want = null;
        } else if (this.ball.holder?.side === 0 || this.coming || this.tryTackle(this.ctrl)) this.want = null;
    }

    /** Pasa a la que mejor llega: del lado del arco propio antes que la que quedó superada. */
    switchPlayer() {
        // Recién la perdiste y venías apretando: ese toque era para la jugada anterior.
        if (this.ownT > 0) return;
        const at = this.ball.holder ?? this.ball.target ?? this.ball;
        const cost = (p: Player) => dist(p, at) + (p.x > at.x + 1 ? 5 : 0);
        const list = this.field(0).filter((p) => p !== this.ctrl).sort((a, b) => cost(a) - cost(b) || a.i - b.i);
        if (list[0]) this.ctrl = list[0];
        this.switchT = 1.2;
    }

    /* ---------------- ayudas ---------------- */

    private emit(s: Sfx) {
        if (this.sfx.length < 12) this.sfx.push(s);
    }

    private say(text: string, sub: string | null, t: number) {
        this.banner = { text, sub, t };
    }

    dirOf(side: Side): 1 | -1 {
        return side === 0 ? 1 : -1;
    }

    /** El fondo que ataca cada lado. */
    goalX(side: Side) {
        return side === 0 ? L : 0;
    }

    /** Copia de las que están en cancha, para ordenar sin romper nada. */
    private field(side: Side) {
        return this.squad[side].slice();
    }

    private reSquad() {
        for (const side of [0, 1] as Side[]) this.squad[side] = this.players.filter((p) => p.side === side && p.i > 0 && p.off <= 0);
    }

    private foes(side: Side) {
        return this.squad[side === 0 ? 1 : 0];
    }

    /** ¿A esta le toca la perilla de la dificultad? Solo a la rival, y solo si jugás vos. */
    private foe(p: Player) {
        return p.side === 1 && !this.cfg.auto;
    }

    private keeper(side: Side) {
        return this.players[side * 7];
    }

    /** ¿Está dentro del área que ataca `side`? Se mide desde el arco, como en la cancha. */
    inCircle(side: Side, x: number, y: number) {
        return len(x - this.goalX(side), y - clamp(y, CY - GOAL_HALF, CY + GOAL_HALF)) <= CIRCLE;
    }

    private human(p: Player) {
        return !this.cfg.auto && p.side === 0;
    }

    private name(p: Player) {
        return (p.side === 0 ? this.cfg.home : this.cfg.away).names[p.i];
    }

    elapsed() {
        return (this.quarter - 1) * this.quarterLen + (this.quarterLen - Math.max(0, this.clock));
    }

    hud(): Hud {
        const c = Math.max(0, Math.ceil(this.clock));
        const d = this.duel;
        // Con el pase en viaje la seguís teniendo: los botones no cambian de nombre en el medio.
        const attacking = (this.ball.holder ?? this.ball.target)?.side === 0;
        return {
            score: [this.score[0], this.score[1]],
            pens: this.pens ? [this.pens[0], this.pens[1]] : null,
            clock: `${Math.floor(c / 60)}:${String(c % 60).padStart(2, '0')}`,
            quarter: this.cfg.practice ? 'Práctica' : this.pens ? 'Penales' : `${this.quarter}.º cuarto`,
            banner: this.banner?.text ?? null,
            sub: this.banner?.sub ?? null,
            phase: this.phase,
            attacking,
            duel: d ? { stage: d.stage, attacking: d.side === 0, kind: d.kind } : null,
            player: this.phase === 'play' ? this.name(this.ctrl) : null,
            charge: this.charge,
            first: this.first !== null,
            cards: [this.players.filter((p) => p.side === 0 && p.off > 0).length, this.players.filter((p) => p.side === 1 && p.off > 0).length],
        };
    }

    /* ---------------- reanudaciones ---------------- */

    private give(p: Player) {
        const b = this.ball;
        b.holder = p;
        b.last = p;
        b.vx = b.vy = b.vz = b.z = 0;
        b.live = false;
        b.target = null;
        b.tried.clear();
        this.legal = null;
        this.holdT = 0;
        p.think = this.inCircle(p.side, p.x, p.y) ? 0.1 : 0.25;
        if (p.side === 0 && p.i > 0) this.ctrl = p;
        else {
            this.charge = null;
            this.first = null;
        }
    }

    private place(p: Player, x: number, y: number) {
        p.x = clamp(x, 0.5, L - 0.5);
        p.y = clamp(y, 0.5, W - 0.5);
        p.vx = p.vy = 0;
        p.fx = this.dirOf(p.side);
        p.fy = 0;
        p.tackle = p.dodge = p.stun = p.swing = p.dive = 0;
    }

    private kickoff(side: Side) {
        for (const p of this.players) {
            const [hx, hy] = HOME[p.i];
            const x = Math.min(hx, L / 2 - (p.i >= 5 ? 3 : 6)) * (p.i === 0 ? 1 : 0.92);
            this.place(p, p.side === 0 ? x : L - x, hy);
        }
        this.first = null;
        this.taker = null;
        const taker = this.squad[side][this.squad[side].length - 1];
        this.place(taker, L / 2 - this.dirOf(side), CY);
        this.ball.x = L / 2;
        this.ball.y = CY;
        this.give(taker);
        this.phase = 'ready';
        this.phaseT = 1.1;
    }

    /** Tiro libre, saque de costado o de fondo: la juega la más cercana y las rivales a cinco metros. */
    private freeHit(side: Side, x: number, y: number, text: string, sub: string | null = null) {
        let bx = clamp(x, 1, L - 1);
        let by = clamp(y, 1, W - 1);
        // A favor y pegado al área: se juega cinco metros afuera, que de ahí no se puede meter directo.
        const gx = this.goalX(side);
        const far = len(bx - gx, by - CY);
        if (far < CIRCLE + 6) {
            const a = far < 0.1 ? 1 : (CIRCLE + 6) / far;
            bx = gx + (bx - gx) * a;
            by = clamp(CY + (by - CY) * a, 1, W - 1);
            if (Math.abs(bx - gx) < 6) bx = gx - this.dirOf(side) * 6;
        }
        this.charge = null;
        this.first = null;
        const taker = this.field(side).sort((a, b) => len(a.x - bx, a.y - by) - len(b.x - bx, b.y - by) || a.i - b.i)[0];
        this.place(taker, bx - this.dirOf(side) * 0.8, by);
        this.ball.x = bx;
        this.ball.y = by;
        this.give(taker);
        this.taker = taker;
        for (const p of this.foes(side)) {
            const d = len(p.x - bx, p.y - by);
            if (d < 5) {
                const a = d < 0.1 ? 0 : Math.atan2(p.y - by, p.x - bx);
                p.x = clamp(bx + Math.cos(a) * 5, 1, L - 1);
                p.y = clamp(by + Math.sin(a) * 5, 1, W - 1);
            }
        }
        this.phase = 'ready';
        this.phaseT = 0.55;
        this.emit('silbato');
        this.say(text, sub, 1);
    }

    private foul(by: Player, on: Player, behind = false) {
        const att = on.side;
        by.fouls++;
        by.stun = 0.6;
        // Reincidente: tarjeta verde, y el equipo queda con una menos un rato. A la segunda es amarilla y dura el doble.
        let sub: string | null = null;
        if (by.fouls >= (by.cards > 0 ? 2 : 3) && this.squad[by.side].length > 4) {
            by.fouls = 0;
            by.cards++;
            by.off = by.cards > 1 ? CARD_TIME * 2 : CARD_TIME;
            this.reSquad();
            this.plan.t = 0;
            if (this.ctrl === by) this.switchPlayer();
            sub = `Tarjeta ${by.cards > 1 ? 'amarilla' : 'verde'} para ${this.name(by)}`;
        }
        const out = Math.abs(on.x - this.goalX(att));
        if (this.inCircle(att, on.x, on.y)) {
            // Con el arco de frente y la defensa superada es penal; el resto, corto.
            const clear = out < 8 && Math.abs(on.y - CY) < 6;
            this.startDuel(clear && (behind || this.rand() < 0.35) ? 'penal' : 'corto', att, sub ?? 'Falta adentro del área');
        } else if (behind && out < LINE_23) this.startDuel('corto', att, sub ?? 'Falta de atrás adentro de las 23');
        else this.freeHit(att, on.x, on.y, 'FALTA', sub);
    }

    /** La bocha le pegó en el pie: adentro del área es corto; afuera, tiro libre. */
    private foot(p: Player) {
        const att: Side = p.side === 0 ? 1 : 0;
        if (this.inCircle(att, this.ball.x, this.ball.y)) this.startDuel('corto', att, `Pie de ${this.name(p)}`);
        else this.freeHit(att, this.ball.x, this.ball.y, 'PIE', `La paró con el pie ${this.name(p)}`);
    }

    /* ---------------- mano a mano con el arco ---------------- */

    private startDuel(kind: DuelKind, side: Side, sub: string | null = null) {
        const list = this.field(side).sort((a, b) => b.sk.sht - a.sk.sht || a.i - b.i);
        const shooter = list[kind === 'definicion' ? this.penShots[side] % list.length : 0];
        if (kind === 'corto') this.stats.corners[side]++;
        this.stats.shots[side]++;
        this.charge = null;
        this.first = null;
        this.taker = null;
        this.legal = null;
        this.ball.target = null;
        this.ball.live = false;
        this.ball.holder = null;
        this.ball.vx = this.ball.vy = 0;
        this.phase = 'duel';
        this.duel = {
            kind, side, stage: 'set', t: kind === 'definicion' ? 1.1 : 1.5, left: kind === 'corto' ? CORTO_TIME : 5, x: 0, z: 0.3, cursor: this.rand() * 6, fly: 1,
            kx: 0, kz: 0.3, gx: 0, gz: 0.3, result: null, shooter, look: 0, risk: 0,
        };
        // En la cancha: la que remata en el borde del área, el arco en su lugar.
        const gx = this.goalX(side);
        this.place(shooter, gx - this.dirOf(side) * (kind === 'corto' ? CIRCLE - 1 : 6.4), CY);
        this.ball.x = shooter.x + this.dirOf(side);
        this.ball.y = CY;
        this.ball.z = 0;
        const gk = this.keeper(side === 0 ? 1 : 0);
        this.place(gk, gx - this.dirOf(side) * 1.2, CY);
        this.lineUp(kind, side, shooter);
        this.emit('silbato');
        const title = kind === 'corto' ? 'CÓRNER CORTO' : kind === 'penal' ? 'PENAL' : `PENAL ${this.penShots[side] + 1}`;
        this.say(title, sub ?? `Remata ${this.name(shooter)}`, 1.5);
    }

    /** En el corto, cuatro en la línea y las otras dos en la mitad de la cancha; en el penal, todas atrás de las 23. */
    private lineUp(kind: DuelKind, side: Side, shooter: Player) {
        const gx = this.goalX(side);
        const dir = this.dirOf(side);
        let n = 0;
        for (const p of this.squad[side]) {
            if (p === shooter) continue;
            const s = n % 2 === 0 ? -1 : 1;
            const k = Math.floor(n / 2);
            if (kind !== 'corto') this.place(p, gx - dir * (LINE_23 + 2 + k * 5), CY + s * (6 + k * 5));
            else if (p.i <= 2) this.place(p, gx - dir * 32, CY + s * 9);
            else this.place(p, gx - dir * (k === 0 ? CIRCLE - 2 : 8), CY + s * (k === 0 ? 7 : 13));
            n++;
        }
        n = 0;
        for (const p of this.foes(side)) {
            const s = n % 2 === 0 ? -1 : 1;
            const k = Math.floor(n / 2);
            if (kind !== 'corto') this.place(p, gx - dir * (LINE_23 + 1 + k * 5), CY + s * (3 + k * 5));
            else if (n < 4) this.place(p, gx - dir * 0.8, CY + s * (4.4 + k * 2.4));
            else this.place(p, L / 2 - dir * 2, CY + s * 10);
            n++;
        }
    }

    private duelAction() {
        const d = this.duel;
        if (!d || d.side !== 0) return;
        if (d.stage === 'aimX') {
            d.stage = 'aimZ';
            d.cursor = -Math.PI / 2;
            this.emit('mira');
        } else if (d.stage === 'aimZ') this.releaseDuel();
    }

    private releaseDuel() {
        const d = this.duel;
        if (!d) return;
        const gk = this.keeper(d.side === 0 ? 1 : 0);
        const sht = d.shooter.sk.sht;
        const pro = this.cfg.auto || d.side === 0;
        // La puntería tiembla un poco: menos cuanto mejor remata.
        const err = (11 - sht) * 0.017;
        d.x += (this.rand() - 0.5) * 2 * err;
        d.z = Math.max(0.03, d.z + (this.rand() - 0.5) * 2 * err);
        d.stage = 'fly';
        // Por abajo es pegada: seca y más rápida. Por arriba es arrastrada: tarda más pero cuesta alcanzarla.
        d.fly = (pro ? 0.42 : this.k.fly * (1.1 - sht * 0.015)) * (0.93 + clamp(d.z, 0, 1) * 0.16) * (d.kind === 'penal' ? 0.9 : 1);
        d.t = d.fly;
        if (d.kind === 'corto' && pro && this.rand() < d.risk) {
            d.result = 'tapada';
            d.x *= 0.4;
            d.z = 0.15;
            d.fly = d.t = 0.2;
        }
        // La arquera de la máquina lee el tiro, o se la juega para el otro lado, o se queda.
        const keep = d.side === 0 && !this.cfg.auto ? this.k.keeper : EVEN.keeper;
        const reads = this.rand() < keep * READ[d.kind] * (0.62 + gk.sk.tkl * 0.05);
        d.gx = reads ? clamp(d.x, -0.9, 0.9) : this.rand() < 0.6 ? -Math.sign(d.x) * 0.55 : d.kx;
        d.gz = reads ? d.z : this.rand() * 0.6;
        this.emit('golpe');
        this.shake = 1;
    }

    private stepDuel(dt: number) {
        const d = this.duel;
        if (!d) return;
        const me = this.human(d.shooter);
        const iKeep = !me && !this.cfg.auto && d.side === 1;
        d.t -= dt;
        if (iKeep && d.stage !== 'out') {
            // Atajás vos: los guantes van para donde movés.
            const gk = this.keeper(0);
            const v = 1.55 + gk.sk.tkl * 0.07;
            d.kx = clamp(d.kx + this.input.x * v * dt, -1, 1);
            d.kz = clamp(d.kz - this.input.y * v * dt, 0.05, 1);
        }
        if (d.stage === 'set') {
            if (d.t <= 0) {
                d.stage = 'aimX';
                d.t = me ? 99 : 0.7 + this.rand() * 0.6;
                if (!me) {
                    // Ya eligió el palo, y el cuerpo la delata (o te engaña).
                    d.gx = this.rand() < 0.5 ? -1 : 1;
                    d.look = this.rand() < this.k.honest ? d.gx : -d.gx;
                }
            }
            return;
        }
        if (d.stage === 'aimX' || d.stage === 'aimZ') {
            const speed = (d.kind === 'corto' ? 3.1 : 2.6) * (me ? this.k.sweep : 1);
            d.cursor += dt * speed;
            if (d.stage === 'aimX') d.x = Math.sin(d.cursor) * 1.12;
            else d.z = 0.56 + Math.sin(d.cursor * 1.15) * 0.54;
            if (!iKeep) {
                d.kx = Math.sin(this.time * 1.7) * 0.36; // se balancea: tirale cuando está volcada para el otro lado
                d.kz = 0.3;
            }
            d.left -= dt;
            // La corredora sale con la bocha: el que se duerme en la mira la encuentra encima.
            if (d.kind === 'corto') d.risk = clamp((CORTO_TIME - 1.5 - d.left) * 0.22, 0, 0.42);
            if (me) {
                if (d.left <= 0) {
                    d.result = d.kind === 'corto' ? 'tapada' : 'afuera';
                    this.closeDuel();
                }
            } else if (d.t <= 0) {
                const e = this.k.aim * 0.16;
                d.x = d.gx * (0.42 + this.rand() * 0.46) + (this.rand() - 0.5) * e;
                d.z = 0.08 + this.rand() * 0.78 + (this.rand() - 0.5) * e;
                this.releaseDuel();
            }
            return;
        }
        if (d.stage === 'fly') {
            if (!iKeep) {
                // Vuela a velocidad de persona: si estaba volcada para el otro palo, no llega.
                const v = (1.02 + this.keeper(d.side === 0 ? 1 : 0).sk.tkl * 0.06) * dt;
                d.kx += clamp(d.gx - d.kx, -v, v);
                d.kz += clamp(d.gz - d.kz, -v * 0.75, v * 0.75);
            }
            if (d.t <= 0 && d.result === 'tapada') this.closeDuel();
            else if (d.t <= 0) {
                const saved = len((d.x - d.kx) * 1.5, d.z - d.kz) < 0.4;
                d.result = Math.abs(d.x) > 0.97 || d.z > 0.97 ? 'afuera' : saved ? 'atajada' : 'gol';
                if (d.result === 'afuera' && Math.abs(d.x) < 1.04 && d.z < 1.04) this.emit('palo');
                this.closeDuel();
            }
            return;
        }
        if (d.t <= 0) this.afterDuel();
    }

    private closeDuel() {
        const d = this.duel;
        if (!d) return;
        d.stage = 'out';
        d.t = 1.5;
        if (d.result === 'gol') {
            if (d.kind !== 'definicion') this.countGoal(d.side, d.shooter, d.kind);
            this.emit('gol');
            this.shake = 3;
            this.say('GOL', this.name(d.shooter), 1.6);
        } else {
            this.emit(d.result === 'atajada' ? 'atajada' : 'silbato');
            this.say(d.result === 'atajada' ? 'ATAJADA' : d.result === 'tapada' ? 'LA TAPÓ LA SALIDA' : 'AFUERA', null, 1.3);
        }
    }

    private afterDuel() {
        const d = this.duel;
        if (!d) return;
        this.duel = null;
        const other: Side = d.side === 0 ? 1 : 0;
        if (d.kind === 'definicion' && this.pens) {
            this.penShots[d.side]++;
            this.penLog[d.side].push(d.result === 'gol');
            if (d.result === 'gol') this.pens[d.side]++;
            const [a, b] = this.pens;
            const [sa, sb] = this.penShots;
            const need = Math.max(5, sa, sb);
            const over = sa === sb && sa >= 5 ? a !== b : sa <= 5 && sb <= 5 && (a > b + need - sb || b > a + need - sa);
            if (over) this.finish();
            else this.startDuel('definicion', other);
            return;
        }
        if (this.cfg.practice && this.cfg.practice !== 'cancha') return this.drill();
        if (d.result === 'gol') {
            this.kickoff(this.cfg.practice ? 0 : other);
            return;
        }
        // El corto del cierre se juega aunque no quede tiempo; terminado, se termina el cuarto.
        if (this.clock <= 0.2) {
            this.clock = 0;
            return this.endQuarter();
        }
        // El rebote del corto a veces queda vivo en el área.
        if (d.kind === 'corto' && d.result !== 'afuera' && this.rand() < 0.45) {
            const gx = this.goalX(d.side);
            const b = this.ball;
            b.x = gx - this.dirOf(d.side) * 6;
            b.y = CY + (this.rand() - 0.5) * 10;
            b.vx = -this.dirOf(d.side) * 5;
            b.vy = (this.rand() - 0.5) * 8;
            b.last = this.keeper(other);
            this.legal = d.shooter; // rebote de un remate de adentro: si entra, vale
            b.lock = 0.3;
            b.live = false;
            this.phase = 'play';
            this.grace = 0.3;
            return;
        }
        this.freeHit(other, this.goalX(d.side) - this.dirOf(d.side) * 14, CY, 'SALIDA');
    }

    private countGoal(side: Side, by: Player, how: GoalEvent['how']) {
        this.score[side]++;
        this.log.push({ t: this.elapsed(), side, slot: by.i, how });
    }

    /* ---------------- reloj ---------------- */

    update(dt: number) {
        this.acc = Math.min(this.acc + dt, 0.1);
        while (this.acc >= STEP) {
            this.acc -= STEP;
            this.step(STEP);
        }
    }

    private step(dt: number) {
        this.time += dt;
        this.shake = Math.max(0, this.shake - dt * 5);
        if (this.banner && (this.banner.t -= dt) <= 0) this.banner = null;
        if (this.phase === 'end') return;
        if (this.phase === 'duel') return this.stepDuel(dt);
        if (this.phase === 'ready') {
            this.phaseT -= dt;
            if (this.phaseT <= 0) {
                this.phase = 'play';
                this.grace = 0.8;
            }
            return;
        }
        if (this.phase === 'goal') {
            this.phaseT -= dt;
            for (const p of this.players) p.anim += dt * 5;
            if (this.phaseT <= 0) this.kickoff(this.startSide);
            return;
        }
        if (this.phase === 'break') {
            this.phaseT -= dt;
            if (this.phaseT > 0) return;
            this.quarter++;
            this.clock = this.quarterLen;
            this.kickoff(this.quarter % 2 === 0 ? 1 : 0);
            this.say(`${this.quarter}.º CUARTO`, null, 1.2);
            return;
        }
        if (!this.cfg.practice) this.clock -= dt;
        this.grace = Math.max(0, this.grace - dt);
        this.turnT = Math.max(0, this.turnT - dt);
        this.switchT = Math.max(0, this.switchT - dt);
        this.possT += dt;
        this.ownT = this.ball.holder?.side === 0 || this.coming ? 0.3 : Math.max(0, this.ownT - dt);
        this.retry(dt);
        if (this.ball.holder) this.holdT += dt;
        if (this.quick && ((this.quick.t -= dt) <= 0 || !this.coming)) this.quick = null;
        if (this.first && ((this.first.t -= dt) <= 0 || !this.coming)) this.first = null;
        if (this.charge !== null) {
            // Se cortó el pase que esperabas: la carga se pierde.
            if (!this.mine && !this.coming) this.charge = null;
            else this.charge = Math.min(1, this.charge + dt / 0.85);
        }
        const owner = this.ball.holder?.side ?? this.ball.last?.side;
        if (owner !== undefined) this.stats.poss[owner] += dt;
        for (const p of this.players) {
            if (p.off > 0 && (p.off -= dt) <= 0) {
                p.off = 0;
                this.place(p, L / 2, W - 1);
                this.reSquad();
                this.plan.t = 0;
            }
            p.swing = Math.max(0, p.swing - dt);
            p.tackle = Math.max(0, p.tackle - dt);
            p.tackleCd = Math.max(0, p.tackleCd - dt);
            p.dodge = Math.max(0, p.dodge - dt);
            p.dodgeCd = Math.max(0, p.dodgeCd - dt);
            p.stun = Math.max(0, p.stun - dt);
            p.dive = Math.max(0, p.dive - dt);
            p.think -= dt;
        }
        this.autoControl();
        this.movePlayers(dt);
        this.moveBall(dt);
        if (this.phase !== 'play') return;
        this.contest(dt);
        if (this.phase !== 'play') return;
        this.brain();
        if (this.phase === 'play' && this.clock <= 0) this.endQuarter();
    }

    private endQuarter() {
        this.charge = null;
        this.emit('silbato');
        if (this.quarter < 4) {
            this.phase = 'break';
            this.phaseT = 2;
            this.say(this.quarter === 2 ? 'ENTRETIEMPO' : 'FIN DEL CUARTO', `${this.cfg.home.short} ${this.score[0]} - ${this.score[1]} ${this.cfg.away.short}`, 2);
            return;
        }
        if (this.cfg.knockout && this.score[0] === this.score[1]) {
            this.pens = [0, 0];
            this.startDuel('definicion', 0, 'Empate: se define por penales');
            return;
        }
        this.finish();
    }

    private finish() {
        this.phase = 'end';
        this.duel = null;
        this.emit('fin');
        this.say('FINAL', `${this.cfg.home.short} ${this.score[0]} - ${this.score[1]} ${this.cfg.away.short}`, 99);
        this.onEnd?.();
    }

    /** Juega de corrido lo que falta, con la máquina en los dos lados. */
    simulateRest() {
        const cfg = this.cfg as { auto?: boolean };
        const was = cfg.auto;
        cfg.auto = true;
        const d = this.duel;
        if (d?.side === 0 && (d.stage === 'aimX' || d.stage === 'aimZ')) {
            // Tu mira quedó por la mitad: remata la máquina, con palo elegido y sin regalar el tiempo.
            d.stage = 'aimX';
            d.t = 0.7 + this.rand() * 0.6;
            d.gx = this.rand() < 0.5 ? -1 : 1;
        }
        for (let i = 0; i < 60 * 60 * 30 && this.phase !== 'end'; i++) this.step(STEP);
        cfg.auto = was;
        this.sfx = [];
    }

    /* ---------------- movimiento ---------------- */

    /** La jugadora que manejás: la que tiene la bocha, la que la va a recibir o la que mejor llega. */
    private autoControl() {
        const b = this.ball;
        if (this.ctrl.off > 0) this.switchPlayer();
        if (b.holder?.side === 0) {
            if (b.holder.i > 0) this.ctrl = b.holder;
            return;
        }
        if (b.target?.side === 0 && b.target.i > 0) {
            this.ctrl = b.target;
            return;
        }
        // En defensa no salta de una a otra: espera, y cambia solo si la nueva llega bastante mejor.
        if (this.switchT > 0 || this.cfg.auto) return;
        const at = b.holder ?? b.target;
        const cost = (p: Player) => {
            const to = at ?? this.meet(p);
            return dist(p, to) + (at && p.x > to.x + 1 ? 5 : 0);
        };
        let best = this.ctrl;
        let bestC = cost(best) - (b.holder ? 9 : 3);
        for (const p of this.squad[0]) {
            const c = cost(p);
            if (c < bestC) {
                bestC = c;
                best = p;
            }
        }
        if (best !== this.ctrl) {
            this.ctrl = best;
            this.switchT = 0.7;
        }
    }

    private topSpeed(p: Player) {
        let v = 6.1 + p.sk.spd * 0.2;
        if (this.ball.holder === p) v *= 0.86 + p.sk.drb * 0.008;
        if (p.dodge > 0) v *= 1 + 0.35 / (1 + p.spent);
        if (p.tackle > 0) v *= 1.25;
        if (this.charge !== null && this.ball.holder === p) v *= 0.7;
        if (this.foe(p)) v *= this.k.run;
        return v;
    }

    private makePlan(dt: number) {
        const plan = this.plan;
        const h = this.ball.holder;
        plan.t -= dt;
        if (plan.t > 0 && plan.holder === h) return;
        const fresh = plan.holder !== h;
        plan.t = 0.1;
        plan.holder = h;
        if (!h) {
            for (const side of [0, 1] as Side[]) {
                let best: Player | null = null;
                let bestD = Infinity;
                for (const q of this.squad[side]) {
                    const d = dist(q, this.meet(q)) - (!fresh && plan.chaser[side] === q ? 1.5 : 0);
                    if (d < bestD) {
                        bestD = d;
                        best = q;
                    }
                }
                plan.chaser[side] = best;
            }
            // Con el pase en viaje la marca no se suelta.
            const b = this.ball;
            const att = b.target?.side ?? b.last?.side;
            plan.mark = Array<Player | null>(14).fill(null);
            if (att === undefined) return;
            const back: Side = att === 0 ? 1 : 0;
            this.markUp(att, b.target, this.squad[back].filter((q) => q !== plan.chaser[back] && !(this.human(q) && q === this.ctrl)));
            return;
        }
        const def: Side = h.side === 0 ? 1 : 0;
        const own = this.goalX(h.side);
        const deep = Math.abs(h.x - own);
        // La superada corre de atrás: antes sale otra que esté del lado del arco.
        const cost = (q: Player) => dist(q, h) + (Math.abs(q.x - own) > deep + 1 ? 6 : 0) - (q === plan.press ? 1.5 : 0);
        const free = this.squad[def].filter((q) => !(this.human(q) && q === this.ctrl)).map((q) => ({ q, c: cost(q) })).sort((a, b) => a.c - b.c || a.q.i - b.q.i).map((e) => e.q);
        plan.mark = Array<Player | null>(14).fill(null);
        // Si vos ya estás encima, tu compañera no se amontona: releva.
        const busy = this.human(this.ctrl) && def === 0 && dist(this.ctrl, h) < 6 && Math.abs(this.ctrl.x - own) < deep + 1;
        plan.press = busy ? null : (free.shift() ?? null);
        plan.cover = deep < 52 ? (free.shift() ?? null) : null;
        this.markUp(h.side, h, free);
    }

    /** Reparte las marcas: primero la rival más metida, y la toma la que esté más cerca. */
    private markUp(att: Side, skip: Player | null, free: Player[]) {
        const own = this.goalX(att);
        const threats = this.squad[att].filter((q) => q !== skip).map((q) => ({ q, c: len(q.x - own, (q.y - CY) * 0.7) })).sort((a, b) => a.c - b.c || a.q.i - b.q.i);
        for (const { q, c } of threats) {
            if (c > 50 || free.length === 0) break;
            let at = 0;
            for (let i = 1; i < free.length; i++) if (dist(free[i], q) < dist(free[at], q)) at = i;
            const [m] = free.splice(at, 1);
            this.plan.mark[m.side * 7 + m.i] = q;
        }
    }

    private movePlayers(dt: number) {
        this.makePlan(dt);
        for (const p of this.players) {
            if (p.off > 0) continue;
            let tx = 0;
            let ty = 0;
            if (p.stun <= 0) {
                if (this.human(p) && p === this.ctrl) {
                    tx = this.input.x;
                    ty = this.input.y;
                    // Va a buscar el pase, y vos la corregís: con la palanca apretada no se te escapa la bocha.
                    if (this.coming) {
                        const [ax, ay] = this.toward(p, this.meet(p), 0.15);
                        tx = ax + tx * 0.35;
                        ty = ay + ty * 0.35;
                        const m = Math.max(1, len(tx, ty));
                        tx /= m;
                        ty /= m;
                    }
                } else [tx, ty] = p.i === 0 ? this.keeperMove(p) : this.aiMove(p);
            }
            // Con el tiro en el aire la arquera ya no camina: llega hasta donde le da el reflejo.
            const v = p.i === 0 ? (4.6 + p.sk.tkl * 0.16) * (this.ball.live ? 0.45 : 1) : this.topSpeed(p);
            const acc = clamp(dt * (p.stun > 0 ? 4 : this.human(p) && p === this.ctrl ? 12 : 9), 0, 1);
            p.vx += (tx * v - p.vx) * acc;
            p.vy += (ty * v - p.vy) * acc;
            p.x = clamp(p.x + p.vx * dt, 0.4, L - 0.4);
            p.y = clamp(p.y + p.vy * dt, 0.4, W - 0.4);
            const sp = len(p.vx, p.vy);
            p.anim += dt * (2 + sp * 1.3);
            if (p.i === 0) {
                p.fx = this.dirOf(p.side);
                p.fy = 0;
            } else if (sp > 1) {
                p.fx += (p.vx / sp - p.fx) * clamp(dt * 12, 0, 1);
                p.fy += (p.vy / sp - p.fy) * clamp(dt * 12, 0, 1);
                const m = len(p.fx, p.fy) || 1;
                p.fx /= m;
                p.fy /= m;
            }
        }
        // Los cinco metros del tiro libre, hasta que se juega.
        if (this.taker && this.taker === this.ball.holder && this.grace > 0) {
            for (const q of this.foes(this.taker.side)) {
                const d = dist(q, this.taker);
                if (d >= 4.8 || d < 0.01) continue;
                const k = Math.min(4.8 - d, 7 * dt) / d;
                q.x = clamp(q.x + (q.x - this.taker.x) * k, 0.4, L - 0.4);
                q.y = clamp(q.y + (q.y - this.taker.y) * k, 0.4, W - 0.4);
            }
        } else this.taker = null;
        // Que no se encimen.
        for (let a = 0; a < this.players.length; a++) {
            for (let c = a + 1; c < this.players.length; c++) {
                const p = this.players[a];
                const q = this.players[c];
                if (p.off > 0 || q.off > 0) continue;
                if (Math.abs(p.x - q.x) >= 1.1 || Math.abs(p.y - q.y) >= 1.1) continue;
                const d = dist(p, q);
                if (d >= 1.1 || d < 0.001) continue;
                const push = (1.1 - d) / 2;
                const nx = (q.x - p.x) / d;
                const ny = (q.y - p.y) / d;
                if (p.i > 0) { p.x -= nx * push; p.y -= ny * push; }
                if (q.i > 0) { q.x += nx * push; q.y += ny * push; }
            }
        }
    }

    private toward(p: Player, t: { x: number; y: number }, slack = 0.4): [number, number] {
        const d = dist(p, t);
        if (d < slack) return [0, 0];
        const k = Math.min(1, d / 1.8);
        return [((t.x - p.x) / d) * k, ((t.y - p.y) / d) * k];
    }

    /** Dónde conviene ir a buscar la bocha suelta. */
    private meet(p: Player) {
        const b = this.ball;
        let best = { x: b.x, y: b.y };
        for (const [t, s] of AHEAD) {
            best = { x: b.x + b.vx * s, y: b.y + b.vy * s };
            if (dist(p, best) <= 7.4 * t + REACH) break;
        }
        return { x: clamp(best.x, 0.6, L - 0.6), y: clamp(best.y, 0.6, W - 0.6) };
    }

    private keeperMove(p: Player): [number, number] {
        const b = this.ball;
        const own = p.side === 0 ? 0 : L;
        const out = this.dirOf(p.side);
        if (!b.holder && len(b.vx, b.vy) < 9 && Math.abs(b.x - own) < 9 && Math.abs(b.y - CY) < 7) return this.toward(p, b, 0.2);
        if (b.live && Math.sign(b.vx) === -out) {
            // Tiro en camino: cubre donde va a cruzar la línea.
            const t = (own + out * 1.2 - b.x) / (b.vx || 1);
            return this.toward(p, { x: own + out * 1.2, y: clamp(b.y + b.vy * t, CY - GOAL_HALF - 0.6, CY + GOAL_HALF + 0.6) }, 0.1);
        }
        // Achica: sobre la línea entre la bocha y el arco, más afuera cuanto más cerca está.
        const d = len(b.x - own, b.y - CY) || 1;
        const r = d < 20 ? 2.6 : 1.4;
        return this.toward(p, { x: own + ((b.x - own) / d) * r, y: CY + ((b.y - CY) / d) * r * 1.15 }, 0.15);
    }

    /** Lugar de la formación, corrido con la bocha. */
    private spot(p: Player, attacking: boolean) {
        const [hx, hy] = HOME[p.i];
        const bx = p.side === 0 ? this.ball.x : L - this.ball.x;
        const x = clamp(hx + (bx - L / 2) * (p.i <= 2 ? 0.62 : 0.8) + (attacking ? 7 + (this.turnT > 0 && p.i >= 3 ? 6 : 0) : -7), 7, L - 6);
        const wob = Math.sin(this.time * 0.8 + p.i * 2.1) * 2.5;
        let y = hy + (this.ball.y - CY) * (attacking ? 0.22 : 0.4) + wob;
        // La delantera entra al área y busca el segundo palo.
        if (attacking && p.i >= 5 && bx > L - 30) y = CY + (this.ball.y > CY ? -1 : 1) * (p.i === 5 ? 4 : 9) + wob;
        return { x: p.side === 0 ? x : L - x, y: clamp(y, 3, W - 3) };
    }

    private aiMove(p: Player): [number, number] {
        const b = this.ball;
        const h = b.holder;
        if (h === p) return this.dribble(p);
        if (!h) {
            if (b.target === p) return this.toward(p, this.meet(p), 0.1);
            // La más cercana de cada lado sale a buscarla.
            if (this.plan.chaser[p.side] === p && b.target?.side !== p.side) return this.toward(p, this.meet(p), 0.1);
            return (b.target ?? b.last)?.side === p.side ? this.toward(p, this.support(p, b.target ?? b), 1) : this.guard(p, b);
        }
        if (h.side === p.side) return this.toward(p, this.support(p, h), 1);
        return this.defend(p, h);
    }

    /** Desmarque: cerca de su lugar, busca dónde está libre y con línea de pase. */
    private support(p: Player, h: { x: number; y: number }) {
        const base = this.spot(p, true);
        const run = this.runs[p.side * 7 + p.i];
        if (run.t <= this.time) {
            run.t = this.time + 0.45;
            const foes = this.foes(p.side);
            let best = -Infinity;
            let to = RUNS[0];
            for (const c of RUNS) {
                const x = clamp(base.x + c[0], 3, L - 3);
                const y = clamp(base.y + c[1], 2.5, W - 2.5);
                let free = 7;
                for (const q of foes) free = Math.min(free, len(q.x - x, q.y - y));
                let crowd = 0;
                for (const q of this.squad[p.side]) if (q !== p && len(q.x - x, q.y - y) < 7) crowd++;
                const v = free * 0.35 + Math.min(3, this.lane(h.x, h.y, x, y, foes)) * 0.7 - crowd * 0.8 - len(p.x - x, p.y - y) * 0.05 - (c === RUNS[0] ? 0 : 0.25);
                if (v > best) {
                    best = v;
                    to = c;
                }
            }
            run.x = to[0];
            run.y = to[1];
        }
        return { x: clamp(base.x + run.x, 3, L - 3), y: clamp(base.y + run.y, 2.5, W - 2.5) };
    }

    /** Qué tan limpia está la línea entre dos puntos: distancia de la rival más metida. */
    private lane(ax: number, ay: number, bx: number, by: number, foes: Player[]) {
        const dx = bx - ax;
        const dy = by - ay;
        const n = dx * dx + dy * dy || 1;
        let best = 9;
        for (const q of foes) {
            const u = ((q.x - ax) * dx + (q.y - ay) * dy) / n;
            if (u < 0.03 || u > 1.02) continue;
            best = Math.min(best, len(ax + dx * u - q.x, ay + dy * u - q.y));
        }
        return best;
    }

    private defend(p: Player, h: Player): [number, number] {
        const own = p.side === 0 ? 0 : L;
        const { press, cover } = this.plan;
        if (press === p) {
            // La que presiona se para entre la bocha y el arco, y de ahí va al quite.
            const d = len(own - h.x, CY - h.y) || 1;
            const gap = dist(p, h) < 4 ? 0.6 : 2;
            return this.toward(p, { x: h.x + ((own - h.x) / d) * gap + h.vx * 0.18, y: h.y + ((CY - h.y) / d) * gap + h.vy * 0.18 }, 0.2);
        }
        if (cover === p) {
            // La que releva espera atrás, en la línea al arco, por si pasan a la primera.
            const d = len(own - h.x, CY - h.y) || 1;
            const gap = Math.min(6.5, d * 0.45);
            return this.toward(p, { x: h.x + ((own - h.x) / d) * gap, y: h.y + ((CY - h.y) / d) * gap }, 0.4);
        }
        return this.guard(p, h);
    }

    /** Las demás toman a la rival más peligrosa que les queda cerca, del lado del arco y mirando el pase. */
    private guard(p: Player, h: { x: number; y: number }): [number, number] {
        const own = p.side === 0 ? 0 : L;
        const mark = this.plan.mark[p.side * 7 + p.i];
        if (!mark) return this.toward(p, this.spot(p, false), 1);
        const d = len(own - mark.x, CY - mark.y) || 1;
        const gap = clamp(d * 0.09, 1.1, 3.4);
        const e = dist(mark, h) || 1;
        return this.toward(p, { x: mark.x + ((own - mark.x) / d) * gap + ((h.x - mark.x) / e) * gap * 0.5, y: mark.y + ((CY - mark.y) / d) * gap + ((h.y - mark.y) / e) * gap * 0.5 }, 0.5);
    }

    /** Cómo lleva la bocha la máquina: hacia el arco, abriéndose de la que le sale. */
    private dribble(p: Player): [number, number] {
        const gx = this.goalX(p.side);
        const dir = this.dirOf(p.side);
        const near = Math.abs(gx - p.x) < 26;
        let vx = gx - dir * 5 - p.x;
        let vy = (near ? CY : clamp(p.y, 9, W - 9)) - p.y;
        const m = len(vx, vy) || 1;
        vx /= m;
        vy /= m;
        for (const q of this.foes(p.side)) {
            const d = dist(p, q);
            const ahead = (q.x - p.x) * dir;
            if (d < 6 && ahead > -1) {
                const side = p.y >= q.y ? 1 : -1;
                vy += side * (1.15 - d / 6);
                vx -= dir * 0.25 * (1 - d / 6);
            }
        }
        if (p.y < 4) vy = Math.max(vy, 0.4);
        if (p.y > W - 4) vy = Math.min(vy, -0.4);
        const n = len(vx, vy) || 1;
        return [vx / n, vy / n];
    }

    /* ---------------- la bocha ---------------- */

    private moveBall(dt: number) {
        const b = this.ball;
        b.lock = Math.max(0, b.lock - dt);
        const h = b.holder;
        if (h) {
            const side = h.dodge > 0 ? Math.sin(h.dodge * 24) * 0.7 : 0;
            b.x = clamp(h.x + h.fx * 1.05 - h.fy * side, 0.1, L - 0.1);
            b.y = clamp(h.y + h.fy * 0.9 + h.fx * side, 0.1, W - 0.1);
            b.z = 0;
            return;
        }
        const px = b.x;
        const py = b.y;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.z > 0 || b.vz > 0) {
            b.z += b.vz * dt;
            b.vz -= 9.8 * dt;
            if (b.z <= 0) {
                b.z = 0;
                b.vz = b.vz < -3 ? -b.vz * 0.3 : 0;
            }
        } else {
            const f = Math.exp(-FRICTION * dt);
            b.vx *= f;
            b.vy *= f;
        }
        this.checkLines(px, py);
        if (this.legal && !this.inCircle(this.legal.side, b.x, b.y)) this.legal = null;
    }

    private checkLines(px: number, py: number) {
        const b = this.ball;
        const lastSide = b.last?.side ?? 0;
        if (b.y < 0 || b.y > W) {
            this.freeHit(lastSide === 0 ? 1 : 0, clamp(b.x, 2, L - 2), b.y < 0 ? 0.5 : W - 0.5, 'LATERAL');
            return;
        }
        if (b.x >= 0 && b.x <= L) return;
        const att: Side = b.x > L ? 0 : 1;
        const line = att === 0 ? L : 0;
        const k = (line - px) / (b.x - px || 1);
        const y = py + (b.y - py) * k;
        const off = Math.abs(y - CY);
        if (off < GOAL_HALF && b.z < GOAL_H && this.legal?.side === att) return this.goal(att);
        if (this.legal?.side === att && ((off < GOAL_HALF + 0.35 && b.z < GOAL_H + 0.2) || (off < GOAL_HALF && b.z < GOAL_H + 0.3))) {
            // Palo o travesaño: vuelve a la cancha.
            b.x = line - this.dirOf(att) * 0.3;
            b.vx = -b.vx * 0.45;
            b.vy += (this.rand() - 0.5) * 7;
            b.live = false;
            this.emit('palo');
            this.shake = 2;
            this.say('PALO', null, 0.8);
            return;
        }
        const def: Side = att === 0 ? 1 : 0;
        if (lastSide === def) this.freeHit(att, line - this.dirOf(att) * LINE_23, clamp(y, 6, W - 6), 'CÓRNER LARGO');
        else this.freeHit(def, line - this.dirOf(att) * 14.6, clamp(y, 8, W - 8), off < GOAL_HALF && b.z < GOAL_H ? 'NO VALE' : 'SALIDA', off < GOAL_HALF && b.z < GOAL_H ? 'El tiro salió de afuera del área' : null);
    }

    private goal(side: Side) {
        const by = this.legal ?? this.squad[side][this.squad[side].length - 1];
        this.countGoal(side, by, 'jugada');
        this.phase = 'goal';
        this.phaseT = 2.4;
        this.startSide = side === 0 && !this.cfg.practice ? 1 : 0;
        this.ball.vx = this.ball.vy = 0;
        this.ball.x = this.goalX(side) + this.dirOf(side) * 1;
        this.charge = null;
        this.shake = 4;
        this.emit('gol');
        this.say('GOL', `${this.name(by)} · ${side === 0 ? this.cfg.home.name : this.cfg.away.name}`, 2.3);
    }

    private release(p: Player, vx: number, vy: number, vz: number) {
        const b = this.ball;
        b.holder = null;
        b.last = p;
        b.lock = 0.35;
        b.vx = vx;
        b.vy = vy;
        b.vz = vz;
        b.z = vz > 0 ? 0.05 : 0;
        b.live = false;
        b.target = null;
        b.tried.clear();
        this.legal = this.inCircle(p.side, b.x, b.y) ? p : null;
        this.taker = null;
        this.first = null;
        p.swing = 0.28;
    }

    private bestMate(p: Player, dir: { x: number; y: number }, long: boolean): Player | null {
        const m = len(dir.x, dir.y) || 1;
        let best: Player | null = null;
        let bestV = -Infinity;
        for (const q of this.squad[p.side]) {
            if (q === p) continue;
            const d = dist(p, q);
            const cos = ((q.x - p.x) * dir.x + (q.y - p.y) * dir.y) / (d * m || 1);
            const v = cos * 3 - Math.abs(d - (long ? 30 : 14)) / (long ? 22 : 16) - this.pressure(q) * 0.5 + (long ? 0 : Math.min(2, this.lane(p.x, p.y, q.x, q.y, this.foes(p.side))) * 0.3);
            if (v > bestV) {
                bestV = v;
                best = q;
            }
        }
        return best;
    }

    /** Cuánta marca tiene encima, de 0 a 1. */
    private pressure(p: Player) {
        let d = 99;
        for (const q of this.foes(p.side)) d = Math.min(d, dist(p, q));
        return clamp(1 - (d - 1) / 6, 0, 1);
    }

    private sendPass(p: Player, to: Player, long: boolean) {
        const b = this.ball;
        const d0 = dist(b, to);
        const eta = clamp(d0 / 17, 0.2, 1.4);
        const err = ((11 - p.sk.drb) / 10) * d0 * 0.035;
        const tx = clamp(to.x + to.vx * eta * 0.8 + (this.rand() - 0.5) * 2 * err, 1.5, L - 1.5);
        const ty = clamp(to.y + to.vy * eta * 0.8 + (this.rand() - 0.5) * 2 * err, 1.5, W - 1.5);
        const d = len(tx - b.x, ty - b.y) || 1;
        const lift = long && d > 14;
        const air = clamp(d / 21, 0.7, 1.7);
        // Al ras: la velocidad justa para llegar todavía viva. Aérea: cae en el lugar.
        const v = lift ? (d * 0.92) / air : clamp(d * FRICTION + 8, 11, 27);
        this.release(p, ((tx - b.x) / d) * v, ((ty - b.y) / d) * v, lift ? 4.9 * air : 0);
        b.target = to;
        this.passer = p;
        this.charge = null;
        this.emit('pase');
        if (p.side === 0 && to.i > 0) this.ctrl = to;
    }

    private shoot(p: Player, power: number, aim: number, first = false) {
        const b = this.ball;
        const gx = this.goalX(p.side);
        const inside = this.inCircle(p.side, b.x, b.y);
        const d = len(gx - b.x, CY - b.y);
        const err = (0.5 + ((11 - p.sk.sht) / 10) * 2.6) * (0.45 + d / 17) * (0.6 + power * 0.75) * (this.foe(p) ? this.k.aim : EVEN.aim) * (first ? 1.2 : 1) + this.pressure(p) * 0.5;
        const ty = CY + aim * GOAL_HALF * 0.86 + (this.rand() + this.rand() - 1) * err;
        // Un toque es empuje: sale ya, preciso y manso. Cargado es pegada: rápido, y se abre más.
        const v = 18 + power * 17;
        const m = len(gx - b.x, ty - b.y) || 1;
        // Pasada de carga, se levanta y se puede ir por arriba.
        const vz = power > 0.5 ? (power - 0.5) * 9 + (power > 0.94 ? 2.4 * this.rand() : 0) : 0;
        this.release(p, ((gx - b.x) / m) * v, ((ty - b.y) / m) * v, vz);
        b.live = inside;
        this.volley = first;
        if (inside) this.stats.shots[p.side]++;
        this.emit('golpe');
        this.shake = Math.max(this.shake, 1 + power);
    }

    /* ---------------- la disputa ---------------- */

    private startDodge(p: Player) {
        // Vos podés encadenarlos, pero cansan: los de la máquina esperan el tiempo entero.
        if (p.stun > 0 || (this.human(p) ? p.dodge : p.dodgeCd) > 0) return false;
        p.spent = p.dodgeCd > 0 ? Math.min(4, p.spent + 1) : 0;
        p.dodge = 0.34;
        p.dodgeCd = this.dodgeWait(p);
        // El regate sale para donde apuntás, o hacia el lado con más cancha.
        const s = Math.abs(this.input.y) > 0.3 && this.human(p) ? Math.sign(this.input.y) : p.y > CY ? -1 : 1;
        p.vy += (s * 4) / (1 + p.spent);
        this.emit('mira');
        return true;
    }

    private tryTackle(p: Player) {
        if (p.stun > 0 || (this.human(p) ? p.tackle : p.tackleCd) > 0) return false;
        const jump = p.tackleCd > 0 ? 2 : 5; // el envión entero es para el primero
        p.tackle = 0.3;
        p.tackleCd = 0.75;
        const h = this.ball.holder;
        if (h ? h.side !== p.side : this.human(p)) {
            const d = dist(p, this.ball) || 1;
            if (d < 4) {
                p.vx += ((this.ball.x - p.x) / d) * jump;
                p.vy += ((this.ball.y - p.y) / d) * jump;
            }
        }
        return true;
    }

    private contest(dt: number) {
        const b = this.ball;
        const h = b.holder;
        if (h) {
            if (this.grace > 0) return;
            for (const p of this.foes(h.side)) {
                if (p.stun > 0) continue;
                const d = dist(p, b);
                if (!this.human(p) && p.tackleCd <= 0 && d < 2.3) {
                    const base = this.foe(p) ? this.k.tackle : this.cfg.auto ? EVEN.tackle : this.k.mate;
                    if (this.rand() < dt * base * 5) this.tryTackle(p);
                }
                if (p.tackle > 0 && d < 1.7) {
                    this.resolveTackle(p, h);
                    return;
                }
            }
            return;
        }
        this.keeperSave();
        if (b.holder || this.phase !== 'play') return;
        const speed = len(b.vx, b.vy);
        if (b.z > 1.3) return;
        const near = this.players
            .filter((p) => Math.abs(p.x - b.x) < REACH && Math.abs(p.y - b.y) < REACH)
            .filter((p) => p.off <= 0 && p.stun <= 0 && !(p === b.last && b.lock > 0) && dist(p, b) < REACH)
            .sort((p, q) => dist(p, b) - dist(q, b) || p.side - q.side || p.i - q.i);
        for (const p of near) {
            if (p.i === 0 && b.live) continue; // eso lo resuelve la atajada
            const mate = b.last?.side === p.side;
            if (b.live) {
                // Tiro al arco: una defensora en el camino lo tapa a veces, y a veces con el pie.
                if (mate || b.tried.has(p)) continue;
                b.tried.add(p);
                if (this.rand() < BLOCK) {
                    if (this.rand() < FOOT_SHOT) return this.foot(p);
                    this.deflect(p, 0.3);
                    return;
                }
                continue;
            }
            if (!mate && b.target && speed > 9) {
                // Corte de pase: una sola chance por jugadora.
                if (b.tried.has(p)) continue;
                b.tried.add(p);
                const cut = this.foe(p) ? this.k.cut : EVEN.cut;
                if (this.rand() > cut + (p.sk.tkl - 6) * 0.03 + (this.human(p) && p === this.ctrl ? 0.3 : 0)) {
                    if (this.rand() < (this.inCircle(p.side === 0 ? 1 : 0, b.x, b.y) ? FOOT_AREA : FOOT_FIELD)) return this.foot(p);
                    continue;
                }
            }
            if (speed > 22 && !mate) {
                this.deflect(p, 0.25);
                return;
            }
            const before = b.last?.side;
            const first = this.first;
            const quick = this.quick;
            this.give(p);
            if (before !== undefined && before !== p.side) this.turnover(0.25);
            if (first && p === this.ctrl && p.side === 0) {
                this.first = null;
                this.shoot(p, first.power, this.input.y, true);
                return;
            }
            if (quick && p === this.ctrl && p.side === 0) {
                this.quick = null;
                this.pass(quick.long);
                return;
            }
            if (p.i === 0) this.keeperOut(p);
            return;
        }
        if (b.target && speed < 2.5) b.target = null;
    }

    /** Cambió de manos: un respiro sin quites, y a salir rápido. */
    private turnover(grace: number) {
        this.grace = grace;
        this.turnT = 3;
        this.possT = 0;
        this.passer = null;
    }

    private deflect(p: Player, keep: number) {
        const b = this.ball;
        const sp = len(b.vx, b.vy) * keep;
        const a = this.rand() * Math.PI * 2;
        b.vx = -b.vx * keep * 0.6 + Math.cos(a) * sp;
        b.vy = b.vy * keep + Math.sin(a) * sp;
        b.vz = 0;
        b.z = 0;
        b.last = p;
        b.lock = 0.25;
        b.live = false;
        b.target = null;
        this.emit('quite');
    }

    private resolveTackle(p: Player, h: Player) {
        p.tackle = 0;
        const edge = (p.sk.tkl - h.sk.drb) * 0.035;
        const base = this.human(p) ? this.k.userTackle : this.human(h) ? 0.34 + this.k.tackle * 0.35 : 0.45;
        // De atrás cuesta más y se paga con falta.
        const behind = (h.x - p.x) * h.fx + (h.y - p.y) * h.fy > 0.5;
        // El regate bien tirado deja pagando a la que va; tirado antes de tiempo, te agarra desacomodada.
        const late = h.dodge <= 0 && h.dodgeCd > this.dodgeWait(h) - 0.75;
        const win = h.dodge > 0 ? 0.08 + h.spent * 0.14 : clamp(base + edge - (behind ? 0.25 : 0) + (late ? 0.18 : 0), 0.08, 0.92);
        if (this.rand() < win) {
            this.stats.tackles[p.side]++;
            h.stun = 0.45;
            this.emit('quite');
            this.shake = Math.max(this.shake, 1);
            if (this.rand() < 0.65) {
                this.give(p);
                this.turnover(0.35);
            } else {
                const b = this.ball;
                b.holder = null;
                b.last = p;
                b.lock = 0.1;
                b.vx = p.vx * 0.6 + (this.rand() - 0.5) * 8;
                b.vy = p.vy * 0.6 + (this.rand() - 0.5) * 8;
                b.target = null;
                b.live = false;
                this.legal = null;
                this.charge = null;
            }
            return;
        }
        // En el área la árbitra no perdona.
        const strict = this.inCircle(h.side, h.x, h.y) ? 0.16 : 0;
        if (this.rand() < (behind ? 0.45 : h.dodge > 0 && !h.spent ? 0.34 : 0.24) + strict) {
            this.foul(p, h, behind);
            return;
        }
        p.stun = h.dodge > 0 && !h.spent ? 0.9 : 0.62;
    }

    /** Lo que tarda en poder volver a regatear. */
    private dodgeWait(p: Player) {
        return 1.5 - p.sk.drb * 0.05;
    }

    private keeperSave() {
        const b = this.ball;
        if (!b.live || !b.last) return;
        const gk = this.keeper(b.last.side === 0 ? 1 : 0);
        if (b.tried.has(gk) || gk.off > 0) return;
        if (Math.abs(b.x - gk.x) > 0.9) return;
        const off = Math.abs(b.y - gk.y);
        if (off > 2.3 || b.z > 2.2) return;
        b.tried.add(gk);
        const speed = len(b.vx, b.vy);
        const quality = (this.foe(gk) ? this.k.keeper : this.cfg.auto ? EVEN.keeper : this.k.glove) - (this.volley ? 0.1 : 0);
        const p = clamp(quality + (gk.sk.tkl - 6) * 0.03 + 0.25 - off * 0.24 - (speed - 24) * 0.018 - b.z * 0.07, 0.05, 0.95);
        gk.dive = 0.5;
        if (this.rand() > p) return;
        this.emit('atajada');
        this.say('ATAJADA', this.name(gk), 0.9);
        if (this.rand() < 0.35) {
            this.give(gk);
            this.keeperOut(gk);
        } else this.deflect(gk, 0.32);
    }

    /** La arquera no juega con la bocha: la saca enseguida para la que esté mejor. */
    private keeperOut(gk: Player) {
        let to = this.squad[gk.side][0];
        let best = -Infinity;
        for (const q of this.squad[gk.side]) {
            const v = Math.min(3, this.lane(gk.x, gk.y, q.x, q.y, this.foes(gk.side))) * 0.6 - this.pressure(q) * 1.4 - Math.abs(dist(gk, q) - 20) * 0.02;
            if (v > best) {
                best = v;
                to = q;
            }
        }
        this.sendPass(gk, to, dist(gk, to) > 24);
    }

    /* ---------------- decisiones de la máquina ---------------- */

    private brain() {
        const h = this.ball.holder;
        if (!h || this.human(h) || h.think > 0) return;
        h.think = (this.foe(h) ? this.k.think : EVEN.think) * (0.7 + this.rand() * 0.6);
        const dir = this.dirOf(h.side);
        const press = this.pressure(h);
        const gx = this.goalX(h.side);
        const d = len(gx - this.ball.x, CY - this.ball.y);
        const foes = this.foes(h.side);
        if (this.inCircle(h.side, this.ball.x, this.ball.y)) {
            const angle = Math.abs(h.y - CY) / (Math.abs(gx - h.x) + 1);
            const clean = this.lane(this.ball.x, this.ball.y, gx, CY, foes) > 1.2;
            const want = 0.02 + (1 - d / 18) * 0.7 + press * 0.12 + (clean ? 0.14 : -0.1) - clamp(angle - 1, 0, 1.5) * 0.3;
            if (this.rand() < want) {
                const gk = this.keeper(h.side === 0 ? 1 : 0);
                const corner = gk.y > CY ? -1 : 1;
                // Encima del arco, empuje; de lejos y con tiempo, pegada.
                const power = d < 7 || press > 0.7 ? 0.15 + this.rand() * 0.3 : 0.4 + this.rand() * 0.5;
                this.shoot(h, power, corner * (0.45 + this.rand() * 0.5));
                return;
            }
        }
        if (press > 0.72 && h.dodgeCd <= 0 && this.rand() < 0.08 + h.sk.drb * 0.02) {
            this.startDodge(h);
            return;
        }
        // Cuanto más la tiene, más la suelta: nadie se queda girando en una punta.
        if (this.rand() > 0.03 + press * 0.38 + this.holdT * 0.08) return;
        let best: Player | null = null;
        let bestV = -Infinity;
        let air = false;
        const fwd = (this.turnT > 0 ? 0.07 : 0.045) + Math.min(this.possT, 10) * 0.002;
        for (const q of this.squad[h.side]) {
            if (q === h) continue;
            const far = dist(h, q);
            let open = Math.min(3.5, this.lane(this.ball.x, this.ball.y, q.x, q.y, foes)) * 0.5;
            // Línea tapada: si está lejos y sola, por arriba.
            const over = open < 0.7 && far > 22;
            if (over) open = 0.7;
            const v = (q.x - h.x) * dir * fwd + open - this.pressure(q) * 1.2 - Math.abs(far - 15) * 0.03 + (this.inCircle(h.side, q.x, q.y) ? 0.7 : 0) - (q === this.passer ? 0.5 : 0) + this.rand() * 0.5;
            if (v > bestV) {
                bestV = v;
                best = q;
                air = over;
            }
        }
        if (best && bestV > 0.9 - press * 0.9 - this.holdT * 0.25) this.sendPass(h, best, air);
    }
}
