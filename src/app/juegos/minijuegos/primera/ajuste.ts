/* La calidad automática: se elige antes de empezar y no cambia en pleno partido. Mientras se juega solo se mide, para que un equipo que de verdad no llega arranque más liviano el partido siguiente. Sin React ni WebGL, así se prueba sola. */
import type { Quality } from '@/features/primera/render/scene';

const ORDEN: Quality[] = ['baja', 'media', 'alta'], orden = (q: Quality) => ORDEN.indexOf(q);
/** De a cuántos segundos mide, cuántos no cuentan al empezar, y cuántas tandas hacen falta para opinar. */
const TANDA = 1.5, ARRANQUE = 5, MINIMO = 20, /** Por encima de esto no se puede jugar: con pocas tandas alcanza. */ NADA = 90;
/** Desde cuántos milisegundos por cuadro un equipo no llega. Un celular a 30 por calor o por ahorro de batería juega bien: no cuenta. */
const LENTO: Record<Quality, number> = { alta: 28, media: 45, baja: 45 };

/** Con qué se dibuja: el detalle y la parte de la resolución. */
export interface Ritmo { quality: Quality; res: number; /** Cuántas veces tuvo que bajar: a la segunda, no vuelve a probar. */ bajas?: number }

export class Ajuste {
    readonly quality: Quality; readonly res: number;
    /** Cada cuántos cuadros de la pantalla se dibuja uno. En una pantalla de 120 que no se puede sostener, 60 parejos se ven mejor que 90 a los saltos. */
    cada = 1;
    private l: number[] = []; private sum = 0; private wait = ARRANQUE; private late = 0;
    private n = 0; private mal = 0; private bien = 0; private nada = 0; private bajas: number; private top: Quality;
    /** En un celular o una tablet, 60 y nada más: a 120 se dibuja el doble, se calienta y al rato se traba. */ private fresco: boolean;
    constructor(top: Quality, from?: Ritmo | null, fresco = false) { this.fresco = fresco; this.top = top; this.bajas = from?.bajas ?? 0; this.quality = ORDEN[Math.min(orden(top), from ? orden(from.quality) : 2)] ?? top; this.res = Math.min(1, Math.max(0.5, from?.res ?? 1)); }
    /** Pasó un cuadro de `dt` segundos. */
    paso(dt: number) {
        // Un tirón suelto no dice nada del equipo: cargó algo o entró un aviso.
        if (dt > 1) return;
        if (this.wait > 0) { this.wait -= dt; return; }
        this.l.push(dt * 1000); this.sum += dt; if (this.sum < TANDA) return;
        const l = this.l.sort((a, b) => a - b), ms = l[l.length >> 1], quick = l[Math.floor(l.length / 10)], mean = (this.sum * 1000) / l.length; this.l = []; this.sum = 0;
        if (this.cada === 1 && quick < 9.5) { if (this.fresco) { this.cada = 2; return; } this.late = mean > quick * 1.22 ? this.late + 1 : 0; if (this.late >= 2) { this.cada = 2; return; } }
        this.n++;
        // Todos parejos a 30: es la pantalla, no el equipo.
        const fija = quick > 30 && ms < 36;
        if (ms > LENTO[this.quality] && !fija) { this.mal++; if (ms > NADA) this.nada++; } else if (ms < 17.6) this.bien++;
    }
    /** Con qué conviene arrancar el próximo partido, o null si así está bien o se jugó muy poco para saberlo. */
    proximo(): Ritmo | null {
        if (this.n < MINIMO && !(this.nada >= 5 && this.nada > this.n * 0.8)) return null;
        const bajas = this.bajas + 1;
        if (this.mal > this.n * 0.6) return this.quality !== 'baja' ? { quality: ORDEN[orden(this.quality) - 1], res: 1, bajas } : { quality: 'baja', res: this.res > 0.72 ? 0.72 : 0.6, bajas };
        if (this.bien <= this.n * 0.8 || this.bajas > 1) return null;
        return this.res < 1 ? { quality: this.quality, res: 1, bajas: this.bajas } : orden(this.quality) < orden(this.top) ? { quality: ORDEN[orden(this.quality) + 1], res: 1, bajas: this.bajas } : null;
    }
}

/** Desde cuántos puntos de hoja una pantalla táctil es de tablet: ahí el mismo chip pinta el triple que en un celular. */
const TABLET = 600_000;
/** Por dónde arranca. Una tablet nueva empieza con menos resolución; si le sobra, el partido siguiente va entera. */
export const arranque = (top: Quality, touch: boolean, area: number, known: Ritmo | null): Ritmo | null => known ?? (touch && area > TABLET && top !== 'baja' ? { quality: top, res: 0.72 } : null);

/** Los puntos que se dibujan como mínimo: con menos, en un celular se ven los cuadraditos. En calidad baja se cede un poco más, porque ese equipo de verdad no llega. */
const PISO: Record<Quality, number> = { alta: 260_000, media: 260_000, baja: 160_000 };
/** Esa densidad, sin bajar del piso. `area`: los puntos de la hoja que ocupa. */
export const conPiso = (quality: Quality, q: number, dpr: number, area: number) => Math.max(q, Math.min(dpr, Math.sqrt(PISO[quality] / Math.max(1, area))));

/** Lo que se vuelve a ver va más nítido que el juego: ahí no hay que contestarle a un botón. En calidad baja se cuida al dispositivo.
 *  `repe`: la repetición en la pantalla. `video`: lo que se graba, que mide 1280 × 720 sin importar el tamaño de la pantalla. */
export function nitidez(que: 'repe' | 'video', quality: Quality, q: number, dpr: number, w: number, h: number): number {
    const baja = quality === 'baja';
    return que === 'repe' ? Math.max(q, Math.min(dpr, baja ? 1 : 2)) : Math.max(q, Math.max(1280 / Math.max(1, w), 720 / Math.max(1, h)) * (baja ? 0.75 : 1));
}
/** Cuántos puntos dibujar por punto de la hoja. `zoom` es lo que el sitio achica la página: en la computadora, 0,7, y sin contarlo se dibujaba el doble de lo que entra en la pantalla. */
export function densidad(quality: Quality, scale: number, dpr: number, zoom = 1): number {
    const z = Math.min(1, Math.max(0.5, zoom || 1));
    return quality === 'alta' ? Math.min(dpr, scale * z) : Math.min(dpr, scale) * z;
}
