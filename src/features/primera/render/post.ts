/* Lo que pasa después de dibujar: brillo de las luces, sombra en los rincones, color y nitidez. */
import type { Quality } from './scene.ts';

const QVS = `#version 300 es
layout(location=0) in vec2 p; out vec2 u; void main(){ u = p*.5+.5; gl_Position = vec4(p,0.,1.); }`;
/** Se queda con lo que pasa de blanco. */
const PICK = `#version 300 es
precision highp float; in vec2 u; out vec4 C; uniform sampler2D a; uniform vec2 px;
void main(){ vec3 c = vec3(0.); for (int i=0;i<4;i++) { vec3 s = min(texture(a, u+px*(vec2(i&1, i>>1)*2.-1.)).rgb, vec3(6.)); c += s*smoothstep(1.45, 2.6, max(s.r,max(s.g,s.b))); } C = vec4(c*.25, 1.); }`;
const BLUR = `#version 300 es
precision highp float; in vec2 u; out vec4 C; uniform sampler2D a; uniform vec2 px;
void main(){ vec3 c = texture(a,u).rgb*.227; c += (texture(a,u+px*1.385).rgb+texture(a,u-px*1.385).rgb)*.316; c += (texture(a,u+px*3.231).rgb+texture(a,u-px*3.231).rgb)*.0703; C = vec4(c,1.); }`;
/** Oscurece donde dos cosas se juntan: pies y pasto, brazo y cuerpo, la gente en la tribuna. */
const NOOK = `#version 300 es
precision highp float; in vec2 u; out vec4 C; uniform sampler2D a; uniform vec2 k;
float Z(vec2 q){ return 420. / (420.5 - (texture(a,q).r*2.-1.)*419.5); }
vec3 at(vec2 q){ float z = Z(q); return vec3((q*2.-1.)*k*z, z); }
void main(){
  vec3 p = at(u); if (p.z > 130.) { C = vec4(1.); return; }
  vec3 n = normalize(cross(dFdy(p), dFdx(p))); if (n.z > 0.) n = -n;
  float r = min(.5/(p.z*k.y), .09), t = fract(52.98*fract(dot(gl_FragCoord.xy, vec2(.0671,.00584))))*6.283, o = 0.;
  for (int i=0;i<10;i++) { float f = (float(i)+.5)/10., g = t+float(i)*2.4; vec3 v = at(u+vec2(cos(g)*k.y/k.x, sin(g))*r*sqrt(f))-p; float d = dot(v,v); o += max(dot(v,n)-.012-p.z*.0012, 0.)/(d+.02)*smoothstep(1.6,.3,d); }
  C = vec4(1.-min(o*.085,.75)*smoothstep(130.,80.,p.z));
}`;
const LAST = `#version 300 es
precision highp float; in vec2 u; out vec4 C; uniform sampler2D a, b, c, nook, far; uniform vec2 px; uniform float ao, night, focus; uniform vec3 warm, wb; uniform vec4 air;
/** Cuánto se sale de foco: lo de atrás de la jugada, de a poco. Lo de adelante queda nítido: ahí suele haber un jugador grande, y borroso distrae. */
float Z(vec2 q){ return 420. / (420.5 - (texture(far,q).r*2.-1.)*419.5); }
float loose(vec2 q){ float z = Z(q); return clamp((z-focus)/max(z,1.)*1.3-.3, 0., 1.); }
void main(){
  vec3 q = texture(a,u).rgb, s = q;
  vec3 e = texture(a,u+vec2(px.x,0.)).rgb, w = texture(a,u-vec2(px.x,0.)).rgb, n = texture(a,u+vec2(0.,px.y)).rgb, o = texture(a,u-vec2(0.,px.y)).rgb, m = (e+w+n+o)*.25;
  s = max(q + clamp((q-m)*.3, -.05, .05), 0.);
  // Los escalones que quedan en los bordes (el público, las líneas de lejos) se alisan a lo largo del borde, sin tocar lo demás.
  if (ao > .5) { const vec3 Y = vec3(.25,.65,.1); vec4 k = min(vec4(dot(e,Y), dot(w,Y), dot(n,Y), dot(o,Y)), 1.3); float c = min(dot(q,Y),1.3), hi = max(c, max(max(k.x,k.y),max(k.z,k.w))), dif = hi-min(c, min(min(k.x,k.y),min(k.z,k.w))); vec2 g = vec2(k.w-k.z, k.x-k.y); float L = length(g); if (dif > max(.07, hi*.16) && L > .03) { g *= px*.85/L; s = mix(s, (texture(a,u+g).rgb+texture(a,u-g).rgb+q)/3., smoothstep(.07,.25,dif)*.8); } }
  // En las repeticiones, el fondo sale de foco.
  if (focus > 0.) {
    float k = loose(u); if (k > .02) { vec3 sum = q; float w = 1., t = fract(52.98*fract(dot(gl_FragCoord.xy, vec2(.0671,.00584))))*6.283, R = k*.0075/px.y; for (int i=0;i<14;i++) { float g = t+float(i)*2.4, f = sqrt((float(i)+.5)/14.); vec2 v = u+vec2(cos(g),sin(g))*px*R*f; float n = smoothstep(.0,.35, loose(v)); sum += min(texture(a,v).rgb, vec3(3.))*n; w += n; } s = mix(s, sum/w, smoothstep(.02,.2,k)); }
  }
  if (ao > .5) { float o = 0.; for (int i=0;i<9;i++) o += texture(nook, u+px*2.*vec2(i%3-1, i/3-1)).r; s *= mix(vec3(.05,.06,.1), vec3(1.), o/9.); }
  // El aire del estadio: lo de lejos pierde un poco de contraste. El cielo ya trae el suyo.
  if (air.a > 0.) { float z = Z(u); s = mix(s, air.rgb, air.a*(1.-exp(-max(z-22.,0.)/130.))*step(z,395.)); }
  s += texture(b,u).rgb*.42 + texture(c,u).rgb*.62;
  // La cámara: exposición y balance de blancos de la hora, hombro largo en las luces y un pie suave en las sombras.
  s *= wb; s = mix(s, .68+.34*(1.-exp(-(s-.68)/.34)), step(.68, s));
  s = pow(max(s,0.), vec3(.87)); s = mix(s, s*s*(3.-2.*s), .3);
  // Lo más saturado se calma; lo que ya era sobrio queda como está.
  float l = dot(s, vec3(.25,.65,.1)); s = mix(vec3(l), s, mix(1.,.82, max(s.r,max(s.g,s.b))-min(s.r,min(s.g,s.b))) - .5*max(s.g-max(s.r,s.b),0.));
  s *= mix(vec3(1.), mix(vec3(.95,.99,1.06), warm, smoothstep(.1,.75,l)), .45); s = s*.984+.009; // la cámara de televisión nunca llega al negro puro
  vec2 v = (u-.5)*vec2(1.,.92); s *= 1.-dot(v,v)*mix(.1,.16,night);
  C = vec4(s + (fract(52.98*fract(dot(gl_FragCoord.xy, vec2(.0671,.00584))))-.5)/255., 1.);
}`;

/** Los programas de este archivo, para compilarlos antes. El de los rincones, que solo usa la calidad alta, queda afuera. */
export const FINISHERS: [string, string][] = [PICK, BLUR, LAST].map((fs) => [QVS, fs]);
type Prog = { p: WebGLProgram; u: (n: string) => WebGLUniformLocation | null };
interface Target { f: WebGLFramebuffer; t: WebGLTexture; w: number; h: number }
export class Post {
    /** Si la placa no puede, el juego se dibuja como siempre. */
    ok = true;
    /** Ya se comprobó que puede. Preguntarlo hace esperar a la placa, y la calidad automática cambia el tamaño varias veces por partido. */ private sure = false;
    private gl: WebGL2RenderingContext; private make: (vs: string, fs: string) => Prog;
    private w = 0; private h = 0; private deep = false;
    private ms: { f: WebGLFramebuffer; r: WebGLRenderbuffer[] } | null = null; private flat: Target | null = null; private depth: WebGLTexture | null = null;
    private small: Target[] = []; private ao: Target | null = null; private fmt: [number, number, number]; private samples = 4;
    private progs = new Map<string, Prog>(); private quad: WebGLVertexArrayObject;
    constructor(gl: WebGL2RenderingContext, quad: WebGLVertexArrayObject, make: (vs: string, fs: string) => Prog) {
        this.gl = gl; this.quad = quad; this.make = make;
        const hdr = !!gl.getExtension('EXT_color_buffer_float');
        this.fmt = hdr ? [gl.R11F_G11F_B10F, gl.RGB, gl.HALF_FLOAT] : [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE];
        const l = gl.getInternalformatParameter(gl.RENDERBUFFER, this.fmt[0], gl.SAMPLES) as Int32Array | null; this.samples = Math.min(4, l?.[0] ?? 0);
    }
    private prog(fs: string) { let p = this.progs.get(fs); if (!p) { p = this.make(QVS, fs); this.progs.set(fs, p); } return p; }
    private target(w: number, h: number, f = this.fmt): Target {
        const gl = this.gl, t = gl.createTexture()!, fb = gl.createFramebuffer()!; w = Math.max(1, w); h = Math.max(1, h);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, f[0], w, h, 0, f[1], f[2], null);
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
        return { f: fb, t, w, h };
    }
    private free() {
        const gl = this.gl; for (const q of [this.flat, this.ao, ...this.small]) if (q) { gl.deleteTexture(q.t); gl.deleteFramebuffer(q.f); }
        if (this.depth) gl.deleteTexture(this.depth); if (this.ms) { gl.deleteFramebuffer(this.ms.f); for (const r of this.ms.r) gl.deleteRenderbuffer(r); }
        this.flat = this.ao = this.ms = this.depth = null; this.small = [];
    }
    private size(w: number, h: number, deep: boolean) {
        if (w === this.w && h === this.h && deep === this.deep) return;
        const gl = this.gl; this.free(); this.w = w; this.h = h; this.deep = deep;
        const f = gl.createFramebuffer()!, r = [gl.createRenderbuffer()!, gl.createRenderbuffer()!]; gl.bindFramebuffer(gl.FRAMEBUFFER, f);
        [[this.fmt[0], gl.COLOR_ATTACHMENT0], [gl.DEPTH24_STENCIL8, gl.DEPTH_STENCIL_ATTACHMENT]].forEach(([q, at], i) => { gl.bindRenderbuffer(gl.RENDERBUFFER, r[i]); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.samples, q, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, r[i]); });
        this.ms = { f, r }; const fits = () => (this.sure && !deep) || gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; let good = fits();
        this.flat = this.target(w, h);
        if (deep) {
            this.depth = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, this.depth); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH24_STENCIL8, w, h, 0, gl.DEPTH_STENCIL, gl.UNSIGNED_INT_24_8, null);
            for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.TEXTURE_2D, this.depth, 0);
        }
        good = good && fits();
        if (deep) this.ao = this.target(w >> 1, h >> 1, [gl.R8, gl.RED, gl.UNSIGNED_BYTE]);
        for (const k of [2, 2, 3, 3]) this.small.push(this.target(w >> k, h >> k));
        this.ok = good && fits(); this.sure = this.ok && !deep;
        if (!this.ok) { this.free(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
    }
    /** Todo lo que sigue se dibuja aparte. Falso si no se puede. */
    begin(w: number, h: number, deep: boolean) { if (!this.ok) return false; this.size(w, h, deep); if (!this.ok) return false; this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, this.ms!.f); return true; }
    /** `wb` es la exposición por el balance de blancos; `air`, el color del aire y cuánto tapa (solo en alta). `focus`, en metros, es la distancia a la jugada en una repetición; cero deja todo en foco. */
    end(tan: number, night: boolean, warm: [number, number, number], wb: [number, number, number], air: [number, number, number, number], focus = 0) {
        const gl = this.gl, { w, h } = this, F = this.flat!;
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.ms!.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, F.f);
        gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT | (this.deep ? gl.DEPTH_BUFFER_BIT : 0), gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_STENCIL_ATTACHMENT]);
        gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(this.quad);
        const pass = (fs: string, to: Target | null, tex: WebGLTexture[], names: string[], px: [number, number], more?: (p: Prog) => void) => {
            const p = this.prog(fs); gl.bindFramebuffer(gl.FRAMEBUFFER, to?.f ?? null); gl.viewport(0, 0, to?.w ?? w, to?.h ?? h); gl.useProgram(p.p);
            tex.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u(names[i]), i); }); gl.uniform2f(p.u('px'), ...px); more?.(p); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        };
        if (this.deep) pass(NOOK, this.ao, [this.depth!], ['a'], [0, 0], (p) => gl.uniform2f(p.u('k'), (tan * w) / h, tan));
        const [a, b, c, d] = this.small;
        pass(PICK, b, [F.t], ['a'], [1 / w, 1 / h]); pass(BLUR, a, [b.t], ['a'], [1 / a.w, 0]); pass(BLUR, b, [a.t], ['a'], [0, 1 / a.h]);
        pass(BLUR, c, [b.t], ['a'], [2 / c.w, 0]); pass(BLUR, d, [c.t], ['a'], [0, 2 / c.h]); pass(BLUR, c, [d.t], ['a'], [3.5 / c.w, 0]); pass(BLUR, d, [c.t], ['a'], [0, 3.5 / c.h]);
        pass(LAST, null, [F.t, b.t, d.t, (this.ao ?? b).t, this.depth ?? b.t], ['a', 'b', 'c', 'nook', 'far'], [1 / w, 1 / h], (p) => { gl.uniform1f(p.u('focus'), this.depth ? focus : 0); gl.uniform1f(p.u('ao'), this.deep ? 1 : 0); gl.uniform1f(p.u('night'), night ? 1 : 0); gl.uniform3fv(p.u('wb'), wb); gl.uniform4f(p.u('air'), air[0], air[1], air[2], this.deep ? air[3] : 0); gl.uniform3fv(p.u('warm'), warm); });
        gl.activeTexture(gl.TEXTURE0); gl.bindVertexArray(null);
    }
}
/** Qué se hace en cada nivel: 0 nada, 1 brillo y color, 2 también los rincones. */
export const FINISH: Record<Quality, 0 | 1 | 2> = { alta: 2, media: 1, baja: 0 };
