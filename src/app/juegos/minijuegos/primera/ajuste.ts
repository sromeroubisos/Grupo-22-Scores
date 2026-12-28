/* La calidad automática: mira cuánto tarda cada cuadro y baja lo justo para que el partido vaya parejo. Sin React ni WebGL, así se prueba sola. */
import type { Quality } from '@/features/primera/render/scene';

const ORDEN: Quality[] = ['baja', 'media', 'alta'], BAJA: Record<Quality, Quality> = { alta: 'media', media: 'baja', baja: 'baja' }, SUBE: Record<Quality, Quality> = { baja: 'media', media: 'alta', alta: 'alta' };
/** De a cuántos cuadros mide, y cuántos no cuentan al empezar y después de cada cambio: ahí se arman cosas y siempre hay un tirón. */
const TANDA = 45, ARRANQUE = 40, ACOMODO = 8;
/** Lo mismo en segundos: un equipo que va a 5 cuadros por segundo no puede esperar 45 para que lo ayuden. */
const TANDA_S = 1.2, ARRANQUE_S = 4;
/** Cuántos tirones seguidos dejan de ser un tirón: el equipo no da. */
const SEGUIDOS = 3;

/** Lo que se aprendió de este equipo en el partido anterior. */
export interface Ritmo { quality: Quality; res: number }

export class Ajuste {
    /** El detalle y la parte de la resolución que se usan ahora. */
    quality: Quality; res = 1;
    /** Cada cuántos cuadros de la pantalla se dibuja uno. En una pantalla de 120 que no se puede sostener, 60 parejos se ven mejor que 90 a los saltos. */
    cada = 1;
    private top: Quality; private l: number[] = []; private skip = ARRANQUE; private wait = ARRANQUE_S; private sum = 0; private jam = 0; private good = 0; private late = 0; private climbs = 1;
    /** Cuántas tandas hace que subió, y cuánto espera para volver a subir: si subir no alcanzó, cada vez más, así la imagen no va y viene. */
    private since = 99; private rest = 8;
    /** Por encima de esto, en milisegundos, va lento; por debajo de lo otro, sobra. */
    private slow = 21; private fine = 17.4;
    /** Cuántos cuadros faltan sin dibujar: así se averigua si es la pantalla la que va a 30, por ahorro de batería o por calor, sin tocar la imagen. */
    quieto = 0; treinta = false; private pausas: number[] = []; private miradas = 0;
    /** Una tanda lenta puede ser algo que se está cargando: se baja a la segunda. */
    private mal = 0;
    /** `top` es el techo de este equipo; `from`, por dónde arranca si ya se sabe algo de él; `cuadro`, cada cuántos milisegundos refresca la pantalla, si se midió: así no hay que bajar la imagen para averiguarlo. */
    constructor(top: Quality, from?: Ritmo | null, cuadro = 0) { this.quality = this.top = top; if (from && ORDEN.indexOf(from.quality) <= ORDEN.indexOf(top)) { this.quality = from.quality; this.res = Math.min(1, Math.max(0.5, from.res)); } if (cuadro > 30) this.limitada(cuadro); }
    private limitada(ms: number) { this.treinta = true; this.slow = ms * 1.25; this.fine = ms * 1.04; }
    private set(quality: Quality, res: number) { this.quality = quality; this.res = res; this.skip = ACOMODO; this.wait = 0.5; this.l = []; this.sum = 0; return true; }
    /** Pasó un cuadro de `dt` segundos. Devuelve si hay que cambiar el lienzo. */
    paso(dt: number): boolean {
        // Un tirón suelto no dice nada del equipo: cargó algo o entró un aviso. Varios seguidos, sí.
        if (this.quieto > 0) {
            this.pausas.push(dt * 1000); if (--this.quieto) return false;
            // Los primeros todavía esperan a lo que se estaba dibujando. Si sin dibujar tampoco llega a 60, es la pantalla.
            const libre = Math.min(...this.pausas.slice(2)); this.pausas = []; this.skip = ACOMODO; this.wait = 0.5; if (libre > 30) this.limitada(1000 / 30);
            return false;
        }
        this.jam = dt >= 0.1 ? this.jam + 1 : 0; if (dt > 2) return false;
        if (this.skip > 0 && this.wait > 0) { this.skip--; this.wait -= dt; return false; }
        if (this.jam && this.jam < SEGUIDOS) return false;
        this.l.push(dt * 1000); this.sum += dt; const n = this.l.length; if (n < TANDA && (n < 5 || this.sum < TANDA_S)) return false;
        const l = this.l.sort((a, b) => a - b), cut = n >= 20 ? 2 : n >= 8 ? 1 : 0, ms = l.slice(0, n - cut).reduce((a, b) => a + b, 0) / (n - cut), quick = l[Math.floor(n / 10)]; this.l = []; this.sum = 0; this.since++;
        // Se acabó el ahorro de batería: vuelve a pedir 60.
        if (this.treinta && quick < 25) { this.treinta = false; this.miradas = 0; this.slow = 21; this.fine = 17.4; }
        if (this.cada === 1 && quick < 9.5) {
            this.late = ms > quick * 1.22 ? this.late + 1 : 0;
            if (this.late >= 2) { this.cada = 2; this.skip = ACOMODO; this.good = 0; return false; }
        }
        if (ms <= this.slow) this.mal = 0;
        else if (ms <= 90 && !this.mal++) return false;
        if (ms > this.slow) {
            this.mal = 0;
            if (!this.treinta && quick > 30 && ms < 40 && this.miradas < 3) { this.miradas++; this.mal = 1; this.quieto = 5; return false; }
            if (this.since < 5) { this.rest = Math.min(80, this.rest * 3); this.since = 99; }
            this.good = -this.rest;
            // Muy lejos de llegar: de a un escalón se iba medio partido. Baja de una y después, si sobra, sube.
            if (ms > 45 && (this.quality !== 'baja' || this.res > 0.7)) return this.set('baja', ms > 90 || this.quality === 'baja' ? 0.7 : 1);
            if (this.res > 0.72) return this.set(this.quality, this.res - 0.14);
            if (this.quality !== 'baja') return this.set(BAJA[this.quality], 1);
            if (this.res > 0.5) return this.set(this.quality, this.res - 0.1);
            return false;
        }
        if (ms >= this.fine || ++this.good < 8) return false;
        if (this.res < 1) { this.good = -8; this.since = 0; return this.set(this.quality, Math.min(1, this.res + 0.14)); }
        // El detalle se recupera una sola vez por partido: si no alcanza, vuelve a bajar y ahí queda.
        if (this.quality !== this.top && this.climbs > 0 && this.good >= 16) { this.climbs--; this.good = -8; this.since = 0; return this.set(SUBE[this.quality], 0.86); }
        return false;
    }
}

/** Desde cuántos puntos de hoja una pantalla táctil es de tablet: ahí el mismo chip pinta el triple que en un celular. */
const TABLET = 600_000;
/** Por dónde arranca. Sin nada aprendido, una tablet empieza con menos resolución y la sube sola si le sobra. */
export const arranque = (top: Quality, touch: boolean, area: number, known: Ritmo | null): Ritmo | null => known ?? (touch && area > TABLET && top !== 'baja' ? { quality: top, res: 0.72 } : null);

/** Los puntos que se dibujan como mínimo: con menos, en un celular se ven los cuadraditos. En calidad baja se cede un poco más, porque ese equipo de verdad no llega. */
const PISO: Record<Quality, number> = { alta: 260_000, media: 260_000, baja: 160_000 };
/** Esa densidad, sin bajar del piso. `area`: los puntos de la hoja que ocupa. */
export const conPiso = (quality: Quality, q: number, dpr: number, area: number) => Math.max(q, Math.min(dpr, Math.sqrt(PISO[quality] / Math.max(1, area))));

/** Cada cuántos milisegundos refresca la pantalla, según los intervalos medidos sin estar dibujando nada. 0 si no se puede saber: solo cuenta como 30 si van todos parejos ahí. */
export function refresco(l: number[]): number {
    if (l.length < 10) return 0;
    const s = [...l].sort((a, b) => a - b), rapido = s[2], medio = s[s.length >> 1];
    return rapido < 25 ? rapido : rapido > 30 && medio < 36 ? 1000 / 30 : 0;
}
let pantalla = 0;
/** Lo último que se midió. */
export const laPantalla = () => pantalla;
/** Mide la pantalla en medio segundo. Se llama en el menú y al entrar a un partido, antes de dibujar. Devuelve cómo cortarla. */
export function midePantalla(): () => void {
    let raf = 0, was = 0; const l: number[] = [];
    const paso = (t: number) => { if (was) l.push(t - was); was = t; if (l.length < 16) raf = requestAnimationFrame(paso); else pantalla = refresco(l) || pantalla; };
    raf = requestAnimationFrame(paso); return () => cancelAnimationFrame(raf);
}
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
