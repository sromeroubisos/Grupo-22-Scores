/*
 * El partido con lluvia: el cielo gris, el piso mojado que se embarra, las gotas y lo que salpican. La escena la crea solo
 * si llueve; en seco nada de esto se arma ni se dibuja, y el piso y el cielo usan los programas de siempre.
 * Las gotas son un lote fijo que la placa mueve sola con el reloj: por cuadro van una llamada de dibujo y unos números.
 */
import type { Light, Quality } from './scene.ts';
import type { M4, RGB } from './figure.ts';

/** Cuántas gotas y cuántas salpicaduras en cada nivel. En la baja, las gotas y nada más. */
export const GOTAS: Record<Quality, { cae: number; salpica: number }> = { alta: { cae: 2600, salpica: 240 }, media: { cae: 1500, salpica: 110 }, baja: { cae: 600, salpica: 0 } };
/** De acá no pasa ningún nivel: es lo que se le suma a cada cuadro y lo que ocupa en la placa. */
export const TOPE = { llamadas: 1, vertices: 12000, bytes: 128 * 1024 };
const CAE = GOTAS.alta.cae, SALPICA = GOTAS.alta.salpica;
/** Qué parte del lote se dibuja. Las salpicaduras van primero y las gotas después: cada nivel es un tramo corrido alrededor de la unión, y con uno solo alcanza. Con `calma` (el que pidió menos movimiento) no cae nada. */
export function tramo(q: Quality, calma = false): { desde: number; n: number } { const { cae, salpica } = GOTAS[q]; return calma ? { desde: 0, n: 0 } : { desde: SALPICA - salpica, n: salpica + cae }; }
/** El lote: cuatro esquinas por gota, con el mismo azar en las cuatro. El azar es propio y siempre igual. */
export function lote(): { v: Uint16Array; i: Uint16Array } {
    const n = SALPICA + CAE, v = new Uint16Array(n * 16), i = new Uint16Array(n * 6); let s = 29; const azar = () => { s = (s * 16807) % 2147483647; return s % 65536; };
    for (let g = 0; g < n; g++) { const a = [azar(), azar(), azar(), azar()], o = g * 4; for (let k = 0; k < 4; k++) v.set(a, (o + k) * 4); i.set([o, o + 1, o + 2, o + 2, o + 1, o + 3], g * 6); }
    return { v, i };
}

/** Lo que tardan el barro y los charcos en juntarse, en segundos de juego: a los dos minutos va la mitad. */
const JUNTA = 160;
export const embarrado = (seg: number) => 1 - Math.exp(-Math.max(0, seg) / JUNTA);
/** Lo que la lluvia le suma a la ropa: ensucia como la cancha más pelada y un poco más, y empapa de a poco. Van a `Wear.feed`. */
export const MANCHA = 1.3, EMPAPA = 0.006;
/** Con agua en el aire lo lejano se pierde antes. */
export const BRUMA = 1.5;
/** El tinte de los blancos en la imagen final: frío. */
export const FRIO: [number, number, number] = [0.97, 1, 1.04];

/** La misma hora con el cielo tapado. De día el sol queda atrás de las nubes: poca luz directa, mucha pareja y todo al gris. De noche siguen mandando las torres y cambia el aire. */
export function nublado(l: Light, noche: boolean): Light {
    const gris = (c: RGB, k: number, por: number) => { const m = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; return c.map((v) => (v + (m - v) * k) * por) as RGB; };
    return noche ? { ...l, sun: gris(l.sun, 0, 0.94), amb: gris(l.amb, 0.3, 1), fog: [0.1, 0.12, 0.17], top: [0.035, 0.042, 0.062] }
        : { ...l, sun: gris(l.sun, 0.85, 0.4), amb: gris(l.amb, 0.55, 1.42), fog: gris(l.fog, 0.8, 0.8), top: gris(l.top, 0.75, 1) };
}

/** El cielo tapado, en lugar del sol, las nubes sueltas y las estrellas. Hace menos cuentas que el despejado. */
export const TAPADO = `  vec2 q = d.xz/(k+.12)*.8 + time*.006; float n = ns(q)*.5+ns(q*2.1+4.)*.3+ns(q*4.3+9.)*.2; c *= 1.+(n-.5)*.6*smoothstep(.0,.2,k);
`;
/** Lo que le pasa al piso. Usa las manchas que cancha.ts ya leyó: ni una textura más. `agua` es cuánto se embarró, de 0 a 1. */
export const MOJADO = {
    pide: `
uniform float agua;`,
    piso: `  // Lluvia: el agua oscurece todo; en el pasto se hace barro donde más se juega, y en lo más hondo quedan charcos.
  float hondo = big.b*.45+mid.a*.35+fine.g*.2, trajin = exp(-w.y*w.y/420.)*(in_ ? 1. : .4), charco = smoothstep(0.,.07, hondo-.7+agua*(.03+.08*trajin));
  if (grass > .5) { float barro = smoothstep(0.,.17, hondo-.66+agua*(.05+.13*trajin)+.07*bad); c = mix(c*vec3(.82,.88,.78), vec3(.2,.155,.1)*(.75+.5*blade), max(barro*.72, bare*.6)); }
  else c *= .84;
  c *= 1.-.3*charco;
`,
    brillo: `  // El cielo se refleja más cuanto más de costado se mira, y fuerte en los charcos. De noche mandan las torres.
  float ras = pow(1.-E.y, 3.), moja = min(ras*.2+charco*(.12+.75*ras), .62)*(wet > .01 ? .5 : 1.)*(1.-.2*lampw.w); c = mix(c, mix(fog*.95, sun*.33, lampw.w), moja);
  if (lampw.w > .5 && wet < .01) {
    vec3 lomo = normalize(vec3((fine.g-.5)*.2, 1., (mid.g-.5)*.2)), h = max(vec3(dot(normalize(L+E),lomo), dot(normalize(L2+E),lomo), dot(normalize(L3+E),lomo)), 0.);
    c += sun*dot((pow(h, vec3(90.))*(.12+.5*charco)+pow(h, vec3(14.))*.05)*lamp, lampw.xyz)*fall;
  }
`,
};

/** La caja de aire con gotas, delante de la cámara, y el pedazo de piso donde salpica, en metros. Las gotas están quietas en el mundo, no pegadas a la pantalla: si la cámara se mueve, quedan atrás. */
const CAJA = [28, 16, 28], LEJOS = 13, PISO = 34;
/** Hacia dónde caen, en metros por segundo, y cuánto dura la estela. */
const CAIDA = [1.4, -9, 0.6], ESTELA = 0.045;
const f1 = (v: number) => (Number.isInteger(v) ? `${v}.` : `${v}`);
export const GOTA_VS = `#version 300 es
precision highp float;
layout(location=0) in vec4 p; uniform mat4 VP; uniform vec4 pelota; uniform vec3 foco, rr, trazo; uniform vec2 px, suelo; uniform float reloj;
out vec2 U; flat out vec2 A;
void main(){
  int k = gl_VertexID & 3; vec2 e = vec2(float(k & 1)*2.-1., float(k >> 1)*2.-1.); U = e; A = vec2(0.); gl_Position = vec4(0.,0.,-9.,1.);
  if (gl_VertexID < ${SALPICA * 4}) {
    // Lo que salpica: cada vez en otro lugar. En el sintético es un aro que se abre; en el pasto, una pizca que salta.
    float ph = reloj*(1.5+p.w)+p.y*9., n = floor(ph), t = ph-n; vec2 g = suelo+mod(fract(p.xz+n*vec2(.618,.382))*${f1(PISO)}-suelo, ${f1(PISO)})-${f1(PISO / 2)}; vec3 w = vec3(g.x, .03, g.y);
    if (trazo.z > .5) w.xz += e*(.03+.13*t); else { w += rr*(e.x*(.012+.02*t)); w.y += (e.y*.5+.5)*.13*sin(t*3.1416); }
    A = vec2((1.-t)*.9, trazo.z); gl_Position = VP*vec4(w,1.); return;
  }
  vec3 caja = vec3(${CAJA.map(f1).join(',')}), v = vec3(${f1(CAIDA[0])}, ${f1(CAIDA[1])}-2.*p.w, ${f1(CAIDA[2])}), a = foco+mod(p.xyz*caja+v*reloj-foco, caja)-caja*.5;
  vec4 q = VP*vec4(a,1.), r = VP*vec4(a+v*${ESTELA},1.); if (min(q.w,r.w) < 1.) return;
  // El ancho va en píxeles: de lejos no baja de un hilo, y lo que le falta de fino se lo saca de fuerza.
  vec2 d = (r.xy/r.w-q.xy/q.w)/px, lado = normalize(vec2(-d.y,d.x)+1e-5); float z = q.w, ancho = trazo.x/z, hilo = max(ancho, trazo.y), fuerza = min(ancho/trazo.y, 1.)*smoothstep(1.,3.5,z)*(1.-smoothstep(15.,27.,z));
  // Delante de la pelota no se dibuja ninguna.
  if (z < pelota.z) fuerza *= smoothstep(.02,.08, length((q.xy/q.w-pelota.xy)*vec2(pelota.w,1.)));
  A = vec2(fuerza, 0.); vec4 o = e.y < 0. ? q : r; o.xy += lado*(e.x*hilo)*px*o.w; gl_Position = o;
}`;
export const GOTA_FS = `#version 300 es
precision highp float; in vec2 U; flat in vec2 A; out vec4 C; uniform vec4 tinte;
void main(){ float r = length(U), k = A.y > .5 ? smoothstep(.5,.78,r)*(1.-smoothstep(.82,1.,r)) : 1.-U.y*U.y; C = vec4(tinte.rgb, A.x*k*tinte.w); }`;

type Prog = { p: WebGLProgram; u: (n: string) => WebGLUniformLocation | null };
/** Lo que hace falta saber del cuadro: la cámara (ojo, hacia dónde mira, su derecha y la mitad de lo que abre), dónde está la pelota y qué se mira. */
export interface Toma { VP: M4; ojo: number[]; ff: number[]; rr: number[]; tan: number; w: number; h: number; pelota: { x: number; y: number; z: number }; mira: number[]; noche: boolean; /** El piso es una alfombra: salpica en aros. */ liso: boolean }
export class Lluvia {
    /** Cuánto se embarró la cancha, de 0 a 1. */ barro = 0;
    private seg = 0; private reloj = 0; private arma: { prog: Prog; vao: WebGLVertexArrayObject } | null = null;
    private gl: WebGL2RenderingContext; private make: (vs: string, fs: string) => Prog; private calma: boolean;
    constructor(gl: WebGL2RenderingContext, make: (vs: string, fs: string) => Prog, calma = false) { this.gl = gl; this.make = make; this.calma = calma; }
    /** Pasa un rato de partido: se junta más barro. */
    pasa(dt: number) { this.seg += Math.max(0, dt); this.barro = embarrado(this.seg); }
    private lista() {
        const gl = this.gl, { v, i } = lote(), vao = gl.createVertexArray()!; gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.UNSIGNED_SHORT, true, 8, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, i, gl.STATIC_DRAW); gl.bindVertexArray(null);
        return (this.arma = { prog: this.make(GOTA_VS, GOTA_FS), vao });
    }
    /** Las gotas, encima de todo lo demás y sin tapar la profundidad. `dt` en cero las deja quietas: es la pausa. */
    dibuja(q: Quality, t: Toma, dt: number) {
        const { desde, n } = tramo(q, this.calma); this.reloj += dt; if (!n) return;
        const gl = this.gl, { prog: { p, u }, vao } = this.arma ?? this.lista(), { VP, ojo, ff, pelota: b } = t, w = Math.max(0.1, VP[3] * b.x + VP[7] * b.y + VP[11] * b.z + VP[15]);
        gl.useProgram(p); gl.uniformMatrix4fv(u('VP'), false, VP); gl.uniform1f(u('reloj'), this.reloj); gl.uniform3f(u('foco'), ojo[0] + ff[0] * LEJOS, ojo[1] + ff[1] * LEJOS, ojo[2] + ff[2] * LEJOS); gl.uniform3fv(u('rr'), t.rr); gl.uniform2f(u('suelo'), t.mira[0], t.mira[2]); gl.uniform2f(u('px'), 2 / t.w, 2 / t.h);
        gl.uniform3f(u('trazo'), (0.0022 * t.h) / (2 * t.tan), Math.max(0.55, t.h / 1600), t.liso ? 1 : 0);
        gl.uniform4f(u('pelota'), (VP[0] * b.x + VP[4] * b.y + VP[8] * b.z + VP[12]) / w, (VP[1] * b.x + VP[5] * b.y + VP[9] * b.z + VP[13]) / w, w, t.w / t.h); gl.uniform4fv(u('tinte'), t.noche ? [0.78, 0.84, 0.95, 0.5] : [0.86, 0.9, 0.94, 0.62]);
        gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(vao);
        gl.drawElements(gl.TRIANGLES, n * 6, gl.UNSIGNED_SHORT, desde * 12); gl.depthMask(true); gl.disable(gl.BLEND);
    }
}
