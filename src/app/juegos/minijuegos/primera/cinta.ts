import type { View } from '@/features/primera/render/figure';
import type { Frame } from '@/features/primera/render/scene';

/** Los cuadros que se guardan por segundo de juego. */
const POR_SEG = 30;
/** Lo que se puede volver a ver: treinta segundos de cancha, sin contar las pausas ni las repeticiones. */
const TOPE = POR_SEG * 30;
/** Con menos que esto no hay nada que volver a ver. */
const MINIMO = POR_SEG * 3;

/** La repetición que arranca sola después del try o del gol: cuánto muestra de antes y cuánto del festejo. */
export const SOLA = { antes: POR_SEG * 15, despues: POR_SEG * 1.5 };
/** Lo que vuelve atrás el botón. */
const ATRAS = POR_SEG * 3;
/** Desde dónde se puede volver a ver, en el orden en que las pasa el botón. */
export const VISTAS = [['tv', 'Transmisión'], ['cerca', 'De cerca'], ['hombro', 'Al hombro'], ['detras', 'Desde atrás'], ['frente', 'De frente'], ['baja', 'Al ras'], ['opuesta', 'Otra tribuna'], ['aerea', 'Desde arriba']] as const;
export type Vista = (typeof VISTAS)[number][0];

/** Los números de cada jugador que se guardan, en este orden. */
const NUMS = ['x', 'z', 'dir', 'vx', 'vz', 'at', 'phase', 'lift', 'side', 'tie', 'how', 'hug', 'fue', 'out'] as const;
/** Lo que no cambia en todo el partido: se guarda una sola vez por jugador. */
type Fijo = Omit<View, (typeof NUMS)[number] | 'anim' | 'juez' | 'tag'>;
/** Un cuadro guardado. `q`: por jugador, a cuál de los fijos corresponde, qué gesto hace y sus números. */
interface Poco { q: Float32Array; ball: Frame['ball']; n?: [number, number]; juez?: View }
const ANCHO = NUMS.length + 2;
/** El aspecto se arma de nuevo en cada cuadro para algunos jugadores: se mira lo que dice y no cuál es. */
const mismo = (a: View['look'], b: View['look']) => a.skin === b.skin && a.hair === b.hair && a.style === b.style && a.f === b.f;

/**
 * Los últimos cuadros del partido. Es un anillo: cuando se llena, el nuevo va en el lugar del más viejo y no se corre nada.
 * Van apretados en listas de números: enteros eran treinta mil objetos que el celular tenía que revisar cada vez que juntaba
 * la basura, y ahí se trababa. Se vuelven a armar recién cuando alguien pide verlos.
 */
export class Cinta {
    /** Cuántos cuadros entraron desde que empezó. */ van = 0;
    private l: Poco[] = []; private i = 0; private fijos: Fijo[] = []; private de = new Map<number, number>(); private gestos: View['anim'][] = [];
    /** El lugar de sus datos fijos. Un cambio usa el mismo cuerpo con otro nombre: ahí va uno nuevo. */
    private fijo(v: View): number {
        const had = this.de.get(v.i), f = had === undefined ? undefined : this.fijos[had];
        if (f && f.name === v.name && (f.look === v.look || mismo(f.look, v.look)) && f.slot === v.slot && f.num === v.num && f.dorsal === v.dorsal && f.team === v.team && f.gk === v.gk) return had!;
        const { i, team, slot, dorsal, num, look, name, gk } = v; this.de.set(i, this.fijos.length); return this.fijos.push({ i, team, slot, dorsal, num, look, name, gk }) - 1;
    }
    mete(f: Frame) {
        // Si el lugar que se pisa es del mismo tamaño, se usa ese.
        const lleno = this.l.length >= TOPE, viejo = lleno ? this.l[this.i].q : null, largo = f.views.length * ANCHO, q = viejo?.length === largo ? viejo : new Float32Array(largo);
        f.views.forEach((v, k) => {
            const o = k * ANCHO; let g = this.gestos.indexOf(v.anim); if (g < 0) g = this.gestos.push(v.anim) - 1;
            q[o] = this.fijo(v); q[o + 1] = g; for (let j = 0; j < NUMS.length; j++) q[o + 2 + j] = v[NUMS[j]];
        });
        const p: Poco = { q, ball: f.ball, n: f.n, juez: f.juez }; this.van++;
        if (lleno) { this.l[this.i] = p; this.i = (this.i + 1) % TOPE; } else this.l.push(p);
    }
    borra() { this.l = []; this.i = 0; this.fijos = []; this.de.clear(); }
    get alcanza() { return this.l.length >= MINIMO; }
    private arma({ q, ball, n, juez }: Poco, fijos = this.fijos): Frame {
        const views: View[] = [];
        for (let o = 0; o < q.length; o += ANCHO) { const v = { ...fijos[q[o]], anim: this.gestos[q[o + 1]] } as View; for (let j = 0; j < NUMS.length; j++) v[NUMS[j]] = q[o + 2 + j]; views.push(v); }
        return { views, ball, ...(n && { n }), ...(juez && { juez }) };
    }
    /** En orden, del más viejo al último. Con `largo`, solo esos, y sin los últimos `menos`. */
    todo(largo = TOPE, menos = 0): Frame[] { return this.tramo(largo, menos).map((p) => this.arma(p)); }
    private tramo(largo: number, menos: number): Poco[] { const l = [...this.l.slice(this.i), ...this.l.slice(0, this.i)], fin = l.length - menos; return l.slice(Math.max(0, fin - largo), fin); }
    /** Lo mismo que `todo`, guardado aparte: el partido sigue y esto no se pisa. Queda apretado y se arma recién al pedirlo. */
    copia(largo: number, menos = 0): () => Frame[] { const l = this.tramo(largo, menos).map((p) => ({ ...p, q: p.q.slice() })), fijos = this.fijos; return () => l.map((p) => this.arma(p, fijos)); }
}

/** Lo que se está volviendo a ver: lo mueven los controles y lo dibuja la pantalla del partido. */
export class Repe {
    /** Por qué cuadro va. */ t = 0; anda = true; lenta = false; vista: Vista = 'tv'; /** Tocaron algún control: ya no se cierra sola. */ tocada = false;
    /** Cambió algo de golpe: la cámara va directo a su lugar. */ salto = true;
    private avisa: (() => void) | null = null;
    readonly l: Frame[]; readonly fin: number;
    /** En qué cuadro se anotó, si es la que arranca sola: ese momento va más lento y al final vuelve al partido. */ readonly clave: number | undefined;
    constructor(l: Frame[], clave?: number) { this.l = l; this.fin = l.length - 1; this.clave = clave; }
    get cerca() { return this.vista === 'cerca'; }
    get sola() { return this.clave !== undefined; }
    /** La que arrancó sola llegó al final sin que nadie la tocara. */
    get lista() { return this.sola && !this.tocada && this.termino; }
    private get ritmo() { return this.lenta ? 0.4 : this.sola && !this.tocada && Math.abs(this.t - this.clave! + 30) < 45 ? 0.6 : 1; }
    get termino() { return this.t >= this.fin; }
    /** Quién quiere saber por dónde va. */
    oye(f: (() => void) | null) { this.avisa = f; }
    /** Pasa un rato. Al llegar al último cuadro, se queda ahí. */
    pasa(dt: number) { if (this.anda) { this.t = Math.min(this.fin, this.t + dt * POR_SEG * this.ritmo); if (this.termino) this.anda = false; } this.avisa?.(); }
    /** La barra: a ese cuadro. */
    lleva(t: number) { this.tocada = true; this.t = Math.min(this.fin, Math.max(0, t)); if (this.termino) this.anda = false; this.salto = true; this.avisa?.(); }
    /** Pausa, sigue o, si ya terminó, arranca de nuevo. */
    sigue() { this.tocada = true; if (this.termino) { this.t = 0; this.salto = this.anda = true; } else this.anda = !this.anda; this.avisa?.(); }
    /** Lo que va al video: desde donde está la barra. Si queda menos de tres segundos, entera. */
    get resto(): Frame[] { const i = Math.floor(this.t); return this.fin - i < MINIMO ? this.l : this.l.slice(i); }
    /** Tres segundos para atrás, y sigue andando. */
    atras() { this.lleva(this.t - ATRAS); this.anda = true; this.avisa?.(); }
    velocidad() { this.tocada = true; this.lenta = !this.lenta; this.avisa?.(); }
    /** La cámara que sigue. No cuenta como tocarla: se puede mirar entera desde otro lado y que vuelva sola. */
    camara() { this.vista = VISTAS[(VISTAS.findIndex((q) => q[0] === this.vista) + 1) % VISTAS.length][0]; this.salto = true; this.avisa?.(); }
}
/** Cuánto avanza el video de una repetición, en cuadros por segundo. */
export const alVideo = (lenta: boolean) => POR_SEG * (lenta ? 0.4 : 1);
/** El video de la jugada: los mismos quince segundos que la repetición. */
export const DEL_VIDEO = SOLA.antes + SOLA.despues;
/** Hasta cuántos cuadros después del try la última jugada sigue siendo ese try. */
export const FRESCA = POR_SEG * 10;
/** Un cuadro, en segundos. */
export const segundos = (cuadro: number) => cuadro / POR_SEG;
