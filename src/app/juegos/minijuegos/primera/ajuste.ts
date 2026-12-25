/* La calidad automática: mira cuánto tarda cada cuadro y baja lo justo para que el partido vaya parejo. Sin React ni WebGL, así se prueba sola. */
import type { Quality } from '@/features/primera/render/scene';

const BAJA: Record<Quality, Quality> = { alta: 'media', media: 'baja', baja: 'baja' }, SUBE: Record<Quality, Quality> = { baja: 'media', media: 'alta', alta: 'alta' };
/** De a cuántos cuadros mide, y cuántos no cuentan al empezar y después de cada cambio: ahí se arman cosas y siempre hay un tirón. */
const TANDA = 45, ARRANQUE = 40, ACOMODO = 8;

export class Ajuste {
    /** El detalle y la parte de la resolución que se usan ahora. */
    quality: Quality; res = 1;
    /** Cada cuántos cuadros de la pantalla se dibuja uno. En una pantalla de 120 que no se puede sostener, 60 parejos se ven mejor que 90 a los saltos. */
    cada = 1;
    private top: Quality; private l: number[] = []; private skip = ARRANQUE; private good = 0; private late = 0; private climbs = 1;
    /** Cuántas tandas hace que subió, y cuánto espera para volver a subir: si subir no alcanzó, cada vez más, así la imagen no va y viene. */
    private since = 99; private rest = 8;
    /** Por encima de esto, en milisegundos, va lento; por debajo de lo otro, sobra. */
    private slow = 21; private fine = 17.4;
    /** Se bajó todo un momento para ver si la pantalla está limitada a 30. */
    private probe = 0; private probed = false;
    constructor(top: Quality) { this.quality = this.top = top; }
    private set(quality: Quality, res: number) { this.quality = quality; this.res = res; this.skip = ACOMODO; this.l = []; return true; }
    /** Pasó un cuadro de `dt` segundos. Devuelve si hay que cambiar el lienzo. */
    paso(dt: number): boolean {
        // Un tirón suelto no dice nada del equipo: cargó algo o entró un aviso.
        if (dt >= 0.1) return false;
        if (this.skip > 0) { this.skip--; return false; }
        this.l.push(dt * 1000); if (this.l.length < TANDA) return false;
        const l = this.l.sort((a, b) => a - b), ms = l.slice(0, -2).reduce((a, b) => a + b, 0) / (TANDA - 2), quick = l[4]; this.l = []; this.since++;
        if (this.probe) {
            const was = this.probe; this.probe = 0;
            // Ni con todo abajo mejoró: la pantalla va a 30, por ahorro de batería. Bajar la calidad no servía de nada.
            if (ms > was * 0.92) { this.slow = was * 1.25; this.fine = was * 1.04; return this.set(this.top, 1); }
            return this.set(this.top, 0.72);
        }
        if (this.cada === 1 && quick < 9.5) {
            this.late = ms > quick * 1.22 ? this.late + 1 : 0;
            if (this.late >= 2) { this.cada = 2; this.skip = ACOMODO; this.good = 0; return false; }
        }
        if (ms > this.slow) {
            if (this.since < 5) { this.rest = Math.min(80, this.rest * 3); this.since = 99; }
            this.good = -this.rest;
            if (!this.probed && quick > 30 && ms < 36) { this.probed = true; this.probe = ms; return this.set('baja', 0.5); }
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

/** Cuántos puntos dibujar por punto de la hoja. `zoom` es lo que el sitio achica la página: en la computadora, 0,7, y sin contarlo se dibujaba el doble de lo que entra en la pantalla. */
export function densidad(quality: Quality, scale: number, dpr: number, zoom = 1): number {
    const z = Math.min(1, Math.max(0.5, zoom || 1));
    return quality === 'alta' ? Math.min(dpr, scale * z) : Math.min(dpr, scale) * z;
}
