/*
 * Primera Hockey: once contra once, cuatro cuartos.
 *
 * El gol solo vale si el último toque del ataque fue dentro del área. Las infracciones de la defensa en su
 * área dan córner corto, que se juega con dos toques (dirección y altura); el arco se defiende eligiendo lado.
 * Los mata-mata empatados se definen mano a mano: ocho segundos desde las 23 contra la arquera.
 */
import { LEE } from './lectura.ts';
import { nameOf, clamp, ovrAt, type MatchTeam, type Player } from '../data/model.ts';
import { pulse, quite, REACH, SWEET, TOUCH } from './quite.ts';
import { DRAG, dragTip, DT, Match, other, type Body, type Choice, type Input, type MatchOptions, type Notice, type Side, SPAN, turn } from './core.ts';

export const L = 45.7;
export const W = 27.5;
export const GW = 1.83; // medio arco
export const GH = 2.14;
export const D = 14.63;
const QUARTER = 900;
const FRICTION = 2.7;
/** El golpe del córner corto, a ras del piso. */
const LOW = 0.2;
const G = 9.8;
/** Cuánto corre el viento a la bocha que va por el aire: poco, es chica y pesada. */
const WIND = 0.1;

/** ¿Está dentro del área que ataca quien va hacia `at`? */
export const inD = (x: number, z: number, at: number) => { const dx = L - x * at, dz = Math.max(0, Math.abs(z) - GW); return dx >= 0 && dx * dx + dz * dz < D * D; };

/** Un tiro libre del ataque se juega a cinco metros del área o más: así ninguna pelota entra sin recorrerlos. */
export function backFromD(x: number, z: number, at: number): { x: number; z: number } {
    const dx = L - x * at, dz = Math.max(0, Math.abs(z) - GW), r = Math.hypot(dx, dz), need = D + 5;
    if (r >= need) return { x, z };
    if (r < 0.01) return { x: at * (L - need), z };
    const k = need / r;
    return { x: at * (L - dx * k), z: dz > 0 ? Math.sign(z) * (GW + dz * k) : z };
}

/** Segundos de cada mano a mano en la definición. */
export const DUEL = 8;
/** Cuántas defensoras de la máquina cubren a la que sale al cruce, contra una persona. */
const COVER = { facil: 0, aficionado: 0, casual: 0, normal: 0, dificil: 1, leyenda: 2, extremo: 2 };
/** Segundos con Pase apretado para que la bocha salga por arriba. Un toque normal dura la mitad o menos. */
export const AIR = 0.38;
/** Nadie se le acerca a menos de esto a la que espera un pase por arriba, hasta que la toca. */
export const ROOM = 5;
/** Con cuántos segundos de bocha en el palo sale una segunda a cerrar, de Normal para arriba. */
export const HOG = 2;
/** Con una rival más cerca que esto y en el camino de la bocha, levantarla es peligro (regla 9.9). */
const RISK = 5;
/** Un tiro que pega en el cuerpo por encima de esta altura no es pie: es peligro. */
const KNEE = 0.5;
/** Cuánto dura la ventaja de tirar apenas se recibe un pase. */
const FRESH = 1.4;

/** El aviso de una falta común lleva `kind`: se puede mostrar más chico que un gol o una tarjeta. */
export interface FoulNotice extends Notice { kind: 'falta' }
/** Las tres formas de jugar un córner corto propio. */
export type CornerPlay = 'arrastrada' | 'costado' | 'desvio';
const PLAYS: { id: CornerPlay; label: string; hint: string; key: Choice['key'] }[] = [
    { id: 'arrastrada', label: 'Arrastrada', hint: 'Lugar y fuerza. Sale una a taparte', key: 'a' },
    { id: 'costado', label: 'Al costado', hint: 'Elegís el lugar. Tiro con menos ángulo', key: 'b' },
    { id: 'desvio', label: 'Desvío', hint: 'En el palo. Si no la toca, se va', key: 'c' },
];
/** La regla de cada falta en una frase: `own` cuando la hizo la rival (te favorece) y `them` después del apellido. */
export const RULES: Record<string, [own: string, them: string]> = {
    'Golpe al palo': ['Le pegó al palo de la tuya', 'le pegó al palo de la rival'],
    'Quite desde atrás': ['Entró desde atrás, sin llegar a la bocha', 'entró desde atrás, sin llegar a la bocha'],
    'Pie': ['La bocha le pegó en el pie', 'la tocó con el pie'],
    'Pie en el área': ['La paró con el pie adentro del área', 'la paró con el pie adentro del área'],
    'Pie en la línea': ['El pie salvó un gol hecho', 'salvó un gol hecho con el pie'],
    'Revés del palo': ['La jugó con el lado redondo del palo', 'la jugó con el lado redondo del palo'],
    'Bocha peligrosa': ['La levantó o le pegó fuerte con una tuya encima', 'la levantó o le pegó fuerte con una rival encima'],
    'Obstrucción': ['Tapó la bocha con el cuerpo', 'tapó la bocha con el cuerpo'],
    'Cinco metros': ['No dejó bajar tranquila la bocha que venía por arriba', 'se metió a menos de cinco metros de la que recibía'],
    'Directa al área': ['La metió en el área directo desde el saque', 'la metió en el área directo desde el saque'],
    'Afuera a propósito': ['La sacó por su fondo a propósito', 'la sacó por su fondo a propósito'],
};
interface Set { kind: 'pc' | 'stroke'; /** Cómo se juega el corto propio. */ play?: CornerPlay; /** Cuánto la espera la defensa, de 0 a 1: sube si repetís. */ read: number; /** La que recibe al costado o desvía. */ via: number; /** La segunda que sale, y si llega a cortar. */ second: number; cut: boolean; fly: number; team: Side; stage: number; t: number; aim: number; h: number; q: number; guess: number; /** Hacia dónde piensa tirar la máquina, para que se le note. */ tell?: number; s: number; taker: number; stop: number; inj: number; /** La defensora que sale primera: la única que tapa el tiro. */ runner: number }

/** Lo que vale para gambetear: manos y velocidad. */
export const dribbleOf = (b: Body) => b.man * 0.65 + b.vel * 0.35;

export class HockeyMatch extends Match {
    readonly sport = 'hockey' as const;
    poss: Side = 0;
    last: { team: Side; who: number; inD: boolean } = { team: 0, who: 0, inD: false };
    shot: { team: Side; who: number; t: number; tried: number[]; bonus: number; how?: 'De primera' | 'Desvío'; /** La esperaban: la arquera no da rebote. */ late?: boolean; /** Un penal: atajado, se terminó. */ stroke?: boolean } | null = null;
    pass: { team: Side; to: number; tried: number[]; t: number; /** Define al llegar, sin pararla. */ first?: boolean } | null = null;
    /** Pase por arriba en vuelo: dónde y cuándo cae. `bold` es la rival que no respeta los cinco metros. */
    air: { team: Side; to: number; x: number; z: number; t: number; T: number; bold: number; judged: boolean } | null = null;
    fh: { team: Side; x: number; z: number; why: string } | null = null;
    /** Un saque del ataque adentro de las 23: no entra al área hasta que recorre cinco metros y la vuelve a jugar el ataque, o la toca la defensa. */
    private near: { team: Side; x: number; z: number; run: number } | null = null;
    /** La que le apuntó a su propio fondo con un bochazo: si sale por ahí, fue a propósito. */
    private back = -1;
    set: Set | null = null;
    /** Definición mano a mano en los mata-mata. */
    shootout: { turn: number; goals: [number, number]; taken: [number, number] } | null = null;
    duel: { team: Side; taker: number; t: number } | null = null;
    /** Quién jugó sin arquera: el lugar lo ocupa una de campo. */
    readonly empty: [boolean, boolean] = [false, false];
    private keeperId: [string, string] = ['', ''];
    private flick: { who: number; tz: number; pw: number; t: number } | null = null;
    private booked = new Map<string, number>();
    private next: (() => void) | null = null;
    private wait = 0;
    private safe = 0;
    private evade = 0;
    private evadeCd = 0;
    /** La esquivada deja atrás a una sola rival: la segunda que llega ya la lee. */
    private dodged = -1;
    private think = 0;
    private head = 0;
    private fouls: [number, number] = [0, 0];
    private subsDone = 0;
    private firstPush: Side;
    private time = 0;
    private trapCd = new Map<number, number>();
    /** La última que la tuvo: si se la queda una rival, la perdió ella. Después de un tiro o de una atajada no la perdió nadie. */
    private tuvo: Player | null = null;
    /** La definición mano a mano no va a la planilla: es otra cosa que el partido. */
    protected override get cuenta() { return this.phase === 'play' && !this.shootout; }
    /** Desde cuándo la lleva la misma, y quién la acaba de recibir de un pase. */
    private since = 0;
    private fed = { who: -1, t: -9 };
    private corners: [CornerPlay[], CornerPlay[]] = [[], []];

    constructor(home: MatchTeam, away: MatchTeam, opt: MatchOptions) {
        super(home, away, opt);
        this.build();
        this.firstPush = this.rng.chance(0.5) ? 0 : 1;
        if (this.drilling) this.drill(); else this.kickOff(this.firstPush);
    }
    /** La jugada que se practica, otra vez desde el principio. */
    private get drilling() { return !!this.opt.practice && this.opt.practice !== 'cancha'; }
    private drill() {
        const t = (this.human < 0 ? 0 : this.human) as Side;
        this.drillT = 0; this.meter = null; this.choices = null; this.pass = null; this.shot = null; this.set = null; this.fh = null;
        for (const b of this.bodies) { b.out = 0; b.lock = 0; b.st = 1; }
        if (this.opt.practice === 'corto') { this.clearBall(0, 0); this.setPiece('pc', t); return; }
        const s = (this.shootout ??= { turn: 0, goals: [0, 0], taken: [0, 0] }), a = this.opt.practice === 'atajar' ? other(t) : t;
        s.taken[a]++;
        this.startDuel(a);
    }
    /** Una lección de "Primeros pasos": corta lo que haya en curso y deja la jugada servida. */
    lesson(k: 'correr' | 'pase' | 'finta' | 'patada' | 'defensa' | 'tanto') {
        const t = (this.human < 0 ? 0 : this.human) as Side, d = other(t), at = this.att(t);
        this.set = null; this.fh = null; this.duel = null; this.shootout = null; this.notice = null; this.next = null; this.booked.clear();
        this.cam = 'tv'; this.camAt = null; this.safe = this.evade = this.evadeCd = 0; this.corners = [[], []];
        for (const u of [0, 1] as Side[]) if (this.empty[u]) this.toggleKeeper(u);
        this.notice = null;
        this.clearBall(0, 0); this.go('play'); this.trapCd.clear();
        const put = (b: Body, x: number, z: number, dir: number = at) => { b.x = b.tx = x; b.z = b.tz = z; b.vx = b.vz = 0; b.dir = dir > 0 ? 0 : Math.PI; };
        for (const b of this.bodies) { b.out = b.lock = b.cd = b.lift = 0; b.st = 1; this.pose(b, 'move'); }
        // Las que no participan esperan lejos: las tuyas atrás y las rivales contra su arco.
        const mine = this.field(t), foes = this.field(d), back = k === 'defensa' ? -26 : -18, far = k === 'tanto' ? -8 : 26;
        mine.forEach((b, i) => put(b, at * (back - (i % 3) * 4), (i - 4.5) * 5));
        foes.forEach((b, i) => put(b, at * (far + (k === 'tanto' ? -1 : 1) * (i % 3) * 4), (i - 4.5) * 5, -at));
        put(this.keeper(t), -at * (L - 1), 0); put(this.keeper(d), at * (L - 1), 0, -at);
        const me = mine[mine.length - 1];
        if (k === 'defensa') {
            const c = foes[foes.length - 1];
            put(me, -at * 6, 0); put(c, at * 6, 0, -at); c.st = 0.2;
            this.poss = d; this.give(c); this.think = 1; c.tx = -at; c.tz = 0; this.ctl = me.i;
        } else {
            put(me, k === 'tanto' ? at * (L - 20) : 0, 0);
            if (k === 'pase') { put(mine[0], at * 2, -8); put(mine[1], at * 2, 8); }
            if (k === 'finta') put(foes[0], at * 9, 0, -at);
            if (k === 'tanto') put(foes[0], at * (L - 11), 1.5, -at);
            this.poss = t; this.give(me);
        }
        this.ball.x = this.bodies[this.ball.holder].x; this.ball.z = 0;
    }
    private drillT = 0;
    get minute() { return this.clock / 60; }
    get whole() { return QUARTER * 4; }
    private keeper(t: Side) { return this.bodies[t === 0 ? 0 : this.bodies.length / 2]; }
    /** Se puede con la bocha en juego o parada, no con un córner corto o un penal ya cobrado. */
    /** La arquera vive de los pasos cortos y explosivos, y la que marca cerca de la bocha está agazapada para salir. */
    protected override spring(b: Body): number { return this.keeper(b.team).i === b.i ? 10.5 : this.ball.holder >= 0 && this.bodies[this.ball.holder].team !== b.team && Math.hypot(b.x - this.ball.x, b.z - this.ball.z) < 14 ? 9 : 0; }
    canSwapKeeper(t: Side) { return !this.opt.practice && !this.shootout && !this.over && this.phase !== 'set' && !this.set && this.ball.holder !== this.keeper(t).i; }
    /** Saca a la arquera y suma una jugadora de campo, o la hace volver. */
    swapKeeper(t: Side): boolean {
        if (!this.canSwapKeeper(t)) return false;
        this.toggleKeeper(t); return true;
    }
    private toggleKeeper(t: Side) {
        const k = this.keeper(t), pl = this.teams[t].players, S = this.bodies.length / 2;
        const j = this.empty[t] ? pl.findIndex((p) => p && p.id === this.keeperId[t])
            : pl.map((p, i) => ({ p, i })).filter((q) => q.i >= S && q.p && q.p.pos !== 'AR' && this.canEnter(q.p)).sort((a, b) => ovrAt(b.p, 'DL') - ovrAt(a.p, 'DL') || a.i - b.i)[0]?.i ?? -1;
        if (j < 0) return;
        if (!this.empty[t]) this.keeperId[t] = pl[0].id;
        else if (k.out > 0) {
            // La que entró por la arquera está sancionada: la cumple en el lugar de otra y el arco no queda vacío.
            const f = this.field(t).filter((b) => b.i !== k.i).sort((a, b) => ovrAt(a.p, a.pos) - ovrAt(b.p, b.pos) || a.i - b.i)[0];
            if (f) { [pl[0], pl[f.slot]] = [pl[f.slot], pl[0]]; f.p = pl[f.slot]; this.dress(f); f.out = k.out; k.out = 0; }
        }
        [pl[0], pl[j]] = [pl[j], pl[0]];
        this.empty[t] = !this.empty[t];
        k.p = pl[0]; k.pos = this.empty[t] ? 'DL' : 'AR'; this.dress(k);
        // Entra por la mitad de la cancha, como cualquier cambio.
        k.x = 0; k.z = -W; k.vx = k.vz = 0; k.lock = 0; this.pose(k, 'move');
        this.say(this.empty[t] ? 'Sin arquera' : 'Vuelve la arquera', this.empty[t] ? `${this.teams[t].name} suma a ${nameOf(k.p)} al ataque` : nameOf(k.p), 'info');
        this.pickCtl();
    }
    /** La máquina arriesga sobre el final si pierde por uno o dos, y se cubre apenas empata. */
    private bench() {
        if (this.phase !== 'play' && this.phase !== 'fh') return;
        for (const t of [0, 1] as Side[]) {
            if (t === this.human || (this.human >= 0 && this.opt.difficulty === 'facil')) continue;
            const down = this.score[other(t)] - this.score[t], want = down > 0 && down < 3 && this.clock > QUARTER * 4 - 150;
            if (want !== this.empty[t] && (!want || this.poss === t)) this.swapKeeper(t);
        }
    }
    private field(t: Side) { return this.squad(t).filter((b) => b.pos !== 'AR'); }

    step(raw: Input) {
        const input = this.fresh(raw, this.poss !== this.human ? 'def' : this.phase === 'play' && this.ball.holder < 0 && !this.pass ? 'suelta' : 'con');
        this.sfx.length = 0;
        this.time += DT;
        if (this.over) { for (const b of this.bodies) { b.tx = b.x; b.tz = b.z; this.seek(b, 0.3); } this.integrate(L + 3, W + 3); return; }
        this.pt += DT;
        if (this.drilling && !this.shootout && (this.phase === 'play' || this.phase === 'fh') && (this.drillT += DT) > 9) { this.play('whistle'); this.after(0.8, () => this.drill()); }
        if (!this.opt.practice && !this.shootout && (this.phase === 'play' || this.phase === 'fh')) {
            const g = (DT * QUARTER * 4) / this.opt.seconds;
            this.clock = Math.min(QUARTER * this.period, this.clock + g); // con la bocina sonada, el reloj queda quieto
            this.stats[this.poss].poss += DT;
            this.stats[this.ball.x * this.att(0) > 0 ? 0 : 1].terr += DT;
            this.benchTime(g); this.tire(g); this.bench();
            if (this.subsDone === 0 && this.clock > 2000) { this.subsDone = 1; this.cpuSubs(2); }
            if (this.subsDone === 1 && this.clock > 2900) { this.subsDone = 2; this.cpuSubs(2); }
            // El córner corto y el penal se juegan hasta que terminan, aunque suene la bocina. Un tiro que todavía no entró, no vale.
            if (this.clock >= QUARTER * this.period && !this.finishing()) { this.endQuarter(); return; }
        }
        if (this.safe > 0) this.safe -= DT;
        if (this.evade > 0) this.evade -= DT;
        if (this.evadeCd > 0) this.evadeCd -= DT;
        switch (this.phase) {
            case 'start': this.stepStart(input); break;
            case 'play': this.stepPlay(input); break;
            case 'fh': this.stepFh(input); break;
            case 'set': this.stepSet(input); break;
            case 'dead': this.stepDead(); break;
            // La que abre el partido saca los dos primeros cuartos; la otra, los dos últimos (regla 6.3).
            case 'break': if (this.pt > 2.2) this.kickOff(this.period === 2 ? this.firstPush : other(this.firstPush)); break;
        }
        this.integrate(L + 2.5, W + 2);
        const h = this.ball.holder;
        if (h >= 0) {
            const c = this.bodies[h], sw = Math.sin(c.phase * 1.3) * 0.12;
            if (this.flick?.who === h) { const [f, sd] = dragTip(this.flick.t); this.ball.x = c.x + Math.cos(c.dir) * f - Math.sin(c.dir) * sd; this.ball.z = c.z + Math.sin(c.dir) * f + Math.cos(c.dir) * sd; this.ball.y = 0.04; return; }
            this.ball.x = c.x + Math.cos(c.dir) * 0.72 - Math.sin(c.dir) * sw; this.ball.z = c.z + Math.sin(c.dir) * 0.72 + Math.cos(c.dir) * sw; this.ball.y = 0.04;
        }
    }

    /* ================= tiempos ================= */
    /** Hay un córner corto o un penal sin terminar: para el corto, hasta que la bocha se aleja cinco metros del área. */
    private live: 'pc' | 'stroke' | null = null;
    private finishing(): boolean {
        if (!this.live || this.phase !== 'play') return false;
        if (this.live === 'stroke') return !!this.shot;
        const at = this.att(this.liveFor), b = this.ball;
        return Math.hypot(L - b.x * at, Math.max(0, Math.abs(b.z) - GW)) < D + 5 && this.pt < 12;
    }
    private liveFor: Side = 0;
    private endQuarter() {
        this.cierra();
        this.meter = null; this.choices = null; this.shot = null; this.pass = null; this.ball.holder = -1; this.ball.vx = this.ball.vz = this.ball.vy = 0;
        this.clock = QUARTER * this.period;
        this.play('horn');
        for (const b of this.bodies) b.st = clamp(b.st + (this.period === 2 ? 0.3 : 0.18), 0, 1);
        const res = `${this.teams[0].short} ${this.score[0]} - ${this.score[1]} ${this.teams[1].short}`;
        if (this.period < 4) {
            const half = this.period === 2;
            this.say(half ? 'Entretiempo' : `Fin del ${this.period === 1 ? 'primer' : 'tercer'} cuarto`, res);
            this.period++;
            if (half) { this.flip = true; this.go('half'); } else this.go('break');
            return;
        }
        if (this.opt.knockout && this.score[0] === this.score[1]) {
            for (const b of this.bodies) if (b.out < 1e8) b.out = 0; // una verde o una amarilla sin terminar no impide patear; la roja, sí
            for (const t of [0, 1] as Side[]) if (this.empty[t]) this.toggleKeeper(t);
            this.shootout = { turn: this.rng.int(0, 1), goals: [0, 0], taken: [0, 0] };
            this.say('Definición mano a mano', `Cinco por lado, ${DUEL} segundos cada una`, 'info');
            this.after(2, () => this.nextStroke());
            return;
        }
        this.finish();
    }
    private finish() {
        const win = this.winner();
        this.play('long');
        this.say('Final del partido', win === -1 ? 'Empate' : `${this.tiebreak >= 0 ? 'Pasa' : 'Ganó'} ${this.teams[win].name}`, win === -1 ? 'info' : this.toneFor(win));
        for (const b of this.bodies) if (b.out <= 0) { b.lock = 0; this.pose(b, b.team === win ? 'joy' : 'sad'); }
        this.cam = 'joy'; this.camAt = null;
        this.go('end');
        this.over = true;
    }
    private nextStroke() {
        if (this.drilling) { this.drill(); return; }
        const s = this.shootout!;
        const left = (t: Side) => Math.max(0, 5 - s.taken[t]);
        // Después de los cinco, la muerte súbita solo se cierra cuando las dos patearon la misma cantidad.
        const dec = left(0) + left(1) > 0
            ? s.goals[0] > s.goals[1] + left(1) || s.goals[1] > s.goals[0] + left(0)
            : s.taken[0] === s.taken[1] && s.goals[0] !== s.goals[1];
        this.duel = null;
        if (dec) {
            this.tiebreak = s.goals[0] > s.goals[1] ? 0 : 1;
            this.finish();
            return;
        }
        // Cada serie de cinco la abre la que no abrió la anterior.
        const n = s.taken[0] + s.taken[1]; if (n && n % 10 === 0) s.turn++;
        const t = (s.turn % 2) as Side;
        s.turn++; s.taken[t]++;
        this.startDuel(t);
    }
    resume() { if (this.phase === 'half') this.kickOff(other(this.firstPush)); }
    private after(wait: number, next: () => void) { this.go('dead'); this.wait = wait; this.next = this.drilling ? () => this.drill() : next; this.pass = null; this.air = null; }
    private stepDead() {
        this.roll(); this.stepFiesta();
        for (const b of this.bodies) if (b.lock <= 0 && b.anim !== 'joy') { b.tx = b.x; b.tz = b.z; this.seek(b, 0.3); }
        if (this.pt >= this.wait) { const n = this.next; this.next = null; n?.(); }
    }
    private clearBall(x: number, z: number) { this.ball = { x, y: 0.04, z, vx: 0, vy: 0, vz: 0, holder: -1, spin: 0 }; this.shot = null; this.pass = null; this.air = null; this.lastAtt.inD = false; this.near = null; this.back = -1; }

    private kickOff(t: Side) {
        this.go('start');
        this.cam = 'tv'; this.camAt = null; this.set = null; this.fh = null;
        this.poss = t; this.live = null;
        this.clearBall(0, 0);
        for (const b of this.bodies) {
            if (b.out > 0) continue;
            const s = this.slots(b.team)[b.slot], at = this.att(b.team);
            b.x = at * Math.min(-1.2, -L + s.x * L * 1.22); b.z = s.z * W * 0.8; b.vx = b.vz = 0; b.lock = 0; b.lift = 0; b.dir = at > 0 ? 0 : Math.PI;
            if (b.team !== t && Math.hypot(b.x, b.z) < 5.2) b.x = -at * 5.2;
            this.pose(b, 'move');
        }
        const k = this.field(t).slice().sort((a, b) => Math.abs(a.x) + Math.abs(a.z) - Math.abs(b.x) - Math.abs(b.z) || a.i - b.i)[0];
        k.x = -this.att(t) * 0.7; k.z = 0;
        this.last = { team: t, who: k.i, inD: false };
        this.ctl = t === this.human ? k.i : this.human >= 0 ? this.nearest(this.human as Side, 0, 0, (b) => b.pos !== 'AR')!.i : -1;
    }
    private stepStart(inp: Input) {
        const mine = this.poss === this.human;
        if (this.pt < (mine ? 0.5 : 1.1)) return;
        if (mine && this.pt < 4 && !(inp.a.up || inp.b.up || inp.c.hit || Math.hypot(inp.mx, inp.mz) > 0.3)) return;
        const k = this.nearest(this.poss, 0, 0)!;
        this.phase = 'play'; this.pt = 0;
        this.give(k); this.safe = 0.7;
        if (!mine || inp.a.up) { const m = this.mate(k, -this.att(k.team), 0); if (m) this.passTo(k, m, 0.3); }
        this.play('wood');
    }

    /* ================= juego ================= */
    private give(b: Body) {
        if (b.team !== this.poss) { this.stats[b.team].d++; if (!this.shootout) { this.anota(b.p, 'robos'); if (this.tuvo) this.anota(this.tuvo, 'perdidas'); } }
        this.tuvo = b.p;
        const high = !!this.air;
        if (high) { this.air = null; this.mark = null; }
        this.fed = !high && this.pass?.team === b.team && this.pass.to === b.i ? { who: b.i, t: this.time } : { who: -1, t: -9 };
        // Bajar la que viene por arriba lleva su tiempo: la defensa se acomoda.
        this.since = this.time - (high ? 1 : 0);
        if (high) b.lock = Math.max(b.lock, 0.3);
        this.ball.holder = b.i; this.ball.vx = this.ball.vy = this.ball.vz = 0;
        this.poss = b.team; this.shot = null; this.pass = null; this.flick = null; this.think = 0.1; this.head = 0;
        this.recibe(b); this.last = { team: b.team, who: b.i, inD: inD(b.x, b.z, this.att(b.team)) };
        this.pickCtl();
    }
    private pickCtl(next = false) {
        if (this.human < 0) { this.ctl = -1; return; }
        if (this.duel) { this.ctl = this.duel.team === this.human ? this.duel.taker : this.keeper(this.human as Side).i; return; }
        const t = this.human as Side, h = this.ball.holder;
        if (h >= 0 && this.bodies[h].team === t && this.bodies[h].pos !== 'AR') { this.ctl = h; return; }
        const bx = this.ball.x + this.ball.vx * 0.5, bz = this.ball.z + this.ball.vz * 0.5, at = this.att(t);
        const cost = (b: Body) => Math.hypot(b.x - bx, b.z - bz) + (this.poss !== t && (b.x - bx) * at > 1 ? 4 : 0);
        const l = this.field(t).filter((b) => b.lock <= 0).sort((a, b) => cost(a) - cost(b) || a.i - b.i);
        if (l.length) this.ctl = next && l[0].i === this.ctl && l[1] ? l[1].i : l[0].i;
    }

    /** Qué hace cada botón ahora mismo. */
    get buttons(): [string, string, string, string] { const l = this.main(); return [...l, this.phase === 'play' && this.ball.holder >= 0 && l[1] === 'Tirar' ? 'Arrastrada' : '']; }
    private main(): [string, string, string] {
        const mine = this.poss === this.human, c = this.ball.holder >= 0 ? this.bodies[this.ball.holder] : null;
        if (this.duel) return this.phase !== 'play' ? ['', '', ''] : this.duel.team === this.human ? ['', c && inD(c.x, c.z, this.att(c.team)) ? 'Tirar' : 'Bochazo', 'Regate'] : ['', 'Barrer', ''];
        if (this.phase === 'set') return ['', mine && this.set!.stage < 2 ? 'Tirar' : '', ''];
        if (this.phase === 'fh' || this.phase === 'start') return mine ? ['Pase', 'Bochazo', ''] : ['', '', ''];
        if (this.phase !== 'play') return ['', '', ''];
        if (mine && this.canFirst()) return ['Pase', this.pass!.first ? 'De primera' : 'Tirar', 'Regate'];
        return mine ? ['Pase', c && inD(c.x, c.z, this.att(c.team)) ? 'Tirar' : 'Bochazo', c ? `Regate ${Math.round(dribbleOf(c) * 100)}` : 'Regate'] : ['Cambiar', 'Quite', 'Presión'];
    }
    /** Hay un pase propio por el piso en camino a una que está en el área: se puede definir sin pararla. */
    private canFirst() {
        const p = this.pass; if (!p || p.team !== this.human || this.air || this.ball.holder >= 0) return false;
        const q = this.bodies[p.to]; return inD(q.x + q.vx * 0.2, q.z + q.vz * 0.2, this.att(q.team));
    }
    /** El regate tarda en volver: el botón se ve apagado mientras tanto. */
    get cooling() { return this.poss === this.human && this.evadeCd > 0; }
    private stepPlay(inp: Input) {
        if (this.cam === 'kick' && !this.shootout && this.pt > 1) { this.cam = 'tv'; this.camAt = null; }
        if (this.shootout) { this.stepDuel(inp); return; }
        const h = this.ball.holder;
        if (h >= 0) {
            const c = this.bodies[h];
            if (this.straight()) return;
            this.last = { team: c.team, who: c.i, inD: inD(c.x, c.z, this.att(c.team)) };
            this.trackD();
            if (this.last.inD) this.lastAtt = { team: c.team, inD: true };
            if (c.pos === 'AR') { this.clearance(c); return; }
            if (c.i === this.ctl) this.userCarry(c, inp); else this.cpuCarry(c);
            if (this.phase !== 'play') return;
            if (Math.abs(c.z) > W || Math.abs(c.x) > L) { this.out(); return; }
            this.positions(inp);
            if (this.ball.holder === c.i) this.tackles(c, inp);
            return;
        }
        this.roll();
        if (this.straight()) return;
        this.trackD();
        this.positions(inp);
        this.touch(inp);
    }
    /** Sigue el saque del ataque adentro de las 23 y cobra si entra directo al área (regla 13.2 f). La que pasa por arriba, sin que nadie llegue, no cuenta. */
    private straight(): boolean {
        const n = this.near, b = this.ball; if (!n) return false;
        n.run += Math.hypot(b.x - n.x, b.z - n.z); n.x = b.x; n.z = b.z;
        if (b.holder >= 0 && (this.bodies[b.holder].team !== n.team || n.run >= 5)) { this.near = null; return false; }
        if (b.y > 2 || !inD(b.x, b.z, this.att(n.team))) return false;
        this.near = null; b.holder = -1; this.foul(this.bodies[this.last.who], 'Directa al área', false); return true;
    }
    /** ¿Ese pase metería el saque directo en el área? */
    private barred(c: Body, q: Body): boolean {
        const at = this.att(c.team); if (this.near?.team !== c.team) return false;
        for (let k = 0.2; k < 1.01; k += 0.2) if (inD(c.x + (q.x - c.x) * k, c.z + (q.z - c.z) * k, at)) return true;
        return false;
    }
    /** Si la pelota sale del área, el toque del ataque adentro ya no vale para un gol en contra. */
    private trackD() {
        const b = this.ball;
        if (this.lastAtt.inD && Math.abs(b.x) < L && !inD(b.x, b.z, this.att(this.lastAtt.team))) this.lastAtt.inD = false;
    }

    /* ================= definición mano a mano ================= */
    private startDuel(t: Side) {
        const at = this.att(t), s = this.shootout!, d = other(t), k = this.keeper(d);
        const F = this.field(t).slice().sort((a, b) => b.pie + b.man - a.pie - a.man || a.i - b.i), c = F[(s.taken[t] - 1) % Math.min(5, F.length)]; // en la muerte súbita patean las mismas cinco
        this.set = null; this.fh = null; this.clearBall(0, 0);
        // Las demás esperan detrás de la mitad de la cancha.
        for (const q of this.bodies) if (q.out <= 0 && q !== c && q !== k) { q.x = -at * (6 + (q.slot % 4) * 1.6); q.z = (q.slot - 5) * 2 + (q.team ? 1 : 0); q.vx = q.vz = 0; q.lock = 0; this.pose(q, 'move'); }
        c.x = at * (L - 23.6); c.z = 0; k.out = 0; k.x = at * (L - 0.5); k.z = 0;
        for (const q of [c, k]) { q.vx = q.vz = 0; q.lock = 0; q.cd = 0; q.st = Math.max(q.st, 0.8); this.pose(q, 'move'); }
        c.dir = at > 0 ? 0 : Math.PI; k.dir = at > 0 ? Math.PI : 0;
        this.duel = { team: t, taker: c.i, t: 0 };
        this.go('play'); this.cam = 'tv'; this.camAt = null;
        this.give(c); this.safe = 0.5; this.evade = this.evadeCd = 0;
        this.say(nameOf(c.p), `${s.goals[0]} - ${s.goals[1]} en la serie`, this.toneFor(t));
        this.play('whistle');
    }
    private stepDuel(inp: Input) {
        const d = this.duel;
        if (!d) { // el penal que cobraron en la definición
            this.roll(); this.touch(inp);
            if (this.phase === 'play' && this.pt > 4) { this.shot = null; this.after(1, () => this.nextStroke()); }
            return;
        }
        const c = this.bodies[d.taker], k = this.keeper(other(d.team)), at = this.att(d.team), b = this.ball, mine = d.team === this.human;
        d.t += DT;
        if (d.t >= DUEL) { this.shot = null; this.play('horn'); this.say('Se terminó el tiempo', undefined, this.toneFor(k.team)); this.after(1.4, () => this.nextStroke()); return; }
        // La arquera sale a achicar. Si la manejás vos, el stick manda.
        if (k.lock <= 0) {
            if (k.i === this.ctl && Math.hypot(inp.mx, inp.mz) > 0.12) this.userRun(k, inp);
            else if (!this.shot) {
                // Si es la tuya y no la movés, se queda corta: achicar es cosa tuya.
                const lazy = k.team === this.human ? 0.4 : 1, gx = at * L, dx = b.x - gx, r = Math.hypot(dx, b.z) || 1, out = Math.min(r * 0.35, 1 + d.t * 1.2, 4.5) * lazy;
                k.tx = gx + (dx / r) * out; k.tz = (b.z / r) * out; this.seek(k, 0.8 * (0.5 + lazy / 2));
            }
            k.dir = Math.atan2(b.z - k.z, b.x - k.x);
        }
        if (b.holder === k.i) { this.say('Ataja', nameOf(k.p), this.toneFor(k.team)); this.after(1.4, () => this.nextStroke()); return; }
        if (b.holder === c.i) {
            this.last = { team: c.team, who: c.i, inD: inD(c.x, c.z, at) };
            if (mine) this.userCarry(c, { ...inp, a: none }); else this.cpuDuel(c, k, d.t);
            if (this.phase !== 'play') return;
            if (Math.abs(c.z) > W || Math.abs(c.x) > L) { this.out(); return; }
            if (b.holder === c.i) this.tackles(c, inp);
        } else {
            this.roll();
            if (!this.shot && c.lock <= 0) { if (mine && Math.hypot(inp.mx, inp.mz) > 0.12) this.userRun(c, inp); else this.attack(c, b.x, b.z, at, null, 0); }
            this.touch(inp);
        }
        this.mark = null;
        const q = Math.max(0, Math.ceil(DUEL - d.t));
        if (this.phase === 'play' && this.meter?.kind === 'power') this.meter.alert = `${this.meter.label}: ${q === 1 ? 'queda 1 segundo' : `quedan ${q} segundos`}`;
        else if (this.phase === 'play') { this.meter = { kind: 'timing', v: clamp(1 - d.t / DUEL, 0, 1), label: q === 1 ? 'Queda 1 segundo' : `Quedan ${q} segundos` }; }
    }
    /** La atacante de la máquina: encara, abre hacia un costado de la arquera y define. */
    private cpuDuel(c: Body, k: Body, t: number) {
        const at = this.att(c.team), gap = Math.hypot(k.x - c.x, k.z - c.z), dx = L - c.x * at;
        if (this.think <= 0) { this.think = 9; this.head = this.rng.chance(0.5) ? 1 : -1; }
        const side = this.head, a = gap < 7.5 ? Math.atan2(side * 1.1, at) : Math.atan2(-c.z, dx * at), v = this.topSpeed(c) * 0.8;
        this.push(c, Math.cos(a) * v, Math.sin(a) * v, 14);
        if (c.anim !== 'move' && c.at > (SPAN[c.anim] ?? 0.4)) this.pose(c, 'move');
        if (inD(c.x, c.z, at) && (gap < 4.4 || dx < 7 || t > DUEL - 1.6) && this.rng.chance(0.3)) this.shoot(c, side * GW * this.rng.float(0.45, 0.9), this.rng.float(0.35, 0.8));
    }

    /** Pelota suelta: rueda, frena y pica. */
    private roll() {
        const b = this.ball;
        if (b.holder >= 0) return;
        b.x += b.vx * DT; b.z += b.vz * DT; b.y += b.vy * DT;
        if (this.air && b.y > 0.05) { b.vx += this.wind.x * WIND * DT; b.vz += this.wind.z * WIND * DT; }
        if (b.y > 0.05 || b.vy > 0) b.vy -= G * DT;
        if (b.y < 0.04 && b.vy < -1.5 && this.air) { b.vx *= 0.4; b.vz *= 0.4; } // al picar pierde casi todo el envión
        if (b.y < 0.04) { b.y = 0.04; b.vy = b.vy < -1.5 ? -b.vy * 0.35 : 0; }
        const v = Math.hypot(b.vx, b.vz);
        if (b.y < 0.06 && v > 0) { const k = Math.max(0, v - FRICTION * DT) / v; b.vx *= k; b.vz *= k; }
        b.spin = v;
    }

    private touch(inp: Input) {
        const b = this.ball, v = Math.hypot(b.vx, b.vz);
        const s = this.shot;
        // Arco
        if (Math.abs(b.x) >= L) {
            const goalFor: Side = b.x * this.att(0) > 0 ? 0 : 1;
            if (Math.abs(b.z) < GW && b.y < GH) {
                if (this.last.team === goalFor && (this.last.inD || s?.bonus === 9)) { this.goal(goalFor); return; }
                if (this.last.team !== goalFor && this.shot === null && this.lastAtt.inD && this.lastAtt.team === goalFor) { this.goal(goalFor); return; }
            } else if (s && (Math.abs(Math.abs(b.z) - GW) < 0.12 || Math.abs(b.y - GH) < 0.12) && Math.abs(b.z) < GW + 0.2 && b.y < GH + 0.2) {
                this.play('post'); this.say('En el palo', undefined, 'info');
            }
            const far = Math.abs(b.z) < GW && b.y < GH && this.last.team === goalFor;
            this.out();
            if (far) this.say('No vale', 'El último toque fue afuera del área', this.toneFor(other(goalFor)));
            return;
        }
        if (Math.abs(b.z) > W) { this.out(); return; }
        if (s) { s.t += DT; if (this.saves(s, v)) return; }
        if (this.pass) this.pass.t += DT;
        if (inp.b.hit && this.canFirst()) this.pass!.first = true;
        if (this.air && this.flight(this.air)) return;
        // Quién llega a la pelota
        for (const q of this.bodies) {
            if (q.out > 0 || q.lock > 0 || b.y > 0.9) continue;
            const cd = this.trapCd.get(q.i) ?? 0;
            if (cd > this.time) continue;
            const d = Math.hypot(q.x + Math.cos(q.dir) * 0.35 - b.x, q.z + Math.sin(q.dir) * 0.35 - b.z);
            const gk = q.pos === 'AR';
            if (s && this.set?.kind === 'pc' && q.team !== s.team && !gk) continue; // al tiro del corto solo lo tapa la primera que sale
            if (d > (gk ? 1.1 : 0.95)) continue;
            if (gk && s) continue; // eso ya lo resolvió la atajada
            const mine = this.last.team === q.team, target = this.pass?.to === q.i;
            if (this.air && !mine && !gk && this.hers(this.air, q, b.x, b.z)) { if (q.i === this.air.bold || q.i === this.ctl) { this.foul(q, 'Cinco metros', false); return; } continue; }
            if (target && this.pass!.first && inD(q.x, q.z, this.att(q.team))) { this.firstTime(q, v, inp); return; }
            this.trapCd.set(q.i, this.time + 0.45);
            if (mine && s && q.i !== s.who && !this.rng.chance(0.1)) continue;
            const press = this.pressure(q.team, q.x, q.z);
            const p = mine || v < 5
                ? clamp(0.93 + (q.man - 0.6) * 0.2 - Math.max(0, v - 12) * 0.012 - (press < 1.5 ? 0.09 : 0) + (target ? 0.04 : 0) - (this.air ? 0.2 : 0), 0.3, 0.99)
                : clamp(0.5 + (q.def - 0.6) * 0.8 - (v - 8) * 0.03 + (q.i === this.ctl ? 0.12 : 0), 0.08, 0.85);
            if (this.rng.chance(p)) {
                this.touchBy(q);
                this.pose(q, 'trap');
                this.give(q);
                if (!mine) this.safe = 0.35;
                return;
            }
            // No la dominó: pie o rebote.
            const area = inD(q.x, q.z, -this.att(q.team));
            // La arquera, en su área, puede jugarla con los pies.
            if (!(gk && area) && this.rng.chance(mine ? 0.08 : area ? 0.22 : 0.055)) { if (this.rng.chance(0.2)) this.foul(q, 'Revés del palo', false); else { this.pose(q, 'foot'); this.foul(q, 'Pie', false); } return; }
            if (this.rng.chance(0.55)) {
                this.touchBy(q); this.shot = null;
                if (this.air) { this.air = null; this.mark = null; } // ya la tocó: se la puede ir a buscar
                b.vx = b.vx * 0.35 + this.rng.float(-2, 2); b.vz = b.vz * 0.35 + this.rng.float(-2.5, 2.5);
            }
        }
        if (inp.a.hit && this.poss !== this.human) this.pickCtl(true);
        if (!this.pass && !s && v < 3 && this.human >= 0) { const c = this.bodies[this.ctl]; if (!c || c.lock > 0 || Math.hypot(c.x - b.x, c.z - b.z) > 9) this.pickCtl(); }
    }
    /** ¿La bocha alta es de la que la espera? Está cerca de donde cae y la rival `q` no llegó claramente antes. */
    private hers(a: NonNullable<HockeyMatch['air']>, q: Body, x: number, z: number): boolean {
        const r = this.bodies[a.to], d = Math.hypot(r.x - x, r.z - z);
        return r.out <= 0 && r.lock <= 0 && d < 3 && Math.hypot(q.x - x, q.z - z) > d - 1;
    }
    /** El pase por arriba en vuelo: marca dónde cae y cuida los cinco metros. Devuelve si se cobró. */
    private flight(a: NonNullable<HockeyMatch['air']>): boolean {
        a.t += DT;
        this.mark = this.human < 0 ? null : { x: a.x, z: a.z, r: a.team === this.human ? 0.9 : ROOM };
        if (a.t >= a.T - 0.18 && !a.judged) { // justo antes de que esté al alcance del palo
            a.judged = true;
            for (const q of this.field(other(a.team))) {
                const dx = q.x - a.x, dz = q.z - a.z, d = Math.hypot(dx, dz) || 1;
                // La que ya se está yendo no molesta.
                if (q.lock > 0 || !this.hers(a, q, a.x, a.z) || d > ROOM - 0.5 || (d > ROOM / 2 && (q.vx * dx + q.vz * dz) / d > 0.6)) continue;
                if (q.i === a.bold || q.i === this.ctl) { this.foul(q, 'Cinco metros', false); return true; }
            }
        }
        if (a.t > a.T + 0.7) { this.air = null; this.mark = null; }
        return false;
    }
    /** Definir sin pararla: sorprende a la arquera, pero se pifia más. En el segundo palo alcanza con desviarla. */
    private firstTime(q: Body, v: number, inp: Input) {
        const at = this.att(q.team), from = this.bodies[this.last.who], press = this.pressure(q.team, q.x, q.z);
        const tip = L - q.x * at < 6 && Math.abs(q.z) < GW + 3 && q.z * Math.sign(from.z) < 0.6;
        const p = clamp((tip ? 0.74 : 0.65) + (q.pie * 0.5 + q.man * 0.5 - 0.6) * 0.8 - Math.max(0, v - 13) * 0.012 - (press < 1.6 ? 0.06 : 0), 0.2, 0.88);
        this.pass = null; this.trapCd.set(q.i, this.time + 0.6);
        if (!this.rng.chance(p)) {
            this.pose(q, 'swing', 0.35);
            this.ball.vx *= 0.8; this.ball.vz = this.ball.vz * 0.8 + this.rng.float(-1.5, 1.5);
            if (q.team === this.human) this.say('La pifió', `${nameOf(q.p)} quiso definir de primera`, 'bad');
            this.pickCtl();
            return;
        }
        this.shoot(q, this.corner(q, q.team === this.human ? inp.mz : 0), tip ? 0.3 : 0.5, press, false, tip ? 'Desvío' : 'De primera');
    }
    /** A qué lado del arco va: el del stick o, si está quieto, el que deja libre la arquera. */
    private corner(c: Body, mz: number) { return Math.abs(mz) > 0.25 ? Math.sign(mz) * GW * 0.8 : (this.keeper(other(c.team)).z > 0 ? -1 : 1) * GW * 0.72; }
    /** El último toque del ataque dentro del área, por si la desvía un defensor adentro. */
    private lastAtt: { team: Side; inD: boolean } = { team: 0, inD: false };
    private touchBy(q: Body) {
        const at = this.att(q.team);
        if (this.near && (q.team !== this.near.team || this.near.run >= 5)) this.near = null;
        if (inD(q.x, q.z, at)) this.lastAtt = { team: q.team, inD: true };
        this.recibe(q); this.last = { team: q.team, who: q.i, inD: inD(q.x, q.z, at) };
    }
    /** Le llega de otra: antes de anotar el toque se mira quién fue la última. Si ya la tenía, sigue siendo la misma. */
    private recibe(q: Body) { const u = this.bodies[this.last.who]; if (u !== q) this.dio = u && this.last.team === q.team ? { de: u.p, a: q.p } : null; }

    /* ---------- arquero ---------- */
    private saves(s: NonNullable<HockeyMatch['shot']>, v: number): boolean {
        const b = this.ball, t = other(s.team), k = this.keeper(t);
        // Un defensor que se cruza
        for (const q of this.field(t)) {
            if (q.lock > 0 || s.tried.includes(q.i) || Math.hypot(q.x - b.x, q.z - b.z) > 0.7 || b.y > 1) continue;
            s.tried.push(q.i);
            if (this.set?.kind === 'pc' && q.i !== this.set.runner) continue;
            if (!this.rng.chance(this.set?.cut ? 0.92 : 0.3 + q.def * 0.2 + (this.set?.read ?? 0) * 0.35)) continue;
            if (this.rng.chance(0.33)) {
                const from = this.bodies[s.who];
                // Arriba de la rodilla y a menos de cinco metros, el peligro lo hizo la que tiró (regla 13.3 m).
                if (b.y > KNEE && from.team !== t && Math.hypot(q.x - from.x, q.z - from.z) < 5) { this.foul(from, 'Bocha peligrosa', false); return true; }
                // Si la arquera ya estaba vencida y la bocha iba adentro, el pie salvó un gol: es penal.
                const way = Math.sign(b.vx) || 1, end = b.z + b.vz * Math.max(0, (L - b.x * way) / Math.max(1, Math.abs(b.vx)));
                const sure = Math.abs(end) < GW && (this.empty[t] || k.out > 0 || (q.x - k.x) * way > 0);
                this.pose(q, 'foot'); this.foul(q, sure ? 'Pie en la línea' : 'Pie en el área', false, sure); return true;
            }
            this.shot = null; this.set = null; this.last = { team: t, who: q.i, inD: false };
            b.vx = -b.vx * 0.2 + this.rng.float(-2, 2); b.vz = b.vz * 0.4 + this.rng.float(-4, 4); b.vy = 0;
            return false;
        }
        // Sin arquera solo tapa la que se paró en el arco en un córner corto o un penal, y sin guantes.
        if (k.out > 0 || s.tried.includes(k.i) || (this.empty[t] && !this.set)) return false;
        const dir = Math.sign(b.vx) || 1;
        if ((k.x - b.x) * dir > Math.max(0.5, v * 0.05)) return false;
        if ((b.x - k.x) * dir > 0.4) return false; // ya la dejaron atrás: no la saca de espaldas
        s.tried.push(k.i);
        const cz = b.z + b.vz * Math.max(0, ((k.x - b.x) * dir) / Math.max(1, Math.abs(b.vx)));
        const gz = b.z + b.vz * Math.max(0, (L - b.x * dir) / Math.max(1, Math.abs(b.vx)));
        if (Math.abs(gz) > GW + 0.35) return false; // se va sola
        const dz = Math.abs(cz - k.z);
        const cpu = this.human !== -1 && t !== this.human ? (this.cpu.tackle - 1) * 0.35 : 0;
        // De cerca y de frente no hay tiempo de reaccionar: conviene llegar hasta los siete metros. Pero la que le va al cuerpo no lo atraviesa.
        const open = !this.set && !this.duel, quick = open ? Math.max(0, 0.3 - s.t) * 0.9 * Math.abs(b.vx) / Math.max(1, v) : 0;
        const p = clamp(0.99 - quick - dz * (0.62 - k.def * 0.25) - Math.max(0, v - 18) * 0.02 - b.y * 0.07 + (k.def - 0.6) * 0.45 + cpu - (this.empty[t] ? 0.35 : 0) + (s.bonus === 9 ? 0 : s.bonus), open && dz < 0.42 && b.y < 1.2 ? 0.95 : 0.05, 0.95);
        k.side = Math.sign(cz - k.z) || 1;
        this.pose(k, dz > 0.55 ? 'save' : 'trap', dz > 0.55 ? 0.95 : 0.25);
        k.vz += k.side * Math.min(5, dz * 5);
        if (!this.rng.chance(p)) return false;
        const who = this.bodies[s.who];
        this.play('ooh');
        this.say('Ataja', nameOf(k.p), this.toneFor(t));
        this.last = { team: t, who: k.i, inD: false }; this.shot = null;
        void who;
        if (this.shootout) { b.vx = -dir * 3; b.vz = k.side * 4; b.vy = 1; this.after(1.5, () => this.nextStroke()); return true; }
        if (s.stroke) { // atajado, se terminó: sale la defensa a quince metros
            this.set = null; b.vx = -dir * 3; b.vz = k.side * 4; b.vy = 1; const x = Math.sign(b.x) * (L - D);
            this.after(1.2, () => this.freeHit(t, x, 0, 'Salida de la defensa', 0.9)); return true;
        }
        if (this.set) { this.set = null; }
        if (s.late) { b.vx = -dir * this.rng.float(5, 9); b.vz = k.side * this.rng.float(9, 13); b.vy = 0; b.y = 0.05; }
        else if (this.rng.chance(0.34)) { b.vx = dir * 6; b.vz = k.side * 8; b.vy = 1; b.z = k.side * Math.max(Math.abs(b.z), GW + 0.3); } // desvía a un costado
        else { b.vx = -dir * this.rng.float(3, 8); b.vz = k.side * this.rng.float(2, 7); b.vy = 0; b.y = 0.05; }
        this.poss = t; this.tuvo = null;
        return false;
    }
    private clearance(k: Body) {
        const at = this.att(k.team);
        this.positions({ mx: 0, mz: 0, sprint: false, a: none, b: none, c: none, d: none });
        if (this.pt < 0.25) return;
        const m = this.mate(k, 0, k.z >= 0 ? 1 : -1) ?? this.mate(k, at, 0);
        if (m && this.rng.chance(0.75)) this.passTo(k, m, 0.5);
        else this.hit(k, at * 15, (k.z >= 0 ? 1 : -1) * 10, 0);
        this.pose(k, 'boot', 0.3);
        this.play('wood');
    }

    /* ---------- goles y salidas ---------- */
    private goal(t: Side) {
        const q = this.bodies[this.last.team === t ? this.last.who : this.shot?.who ?? this.last.who];
        const who = q.team === t ? q : this.nearest(t, this.ball.x, this.ball.z)!;
        this.play('roar'); this.play('whistle'); this.cobra('gol', t);
        this.ball.vx *= 0.1; this.ball.vz *= 0.1;
        if (this.shootout) {
            this.shootout.goals[t]++;
            this.say('Gol', `${this.shootout.goals[0]} - ${this.shootout.goals[1]} en la serie`, this.toneFor(t));
            this.shot = null;
            this.after(1.5, () => this.nextStroke());
            return;
        }
        const kind = this.set?.kind === 'pc' ? 'Gol de córner corto' : this.set?.kind === 'stroke' ? 'Gol de penal' : 'Gol';
        this.credit(t, who, kind, 1); if (this.set?.kind !== 'stroke') this.asiste(who.p);
        this.say('Gol', `${nameOf(who.p)}${this.shot?.how ? `, ${this.shot.how === 'Desvío' ? 'con un desvío' : 'de primera'}` : ''}`, this.toneFor(t));
        this.replay++;
        this.shot = null; this.set = null;
        for (const b of this.squad(t)) this.pose(b, 'joy');
        for (const b of this.squad(other(t))) this.pose(b, 'sad');
        this.after(Match.FIESTA, () => this.kickOff(other(t))); this.festejar(who, this.att(t), 4);
    }

    private out() {
        const b = this.ball, hx = b.holder >= 0 ? this.bodies[b.holder] : null;
        if (hx) this.last = { team: hx.team, who: hx.i, inD: false };
        const t = this.last.team, to = other(t);
        if (this.shootout) { this.say('Afuera', undefined, this.toneFor(to)); this.shot = null; this.after(1.4, () => this.nextStroke()); return; }
        this.set = null;
        this.play('whistle'); this.cobra('lado', to);
        if (Math.abs(b.x) > L - 0.05 && Math.abs(b.z) <= W) {
            const s = Math.sign(b.x), attacking = this.att(t) === s;
            if (this.shot) this.play('ooh');
            if (!attacking && this.back === this.last.who) { this.stats[t].c++; this.shot = null; this.tell('Afuera a propósito', this.bodies[this.last.who], to, 'pc'); this.cobra('corto', to); this.after(1.1, () => this.setPiece('pc', to)); return; }
            if (attacking) this.freeHit(to, s * (L - D), clamp(b.z, -W + 4, W - 4), 'Salida de la defensa', 0.9);
            else this.freeHit(to, s * (L - 22.9), clamp(b.z, -W + 3, W - 3), 'Córner largo', 0.9);
            return;
        }
        this.freeHit(to, clamp(b.x, -L + 1.5, L - 1.5), Math.sign(b.z) * (W - 0.4), 'Lateral', 0.5);
    }
    private freeHit(t: Side, x0: number, z0: number, why: string, wait = 0.7) {
        const { x, z } = backFromD(x0, z0, this.att(t));
        this.set = null; this.live = null;
        if (why === 'Córner largo') this.say(why, `La última en tocarla fue la defensa. ${t === this.human ? 'Sacás vos' : `Saca ${this.teams[t].name}`}.`, this.toneFor(t));
        this.go('fh');
        this.cam = 'tv'; this.camAt = null;
        this.fh = { team: t, x, z, why };
        this.wait = wait;
        this.poss = t;
        this.clearBall(x, z);
        const k = this.nearest(t, x, z, (b) => b.pos !== 'AR' && b.lock <= 0) ?? this.field(t)[0];
        this.last = { team: t, who: k.i, inD: false };
        if (t === this.human) this.ctl = k.i; else this.pickCtl();
    }
    private stepFh(inp: Input) {
        const f = this.fh!, k = this.bodies[this.last.who], at = this.att(f.team);
        this.positions({ ...inp, mx: f.team === this.human ? 0 : inp.mx, mz: f.team === this.human ? 0 : inp.mz });
        k.tx = f.x - at * 0.6; k.tz = f.z; this.seek(k, 1);
        let near = false;
        for (const q of this.squad(other(f.team))) {
            const dx = q.x - f.x, dz = q.z - f.z, d = Math.hypot(dx, dz) || 1;
            if (d < ROOM + 0.4 && q.lock <= 0) { q.vx = q.vz = 0; this.push(q, (dx / d) * 7.5, (dz / d) * 7.5, 400); near ||= d < ROOM - 0.4; }
        }
        if (this.pt > 4) { k.x = k.tx; k.z = k.tz; }
        // No se juega con una rival adentro de los cinco metros.
        if (this.pt < this.wait || Math.hypot(k.x - k.tx, k.z - k.tz) > 0.7 || (near && this.pt < 2.5)) return;
        const mine = f.team === this.human;
        k.dir = at > 0 ? 0 : Math.PI;
        if (mine && this.pt < 6 && !(inp.a.up || inp.b.down || inp.c.hit || Math.hypot(inp.mx, inp.mz) > 0.3)) {
            this.meter = null;
            if (this.aimLob(k, inp)) return;
            const m = this.mate(k, inp.mx, inp.mz);
            this.mark = m ? { x: m.x, z: m.z, r: 0.7 } : null;
            return;
        }
        this.phase = 'play'; this.pt = 0; this.mark = null; this.meter = null; this.fh = null;
        this.give(k); this.safe = 0.55;
        if (L - f.x * at < 23) this.near = { team: f.team, x: this.ball.x, z: this.ball.z, run: 0 };
        if (mine && inp.a.up) this.userCarry(k, inp);
    }

    private foul(b: Body, why: string, hard: boolean, stroke = false) {
        const t = other(b.team), at = this.att(t);
        this.stats[b.team].c++; this.anota(b.p, 'penales');
        this.fouls[b.team]++;
        this.play('whistle');
        const area = inD(b.x, b.z, at), deep = L - b.x * at < 23; let kind: 'stroke' | 'pc' | null = this.duel || (area && (stroke || (hard && this.rng.chance(0.12)))) ? 'stroke' : area ? 'pc' : null;
        // A propósito y adentro de sus 23, es corto aunque no sea en el área (regla 12.3 c): voltearla de atrás o una falta de tarjeta.
        if (!kind && deep && why === 'Quite desde atrás') kind = 'pc';
        if (hard && this.rng.chance(0.16) && b.pos !== 'AR') {
            // Verde, dos minutos; amarilla, cinco; roja, no vuelve. La que reincide recibe la siguiente.
            const roll = this.rng.float(0, 1), level = Math.min(3, Math.max(roll < 0.02 ? 3 : roll < 0.25 ? 2 : 1, (this.booked.get(b.p.id) ?? 0) + 1));
            this.booked.set(b.p.id, level);
            this.cards.set(b.p.id, (['verde', 'amarilla', 'roja'] as const)[level - 1]);
            if (level === 3) this.bans.set(b.p.id, 2);
            b.out = [0, 120, 300, 1e9][level];
            if (!kind && deep) kind = 'pc';
            this.say(['', 'Tarjeta verde', 'Tarjeta amarilla', 'Tarjeta roja'][level], `${nameOf(b.p)}${['', ', dos minutos afuera', ', cinco minutos afuera', ' no vuelve'][level]}. ${kind === 'pc' ? 'Córner corto' : kind ? 'Penal' : 'Bocha'} para ${this.teams[t].name}`, this.toneFor(t));
        }
        const carded = b.out > 0; this.cobra(carded ? (['verde', 'amarilla', 'roja'] as const)[this.booked.get(b.p.id)! - 1] : kind === 'pc' ? 'corto' : kind ? 'stroke' : 'lado', t);
        const x = this.ball.x, z = this.ball.z;
        this.set = null;
        // En el mano a mano, la falta de la que ataca termina su intento.
        if (this.duel && b.team === this.duel.team) {
            this.duel = null; this.shot = null; this.meter = null;
            this.say(why, 'Falta de la que ataca: se terminó el intento.', this.toneFor(t)); this.after(1.4, () => this.nextStroke()); return;
        }
        // La falta de la arquera sin intención repite el intento; voltear a la que ya la había pasado es penal.
        if (this.duel && why !== 'Quite desde atrás') {
            this.duel = null; this.shot = null; this.meter = null;
            this.say(why, 'Falta de la arquera, sin intención. Se repite el intento.', this.toneFor(t)); this.after(1.4, () => this.startDuel(t)); return;
        }
        if (!carded) this.tell(why, b, t, kind);
        if (this.duel) { this.duel = null; this.shot = null; this.meter = null; this.after(1.1, () => this.setPiece('stroke', t)); return; }
        if (kind) {
            this.shot = null;
            this.after(1.1, () => this.setPiece(kind, t));
            return;
        }
        this.freeHit(t, clamp(x, -L + D * 0.3, L - 5), clamp(z, -W + 1, W - 1), why, 0.6);
    }

    /** El aviso de una falta común: qué hizo, en una frase, y cómo sigue. */
    private tell(why: string, b: Body, t: Side, kind: 'stroke' | 'pc' | null) {
        const mine = t === this.human, [own, them] = RULES[why] ?? ['Falta', 'hizo falta'], name = this.teams[t].name;
        const next = kind ? `${kind === 'pc' ? 'Córner corto' : 'Penal'} para ${mine ? 'vos' : name}` : mine ? 'Sacás vos' : `Saca ${name}`;
        this.say(why, `${mine ? own : `${nameOf(b.p)} ${them}`}. ${next}.`, this.toneFor(t));
        (this.notice as FoulNotice).kind = 'falta';
    }

    /* ================= ubicación ================= */
    /** Por dónde anda el juego: sigue a la bocha con demora. Las líneas se acomodan a esto, no a cada toque. */
    private flow = 0;
    private positions(inp: Input) {
        const b = this.ball, h = b.holder;
        const bx = h >= 0 ? b.x : b.x + b.vx * 0.5, bz = h >= 0 ? b.z : b.z + b.vz * 0.5;
        const steer = Math.hypot(inp.mx, inp.mz) > 0.12;
        this.flow += (bx - this.flow) * Math.min(1, DT / 1.1);
        for (const t of [0, 1] as Side[]) {
            const at = this.att(t), T = this.teams[t].tactics, S = this.slots(t), mine = this.poss === t;
            const bp = clamp((bx * at + L) / (2 * L), 0, 1), flow = clamp((this.flow * at + L) / (2 * L), 0, 1);
            const human = t === this.human;
            const loose = h < 0;
            const L1 = this.field(t).filter((q) => q.lock <= 0 && q.i !== h);
            const toBall = (q: Body) => Math.hypot(q.x - bx, q.z - bz) + (!mine && (q.x - bx) * at > 0.5 ? 3 : 0);
            const order = L1.slice().sort((p, q) => toBall(p) - toBall(q) || p.i - q.i);
            // Quiénes van a la pelota
            const goers = new Set<Body>();
            if (loose && !(mine && this.pass)) order.slice(0, 1).forEach((q) => goers.add(q));
            if (mine && this.pass) { const r = this.bodies[this.pass.to]; if (r.lock <= 0) goers.add(r); }
            if (!mine && !loose) order.slice(0, Math.max(1 + Math.round(this.covers(t)), Math.round(0.8 + T.presion * 1.4) + (human ? (inp.c.down ? 1 : 0) : 0))).forEach((q) => goers.add(q));
            const marked = new Set<Body>();
            const foes = this.field(other(t)).filter((q) => q.i !== h).sort((p, q) => (q.x - p.x) * -at || p.i - q.i);
            // Doble marca: la segunda deja sola a la que tenía, y nadie se la toma.
            const two = !mine && this.hogging(t) ? order[1] : undefined;
            if (two) { const f = foes.slice().sort((p, q) => Math.hypot(p.x - two.x, p.z - two.z) - Math.hypot(q.x - two.x, q.z - two.z) || p.i - q.i)[0]; if (f) marked.add(f); }
            const air = this.air;
            for (const q of L1) {
                if (q.i === this.ctl && human && steer && !(loose && this.pass?.to === q.i && this.pass.t < 2)) { // el pase en viaje se va a buscar solo; el stick vuelve al recibir
                    this.userRun(q, inp); continue; }
                if (air && (q.i === air.to || (!mine && q.i !== air.bold && Math.hypot(q.x - air.x, q.z - air.z) < ROOM + 1) || (!mine && (goers.has(q) || q.i === air.bold)))) { this.underAir(q, air); continue; }
                if (goers.has(q) || (q.i === this.ctl && human && !mine)) { this.attack(q, bx, bz, at, h >= 0 ? this.bodies[h] : null, goers.has(q) ? order.indexOf(q) : 0); continue; }
                const s = q.slot ? S[q.slot] : { ...S[0], pos: 'DL' as const, x: 0.8, z: 0.04 }; // la que entró por la arquera va arriba
                // Con la bocha se abre la cancha hasta la raya; sin ella el bloque se cierra y se corre al lado de la bocha.
                const wide = (mine ? 1.05 : 0.76) + T.ancho * 0.24;
                const px = clamp(s.x + (flow - 0.5) * (s.pos === 'DF' ? 0.72 : mine ? 0.62 : 0.68) + (mine ? 0.09 : -0.05 + T.presion * 0.05) - (!mine && s.pos === 'DL' ? 0.07 : 0), 0.06, s.pos === 'DL' ? 0.95 : 0.86);
                let x = at * (-L + px * 2 * L), z = clamp(s.z * W * wide, -W + 2.5, W - 2.5); z += (bz - z) * (mine ? 0.08 : 0.34);
                // El último hombre: el central del lado contrario a la bocha queda unos metros atrás, de cobertura.
                if (mine && s.pos === 'DF' && Math.abs(s.z) < 0.5 && s.z * bz <= 0) x -= at * 5;
                if (mine) {
                    // Desmarque: el que está tapado se corre un par de metros.
                    const w = this.time * 0.55 + q.slot * 1.9;
                    x += at * Math.sin(w) * 2.4; z += Math.cos(w * 0.8) * 2.4;
                    if (bp > 0.7 && s.pos === 'DL') { x = at * (L - 5 - (q.slot % 3) * 2.8); z = clamp(z * 0.36, -9, 9); }
                } else {
                    // Marca: el rival suelto más cercano a su zona, entre él y el arco propio.
                    const f = foes.find((e) => !marked.has(e) && Math.hypot(e.x - x, e.z - z) < 10);
                    if (f) { marked.add(f); 
                        // Cerca de la bocha se marca encima; lejos se afloja hacia el arco y hacia la línea de pase, para llegar a las dos cosas.
                        const off = Math.hypot(f.x - bx, f.z - bz), sag = -at * f.x > L - 20 ? 0 : clamp((off - 12) / 18, 0, 1);
                        x = f.x - at * (1.5 + sag * 3.2); z = f.z * 0.94 + (bz - f.z) * sag * 0.2;
                    }
                }
                q.tx = clamp(x, -L + 1, L - 1); q.tz = clamp(z, -W + 1, W - 1);
                this.seek(q, mine ? 0.8 : 0.88);
                if (q.anim !== 'move' && q.at > (SPAN[q.anim] ?? 0.45)) this.pose(q, 'move');
                this.faceBall(q);
            }
            // Arco
            const k = this.keeper(t);
            if (!this.empty[t] && k.out <= 0 && k.lock <= 0 && k.i !== h) {
                const gx = -at * L, dx = bx - gx, d = Math.hypot(dx, bz) || 1, outBy = this.alone(t, bx, bz) ? Math.max(1.6, Math.min(4.2, d * 0.36)) : Math.min(3, 0.7 + d * 0.09);
                const free = loose && !this.shot && Math.hypot(bx - k.x, bz - k.z) < 3.2 && inD(bx, bz, -at);
                k.tx = free ? bx : gx + (dx / d) * outBy; k.tz = free ? bz : (bz / d) * outBy;
                this.seek(k, free ? 1 : 0.7);
                k.dir = Math.atan2(b.z - k.z, b.x - k.x);
                if (k.anim !== 'move' && k.at > (SPAN[k.anim] ?? 0.4)) this.pose(k, 'move');
            }
        }
    }
    /** Se le viene una sola, sin nadie que la cruce: la arquera sale a achicar en vez de esperarla en la línea. */
    private alone(t: Side, bx: number, bz: number) {
        const at = this.att(t), h = this.ball.holder; if (h < 0 || this.bodies[h].team === t || L + bx * at > 21) return false;
        return !this.field(t).some((q) => q.lock <= 0 && (bx - q.x) * at > -0.5 && Math.abs(q.z - bz * clamp((L + q.x * at) / (L + bx * at), 0, 1)) < 4);
    }
    /** La máquina contra una persona: cuántas cubren a la que sale al cruce. */
    private covers(t: Side) { return this.human < 0 || t === this.human ? 0 : this.by(COVER); }
    /** La misma persona la lleva hace rato: la máquina manda una segunda. */
    private hogging(t: Side) { return this.human >= 0 && t !== this.human && this.opt.difficulty !== 'facil' && !this.duel && this.ball.holder >= 0 && this.poss === this.human && this.time - this.since > HOG + Math.max(0, -this.tilt); }
    /** Bocha en el aire: la que recibe va a donde cae; las rivales esperan afuera de los cinco metros, del lado de su arco. */
    private underAir(q: Body, a: NonNullable<HockeyMatch['air']>) {
        const dx = q.x - a.x, dz = q.z - a.z, d = Math.hypot(dx, dz) || 1, at = this.att(q.team);
        if (q.i === a.to || q.i === a.bold) { q.tx = a.x; q.tz = a.z; this.seek(q, 1); }
        else if (d < ROOM + 1) this.push(q, (dx / d) * 6.5, (dz / d) * 6.5, 20);
        else { q.tx = clamp(a.x - at * (ROOM + 1.4), -L + 1, L - 1); q.tz = a.z * 0.9; this.seek(q, 0.9); }
        if (q.anim !== 'move' && q.at > (SPAN[q.anim] ?? 0.45)) this.pose(q, 'move');
    }
    /** Va a la pelota suelta o a cerrarle el paso al que la lleva. */
    private attack(q: Body, bx: number, bz: number, at: number, c: Body | null, i: number) {
        if (c) {
            const d = Math.hypot(q.x - c.x, q.z - c.z), t = Math.min(0.9, d / 7);
            const gx = -at * L, ux = gx - c.x, uz = -c.z, m = Math.hypot(ux, uz) || 1;
            const pinch = i === 1 && this.hogging(q.team), gap = i === 0 ? this.contain(q, c, at) : pinch ? 0.9 : this.covers(q.team) >= 0.5 ? 1 + i * 1.7 : 2.8;
            // La segunda cierra por el costado en el que ya está: entre las dos no hay salida.
            const wide = pinch ? 0.8 * (Math.sign((q.z - c.z) * ux - (q.x - c.x) * uz) || 1) : 0;
            q.tx = c.x + c.vx * t + (ux / m) * gap - (uz / m) * wide; q.tz = c.z + c.vz * t + (uz / m) * gap + (ux / m) * wide;
            this.seek(q, pinch ? 1.08 : 1);
        } else {
            // Punto donde la alcanza: prueba unos instantes y se queda con el primero al que llega.
            const b = this.ball, sp = this.topSpeed(q);
            let tx = bx, tz = bz;
            for (let t = 0.1; t < 1.8; t += 0.15) {
                const v = Math.hypot(b.vx, b.vz), run = Math.max(0, v * t - (FRICTION * t * t) / 2), k = v > 0.1 ? run / v : 0;
                tx = b.x + b.vx * k; tz = b.z + b.vz * k;
                if (Math.hypot(tx - q.x, tz - q.z) < sp * t + 0.3) break;
            }
            q.tx = tx; q.tz = tz;
            const dx = tx - q.x, dz = tz - q.z, d = Math.hypot(dx, dz) || 1, v = Math.min(sp, d * 5 + 1);
            this.push(q, (dx / d) * v, (dz / d) * v, 16);
        }
        if (q.anim !== 'move' && q.at > (SPAN[q.anim] ?? 0.45)) this.pose(q, 'move');
    }
    /** La que sale al cruce no se tira de entrada: la espera de frente, retrocede con ella y la va llevando. Entra cuando pasó un momento o si ya está cerca del área. */
    private contain(q: Body, c: Body, at: number) {
        if (this.duel) return 0.7;
        const held = this.time - this.since, wait = 1.5 - this.teams[q.team].tactics.presion * 0.8, danger = L + c.x * at < 22;
        return danger ? 0.7 : 0.7 + 2.1 * clamp(1 - (held - wait) / 0.6, 0, 1);
    }
    private userRun(b: Body, inp: Input) {
        const m = Math.hypot(inp.mx, inp.mz), v = this.topSpeed(b) * (inp.sprint && b.st > 0.22 ? 1 : 0.8) * Math.min(1, m);
        this.push(b, (inp.mx / m) * v, (inp.mz / m) * v, 16);
        if (b.anim !== 'move' && b.at > (SPAN[b.anim] ?? 0.45)) this.pose(b, 'move');
    }

    /* ================= con la pelota ================= */
    /** Lo que se le descuenta al regate que ya le conocen. */
    private visto = 0;
    private dodge(c: Body, side: number) {
        this.evade = 0.45; this.evadeCd = 2; this.dodged = -1; this.visto = c.team === this.human ? this.mostro('finta', `lado${side * this.att(c.team)}`) * LEE.finta : 0;
        c.side = side; c.vz += side * (2.8 + dribbleOf(c) * 1.8); this.pose(c, 'dribble');
    }
    /** La máquina también encara: cuanto más hábil, más seguido. */
    private cpuDodge(c: Body) {
        if (this.evadeCd > 0 || this.safe > 0) return;
        const d = this.nearest(other(c.team), c.x, c.z, (q) => q.lock <= 0 && q.pos !== 'AR' && (q.x - c.x) * this.att(c.team) > 0);
        if (!d || Math.hypot(d.x - c.x, d.z - c.z) > 1.9) return;
        this.evadeCd = 1.6;
        const brain = this.human < 0 || c.team === this.human ? 0.9 : this.cpu.brain;
        if (this.rng.chance(clamp((dribbleOf(c) - 0.35) * 1.1 * brain, 0.05, 0.7))) this.dodge(c, Math.sign(c.z - d.z) || 1);
    }
    /** El compañero mejor ubicado hacia donde apunta el stick (o el más libre, si está quieto). */
    private mate(c: Body, ux: number, uz: number): Body | null {
        const m = Math.hypot(ux, uz), at = this.att(c.team);
        let best: Body | null = null, val = -1e9;
        for (const q of this.field(c.team)) {
            if (q === c || q.lock > 0 || this.barred(c, q)) continue;
            const dx = q.x - c.x, dz = q.z - c.z, d = Math.hypot(dx, dz);
            if (d < 3 || d > 38) continue;
            const free = Math.min(8, this.pressure(q.team, q.x, q.z));
            const lane = this.lane(c, q);
            let v = lane * 3 + free * 0.35;
            if (m > 0.25) { const cos = (dx * ux + dz * uz) / (d * m); if (cos < 0.45) continue; v += cos * 12 - d * 0.1; } else v += ((dx * at) / d) * 2.2 - Math.abs(d - 13) * 0.09;
            if (v > val) { val = v; best = q; }
        }
        return best;
    }
    /** Qué tan limpia está la línea del pase: 1 sin nadie, 0 tapada. */
    private lane(c: Body, q: Body): number {
        const dx = q.x - c.x, dz = q.z - c.z, d = Math.hypot(dx, dz) || 1;
        let v = 1;
        for (const f of this.squad(other(c.team))) {
            const rx = f.x - c.x, rz = f.z - c.z, along = (rx * dx + rz * dz) / d;
            if (along < 1 || along > d - 0.5) continue;
            const lat = Math.abs(rx * dz - rz * dx) / d;
            v = Math.min(v, clamp((lat - 0.5) / 1.8, 0, 1));
        }
        return v;
    }
    private passTo(c: Body, q: Body, power: number) {
        const d0 = Math.hypot(q.x - c.x, q.z - c.z), v0 = Math.sqrt(36 + 2 * FRICTION * d0) + 3 + power * 5;
        const t = d0 / (v0 * 0.8);
        const err = (1 - c.man) * 0.09;
        if (this.hit(c, q.x + q.vx * t - c.x, q.z + q.vz * t - c.z, v0, err)) return;
        this.back = -1; // un pase que se va largo no es a propósito
        this.pass = { team: c.team, to: q.i, tried: [], t: 0 }; this.anota(c.p, 'pases');
        if (c.team !== this.human && inD(q.x, q.z, this.att(q.team)) && this.rng.chance(0.1)) this.pass.first = true;
        this.pose(c, 'pass');
        if (c.team === this.human && q.team === this.human) this.ctl = q.i;
    }
    /** Dónde conviene que caiga un pase por arriba: a espaldas de la defensa, lejos de las rivales y al alcance de una compañera. Nunca adentro del área. */
    private lobTo(c: Body, ux: number, uz: number): { q: Body; x: number; z: number; T: number } | null {
        const m = Math.hypot(ux, uz), at = this.att(c.team), rivals = this.field(other(c.team));
        let best: { q: Body; x: number; z: number; T: number } | null = null, val = -1e9;
        for (const q of this.field(c.team)) {
            if (q === c || q.lock > 0) continue;
            for (const k of [9, 6.5, 4, 2, 0]) {
                const x = q.x + at * k, z = q.z, dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz);
                if (d < 13 || d > 36 || Math.abs(x) > L - 2 || Math.abs(z) > W - 1.5 || inD(x, z, at)) continue;
                const T = clamp(0.78 + d * 0.031, 1.15, 1.95);
                if (k > this.topSpeed(q) * (T - 0.35)) continue;
                const cos = m > 0.25 ? (dx * ux + dz * uz) / (d * m) : 0;
                if (m > 0.25 && cos < 0.45) continue;
                const v = Math.min(7, this.pressure(c.team, x, z)) * 0.6 - rivals.filter((f) => (f.x - x) * at > 0).length * 0.3 + (m > 0.25 ? cos * 8 : (dx * at) / d * 2);
                if (v > val) { val = v; best = { q, x, z, T }; }
            }
        }
        return best;
    }
    /** ¿Hay una rival a menos de cinco metros en el camino de la bocha? Levantarla así es peligro. */
    private closeBy(c: Body, ux: number, uz: number) {
        const m = Math.hypot(ux, uz) || 1;
        return this.field(other(c.team)).some((q) => { const dx = q.x - c.x, dz = q.z - c.z, on = (dx * ux + dz * uz) / m; return q.lock <= 0 && on > 0 && Math.hypot(dx, dz) < RISK && Math.abs(dx * uz - dz * ux) / m < 1.5; });
    }
    private lob(c: Body, o: { q: Body; x: number; z: number; T: number }) {
        const ux = o.x - c.x, uz = o.z - c.z, risky = this.closeBy(c, ux, uz), sd = 0.7 + (1 - c.man) * 3;
        let x = clamp(o.x + this.rng.normal(0, sd, -4, 4), -L + 1, L - 1), z = clamp(o.z + this.rng.normal(0, sd, -4, 4), -W + 1, W - 1); const b = this.ball, drift = (WIND * o.T * o.T) / 2;
        this.hit(c, x - c.x, z - c.z, 13, 0); this.back = -1;
        b.vx = (x - b.x) / o.T; b.vz = (z - b.z) / o.T; x += this.wind.x * drift; z += this.wind.z * drift; b.vy = (G * o.T) / 2;
        this.pose(c, 'scoop');
        if (risky) { this.foul(c, 'Bocha peligrosa', false); return; }
        // La máquina a veces se apura y se mete.
        const near = this.nearest(other(c.team), x, z, (q) => q.pos !== 'AR' && q.lock <= 0);
        const bold = near && near.team !== this.human && Math.hypot(near.x - x, near.z - z) < 9 && this.rng.chance(0.14) ? near.i : -1;
        this.pass = { team: c.team, to: o.q.i, tried: [], t: 0 }; this.anota(c.p, 'pases');
        this.air = { team: c.team, to: o.q.i, x, z, t: 0, T: o.T, bold, judged: false };
        if (c.team === this.human) this.ctl = o.q.i;
    }
    /** Le pega a la pelota en una dirección. Sin velocidad, un bochazo largo. Devuelve si el árbitro la cobró peligrosa. */
    private hit(c: Body, ux: number, uz: number, v: number, err = 0.05): boolean {
        const a = Math.atan2(uz, ux) + this.rng.normal(0, err, -0.3, 0.3), s = v || 17 + c.fue * 8, b = this.ball;
        this.touchBy(c);
        const deep = L + c.x * this.att(c.team), own = -ux * this.att(c.team);
        this.back = own > 0 && Math.abs(c.z + (uz * deep) / own) < W ? c.i : -1;
        b.holder = -1; b.x = c.x + Math.cos(a) * 0.8; b.z = c.z + Math.sin(a) * 0.8; b.y = 0.05;
        b.vx = Math.cos(a) * s; b.vz = Math.sin(a) * s; b.vy = 0;
        c.dir = a;
        this.pass = null; this.shot = null; this.air = null;
        this.trapCd.set(c.i, this.time + 0.5);
        this.play(s > 17 ? 'wood' : 'pass');
        if (s > 14) this.pose(c, 'swing');
        // Bocha peligrosa: pegarle fuerte con una rival encima y de frente.
        if (s > 19 && !this.shootout && c.pos !== 'AR' && this.squad(other(c.team)).some((q) => q.lock <= 0 && Math.hypot(q.x - c.x, q.z - c.z) < 2.4 && (q.x - c.x) * Math.cos(a) + (q.z - c.z) * Math.sin(a) > 1) && this.rng.chance(0.14)) { this.foul(c, 'Bocha peligrosa', false); return true; }
        this.meter = null; this.mark = null;
        return false;
    }
    private shoot(c: Body, tz: number, power: number, press = this.pressure(c.team, c.x, c.z), drag = false, how?: 'De primera' | 'Desvío') {
        const at = this.att(c.team), dx = L * at - c.x, d = Math.hypot(dx, tz - c.z);
        // Recién recibida, la defensa y la arquera todavía se están acomodando: sale más limpia. Después de llevarla mucho, ya la esperan.
        const mine = c.team === this.human && !how && !this.duel && this.opt.difficulty !== 'facil', quick = mine && this.fed.who === c.i && this.time - this.fed.t < FRESH, late = mine && this.time - this.since > HOG;
        const err = (0.018 + (1 - c.pie) * 0.13 + (press < 1.6 ? 0.045 : 0)) * (drag && c.team === this.human ? 0.8 : 1) * (quick ? 0.55 : late ? 1.35 : how === 'De primera' ? 1.2 : 1) + Math.max(0, power - 0.85) * 0.25;
        const v = drag ? 14 + power * 7 + c.pie * 7 : 15 + power * 9 + c.pie * 7;
        if (this.hit(c, dx, tz - c.z, v, err)) return;
        const T = d / v, y = drag ? Math.max(0.15, 0.3 + power * 1.55 + this.rng.normal(0, 0.4 * (1.1 - c.pie))) : power > 0.45 ? (power - 0.45) * 2.6 + this.rng.normal(0, 0.35 * (1.1 - c.pie)) : 0;
        this.ball.vy = y > 0 ? y / T + (G * T) / 2 : 0;
        this.recibe(c); this.last = { team: c.team, who: c.i, inD: inD(c.x, c.z, at) };
        this.shot = { team: c.team, who: c.i, t: 0, tried: [], bonus: this.duel ? -0.12 : 0.17 - (quick ? 0.25 : late ? -0.22 : how === 'Desvío' ? 0.34 : how ? 0.28 : 0), how, late };
        this.stats[c.team].a++; this.tuvo = null;
        // El gesto: arrastrada si se pidió; picada si va alta con la arquera encima; cruzada desde la izquierda, revés; si no, bochazo.
        const k = this.keeper(other(c.team)), left = (tz - c.z) * at > Math.max(1.5, Math.abs(dx) * 0.35);
        this.pose(c, drag ? 'flick' : y > 0.25 && Math.hypot(k.x - c.x, k.z - c.z) < 5 ? 'scoop' : left ? 'back' : 'swing', 0.35);
        if (drag) c.how = 1; // ya viene de arrastrarla: el palo sigue de largo
        this.play('kick');
    }

    /** Arrastrada: la bocha viaja pegada al palo y sale alta y colocada. Tarda más que pegarle: con una rival encima, te la sacan. */
    private startDrag(c: Body, tz: number, pw: number) {
        this.flick = { who: c.i, tz, pw, t: 0 }; this.pose(c, 'drag'); this.meter = null; this.mark = null;
    }
    private dragging(c: Body): boolean {
        const f = this.flick; if (!f || f.who !== c.i) return false;
        f.t += DT; c.vx *= 0.94; c.vz *= 0.94; c.dir = Math.atan2(f.tz - c.z, L * this.att(c.team) - c.x);
        if (f.t >= DRAG) { this.flick = null; this.shoot(c, f.tz, f.pw, undefined, true); }
        return true;
    }
    private userCarry(c: Body, inp: Input) {
        if (this.dragging(c)) return;
        const at = this.att(c.team), m = Math.hypot(inp.mx, inp.mz), area = inD(c.x, c.z, at);
        const fast = inp.sprint && c.st > 0.22;
        const v = this.topSpeed(c) * (fast ? 0.94 : 0.74) * Math.min(1, m);
        this.push(c, m > 0.1 ? (inp.mx / m) * v : 0, m > 0.1 ? (inp.mz / m) * v : 0, 15 - this.swerve(c, inp.mx, inp.mz));
        if (fast && m > 0.1) c.st = Math.max(0.15, c.st - DT * 0.03);
        if (c.anim !== 'move' && c.at > (SPAN[c.anim] ?? 0.4)) this.pose(c, 'move');
        this.meter = inp.b.down ? { kind: 'power', v: Math.min(1, inp.b.held / 0.7), label: area ? 'Tiro' : 'Bochazo', ...(area ? { lo: 0.45, hi: 0.85 } : {}) } : null;
        if (inp.c.hit && this.evadeCd <= 0) {
            this.dodge(c, Math.abs(inp.mz) > 0.3 ? Math.sign(inp.mz) : c.z > 0 ? -1 : 1);
        }
        const corner = this.corner(c, inp.mz);
        if (area && inp.d.down) this.meter = { kind: 'power', v: Math.min(1, inp.d.held / 0.7), label: 'Arrastrada', lo: 0.45, hi: 0.9 };
        if (area && inp.d.up) { this.startDrag(c, corner, Math.min(1, inp.d.held / 0.7)); return; }
        if (inp.b.up) {
            const pw = Math.min(1, inp.b.held / 0.7);
            if (area) {
                this.shoot(c, corner, pw);
            } else this.hit(c, m > 0.2 ? inp.mx : at, m > 0.2 ? inp.mz : 0, 12 + pw * (10 + c.fue * 8), 0.06);
            return;
        }
        if (this.aimLob(c, inp)) return;
        const q = this.mate(c, inp.mx, inp.mz);
        if (inp.a.up) { if (q) this.passTo(c, q, Math.min(1, inp.a.held / 0.6)); else this.hit(c, m > 0.2 ? inp.mx : at, m > 0.2 ? inp.mz : 0, 13, 0.05); return; }
        this.mark = q ? { x: q.x, z: q.z, r: 0.7 } : null;
    }

    /** Con Pase mantenido se ve cuándo pasa a salir por arriba y dónde cae. Devuelve si este paso ya lo resolvió. */
    private aimLob(c: Body, inp: Input): boolean {
        const a = inp.a; if (this.duel || !(a.down || a.up) || a.held < 0.16) return false;
        const o = this.lobTo(c, inp.mx, inp.mz);
        if (!o) return false;
        if (a.up) { if (a.held < AIR) return false; this.lob(c, o); return true; }
        if (this.meter) return false;
        const up = a.held >= AIR;
        const label = !up ? 'Pase' : this.closeBy(c, o.x - c.x, o.z - c.z) ? 'Peligro: tenés una encima' : 'Por arriba';
        this.meter = { kind: 'power', v: Math.min(1, a.held / AIR), label, key: 'a', ...(up ? { alert: label } : {}) };
        if (up) this.mark = { x: o.x, z: o.z, r: 0.9 };
        return up;
    }

    private cpuCarry(c: Body) {
        if (this.dragging(c)) return;
        this.cpuDodge(c);
        const at = this.att(c.team), T = this.teams[c.team].tactics;
        const brain = this.human === -1 || c.team === this.human ? 0.9 : this.cpu.brain;
        if (c.anim !== 'move' && c.at > (SPAN[c.anim] ?? 0.4)) this.pose(c, 'move');
        this.think -= DT;
        if (this.think <= 0) {
            this.think = 0.17;
            const foes = this.squad(other(c.team)).filter((f) => f.lock <= 0);
            const near = Math.min(99, ...foes.map((f) => Math.hypot(f.x - c.x, f.z - c.z)));
            const dx = L - c.x * at, d = Math.hypot(dx, c.z);
            if (inD(c.x, c.z, at)) {
                const angle = Math.abs(c.z) / Math.max(1, dx);
                if (angle < 2.2 && this.rng.chance((d < 9 ? 0.42 : d < 11.5 ? 0.2 : 0.07) + (near < 2 ? 0.1 : 0))) {
                    const k = this.keeper(other(c.team));
                    const tz = (this.rng.chance(0.55 + brain * 0.2) ? (k.z > c.z * 0.1 ? -1 : 1) : this.rng.chance(0.5) ? 1 : -1) * GW * this.rng.float(0.5, 0.86), pw = this.rng.float(0.35, 0.95);
                    if (near > 2.8 && this.rng.chance(0.25)) this.startDrag(c, tz, pw); else this.shoot(c, tz, pw);
                    return;
                }
            }
            // Pase. Primero la controla y levanta la cabeza; de primera sale solo si ya la tiene encima.
            const settled = this.time - this.since > 0.75 || near < 2.2;
            let best: Body | null = null, val = 0;
            for (const q of this.field(c.team)) {
                if (q === c || q.lock > 0 || this.barred(c, q)) continue;
                const gx = (q.x - c.x) * at, dd = Math.hypot(q.x - c.x, q.z - c.z);
                if (dd < 4 || dd > 24 + T.pie * 14) continue;
                const free = Math.min(7, this.pressure(q.team, q.x, q.z));
                const v = this.lane(c, q) * 2.4 + free * 0.32 + gx * 0.07 + (inD(q.x, q.z, at) ? 1.6 : 0) + (Math.abs(q.z - c.z) > 12 ? (T.ancho - 0.5) * 1.2 : 0) + this.rng.float(-0.5, 0.5) / brain;
                if (v > val) { val = v; best = q; }
            }
            const need = near < 2.6 ? 2.6 : near < 5 ? 3.7 : 5;
            if (settled && best && val > need && this.rng.chance((near < 2.6 ? 0.55 : 0.3) * (0.7 + T.ritmo * 0.6))) { this.passTo(c, best, this.rng.float(0.1, 0.6)); return; }
            // Cada tanto la levanta a espaldas de la defensa.
            if (near > 3 && near < 7 && c.x * at < 12 && this.rng.chance(0.014)) { const o = this.lobTo(c, 0, 0); if (o && (o.x - c.x) * at > 8 && !this.closeBy(c, o.x - c.x, o.z - c.z)) { this.lob(c, o); return; } }
            // Conducción: hacia el arco, esquivando
            const goal = Math.atan2(-c.z * 0.9, dx * at);
            let s0 = -1e9, dir = goal;
            for (const a of [-1.5, -1, -0.6, -0.3, 0, 0.3, 0.6, 1, 1.5]) {
                const A = goal + a, ux = Math.cos(A), uz = Math.sin(A);
                let s = Math.cos(a) * 1.8 - Math.abs(a - this.head) * 0.1 + this.rng.float(-0.1, 0.1);
                for (const f of foes) {
                    const rx = f.x + f.vx * 0.25 - c.x, rz = f.z + f.vz * 0.25 - c.z, along = rx * ux + rz * uz;
                    if (along < -0.3 || along > 8) continue;
                    const lat = Math.abs(rx * uz - rz * ux);
                    if (lat < 2.6) s -= ((2.6 - lat) * (9 - along)) / 15 * brain;
                }
                if (Math.abs(c.z + uz * 4) > W - 0.5 || Math.abs(c.x + ux * 3) > L - 0.4) s -= 4;
                if (s > s0) { s0 = s; dir = A; this.head = a; }
            }
            c.tx = Math.cos(dir); c.tz = Math.sin(dir);
        }
        // Con lugar adelante acelera; con una rival de frente la lleva corta, y en campo propio sin apuro.
        const front = this.nearest(other(c.team), c.x, c.z, (f) => f.lock <= 0 && (f.x - c.x) * at > -0.5), room = front ? Math.hypot(front.x - c.x, front.z - c.z) : 99;
        const v = this.topSpeed(c) * (c.st > 0.3 ? 1 : 0.9) * (this.duel ? 0.84 : c.x * at < -12 && room > 5 ? 0.5 : 0.6 + 0.26 * clamp((room - 2.5) / 5, 0, 1));
        const m = Math.hypot(c.tx, c.tz);
        if (m > 0.5 && m < 1.5) this.push(c, c.tx * v, c.tz * v, 14); else this.push(c, at * v, 0, 14);
    }

    /* ---------- quites ---------- */
    /** Cuándo apretó Quite la persona, en el último segundo, y el toque que todavía no se jugó. */
    private taps: number[] = []; private ask = -9;
    private tackles(c: Body, inp: Input) {
        const t = other(c.team), at = this.att(c.team), u = t === this.human ? this.bodies[this.ctl] : null;
        if (t === this.human && inp.a.hit) this.pickCtl(true);
        const gap = u ? Math.hypot(this.ball.x - u.x, this.ball.z - u.z) : 9, can = !!u && this.safe <= 0 && u.lock <= 0 && u.cd <= 0;
        if (u && inp.b.hit) { this.taps = this.taps.filter((q) => this.time - q < 1); this.taps.push(this.time); this.ask = this.time; }
        // El aro en la bocha avisa que está a tiro.
        if (u && !this.duel) this.mark = can && gap < SWEET ? { x: this.ball.x, z: this.ball.z, r: 0.45 } : null;
        if (this.safe > 0) return;
        // El toque que cayó con la bocha recién cambiada de manos no se pierde: se juega apenas se puede.
        if (u && can && this.time - this.ask < 0.35) {
            this.ask = -9;
            if (this.duel ? Math.hypot(u.x - c.x, u.z - c.z) < 2.1 : gap < REACH) {
                // Se da vuelta hacia la bocha para entrar, aunque venga retrocediendo.
                if (!this.duel) u.dir = turn(u.dir, Math.atan2(this.ball.z - u.z, this.ball.x - u.x), 1.2);
                this.tryTackle(u, c, this.duel ? 0.05 : 0.2, at, this.duel ? undefined : pulse(gap, this.taps.length - 1)); return;
            }
            this.pose(u, 'trap', 0.35); u.how = TOUCH.jab; u.hug = Math.atan2(this.ball.z - u.z, this.ball.x - u.x); u.cd = 0.7;
        }
        for (const q of this.squad(t)) {
            if (q === u || q.lock > 0 || q.cd > 0 || Math.hypot(q.x - this.ball.x, q.z - this.ball.z) > 1.15) continue;
            this.tryTackle(q, c, q.pos === 'AR' && !this.duel ? 0.2 : 0, at);
            return;
        }
    }
    private tryTackle(q: Body, c: Body, bonus: number, at: number, tap = { edge: 0, foul: 0 }) {
        const behind = (c.x - q.x) * at > 0.6, Q = quite(q, c, this.ball, this.rng.float(-1, 1));
        const hard = this.cpu.tackle - 1;
        const cpu = this.human === -1 ? 0 : q.team !== this.human ? hard * 0.5 + this.covers(q.team) * 0.045 + Math.min(1, this.covers(q.team)) * 0.05 : -hard * 0.3;
        let p = 0.42 + (q.def - 0.6) * 0.75 - (c.man - 0.6) * 0.65 + bonus + cpu - (behind ? 0.15 : 0) + Q.edge + tap.edge;
        const two = this.hogging(q.team);
        if (two) p += 0.14 + Math.min(0.3, (this.time - this.since - HOG) * 0.15); // cuanto más la lleva, más se la leen
        if (this.evade > 0 && (this.dodged < 0 || this.dodged === q.i || !(this.covers(q.team) >= 0.5 || two))) { this.dodged = q.i; p -= clamp(0.36 + (dribbleOf(c) - (q.def * 0.7 + q.vel * 0.3)) * 1.25 - this.visto, 0.05, 0.68); }
        q.cd = 1.25; this.mark = null;
        // El gesto que se ve es el que se juega: palo acostado, toque adelantado, revés o acompañando de costado.
        this.pose(q, 'trap'); q.how = TOUCH[Q.kind]; q.side = Q.side; q.hug = Math.atan2(this.ball.z - q.z, this.ball.x - q.x);
        if (this.rng.chance(clamp(p, 0.06, 0.9))) {
            if (!this.shootout) this.anota(q.p, 'tackles');
            this.meter = null; // la carga del tiro se va con la bocha
            this.play('wood'); this.impact(q, 0.22 + clamp(Math.hypot(q.vx - c.vx, q.vz - c.vz) / 12, 0, 1) * 0.3, c.x - q.x, c.z - q.z);
            if (this.rng.chance(Q.keep)) { this.touchBy(q); this.give(q); this.safe = 0.5; c.cd = 0.8; return; }
            const b = this.ball;
            this.touchBy(q);
            b.holder = -1; b.vx = Q.vx; b.vz = Q.vz; b.y = 0.05; // sale para donde la empujó el palo
            this.trapCd.set(c.i, this.time + 0.4); this.trapCd.set(q.i, this.time + 0.25);
            this.pickCtl();
            return;
        }
        if (this.rng.chance(Q.foul + tap.foul + (q === this.bodies[this.ctl] ? 0.03 : 0))) { this.ball.holder = -1; this.foul(q, behind ? 'Quite desde atrás' : 'Golpe al palo', true); return; }
        // Taparle la bocha con el cuerpo, de espaldas y retrocediendo.
        if (!this.duel && c.vx * at < -1.5 && this.rng.chance(0.12)) { this.ball.holder = -1; this.foul(c, 'Obstrucción', false); return; }
        // Falló: cuanto más se jugó, más tarda en volver. La que llegó lanzada sigue de largo. Para la otra es un regate.
        if (!this.shootout) this.anota(c.p, 'quiebres');
        q.lock = Math.max(q.lock, Q.lock);
        this.safe = 0.18;
    }

    /* ================= córner corto y penal ================= */
    private setPiece(kind: 'pc' | 'stroke', t: Side) {
        this.go('set');
        const at = this.att(t), s = this.rng.chance(0.5) ? 1 : -1, d = other(t);
        this.poss = t; this.fh = null; this.live = kind; this.liveFor = t;
        const F = this.field(t).slice().sort((a, b) => b.pie - a.pie || a.i - b.i);
        const taker = this.shootout ? F[(this.shootout.taken[t] - 1) % F.length] : F[0];
        const rest = F.filter((q) => q !== taker);
        this.set = { kind, team: t, stage: 0, t: 0, aim: 0.5, h: 0.5, q: 0, guess: -1, read: 0, via: -1, second: -1, cut: false, fly: 0, s, taker: taker.i, stop: rest[0].i, inj: rest[1].i, runner: -1 };
        if (kind === 'pc') { this.stats[t].b++; this.say('Córner corto', t !== this.human && this.human >= 0 ? 'Mirá para dónde apunta la que tira' : this.teams[t].name, this.toneFor(t)); } else if (!this.shootout) this.say('Penal', this.teams[t].name, this.toneFor(t));
        const put = (q: Body, x: number, z: number) => { q.x = x; q.z = z; q.vx = q.vz = 0; q.lock = 0; q.dir = Math.atan2(-z, at * L - x); this.pose(q, 'move'); };
        if (kind === 'pc') {
            // Desde el fondo, a diez metros del palo más cercano.
            put(rest[1], at * (L + 0.3), s * (GW + 10.8));
            put(rest[0], at * (L - D - 0.9), s * 0.4);
            put(taker, at * (L - D - 2.4), -s * 0.7);
            rest.slice(2).forEach((q, i) => (i < 4 ? put(q, at * (L - D - 0.8 + Math.abs(i - 1.5) * 1.6), (i - 1.5) * 7) : put(q, at * (L - 32 - i * 2), (i - 6) * 7)));
            const DF = this.field(d).slice().sort((a, b) => b.def - a.def || a.i - b.i);
            const flip = this.rng.chance(0.5) ? 1 : -1; // la que sale primera arranca de un palo o del otro: hay que mirarla
            DF.forEach((q, i) => (i < 4 ? put(q, at * (L + 0.3), [-1.6, 1.6, -3, 3][i] * flip) : put(q, -at * (3 + i), (i - 7) * 6)));
            this.set.runner = DF[0].i; this.set.second = DF[1].i;
            for (const q of DF.slice(0, 4)) q.dir = at > 0 ? Math.PI : 0;
            this.clearBall(at * L, s * (GW + 10));
        } else {
            put(taker, at * (L - 6.4 - 0.8), 0);
            rest.forEach((q, i) => put(q, at * (L - 24), (i - 4) * 4));
            this.field(d).forEach((q, i) => put(q, at * (L - 26), (i - 4.5) * 4));
            this.clearBall(at * (L - 6.4), 0);
        }
        const k = this.keeper(d);
        put(k, at * (L - 0.5), 0); k.out = 0; k.dir = at > 0 ? Math.PI : 0;
        this.last = { team: t, who: taker.i, inD: true };
        this.ctl = t === this.human ? taker.i : -1;
        this.cam = 'kick'; this.camAt = { x: at * (L - (kind === 'pc' ? D + 2 : 8)), z: 0, dx: at, dz: 0 };
    }
    private stepSet(inp: Input) {
        const s = this.set!, at = this.att(s.team), d = other(s.team), tk = this.bodies[s.taker], k = this.keeper(d);
        s.t += DT;
        for (const b of this.bodies) if (s.stage < 2) { b.vx *= 0.8; b.vz *= 0.8; }
        const mine = s.team === this.human, defending = d === this.human;
        // La cámara mira al arco: a la derecha de la pantalla está +z si se ataca hacia +x.
        const right = at;
        if (s.stage === 0) {
            if (mine && s.kind === 'pc' && !s.play) {
                const again = this.streak(s.team);
                this.choices = PLAYS.map((p) => ({ ...p, hint: again.n && again.play === p.id ? 'Ya la vieron: te esperan' : p.hint }));
                const c = s.t < 0.3 ? -1 : inp.a.hit ? 0 : inp.b.hit ? 1 : inp.c.hit ? 2 : -1;
                if (c >= 0 || s.t > 4) this.callPlay(PLAYS[Math.max(0, c)].id);
                return;
            }
            if (mine) {
                const v = 0.5 + 0.5 * Math.sin(s.t * (2.6 - tk.pie * 0.7));
                this.meter = { kind: 'aim', v, lo: 0.1, hi: 0.9, label: 'Apretá para elegir el lugar del arco' };
                if (!(inp.b.hit && s.t > 0.35) && s.t < 9) return;
                s.aim = v;
                if (s.play === 'costado') { s.h = LOW; s.q = 0.8; s.stage = 2; s.t = 0; this.meter = null; this.inject(); return; }
            } else {
                if (defending) {
                    // Ya sabe dónde va a tirar, y casi siempre se le nota en el cuerpo.
                    if (s.tell === undefined) { s.tell = this.rng.pick([0.14, 0.2, 0.5, 0.8, 0.86]); tk.dir = Math.atan2(-tk.z, at * L - tk.x) + (this.rng.chance(0.8) ? s.tell - 0.5 : 0.5 - s.tell) * 2.2; }
                    this.choices = [{ id: '0', label: 'Izquierda', hint: 'Tapá ese lado', key: 'a' }, { id: '1', label: 'Centro', key: 'b' }, { id: '2', label: 'Derecha', hint: 'Tapá ese lado', key: 'c' }];
                    const c = s.t < 0.35 ? -1 : inp.a.hit ? 0 : inp.b.hit ? 1 : inp.c.hit ? 2 : -1;
                    if (c >= 0) s.guess = c;
                }
                if (s.t < (defending ? 4 : 1) && !(s.guess >= 0 && s.t > 0.8)) return;
                s.aim = (s.tell ?? this.rng.pick([0.14, 0.2, 0.5, 0.8, 0.86])) + this.rng.normal(0, 0.05);
                s.h = this.rng.float(0.3, 0.85);
                s.q = clamp(1 - Math.abs(this.rng.normal(0, 0.34 - tk.pie * 0.2)), 0, 1);
                s.stage = 2; s.t = 0; this.choices = null;
                this.inject();
                return;
            }
            s.stage = 1; s.t = 0;
            return;
        }
        if (s.stage === 1) {
            const w = (s.t * 1.25) % 2, v = w < 1 ? w : 2 - w, half = 0.06 + tk.pie * 0.07;
            this.meter = { kind: 'power', v, lo: 0.72 - half, hi: 0.72 + half, label: 'Apretá en el verde' };
            if (!(inp.b.hit && s.t > 0.2) && s.t < 7) return;
            s.h = clamp(v, 0.2, 1); s.q = clamp(1 - Math.max(0, Math.abs(v - 0.72) - half) * 3.2, 0, 1);
            s.stage = 2; s.t = 0; this.meter = null;
            this.inject();
            return;
        }
        if (s.kind === 'pc' && s.stage === 2) {
            // La pelota va al que para; la defensa sale.
            this.roll();
            const T = 0.95, st = this.bodies[s.stop];
            for (const q of this.field(d)) if (q !== k && q.x * at > 0) { q.tx = at * (L - D + 1.5); q.tz = q.z * 0.35; this.seek(q, 1); }
            tk.tx = st.x - at * 0.5; tk.tz = st.z - 0.5; this.seek(tk, 0.7); this.moveCorner(s, at);
            if (s.t < T) return;
            this.clearBall(st.x + at * 0.5, st.z); this.pose(st, 'trap', 0.4); this.play('wood');
            s.stage = 3; s.t = 0;
            return;
        }
        if (s.stage === 3 && s.via >= 0) {
            this.roll(); this.moveCorner(s, at);
            const v = this.bodies[s.via], b = this.ball;
            if (!s.fly) {
                if (s.t < 0.1) return;
                const dx = v.x + at * 0.4 - b.x, dz = v.z - b.z, m = Math.hypot(dx, dz), sp = s.play === 'costado' ? 15 : 19;
                s.fly = m / sp; s.t = 0; b.vx = (dx / m) * sp; b.vz = (dz / m) * sp; this.pose(tk, 'pass'); this.play('wood');
                return;
            }
            if (s.t < s.fly) return;
            const n = this.bodies[s.second];
            if (s.play === 'desvio') {
                if (s.cut) { this.loosen(d, n, 'La cortó', `${nameOf(n.p)} esperaba el desvío`); b.vx = -at * this.rng.float(2, 6); b.vz = Math.sign(v.z) * this.rng.float(2, 6); return; }
                if (!this.rng.chance(clamp(0.2 + s.q * 0.45 + (v.pie * 0.5 + v.man * 0.5 - 0.6) * 0.5, 0.1, 0.85))) { this.pose(v, 'swing', 0.3); this.loosen(s.team, v, 'No la tocó', `${nameOf(v.p)} no llegó al desvío`); return; }
                s.aim = 0.5 + (Math.sign(v.z) * right * this.rng.float(0.5, 0.8)) / 2.24; s.h = this.rng.float(0.25, 0.5);
            }
            this.fire(s, v, right, mine, defending);
            return;
        }
        if (s.kind === 'pc' && s.stage === 3 && s.t < 0.4) {
            // Frenada afuera, como manda el reglamento, y arrastrada hacia adentro: el tiro sale dentro del área.
            const b = this.ball, k0 = this.bodies[s.stop];
            if (tk.anim !== 'drag') this.pose(tk, 'drag');
            const [f, sd] = dragTip(s.t), w = Math.min(1, s.t / 0.12);
            b.x = k0.x + at * (0.5 + f + 0.2);
            // El cuerpo casi no avanza: es la bocha la que recorre de atrás hacia adelante.
            tk.dir = at > 0 ? 0 : Math.PI; tk.vx = tk.vz = 0;
            tk.x += (b.x - at * f - tk.x) * w; tk.z += (b.z - at * sd - tk.z) * w;
            return;
        }
        this.fire(s, tk, right, mine, defending);
    }
    /** Las jugadas repetidas seguidas: la defensa las aprende. */
    private streak(t: Side) { const l = this.corners[t], play = l[l.length - 1]; let n = 0; while (n < l.length && l[l.length - 1 - n] === play) n++; return { play, n }; }
    private callPlay(play: CornerPlay) {
        const s = this.set!, k = this.streak(s.team);
        s.play = play; s.read = k.play === play ? Math.min(1, k.n * 0.4) : 0; s.t = 0; this.choices = null;
        this.corners[s.team].push(play);
        if (play === 'arrastrada') return;
        // Recibe la del lado contrario al de la que sale primera.
        const away = -Math.sign(this.bodies[s.runner].z) || 1;
        s.via = this.field(s.team).filter((q) => q.i !== s.taker && q.i !== s.stop && q.i !== s.inj).sort((a, b) => Math.hypot(a.x - this.att(s.team) * (L - D), a.z - away * 3.5) - Math.hypot(b.x - this.att(s.team) * (L - D), b.z - away * 3.5) || a.i - b.i)[0].i;
        s.cut = this.rng.chance(0.12 + s.read * 0.45);
        if (play === 'desvio') s.stage = 1;
    }
    /** Las que se mueven en el pase al costado y en el desvío. */
    private moveCorner(s: Set, at: number) {
        if (s.via < 0) return;
        const v = this.bodies[s.via], n = this.bodies[s.second], side = Math.sign(v.z) || 1, wing = s.play === 'costado';
        v.tx = at * (L - (wing ? 12 : 4.4)); v.tz = side * (wing ? 4.6 : 2.5); this.seek(v, 1);
        // La segunda, si la leyó, se para en la línea del tiro o encima de la que desvía; si no, llega tarde.
        const tz = (s.aim - 0.5) * 2 * at * GW * 1.12, f = 0.5;
        if (wing) { n.tx = v.tx + (at * L - v.tx) * f; n.tz = s.cut ? v.tz + (tz - v.tz) * f : v.tz + side * 2; } else { n.tx = at * (L - (s.cut ? 4.6 : 0.6)); n.tz = s.cut ? side * 1.7 : -side * 1.3; }
        this.seek(n, 1);
    }
    /** El corto no terminó en tiro: la bocha queda viva. */
    private loosen(t: Side, q: Body, text: string, sub: string) {
        const team = this.set!.team;
        this.say(text, sub, this.toneFor(other(team)));
        this.last = { team: t, who: q.i, inD: t === team }; this.lastAtt = { team, inD: true }; this.tuvo = t === team ? q.p : null;
        this.trapCd.set(q.i, this.time + 0.4);
        this.set = null; this.meter = null; this.phase = 'play'; this.pt = 0; this.poss = t;
        this.pickCtl();
    }
    /** A dónde va el penal que estás por tirar: se marca en el arco. En el corto no, que ahí hay que leer a la defensa. */
    get target(): { x: number; y: number; z: number } | null {
        const s = this.set;
        if (this.phase !== 'set' || !s || s.kind !== 'stroke' || s.team !== this.human || s.stage > 1 || !this.meter) return null;
        const at = this.att(s.team), v = this.meter.v;
        return { x: at * L, y: s.stage ? 0.15 + (clamp(v, 0.2, 1) - 0.2) * 1.9 : 0.9, z: ((s.stage ? s.aim : v) - 0.5) * 2 * at * (GW * 1.12) };
    }
    private fire(s: Set, tk: Body, right: number, mine: boolean, defending: boolean) {
        const at = this.att(s.team), k = this.keeper(other(s.team));
        const tz = (s.aim - 0.5) * 2 * right * (GW * 1.12);
        const b = this.ball, v = (s.kind === 'pc' ? s.play === 'desvio' ? 15 : 21 : 22) + tk.pie * 7 * s.q;
        const x0 = b.x, z0 = b.z, a = Math.atan2(tz - z0, at * L - x0) + this.rng.normal(0, 0.012 + (1 - s.q) * 0.06), dist = Math.hypot(at * L - x0, tz - z0), T = dist / v;
        // Pasarse del verde en el corto es levantarla por arriba del travesaño.
        const over = s.kind === 'pc' ? Math.max(0, s.h - 0.72 - 0.06 - tk.pie * 0.07) * 9 : 0;
        // Un golpe al arco no puede pasar los 46 centímetros. La arrastrada y el desvío, sí.
        const y = s.play === 'costado' ? clamp(0.22 + this.rng.normal(0, 0.09), 0, 0.42) : clamp(0.15 + (s.h - 0.2) * 1.9 + over + this.rng.normal(0, (1 - s.q) * 0.5), 0, 3.4);
        b.vx = Math.cos(a) * v; b.vz = Math.sin(a) * v; b.vy = (y - 0.05) / T + (G * T) / 2;
        this.pose(tk, s.via < 0 ? 'flick' : 'swing', s.via < 0 ? 0.5 : 0.3); if (s.kind === 'pc' && s.via < 0) tk.how = 1;
        this.play('kick'); this.play('wood');
        this.stats[s.team].a++; this.tuvo = null;
        // El que ataja se la juega a un lado: si acierta, llega; si no, queda a contrapierna.
        const side = s.aim < 0.35 ? 0 : s.aim > 0.65 ? 2 : 1, chose = defending && s.guess >= 0;
        const lee = mine ? this.mostro('arco', String(side)) * LEE.arco : 0;
        if (s.guess < 0) s.guess = !defending && this.rng.chance(0.42 + k.def * 0.2 + s.read * 0.25 + lee) ? side : this.rng.int(0, 2);
        const gz = (s.guess - 1) * right * GW * 0.6;
        k.z = gz * 0.55; k.vz = Math.sign(gz) * 2.5;
        if (s.play === 'costado') s.runner = s.cut ? s.second : -1;
        this.shot = { team: s.team, who: tk.i, t: 0, tried: [], stroke: s.kind === 'stroke', how: s.play === 'desvio' ? 'Desvío' : undefined, bonus: (s.play === 'desvio' ? -0.38 : s.play === 'costado' ? -0.08 : 0) + (s.kind === 'stroke' ? -0.16 : 0.2 - (tk.pie - 0.75) * 0.5) + (chose && s.guess === side ? 0.22 : 0) };
        this.last = { team: s.team, who: tk.i, inD: true }; this.lastAtt = { team: s.team, inD: true };
        this.trapCd.set(tk.i, this.time + 0.6); this.trapCd.set(s.stop, this.time + 0.6);
        this.choices = null; this.meter = null;
        this.phase = 'play'; this.pt = 0; this.poss = s.team; // la cámara se queda en el arco hasta que se resuelva el tiro
        this.pickCtl();
        if (mine) this.ctl = tk.i; // al rebote va la que tiró
        if (this.shootout) { this.cam = 'kick'; this.camAt = { x: at * (L - 8), z: 0, dx: at, dz: 0 }; }
    }
    private inject() {
        const s = this.set!;
        if (s.kind === 'stroke') return;
        const st = this.bodies[s.stop], b = this.ball, T = 0.95;
        const dx = st.x - b.x, dz = st.z - b.z, d = Math.hypot(dx, dz), v = d / T + (FRICTION * T) / 2;
        b.vx = (dx / d) * v; b.vz = (dz / d) * v;
        this.pose(this.bodies[s.inj], 'pass'); this.play('wood');
    }
    choose(id: string) {
        const s = this.set; if (this.phase !== 'set' || !s) return;
        if (s.team !== this.human) { s.guess = Number(id); return; }
        const p = PLAYS.find((q) => q.id === id);
        if (p && s.kind === 'pc' && s.stage === 0 && !s.play) this.callPlay(p.id);
    }
}
const none = { down: false, hit: false, up: false, held: 0 };
