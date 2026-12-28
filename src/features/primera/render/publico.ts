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

/** Las telas van en el mismo lote que la gente: 8 es una bandera con su palo y 9, un trapo colgado de la baranda. */
export const BANDERA = 8, TRAPO = 9;
/** De quién es cada uno. Va en la esquina de la matriz, que en una carta no se usa. */
export const NADIE = 1, LOCAL = 2, VISITA = 3;
/** La ropa de calle: de la campera negra a la remera clara. Una tribuna de verdad es un mosaico, no una mancha oscura. */
export const ROPA: [number, number, number][] = [[0.09, 0.11, 0.17], [0.06, 0.06, 0.07], [0.17, 0.2, 0.28], [0.3, 0.31, 0.33], [0.78, 0.78, 0.76], [0.9, 0.9, 0.92], [0.7, 0.62, 0.5], [0.52, 0.13, 0.12], [0.2, 0.34, 0.56], [0.46, 0.36, 0.23], [0.24, 0.32, 0.22], [0.5, 0.62, 0.74], [0.66, 0.5, 0.22], [0.44, 0.46, 0.5], [0.5, 0.3, 0.36]];
export const PIEL: [number, number, number][] = [[0.95, 0.8, 0.68], [0.88, 0.69, 0.54], [0.76, 0.55, 0.4], [0.56, 0.38, 0.26], [0.36, 0.24, 0.17]];

/* Cada carta trae: a = ropa y qué es (6.9 sentado que no festeja, 7 sentado, 7.2 parado, 7.4 parado que puede dar la espalda), b = piel y un número propio,
 * y en el cuarto renglón de la matriz, el segundo color y de quién es. `goza` es quién festeja: 0 el local, 1 la visita, -1 los dos. */
export const CVS = `#version 300 es
layout(location=0) in vec3 p; layout(location=2) in mat4 M; layout(location=6) in vec4 a; layout(location=7) in vec4 b;
uniform mat4 VP; uniform vec3 eye; uniform float time, hype, goza, night;
out vec2 U, Q; out vec3 P; flat out vec3 A, B, O, D; flat out vec4 F; out float W;
void main(){
  float s = length(M[1].xyz), ph = b.w, de = M[3].w; vec3 o = M[3].xyz, w; A = a.rgb; B = b.rgb; D = vec3(M[0].w, M[1].w, M[2].w); O = vec3(0.); U = vec2(0.); W = p.y;
  float fire = hype*(goza < -.5 ? 1. : de < 1.5 ? (goza > .5 ? .15 : 1.) : abs(de-2.-goza) < .5 ? 1. : .12)*(a.w < 6.95 ? 0. : 1.);
  if (a.w > 7.7) {
    Q = vec2(p.x+.5, p.y); F = vec4(a.w, ph, time*(4.5+fract(ph*7.)*2.)+ph*40., 0.);
    if (a.w > 8.5) w = (M*vec4(p.xy, 0., 0.)).xyz + o;
    else {
      // La bandera va y viene sobre la cabeza del que la lleva; con la tribuna encendida, más.
      float k = sin(time*(1.3+fract(ph*3.)+fire)+ph*40.)*(.22+.4*fire), m = fract(ph*11.) < .5 ? -1. : 1.; vec2 e = normalize(eye.xz-o.xz); vec3 r = vec3(e.y, 0., -e.x);
      vec3 d = vec3(0.,1.,0.)*cos(k)+r*sin(k), q = (r*cos(k)-vec3(0.,1.,0.)*sin(k))*m; w = o+d*(p.y*s)+q*(Q.x*s*.8);
    }
    P = w; gl_Position = VP*vec4(w,1.); return;
  }
  float stand = step(7.1, a.w), kind = fract(ph*61.7); vec3 E = eye-o; vec2 e = normalize(E.xz); float back = a.w > 7.3 ? step(dot(e, normalize(M[2].xz)), -.1) : 0.;
  // Con la tribuna encendida se paran y levantan los brazos.
  float wild = step(fract(ph*13.7), .03+fire*.8)*step(6.95, a.w); stand = max(stand, max(step(.86, fract(ph*5.3)), wild*step(.4,fire)));
  float cell = wild > .5 && a.w < 7.3 ? 6.+step(.5,kind) : floor(kind*6.);
  // Vistos bien de arriba se acuestan un poco, para no quedar de canto.
  vec3 V = normalize(E), up = normalize(vec3(0.,1.,0.)-V*V.y*.55);
  // Los de la barra saltan juntos todo el partido; el resto, cada uno a su ritmo cuando pasa algo.
  float barra = step(7.15, a.w)*step(a.w, 7.3)*step(1.5, de);
  o.y += abs(sin(time*(5.+fract(ph*7.)*3.)+ph*6.28))*.32*fire*step(a.w,7.1) + abs(sin(time*4.4+o.x*.05+ph*.7))*(.1+.2*fire)*barra;
  o.xz += vec2(e.y,-e.x)*sin(time*(.5+fract(ph*3.7))+ph*40.)*.035;
  w = o + vec3(e.y,0.,-e.x)*(p.x*s) + up*(p.y*s*2.);
  float m = fract(ph*97.) < .5 ? -1. : 1.; U = vec2((cell+.5+p.x*m*.98)/8., (stand+1.-p.y)*.5); P = w; float r = fract(ph*31.3), j = fract(ph*17.9);
  // Pelo y pantalón van en el mismo color de la lámina: arriba, uno; abajo, el otro.
  O = p.y > .5 ? (r < .4 ? vec3(.06,.045,.035) : r < .75 ? vec3(.16,.1,.065) : r < .9 ? vec3(.36,.27,.17) : vec3(.42,.41,.4)) : (j < .45 ? vec3(.09,.11,.17) : j < .75 ? vec3(.05) : j < .9 ? vec3(.2,.24,.33) : vec3(.36,.31,.24));
  // De noche, cada tanto, el fogonazo de un teléfono.
  float flash = night*step(fract(ph*517.3+floor(time*9.+ph*9.)*.618), .0004+.003*fire);
  // Qué lleva puesto del club: aros, mitades o lisa; y la bufanda, al cuello o estirada arriba de la cabeza.
  float club = step(1.5, de)*step(1.5, abs(a.w-7.4)*20.), h = fract(ph*43.1); Q = vec2(p.x*m, stand);
  F = vec4(0., club*(h < .3 ? 1. : h < .42 ? 2. : 0.), club*step(.5, fract(ph*71.9))*(cell > 6.5 && stand > .5 ? 2. : 1.), flash+back*2.);
  gl_Position = VP*vec4(w,1.);
}`;
export const cfs = (roof: string) => `#version 300 es
precision highp float; in vec2 U, Q; in vec3 P; flat in vec3 A, B, O, D; flat in vec4 F; in float W; out vec4 C;
uniform sampler2D crowd; uniform vec3 L, sun, amb, eye, fog; uniform float haze, night;${roof}${POOL}
void main(){
  float d = length(eye-P), tall = 1.; vec3 c, more = vec3(0.);
  if (F.x > 7.5) {
    // La tela: el dibujo sale de dos colores y un número. Sin letras.
    float t = F.y, v = Q.y, u = Q.x, fold; c = A;
    if (F.x > 8.5) { fold = sin(u*17.+t*50.+F.z*.25); if (v < .05+.04*sin(u*9.+t*30.)) discard; }
    else {
      if (u < .035) { C = vec4(vec3(.62)*(amb*.6+sun*.3), 1.); return; }
      fold = sin(u*7.5-F.z); v = (v-.045*u*fold-.5)/.42; if (v < 0. || v > 1. || u > .93+.05*sin(v*4.-F.z*.8)) discard;
    }
    float k = t < .28 ? step(.34,v)*step(v,.67) : t < .46 ? step(.5,u) : t < .62 ? step(abs(v-u),.17) : t < .78 ? max(step(abs(v-.5),.1), step(abs(u-.42),.07)) : t < .9 ? step(length((vec2(u,v)-vec2(.5))*vec2(1.5,1.)), .3) : step(.5, fract(v*2.5));
    c = mix(c, D, k)*(.84+.2*fold);
  } else {
    vec4 t = texture(crowd, U, .35); float neck = Q.y > .5 ? .71 : .5, line = step(.5, fract(W*13.)), x = Q.x;
    // La bufanda estirada va entre las dos manos, donde la lámina está vacía.
    if (F.z > 1.5 && W > .885 && W < .955 && abs(x) < .33) c = mix(A, D, step(.5, fract(x*6.)));
    else {
      if (t.a < .45) discard; vec3 k = t.rgb/max(t.a,.01), cloth = F.y > 1.5 ? mix(A, D, step(0.,x)) : F.y > .5 ? mix(A, D, line) : A;
      if (F.z > .5 && F.z < 1.5 && W < neck+.015 && W > neck-.2 && (W > neck-.04 ? abs(x) < .12 : abs(x-.05) < .04)) cloth = mix(D, A, step(.5, fract(W*22.)));
      // De espaldas, donde iba la cara va el pelo.
      c = cloth*k.r + (F.w > 1.5 && W > .6 ? O : B)*k.g + O*k.b;
    }
    if (mod(F.w, 2.) > .5) more = vec3(3.,3.1,3.4)*smoothstep(.12,.02, length(vec2(x-.04, (W-neck+.02)*2.)));
    tall = .46+.54*smoothstep(0.,.5,W);
  }
  float sunny = night > .5 ? .56*pool(P*1.05) : .86*(1.-.8*roof(P,L));
  c *= (amb*.66 + sun*sunny*.78)*tall;
  C = vec4(mix(c+more, fog, smoothstep(70.,260.,d*haze)*.75), 1.);
}`;

/* ---------- carteles ---------- */
/** Cuántas leyendas entran en la lámina de los carteles: las ocho de siempre y ocho marcas. */
export const LEYENDAS = 16;
/** Marcas inventadas: las mismas que ofrecen patrocinio en la carrera (season/office.ts). Fondo, tinta y qué dibujito llevan. */
const MARCAS: [string, string, string, number][] = [
    ['Bodega Tres Lomas', '#4a1030', '#f4d9b0', 0], ['Aguas del Valle', '#e9f6fb', '#0a6fa8', 1], ['Seguros Horizonte', '#0b2a6b', '#ffffff', 2], ['Molinos del Sur', '#f0b323', '#3a2208', 3],
    ['Transportes del Litoral', '#0d7a4f', '#ffffff', 4], ['Óptica Central', '#111318', '#5fe0d0', 5], ['Turismo Cordillera', '#e4572e', '#ffffff', 0], ['Lácteos El Ombú', '#ffffff', '#1f6b3a', 1],
];
/** La lámina: una leyenda por renglón. `k` la achica para los equipos modestos. */
export function paintSigns(rows: [string, string][], ink: (bg: string) => string, k = 1): HTMLCanvasElement {
    const c = document.createElement('canvas'); c.width = 1024 * k; c.height = LEYENDAS * 128 * k; const g = c.getContext('2d')!; g.scale(k, k); g.textBaseline = 'middle';
    const fit = (s: string, x: number, y: number, wide: number, px: number, style = '') => { do g.font = `${style}900 ${px}px Outfit, Arial, sans-serif`; while (g.measureText(s).width > wide && --px > 30); g.fillText(s, x, y); return g.measureText(s).width; };
    rows.forEach(([t, bg], i) => { g.fillStyle = bg; g.fillRect(0, i * 128, 1024, 128); g.fillStyle = ink(bg); g.textAlign = 'center'; fit(t.toUpperCase(), 512, i * 128 + 69, 940, 92); });
    MARCAS.forEach(([t, bg, fg, dib], i) => {
        const y = (rows.length + i) * 128; g.save(); g.beginPath(); g.rect(0, y, 1024, 128); g.clip(); g.fillStyle = bg; g.fillRect(0, y, 1024, 128); g.translate(94, y + 64); g.fillStyle = g.strokeStyle = fg; g.lineWidth = 11; g.lineCap = g.lineJoin = 'round'; g.beginPath();
        // El dibujito: lomas, gota, horizonte, aspas, ruta y lente.
        if (dib === 0) { g.moveTo(-54, 36); g.lineTo(-20, -24); g.lineTo(4, 14); g.lineTo(22, -10); g.lineTo(54, 36); g.closePath(); g.fill(); }
        else if (dib === 1) { g.moveTo(0, -46); g.bezierCurveTo(44, 4, 34, 44, 0, 44); g.bezierCurveTo(-34, 44, -44, 4, 0, -46); g.fill(); }
        else if (dib === 2) { g.arc(0, 10, 32, Math.PI, 0); g.fill(); g.beginPath(); g.moveTo(-50, 28); g.lineTo(50, 28); g.stroke(); }
        else if (dib === 3) { for (let q = 0; q < 4; q++) { g.rotate(Math.PI / 2); g.moveTo(6, 6); g.lineTo(44, 10); g.lineTo(38, 30); g.closePath(); } g.fill(); }
        else if (dib === 4) { g.moveTo(-50, 26); g.lineTo(-8, 26); g.lineTo(16, -26); g.lineTo(52, -26); g.stroke(); }
        else { g.arc(-22, 0, 24, 0, 7); g.moveTo(48, 0); g.arc(26, 0, 22, 0, 7); g.stroke(); }
        g.restore(); g.textAlign = 'left'; g.fillStyle = fg; fit(i % 2 ? t : t.toUpperCase(), 176, y + 68, 800, 84, i % 3 === 1 ? 'italic ' : '');
    });
    return c;
}
export const AVS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec2 uv; uniform mat4 VP; out vec2 u; out vec3 P; void main(){ u=uv; P=p; gl_Position=VP*vec4(p,1.); }`;
/** `led` es cuánta luz propia tienen: cero son chapas pintadas. `piso` es su reflejo sobre el pasto. */
export const AFS = `#version 300 es
precision highp float; in vec2 u; in vec3 P; out vec4 C; uniform sampler2D ads; uniform vec3 lit, fog, eye; uniform float haze, led, time, piso;
void main(){
  float N = ${LEYENDAS}., v = u.y*N, row = floor(v), y = v-row, d = length(eye-P), x = u.x;
  if (led < .01) {
    // Las chapas quedan apenas separadas entre sí.
    if (piso < .01) { x = (x-.5)*1.028+.5; if (x < 0. || x > 1.) discard; } C = vec4(mix(texture(ads, vec2(x,u.y)).rgb*lit, fog, smoothstep(70.,260.,d*haze)*.75),1.); return;
  }
  // Cada siete segundos cambia la leyenda, rodando hacia arriba. Una de cada tres veces, toda la vuelta muestra la misma.
  float t = time/7., n = floor(t), roll = smoothstep(.92,1.,fract(t)), yy = y+roll; if (yy >= 1.) { yy -= 1.; n += 1.; }
  float r = mod(n, 3.) > 1.5 ? mod(n*5.+8., N) : mod(row+n*3., N); vec2 at = vec2(x, (r+clamp(yy,.02,.98))/N);
  if (piso > .01) { vec3 c = textureLod(ads, at, 5.).rgb; float f = 1.-y; C = vec4(c*f*f*led*piso, 0.); return; }
  vec3 c = textureGrad(ads, at, dFdx(u), dFdy(u)).rgb;
  // De cerca se ven los puntos de luz.
  vec2 g = vec2(P.x+P.z, P.y)*22., f = fract(g)-.5; float near = 1.-smoothstep(.25,.6, max(fwidth(g.x), fwidth(g.y))); c *= 1.+near*(.5-smoothstep(.05,.24,dot(f,f))*.9);
  C = vec4(mix((c*c*.25+c*.8+.012)*led, fog, smoothstep(70.,260.,d*haze)*.5), 1.);
}`;
