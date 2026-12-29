/* Los gestos de a uno: se sirve siempre la misma situación y se mira si salió. Cuando no sale, dice qué faltó. Sin reloj y sin pantalla. */
import { DT, type Body, type Match, type Side } from './core.ts';
import { L, W } from './rugby.ts';
import type { Sport } from '../data/model.ts';

export type GestoId = 'pase' | 'largo' | 'finta' | 'choque' | 'rastron' | 'aire' | 'tackle' | 'pesca' | 'alto' | 'tiro' | 'arrastrada';
export interface Gesto { id: GestoId; title: string; /** `{x}` es el botón, que cambia según con qué se juega. */ text: string; /** Con el dedo, con teclado y con joystick. */ x: [touch: string, keys: string, pad: string]; /** Con joystick, cuando el gesto va en el stick derecho. */ pad?: string }
/** Cuántas veces tiene que salir. */
export const VECES = 3;
export const GESTOS: Record<Sport, Gesto[]> = {
    rugby: [
        { id: 'pase', title: 'Pase', text: 'Tocá {x}. Va siempre para atrás.', x: ['una flecha', 'Q / E', 'LB / RB'] },
        { id: 'largo', title: 'Pase largo', text: 'Mantené {x} un instante y soltá.', x: ['una flecha', 'Q / E', 'LB / RB'] },
        { id: 'finta', title: 'Finta', text: 'Corré hacia la marca. Cuando la tengas cerca, movete a un costado y tocá {x}.', x: ['Finta', 'L', 'RS'], pad: 'Corré hacia la marca. Cuando la tengas cerca, mové el stick derecho a un costado.' },
        { id: 'choque', title: 'Choque', text: 'Corré a fondo y derecho. Con la marca encima, tocá {x}.', x: ['Choque', 'O', 'RS'], pad: 'Corré a fondo y derecho. Con la marca encima, mové el stick derecho hacia adelante.' },
        { id: 'rastron', title: 'Rastrón', text: 'Un toque corto de {x}: sale por el piso.', x: ['Patear', 'K', 'Y'] },
        { id: 'aire', title: 'Patada al aire', text: 'Mantené {x}, apuntá y soltá. Que caiga adentro.', x: ['Patear', 'K', 'A'] },
        { id: 'tackle', title: 'Tackle', text: 'Andá a buscarlo de frente y tocá {x} cuando lo tengas a mano.', x: ['Tackle', 'K', 'A'] },
        { id: 'pesca', title: 'Pescar', text: 'Esperá a que la marca llegue al verde y tocá {x}.', x: ['Pescar', 'K', 'R3'] },
    ],
    hockey: [
        { id: 'pase', title: 'Pase', text: 'Apuntá a una compañera y tocá {x}.', x: ['Pase', 'J', 'A'] },
        { id: 'alto', title: 'Pase alto', text: 'Apuntá a una que esté lejos, mantené {x} y soltá.', x: ['Pase', 'J', 'A'] },
        { id: 'finta', title: 'Regate', text: 'Andá hacia la marca. Cuando la tengas cerca, movete a un costado y tocá {x}.', x: ['Regate', 'L', 'Y'] },
        { id: 'tiro', title: 'Tiro', text: 'Entrá al área, mantené {x} y soltá en el verde.', x: ['Tirar', 'K', 'X'] },
        { id: 'arrastrada', title: 'Arrastrada', text: 'Entrá al área, mantené {x} y soltá en el verde.', x: ['Arrastrada', 'I', 'B'] },
        { id: 'tackle', title: 'Quite', text: 'Ponete en su camino y tocá {x} cuando la tengas a mano.', x: ['Quite', 'K', 'X'] },
    ],
};
/** Lo que se le dice cuando no salió. */
export const FALLOS = {
    corto: 'Fue corto: mantené un poco más', caida: 'Se cayó. Va de nuevo', lejos: 'Muy lejos: esperá a tenerla cerca', agarro: 'Te agarró igual. Probá más encima', nada: 'Te agarró antes de hacerlo', suave: 'Te faltó envión: llegá a fondo',
    subio: 'Fue al aire: un toque más corto', bajo: 'Fue rastrón: mantené un poco más', afuera: 'Se fue afuera: apuntá más adentro', escapo: 'Se te escapó. Cerrale el camino', temprano: 'Muy temprano: esperá el verde', tarde: 'Muy tarde: apenas entra en el verde',
    pasiva: 'Salió sin que la pescaras', otro: 'Salió otro gesto', area: 'Fue de afuera del área', corte: 'Se cortó. Va de nuevo',
} as const;
type Fallo = keyof typeof FALLOS;

/** Lo que hace falta mirar adentro del partido. */
type Dentro = Match & { poss: Side; lesson(k: string): void; give(b: Body): void; servirRuck?(): void; cooling: boolean; pass: { to: number; from?: number } | null; kick?: { grub?: boolean; lx: number; lz: number; kind: string } | null; air: unknown; ruck?: { open: number; shut: number; fished: boolean } | null };
/** De cuántos metros para arriba el pase ya es largo. */
const LARGO = 8.5;
const QUIETO = 999;

/** Un gesto que se repite hasta que sale `VECES` veces. */
export class Practica {
    readonly id: GestoId; private m: Dentro; private yo: Side; hechas = 0; /** Cómo salió el último: '' mientras se está intentando. */ last: '' | 'bien' | Fallo = '';
    private espera = 0; private t = 0; private de = -1; private x0 = 0; private z0 = 0; private marca: Body | null = null; private hizo: '' | 'step' | 'charge' | 'dribble' = ''; private cerca = 9; private vel = 0; private mio = 0; private suyo = 0; private ruck: Dentro['ruck'] = null; private pt = 0;
    constructor(m: Match, id: GestoId) { this.m = m as Dentro; this.id = id; this.yo = (m.human < 0 ? 0 : m.human) as Side; this.sirve(); }
    get listo() { return this.hechas >= VECES && this.espera <= 0; }
    private at() { return this.m.att(this.yo); }
    /** Deja servida la situación: solo juegan los que hacen falta. */
    private sirve() {
        const { m, id, yo } = this, at = this.at(), rugby = m.sport === 'rugby';
        this.last = ''; this.t = 0; this.de = -1; this.hizo = ''; this.cerca = 9; this.marca = null; this.ruck = null; this.pt = 0;
        if (id === 'pesca') m.servirRuck!(); else m.lesson(id === 'tackle' ? 'defensa' : id === 'finta' || id === 'choque' ? 'finta' : id === 'rastron' || id === 'aire' ? 'patada' : id === 'tiro' || id === 'arrastrada' ? 'tanto' : 'pase');
        let c = m.bodies[m.ball.holder]; const u = m.bodies[Math.max(0, m.ctl)], campo = m.bodies.filter((b) => b.pos !== 'AR');
        if (id === 'finta' || id === 'choque') {
            // Un defensor solo, de frente. Los demás miran desde lejos.
            // Para el choque la lleva el más fuerte y lo espera uno liviano: lo que se practica es el momento, no el físico.
            const rivales = campo.filter((b) => b.team !== yo), peso = (b: Body) => (id === 'choque' ? b.fue * 0.65 + b.def * 0.35 : b.def), d = rivales.slice().sort((a, b) => peso(a) - peso(b) || a.i - b.i)[0];
            if (id === 'choque') { const f = campo.filter((b) => b.team === yo).sort((a, b) => b.fue + b.vel * 0.4 - a.fue - a.vel * 0.4 || a.i - b.i)[0], { x, z } = c; if (f !== c) { c.x = c.tx = x - at * 12; c.z = c.tz = z + 8; f.x = f.tx = x; f.z = f.tz = z; c = f; m.ball.x = x; m.ball.z = z; m.give(f); m.ctl = f.i; } }
            rivales.forEach((b, i) => { if (b !== d) { b.lock = QUIETO; b.x = c.x + at * 38; b.z = (i / rivales.length - 0.5) * W * 1.7; } });
            d.x = d.tx = c.x + at * 11; d.z = d.tz = c.z; d.lock = 0; this.marca = d;
        }
        if (id === 'alto') campo.filter((b) => b.team === yo && b !== c).slice(0, 2).forEach((b, i) => { b.x = b.tx = c.x + at * 19; b.z = b.tz = i ? 8 : -8; }); // por arriba se juega a una que esté lejos
        if (id === 'alto' || id === 'pase') for (const b of campo) if (b.team !== yo) { b.lock = QUIETO; b.x = b.tx = at * (L - 8); } // acá se practica el pase, sin nadie que lo corte
        if (id === 'tackle' && rugby) { for (const b of campo) if (b !== c && b !== u) b.lock = QUIETO; u.x = c.x + m.att(c.team) * 10; u.z = c.z + 1.5; this.marca = c; } else if (id === 'tackle') this.marca = c;
        this.mio = m.stats[yo].a; this.suyo = m.stats[yo ? 0 : 1].a;
    }
    private fin(r: 'bien' | Fallo) { if (this.last) return; this.last = r; this.espera = r === 'bien' ? 1 : 1.7; if (r === 'bien') this.hechas++; }
    /** Se llama después de cada paso del partido. Devuelve cómo salió, una sola vez por intento. */
    step(): 'bien' | Fallo | null {
        const m = this.m;
        if (this.last) { if ((this.espera -= DT) <= 0 && this.hechas < VECES) this.sirve(); return null; }
        this.t += DT; this.mira(); if (!this.last && (['dead', 'penalty', 'scrum', 'line', 'end'].includes(m.phase) || this.t > 25)) this.fin(m.notice?.text === 'Knock-on' ? 'caida' : 'corte');
        return this.last || null;
    }
    private mira() {
        const { m, id, yo } = this, at = this.at(), rugby = m.sport === 'rugby', h = m.ball.holder, c = h >= 0 ? m.bodies[h] : null, mia = !!c && c.team === yo;
        if (id === 'pase' || id === 'largo' || id === 'alto') {
            if (this.de < 0) {
                // El que va por arriba vale cuando sale: después hay que ir a buscarlo, y eso ya es otra cosa.
                if (id === 'alto') { if (m.air) { this.fin('bien'); return; } if (!c && (m.pass || Math.hypot(m.ball.vx, m.ball.vz) > 5)) { this.fin('corto'); return; } } else if (m.pass) { const b = m.ball; this.de = this.quien; this.x0 = b.x; this.z0 = b.z; }
                if (mia) this.quien = c!.i; else if (c) this.fin('caida');
                return;
            }
            if (!c) return;
            if (!mia) this.fin('caida'); else if (c.i !== this.de) this.fin(id === 'largo' && Math.hypot(c.x - this.x0, c.z - this.z0) < LARGO ? 'corto' : 'bien');
            return;
        }
        if (id === 'finta' || id === 'choque') {
            const d = this.marca!, u = c && mia ? c : m.bodies[Math.max(0, m.ctl)], gap = Math.hypot(d.x - u.x, d.z - u.z);
            if (!this.hizo && mia && (c!.anim === 'step' || c!.anim === 'charge' || c!.anim === 'dribble')) { this.hizo = c!.anim; this.cerca = gap; this.vel = Math.hypot(c!.vx, c!.vz) / m.topSpeed(c!); }
            const otro = this.hizo && (id === 'choque') !== (this.hizo === 'charge');
            if (rugby ? m.stats[yo ? 0 : 1].a > this.suyo : c && !mia) { this.fin(!this.hizo ? 'nada' : otro ? 'otro' : this.cerca > 4.5 ? 'lejos' : id === 'choque' && this.vel < 0.7 ? 'suave' : 'agarro'); return; }
            if (mia && (c!.x - d.x) * at > 1.5) this.fin(!this.hizo ? 'corte' : otro ? 'otro' : this.cerca > 6 ? 'lejos' : 'bien');
            return;
        }
        if (id === 'rastron' || id === 'aire') {
            const k = m.kick; if (!k) return;
            if (id === 'rastron') this.fin(k.grub ? 'bien' : 'subio'); else this.fin(k.grub ? 'bajo' : Math.abs(k.lz) > W || k.lx * at > L ? 'afuera' : 'bien');
            return;
        }
        if (id === 'tackle') {
            if (rugby ? m.stats[yo].a > this.mio : mia) this.fin('bien'); else if (c && !mia && (c.x - m.bodies[Math.max(0, m.ctl)].x) * m.att(c.team) > 7) this.fin('escapo');
            return;
        }
        if (id === 'pesca') {
            const r = (this.ruck = m.ruck ?? this.ruck); if (!r) return;
            if (r.fished) this.fin(this.pt < r.open - DT ? 'temprano' : this.pt > r.shut + DT ? 'tarde' : 'bien'); else if (m.phase !== 'ruck') this.fin('pasiva');
            this.pt = m.pt; return;
        }
        // Tiro y arrastrada: vale con sacarla bien, haya entrado o no.
        if (m.stats[yo].a > this.mio) { const flick = m.bodies.some((b) => b.team === yo && b.anim === 'flick' && b.at < 0.2); this.fin(flick === (id === 'arrastrada') ? 'bien' : 'otro'); } else if (c && !mia) this.fin('caida'); else if (!c && !m.pass && Math.hypot(m.ball.vx, m.ball.vz) > 10) this.fin('area');
    }
    private quien = -1;
}
