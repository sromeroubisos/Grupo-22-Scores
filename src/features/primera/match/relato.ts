/**
 * El relator: una frase corta cuando pasa algo, y silencio el resto. Mira el partido y no lo toca, igual que el árbitro.
 * Las frases van en español con el nombre adentro: la pantalla las traduce al dibujarlas.
 */
import { nameOf, type Sport } from '../data/model.ts';
import type { Match, Side } from './core.ts';

const L = 50;
/** `{0}` es el jugador o el club, según el momento. Nunca dos iguales seguidas. */
export const FRASES = {
    try: ['La apoya {0} y es try', 'Llegó {0} al ingoal', '{0} no perdona en el ingoal', 'No lo para nadie: try de {0}'],
    doble: ['Otra vez {0}. Tremendo partido', '{0} y el ingoal se llevan bien'],
    gol: ['La mandó a guardar {0}', 'Define {0} y es gol', 'Apareció {0} donde había que estar'],
    empata: ['Lo empata {0}. Partido nuevo', 'Todo igual otra vez'],
    pasa: ['Pasa al frente {0}', 'Lo da vuelta {0}'],
    pie: ['Entre los palos. Suma {0}', 'Impecable el pie de {0}'],
    errada: ['Se le fue al costado', 'No entró. Se quedan sin sumar'],
    robo: ['Se la robaron en la cara', 'Cambia de manos la pelota', 'Qué recuperación'],
    quiebre: ['Se escapa {0}', 'Rompió la línea {0}', 'Encontró el hueco {0}'],
    golpe: ['Lo paró en seco', 'Se sintió hasta en la tribuna', 'Qué tackle'],
    tapada: ['Qué atajada', 'Mano salvadora de la arquera'],
    palo: ['La salvó el palo', 'Pidió permiso el palo'],
    corto: ['Córner corto: el momento más esperado', 'Se paran para el corto'],
    fases: ['Van y van. {0} no la suelta', 'Paciencia de {0}, fase tras fase'],
    encima: ['{0} golpea la puerta', 'A metros del ingoal'],
    expulsado: ['Se quedan con uno menos', 'A jugar con uno menos'],
    cierre: ['Queda poco y está abierto', 'Final para comerse las uñas'],
    cerca: ['Se juega la última'],
} as const;
export type Momento = keyof typeof FRASES;
export interface Linea { id: number; text: string }
/** Cada cuánto habla como mucho. Un tanto se cuenta siempre. */
const AIRE = 7;
/** Lo que cuenta un aviso del partido. */
const AVISOS: Record<string, Momento> = {
    'Pelota robada': 'robo', 'Line robado': 'robo', 'Scrum robado': 'robo', 'Intercepción': 'robo', Afuera: 'errada', Ataja: 'tapada', 'En el palo': 'palo', 'Córner corto': 'corto',
    'Tarjeta amarilla': 'expulsado', 'Tarjeta roja': 'expulsado', 'Última jugada': 'cerca',
};

export class Relator {
    linea: Linea | null = null;
    private n = 0; private t = 0; private last = -99; private tantos = 0; private aviso = 0; private quiebre = 0; private golpe = 0; private cerca = false; private encima = -99; private fase = 0;
    private dichas = new Map<Momento, number>();

    step(m: Match, dt: number) {
        this.t += dt; if (this.linea && this.t - this.last > 3.6) this.linea = null;
        const rugby = m.sport === 'rugby', x = m as unknown as { poss?: Side; phases?: number; done?: number; clock: number; stats: { b: number }[]; duel?: unknown; shootout?: unknown };
        if (m.scores.length !== this.tantos) { this.tantos = m.scores.length; this.tanto(m, m.sport); this.aviso = m.notice?.id ?? 0; return; }
        const n = m.notice; if (n && n.id !== this.aviso) { this.aviso = n.id; const k = AVISOS[n.text]; if (k && !(k === 'errada' && !rugby)) this.dice(k, '', k === 'corto' ? 3 : AIRE); }
        const q = rugby ? x.stats[0].b + x.stats[1].b : 0;
        if (q !== this.quiebre) { const had = this.quiebre; this.quiebre = q; const h = m.bodies[m.ball.holder]; if (q > had && h) this.dice('quiebre', nameOf(h.p)); }
        if (m.blow.id !== this.golpe) { this.golpe = m.blow.id; if (rugby && m.blow.v > 0.82) this.dice('golpe'); }
        const team = x.poss ?? 0, club = m.teams[team].name, f = x.phases ?? 0;
        if (rugby && f !== this.fase) { this.fase = f; if (f === 7) this.dice('fases', club); }
        if (rugby && m.phase === 'ruck' && L - m.ball.x * m.att(team) < 8 && this.t - this.encima > 45) { this.encima = this.t; this.dice('encima', club); }
        if (!this.cerca && !x.shootout && (x.done ?? x.clock / 3600) > 0.88 && Math.abs(m.score[0] - m.score[1]) <= (rugby ? 7 : 1)) { this.cerca = true; this.dice('cierre'); }
    }
    private tanto(m: Match, sport: Sport) {
        const s = m.scores.at(-1); if (!s) return;
        const me = m.score[s.team], him = m.score[s.team ? 0 : 1], was = me - s.points, club = m.teams[s.team].name, big = sport === 'hockey' || s.kind.startsWith('Try');
        if (me === him) return this.dice('empata', club, 0);
        if (was <= him && me > him && him > 0) return this.dice('pasa', club, 0);
        if (!big) return this.dice('pie', s.who, 0);
        const mine = m.scores.filter((q) => q.pid === s.pid && (sport === 'hockey' || q.kind.startsWith('Try'))).length;
        this.dice(mine > 1 ? 'doble' : sport === 'hockey' ? 'gol' : 'try', s.who, 0);
    }
    private dice(k: Momento, quien = '', aire = AIRE) {
        if (this.t - this.last < aire) return;
        const l = FRASES[k], had = this.dichas.get(k), i = had === undefined ? Math.floor(this.t) % l.length : (had + 1) % l.length;
        this.dichas.set(k, i); this.last = this.t; this.linea = { id: ++this.n, text: l[i].replace('{0}', quien) };
    }
}
