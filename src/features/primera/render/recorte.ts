/* A quiénes hay que dibujar: armar el cuerpo de un jugador cuesta lo mismo se vea o no, y casi la mitad queda afuera de la imagen. */
import type { View } from './figure.ts';

type See = (x: number, y: number, z: number) => [number, number] | null;
/** Hasta dónde se mira alrededor de cada uno, en metros: un brazo a la altura de la cabeza y, en el piso, la sombra con el sol bajo; de paso cubre lo que la cámara se corre de un cuadro al otro. */
const NEAR = 3.6, SPOTS = [[1, 2.2, 0], [-1, 2.2, 0], [0, 2.2, 1], [0, 2.2, -1], [NEAR, 0, 0], [-NEAR, 0, 0], [0, 0, NEAR], [0, 0, -NEAR]];
/** Los que entran en la imagen, más los de `always` y los que están agarrados a alguno. `see` dice dónde cae en la pantalla un lugar de la cancha. */
export function aLaVista(views: View[], ball: { x: number; y: number; z: number }, see: See, always: (v: View) => boolean): View[] {
    // Todavía no hay cámara, o está mirando para otro lado: van todos.
    if (!see(ball.x, ball.y, ball.z)) return views;
    // El rectángulo que ocupa con su sombra, no puntos sueltos: al que pasa pegado a la cámara se le van la cabeza por arriba y los pies por abajo.
    const inside = (v: View) => {
        let l = 9, r = -9, t = 9, b = -9, behind = 0;
        for (const [a, y, c] of SPOTS) { const p = see(v.x + a, y && y + v.lift, v.z + c); if (!p) { behind++; continue; } l = Math.min(l, p[0]); r = Math.max(r, p[0]); t = Math.min(t, p[1]); b = Math.max(b, p[1]); }
        return behind ? behind < SPOTS.length : r > -0.05 && l < 1.05 && b > -0.05 && t < 1.05;
    };
    const on = new Set<number>();
    for (const v of views) if (always(v) || inside(v)) on.add(v.i);
    for (const v of views) if (v.tie >= 0 && (on.has(v.i) || on.has(v.tie))) { on.add(v.i); on.add(v.tie); }
    return on.size === views.length ? views : views.filter((v) => on.has(v.i));
}
