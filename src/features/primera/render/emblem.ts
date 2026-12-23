/* Dibuja los emblemas de data/emblems.ts en un lienzo: el mismo dibujo va al medio de la cancha y a los menús. */
import { inkOn, type Emblem, type Mark, type Shape } from '../data/emblems.ts';

type G = CanvasRenderingContext2D;
const T = Math.PI * 2;
/** El contorno en un cuadro de 100, achicado `k` hacia el centro. */
function outline(g: G, shape: Shape, k: number) {
    g.beginPath(); g.save(); g.translate(50, 50); g.scale(k, k);
    const poly = (p: number[]) => { for (let i = 0; i < p.length; i += 2) if (i) g.lineTo(p[i], p[i + 1]); else g.moveTo(p[i], p[i + 1]); g.closePath(); };
    if (shape === 'redondo') g.arc(0, 0, 46, 0, T);
    else if (shape === 'ovalo') g.ellipse(0, 0, 48, 40, 0, 0, T);
    else if (shape === 'hexagono') poly([0, -47, 42, -25, 42, 25, 0, 47, -42, 25, -42, -25]);
    else if (shape === 'banderin') poly([-40, -44, 40, -44, 40, 28, 0, 47, -40, 28]);
    else { g.moveTo(-40, -42); g.quadraticCurveTo(-18, -38, 0, -47); g.quadraticCurveTo(18, -38, 40, -42); g.lineTo(40, 2); g.bezierCurveTo(40, 28, 16, 40, 0, 48); g.bezierCurveTo(-16, 40, -40, 28, -40, 2); g.closePath(); }
    g.restore();
}
const star = (g: G, x: number, y: number, r: number) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.42 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); };
const poly = (g: G, p: number[]) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
const dot = (g: G, x: number, y: number, r: number) => { g.beginPath(); g.arc(x, y, r, 0, T); g.fill(); };
const line = (g: G, w: number, p: number[]) => { g.lineWidth = w; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
/** El símbolo, alrededor del cero y dentro de ±13. `ink` es el color y `bg` el fondo, para calar. */
export const MARKS: Record<Mark, (g: G, ink: string, bg: string, rugby: boolean) => void> = {
    obelisco: (g) => { poly(g, [0, -14, 2.8, -9, 4.4, 9, -4.4, 9, -2.8, -9]); g.fillRect(-9, 10.5, 18, 2.6); },
    sierras: (g, ink, bg) => { g.beginPath(); g.moveTo(-15, 10); g.quadraticCurveTo(-7, -12, 1, 10); g.fill(); g.beginPath(); g.moveTo(-6, 10); g.quadraticCurveTo(5, -20, 16, 10); g.fill(); g.strokeStyle = bg; line(g, 1.4, [-6.5, 10, -3, 2]); },
    picos: (g, ink, bg) => { poly(g, [-16, 11, -5, -6, 0, 1, 6, -13, 16, 11]); g.fillStyle = bg; poly(g, [6, -9, 9.6, -1, 6.5, -3, 4, 0, 2.7, -1.6]); },
    olas: (g) => { for (const y of [-8, 0, 8]) { g.lineWidth = 3.4; g.beginPath(); g.moveTo(-15, y); for (let i = 0; i < 3; i++) g.bezierCurveTo(-12 + i * 10, y - 6, -8 + i * 10, y - 6, -5 + i * 10, y); g.stroke(); } },
    uvas: (g) => { for (const [n, y] of [[4, -4], [3, 1], [2, 6], [1, 11]]) for (let i = 0; i < n; i++) dot(g, (i - (n - 1) / 2) * 6, y, 2.8); line(g, 1.8, [0, -6, 1, -13]); g.beginPath(); g.ellipse(6, -11, 5, 2.6, -0.4, 0, T); g.fill(); },
    sol: (g) => { dot(g, 0, 0, 6.4); for (let i = 0; i < 12; i++) { g.save(); g.rotate((i * T) / 12); poly(g, [-1.7, -8, 1.7, -8, 0, i % 2 ? -11.5 : -14.5]); g.restore(); } },
    cardon: (g) => { g.lineCap = g.lineJoin = 'round'; line(g, 5.4, [0, 11, 0, -10]); line(g, 3.8, [0, 4, -8, 4, -8, -4]); line(g, 3.8, [0, 0, 8, 0, 8, -7]); g.lineCap = 'butt'; },
    hoja: (g, ink, bg) => { g.beginPath(); g.moveTo(0, -14); g.bezierCurveTo(13, -6, 11, 7, 0, 11); g.bezierCurveTo(-11, 7, -13, -6, 0, -14); g.fill(); g.strokeStyle = bg; line(g, 1.5, [0, -9, 0, 11]); for (const y of [-3, 2.5]) line(g, 1.2, [-6, y - 4, 0, y + 1, 6, y - 4]); g.strokeStyle = ink; line(g, 2, [0, 10, 0, 14]); },
    trigo: (g) => { line(g, 1.8, [0, 13, 0, -8]); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 4.4, -6 + i * 4.6, 4.4, 2, s * -0.75, 0, T); g.fill(); } g.beginPath(); g.ellipse(0, -11, 2, 3.8, 0, 0, T); g.fill(); },
    arbol: (g) => { line(g, 3.2, [0, 13, 0, 0]); line(g, 1.9, [0, 7, 6, 1]); for (const [x, y, r] of [[-7, -2, 5.6], [7, -2, 5.6], [0, -7, 7], [0, 0, 5]]) dot(g, x, y, r); },
    faro: (g, ink, bg) => { poly(g, [-3, -6, 3, -6, 5, 12, -5, 12]); g.fillRect(-4, -12, 8, 4.6); poly(g, [-4.6, -12, 4.6, -12, 0, -15]); poly(g, [6, -10, 16, -14, 16, -5]); poly(g, [-6, -10, -16, -14, -16, -5]); g.fillStyle = bg; g.fillRect(-4.4, 0, 8.8, 3.4); },
    rosa: (g) => { for (let i = 0; i < 4; i++) { g.save(); g.rotate((i * T) / 4); poly(g, [0, -15, 3.4, -3.4, -3.4, -3.4]); g.rotate(T / 8); poly(g, [0, -9, 2.2, -2, -2.2, -2]); g.restore(); } dot(g, 0, 0, 3.6); },
    globo: (g) => { g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 12.5, 0, T); g.stroke(); g.lineWidth = 1.5; for (const r of [5.4, 0.01]) { g.beginPath(); g.ellipse(0, 0, r, 12.5, 0, 0, T); g.stroke(); } line(g, 1.5, [-12.5, 0, 12.5, 0]); for (const y of [-6.4, 6.4]) line(g, 1.5, [-10.6, y, 10.6, y]); },
    copa: (g) => { g.beginPath(); g.moveTo(-8, -12); g.lineTo(8, -12); g.bezierCurveTo(8, -1, 4, 3, 0, 3.4); g.bezierCurveTo(-4, 3, -8, -1, -8, -12); g.fill(); g.lineWidth = 2; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 8.6, -7, 4, 4.4, 0, 0, T); g.stroke(); } g.fillRect(-1.6, 3, 3.2, 5); g.fillRect(-7, 8, 14, 4); },
    corona: (g) => { poly(g, [-13, 8, -14, -7, -6.5, 0, 0, -12, 6.5, 0, 14, -7, 13, 8]); g.fillRect(-13, 9.6, 26, 3); for (const [x, y] of [[-14, -9], [0, -14], [14, -9]]) dot(g, x, y, 2); },
    estrella: (g) => star(g, 0, 0.6, 14.5),
    seis: (g) => { for (let i = 0; i < 6; i++) { const a = (i * T) / 6 - T / 4; star(g, Math.cos(a) * 10, Math.sin(a) * 10, 4.6); } },
    siete: (g) => { poly(g, [-9, -13, 10, -13, 10, -8, 0.5, 13, -6, 13, 3, -7, -9, -7]); },
    pelota: (g, ink, bg, rugby) => {
        if (rugby) { g.save(); g.rotate(-0.5); g.beginPath(); g.moveTo(-15, 0); g.quadraticCurveTo(0, -17, 15, 0); g.quadraticCurveTo(0, 17, -15, 0); g.fill(); g.strokeStyle = bg; line(g, 1.5, [-7, 0, 7, 0]); for (const x of [-4, 0, 4]) line(g, 1.5, [x, -2.4, x, 2.4]); g.restore(); } else sticks(g, 1);
    },
};
/** Dos palos cruzados y la bocha. */
export function sticks(g: G, k: number) {
    g.save(); g.scale(k, k); g.lineCap = g.lineJoin = 'round'; g.lineWidth = 2.7;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 9, -13); g.lineTo(s * -6, 8); g.quadraticCurveTo(s * -9, 13, s * -12, 9.5); g.stroke(); }
    dot(g, 0, 10, 2.5); g.restore();
}
/** Cuánto entra a lo ancho entre esas dos alturas, sin tocar la línea de adentro. */
function room(g: G, shape: Shape, y0: number, y1: number): number {
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); outline(g, shape, 0.8);
    let x = 0; while (x < 48 && g.isPointInPath(50 + x, y0) && g.isPointInPath(50 + x, y1)) x += 0.5;
    g.restore(); return x * 2;
}

/** Ocupa un cuadro de `size`. El borde blanco hace que se lea sobre cualquier pasto. */
export function drawEmblem(g: G, e: Emblem, size: number, font = 'Outfit, Arial, sans-serif') {
    const [a, , c] = e.colors, ink = inkOn(a), low = e.shape === 'ovalo' ? 2 : 0;
    g.clearRect(0, 0, size, size); g.save(); g.scale(size / 100, size / 100); g.lineJoin = 'round';
    outline(g, e.shape, 1); g.fillStyle = ink === '#ffffff' ? '#ffffff' : e.colors[1]; g.fill();
    outline(g, e.shape, 0.93); g.fillStyle = a; g.fill();
    outline(g, e.shape, 0.86); g.strokeStyle = c; g.lineWidth = 1.5; g.stroke();
    g.save(); g.translate(50, (e.shape === 'ovalo' ? 27 : 28) + low); g.scale(0.98, 0.98); g.fillStyle = g.strokeStyle = c; MARKS[e.mark](g, c, a, e.sport === 'rugby'); g.restore();
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = ink;
    const two = e.lines.length > 1, base = two ? 54 : 60;
    // El nombre, lo más grande que entre a esa altura. Los dos renglones van del mismo tamaño.
    let f = two ? 15 : 20; const set = () => { g.font = `900 ${f}px ${font}`; };
    e.lines.forEach((t, i) => { for (set(); f > 3 && g.measureText(t.toUpperCase()).width > room(g, e.shape, base + i * f - f * 0.72, base + i * f); f -= 0.5) g.font = `900 ${f - 0.5}px ${font}`; });
    set(); e.lines.forEach((t, i) => g.fillText(t.toUpperCase(), 50, base + i * f * 0.98));
    const y = base + (e.lines.length - 1) * f * 0.98 + 9.5; f = 6.6;
    for (set(); f > 3 && g.measureText(e.sub.toUpperCase()).width > room(g, e.shape, y - 4, y); f -= 0.3) g.font = `900 ${f - 0.3}px ${font}`;
    set(); g.globalAlpha = 0.9; g.fillText(e.sub.toUpperCase(), 50, y); g.globalAlpha = 1;
    g.restore();
}
