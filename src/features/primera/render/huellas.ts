/*
 * Lo que deja el partido en el pasto: donde hubo scrums, rucks y tackles el verde se gasta y asoma la tierra.
 * Es un mapa chico de la cancha, un byte por cuadrado. El piso lo lee de una sola vez, así que casi no cuesta.
 */
import type { Frame } from './scene.ts';

export const COLS = 160, FILAS = 100;
/** Cuántos metros cubre, de punta a punta. */
export const LARGO = 128, ANCHO = 80;
const CAIDO = new Set(['fall', 'dive', 'up']);

export class Huellas {
    readonly mapa = new Uint8Array(COLS * FILAS);
    /** Cambió desde la última vez que se subió. */
    sucio = false;
    private abajo = new Set<number>();
    /** Gasta un redondel de `r` metros. `f` es cuánto, de 0 a 1. */
    pisa(x: number, z: number, r: number, f: number) {
        const cx = (x / LARGO + 0.5) * COLS, cz = (z / ANCHO + 0.5) * FILAS, q = (r / LARGO) * COLS;
        for (let j = Math.max(0, Math.floor(cz - q)); j <= Math.min(FILAS - 1, Math.ceil(cz + q)); j++) for (let i = Math.max(0, Math.floor(cx - q)); i <= Math.min(COLS - 1, Math.ceil(cx + q)); i++) {
            const d = Math.hypot(i + 0.5 - cx, j + 0.5 - cz) / q; if (d >= 1) continue;
            const k = j * COLS + i, v = this.mapa[k], n = Math.min(255, v + Math.ceil((255 - v) * f * (1 - d * d))); if (n !== v) { this.mapa[k] = n; this.sucio = true; }
        }
    }
    /** Pasa un rato de partido. `blando` es cuánto cede el piso: 0 una cancha impecable y seca, 1 o más una pelada o mojada. */
    feed(f: Frame, dt: number, blando: number) {
        if (dt <= 0) return;
        const k = 0.6 + blando * 0.5;
        for (const v of f.views) {
            const down = CAIDO.has(v.anim);
            // La caída marca una vez; los que empujan, mientras empujan.
            if (down && !this.abajo.has(v.i)) this.pisa(v.x, v.z, 1.1, 0.22 * k);
            if (down) this.abajo.add(v.i); else this.abajo.delete(v.i);
            if (v.anim === 'bind') { const a = dt * 0.05 * k; this.junta += a; if (this.junta > 0.03) { this.pisa(v.x - Math.cos(v.dir) * 0.5, v.z - Math.sin(v.dir) * 0.5, 1.2, this.junta); this.junta = 0; } }
        }
    }
    /** Lo que se va juntando de los empujes hasta que alcanza para una marca. */
    private junta = 0;
}
/** Lo que se le agrega al piso: va antes de las hebras, para que el pasto de alrededor asome por arriba. */
export const PISADO = {
    pide: ' uniform sampler2D trod;',
    piso: `    if (in_) { float h = texture(trod, w/vec2(${LARGO}.,${ANCHO}.)+.5).r; h = smoothstep(.1,.62, h*(.55+.75*mid.a+.35*(fine.g-.5))); c = mix(c, vec3(.37,.3,.2)*(.7+.35*mid.b+.35*fine.g), h*.72); bare = max(bare, h*.8); }\n`,
};
