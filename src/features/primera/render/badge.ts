/* Dibuja los escudos de data/badges.ts en un lienzo. Lo del medio va siempre sobre un color pleno, para que se lea. */
import { readable, type BadgeShape, type Drawn, type Symbol } from '../data/badges.ts';
import { MARKS, sticks } from './emblem.ts';

type G = CanvasRenderingContext2D;
/** Los símbolos anchos van un poco más chicos. */
const WIDE: Partial<Record<Symbol, number>> = { corona: 0.88, ave: 0.86, olas: 0.8, toro: 0.92, picos: 0.9, sierras: 0.9, faro: 0.9 };
const T = Math.PI * 2, FONT = 'Outfit, Arial, sans-serif';
const path = (g: G, p: number[]) => { for (let i = 0; i < p.length; i += 2) if (i) g.lineTo(p[i], p[i + 1]); else g.moveTo(p[i], p[i + 1]); g.closePath(); };
const poly = (g: G, p: number[]) => { g.beginPath(); path(g, p); g.fill(); };
const dot = (g: G, x: number, y: number, r: number) => { g.beginPath(); g.arc(x, y, r, 0, T); g.fill(); };
const line = (g: G, w: number, p: number[]) => { g.lineWidth = w; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
/** El contorno alrededor del cero, dentro de ±48. */
function outline(g: G, s: BadgeShape) {
    g.beginPath();
    if (s === 'redondo') g.arc(0, 0, 46, 0, T);
    else if (s === 'hexagono') path(g, [0, -47, 41, -24, 41, 24, 0, 47, -41, 24, -41, -24]);
    else if (s === 'banderin') path(g, [-38, -45, 38, -45, 38, 26, 0, 47, -38, 26]);
    else if (s === 'recto') { g.moveTo(-39, -44); g.lineTo(39, -44); g.lineTo(39, 14); g.quadraticCurveTo(39, 38, 10, 41); g.quadraticCurveTo(3, 42, 0, 47); g.quadraticCurveTo(-3, 42, -10, 41); g.quadraticCurveTo(-39, 38, -39, 14); g.closePath(); }
    else if (s === 'punta') { g.moveTo(0, -47); g.quadraticCurveTo(20, -38, 40, -40); g.quadraticCurveTo(45, 18, 0, 47); g.quadraticCurveTo(-45, 18, -40, -40); g.quadraticCurveTo(-20, -38, 0, -47); g.closePath(); }
    else if (s === 'ovalo') g.ellipse(0, 0, 38, 47, 0, 0, T);
    else if (s === 'suizo') { g.moveTo(-40, -36); g.quadraticCurveTo(-20, -34, 0, -47); g.quadraticCurveTo(20, -34, 40, -36); g.bezierCurveTo(34, -10, 46, 24, 0, 47); g.bezierCurveTo(-46, 24, -34, -10, -40, -36); g.closePath(); }
    else if (s === 'cuadrado') { g.moveTo(-32, -44); g.lineTo(32, -44); g.quadraticCurveTo(42, -44, 42, -34); g.lineTo(42, 34); g.quadraticCurveTo(42, 44, 32, 44); g.lineTo(-32, 44); g.quadraticCurveTo(-42, 44, -42, 34); g.lineTo(-42, -34); g.quadraticCurveTo(-42, -44, -32, -44); g.closePath(); }
    else if (s === 'rombo') path(g, [0, -48, 46, -6, 0, 48, -46, -6]);
    else if (s === 'octogono') path(g, [-19, -46, 19, -46, 45, -19, 45, 19, 19, 46, -19, 46, -45, 19, -45, -19]);
    else if (s === 'olas') { g.moveTo(-40, -44); g.lineTo(-20, -34); g.lineTo(0, -46); g.lineTo(20, -34); g.lineTo(40, -44); g.lineTo(40, 2); g.bezierCurveTo(40, 26, 18, 39, 0, 47); g.bezierCurveTo(-18, 39, -40, 26, -40, 2); g.closePath(); }
    else { g.moveTo(-40, -44); g.lineTo(40, -44); g.lineTo(40, 0); g.bezierCurveTo(40, 26, 18, 39, 0, 47); g.bezierCurveTo(-18, 39, -40, 26, -40, 0); g.closePath(); }
}
/** Los que no están entre los símbolos de las competencias. Alrededor del cero y dentro de ±14. */
const OWN: Partial<Record<Symbol, (g: G, bg: string, rugby: boolean) => void>> = {
    // En hockey, los palos son los de jugar.
    palos: (g, bg, rugby) => { if (!rugby) { sticks(g, 1); return; } for (const x of [-8, 8]) { line(g, 2.4, [x, 14, x, -15]); g.fillRect(x - 2.8, 7, 5.6, 7.4); } line(g, 2.4, [-8, 3.5, 8, 3.5]); g.save(); g.translate(0, -5.5); g.rotate(-0.6); g.beginPath(); g.ellipse(0, 0, 4.6, 2.8, 0, 0, T); g.fill(); g.restore(); },
    huella: (g) => { g.beginPath(); g.moveTo(0, -1); g.bezierCurveTo(7, -1, 11, 6, 9, 10); g.bezierCurveTo(7, 14, 3, 11, 0, 11); g.bezierCurveTo(-3, 11, -7, 14, -9, 10); g.bezierCurveTo(-11, 6, -7, -1, 0, -1); g.fill(); for (const [x, y, r] of [[-11, -1.5, -0.5], [-4.6, -8.5, -0.15], [4.6, -8.5, 0.15], [11, -1.5, 0.5]]) { g.beginPath(); g.ellipse(x, y, 3.1, 4.7, r, 0, T); g.fill(); } },
    toro: (g, bg) => { for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 5, -4); g.quadraticCurveTo(s * 13, -4, s * 12, -14); g.quadraticCurveTo(s * 19, -1, s * 6, 2); g.closePath(); g.fill(); poly(g, [s * 6, 0, s * 13, 2.5, s * 6.5, 5]); } g.beginPath(); g.moveTo(-7, -6); g.quadraticCurveTo(0, -8.5, 7, -6); g.quadraticCurveTo(7.5, 3, 4.6, 9); g.quadraticCurveTo(4, 14, 0, 14); g.quadraticCurveTo(-4, 14, -4.6, 9); g.quadraticCurveTo(-7.5, 3, -7, -6); g.fill(); g.fillStyle = bg; for (const s of [-1, 1]) { poly(g, [s * 5, -0.5, s * 1.8, 1.4, s * 4.6, 2.2]); dot(g, s * 1.9, 10.6, 1); } },
    ave: (g) => { g.beginPath(); g.moveTo(0, -5); g.quadraticCurveTo(-7, -14, -17, -11); g.quadraticCurveTo(-15, -1, -5, 3.5); g.lineTo(-5, 12); g.lineTo(0, 8.5); g.lineTo(5, 12); g.lineTo(5, 3.5); g.quadraticCurveTo(15, -1, 17, -11); g.quadraticCurveTo(7, -14, 0, -5); g.fill(); dot(g, 0, -7.5, 3.3); poly(g, [2, -9.6, 7, -7, 2, -6]); },
    rayo: (g) => poly(g, [4, -15, -9, 2.5, -1.5, 2.5, -4, 15, 9, -3.5, 1.5, -3.5]),
    torre: (g, bg) => { poly(g, [-11, -13, -6, -13, -6, -9, -2.5, -9, -2.5, -13, 2.5, -13, 2.5, -9, 6, -9, 6, -13, 11, -13, 11, -4, 8, -1.5, 8, 9.5, 11, 13, -11, 13, -8, 9.5, -8, -1.5, -11, -4]); g.fillStyle = bg; g.beginPath(); g.arc(0, 6, 3.4, Math.PI, 0); g.lineTo(3.4, 13); g.lineTo(-3.4, 13); g.closePath(); g.fill(); },
    ancla: (g) => { g.lineWidth = 2.6; g.beginPath(); g.arc(0, -11, 3, 0, T); g.stroke(); line(g, 3.2, [0, -8, 0, 12]); line(g, 2.8, [-6, -4, 6, -4]); g.lineWidth = 3.2; g.beginPath(); g.arc(0, 1, 11, 0.12 * Math.PI, 0.88 * Math.PI); g.stroke(); for (const s of [-1, 1]) poly(g, [s * 13.5, 0.5, s * 13.8, 9, s * 6.8, 4.6]); },
    cruz: (g) => { for (let i = 0; i < 4; i++) { g.save(); g.rotate((i * T) / 4); poly(g, [-2, 0, -5.4, -14, 5.4, -14, 2, 0]); g.restore(); } dot(g, 0, 0, 3.4); },
    herradura: (g, bg) => { g.lineWidth = 6; g.beginPath(); g.moveTo(-7, 12); g.bezierCurveTo(-15, -2, -10, -11, 0, -11); g.bezierCurveTo(10, -11, 15, -2, 7, 12); g.stroke(); g.fillStyle = bg; for (const [x, y] of [[-10, 0], [-7.6, -7], [0, -11], [7.6, -7], [10, 0]]) dot(g, x, y, 1.15); },
};
/** Letras centradas en `y`, tan grandes como entren en `w` por `h`. */
function letters(g: G, t: string, y: number, w: number, h: number) {
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; let px = h * 1.4; g.font = `900 ${px}px ${FONT}`;
    px *= Math.min(1, w / g.measureText(t).width); g.font = `900 ${px}px ${FONT}`; const m = g.measureText(t);
    g.fillText(t, 0, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
}
/** Las imágenes subidas en este dispositivo, listas para dibujar. Las carga la pantalla. */
export const CRESTS = new Map<string, CanvasImageSource>();
/** Quién abre una imagen que todavía no está lista. Lo pone la pantalla: acá no se sabe dónde están guardadas. */
export const TRAER: { crest?: (id: string) => Promise<void> } = {};
/** Espera a que la imagen de un escudo esté lista. Si no lleva o ya está, no espera nada. */
export const conImagen = async (q: Drawn) => { if (q.img && !CRESTS.has(q.img)) await TRAER.crest?.(q.img); };
/** Ocupa un cuadro de `size`. */
export function drawBadge(g: G, q: Drawn, size: number, rugby = true) {
    const { a, b, edge } = q, bare = q.field === 'liso', small = size < 60, own = q.img && CRESTS.get(q.img);
    g.clearRect(0, 0, size, size);
    if (own) { g.save(); g.imageSmoothingQuality = 'high'; g.drawImage(own, size * 0.02, size * 0.02, size * 0.96, size * 0.96); g.restore(); return; }
    g.save(); g.scale(size / 100, size / 100); g.translate(50, 50);
    g.save(); outline(g, q.shape); g.clip();
    g.fillStyle = a; g.fillRect(-50, -50, 100, 100); g.fillStyle = b;
    if (q.field === 'mitades') g.fillRect(0, -50, 50, 100);
    if (q.field === 'bastones') for (const x of [-32, -8, 16, 40]) g.fillRect(x - 4, -50, 12, 100);
    if (q.field === 'aros') for (const y of [-30, -4, 22]) g.fillRect(-50, y - 2, 100, 13);
    if (q.field === 'banda') poly(g, [-50, -40, -50, -64, 50, 36, 50, 62]);
    if (q.field === 'cuartos') { g.fillRect(0, -50, 50, 50); g.fillRect(-50, 0, 50, 50); }
    if (q.field === 'faja') g.fillRect(-50, -14, 100, 32);
    // La cabecera, con las iniciales o las estrellas.
    const head = q.top === 'nada' ? 0 : 22, round = ['redondo', 'hexagono', 'ovalo', 'rombo', 'octogono', 'suizo'].includes(q.shape), y0 = round ? -36 : q.shape === 'punta' ? -38 : -44, base = y0 + head + (head ? 2 : 0);
    if (head) {
        const c = bare ? b : a, ink = readable(c, bare ? a : b); g.fillStyle = c; g.fillRect(-50, -50, 100, 50 + base); g.fillStyle = edge === c ? ink : edge; g.fillRect(-50, base, 100, 2.4); g.fillStyle = ink;
        const mid = (y0 + base) / 2 + 2;
        if (q.top === 'sigla') letters(g, q.text, mid, round ? 38 : 56, 14); else for (const x of round ? [-13, 0, 13] : [-19, 0, 19]) { g.save(); g.translate(x, mid); g.scale(0.44, 0.44); MARKS.estrella(g, ink, c, rugby); g.restore(); }
    }
    // Lo del medio. Sobre un fondo partido va en un disco pleno, así nunca se corta con el dibujo de atrás.
    const cy = head ? (base + 40) / 2 + (round ? -1 : -3) : round ? 0 : -3, r = head ? 23 : 28, letter = q.symbol === 'sigla', on = bare || q.field === 'faja' ? (q.field === 'faja' ? (letter ? b : a) : a) : a;
    const fy = q.field === 'faja' && letter ? 2 : cy;
    if (!bare && !(q.field === 'faja' && letter)) { g.fillStyle = edge === a ? readable(a, b) : edge; dot(g, 0, cy, r); g.fillStyle = a; dot(g, 0, cy, r - 2.6); }
    const ink = readable(on, b, a); g.fillStyle = g.strokeStyle = ink;
    if (letter) letters(g, q.text, fy, q.field === 'faja' ? 62 : bare ? (head ? 46 : 58) : (r - 4) * 1.66, q.field === 'faja' ? 22 : bare ? (head ? 25 : 30) : 21);
    else { g.save(); g.translate(0, fy); const k = (bare ? (head ? 1.6 : 2.05) : head ? 1.18 : 1.45) * (WIDE[q.symbol] ?? 1); g.scale(k, k); g.lineCap = 'butt'; const own = OWN[q.symbol]; if (own) own(g, on, rugby); else MARKS[q.symbol as keyof typeof MARKS](g, ink, on, rugby); g.restore(); }
    g.restore();
    // El borde: el color del club por dentro y un filo oscuro por fuera, para que no se pierda sobre blanco.
    outline(g, q.shape); g.lineJoin = 'round'; g.save(); g.clip(); g.strokeStyle = edge; g.lineWidth = small ? 9 : 8; g.stroke(); g.restore();
    outline(g, q.shape); g.strokeStyle = '#14201b'; g.lineWidth = small ? 3 : 2; g.stroke();
    g.restore();
}
