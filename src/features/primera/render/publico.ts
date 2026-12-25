/*
 * El público: cada uno es una figura pintada que mira a la cámara, dos triángulos en vez de un muñeco. Por lo que costaba uno
 * entran varios, y a la distancia de juego una masa apretada, oscura y apenas fuera de foco es lo que se ve en una tribuna.
 * La lámina se pinta al vuelo: el rojo es la ropa de arriba, el verde la piel y el azul el pelo y el pantalón.
 */
import { POOL } from './cancha.ts';

/** Figuras por fila en la lámina y su tamaño. Arriba, sentados; abajo, parados. */
const COLS = 8, CW = 128, CH = 256;
export function paintCrowd(): HTMLCanvasElement {
    const c = document.createElement('canvas'); c.width = COLS * CW; c.height = CH * 2; const g = c.getContext('2d')!; g.lineCap = g.lineJoin = 'round';
    const ink = (ch: 0 | 1 | 2, v: number) => { const k = Math.round(Math.max(0, Math.min(1, v)) * 255); return `rgb(${ch === 0 ? k : 0},${ch === 1 ? k : 0},${ch === 2 ? k : 0})`; };
    let s = 5; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let row = 0; row < 2; row++) for (let i = 0; i < COLS; i++) {
        const sit = row === 0, up = i >= 6, hip = sit ? 0.5 : 0.92, sh = hip + 0.5, lean = (rnd() - 0.5) * 0.06, wide = 0.205 + rnd() * 0.03, turn = (rnd() - 0.5) * 0.05;
        g.save(); g.translate(i * CW + CW / 2, (row + 1) * CH - 3); g.scale(CW, -CW);
        const line = (pts: [number, number][], w: number, ch: 0 | 1 | 2, v: number) => { g.strokeStyle = ink(ch, v); g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
        const limb = (pts: [number, number][], w: number, ch: 0 | 1 | 2, v: number) => { line(pts, w + 0.035, ch, v * 0.42); line(pts, w, ch, v * 0.8); line(pts.map(([x, y]) => [x - w * 0.14, y + 0.01] as [number, number]), w * 0.45, ch, v); };
        // Piernas: sentado, los muslos vienen hacia adelante y tapan la cintura.
        for (const q of [-1, 1]) {
            const x = q * (0.095 + rnd() * 0.03);
            if (sit) { limb([[x * 1.25, hip], [x * 1.35, 0.04]], 0.115, 2, 0.62); limb([[x, hip + 0.06], [x * 1.25, hip - 0.02]], 0.16, 2, 0.95); } else limb([[x * 0.8, hip], [x, 0.5], [x * 1.05, 0.05]], 0.15, 2, 0.8);
            line([[x * (sit ? 1.35 : 1.05), 0.03], [x * (sit ? 1.45 : 1.2), 0.025]], 0.07, 2, 0.3);
        }
        // Torso: hombros redondos, más luz arriba y pliegues hacia la cintura.
        const top = g.createLinearGradient(0, hip, 0, sh); top.addColorStop(0, ink(0, 0.42)); top.addColorStop(0.55, ink(0, 0.72)); top.addColorStop(1, ink(0, 1));
        const body = () => { g.beginPath(); g.moveTo(-0.165, hip - 0.02); g.quadraticCurveTo(-0.17, hip + 0.22, -wide + lean, sh - 0.09); g.quadraticCurveTo(-wide + lean + 0.01, sh, -0.07 + lean, sh + 0.035); g.lineTo(0.07 + lean, sh + 0.035); g.quadraticCurveTo(wide + lean - 0.01, sh, wide + lean, sh - 0.09); g.quadraticCurveTo(0.17, hip + 0.22, 0.165, hip - 0.02); g.closePath(); };
        body(); g.fillStyle = top; g.fill(); g.save(); g.clip();
        for (let k = 0; k < 7; k++) line([[(rnd() - 0.5) * 0.36, hip + rnd() * 0.3], [(rnd() - 0.5) * 0.36, hip + rnd() * 0.4]], 0.02 + rnd() * 0.025, 0, rnd() < 0.5 ? 0.38 : 0.85);
        if (i % 3 === 0) line([[lean, sh], [0.01, hip]], 0.012, 0, 0.2); // el cierre de la campera
        g.restore();
        // Cuello y cabeza, con el pelo o el gorro.
        const hx = lean * 1.4 + turn, hy = sh + 0.19; line([[lean, sh - 0.005], [hx, hy - 0.06]], 0.085, 1, 0.5);
        g.fillStyle = ink(2, 0.5); g.beginPath(); g.ellipse(hx, hy + 0.015, 0.093, 0.122, 0, 0, 7); g.fill();
        if (i % 4 === 1) { line([[hx - 0.065, hy], [hx - 0.08, sh + 0.0]], 0.06, 2, 0.55); line([[hx + 0.065, hy], [hx + 0.08, sh + 0.0]], 0.06, 2, 0.5); }
        const face = g.createLinearGradient(hx - 0.08, 0, hx + 0.08, 0); face.addColorStop(0, ink(1, 1)); face.addColorStop(0.6, ink(1, 0.86)); face.addColorStop(1, ink(1, 0.55));
        g.fillStyle = face; g.beginPath(); g.ellipse(hx + turn * 0.3, hy - 0.018, 0.073, 0.095, 0, 0, 7); g.fill();
        line([[hx - 0.045, hy + 0.012], [hx + 0.045, hy + 0.012]], 0.02, 1, 0.5); line([[hx - 0.022, hy - 0.062], [hx + 0.022, hy - 0.062]], 0.014, 1, 0.45); line([[hx, hy], [hx + 0.004, hy - 0.03]], 0.012, 1, 0.7);
        g.save(); g.beginPath(); g.rect(hx - 0.2, hy + 0.035, 0.4, 0.2); g.clip(); g.fillStyle = i % 5 === 2 ? ink(0, 0.8) : ink(2, 0.95); g.beginPath(); g.ellipse(hx, hy + 0.018, 0.092, 0.12, 0, 0, 7); g.fill(); g.restore();
        // Brazos: cruzados, en los bolsillos, con el teléfono, aplaudiendo o arriba.
        const pose = up ? 9 : i % 6;
        for (const q of [-1, 1]) {
            const a: [number, number] = [q * (wide - 0.035) + lean, sh - 0.075]; let e: [number, number], h: [number, number];
            if (pose === 9) { e = [q * (wide + 0.1), sh + 0.1 + rnd() * 0.05]; h = [q * (wide + (i === 6 ? 0.02 : 0.12)), sh + 0.36 + rnd() * 0.06]; }
            else if (pose === 0) { e = [q * (wide + 0.02), sh - 0.33]; h = [-q * 0.07, sh - 0.28 - (q > 0 ? 0.03 : 0)]; }
            else if (pose === 1) { e = [q * (wide + 0.04), sh - 0.34]; h = [q * 0.13, hip + 0.02]; }
            else if (pose === 2) { e = [q * (wide + 0.03), sh - 0.32]; h = [q * 0.035, sh - 0.14]; }
            else if (pose === 3) { e = [q * (wide + 0.05), sh - 0.3]; h = q > 0 ? [0.05, sh + 0.06] : [-0.12, hip]; }
            else if (pose === 4) { e = [q * (wide + 0.05), sh - 0.32]; h = [q * 0.02, hip + 0.09]; }
            else { e = [q * (wide + 0.02), sh - 0.32]; h = [q * (wide - 0.01), hip - 0.04]; }
            limb([a, e, h], 0.082, 0, q < 0 ? 0.95 : 0.8); line([h, [h[0], h[1] + 0.012]], 0.06, 1, 0.85);
        }
        g.restore();
    }
    return c;
}

export const CVS = `#version 300 es
layout(location=0) in vec3 p; layout(location=2) in mat4 M; layout(location=6) in vec4 a; layout(location=7) in vec4 b;
uniform mat4 VP; uniform vec3 eye; uniform float time, hype;
out vec2 U; out vec3 P; flat out vec3 A, B, O; flat out float F; out float W;
void main(){
  float s = length(M[1].xyz), ph = b.w, stand = step(7.1, a.w), kind = fract(ph*61.7);
  vec3 o = M[3].xyz, E = eye-o; vec2 e = normalize(E.xz); F = a.w > 7.3 ? step(dot(e, normalize(M[2].xz)), -.1) : 0.;
  // Con la tribuna encendida se paran y levantan los brazos.
  float wild = step(fract(ph*13.7), .03+hype*.75); stand = max(stand, max(step(.86, fract(ph*5.3)), wild*step(.4,hype)));
  float cell = wild > .5 && a.w < 7.3 ? 6.+step(.5,kind) : floor(kind*6.);
  // Vistos bien de arriba se acuestan un poco, para no quedar de canto.
  vec3 V = normalize(E), up = normalize(vec3(0.,1.,0.)-V*V.y*.55);
  o.y += abs(sin(time*(5.+fract(ph*7.)*3.)+ph*6.28))*.3*hype*step(a.w,7.1);
  vec3 w = o + vec3(e.y,0.,-e.x)*(p.x*s) + up*(p.y*s*2.);
  U = vec2((cell+.5+p.x*(fract(ph*97.) < .5 ? -.98 : .98))/${COLS}., (stand+1.-p.y)*.5); W = p.y; P = w; A = a.rgb; B = b.rgb; float r = fract(ph*31.3), j = fract(ph*17.9);
  // Pelo y pantalón van en el mismo color de la lámina: arriba, uno; abajo, el otro.
  O = p.y > .5 ? (r < .4 ? vec3(.06,.045,.035) : r < .75 ? vec3(.16,.1,.065) : r < .9 ? vec3(.36,.27,.17) : vec3(.42,.41,.4)) : (j < .45 ? vec3(.09,.11,.17) : j < .75 ? vec3(.05) : j < .9 ? vec3(.2,.24,.33) : vec3(.36,.31,.24));
  gl_Position = VP*vec4(w,1.);
}`;
export const cfs = (roof: string) => `#version 300 es
precision highp float; in vec2 U; in vec3 P; flat in vec3 A, B, O; flat in float F; in float W; out vec4 C;
uniform sampler2D crowd; uniform vec3 L, sun, amb, eye, fog; uniform float haze, night;${roof}${POOL}
void main(){
  float d = length(eye-P); vec4 t = texture(crowd, U, .35); if (t.a < .45) discard; vec3 k = t.rgb/max(t.a,.01);
  // De espaldas, donde iba la cara va el pelo.
  vec3 c = A*k.r + (F > .5 && W > .6 ? O : B)*k.g + O*k.b;
  float sunny = night > .5 ? .42*pool(P*1.15) : .8*(1.-.85*roof(P,L));
  c *= (amb*.62 + sun*sunny*.75)*(.42+.58*smoothstep(0.,.5,W));
  C = vec4(mix(c, fog, smoothstep(70.,260.,d*haze)*.75), 1.);
}`;
