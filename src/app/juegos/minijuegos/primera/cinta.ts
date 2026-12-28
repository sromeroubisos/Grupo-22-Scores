import type { Frame } from '@/features/primera/render/scene';

/** Los cuadros que se guardan por segundo de juego. */
const POR_SEG = 30;
/** Lo que se puede volver a ver: treinta segundos de cancha, sin contar las pausas ni las repeticiones. */
const TOPE = POR_SEG * 30;
/** Con menos que esto no hay nada que volver a ver. */
const MINIMO = POR_SEG * 3;

/** Los últimos cuadros del partido. Es un anillo: cuando se llena, el nuevo va en el lugar del más viejo y no se corre nada. */
export class Cinta {
    private l: Frame[] = []; private i = 0;
    mete(f: Frame) { if (this.l.length < TOPE) this.l.push(f); else { this.l[this.i] = f; this.i = (this.i + 1) % TOPE; } }
    borra() { this.l = []; this.i = 0; }
    get alcanza() { return this.l.length >= MINIMO; }
    /** En orden, del más viejo al último. */
    todo(): Frame[] { return [...this.l.slice(this.i), ...this.l.slice(0, this.i)]; }
}

/** Lo que se está volviendo a ver: lo mueven los controles y lo dibuja la pantalla del partido. */
export class Repe {
    /** Por qué cuadro va. */ t = 0; anda = true; lenta = false; cerca = false;
    /** Cambió algo de golpe: la cámara va directo a su lugar. */ salto = true;
    private avisa: (() => void) | null = null;
    readonly l: Frame[]; readonly fin: number;
    constructor(l: Frame[]) { this.l = l; this.fin = l.length - 1; }
    get termino() { return this.t >= this.fin; }
    /** Quién quiere saber por dónde va. */
    oye(f: (() => void) | null) { this.avisa = f; }
    /** Pasa un rato. Al llegar al último cuadro, se queda ahí. */
    pasa(dt: number) { if (this.anda) { this.t = Math.min(this.fin, this.t + dt * POR_SEG * (this.lenta ? 0.4 : 1)); if (this.termino) this.anda = false; } this.avisa?.(); }
    /** La barra: a ese cuadro. */
    lleva(t: number) { this.t = Math.min(this.fin, Math.max(0, t)); if (this.termino) this.anda = false; this.salto = true; this.avisa?.(); }
    /** Pausa, sigue o, si ya terminó, arranca de nuevo. */
    sigue() { if (this.termino) { this.t = 0; this.salto = this.anda = true; } else this.anda = !this.anda; this.avisa?.(); }
    /** Lo que va al video: desde donde está la barra. Si queda menos de tres segundos, entera. */
    get resto(): Frame[] { const i = Math.floor(this.t); return this.fin - i < MINIMO ? this.l : this.l.slice(i); }
    velocidad() { this.lenta = !this.lenta; this.avisa?.(); }
    camara() { this.cerca = !this.cerca; this.salto = true; this.avisa?.(); }
}
/** Cuánto avanza el video de una repetición, en cuadros por segundo. */
export const alVideo = (lenta: boolean) => POR_SEG * (lenta ? 0.4 : 1);
/** Un cuadro, en segundos. */
export const segundos = (cuadro: number) => cuadro / POR_SEG;
