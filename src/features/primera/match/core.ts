/*
 * Lo común a los dos partidos: cuerpos, pelota, entrada y reloj. Metros y segundos.
 * x corre a lo largo de la cancha, z a lo ancho, y para arriba. Paso fijo de 1/60.
 */
import { between, goalOf, type Pace } from './adapt.ts';
import { createRng, hashSeed, type Rng } from '../../career/engine/random.ts';
import { anotada, AVISO, espera, type Habito } from './lectura.ts';
import { base, notaEn, type Hizo } from '../season/notas.ts';
import { nameOf, clamp, juegaDe, ovrAt, slotsOf, type MatchTeam, type Player, type Pos, type Slot, type Sport } from '../data/model.ts';

export const DT = 1 / 60;
export type Side = 0 | 1;
export type Anim = 'move' | 'pass' | 'kick' | 'dive' | 'fall' | 'bind' | 'jump' | 'joy' | 'sad' | 'swing' | 'trap' | 'save' | 'grab' | 'ready'
    | 'step' | 'amague' | 'fend' | 'charge' | 'lift' | 'drop' | 'up' // rugby: amague, mano en la cara, levantador del line, levantarse del piso
    | 'dribble' | 'boot' | 'foot' | 'flick' | 'back' | 'scoop' | 'drag'; // hockey: regate, patada de la arquera, pie, arrastrada, revés, picada
/** Lo que cobra el árbitro, por la seña que hace. */
export type Seña = 'try' | 'penal' | 'libre' | 'lado' | 'knock' | 'forward' | 'ventaja' | 'amarilla' | 'roja' | 'verde' | 'gol' | 'corto' | 'stroke';
/** Los gestos cortos se terminan solos. En segundos. */
export const SPAN: Partial<Record<Anim, number>> = { step: 0.44, amague: 0.5, fend: 0.62, charge: 0.6, dribble: 0.46, boot: 0.55, foot: 0.9, pass: 0.5, kick: 0.75, flick: 0.55, back: 0.5, scoop: 0.6, drag: 0.5, drop: 0.95 };
/** Cuánto antes de volver a jugar empieza a levantarse el que está en el piso, en segundos: el que tackleó, más rápido que el que cayó. */
export const UP = { dive: 0.5, fall: 0.74 };
/** El que cayó agarrado sigue con el otro hasta tocar el piso (`t`, en segundos) y ahí lo frena el pasto: cuánta velocidad conserva por paso antes y después, y cuántos metros hace en total por cada metro por segundo. */
/** El `how` del que se tira a apoyar el try. */
export const APOYA = 5;
export const SLIDE = { t: 0.4, air: 0.965, land: 0.9, run: 0.328 };
const smooth = (k: number) => { const q = clamp(k, 0, 1); return q * q * (3 - 2 * q); };
/** Segundos de bocha pegada al palo antes de soltar la arrastrada, y de pelota en el aire antes de patear el drop. */
export const DRAG = 0.38, DROP = 0.34;
/** Dónde está la bocha en la arrastrada: [adelante, al costado] del cuerpo. Arranca atrás y termina bien adelante. */
export const dragTip = (t: number): [number, number] => { const e = smooth(t / DRAG); return [-0.2 + 1.3 * e, 0.62 - 0.4 * e]; };
/** La pelota del drop: sale de las manos, pica y recién ahí se patea. */
export function dropBall(b: { x: number; z: number; dir: number; at: number }): { x: number; y: number; z: number } {
    const t = b.at, f = clamp((t - 0.1) / 0.17, 0, 1), y = t < 0.27 ? 1.02 - 0.9 * f * f : 0.12 + clamp((t - 0.27) / 0.07, 0, 1) * 0.16;
    return { x: b.x + Math.cos(b.dir) * 0.5 - Math.sin(b.dir) * 0.12, y, z: b.z + Math.sin(b.dir) * 0.5 + Math.cos(b.dir) * 0.12 };
}

export interface Body {
    i: number; team: Side; slot: number; /** El puesto que cumple, numerado como en el XV: en el seven no coincide con `slot`. */ num: number; pos: Pos; p: Player;
    x: number; z: number; vx: number; vz: number; dir: number;
    tx: number; tz: number; /** fracción de la velocidad máxima con la que va a su destino */ run: number;
    anim: Anim; at: number; phase: number;
    /** Segundos sin control del cuerpo (caído, pifió un tackle). */
    lock: number;
    /** Segundos hasta poder volver a intentar un tackle o un quite. */
    cd: number;
    /** Segundos de reloj real afuera por tarjeta. */
    out: number;
    st: number; /** Hasta dónde puede recuperar el aire: baja con el partido. */ cap: number; lift: number;
    vel: number; fue: number; man: number; pie: number; def: number; res: number;
    /** El Pie que se lee en su ficha: de ahí sale hasta dónde patea. */ leg: number;
    side: number; // hacia qué lado se tira o esquiva
    /** Solo para el dibujo: a quién tiene agarrado (-1, a nadie), de qué manera y hacia dónde lo mira. En el que cae, `hug` 1 es que todavía tiene la pelota. */
    tie: number; how: number; hug: number;
    /** Va mirando la pelota: de costado o para atrás, sin darle la espalda a la jugada. */
    watch: boolean;
}
export interface Ball { x: number; y: number; z: number; vx: number; vy: number; vz: number; holder: number; spin: number }
export interface Button { down: boolean; hit: boolean; up: boolean; held: number }
import type { Pie } from './mando.ts';
export interface Input {
    mx: number; mz: number; sprint: boolean; a: Button; b: Button; c: Button; /** El segundo remate: drop en rugby, arrastrada en hockey. */ d: Button; /** El choque, en rugby. */ e?: Button;
    /** Pase directo (rugby): para qué lado de la cancha se apunta, si es largo, y si sale en este paso. */
    side?: number; far?: boolean; pass?: boolean;
    /** Qué patada pide el joystick, que tiene un botón para cada una. Sin esto decide cuánto se apretó. */ pie?: Pie;
    /** La finta con el stick derecho: para qué lado de la cancha, en z. */ paso?: number;
    /** Amague de pase: para qué lado, en z; 0 deja que elija el juego. */ amague?: number; /** El golpe de `e` es con la mano, no con el hombro. */ mano?: boolean;
    /** Cuánto se abre la patada al arrastrar el botón, de -1 a 1 en z. Sin esto, manda el stick. */
    az?: number;
}
const btn = (): Button => ({ down: false, hit: false, up: false, held: 0 });
export const emptyInput = (): Input => ({ mx: 0, mz: 0, sprint: false, a: btn(), b: btn(), c: btn(), d: btn(), e: btn() });
/** Pasa el estado crudo de un botón a flancos. Se llama una vez por paso. */
export function feed(b: Button, down: boolean) {
    b.hit = down && !b.down;
    b.up = !down && b.down;
    b.held = down ? (b.down ? b.held + DT : 0) : b.up ? b.held : 0;
    b.down = down;
}

export type Difficulty = 'facil' | 'aficionado' | 'casual' | 'normal' | 'dificil' | 'leyenda' | 'extremo';
export const DIFFICULTIES: { id: Difficulty; label: string; hint: string }[] = [
    { id: 'facil', label: 'Fácil', hint: 'Para aprender los controles.' },
    { id: 'aficionado', label: 'Aficionado', hint: 'Ya sabés correr y pasar.' },
    { id: 'casual', label: 'Casual', hint: 'Para jugar sin sufrir.' },
    { id: 'normal', label: 'Normal', hint: 'Partidos parejos.' },
    { id: 'dificil', label: 'Difícil', hint: 'Cada metro cuesta.' },
    { id: 'leyenda', label: 'Leyenda', hint: 'No perdonan un error.' },
    { id: 'extremo', label: 'Extremo', hint: 'Casi no hay huecos.' },
];
/** El hockey sigue con sus cuatro, que son las que están medidas; el rugby y el seven tienen las siete. */
export const difficultiesOf = (sport: Sport) => (sport === 'hockey' ? DIFFICULTIES.filter((d) => d.id !== 'aficionado' && d.id !== 'casual' && d.id !== 'extremo') : DIFFICULTIES);
/** Cuánto corre, quita y piensa la máquina respecto del jugador. */
export const CPU: Record<'rugby' | 'seven' | 'hockey', Record<Difficulty, { speed: number; tackle: number; brain: number }>> = {
    // En el quince la línea cierra sola: el tackle pesa más que en el seven, donde hay lugar para escaparse.
    rugby: {
        facil: { speed: 0.89, tackle: 0.5, brain: 0.4 }, aficionado: { speed: 0.923, tackle: 0.686, brain: 0.61 }, casual: { speed: 0.949, tackle: 0.835, brain: 0.775 }, normal: { speed: 0.975, tackle: 0.96, brain: 0.935 },
        dificil: { speed: 1.009, tackle: 1.104, brain: 1.128 }, leyenda: { speed: 1.035, tackle: 1.244, brain: 1.34 }, extremo: { speed: 1.068, tackle: 1.448, brain: 1.68 },
    },
    seven: {
        facil: { speed: 0.865, tackle: 0.68, brain: 0.45 }, aficionado: { speed: 0.895, tackle: 0.783, brain: 0.636 }, casual: { speed: 0.919, tackle: 0.863, brain: 0.785 }, normal: { speed: 0.968, tackle: 0.96, brain: 0.975 },
        dificil: { speed: 1.027, tackle: 1.086, brain: 1.202 }, leyenda: { speed: 1.054, tackle: 1.172, brain: 1.333 }, extremo: { speed: 1.082, tackle: 1.274, brain: 1.486 },
    },
    // Medido con jugadores automáticos (scripts/primera/jugador-hockey.ts): el que juega más o menos gana la mitad en Normal, pelea en Difícil y casi nunca gana en Leyenda.
    hockey: {
        facil: { speed: 0.86, tackle: 0.61, brain: 0.4 }, aficionado: { speed: 0.892, tackle: 0.707, brain: 0.49 }, casual: { speed: 0.923, tackle: 0.803, brain: 0.58 }, normal: { speed: 0.955, tackle: 0.9, brain: 0.67 },
        dificil: { speed: 1.045, tackle: 1.24, brain: 1.32 }, leyenda: { speed: 1.085, tackle: 1.44, brain: 1.6 }, extremo: { speed: 1.12, tackle: 1.64, brain: 1.85 },
    },
};

export type Tone = 'good' | 'bad' | 'info';
export type Sfx = 'whistle' | 'long' | 'kick' | 'hit' | 'pass' | 'roar' | 'ooh' | 'horn' | 'post' | 'wood';
export interface Notice { text: string; sub?: string; tone: Tone; id: number }
export interface Score { team: Side; kind: string; who: string; minute: number; points: number; pid: string }
export interface Stats { poss: number; terr: number; a: number; b: number; c: number; d: number }
/** Lo que hizo un jugador en un partido. */
export interface Planilla { tackles: number; errados: number; metros: number; quiebres: number; pases: number; robos: number; perdidas: number; penales: number; /** Los tries o goles que dio: el último pase, o la última patada, antes de que otro anote. */ asistencias?: number; /** Las conversiones y los penales que metió, y los que pateó. */ palos?: number; tiros?: number }
export interface Choice { id: string; label: string; hint?: string; key: 'a' | 'b' | 'c' | 'd' }
/** Lo que la pantalla tiene que dibujar encima de la cancha. */
/** El reloj de la patada a los palos: dónde empieza el rojo, media zona verde, la fuerza ya fijada, los metros y el viento (km/h y hacia dónde va, en grados desde adelante). */
export interface Reloj { red: number; half: number; pw?: number; far: number; wind: number; to: number }
export interface Meter { kind: 'power' | 'aim' | 'mash' | 'timing' | 'reloj'; reloj?: Reloj; v: number; lo?: number; hi?: number; label: string; /** Lo que hay que leer aunque la barra vaya en el botón. */ alert?: string; /** De qué botón es la carga. */ key?: 'a'; /** Segundos que quedan para decidir. */ left?: number; /** En el ruck, cuántos hombres metió cada equipo. */ men?: [number, number] }
/** Práctica sin reloj: la cancha libre o una jugada que se repite hasta que salís. */
export type Practice = 'cancha' | 'palos' | 'scrum' | 'line' | 'corto' | 'duelo' | 'atajar';
export const PRACTICES: Record<Sport, { id: Practice; label: string; hint: string }[]> = {
    rugby: [
        { id: 'cancha', label: 'Cancha libre', hint: 'Pases, tackles y patadas sin reloj.' },
        { id: 'palos', label: 'A los palos', hint: 'Un penal atrás de otro, cada vez desde otro lugar y con otro viento.' },
        { id: 'scrum', label: 'Scrum', hint: 'Empujá a tiempo y jugá la salida.' },
        { id: 'line', label: 'Line', hint: 'Elegí a quién saltarle y jugá lo que sigue.' },
    ],
    hockey: [
        { id: 'cancha', label: 'Cancha libre', hint: 'Pases, regates y tiros sin reloj.' },
        { id: 'corto', label: 'Córner corto', hint: 'Uno atrás de otro, antes de que te tapen la salida.' },
        { id: 'duelo', label: 'Mano a mano', hint: 'Ocho segundos contra la arquera.' },
        { id: 'atajar', label: 'Atajar', hint: 'Vos sos la arquera: salí a achicar.' },
    ],
};
/** Un partido que ya viene jugado: se entra en el segundo tiempo, con la pelota y con algo por conseguir. Solo rugby. */
export interface LateStart {
    minute: number; score: [number, number]; poss: Side; from: 'ruck' | 'scrum' | 'line';
    /** Metros pasando la mitad de la cancha, para el lado que ataca `poss`. */ x: number; z: number;
    /** Diferencia de puntos con la que `poss` cumple, si la sostiene hasta el final. */ need: number;
}
/** Una patada a los palos servida de antemano: a cuántos metros de la línea de goal y del medio de la cancha (positivo, a la derecha), con qué viento, en metros por segundo (hacia los palos y hacia la derecha), y en qué minuto, si hay un partido detrás. */
export interface Tiro { fondo: number; lado: number; viento: [number, number]; minuto?: number }
/** Varias patadas seguidas y se termina. Se pasa con `piden` adentro. Con `partido`, el marcador se ve y cada una suma. Solo rugby, con la práctica de los palos. */
export interface Serie { tiros: Tiro[]; piden: number; partido?: [number, number] }
/** Un golpe fuerte: dónde fue, para dónde empuja y con cuánta fuerza, de 0 a 1. `id` cambia con cada uno. */
export interface Blow { id: number; t: number; v: number; x: number; z: number; dx: number; dz: number }
/** Con lluvia casi siempre sopla: suave, de 4 a 14 km/h, y uno de cada seis partidos medio, hasta 22. Tiene su propio azar: no mueve el del partido. */
export function windOf(seed: number): { x: number; z: number } {
    const r = createRng(hashSeed(`viento:${seed}`)), v = r.chance(1 / 6) ? r.float(4, 6) : r.float(1.2, 4), a = r.float(0, Math.PI * 2);
    return { x: Math.cos(a) * v, z: Math.sin(a) * v };
}
export interface MatchOptions { /** Qué punto bonus se juega: por cuatro tries, por tres más que el rival, solo el defensivo o ninguno. Sin el dato, por cuatro; en un mata-mata, ninguno. */ bonus?: 'cuatro' | 'tres' | 'defensivo' | 'no'; /** Cuánto vale el try. Antes de 1971 valía tres y hasta 1992, cuatro. */ tryPts?: number; /** Cómo venís jugando, de -1 a 1: la máquina se acomoda al partido. Sin esto, la dificultad queda fija. */ adapt?: number; seed: number; seconds: number; difficulty: Difficulty; human: Side | -1; /** El equipo que se dirige desde el banco: lo juega la máquina, pero los cambios los hace el usuario. */ coach?: Side; /** «Tu jugador»: de este equipo se maneja solo a este, por su `Player.id`. Al resto lo juega la máquina. */ mio?: { team: Side; id: string }; knockout?: boolean; practice?: Practice; /** Con `practice` en los palos: estas patadas y ninguna más. */ serie?: Serie; start?: LateStart; /** Cómo está el tiempo. Sin el dato, es seco. */ weather?: 'seco' | 'lluvia' }

/** Un cambio: el puesto que sale y quién entra, por su lugar en la lista del equipo. */
export interface Change { slot: number; bench: number }
export type Card = 'verde' | 'amarilla' | 'roja';
export abstract class Match {
    abstract readonly sport: Sport;
    rng: Rng;
    teams: [MatchTeam, MatchTeam];
    opt: MatchOptions;
    bodies: Body[] = [];
    ball: Ball = { x: 0, y: 0.2, z: 0, vx: 0, vy: 0, vz: 0, holder: -1, spin: 0 };
    score: [number, number] = [0, 0];
    scores: Score[] = [];
    stats: [Stats, Stats] = [{ poss: 0, terr: 0, a: 0, b: 0, c: 0, d: 0 }, { poss: 0, terr: 0, a: 0, b: 0, c: 0, d: 0 }];
    /**
     * Lo de cada uno, por `Player.id`: están todos los que pisaron la cancha, también los que no hicieron nada. `penales` son los que comete, no los que
     * le hacen. En hockey `tackles` son los quites ganados, `quiebres` los regates (la rival fue al quite y falló), `penales` las faltas que comete y
     * `errados` queda en 0. Los metros van con decimales: se redondean al mostrarlos. Es solo contar: no decide nada.
     */
    planilla: Record<string, Planilla> = {};
    /** Cuántas veces lo bajaron casi donde la recibió, por id. Va aparte: solo lo mira el puntaje de «Tu jugador». */
    enseguida: Record<string, number> = {};
    subs: [number, number] = [0, 0];
    phase = 'start';
    /** Segundos dentro de la fase. */
    pt = 0;
    clock = 0; // segundos de reloj de juego, ya en escala de partido
    period = 1;
    flip = false; // cambio de lado
    ctl = -1;
    over = false;
    notice: Notice | null = null;
    noticeId = 0;
    sfx: Sfx[] = [];
    choices: Choice[] | null = null;
    meter: Meter | null = null;
    /** Punto marcado en el piso (dónde cae la pelota, a quién va el pase). */
    mark: { x: number; /** Con altura es un lugar entre los palos, no del piso. */ y?: number; z: number; r: number } | null = null;
    /** Pedido de cámara de la fase. */
    cam: 'tv' | 'kick' | 'set' | 'joy' = 'tv';
    camAt: { x: number; z: number; dx: number; dz: number; near?: boolean; /** Armando el scrum: de qué costado está el que la mete. La cámara va pegada atrás de él. */ nine?: number } | null = null;
    /** Sube uno cuando hay algo para repetir. */
    replay = 0;
    shake = 0;
    /** El último golpe fuerte, para que la pantalla lo haga sentir. */
    blow: Blow = { id: 0, t: 9, v: 0, x: 0, z: 0, dx: 0, dz: 0 };
    protected impact(b: Body, v: number, dx: number, dz: number) {
        const d = Math.hypot(dx, dz) || 1; this.blow = { id: this.blow.id + 1, t: 0, v: clamp(v, 0, 1), x: b.x, z: b.z, dx: dx / d, dz: dz / d };
        this.shake = Math.max(this.shake, 0.14 + 0.4 * this.blow.v);
    }
    human: Side | -1;
    /** Llueve: pelota y cancha mojadas durante todo el partido. */
    readonly wet: boolean;
    /** El viento, en metros por segundo sobre los ejes de la cancha: el mismo todo el partido, así que un tiempo se juega a favor y el otro en contra. En seco no hay. */
    wind: { x: number; z: number };

    constructor(home: MatchTeam, away: MatchTeam, opt: MatchOptions) {
        this.teams = [home, away];
        this.opt = opt;
        this.human = opt.human;
        this.wet = opt.weather === 'lluvia'; this.wind = this.wet ? windOf(opt.seed) : { x: 0, z: 0 };
        this.rng = createRng(opt.seed);
    }

    protected build() {
        for (const t of [0, 1] as Side[]) {
            slotsOf(this.sport, this.teams[t].tactics.formation).forEach((s, slot) => {
                const b: Body = {
                    i: this.bodies.length, team: t, slot, num: s.num ?? slot, pos: s.pos, p: this.teams[t].players[slot],
                    x: 0, z: 0, vx: 0, vz: 0, dir: 0, tx: 0, tz: 0, run: 0.6, anim: 'move', at: 0, phase: slot * 0.7, lock: 0, cd: 0, out: 0,
                    st: 1, cap: 1, lift: 0, vel: 0, fue: 0, man: 0, pie: 0, def: 0, res: 0, leg: 0, side: 1, tie: -1, how: 0, hug: 0, watch: false,
                };
                this.dress(b);
                this.bodies.push(b);
            });
        }
    }
    /** Las habilidades que usa el cuerpo: las del jugador, con la pena de jugar fuera de puesto. */
    protected dress(b: Body) {
        const p = b.p; this.hoja(p);
        const pen = clamp((ovrAt(p, p.pos) - ovrAt(p, b.pos)) * (p.pos === b.pos ? 0 : 0.5), 0, 30);
        const tired = 1 - (100 - p.energy) * 0.0016;
        for (const k of ['vel', 'fue', 'man', 'pie', 'def', 'res'] as const) b[k] = clamp((p.sk[k] - pen) * tired, 8, 99) / 100;
        const [plus, by] = this.teams[b.team].ficha ?? [0, 1]; b.leg = clamp((plus + p.sk.pie * by - pen) * tired, 1, 99) / 100;
        b.cap = 0.4 + 0.6 * this.fuelOf(p); b.st = Math.min(0.55 + 0.45 * (p.energy / 100), b.cap);
    }
    private hoja(p: Player): Planilla { return this.planilla[p.id] ??= { tackles: 0, errados: 0, metros: 0, quiebres: 0, pases: 0, robos: 0, perdidas: 0, penales: 0, asistencias: 0, palos: 0, tiros: 0 }; }
    /** Le anota algo a uno. */
    protected anota(p: Player, k: keyof Planilla, n = 1) { const h = this.hoja(p); h[k] = (h[k] ?? 0) + n; }
    /** El último que se la dio al que la tiene, con la mano o con el pie: si anota, la asistencia es suya. */
    protected dio: { de: Player; a: Player } | null = null;
    /** Anotó `p`: si se la dio otro, le queda la asistencia. */
    protected asiste(p: Player) { const d = this.dio; this.dio = null; if (d && d.a.id === p.id && d.de.id !== p.id) this.anota(d.de, 'asistencias'); }
    /** Quién la lleva, desde dónde, hasta dónde llegó y para qué lado ataca: con eso salen los metros de cada corrida. */
    private lleva: Player | null = null; private desde = 0; protected hasta = 0; private rumbo = 1;
    /** Si lo que se corre ahora cuenta para la planilla. */
    protected get cuenta() { return this.phase === 'play'; }
    /** Una vez por paso, con todos ya ubicados: cuando cambia de manos cierra una corrida y abre otra. Si al que la lleva lo cambian, también. */
    private corrida() {
        const h = this.ball.holder, b = h >= 0 && this.cuenta ? this.bodies[h] : null, p = b ? b.p : null;
        if (p !== this.lleva) { this.cierra(); if (b) { this.lleva = p; this.desde = b.x; this.rumbo = this.att(b.team); } }
        if (b) this.hasta = b.x;
    }
    /** Terminó la corrida: valen los metros que ganó. El que terminó más atrás no resta. */
    protected cierra() { const p = this.lleva; if (!p) return; this.lleva = null; const m = (this.hasta - this.desde) * this.rumbo; if (m > 0) this.anota(p, 'metros', m); }
    /** Lo tacklean en `x`: si no llegó a ganar dos metros con la pelota, queda anotado. */
    protected bajan(p: Player, x: number) { if (p === this.lleva && (x - this.desde) * this.rumbo < 2) this.enseguida[p.id] = (this.enseguida[p.id] ?? 0) + 1; }
    /** Cuánto le queda a cada uno para el resto del partido, de 0 a 1, por id. Arranca en su energía y no vuelve en la cancha. */
    private readonly fuel = new Map<string, number>();
    fuelOf(p: Player) { return this.fuel.get(p.id) ?? p.energy / 100; }
    /** Segundos de reloj que jugó cada uno, por id. */
    private readonly onField = new Map<string, number>();
    /** Lo que dura el partido entero, en segundos de reloj. */
    abstract get whole(): number;
    /** Qué parte del partido jugó cada uno: 1 son todos los minutos. */
    minutes(): Record<string, number> { return Object.fromEntries([...this.onField].sort(([a], [b]) => a.localeCompare(b)).map(([id, s]) => [id, Math.round((s / Math.max(this.whole, this.clocked)) * 100) / 100])); }
    /** El desgaste de un rato de juego. La primera línea se gasta antes, y en hockey el que está en el banco se recupera. */
    private clocked = 0;
    protected tire(game: number) {
        this.weigh();
        this.clocked += game;
        const k = game / this.whole, field = new Set<string>();
        for (const b of this.bodies) {
            field.add(b.p.id); if (b.out > 0) continue;
            this.onField.set(b.p.id, (this.onField.get(b.p.id) ?? 0) + game);
            if (this.opt.start) continue; // el que entra a un partido ya jugado no trae la cuenta
            const hard = b.pos === 'AR' ? 0.2 : this.bodies.length > 22 && (b.pos === 'PI' || b.pos === 'HO') ? 1.35 : 1;
            this.fuel.set(b.p.id, Math.max(0.15, this.fuelOf(b.p) - (0.62 - b.p.sk.res * 0.004) * hard * k)); b.cap = 0.4 + 0.6 * this.fuelOf(b.p);
        }
        if (this.sport === 'hockey') for (const [id, v] of this.fuel) if (!field.has(id)) this.fuel.set(id, Math.min(1, v + 0.6 * k));
    }
    /** Los que pueden entrar: los primeros del banco, no todo el plantel. */
    benchOf(t: Side): Player[] { const S = this.bodies.length / 2; return this.teams[t].players.slice(S, S + (this.sport === 'rugby' && S > 7 ? 8 : 5)); }
    subsLeft(t: Side) { return this.sport === 'rugby' ? (this.bodies.length < 20 ? 5 : 8) - this.subs[t] : 99; }
    /** El puntaje que lleva en este partido, o null si todavía no jugó lo suficiente para juzgarlo. */
    notaDe(p: Player): number | null {
        const l = this.hicieron(), h = l.find((q) => q.id === p.id); return h ? notaEn(this.sport, h, l, this.score, this.opt.seconds) : null;
    }
    /** El de todos los que jugaron lo suficiente, por id. */
    notas(): Record<string, number> { const l = this.hicieron(); return Object.fromEntries(l.flatMap((h) => { const v = notaEn(this.sport, h, l, this.score, this.opt.seconds); return v === null ? [] : [[h.id, v] as const]; })); }
    /** Lo que hizo cada uno de los dos equipos, para compararlos. */
    private hicieron(): Hizo[] {
        const n = new Map<string, [number, number]>();
        for (const q of this.scores) { if (q.kind.startsWith('Try penal')) continue; const v = n.get(q.pid) ?? [0, 0]; if (this.sport === 'hockey' || q.kind === 'Try') v[0]++; else v[1] += q.points; n.set(q.pid, v); }
        return ([0, 1] as const).flatMap((side) => this.teams[side].players.flatMap((p): Hizo[] => { const s = this.onField.get(p.id) ?? 0, v = n.get(p.id); return s > 0 ? [{ id: p.id, side, pos: p.pos, mins: s / Math.max(1, this.whole), q: this.planilla[p.id], n: v?.[0] ?? 0, pie: v?.[1] ?? 0 }] : []; }));
    }
    /** Cuánto mejor o peor que lo que le toca viene jugando, sin contar cómo va el partido. */
    private viene(p: Player) { const v = this.notaDe(p); if (v === null) return 0; const l = this.hicieron(), side = l.find((h) => h.id === p.id)?.side; return side === undefined ? 0 : v - base(this.sport, l, this.score, side); }
    /** Lo que da ahora en ese puesto: lo que es, menos el cansancio, más o menos cómo viene jugando. Con eso se decide quién sale: el que la está rompiendo se queda aunque esté cansado, y el que viene mal sale aunque no lo esté. */
    private rinde(p: Player, pos: Pos) { return ovrAt(p, pos) - (1 - this.fuelOf(p)) * 24 + clamp(this.viene(p) * 2, -2.5, 3.5) * 3; }
    /** El del banco que más mejora el lugar de `b`, y cuánto. Primero los de su puesto; si no hay, uno que también juegue de eso. */
    private relevoDe(b: Body, bench: (Player | undefined)[], used: Set<number>): { k: number; gana: number } | null {
        const was = this.rinde(b.p, b.pos); let out: { k: number; gana: number } | null = null;
        for (const otro of [false, true]) {
            bench.forEach((p, k) => {
                if (!p || used.has(k) || !this.canEnter(p) || this.fuelOf(p) < Math.max(0.6, this.fuelOf(b.p) + 0.05) || (otro ? !juegaDe(p, b.pos) : p.pos !== b.pos) || ovrAt(p, b.pos) < ovrAt(b.p, b.pos) - 9) return;
                const gana = this.rinde(p, b.pos) - was; if (gana > 0 && (!out || gana > out.gana)) out = { k, gana };
            });
            if (out) break;
        }
        return out;
    }
    /** Los cambios que convienen ahora: sale el que menos está dando, por cansado o porque viene mal, y entra uno de su puesto que da más. En rugby, primero la primera línea. */
    advice(t: Side, max = 3): Change[] {
        const S = this.bodies.length / 2, bench = this.benchOf(t), used = new Set<number>(), out: Change[] = [], front = (b: Body) => Number(S > 11 && (b.pos === 'PI' || b.pos === 'HO'));
        const l = this.squad(t).filter((b) => b.pos !== 'AR' && (this.fuelOf(b.p) < 0.74 || this.viene(b.p) < -0.8)).map((b) => ({ b, gana: this.relevoDe(b, bench, used)?.gana ?? 0 })).filter((q) => q.gana > 0).sort((a, b) => front(b.b) - front(a.b) || b.gana - a.gana || a.b.i - b.b.i);
        for (const { b } of l) {
            if (out.length >= Math.min(max, this.subsLeft(t))) break;
            const q = this.relevoDe(b, bench, used); if (q) { used.add(q.k); out.push({ slot: b.slot, bench: S + q.k }); }
        }
        return out;
    }
    /** La pelota está quieta y nadie espera nada: se puede cambiar sin cortar una jugada. */
    get stopped() { return this.phase === 'dead' || this.phase === 'touch' || this.phase === 'restart' || this.phase === 'break'; }
    slots(t: Side): Slot[] { return slotsOf(this.sport, this.teams[t].tactics.formation); }

    /** Los que se lastimaron en este partido, por id. */
    readonly injured = new Set<string>();
    /** La última tarjeta de cada uno en este partido, por id. */
    readonly cards = new Map<string, Card>();
    /** Fechas de suspensión que deja este partido, por id. Solo las rojas. */
    readonly bans = new Map<string, number>();
    /** En rugby el que sale no vuelve. En hockey los cambios son libres. */
    private readonly gone = new Set<string>();
    canEnter(p: Player) { return !p.inj && !this.injured.has(p.id) && !this.gone.has(p.id); }
    /** El que cumple una sanción no se puede cambiar: el que entra la heredaría y él podría volver por otro. */
    serving(t: Side, slot: number) { return (this.bodies.find((q) => q.team === t && q.slot === slot)?.out ?? 0) > 0; }
    /** Cambio: entra el del banco `bench` por el del puesto `slot`. */
    substitute(t: Side, slot: number, bench: number): boolean {
        const max = this.sport === 'rugby' ? (this.bodies.length < 20 ? 5 : 8) : 99;
        const pl = this.teams[t].players;
        if (this.subs[t] >= max || !pl[bench] || !this.canEnter(pl[bench]) || this.serving(t, slot)) return false;
        if (this.sport === 'rugby') this.gone.add(pl[slot].id);
        if (this.dio?.de.id === pl[slot].id) this.dio = null;
        // El que entra viste su número de suplente; si ya había jugado, el que tenía.
        for (const [q, n] of [[pl[slot], slot + 1], [pl[bench], bench + 1]] as const) if (!this.dorsales.has(`${t}${q.id}`)) this.dorsales.set(`${t}${q.id}`, n);
        [pl[slot], pl[bench]] = [pl[bench], pl[slot]];
        const b = this.bodies.find((q) => q.team === t && q.slot === slot)!;
        b.p = pl[slot];
        this.dress(b);
        this.subs[t]++;
        return true;
    }

    /** Dos de los que están en la cancha se cambian el puesto. No gasta un cambio, y cada uno se queda con su número y con su aire. */
    swap(t: Side, a: number, b: number): boolean {
        const pl = this.teams[t].players, at = (slot: number) => this.bodies.find((q) => q.team === t && q.slot === slot), x = at(a), y = at(b);
        if (!x || !y || x === y || this.serving(t, a) || this.serving(t, b) || x.pos === 'AR' || y.pos === 'AR') return false;
        for (const [p, n] of [[pl[a], a + 1], [pl[b], b + 1]] as const) if (!this.dorsales.has(`${t}${p.id}`)) this.dorsales.set(`${t}${p.id}`, n);
        [pl[a], pl[b]] = [pl[b], pl[a]]; const sx = x.st, sy = y.st;
        x.p = pl[a]; y.p = pl[b]; this.dress(x); this.dress(y); x.st = Math.min(x.cap, sy); y.st = Math.min(y.cap, sx);
        return true;
    }

    /** El número de la espalda: el del lugar que tenía al empezar. El que entra trae el suyo, no el del que sale. */
    dorsal(b: Body): number { return this.dorsales.get(`${b.team}${b.p.id}`) ?? b.slot + 1; }
    private readonly dorsales = new Map<string, number>();
    /** El número de camiseta de uno del plantel, si jugó o jugó otro por él. */
    numeroDe(t: Side, p: Player): number | undefined { return this.dorsales.get(`${t}${p.id}`); }
    /** Hacia dónde ataca cada equipo: +1 o -1 en x. */
    att(t: Side): 1 | -1 { return ((t === 0) !== this.flip ? 1 : -1); }
    private role = ''; private old = { a: false, b: false, c: false, d: false };
    /** Un botón apretado para defender no puede pasar ni patear al recuperar la pelota: hay que soltarlo primero. */
    protected fresh(inp: Input, role: string): Input {
        if (this.human < 0) return inp;
        const out = { ...inp };
        for (const k of ['a', 'b', 'c', 'd', 'e'] as const) {
            const now = inp[k]; if (!now) continue;
            if (this.role && role !== this.role && now.down && !now.hit) this.old[k] = true;
            if (!this.old[k]) continue;
            if (now.hit) { this.old[k] = false; continue; }
            out[k] = { down: false, hit: false, up: false, held: 0 };
            if (!inp[k].down) this.old[k] = false;
        }
        this.role = role;
        return out;
    }
    say(text: string, sub?: string, tone: Tone = 'info') { this.notice = { text, sub, tone, id: ++this.noticeId }; }
    toneFor(t: Side): Tone { const yo = this.opt.mio?.team ?? (this.human < 0 ? this.opt.coach ?? -1 : this.human); return yo === -1 ? 'info' : t === yo ? 'good' : 'bad'; }
    play(s: Sfx) { this.sfx.push(s); }
    /** Lo último que se cobró, y a favor de quién: con eso hace la seña el árbitro. */
    cobro: { id: number; que: Seña; team: Side } = { id: 0, que: 'lado', team: 0 };
    protected cobra(que: Seña, team: Side) { this.cobro = { id: this.cobro.id + 1, que, team }; }
    private costumbres: Partial<Record<Habito, string[]>> = {};
    private avisadas = new Set<Habito>();
    /** Cuánto le espera el rival a la persona esta elección, de 0 a 3 según la dificultad. No la anota. */
    protected leido(h: Habito, cual: string): number { return this.human < 0 || this.opt.practice || this.opt.start ? 0 : espera(this.costumbres[h] ?? [], cual) * Math.min(1.3, this.cpu.brain); }
    /** La persona eligió esto: devuelve cuánto se lo esperaban, y lo anota para la próxima. */
    protected mostro(h: Habito, cual: string): number {
        const l = this.costumbres[h] ?? [], q = this.leido(h, cual); this.costumbres[h] = anotada(l, cual);
        if (q > 0 && espera(l, cual) >= 2 && !this.avisadas.has(h)) { this.avisadas.add(h); this.say('Ya te leyeron', AVISO[h], 'info'); }
        return q;
    }
    /** El festejo de un try o un gol: quién lo hizo, los que van a abrazarlo y para qué lado mira la cámara. */
    fiesta: { i: number; mates: number[]; dx: number } | null = null;
    /** Cuánto dura: lo que hace falta para que se levante, lleguen los compañeros y se lea el cartel. */
    static readonly FIESTA = 4.4;
    /** Arranca el festejo, con el juego ya parado. Perdiendo por mucho no hay abrazos: se levanta y vuelve. */
    protected festejar(c: Body, dx: number, lejos: number) {
        const down = this.score[c.team ? 0 : 1] - this.score[c.team] > lejos;
        const mates = down ? [] : this.squad(c.team).filter((b) => b !== c && b.out <= 0 && b.pos !== 'AR').map((b) => ({ b, d: Math.hypot(b.x - c.x, b.z - c.z) })).filter((q) => q.d < 30).sort((a, b) => a.d - b.d || a.b.i - b.b.i).slice(0, 5).map((q) => q.b.i);
        this.fiesta = { i: c.i, mates, dx }; this.cam = 'joy'; this.camAt = { x: c.x, z: c.z, dx, dz: 0 };
    }
    /** El que lo hizo se levanta y mira a la cámara, que lo espera del lado del fondo; los compañeros llegan desde la cancha y lo rodean por atrás, así no lo tapan. Los rivales se van. */
    protected stepFiesta() {
        const f = this.fiesta; if (!f) return;
        const c = this.bodies[f.i], free = c.lock <= 0, at = this.camAt!;
        if (free) {
            if (c.anim !== 'joy') this.pose(c, 'joy');
            // Con compañeros cerca se queda donde está y lo van a buscar; solo, vuelve caminando.
            if (f.mates.length) { c.tx = c.x; c.tz = c.z; } else { c.tx = at.x - f.dx * 9; c.tz = at.z * 0.98; }
            this.seek(c, 0.45);
        }
        f.mates.forEach((i, k) => {
            const b = this.bodies[i]; if (b.lock > 0) return;
            const a = [2.1, -2.1, 2.8, -2.75, 1.65][k] * (f.dx > 0 ? 1 : -1) + (f.dx > 0 ? 0 : Math.PI), r = free ? 0.95 : 2.4;
            if (b.anim !== 'joy') this.pose(b, 'joy');
            b.tx = c.x + Math.cos(a) * r; b.tz = c.z + Math.sin(a) * r; this.seek(b, 0.8);
        });
        for (const b of this.squad(other(c.team))) if (b.lock <= 0 && b.out <= 0 && b.pos !== 'AR' && Math.hypot(b.x - c.x, b.z - c.z) < 7) { b.tx = b.x - f.dx * 3; b.tz = b.z + Math.sign(b.z - c.z || 1) * 5; this.seek(b, 0.45); }
        // Los demás festejan desde donde están.
        for (const b of this.squad(c.team)) if (b !== c && b.lock <= 0 && b.out <= 0 && !f.mates.includes(b.i)) { b.tx = b.x; b.tz = b.z; this.seek(b, 0.3); }
    }
    go(phase: string) { this.fiesta = null; this.phase = phase; this.pt = 0; this.choices = null; this.meter = null; this.mark = null; }
    /** Quién pasa en un mata-mata que terminó empatado. */
    tiebreak: Side | -1 = -1;
    abstract get minute(): number;
    abstract step(input: Input): void;
    /** Vuelve del entretiempo (o del corte entre cuartos). */
    abstract resume(): void;
    /** Elección hecha en pantalla. */
    abstract choose(id: string): void;
    winner(): Side | -1 { const d = this.score[0] - this.score[1]; return d > 0 ? 0 : d < 0 ? 1 : this.tiebreak; }

    on(b: Body) { return b.out <= 0; }
    squad(t: Side) { return this.bodies.filter((b) => b.team === t && b.out <= 0); }
    at(t: Side, slot: number): Body {
        const b = this.bodies[(t === 0 ? 0 : this.bodies.length / 2) + slot];
        return b.out <= 0 ? b : this.squad(t).find((q) => q.pos !== 'AR')!;
    }
    nearest(t: Side, x: number, z: number, ok: (b: Body) => boolean = () => true): Body | null {
        let best: Body | null = null, d = 1e9;
        for (const b of this.bodies) {
            if (b.team !== t || b.out > 0 || !ok(b)) continue;
            const q = Math.hypot(b.x - x, b.z - z);
            if (q < d) { d = q; best = b; }
        }
        return best;
    }
    pressure(t: Side, x: number, z: number): number {
        const n = this.nearest(t === 0 ? 1 : 0, x, z, (b) => b.lock <= 0);
        return n ? Math.hypot(n.x - x, n.z - z) : 99;
    }
    /** Cuánto da la máquina en esta dificultad, ya acomodada a cómo va el partido. */
    get cpu() { return this.eased ?? CPU[this.kind][this.opt.difficulty]; }
    protected get kind(): Pace { return this.sport; }
    /** Hacia dónde se corrió la máquina: -1 afloja, 1 aprieta. */
    tilt = 0; private eased: { speed: number; tackle: number; brain: number } | null = null;
    /** Una tabla por dificultad, leída donde está la máquina ahora. */
    protected by(table: Record<Difficulty, number>) { return between(table, this.opt.difficulty, this.tilt); }
    /** Se corre de a poco, medio minuto de punta a punta: nadie tiene que notar un salto. */
    private weigh() {
        if (this.opt.adapt === undefined || this.human < 0 || this.opt.practice || this.opt.start) { this.tilt = 0; this.eased = null; return; }
        const to = goalOf(this.kind, this.score[this.human as Side] - this.score[other(this.human as Side)], this.opt.adapt), was = this.tilt;
        this.tilt += clamp(to - was, -DT / 15, DT / 15); if (this.tilt === was && this.eased) return;
        const T = CPU[this.kind], q = (k: 'speed' | 'tackle' | 'brain') => this.by({ facil: T.facil[k], aficionado: T.aficionado[k], casual: T.casual[k], normal: T.normal[k], dificil: T.dificil[k], leyenda: T.leyenda[k], extremo: T.extremo[k] });
        this.eased = { speed: q('speed'), tackle: q('tackle'), brain: q('brain') };
    }
    topSpeed(b: Body): number {
        const cpu = this.human !== -1 && b.team !== this.human ? this.cpu.speed : 1;
        return (5.7 + b.vel * 3.3) * (0.82 + 0.18 * b.st) * cpu;
    }
    pose(b: Body, a: Anim, lock = 0) { b.anim = a; b.at = 0; b.tie = -1; b.how = 0; if (lock) b.lock = Math.max(b.lock, lock); }

    /**
     * A qué ritmo va: nadie corre a fondo los ochenta minutos. Cerca de la pelota se corre, lejos se trota o se camina,
     * y se pica solo si quedó muy lejos de su lugar. Con `frac` 1 va a la pelota y no se guarda nada.
     */
    protected pace(b: Body, d: number, frac: number): number {
        const top = this.topSpeed(b) * frac;
        if (frac >= 1 || b.pos === 'AR') return top;
        // Con la pelota quieta en el piso todos se acomodan al paso o al trote.
        const near = clamp((15 - Math.hypot(b.x - this.ball.x, b.z - this.ball.z)) / 9, 0, 1) * (this.phase === 'play' ? 1 : 0.5), late = clamp((d - 2.5) / 11, 0, 1);
        return Math.min(top, 1.7 + (top - 1.7) * Math.max(near * (0.35 + late * 1.3), late));
    }
    /** Mueve un cuerpo hacia su destino con aceleración; frena al llegar. */
    protected seek(b: Body, frac = b.run) {
        const dx = b.tx - b.x, dz = b.tz - b.z, d = Math.hypot(dx, dz);
        // El que ya está parado no sale por un ajuste de medio metro: espera a que valga la pena. Lejos de la pelota, más todavía. La arquera sí: medio metro es el gol.
        const sp = Math.hypot(b.vx, b.vz), mine = b.i === this.ctl || b.i === this.ball.holder, least = this.spring(b);
        const idle = b.anim === 'move' && !mine && sp < 0.6 && d < (b.pos === 'AR' ? 0.12 : 0.9 + clamp((Math.hypot(b.x - this.ball.x, b.z - this.ball.z) - 8) / 12, 0, 1) * 1.5);
        const calm = mine ? 0 : this.calm(b), v = idle ? 0 : Math.min(this.pace(b, d, frac), d * 2.4, Math.sqrt((11 - calm * 5) * d));
        // Nadie sale disparado: el primer paso es corto, y cuanto más rápido va, menos le queda para acelerar. Frenar cuesta menos.
        const up = v > sp ? (4.6 + Math.min(sp, 1.6) * 1.9) * (1 - clamp((sp - 4) / 10, 0, 0.45)) : 8.5;
        const wx = d > 0.05 ? (dx / d) * v : 0, wz = d > 0.05 ? (dz / d) * v : 0, acc = mine ? 13 : Math.max(least, frac >= 1 ? 8.5 : 0, up);
        // Con calma, la fuerza va con lo que hay que corregir: lo poco se corrige de a poco, lo mucho sigue siendo un pique.
        this.push(b, wx, wz, calm ? Math.min(acc, acc + (0.7 + Math.hypot(wx - b.vx, wz - b.vz) * 3 - acc) * calm) : acc);
    }
    /** Cuánta calma tiene para acomodarse, de 0 a 1: 0 corrige siempre con todo. Lo decide cada deporte. */
    protected calm(b: Body): number { return b ? 0 : 0; }
    /** Hasta qué distancia se hacen lugar dos que corren sueltos; 0, solo se empujan si se pisan. */
    protected elbow(a: Body, b: Body): number { return a && b ? 0 : 0; }
    /** Cuánto le pide el stick en contra de lo que trae: 0 sigue derecho, 1 quiere volver a toda carrera. A más velocidad, más cuesta. */
    protected swerve(b: Body, mx: number, mz: number) { const v = Math.hypot(b.vx, b.vz), m = Math.hypot(mx, mz); return m < 0.1 ? 0 : clamp((0.7 - (b.vx * mx + b.vz * mz) / ((v || 1) * m)) / 1.4, 0, 1) * clamp((v - 4) / 4, 0, 1); }
    protected push(b: Body, wx: number, wz: number, acc = 13) {
        const ax = wx - b.vx, az = wz - b.vz, a = Math.hypot(ax, az), m = acc * DT;
        const k = a > m ? m / a : 1;
        b.vx += ax * k; b.vz += az * k;
    }
    /** Integra cuerpos, animaciones y resistencia. `box` limita dónde pueden pisar. */
    protected integrate(bx: number, bz: number) {
        for (const b of this.bodies) {
            b.at += DT;
            if (b.at > (SPAN[b.anim] ?? 99)) this.pose(b, 'move');
            if (b.out > 0) { b.x = 0; b.z = bz + 1.5 + b.slot * 0.01; b.vx = b.vz = 0; continue; }
            if (b.lock > 0) {
                b.lock -= DT;
                const down = b.anim === 'fall' || b.anim === 'dive', dives = b.anim === 'dive' && b.how === APOYA && b.tie < 0, k = down && (b.tie >= 0 || b.anim === 'fall' || dives) ? (b.at < SLIDE.t ? SLIDE.air : SLIDE.land) : 0.93; b.vx *= k; b.vz *= k;
                // La pelota va con él, abajo del pecho.
                if (dives && this.ball.holder < 0) { const c = Math.cos(b.dir), s = Math.sin(b.dir); this.ball.x = b.x + c * 0.5 - s * 0.24; this.ball.z = b.z + s * 0.5 + c * 0.24; }
                if (b.lock <= 0) { if (down || b.anim === 'save' || b.anim === 'up') this.pose(b, 'move'); }
                else if (down && b.lock <= UP[b.anim as 'dive' | 'fall']) { const { how, side } = b; this.pose(b, 'up'); b.how = how; b.side = side; }
            }
            if (b.cd > 0) b.cd -= DT;
            b.x = clamp(b.x + b.vx * DT, -bx, bx);
            b.z = clamp(b.z + b.vz * DT, -bz, bz);
            const sp = Math.hypot(b.vx, b.vz);
            // Una vuelta de la fase son dos pasos: cuanto más rápido corre, más larga la zancada.
            b.phase += (sp * DT * Math.PI * 2) / clamp(1.3 + sp * 0.42, 1.5, 4.2);
            if (b.lock <= 0 && b.anim !== 'bind') this.gaze(b, sp);
            const hard = sp / 9;
            b.st = clamp(b.st + (hard > 0.72 ? -(0.03 - b.res * 0.018) : 0.018 + b.res * 0.012) * DT, 0.15, b.cap);
        }
        // Que no se pisen: los cuerpos se empujan apenas.
        const L = this.bodies;
        for (let i = 0; i < L.length; i++) {
            const a = L[i];
            if (a.out > 0 || a.anim === 'bind' || a.anim === 'fall') continue;
            for (let j = i + 1; j < L.length; j++) {
                const b = L[j];
                if (b.out > 0 || b.anim === 'bind' || b.anim === 'fall') continue;
                const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz;
                if (d2 < 1.7 && d2 > 1e-6) {
                    const R = this.elbow(a, b), d = Math.sqrt(d2);
                    if (d < R) {
                        // Entre compañeros se abren un poco, corriendo y no resbalando. Al que lleva la pelota, o al que manejás vos, no lo corre nadie.
                        const p = Math.min(9, (R - d) * 22) * DT, fa = a.i === this.ball.holder || a.i === this.ctl ? 0 : p / d, fb = b.i === this.ball.holder || b.i === this.ctl ? 0 : p / d;
                        a.vx -= dx * fa; a.vz -= dz * fa; b.vx += dx * fb; b.vz += dz * fb;
                    }
                }
                if (d2 > 0.42 || d2 < 1e-6) continue;
                const d = Math.sqrt(d2), p = Math.min(0.014, (0.65 - d) * 0.14);
                a.x -= (dx / d) * p; a.z -= (dz / d) * p; b.x += (dx / d) * p; b.z += (dz / d) * p;
            }
        }
        this.corrida();
        this.blow.t += DT;
        if (this.shake > 0) this.shake = Math.max(0, this.shake - DT * 2);
    }
    /** Con cuánto arranca como mínimo el que ya está en puntas de pie, esperando para salir. */
    protected spring(b: Body): number { return b.anim === 'ready' ? 8.5 : 0; }
    /** Cuándo se juega mirando la pelota: con todo en movimiento. En un saque o a los palos cada uno está ubicado a mano. */
    protected get watching() { return this.phase === 'play' || this.phase === 'ruck' || this.phase === 'base' || this.phase === 'maul' || this.phase === 'scrum' || this.phase === 'dead'; }
    /**
     * Para dónde mira. Corriendo, hacia donde va. Despacio nadie le da la espalda a la jugada: retrocede de frente y se
     * acomoda de costado, y recién se da vuelta si tiene que correr de verdad.
     */
    private gaze(b: Body, sp: number) {
        const go = sp > 0.6 ? Math.atan2(b.vz, b.vx) : b.dir, off = (a: number, c: number) => Math.abs(Math.atan2(Math.sin(a - c), Math.cos(a - c))), dx = this.ball.x - b.x, dz = this.ball.z - b.z;
        let to = go, k = 9, max = b.i === this.ctl ? 10 : 7.5 - Math.min(2.5, sp * 0.35);
        if (b.anim === 'move' && b.i !== this.ball.holder && b.i !== this.ctl && this.watching && dx * dx + dz * dz > 1) {
            const ball = Math.atan2(dz, dx), a = off(go, ball), far = Math.hypot(b.tx - b.x, b.tz - b.z) > 8 ? 0.55 : 1;
            b.watch = sp < (a > 2 ? 3.4 : a > 0.9 ? 2.6 : 1.6) * far + (b.watch ? 1.4 : 0);
            // Al trote y más o menos para el lado de la pelota no hace falta girar todo: alcanza con abrir el cuerpo.
            if (b.watch) { to = ball; k = 5; max = 4.2; } else if (a > 0.5 && a < 1.9 && sp < 5) to = turn(go, ball, 0.35 * (1 - (sp - 1.6) / 3.4));
        } else if (this.fiesta && b.anim === 'joy' && sp <= 1.2) {
            // Festejando, los que llegaron lo miran a él, y él a la cámara.
            const c = this.bodies[this.fiesta.i]; b.watch = false; k = 6; to = b === c ? (this.fiesta.dx > 0 ? 0 : Math.PI) : Math.atan2(c.z - b.z, c.x - b.x);
        } else { b.watch = false; if (sp <= 0.6) return; }
        b.dir = turn(b.dir, to, Math.min(off(to, b.dir) * k, max) * DT);
    }
    faceBall(b: Body) { if (Math.hypot(b.vx, b.vz) < 0.8) b.dir = turn(b.dir, Math.atan2(this.ball.z - b.z, this.ball.x - b.x), 6 * DT); }
    /** Tarjetas: corre el tiempo de los que están afuera. */
    protected benchTime(game: number) { for (const b of this.bodies) if (b.out > 0 && b.out < 1e8) { b.out -= game; if (b.out <= 0) { b.out = 0; b.x = 0; } } }
    /** Los cambios de la máquina: en el segundo tiempo salen los que menos están dando. */
    protected cpuSubs(n: number) {
        const S = this.bodies.length / 2;
        for (const t of [0, 1] as Side[]) {
            if ((t === this.human && !this.opt.mio) || t === this.opt.coach) continue;
            const no = new Set<number>(), bench = () => this.teams[t].players.slice(S), l = this.squad(t).filter((b) => b.p.id !== this.opt.mio?.id && b.pos !== 'AR').map((b) => ({ b, gana: this.relevoDe(b, bench(), no)?.gana ?? 0 })).filter((q) => q.gana > 0).sort((a, b) => b.gana - a.gana || a.b.i - b.b.i);
            let done = 0;
            for (const { b } of l) {
                if (done >= n) break;
                const q = this.relevoDe(b, bench(), no); if (q && this.substitute(t, b.slot, S + q.k)) done++;
            }
        }
    }
    /** Datos para la planilla. */
    credit(t: Side, b: Body, kind: string, points: number) {
        this.score[t] += points;
        this.scores.push({ team: t, kind, who: nameOf(b.p), pid: b.p.id, minute: Math.max(1, Math.ceil(this.minute)), points });
    }
}

export function turn(a: number, to: number, max: number): number {
    let d = (to - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return a + clamp(d, -max, max);
}
export const other = (t: Side): Side => (t === 0 ? 1 : 0);
/** Reparte cuerpos en lugares cruzando lo menos posible: ambos ordenados por z. */
export function assignByZ(bodies: Body[], spots: { x: number; z: number }[], keep = 0) {
    // `keep`: cuántos metros pesa el lado al que cada uno ya iba. Sin eso, dos que corren parejos se cambian el lugar en cada cuadro.
    const key = keep ? new Map(bodies.map((b) => [b, b.z + clamp(b.tz - b.z, -keep, keep)])) : null;
    const B = bodies.slice().sort((a, b) => (key ? key.get(a)! - key.get(b)! : a.z - b.z) || a.i - b.i);
    const S = spots.slice().sort((a, b) => a.z - b.z);
    B.forEach((b, i) => { const s = S[Math.min(i, S.length - 1)]; b.tx = s.x; b.tz = s.z; });
}
