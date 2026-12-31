/*
 * El dibujo del partido en WebGL2, sin librerías: cancha, estadio, sombras proyectadas y jugadores
 * instanciados. Todo el estadio son dos lotes fijos; lo que se mueve se arma de nuevo en cada cuadro.
 */
import { COLS, FILAS, Huellas, PISADO } from './huellas.ts';
import { Laid, LAY, LET, POSADA } from './caida.ts';
import { ALCANZA, GOLPE } from './patada.ts';
import { Grua, framing, type P3, type Spot } from './encuadre.ts';
import { APOYA, DROP, dropBall, type Blow, type Match, type Side } from '../match/core.ts';
import type { Juez } from '../match/arbitro.ts';
import type { Sport } from '../data/model.ts';
import { rgb } from '../data/model.ts';
import { GRADE, GROW, hourOf, TURF, usualClub, usualFill, type Ground, type Stand } from '../data/ground.ts';
import { lookOf } from '../data/faces.ts';
import { BALL, bodyGeo, BODY_STRIDE, BONES, MAX_BODIES, REGION, Rig, ROW } from './body.ts';
import { alcanza, demora } from './gesto.ts';
import { CARNE, Crew, HBALL, HBONES, HMAX, HROW, HSTRIDE, PART, silueta, type Human } from './human.ts';
import { FINISH, Post } from './post.ts';
import { gfs, GVS, POOL } from './cancha.ts';
import { BRUMA, EMPAPA, FRIO, Lluvia, MANCHA, MOJADO, nublado, TAPADO } from './lluvia.ts';
import { Sheet } from './lienzo.ts';
import { clothGrain, GRAIN, turfGrain } from './materia.ts';
import { AFS, AVS, BANDERA, cfs, CVS, LEYENDAS, LOCAL, NADIE, paintCrowd, paintSigns, PIEL, ROPA, TRAPO, VISITA } from './publico.ts';
import { KNIT, TOWERS, Wear, worn } from './tela.ts';
import { crane, precinct, scaffold, type Edges, type Pen, type Sign, type Area, type Place } from './predio.ts';
import { batches, beam, contrast, dressOf, ident, judgeDress, keeperDress, move, mul, rotY, rotZ, scale, STRIDE, type Batches, type Dress, type M4, type MeshId, type RGB, type View } from './figure.ts';

const NO_ROOFS = new Float32Array(8);
/** Lo que se dibuja en un cuadro. El costado va visto desde el jugador: 1 es su derecha. Las repeticiones guardan una lista de estos. */
export interface Frame { views: View[]; /** Cómo iba el partido. Solo en lo que se guarda para volver a verlo. */ n?: [number, number]; /** El árbitro: se dibuja, pero no es de ninguno de los dos. */ juez?: View; ball: { x: number; y: number; z: number; vx: number; vy: number; vz: number; holder: number; /** En un pase: quién la tiró y cuánto va a volar. */ from?: number; fly?: number }; }
/** En el seven no hay pilares de verdad: los forwards tienen cuerpo de tercera línea. */
const SEVEN_BUILD = [5, 6, 5, 8, 9, 11, 13];
type Vec = [number, number, number];
/** El árbitro como cuerpo para dibujar. */
export function snapJuez(q: Juez): View {
    return { i: 90, team: 0, slot: 11, num: 11, x: q.x, z: q.z, dir: q.dir, vx: q.vx, vz: q.vz, anim: 'move', at: q.at, phase: q.phase, lift: 0, side: 1, tie: -1, how: 0, hug: 0, fue: 0.5, out: 0, look: { skin: '#d9a382', hair: '#3a2a20', style: 1 }, gk: false, juez: { cual: q.cual, at: q.at, brazo: q.brazo } };
}
export function snap(m: Match): Frame {
    const h = m.bodies[m.ball.holder], loose = h && h.anim === 'drop' && h.at < DROP ? dropBall(h) : null; // en el drop ya no la tiene en las manos
    const p = m.sport === 'rugby' ? (m as unknown as { pass: { from: number; T: number; y0?: number } | null }).pass : null, thrown = p && p.y0 === undefined && m.ball.holder < 0 ? { from: p.from, fly: p.T } : null; // la que levanta del piso sale de donde está
    return {
        views: m.bodies.filter((b) => b.out <= 0).map((b) => ({ i: b.i, team: b.team, slot: b.slot, dorsal: m.dorsal(b), num: m.bodies.length < 20 ? SEVEN_BUILD[b.slot] : b.num, x: b.x, z: b.z, dir: b.dir, vx: b.vx, vz: b.vz, anim: b.anim, at: b.at, phase: b.phase, lift: b.lift, side: b.side * (Math.cos(b.dir) < 0 ? -1 : 1), tie: b.tie, how: b.how, hug: b.hug, fue: b.fue, out: 0, look: lookOf(b.p), name: b.p.last, gk: b.pos === 'AR' })),
        ball: { x: m.ball.x, y: m.ball.y, z: m.ball.z, vx: m.ball.vx, vy: m.ball.vy, vz: m.ball.vz, holder: loose ? -1 : m.ball.holder, ...loose, ...thrown },
    };
}

/** ¿Entre un cuadro y el otro se rearmó el juego? Un line, un saque o un scrum ponen a todos en su lugar de una vez. */
export const moved = (a: Frame, b: Frame) => Math.hypot(b.ball.x - a.ball.x, b.ball.z - a.ball.z) > 5
    || b.views.filter((w) => { const v = a.views.find((q) => q.i === w.i); return !!v && Math.hypot(w.x - v.x, w.z - v.z) > 4; }).length > 3;
/** Un cuadro intermedio entre dos: la repetición va más lenta que lo grabado y sin esto se ve a saltos. */
export function tween(a: Frame, b: Frame, k: number): Frame {
    if (k <= 0 || a === b) return a;
    if (a.juez && b.juez) { const { juez: p, ...x } = a, { juez: q, ...y } = b, both = tween({ ...x, views: [p] }, { ...y, views: [q] }, k); return { ...tween(x, y, k), juez: both.views[0] }; }
    const m = (p: number, q: number) => p + (q - p) * k, was = new Map(a.views.map((v) => [v.i, v]));
    return {
        views: b.views.map((w) => {
            const v = was.get(w.i); if (!v || Math.hypot(w.x - v.x, w.z - v.z) > 1.5) return w;
            const same = v.anim === w.anim && w.at >= v.at, o = k < 0.5 && !same ? v : w, ph = w.phase - v.phase;
            return { ...o, x: m(v.x, w.x), z: m(v.z, w.z), vx: m(v.vx, w.vx), vz: m(v.vz, w.vz), lift: m(v.lift, w.lift), dir: v.dir + Math.atan2(Math.sin(w.dir - v.dir), Math.cos(w.dir - v.dir)) * k, at: same ? m(v.at, w.at) : o.at, phase: Math.abs(ph) < 3 ? m(v.phase, w.phase) : o.phase };
        }),
        ball: a.ball.holder === b.ball.holder && Math.hypot(b.ball.x - a.ball.x, b.ball.z - a.ball.z) < 3 ? { ...b.ball, x: m(a.ball.x, b.ball.x), y: m(a.ball.y, b.ball.y), z: m(a.ball.z, b.ball.z) } : k < 0.5 ? a.ball : b.ball,
    };
}
/** En el regate la bocha cruza de un lado al otro del palo: amaga para un costado y sale para el otro. */
function drag(f: Frame): Frame['ball'] {
    const v = f.views.find((q) => q.i === f.ball.holder && q.anim === 'dribble'); if (!v) return f.ball;
    const bump = (a: number, b: number) => (v.at <= a || v.at >= b ? 0 : Math.sin(((v.at - a) / (b - a)) * Math.PI)), k = v.side * (bump(0.08, 0.46) * 0.55 - bump(0, 0.16) * 0.32);
    return { ...f.ball, x: f.ball.x - Math.sin(v.dir) * k, z: f.ball.z + Math.cos(v.dir) * k };
}

/** La sombra de las tribunas: desde cada punto se mira hacia el sol y se ve si un techo lo tapa. */
const ROOF = `
uniform vec4 roofs[2];
float roof(vec3 p, vec3 l){ float s = 0.; for (int i=0;i<2;i++) { vec4 r = roofs[i]; if (r.w > 0.) { float t = (r.z-dot(p.xz,r.xy))/max(dot(l.xz,r.xy),.01); s = max(s, t < 0. ? step(p.y, r.w) : smoothstep(.7,-.7, p.y+t*l.y-r.w)); } } return s; }`;
const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n;
layout(location=2) in mat4 M; layout(location=6) in vec4 a; layout(location=7) in vec4 b;
uniform mat4 VP; uniform vec3 L; uniform float shadow, up;
out vec3 N, O, P; flat out vec4 A, B;
void main(){
  vec4 w = M * vec4(p,1.);
  float tall = max(w.y, 0.);
  if (shadow > .5) { w.xz -= L.xz/L.y * w.y; w.y = .018+up; }
  N = mat3(M) * (n / vec3(dot(M[0].xyz,M[0].xyz), dot(M[1].xyz,M[1].xyz), dot(M[2].xyz,M[2].xyz))); if (shadow > 1.5) N.x = tall;
  O = p; P = w.xyz; A = a; B = b; gl_Position = VP * w;
}`;
const FS = `#version 300 es
precision highp float;
in vec3 N, O, P; flat in vec4 A, B; out vec4 C;
uniform vec3 L, sun, amb, eye, fog; uniform float shadow, dark, lamp, haze, dusk;${ROOF}
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
void main(){
  if (shadow > 1.5) { C = vec4(max(1.-N.x*dark, 0.)*(dark < .15 ? .78 : 1.)); return; } // al sol, la sombra igual recibe cielo
  if (shadow > .5) { C = vec4(0.,.02,.05,dark); return; }
  vec3 c = A.rgb; float m = A.w, own = 1.;
  // El vidrio de los palcos: ventanas parejas, algunas con luz.
  if (m > 9.5 && m < 10.5) { vec2 g = vec2((P.x+P.z)*.42, (P.y-B.w)*.8), f = fract(g), k = floor(g); float w = step(.07,f.x)*step(.1,f.y), on = step(.62, h2(k+3.)); vec3 q = mix(vec3(.1,.13,.17), fog*.5, .35+.3*f.y); q = mix(q, vec3(1.,.86,.64)*(.35+.5*h2(k)), on*lamp); C = vec4(mix(c*(amb*.6+sun*.2), q, w), 1.); return; }
  if (m > 8.5 && m < 9.5) { C = vec4(c, B.w); return; }
  if (m > 10.5) { c *= .55+.75*h2(floor(P.xy*3.5)+floor(P.z*3.5)*7.); own = .8; }
  else if (m > 7.5) { C = vec4(c*(1.+B.w),1.); return; }
  if (m > 4.5 && m < 5.5) { float u = abs(O.x), q = fract(atan(O.y,O.z)/1.5708+.5); if ((u > .56 && u < .66) || (u < .44 && abs(q-.5) < .24-u*.28)) c = B.rgb; if (u < .3 && abs(fract(atan(O.y,O.z)/1.5708)-.5) < .012) c *= .7; }
  vec3 nn = normalize(N), V = normalize(eye-P);
  float d = max(dot(nn,L),0.), h = nn.y*.5+.5;
  vec3 S = sun*(1.-.85*roof(P,L))*own;
  if (m < .5) c *= .97+.06*h2(floor(P.xz*2.)+floor(P.y*3.));
  vec3 lit = c * (amb*mix(vec3(.5,.52,.47), vec3(1.1), h)*own + S*(d*.95)); // de abajo llega el rebote del pasto
  lit += S * pow(1.-max(dot(nn,V),0.),3.) * .16 * h;
  lit += S * pow(max(dot(reflect(-L,nn),V),0.),18.) * .1;
  C = vec4(mix(lit*dusk, fog, smoothstep(70., 260., length(eye-P)*haze)*.75), 1.);
}`;
/** El cuerpo: la placa mezcla los dos huesos de cada vértice. Los huesos y los colores vienen en una textura. */
const BVS = `#version 300 es
precision highp float; precision highp sampler2D;
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 j; layout(location=3) in vec2 r;
uniform mat4 VP; uniform vec3 L; uniform float shadow; uniform sampler2D bones;
out vec3 N, O, P; flat out float R; flat out int I;
vec4 q(int k){ return texelFetch(bones, ivec2(k, gl_InstanceID), 0); }
void main(){
  int a = int(j.x)*3, b = int(j.y)*3;
  vec4 x = mix(q(b), q(a), j.z), y = mix(q(b+1), q(a+1), j.z), z = mix(q(b+2), q(a+2), j.z), v = vec4(p,1.);
  vec3 w = vec3(dot(x,v), dot(y,v), dot(z,v));
  N = vec3(dot(x.xyz,n), dot(y.xyz,n), dot(z.xyz,n)); O = p; R = r.x; I = gl_InstanceID;
  if (shadow > .5) { N.x = max(w.y, 0.); w.xz -= L.xz/L.y * w.y; w.y = .018; }
  P = w; gl_Position = VP * vec4(w,1.);
  if (r.y > .5 && ((int(q(${BONES * 3 + 2}).w) >> int(r.y)) & 1) == 0) gl_Position = vec4(0.,0.,-9.,1.);
}`;
const BFS = `#version 300 es
precision highp float; precision highp sampler2D;
in vec3 N, O, P; flat in float R; flat in int I; out vec4 C;
uniform vec3 L, sun, amb, eye, fog; uniform float shadow, dark, fine; uniform sampler2D bones, nums;
vec4 t(int k){ return texelFetch(bones, ivec2(${BONES * 3}+k, I), 0); }
float el(vec2 p, vec2 r){ return length(p/r); }
void main(){
  if (shadow > 1.5) { C = vec4(max(1.-N.x*dark, 0.)*(dark < .15 ? .78 : 1.)); return; } // al sol, la sombra igual recibe cielo
  if (shadow > .5) { C = vec4(0.,.02,.05,dark); return; }
  vec4 A = t(0), B = t(1), S = t(4), H = t(5); int r = int(R+.5);
  vec3 c = S.rgb, nn = normalize(N); float gloss = .1, warm = 0., cloth = 0., ao = 1., side = abs(O.z);
  if (r == ${REGION.shirt}) {
    c = A.rgb; cloth = 1.; float m = A.w, y = O.y/.57, z = O.z/.222, k = 0.; if (t(6).w > .5 && side > .155 && O.y < .4) c = t(8).rgb;
    if (m > 1.5 && m < 2.5) k = step(.5, fract(y*3.2+.1));
    else if (m > 2.5 && m < 3.5) k = step(.5, fract(z*2.4+.25));
    else if (m > 3.5 && m < 4.5) k = 1.-smoothstep(.12,.14, abs(y-.52-z*.42));
    else if (m > 4.5 && m < 5.5) k = step(z, 0.);
    else if (m > 5.5 && m < 6.5) { float f = fract(y*4.6+.2); k = step(.5, f); if (abs(f-.5) < .08 || f < .04 || f > .96) { k = 0.; c = t(9).rgb; } }
    else if (m > 6.5 && m < 7.5) c = z > 0. ? (y > .56 ? A.rgb : t(9).rgb) : (y > .56 ? B.rgb : t(10).rgb);
    else if (m > 7.5 && m < 8.5) k = step(.78, fract(y*6.+.1));
    else if (m > 8.5 && m < 9.5) { k = step(abs(y-.55), .085); if (k < .5 && abs(y-.55) < .115) c = t(9).rgb; }
    else if (m > 9.5 && m < 10.5) k = step(.74, y);
    else if (m > 13.5) { float f = fract(z*1.5+.17); if (f > .667) c = t(9).rgb; else k = step(.333, f); }
    else if (m > 12.5) { float f = fract(y*1.7+.1); if (f > .667) c = t(9).rgb; else k = step(.333, f); }
    else if (m > 11.5) k = 1.-smoothstep(.2,.75,y);
    c = mix(c, B.rgb, k);
    if (O.y > .566) c = t(6).rgb;
    // Escudo en el pecho y sombra bajo los brazos y en la cintura.
    if (O.x > 0. && O.y < .5) { float e = length(vec2((O.z+.085)/.02, (O.y-.405)/.026)); if (e < 1.) c = mix(B.rgb, vec3(1.), step(.72, e)); else if (e < 1.18) c *= .35; }
    ao = (1.-.38*smoothstep(.15,.21,side)*(1.-smoothstep(.36,.47,O.y))) * (.72+.28*smoothstep(.08,.15,O.y));
    if (O.x < 0. && abs(z) < .62 && y > .36 && y < .86) {
      vec2 uv = vec2(z/1.24+.5, (y-.36)/.5), cell = vec2(mod(B.w,8.), floor(B.w/8.));
      vec4 q = texture(nums, (cell + vec2(uv.x, 1.-uv.y)) / vec2(8.,4.));
      vec3 ink = dot(A.rgb, vec3(.3,.59,.11)) > .55 ? vec3(.05,.06,.08) : vec3(1.);
      c = mix(c, 1.-ink, q.g*.9); c = mix(c, ink, q.r);
    }
  } else if (r == ${REGION.sleeve}) {
    c = A.rgb; cloth = 1.; float y = O.y/.57;
    if (A.w > 1.5 && A.w < 2.5) c = mix(A.rgb, B.rgb, step(.5, fract(y*3.2+.1)));
    else if (A.w > 7.5 && A.w < 8.5) c = mix(A.rgb, B.rgb, step(.78, fract(y*6.+.1)));
    else if (A.w > 9.5 && A.w < 11.5) c = B.rgb;
    else if (A.w > 12.5 && A.w < 13.5) { float f = fract(y*1.7+.1); c = f > .667 ? t(9).rgb : f > .333 ? B.rgb : A.rgb; }
    else if ((A.w > 6.5 && A.w < 7.5) || (A.w > 4.5 && A.w < 5.5)) c = O.z > 0. ? A.rgb : B.rgb;
    if (O.y < .318) c = t(7).rgb;
    ao = 1.-.32*smoothstep(0.,.05,.205-side)*(1.-smoothstep(.36,.47,O.y));
  } else if (r == ${REGION.shorts}) { c = t(2).rgb; cloth = .8; if (abs(O.z) > .165 && abs(O.x) < .022) c = mix(c, B.rgb, .85); ao = 1.-.4*(1.-smoothstep(0.,.055,side))*(1.-smoothstep(-.1,0.,O.y)); }
  else if (r == ${REGION.sock}) { c = t(3).rgb; cloth = .4; if ((O.y < -.535 && O.y > -.555) || (O.y < -.575 && O.y > -.595)) c = B.rgb; }
  else if (r == ${REGION.boot}) {
    float k = H.w; c = k < .5 ? vec3(.07) : k < 1.5 ? vec3(.92) : k < 2.5 ? vec3(.95,.34,.1) : vec3(.72,.88,.14);
    if (S.w > .5) c = A.rgb;
    if (O.y < -.952) c = k < .5 ? vec3(.8) : vec3(.12); else if (O.x > .02 && O.x < .1 && O.y > -.905) c = k < .5 ? vec3(.75) : vec3(.95); gloss = .35;
  } else if (r == ${REGION.head}) {
    vec3 f = O - vec3(.03,.75,0.); float z = abs(f.z); vec3 hair = H.rgb; warm = 1.;
    if (S.w > .5) hair = vec3(.15);
    float scalp = smoothstep(.055,.075, f.y + (f.x < .02 ? .055 : 0.));
    c = mix(c, hair, scalp*.55);
    if (f.x > .03) {
      c *= 1. - .16*(1.-smoothstep(.6,1.5, el(vec2(z-.032,f.y-.006), vec2(.02,.013))));
      c = mix(c, vec3(.72,.36,.32), (1.-smoothstep(.7,1.15, el(vec2(z,f.y+.063), vec2(.025,.0085))))*.5);
      if (abs(f.y+.063) < .0014 && z < .023) c *= .55;
      float beard = t(3).w * (1.-smoothstep(-.055,-.035,f.y));
      c = mix(c, hair, beard*(el(vec2(z,f.y+.063), vec2(.027,.011)) < 1. ? 0. : .62));
      float e = el(vec2(z-.032,f.y-.006), vec2(.0135,.0068));
      if (e < 1.) { c = vec3(.93); float i = length(vec2(z-.032,f.y-.006)); if (i < .0062) c = vec3(.2,.13,.08); if (i < .003) c = vec3(.02); gloss = .5; }
      else if (e < 1.22 && f.y > .006) c *= .35;
      float bw = el(vec2(z-.033,f.y-.027+(z-.033)*(z-.033)*9.), vec2(.02,.0042)); if (bw < 1.) c = mix(c, hair*.7, .85);
    } else c = mix(c, hair, t(3).w * (1.-smoothstep(-.05,-.03,f.y)) * smoothstep(-.01,.01,f.x)*.6);
  } else if (r == ${REGION.hair}) { c = H.rgb; float s = sin(O.z*420.+O.x*160.)*.5+.5; if (S.w < .5) c *= .82 + .3*s*fine; gloss = .22; }
  else { warm = 1.;
    // Piel: sombra donde la tapa la tela y debajo del mentón.
    if (r != 0) ao = 1.; else if (O.y < -.1) ao = 1.-.34*smoothstep(-.37,-.285,O.y); else if (O.y > .5) ao = 1.-.32*smoothstep(.6,.69,O.y); else ao = 1.-.3*smoothstep(.235,.3,O.y);
    if (r == ${REGION.hand} && S.w > .5) { c = A.rgb; warm = 0.; } }
  c *= ao;
  // Pliegues de la tela y volumen de la piel.
  if (cloth > 0. && fine > .5) nn = normalize(nn + cloth*.13*vec3(sin(O.y*62.+O.z*21.+O.x*9.), sin(O.z*48.+O.y*30.)*.5, sin(O.y*44.-O.z*37.+O.x*25.)));
  vec3 V = normalize(eye-P);
  float raw = dot(nn,L), d = max(mix(raw, (raw+.35)/1.35, warm*.6), 0.), h = nn.y*.5+.5, v = max(dot(nn,V),0.);
  vec3 lit = c * (amb*(.44+.62*h) + sun*d*.98);
  lit += c*vec3(.35,.1,.05)*warm*smoothstep(.0,.35,d)*(1.-smoothstep(.35,.8,d))*.5;
  lit += sun * pow(1.-v,3.) * .2 * h + sun * pow(max(dot(normalize(L+V),nn),0.),28.) * gloss;
  C = vec4(mix(lit, fog, smoothstep(70., 260., length(eye-P))*.75), 1.);
}`;
/** Los cuerpos con modelo: cuatro huesos por vértice y la ropa pintada según el lugar de la prenda. */
export const HVS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
layout(location=0) in vec3 p; layout(location=1) in vec4 nm; layout(location=2) in vec2 uv; layout(location=6) in vec2 m; layout(location=3) in uvec4 j; layout(location=4) in vec4 w; layout(location=5) in uvec4 k;
uniform mat4 VP; uniform vec3 L; uniform float shadow; uniform int base; uniform sampler2D bones; uniform vec3 rest[4], eyes; uniform float leg[10];
out vec3 N, O, P; out vec4 U; out float K; flat out float R; flat out int I;
vec4 q(int c){ return texelFetch(bones, ivec2(c, base+gl_InstanceID), 0); }
vec3 at(int b, vec3 v){ vec4 h = vec4(v,1.); return vec3(dot(q(b*3),h), dot(q(b*3+1),h), dot(q(b*3+2),h)); }
void main(){
  int part = int(k.w>>4u), tag = int(k.w&15u);
  if (tag > 0 && ((int(q(${HBONES * 3 + 2}).w+.5) >> tag) & 1) == 0) { gl_Position = vec4(0.,0.,-9.,1.); return; }
  vec4 T = q(${HBONES * 3 + 6}); vec3 n = nm.xyz, r = p*1.25, a = r, f = r-eyes;
  // La cara de cada uno, sobre la base: se deforma solo de la mandíbula para arriba.
  if (f.y > -.17) {
    vec4 A = q(${HBONES * 3 + 12}), B = q(${HBONES * 3 + 13}); float m = smoothstep(-.17,-.11,f.y), front = smoothstep(-.075,-.02,f.x)*m, low = (1.-smoothstep(-.085,-.02,f.y))*smoothstep(-.16,-.115,f.y);
    a.z *= 1. + m*.055*A.x + low*.12*A.z; a.y += m*(f.y+.12)*.055*A.y;
    a.x += low*front*(.004*A.z + .008*A.w); a.y -= low*front*.006*A.w;
    float ns = exp(-pow(f.z/.017,2.) - pow((f.y+.034)/.024,2.))*front; a.x += ns*.0085*B.x; a.z *= 1. + ns*.3*B.x; a.y -= ns*.004*B.x;
    float bw = exp(-pow((f.y-.022)/.014,2.))*front; a.x += bw*.0045*B.y; a.y -= bw*.004*B.y;
    float ey = exp(-pow(f.y/.022,2.))*front; a.z += sign(f.z)*min(abs(f.z)/.03,1.)*ey*.0035*B.z;
    float lp = exp(-pow(f.z/.026,2.) - pow((f.y+.074)/.013,2.))*front; a.x += lp*.004*B.w; a.y += lp*(f.y+.074)*.25*B.w;
  }
  a += vec3(m, nm.w)*${CARNE.toFixed(2)}*q(${HBONES * 3 + 14}).x; // el físico: la misma persona con más o menos cuerpo
  a += n*(T.x + (part == ${PART.shirt} ? T.y + (((int(q(${HBONES * 3 + 2}).w+.5) >> 6) & 1) == 1 ? .017*(1.-smoothstep(.0,.25,uv.y*2.)) : 0.) : tag == 6 ? -.013*smoothstep(.78,.95,uv.y*2.) : 0.))*float(k.z)/255.;
  if (part == ${PART.skin} && r.y > .0 && r.y < .62) { float z = abs(r.z); a -= n*.02*(1.-smoothstep(.17,.2,z)*smoothstep(-.145,-.115,dot(vec2(z,r.y),vec2(.67,-.743))))*max(1.-smoothstep(.42,.48,r.y), smoothstep(.095,.125,z)); } // la piel de abajo de la camiseta, más adentro: en algunas poses asomaba por el hombro. En el brazo llega hasta un poco antes del borde de la manga
  vec4 X = vec4(0.), Y = vec4(0.), Z = vec4(0.);
  for (int i=0;i<4;i++) if (w[i] > 0.) { int b = int(j[i])*3; X += q(b)*w[i]; Y += q(b+1)*w[i]; Z += q(b+2)*w[i]; }
  // Donde se mezclan dos huesos que apuntan a lados distintos, la mezcla se achica: ahí la ropa se arruga.
  { int b = int(j.x)*3; K = clamp((1.-(dot(X.xyz,X.xyz)+dot(Y.xyz,Y.xyz)+dot(Z.xyz,Z.xyz))/(dot(q(b).xyz,q(b).xyz)+dot(q(b+1).xyz,q(b+1).xyz)+dot(q(b+2).xyz,q(b+2).xyz)))*3.2, 0., 1.); }
  vec4 h = vec4(a,1.); vec3 v = vec3(dot(X,h), dot(Y,h), dot(Z,h)); N = vec3(dot(X.xyz,n), dot(Y.xyz,n), dot(Z.xyz,n));
  if (tag == 6 && part == ${PART.shorts} && shadow <= 0.) {
    // La pollera se apoya en los muslos: lo que quedaría adentro de la pierna sale hacia afuera. En la sombra y en el reflejo no se nota, y es lo más caro del cuerpo.
    float hem = smoothstep(.0,.35, 1.-uv.y*2.);
    for (int c=0;c<3;c++) for (int s=0;s<2;s++) {
      vec3 A = at(14+s*4, rest[s*2]), B = at(14+s*4, rest[s*2+1]), d = B-A; float t = clamp(dot(v-A,d)/dot(d,d),0.,1.); vec3 e = v-A-d*t; float D = max(length(e),1e-4);
      float x = t*9.; int i = int(min(x,8.)); float R0 = mix(leg[i], leg[i+1], x-float(i))*1.01 + .006 + T.x;
      if (D < R0) v += e/D*(R0-D)*hem;
    }
  }
  O = r; R = float(part); I = base+gl_InstanceID; U = vec4(uv*2., float(k.x)/255., float(k.y)/255.);
  if (shadow > .5) { N.x = max(v.y, 0.); v.xz -= L.xz/L.y * v.y; v.y = .018; }
  P = v; gl_Position = VP * vec4(v,1.);
}`;
/** Con `play` va la ropa del partido (tela.ts); sin eso, la de las fotos de los menús. */
const hfs = (play: boolean) => `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
in vec3 N, O, P; in vec4 U; in float K; flat in float R; flat in int I; out vec4 C;
uniform vec3 L, sun, amb, eye, fog, eyes; uniform float shadow, dark, fine, self, only; uniform sampler2D bones, nums, skin, names, crest; uniform sampler2DShadow smap; uniform mat4 LM;${ROOF}${play ? KNIT + POOL : ''}
vec4 t(int k){ return texelFetch(bones, ivec2(${HBONES * 3}+k, I), 0); }
float h3(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float ns(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x), mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x), f.y), mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x), mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x), f.y), f.z); }
void main(){
  int r = int(R+.5);
  if (only > .5 && r != ${PART.shirt}) discard; // la camiseta sola, para los menús
  vec4 X = r == 0 || (r > 5 && r < 9) ? texture(skin, U.xy) : vec4(1.);
  if ((r == ${PART.hair} || r == ${PART.brow}) && X.a < .4) discard;
  if (shadow > 1.5) { C = vec4(max(1.-N.x*dark, 0.)*(dark < .15 ? .78 : 1.)); return; } // al sol, la sombra igual recibe cielo
  if (abs(shadow) > .5) { C = vec4(0.,.02,.05,dark); return; }
  vec4 A = t(0), B = t(1), S = t(4), H = t(5), T = t(6);
  vec3 c = S.rgb, nn = normalize(N); if (!gl_FrontFacing) nn = -nn;
  float gloss = .06, sharp = 26., warm = 0., cloth = 0., ao = U.z;
  if (r == ${PART.skin}) {
    c = pow(S.rgb, vec3(1.25)) * X.rgb * 1.72; warm = 1.; gloss = .07; vec3 f = O - eyes;
    // Barba corta: mandíbula, mentón y bigote.
    int look = int(t(3).w+.5), beard = look & 7;
    if (beard > 0 && f.y < -.03 && f.y > -.17 && f.x > -.085) {
      float m = smoothstep(-.035,-.062,f.y)*smoothstep(-.085,-.05,f.x)*smoothstep(-.17,-.14,f.y), mouth = smoothstep(1.25,.8, length(vec2(f.z/.027,(f.y+.074)/.0115)));
      float lip = smoothstep(.034,.026,abs(f.z))*smoothstep(-.071,-.066,f.y)*smoothstep(-.05,-.056,f.y), goat = smoothstep(.034,.024,abs(f.z))*smoothstep(-.05,-.056,f.y);
      m = beard == 3 ? lip : beard == 4 ? goat*m : m; m *= 1.-mouth;
      float grain = .82+.36*ns(O*vec3(420.,300.,420.)); c = mix(c, H.rgb*.8*grain, m*(beard == 1 ? .34 : beard == 2 ? .8 : .74));
    }
    // Rapado: la sombra del pelo sobre el cuero cabelludo.
    if (look >= 8 && f.y > -.03) { float s = max(smoothstep(.058,.074,f.y+3.2*f.z*f.z), smoothstep(-.055,-.075,f.x)*smoothstep(-.02,.0,f.y)); c = mix(c, H.rgb*(.8+.4*ns(O*500.)), s*.72); }
  } else if (r == ${PART.shirt}) { // los límites salen de medir el molde: el torso no pasa de z = .8
    float m = A.w, y = U.y, z = (U.x-.5)/.4, k = 0.; bool arm = abs(z) > .74 && y > .5; cloth = 1.; c = A.rgb;
    // Los aros de la manga dan la vuelta al brazo: por la altura, con el brazo levantado quedaba una mancha en el hombro.
    float ring = mix(y, .8-1.6*dot(vec2(O.y-.476, abs(O.z)-.205), vec2(-.748,.664)), smoothstep(.6,.86,abs(z))*smoothstep(.42,.56,y));
    if (m > 1.5 && m < 2.5) k = step(.5, fract(ring*3.5+.1));
    else if (m > 2.5 && m < 3.5) k = step(.5, fract(z*2.+.25));
    else if (m > 3.5 && m < 4.5) k = 1.-smoothstep(.115,.125, abs(y-.58-z*.36));
    else if (m > 4.5 && m < 5.5) k = step(z, 0.);
    else if (m > 5.5 && m < 6.5) { if (!arm && y < .88) { float f = fract(y*4.6+.2); k = step(.5, f); if (abs(f-.5) < .08 || f < .04 || f > .96) { k = 0.; c = t(10).rgb; } } }
    else if (m > 6.5 && m < 7.5) c = z > 0. ? (y > .52 || arm ? A.rgb : t(10).rgb) : (y > .52 || arm ? B.rgb : t(11).rgb);
    else if (m > 7.5 && m < 8.5) k = step(.78, fract(ring*6.5+.1));
    else if (m > 8.5 && m < 9.5) { if (!arm) { float e = abs(y-.56); k = step(e, .07); if (k < .5 && e < .095) c = t(10).rgb; } }
    else if (m > 9.5 && m < 10.5) k = arm || y > .78 ? 1. : 0.;
    else if (m > 10.5 && m < 11.5) k = arm ? 1. : 0.;
    else if (m > 13.5) { float f = fract(z*1.5+.17); if (f > .667) c = t(10).rgb; else k = step(.333, f); }
    else if (m > 12.5) { float f = fract(ring*1.8+.1); if (f > .667) c = t(10).rgb; else k = step(.333, f); }
    else if (m > 11.5) k = arm ? 0. : 1.-smoothstep(.2,.75,y);
    c = mix(c, B.rgb, k);
    if (t(7).w > .5 && abs(z) > .46+1.1*(y-.32)*(y-.32) && y < .68 && !arm) c = t(9).rgb;
    if (U.w < .16) c = t(7).rgb; else if (U.w > .905) c = t(8).rgb;
    bool back = O.x < .0;
    if (!back && only > 1.5) { vec2 q = vec2(.5-(z+.42)/.36, .5-(y-.70)/.19); if (all(lessThan(abs(q-.5), vec2(.5)))) { vec4 k = texture(crest, q); c = mix(c, k.rgb/max(k.a,.01), k.a); } }
    else if (!back) { float e = length(vec2((z+.35)/.1, (y-.715)/.056)); if (e < 1.) c = mix(dot(B.rgb, vec3(.33)) > .7 ? (dot(A.rgb, vec3(.33)) > .7 ? vec3(.08,.1,.16) : A.rgb) : B.rgb, vec3(1.), step(.74, e)); else if (e < 1.14) c *= .4; } // más al medio: contra la axila se doblaba con el brazo
    else if (t(8).w > .5 && abs(z) < .54 && y > .74 && y < .86) {
      float n = t(8).w-.5; vec2 uv = vec2(z/1.08+.5, 1.-(y-.74)/.12), cell = vec2(mod(floor(n),4.), floor(floor(n)/4.));
      vec3 ink = dot(A.rgb, vec3(.3,.59,.11)) > .55 ? vec3(.05,.06,.08) : vec3(1.); vec4 q = texture(names, (cell+uv)/vec2(4.,32.)); c = mix(c, 1.-ink, q.g*.85); c = mix(c, ink, q.r);
    }
    else if (abs(z) < .56 && y > .29 && y < .735) {
      vec2 uv = vec2(z/1.12+.5, (y-.29)/.445), cell = vec2(mod(B.w,8.), floor(B.w/8.));
      vec4 q = texture(nums, (cell + vec2(uv.x, 1.-uv.y)) / vec2(8.,4.)); vec3 ink = dot(A.rgb, vec3(.3,.59,.11)) > .55 ? vec3(.05,.06,.08) : vec3(1.);
      c = mix(c, 1.-ink, q.g*.9); c = mix(c, ink, q.r);
    }
  } else if (r == ${PART.shorts}) { c = t(2).rgb; cloth = .8; if (U.w > .62 && abs(U.x-.5) < .045) c = mix(c, B.rgb, .9); }
  else if (r == ${PART.under}) c = t(2).rgb*.55;
  else if (r == ${PART.sock}) { c = t(3).rgb; cloth = .25; if ((U.y > .84 && U.y < .885) || (U.y > .925 && U.y < .97)) c = B.rgb; }
  else if (r == ${PART.boot}) { float k = H.w; c = k < .5 ? vec3(.06) : k < 1.5 ? vec3(.9) : k < 2.5 ? vec3(.93,.32,.09) : vec3(.62,.72,.2); if (U.y < .16) c = k < .5 ? vec3(.75) : vec3(.1); gloss = .4; sharp = 40.; }
  else if (r == ${PART.lace}) c = H.w < .5 ? vec3(.85) : vec3(.12);
  else if (r == ${PART.hair}) { c = H.rgb * (.35 + X.r*1.35); gloss = .16; sharp = 14.; }
  else if (r == ${PART.brow}) c = H.rgb*.55;
  else if (r == ${PART.eye}) { c = X.rgb; gloss = .5; sharp = 80.; }
  else if (r == ${PART.cap}) { c = S.w > .5 ? A.rgb : vec3(.07,.07,.08); gloss = S.w > .5 ? .35 : .08; if (S.w < .5) c += .05*step(.5, fract(O.z*22.+.25))*step(.5, fract(O.x*22.)); }
  else if (r == ${PART.cage}) { c = vec3(.12); gloss = .5; }
  else { c = A.rgb; cloth = .2; gloss = .15; }
  if (only > .5) { cloth *= .5; ao = mix(ao, 1., .55); if (!gl_FrontFacing) c *= .42; } // por el cuello y las mangas se ve el revés
${play ? worn(PART) : `  if (cloth > 0.) {
    if (fine > 1.5 && length(eye-P) < 26.) { vec3 g = O*vec3(16.,9.,16.) + T.z*40.; float e = .22, a = ns(g); vec3 w = vec3(ns(g+vec3(e,0,0)), ns(g+vec3(0,e,0)), ns(g+vec3(0,0,e)))-a; g = O*vec3(38.,20.,38.)+T.z*17.; float b = ns(g); w += .45*(vec3(ns(g+vec3(e,0,0)), ns(g+vec3(0,e,0)), ns(g+vec3(0,0,e)))-b); nn = normalize(nn - cloth*w*1.5); ao *= .9+.2*a; }
    else if (fine > .5) nn = normalize(nn + cloth*.1*vec3(sin(O.y*62.+O.z*21.+O.x*9.), sin(O.z*48.+O.y*30.)*.5, sin(O.y*44.-O.z*37.+O.x*25.)));
  }
`}  vec3 V = normalize(eye-P); float raw = dot(nn,L), d = max(mix(raw, (raw+.3)/1.3, warm*.6), 0.)*mix(1., ao, .45), h = nn.y*.5+.5, v = max(dot(nn,V),0.);
  // Lo que el propio cuerpo, o el de al lado, le tapa a la luz.
  float open = 1.-.88*roof(P,L);
  if (self > .5 && open > .05) { vec3 g = (LM*vec4(P+normalize(N)*.03,1.)).xyz*.5+.5; if (all(lessThan(abs(g-.5), vec3(.49)))) { float s = 0., e = 1.25/float(textureSize(smap,0).x); for (int i=0;i<4;i++) s += texture(smap, vec3(g.xy+e*(vec2(i&1,i>>1)*2.-1.), g.z-.0007)); open *= mix(.18, 1., s*.25); } }
  vec3 sun = sun*open, side = vec3(0.);
  ${play ? TOWERS : ''}
  vec3 lit = c * (amb*mix(vec3(.42,.46,.36), vec3(1.06), h)*(.25+.75*ao) + sun*d*.98 + side);
  lit += c*vec3(.35,.1,.05)*warm*smoothstep(.0,.3,d)*(1.-smoothstep(.3,.75,d))*.45;
  lit += sun * pow(1.-v,4.) * .16 * h * ao + sun * pow(max(dot(normalize(L+V),nn),0.),sharp) * gloss * ao;
  C = vec4(mix(lit, fog, smoothstep(70., 260., length(eye-P))*.75), ${play ? 'shadow > .1 ? exp(-max(P.y,0.)*.8) : 1.' : '1.'});
}`;
export const HFS = hfs(false);
const GFS = gfs(ROOF);
const SVS = `#version 300 es
layout(location=0) in vec2 p; out vec2 u; void main(){ u=p; gl_Position=vec4(p,.9999,1.); }`;
/** El cielo. `gris` es el de la lluvia, en lugar del sol, las nubes y las estrellas. */
export const sfs = (gris = '') => `#version 300 es
precision highp float; in vec2 u; out vec4 C; uniform vec3 top, fog, ff, rr, uu, L, sun; uniform float wet, night, time;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){
  vec3 d = normalize(ff+rr*u.x+uu*u.y); if (wet > .5) d.y = abs(d.y);
  if (d.y < -.01) { C = vec4(mix(fog, vec3(.13,.17,.18), clamp(-d.y*9.,0.,1.)),1.); return; }
  float k = max(d.y,0.), g = max(dot(d,L),0.); float to = dot(d.xz,L.xz)/max(length(L.xz),.01); vec3 c = mix(mix(mix(fog,top,.3*(1.-night)), fog, smoothstep(-.7,.7,to)), top, pow(min(k*1.5,1.),.6)); // del lado del sol, el horizonte es más claro
  if (night > .5) c += vec3(.045,.055,.075)*exp(-k*7.); // el resplandor del estadio en el aire
${gris || `  c += sun*(pow(g,6.)*.16 + pow(g,60.)*.3)*(1.-night);
  // Nubes: una sola capa que se aleja hacia el horizonte.
  vec2 q = d.xz/(k+.12)*1.1 + time*.004; float n = ns(q)*.5+ns(q*2.1+4.)*.27+ns(q*4.3+9.)*.15+ns(q*9.1)*.08, m = smoothstep(.5,.78,n)*smoothstep(.0,.14,k);
  float lit = clamp((n-(ns(q+L.xz*.25)*.5+ns((q+L.xz*.25)*2.1+4.)*.27+.12))*2.2+.62, 0., 1.);
  c = mix(c, mix(fog*.62+top*.12, vec3(.55)+sun*.45, lit)*(night > .5 ? .13 : 1.), m*(night > .5 ? .7 : .85));
`}  if (wet > .5) { C = vec4(c,1.); return; } // en el reflejo, sin estrellas ni ciudad
${gris ? '' : `  if (night > .5) { vec2 z = d.xz/(k+.3)*60.; c += step(.9965, h(floor(z)))*smoothstep(.3,.05,length(fract(z)-.5))*(1.-m)*.16; }
`}  // La ciudad, lejos.
  float az = atan(d.z,d.x)*42., b = floor(az), t = .012+.05*pow(h(vec2(b,1.)),3.)+.012*h(vec2(floor(az*3.),2.));
  if (d.y < t) { vec3 e = mix(fog*.72, top*.5+.04, .35)*(.86+.2*h(vec2(b,5.))); vec2 w = vec2(az*9., d.y*420.); c = e*(night > .5 ? .5 : 1.) + (night > .5 ? step(.8, h(floor(w)))*step(.3,fract(w.x))*step(.35,fract(w.y))*vec3(1.,.8,.55)*.28 : vec3(0.)); }
  C = vec4(c,1.);
}`;
const SFS = sfs();
/** Los carteles: una sola textura con ocho leyendas. Las últimas cuatro son del juego, no de una marca. */
export const LEMAS: [string, string][] = [['Tercer tiempo', '#0f5c3a'], ['Respeto al árbitro', '#f2c230'], ['El club es tu casa', '#8f1d2c'], ['Jugá limpio', '#1d4f91']];
export function program(gl: WebGL2RenderingContext, vs: string, fs: string) {
    const p = gl.createProgram()!;
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as [number, string][]) {
        const sh = gl.createShader(t)!; gl.shaderSource(sh, s); gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? 'shader');
        gl.attachShader(p, sh);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'program');
    const cache = new Map<string, WebGLUniformLocation | null>();
    return { p, u: (n: string) => { if (!cache.has(n)) cache.set(n, gl.getUniformLocation(p, n)); return cache.get(n)!; } };
}
type Prog = ReturnType<typeof program>;
/** Los cuerpos del partido y el público. */
const PLAY = hfs(true), CFS = cfs(ROOF);
/** Los programas de la escena, para compilarlos antes de que hagan falta (`prepara.ts`). */
export const PROGRAMS: [string, string][] = [[HVS, PLAY], [VS, FS], [BVS, BFS], [GVS, GFS], [SVS, SFS], [AVS, AFS], [CVS, CFS]];

/* ---------- mallas ---------- */
type Geo = { v: number[]; i: number[] };
/** Superficie de revolución: perfil de [radio, altura]. */
function lathe(prof: [number, number][], seg: number, flat = 1): Geo {
    const v: number[] = [], idx: number[] = [];
    prof.forEach(([r, y], j) => {
        const a = prof[Math.max(0, j - 1)], b = prof[Math.min(prof.length - 1, j + 1)], dr = b[0] - a[0], dy = b[1] - a[1], q = Math.hypot(dr, dy) || 1;
        for (let k = 0; k <= seg; k++) { const t = (k / seg) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); v.push(c * r, y, s * r * flat, (c * dy) / q, -dr / q, (s * dy) / q); }
    });
    for (let j = 0; j < prof.length - 1; j++) for (let k = 0; k < seg; k++) { const a = j * (seg + 1) + k, b = a + seg + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    return { v, i: idx };
}
function cube(): Geo {
    const v: number[] = [], i: number[] = [];
    for (const [n, a, b] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]] as [number[], number[], number[]][]) {
        const o = v.length / 6;
        for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) v.push(...[0, 1, 2].map((k) => (n[k] + a[k] * s + b[k] * t) / 2), ...n);
        i.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    return { v, i };
}
function ringGeo(): Geo {
    const v: number[] = [], i: number[] = [], S = 36;
    for (let k = 0; k <= S; k++) { const t = (k / S) * Math.PI * 2; for (const r of [0.78, 1]) v.push(Math.cos(t) * r, 0, Math.sin(t) * r, 0, 1, 0); }
    for (let k = 0; k < S; k++) { const a = k * 2; i.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    return { v, i };
}
const sphere = (seg: number, rows: number) => lathe(Array.from({ length: rows + 1 }, (_, j) => { const t = (j / rows) * Math.PI; return [Math.sin(t), -Math.cos(t)] as [number, number]; }), seg);
/** Una carta parada: la figura la pinta publico.ts. */
const card = (): Geo => ({ v: [-0.5, 0, 0, 0, 0, 1, 0.5, 0, 0, 0, 0, 1, 0.5, 1, 0, 0, 0, 1, -0.5, 1, 0, 0, 0, 1], i: [0, 1, 2, 0, 2, 3] });
const GEO: Record<MeshId, () => Geo> = {
    limb: () => lathe([[0, -1.03], [0.55, -1.02], [0.78, -0.96], [0.86, -0.7], [1, -0.3], [0.98, -0.06], [0.7, 0.06], [0, 0.1]], 10),
    ball: () => sphere(14, 9),
    fan: card,
    box: cube,
    ring: ringGeo,
};

/* ---------- escena ---------- */
export interface Light { L: [number, number, number]; sun: RGB; amb: RGB; fog: RGB; top: RGB }
const DAY: Light = { L: [0.46, 0.7, 0.5], sun: [1.38, 1.26, 1.04], amb: [0.6, 0.67, 0.78], fog: [0.74, 0.84, 0.92], top: [0.2, 0.44, 0.78] };
const DUSK: Light = { L: [-0.52, 0.46, 0.6], sun: [1.52, 1.12, 0.76], amb: [0.53, 0.59, 0.73], fog: [0.9, 0.73, 0.61], top: [0.24, 0.35, 0.58] };
const NIGHT: Light = { L: [0.62, 0.8, 0.55], sun: [1.22, 1.22, 1.2], amb: [0.58, 0.61, 0.68], fog: [0.07, 0.1, 0.19], top: [0.015, 0.025, 0.07] };

/** Cómo expone la cámara a cada hora: exposición por balance de blancos, y el color del aire. */
const TOMA: Record<'dia' | 'tarde' | 'noche', [RGB, RGB]> = { dia: [[1.13, 1.11, 1.1], [0.74, 0.82, 0.9]], tarde: [[1.07, 1.08, 1.13], [0.82, 0.74, 0.7]], noche: [[1.12, 1.11, 1.13], [0.2, 0.24, 0.31]] };

export type Quality = 'alta' | 'media' | 'baja';
/** Qué se dibuja en cada nivel. `scale` es el tope de píxeles por punto de pantalla. */
export const TIER: Record<Quality, { body: 0 | 1 | 2; /** Cuántos van en el mejor detalle; el resto usa el siguiente. */ near: number; shadows: number; crowd: number; scale: number; lines: number; fine: number; /** Reflejo en la cancha mojada: 0 no, 1 cielo y gente, 2 también los arcos. */ mirror: 0 | 1 | 2 }> = {
    alta: { body: 2, near: 8, shadows: 3, crowd: 0.56, scale: 2, lines: 4096, fine: 2, mirror: 2 },
    media: { body: 1, near: 8, shadows: 2, crowd: 0.62, scale: 1.5, lines: 2048, fine: 1, mirror: 1 },
    baja: { body: 0, near: 0, shadows: 1, crowd: 0.9, scale: 1, lines: 2048, fine: 0, mirror: 0 },
};
/** Cuántas veces más chica que la imagen va la máscara de sombras. */
export const castScale = (fine: number, w: number, h: number) => Math.max(1, Math.min(fine > 1 ? 2 : 3, Math.min(w, h) / (fine > 1 ? 540 : 400)));
/** Cuántos píxeles por punto lleva el lienzo. En la PC el juego se dibuja achicado: no se pintan más de los que entran en la pantalla. */
export function density(cv: HTMLCanvasElement, top: number): number {
    const r = cv.getBoundingClientRect(), real = Math.max(r.width, r.height) / Math.max(1, cv.clientWidth, cv.clientHeight);
    return Math.min(devicePixelRatio || 1, top) * (real > 0.2 && real < 1 ? real : 1);
}
/** Con cuántos segundos de anticipación se abre la cámara para una patada que sube. */
const AHEAD = 0.9;
/** Cuánto acompaña el ojo del teleobjetivo a la jugada a lo largo de la cancha: el resto lo hace girando. */
const RIEL = 0.74;
export type CamId = 'tv' | 'baja' | 'opuesta' | 'esquina' | 'detras' | 'frente' | 'hombro' | 'aerea' | 'tele';
/** `dir` es hacia dónde mira: fijo, o según para dónde ataca tu equipo ('ataque' y 'contra'). */
interface CamDef { id: CamId; label: string; hint: string; dir: [number, number] | 'ataque' | 'contra'; /** Cambia de rincón con el entretiempo: los palos del fondo son siempre los que atacás. */ turn?: boolean; d: number; h: number; ahead: number; fov: number; follow: number; /** Teleobjetivo: el ojo queda lejos y casi quieto, y lo que cambia es el lente. Son los metros de alto que entran en la imagen. */ alto?: number }
export const CAMERAS: CamDef[] = [
    { id: 'tv', label: 'Transmisión', hint: 'Desde la tribuna, como en la tele.', dir: [0, -1], d: 31, h: 13.6, ahead: 4.5, fov: 0.5, follow: 0.72 },
    { id: 'baja', label: 'Al ras', hint: 'Desde la línea de touch, bien cerca.', dir: [0, -1], d: 17, h: 4.6, ahead: 3, fov: 0.62, follow: 0.94 },
    { id: 'opuesta', label: 'Tribuna de enfrente', hint: 'El mismo partido desde el otro lado.', dir: [0, 1], d: 31, h: 13.6, ahead: 4.5, fov: 0.5, follow: 0.72 },
    { id: 'esquina', label: 'Diagonal', hint: 'Desde el rincón, con los palos de fondo.', dir: [0.72, -0.69], turn: true, d: 27, h: 12, ahead: 3, fov: 0.54, follow: 0.92 },
    { id: 'detras', label: 'Detrás de tu equipo', hint: 'Atacás siempre hacia arriba.', dir: 'ataque', d: 21, h: 11, ahead: 8, fov: 0.66, follow: 1 },
    { id: 'frente', label: 'De frente', hint: 'Tu equipo viene hacia la cámara.', dir: 'contra', d: 18, h: 8, ahead: 4, fov: 0.62, follow: 1 },
    { id: 'hombro', label: 'Al hombro', hint: 'Pegada al que lleva la pelota.', dir: 'ataque', d: 7.4, h: 3.3, ahead: 7, fov: 0.8, follow: 1 },
    { id: 'aerea', label: 'Aérea', hint: 'Desde arriba, para leer los espacios.', dir: [0, -1], d: 13, h: 40, ahead: 1, fov: 0.6, follow: 0.85 },
    { id: 'tele', label: 'Teleobjetivo', hint: 'De lo alto y de lejos, siguiendo la jugada con el lente.', dir: [0, -1], d: 66, h: 27, ahead: 4, fov: 0.31, follow: 0.5, alto: 22 },
];
export interface CamAsk { /** «Tu jugador»: `me` es siempre el mismo, aunque la jugada esté en la otra punta. */ solo?: boolean; mode: 'tv' | 'kick' | 'set' | 'joy'; at: { x: number; z: number; dx: number; dz: number; /** Todo pasa en un metro cuadrado: más encima. */ near?: boolean; /** De qué costado del scrum está el nueve: la cámara va atrás de él. */ nine?: number } | null; /** El que hizo el try o el gol, mientras festeja. */ hero?: { x: number; z: number }; shake: number; /** El último golpe, para que la cámara y el pasto lo acusen. */ blow?: Blow; id: CamId; zoom: number; attack: number; tight: boolean; /** Tu equipo no tiene la pelota. */ defend?: boolean; /** Quién ataca en el mano a mano de hockey. */ duel?: Side; /** El jugador que manejás, para no perderlo en las patadas. */ me?: number; /** A dónde va la patada que estás apuntando. */ aim?: { x: number; z: number } | null; /** Para mirar el estadio: el ojo y el punto que mira. */ fly?: { eye: [number, number, number]; look: [number, number, number]; fov: number } }

type Group = 'c' | 'n' | 's' | 'e' | 'w' | /** Los palos de cada lado: si quedan delante de la cámara se dibujan transparentes. */ 'pw' | 'pe' | /** El club alrededor: lo que va pegado al piso y lo que tiene alto. */ 'p' | 'x';
/** Hacia afuera de la cancha, para saltear la tribuna que queda detrás de la cámara. */
const OUT: Record<Group, [number, number]> = { c: [0, 0], pw: [0, 0], pe: [0, 0], p: [0, 0], x: [0, 0], n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };

export class Scene {
    private gl: WebGL2RenderingContext;
    private main: Prog; private body: Prog; private ground: Prog; private sky: Prog;
    private meshes = {} as Record<MeshId, { vao: WebGLVertexArrayObject; buf: WebGLBuffer; n: number; cap: number }>;
    private statics: { id: MeshId; vao: WebGLVertexArrayObject; buf: WebGLBuffer; n: number; count: number; g: Group }[] = [];
    private bodies = new Map<number, { vao: WebGLVertexArrayObject; n: number }>();
    private rig = new Rig(); private crew: Crew | null = null; private human: Human | null; private skinned: Prog | null = null; private skin: WebGLTexture | null = null; private people = new Map<number, { vao: WebGLVertexArrayObject; n: number }>();
    private out = batches(); private bones: WebGLTexture;
    private quad: WebGLVertexArrayObject;
    private lines: WebGLTexture; private nums: WebGLTexture; private badge: WebGLTexture; private face: [number, number] = [0, -1];
    private light: Light = DAY; private lamps: [number, number, number][] = [];
    private dress: [Dress, Dress]; private gk: Dress;
    private eye = [0, 24, 50]; private look = [0, 0, 0]; private fov = 0.6; private first = true; private last = '';
    private sport: Sport; private female: boolean; private lines2: [number, number];
    private canvas: HTMLCanvasElement;
    /** Baja sola si el equipo no llega. */
    quality: Quality;
    /** Hacia dónde mira la cámara sobre el piso: los controles se mueven según esto. */
    fwd: [number, number] = [0, -1];
    hype = 0; /** Quién festeja: 0 el local, 1 la visita, -1 toda la tribuna. */ goza: 0 | 1 | -1 = -1; private led = false;
    /** Los que miran, dibujados aparte. */ private crowd: Prog;
    private signs: Prog; private signsTex: WebGLTexture; private signsMesh: { g: Group; vao: WebGLVertexArrayObject; n: number; /** Dónde empieza el reflejo en el pasto. */ piso: number }[]; private bright = false; private dusk = false; /** Se está mirando el estadio: no se esconde ninguna tribuna. */ private flying = false; private solo: Place | null = null; private outside: boolean; private board: { vao: WebGLVertexArrayObject; buf: WebGLBuffer; n: number } | null = null; private turf = 1;
    private names: WebGLTexture; private cells = new Map<string, number>();
    private post: Post; private smap: { f: WebGLFramebuffer; t: WebGLTexture; n: number } | null = null; private roofs = new Float32Array(8);
    /** La máscara de sombras, el reflejo del piso mojado y el grano del pasto. */ private cast: Sheet; private mir: Sheet; private grain: WebGLTexture;
    /** Tierra y transpiración de cada uno. */ private wear = new Wear(); private laid = new Laid();
    /** Dónde se dibujó la pelota por última vez, y la patada que está saliendo: de dónde cae, contra el que patea, y dónde le pega. */ private shown: Vec = [0, 0, 0]; private leave: { i: number; at: number; from: Vec; to: Vec } | null = null;
    /** La pelota cae al botín, recibe el golpe y alcanza a la de verdad. */
    private booted(line: View[], b: Frame['ball'], low: number): Vec | null {
        const v = line.find((q) => q.anim === 'kick' && q.at < GOLPE + ALCANZA && Math.hypot(b.x - q.x, b.z - q.z) < 18); let l = this.leave;
        if (!v) return (this.leave = null);
        if (!l || l.i !== v.i || v.at < l.at) {
            const f = this.shown; if (v.at > 0.06 || Math.hypot(f[0] - v.x, f[2] - v.z) > 2.2) return (this.leave = null);
            l = this.leave = { i: v.i, at: v.at, from: [f[0] - v.x, f[1], f[2] - v.z], to: [0, 0, 0] };
        }
        const k = v.at / GOLPE, a = Math.atan2(b.vz, b.vx), tee = l.from[1] < 0.45, hit: Vec = [Math.cos(a) * 0.72 - Math.sin(a) * 0.1, tee ? l.from[1] : 0.36, Math.sin(a) * 0.72 + Math.cos(a) * 0.1]; l.at = v.at;
        // La que está en el piso lo espera ahí; si había quedado atrás (cambió la jugada), aparece adelante del botín.
        if (tee) { if (l.from[0] * Math.cos(a) + l.from[2] * Math.sin(a) > 0.35) { hit[0] = l.from[0]; hit[2] = l.from[2]; } else l.from = [...hit]; }
        if (k < 1) { l.to = [v.x + hit[0], hit[1], v.z + hit[2]]; return [v.x + l.from[0] + (hit[0] - l.from[0]) * k, l.from[1] + (hit[1] - l.from[1]) * k * k, v.z + l.from[2] + (hit[2] - l.from[2]) * k]; }
        const j = Math.min(1, (v.at - GOLPE) / ALCANZA); return [l.to[0] + (b.x - l.to[0]) * j, l.to[1] + (low - l.to[1]) * j, l.to[2] + (b.z - l.to[2]) * j];
    }
    /** Partido jugado sin dibujar: el que salta minutos igual llega sucio. */
    vive(f: Frame, dt: number) { this.rain?.pasa(dt); const cede = 1 - this.turf + (this.rain ? MANCHA : 0); this.wear.feed(f, dt, cede, this.rain ? EMPAPA : 0); if (this.sport === 'rugby') this.huellas.feed(f, dt, cede); }
    private huellas = new Huellas(); private trod: WebGLTexture | null = null; private subido = -9;
    /** Sube las marcas a la placa, a lo sumo dos veces por segundo. */
    private marcar(time: number) {
        const gl = this.gl; if (this.trod && (!this.huellas.sucio || Math.abs(time - this.subido) < 0.5)) return;
        gl.activeTexture(gl.TEXTURE12); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        if (!this.trod) { this.trod = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, this.trod); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, COLS, FILAS, 0, gl.RED, gl.UNSIGNED_BYTE, this.huellas.mapa); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
        else { gl.bindTexture(gl.TEXTURE_2D, this.trod); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, COLS, FILAS, gl.RED, gl.UNSIGNED_BYTE, this.huellas.mapa); }
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.activeTexture(gl.TEXTURE0); this.huellas.sucio = false; this.subido = time;
    }
    /** Lo que agrega la lluvia. En seco no existe. */ private rain: Lluvia | null = null;
    private bits: { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number }[] = []; private spat = 0;

    constructor(canvas: HTMLCanvasElement, m: Pick<Match, 'sport' | 'teams'> & { /** Llueve. */ wet?: boolean }, opt: { /** Menos movimiento: llueve sin gotas. */ calm?: boolean; female: boolean; quality: Quality; /** Los nombres de los equipos en los carteles. */ signs?: [string, string]; /** Las leyendas del juego, en el idioma de quien juega. */ lemas?: string[]; human?: Human | null; /** Con todo el club alrededor. */ outside?: boolean }) {
        const gl = canvas.getContext('webgl2', { antialias: false, stencil: true, alpha: false, powerPreference: 'high-performance' });
        if (!gl) throw new Error('webgl2');
        this.gl = gl; this.canvas = canvas; this.outside = !!opt.outside; this.sport = m.sport; this.female = opt.female; this.quality = opt.quality;
        if (m.wet) this.rain = new Lluvia(gl, (v, f) => program(gl, v, f), opt.calm);
        this.main = program(gl, VS, FS); this.body = program(gl, BVS, BFS); this.ground = program(gl, GVS, this.rain ? gfs(ROOF, MOJADO, m.sport === 'rugby' ? PISADO : undefined) : m.sport === 'rugby' ? gfs(ROOF, undefined, PISADO) : GFS); this.sky = program(gl, SVS, this.rain ? sfs(TAPADO) : SFS); this.signs = program(gl, AVS, AFS); this.crowd = program(gl, CVS, CFS); this.human = null;
        for (const id of Object.keys(GEO) as MeshId[]) this.meshes[id] = this.mesh(id);
        this.quad = gl.createVertexArray()!; gl.bindVertexArray(this.quad);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
        this.post = new Post(gl, this.quad, (v, f) => program(gl, v, f));
        this.cast = new Sheet(gl); this.mir = new Sheet(gl, true); this.grain = this.tile(turfGrain()); { const t = this.tile(clothGrain()); gl.activeTexture(gl.TEXTURE11); gl.bindTexture(gl.TEXTURE_2D, t); } for (const k of [6, 8, 9]) { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, this.grain); } gl.activeTexture(gl.TEXTURE0);
        this.bones = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, this.bones);
        gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, ROW, MAX_BODIES);
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        if (opt.human) this.attach(opt.human);
        this.dress = [dressOf(m.teams[0].kit), dressOf(m.teams[1].kit)]; this.gk = keeperDress([m.teams[0].kit, m.teams[1].kit]); this.judge = judgeDress([m.teams[0].kit, m.teams[1].kit]);
        this.lines2 = m.sport === 'rugby' ? [64, 40] : [51, 32];
        this.lines = this.unaVez(paintLines(m.sport, this.lines2, Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), TIER[opt.quality].lines)));
        this.badge = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, this.badge); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.generateMipmap(gl.TEXTURE_2D);
        this.nums = this.unaVez(paintNumbers()); gl.activeTexture(gl.TEXTURE10); gl.bindTexture(gl.TEXTURE_2D, this.unaVez(paintCrowd(), true)); gl.activeTexture(gl.TEXTURE0);
        this.names = this.pintaNombres();
        const [A, B] = m.teams;
        this.signsTex = this.unaVez(paintSigns([[opt.signs?.[0] ?? A.name, A.kit.a], ['G22 SCORES', '#f2f2ee'], [m.sport === 'rugby' ? 'PRIMERA RUGBY' : 'PRIMERA HOCKEY', '#121722'], [opt.signs?.[1] ?? B.name, B.kit.a], ...LEMAS.map(([t, c], i): [string, string] => [opt.lemas?.[i] ?? t, c])], contrast, opt.quality === 'alta' ? 1 : 0.5)); // a media, el doble no se llega a ver y son ocho megas
        this.signsMesh = signGeo(m.sport).map(({ g, v, piso }) => ({ g, piso, ...this.sheet(v) }));
        this.build(m);
    }
    /** Triángulos con su lugar en la textura de los carteles. */
    private sheet(v: number[]) {
        const gl = this.gl, vao = gl.createVertexArray()!, buf = gl.createBuffer()!; gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
        for (const [l, n, o] of [[0, 3, 0], [1, 2, 12]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 20, o); }
        gl.bindVertexArray(null); return { vao, buf, n: v.length / 5 };
    }
    /** Levanta el estadio del local: la luz, las sombras de los techos y las tribunas. Se puede volver a llamar para cambiarlo. */
    build(m: Pick<Match, 'teams'>, /** Una sola parte, sin lo demás. */ solo: Place | null = null) {
        this.solo = solo === 'todo' ? null : solo;
        const gl = this.gl, [A, B] = m.teams, st = A.stadium, more = A.ground?.more ?? {}, hour = hourOf(A.ground, st), unit = (v: number[]) => { const q = Math.hypot(...v); return v.map((x) => x / q) as [number, number, number]; };
        const base = hour === 'noche' ? NIGHT : hour === 'tarde' ? DUSK : DAY;
        const green = A.ground?.turf ?? st, sown = A.ground?.site?.at === 'pasto' ? A.ground.site.done * 0.85 : 0, soon = GRADE.find((q) => q > green) ?? 5; this.turf = (TURF[green - 1] ?? 1) * (1 - sown) + (TURF[soon - 1] ?? 1) * sown; // con la obra en marcha, el pasto va creciendo
        const glow = hour === 'noche' ? [0.74, 0.84, 0.94, 1, 1.05][(A.ground?.lights ?? st) - 1] ?? 1 : 1; // con pocas luces, la noche se juega más oscura
        this.light = { ...base, L: unit(base.L), sun: base.sun.map((v) => v * glow) as RGB, amb: base.amb.map((v) => v * (0.5 + glow * 0.5)) as RGB }; this.bright = hour === 'noche'; this.led = st >= LED; this.dusk = hour === 'tarde'; this.roofs.fill(0);
        if (this.rain) this.light = nublado(this.light, this.bright);
        // De día, las tribunas con techo le hacen sombra a la cancha. Con el cielo tapado, no.
        if (!this.bright && !this.rain) roofsOf(this.sport, st, more).filter(([x, z]) => x * this.light.L[0] + z * this.light.L[2] > 0.05).slice(0, 2).forEach((r, i) => this.roofs.set(r, i * 4));
        // De noche hay una sombra por torre de luz.
        this.lamps = this.bright ? [this.light.L, unit([-0.85, 0.72, 0.5]), unit([0.5, 0.72, -0.9])] : [this.light.L];
        for (const s of this.statics) { gl.deleteVertexArray(s.vao); gl.deleteBuffer(s.buf); }
        this.statics = [];
        const boards: Sign[] = [], all = stadium(this.sport, st, [A.kit.a, A.kit.b], [B.kit.a, B.kit.b], TIER[this.quality].crowd, A.ground, this.outside ? boards : undefined, this.solo);
        if (this.board) { gl.deleteVertexArray(this.board.vao); gl.deleteBuffer(this.board.buf); this.board = null; }
        if (boards.length) this.board = this.sheet(boards.flatMap((q) => { const p = (a: number, b: number) => [q.x + q.dir * a * q.w * 0.5, q.y + b * q.h * 0.5, q.z, (a + 1) / 2, (b > 0 ? 0.02 : 0.98) / LEYENDAS]; return [p(-1, -1), p(1, -1), p(1, 1), p(-1, -1), p(1, 1), p(-1, 1)].flat(); }));
        for (const g of Object.keys(all) as Group[]) for (const id of Object.keys(all[g]) as MeshId[]) { const b = all[g][id]; if (b.n) { const k = this.mesh(id, b.data.subarray(0, b.n * STRIDE)); this.statics.push({ id, vao: k.vao, buf: k.buf, n: k.n, count: b.n, g }); } }
    }
    /** El cuerpo con modelo, en el detalle pedido o el que haya bajado. */
    private personMesh(want: number) {
        // El -1 es la silueta: el cuerpo liviano, para las sombras del piso.
        const have = this.human!.mesh; let q = want as -1 | 0 | 1 | 2; while (q > 0 && !have[q as 0]) q--;
        const had = this.people.get(q); if (had) return had;
        const gl = this.gl, base = have[Math.max(0, q) as 0 | 1 | 2]!, g = q < 0 ? { v: base.v, i: silueta(base) } : base, vao = gl.createVertexArray()!, F = HSTRIDE;
        gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, g.v, gl.STATIC_DRAW);
        for (let l = 0; l < 7; l++) gl.enableVertexAttribArray(l);
        gl.vertexAttribPointer(0, 3, gl.SHORT, true, F, 0); gl.vertexAttribPointer(1, 4, gl.BYTE, true, F, 8); gl.vertexAttribPointer(6, 2, gl.BYTE, true, F, 6); gl.vertexAttribPointer(2, 2, gl.SHORT, true, F, 12);
        gl.vertexAttribIPointer(3, 4, gl.UNSIGNED_BYTE, F, 16); gl.vertexAttribPointer(4, 4, gl.UNSIGNED_BYTE, true, F, 20); gl.vertexAttribIPointer(5, 4, gl.UNSIGNED_BYTE, F, 24);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.i, gl.STATIC_DRAW); gl.bindVertexArray(null);
        const r = { vao, n: g.i.length }; this.people.set(q, r); return r;
    }
    private bodyMesh(q: 0 | 1 | 2) {
        const had = this.bodies.get(q); if (had) return had;
        const gl = this.gl, g = bodyGeo(q), vao = gl.createVertexArray()!, F = BODY_STRIDE * 4;
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, g.v, gl.STATIC_DRAW);
        for (const [l, n, o] of [[0, 3, 0], [1, 3, 12], [2, 3, 24], [3, 2, 36]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, F, o); }
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.i, gl.STATIC_DRAW);
        gl.bindVertexArray(null);
        const r = { vao, n: g.i.length }; this.bodies.set(q, r); return r;
    }
    private mesh(id: MeshId, fixed?: Float32Array) {
        const gl = this.gl, g = GEO[id](), vao = gl.createVertexArray()!;
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g.v), gl.STATIC_DRAW);
        for (const [l, o] of [[0, 0], [1, 12]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 24, o); }
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(g.i), gl.STATIC_DRAW);
        const buf = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        if (fixed) gl.bufferData(gl.ARRAY_BUFFER, fixed, gl.STATIC_DRAW);
        for (let k = 0; k < 6; k++) { gl.enableVertexAttribArray(2 + k); gl.vertexAttribPointer(2 + k, 4, gl.FLOAT, false, STRIDE * 4, k * 16); gl.vertexAttribDivisor(2 + k, 1); }
        gl.bindVertexArray(null);
        return { vao, buf, n: g.i.length, cap: 0 };
    }
    /** El emblema de la competencia. Llega aparte porque se vuelve a pintar cuando termina de bajar la letra. */
    setEmblem(c: TexImageSource) { const gl = this.gl; gl.deleteTexture(this.badge); this.badge = this.texture(c, true, true); }
    private texture(c: TexImageSource, aniso: boolean, pre = false) {
        const gl = this.gl, t = gl.createTexture()!;
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pre);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        const e = aniso && gl.getExtension('EXT_texture_filter_anisotropic');
        if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 8);
        return t;
    }
    /** Un dibujo que se sube una sola vez: el lienzo se suelta ahí mismo. La cancha sola son decenas de megas que el teléfono seguía contando. */
    private unaVez(c: HTMLCanvasElement, pre = false) { const t = this.texture(c, true, pre); c.width = c.height = 0; return t; }
    /** Un grano de materia.ts como textura que se repite. */
    private tile(d: Uint8Array) {
        const gl = this.gl, t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, GRAIN, GRAIN, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D);
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, this.quality === 'alta' ? 4 : 2);
        return t;
    }
    /** Cambia a los cuerpos con modelo cuando terminan de bajar. Hasta entonces se juega con los dibujados. */
    attach(h: Human) {
        const gl = this.gl; if (gl.isContextLost() || this.human === h) return;
        if (!this.skinned) {
            this.skinned = program(gl, HVS, PLAY); gl.deleteTexture(this.bones); this.bones = gl.createTexture()!;
            gl.bindTexture(gl.TEXTURE_2D, this.bones); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, HROW, HMAX);
            for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        }
        for (const p of this.people.values()) gl.deleteVertexArray(p.vao);
        this.people.clear(); if (this.skin) gl.deleteTexture(this.skin);
        this.skin = h.skin ? this.texture(h.skin, true) : null; this.crew = new Crew(h.meta); this.human = h;
    }
    /** En qué celda está el apellido. La primera vez que aparece hay que volver a pintar la lámina: un cambio trae uno nuevo. */
    private nameCell(name: string, fresh: { on: boolean }) {
        const had = this.cells.get(name); if (had) return had;
        if (this.cells.size >= 128) return 0;
        const n = this.cells.size + 1; this.cells.set(name, n); fresh.on = true; return n;
    }
    /** La lámina de los apellidos. Se pinta entera y el lienzo se suelta: pasa pocas veces por partido y guardarlo eran cuatro megas. */
    private pintaNombres() {
        const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d')!;
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.globalCompositeOperation = 'lighter';
        for (const [name, cell] of this.cells) {
            const n = cell - 1, t = name.toUpperCase(); let px = 28; const face = () => { g.font = `900 ${px}px Outfit, Arial, sans-serif`; };
            face(); const wide = g.measureText(t).width; if (wide > 238) { px = Math.max(12, Math.floor((px * 238) / wide)); face(); }
            const x = (n % 4) * 256 + 128, y = Math.floor(n / 4) * 32 + 17; g.strokeStyle = '#0f0'; g.lineWidth = 4; g.strokeText(t, x, y); g.fillStyle = '#f00'; g.fillText(t, x, y);
        }
        return this.unaVez(c);
    }
    /** La profundidad vista desde la luz, alrededor de la jugada: con eso los cuerpos se hacen sombra entre sí. */
    private shade(n: number, at: { x: number; z: number }, L: number[], draw: (M: M4) => void): M4 | null {
        const gl = this.gl; gl.activeTexture(gl.TEXTURE5);
        if (this.smap?.n !== n) {
            if (this.smap) { gl.deleteTexture(this.smap.t); gl.deleteFramebuffer(this.smap.f); }
            const t = gl.createTexture()!, f = gl.createFramebuffer()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, n, n);
            for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
            gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); this.smap = { f, t, n };
        }
        if (n < 2) { gl.bindTexture(gl.TEXTURE_2D, this.smap!.t); gl.activeTexture(gl.TEXTURE0); return null; }
        const r = n > 1500 ? 20 : 14, o = ident(); o[0] = o[5] = 1 / r; o[10] = -1 / 40; o[14] = -1;
        const M = mul(o, lookAt([at.x + L[0] * 40, L[1] * 40, at.z + L[2] * 40], [at.x, 0, at.z]));
        gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, this.smap!.f); gl.viewport(0, 0, n, n); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
        draw(M); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, this.smap!.t); gl.activeTexture(gl.TEXTURE0);
        return M;
    }
    private felt = 0;
    /** Gotas de la cancha mojada y pasto que salta: poca cosa y chica, para que se note el golpe. */
    private spray(f: Frame, dt: number, out: Batches, hit?: Blow) {
        const rugby = this.sport === 'rugby', dry = rugby && !this.rain, b = f.ball, sp = Math.hypot(b.vx, b.vz); this.spat += dt;
        const put = (x: number, z: number, vx: number, vz: number, n: number) => { for (let i = 0; i < n && this.bits.length < 60; i++) { const a = Math.random() * 6.28, q = 0.4 + Math.random(); this.bits.push({ x, y: 0.05, z, vx: vx + Math.cos(a) * q, vy: 1 + Math.random() * 1.6, vz: vz + Math.sin(a) * q, t: 0 }); } };
        if (hit && hit.id !== this.felt) { this.felt = hit.id; if (rugby && hit.v > 0.4) put(hit.x, hit.z, hit.dx * 1.6 * hit.v, hit.dz * 1.6 * hit.v, Math.round(4 + hit.v * 14)); }
        if (this.spat > 0.03 && dt > 0) {
            this.spat = 0;
            if (!dry && b.y < 0.2 && sp > (this.rain ? 5 : 9)) put(b.x, b.z, b.vx * 0.22, b.vz * 0.22, 2);
            if (rugby) for (const v of f.views) if (v.anim === 'fall' && v.at < 0.16) put(v.x, v.z, v.vx * 0.3, v.vz * 0.3, 1);
        }
        for (const q of this.bits) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vy -= 9 * dt; }
        this.bits = this.bits.filter((q) => q.y > 0 && q.t < 0.8);
        for (const q of this.bits) { const m = ident(); move(m, q.x, q.y, q.z); const r = (dry ? 0.02 : 0.011) * (1 - q.t); out.ball.add(scale(m, r, r, r), dry ? [0.16, 0.34, 0.12] : [0.82, 0.92, 1], dry ? 0 : 8); }
    }
    /** Suelta la placa y el lienzo en el momento: si no, el teléfono los sigue contando hasta que junta la basura. */
    dispose() { this.gl.getExtension('WEBGL_lose_context')?.loseContext(); this.canvas.width = this.canvas.height = 1; }

    /** Dónde se ve un lugar de la cancha, de 0 a 1 en la pantalla. Null si quedó detrás de la cámara. */
    project(x: number, y: number, z: number): [number, number] | null {
        const m = this.vp; if (!m) return null;
        const w = m[3] * x + m[7] * y + m[11] * z + m[15]; if (w <= 0.1) return null;
        return [(((m[0] * x + m[4] * y + m[8] * z + m[12]) / w) + 1) / 2, (1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w) / 2];
    }
    private vp: Float32Array | number[] | null = null;
    /** Cuánto se abrió la cámara por una patada: sube y baja de a poco. */
    private air = 0;

    /** El juego se rearmó en otro lado: el próximo cuadro arranca desde ahí, sin barrer la cancha. */
    cut() { this.first = true; }
    private judge!: Dress;
    /** Hace cuánto que se festeja. */
    private joy = 0;
    /** El peso de la cámara de lejos. */
    private get riel() { return (this.grua ??= new Grua()); } private grua?: Grua;
    private camera(f: Frame, cam: CamAsk, dt: number, time: number, replay: boolean) {
        const W = this.canvas.width, H = this.canvas.height, asp = W / H, rugby = this.sport === 'rugby';
        const b = f.ball, def = CAMERAS.find((q) => q.id === cam.id) ?? CAMERAS[0];
        let e: number[], l: number[], fov = 0.5, snapTo = this.first, k = 4; this.flying = !!cam.fly;
        let fw: [number, number] = def.dir === 'ataque' ? [cam.attack, 0] : def.dir === 'contra' ? [-cam.attack, 0] : def.turn ? [def.dir[0] * cam.attack, def.dir[1]] : def.dir;
        // En vertical se ve menos ancho: se aleja y se abre.
        const tall = asp < 1 ? 1.35 : asp > 1.9 ? 0.94 : 1, tele = def.alto && (cam.mode === 'tv' || (cam.mode === 'set' && !cam.at?.nine)) && !cam.fly && !replay ? def.alto * cam.zoom * (asp > 1.9 ? 0.84 : 1) * (rugby ? 1 : 0.9) : 0, lente = (alto: number) => 2 * Math.atan(alto / 2 / Math.hypot(def.d, def.h));
        if (cam.mode !== 'joy') this.joy = 0;
        if (cam.fly) {
            e = [...cam.fly.eye]; l = [...cam.fly.look]; fov = cam.fly.fov; k = 9;
        } else if (replay) {
            const s = b.x >= 0 ? 1 : -1; e = [b.x - s * 7.5, 2.7, b.z + (b.z > 0 ? -10 : 10)]; l = [b.x, 1, b.z]; fov = 0.6; k = 3;
        } else if (cam.mode === 'kick' && cam.at) {
            const c = cam.at, back = rugby ? 11.5 : 8.5; e = [c.x - c.dx * back, rugby ? 3.9 : 3.2, c.z - c.dz * back]; l = [c.x + c.dx * 20, rugby ? 2.6 : 0.6, c.z + c.dz * 20]; fov = 0.72; k = 9; fw = [c.dx, c.dz];
        } else if (cam.mode === 'joy') {
            const c = cam.at ?? { x: 0, z: 0 }, a = time * 0.22 + 1.2; e = [c.x + Math.cos(a) * 17, 5, c.z + Math.sin(a) * 17]; l = [c.x, 1.2, c.z]; fov = 0.62;
            if (cam.at && cam.hero) {
                // El que lo hizo: la cámara lo espera de frente, baja, y se le va acercando mientras festeja.
                this.joy += dt; const h = cam.hero, near = Math.min(1, this.joy / 3.2), q = near * near * (3 - 2 * near), r = 8.2 - 3.9 * q;
                // Del lado del fondo. Si no entra porque están el arco o los carteles, se abre para el costado.
                const room = Math.max(-0.2, Math.min(1, ((rugby ? 60 : 44) - h.x * cam.at.dx) / r)), w = Math.max(0.75 - 0.45 * q, Math.acos(room));
                e = [h.x + cam.at.dx * Math.cos(w) * r, 2.1 - 0.5 * q, h.z + (h.z > 0 ? -1 : 1) * Math.sin(w) * r]; l = [h.x, 1.25, h.z]; fov = 0.52; k = 5;
            }
        } else if (cam.mode === 'set' && cam.at?.nine && cam.id !== 'aerea') {
            // Se arma el scrum: por encima del hombro del que la mete, a la altura de los ojos.
            const c = cam.at, s = fw[1] ? -Math.sign(fw[1]) : cam.at.nine; /* Siempre del lado de la cámara elegida: si no, al abrirse se da vuelta la cancha. */ e = [c.x + c.dx * 0.8, 2.05, c.z + s * 4.5]; l = [c.x, 0.85, c.z - s * 0.6]; fov = 0.66; k = 5;
        } else if (tele && cam.mode === 'set' && cam.at) {
            // Scrum y line con el teleobjetivo: no se mueve de su lugar, cierra el lente.
            const c = cam.at; e = [c.x * RIEL, def.h, c.z * def.follow - fw[1] * def.d]; l = [c.x, 1, c.z + fw[1]]; fov = lente(tele * (c.near ? 0.6 : 0.74)); k = 1.9;
        } else if (cam.mode === 'set' && cam.at) {
            // Scrum y line: la cámara elegida, pero encima de la jugada.
            const c = cam.at, up = cam.id === 'aerea', d = up ? 8 : c.near ? 14 : 18.5, h = up ? (c.near ? 18 : 23) : c.near ? 5.6 : 8; e = [c.x - fw[0] * d, h, c.z - fw[1] * d]; l = [c.x + fw[0], 1, c.z + fw[1]]; fov = 0.56;
        } else {
            // En hockey, detrás y defendiendo, hace falta ver a las que vienen: más lejos y centrada en la bocha.
            const wide = !rugby && cam.defend && def.id === 'detras', near = tele ? 1 : cam.zoom * tall * (rugby ? 1 : 0.9) * (cam.tight ? 0.76 : 1) * (wide ? 1.3 : 1), lead = tele ? Math.max(-7, Math.min(7, b.vx * 0.72)) : Math.max(-3.5, Math.min(3.5, b.vx * 0.25)), mx = rugby ? 57 : 45;
            const x = Math.max(-mx, Math.min(mx, b.x + (fw[0] ? 0 : lead))), z = b.z * def.follow, d = def.d * near, h = def.h * near;
            e = [(fw[0] ? x : x * (tele ? RIEL : 0.94)) - fw[0] * d, h, z - fw[1] * d]; l = [x + fw[0] * (wide ? 3 : def.ahead), def.id === 'hombro' || def.id === 'baja' ? 1.1 : 0, z + fw[1] * def.ahead];
            // Un paso a la derecha: los botones no tapan al compañero de ese lado.
            if (rugby && def.id === 'detras') for (const v of [e, l]) v[2] += fw[0] * 1.8; fov = def.fov; k = cam.id === 'hombro' ? 7 : 3.6;
            // El lente abre cuando la jugada corre y cierra cuando se frena o se arma un ruck.
            if (tele) { fov = lente(tele * (0.96 + 0.2 * Math.min(1, Math.hypot(b.vx, b.vz) / 9)) * (cam.tight ? 0.9 : 1)); k = 2.2; }
            const flying = rugby && b.holder < 0 && (b.y > 3.5 || (b.vy > 5 && Math.hypot(b.vx, b.vz) > 6)), aim = flying ? null : cam.aim ?? null;
            this.air += ((flying || aim ? 1 : 0) - this.air) * (1 - Math.exp(-dt * (aim ? 3 : flying ? 1.5 : 2.4)));
            const gk = cam.duel === undefined ? undefined : f.views.find((v) => v.gk && v.team !== cam.duel), me = f.views.find((v) => v.i === cam.me);
            if (gk && gk.i === cam.me) {
                // Atajando: la cámara va detrás del arco, por encima del travesaño, y entran las dos.
                const s = gk.x >= 0 ? 1 : -1, far = Math.min(1, Math.hypot(gk.x - b.x, gk.z - b.z) / 24);
                e = [s * 53.5, 5.6, gk.z * 0.5]; l = [gk.x - s * (4 + far * 7), 0.4, gk.z * 0.4 + b.z * 0.4]; fov = 0.7; fw = [-s, 0];
            } else if (gk) {
                // Mano a mano: entran la que ataca y la arquera, aunque arranquen lejos.
                const dx = gk.x - b.x, dz = gk.z - b.z, wide = Math.min(0.5, Math.hypot(dx, dz) / 60);
                // Desde atrás el ojo no se adelanta: si no, pasa por encima de la que lleva la bocha.
                for (const v of fw[0] && !fw[1] ? [l] : [e, l]) { v[0] += dx * 0.5; v[2] += dz * 0.5 * def.follow; }
                for (let i = 0; i < 3; i++) e[i] += (e[i] - l[i]) * wide;
            }
            else if (me && cam.solo) {
                // Con uno solo para manejar, entran él y la pelota: si están lejos, la cámara se abre lo que haga falta, hasta un tope.
                const by = framing(e as P3, l as P3, asp < 1 ? fov * 1.25 : fov, asp, [{ at: [b.x, b.y, b.z], edge: [0.8, 0.8, 0.7] }, ...[0, 2].map((y): Spot => ({ at: [me.x, y, me.z], fixed: true, edge: [0.84, 0.76, 0.66] }))], tele ? 130 : 60), out = framing(this.eye as P3, this.look as P3, this.fov, asp, [{ at: [me.x, 1, me.z], fixed: true, edge: [0.86, 0.84, 0.74] }], 0).some((v) => Math.abs(v) > 0.05);
                for (const v of [e, l]) for (let i = 0; i < 3; i++) v[i] += by[i]; k = Math.max(k, out ? 12 : 4);
            } else if (me && cam.id !== 'aerea') {
                // El que manejás siempre en cuadro: si quedó atrás o a un costado de la pelota, la cámara se corre hasta agarrarlo.
                const dx = me.x - x, dz = me.z - z, a = dx * fw[0] + dz * fw[1], c = dz * fw[0] - dx * fw[1];
                const pitch = Math.atan2(e[1] - l[1], d + def.ahead), back = d - e[1] / Math.tan(pitch + fov / 2) - 1.5, side = Math.hypot(d + a, e[1]) * Math.tan(fov / 2) * asp * 0.82;
                const A = a < -back ? Math.max(-10, a + back) : 0, C = Math.abs(c) > side ? Math.sign(c) * Math.min(14, Math.abs(c) - side) : 0;
                for (const v of [e, l]) { v[0] += A * fw[0] - C * fw[1]; v[2] += A * fw[1] + C * fw[0]; }
            }
            if (flying || aim) {
                // Patada en el aire o por salir: la cámara se aleja, sin girar, hasta que entran el que manejás, la pelota y el lugar donde cae. Si no alcanza, el jugador no se pierde nunca.
                const t = Math.min(4, (b.vy + Math.sqrt(Math.max(0, b.vy * b.vy + 19.6 * b.y))) / 9.8), to = aim ?? { x: b.x + b.vx * t, z: b.z + b.vz * t }, open = asp < 1 ? fov * 1.25 : tele ? (fov += (fov * 1.4 - fov) * this.air) : fov;
                const spots: Spot[] = [{ at: [Math.max(-62, Math.min(62, to.x)), 0, Math.max(-39, Math.min(39, to.z))], edge: [0.9, 0.86, 0.8] }, { at: [b.x, b.y, b.z], edge: [0.92, 0.9, 0.86] }];
                // Subiendo, la cámara va adelante de la pelota: si la siguiera, se le escaparía por arriba.
                if (b.vy > 0 && !aim) { const n = Math.min(AHEAD, b.vy / 9.8); spots.push({ at: [b.x + b.vx * n, b.y + (b.vy - 4.9 * n) * n, b.z + b.vz * n], edge: [0.92, 0.9, 0.86] }); }
                if (me) for (const y of [0, 2.1]) spots.push({ at: [me.x, y, me.z], fixed: true, edge: [0.8, 0.78, 0.62] });
                // Si justo quedó afuera (te tocó uno que estaba lejos), llega más rápido.
                const late = !this.first && framing(this.eye as P3, this.look as P3, this.fov, asp, spots.filter((q) => q.fixed), 0).some((v) => Math.abs(v) > 0.05); if (late) this.air += (1 - this.air) * (1 - Math.exp(-dt * 8));
                const by = framing(e as P3, l as P3, open, asp, spots, tele ? 150 : asp < 1 ? 110 : 82); for (const v of [e, l]) for (let i = 0; i < 3; i++) v[i] += by[i] * this.air;
                k = late ? 6.5 : aim ? 3.2 : 2.6;
            } else if (b.y > 5) { l[1] += (b.y - 5) * 0.35; fov += Math.min(0.08, (b.y - 5) * 0.02); }
        }
        this.fwd = fw;
        // El emblema mira a la cámara, también en la repetición y en las patadas.
        const f0: [number, number] = replay ? [l[0] - e[0], l[2] - e[2]] : fw, fl = Math.hypot(f0[0], f0[1]) || 1;
        const tag = `${cam.id}${cam.attack}${replay}`;
        if (tag !== this.last || Math.hypot(this.eye[0] - e[0], this.eye[1] - e[1], this.eye[2] - e[2]) > 45) snapTo = snapTo || !cam.fly;
        this.last = tag;
        const q = snapTo ? 1 : 1 - Math.exp(-dt * k);
        // El teleobjetivo tiene peso: arranca y frena de a poco. Las demás van como siempre.
        const pesa = tele && !snapTo; if (pesa) this.fov = this.riel.paso(this.eye, this.look, this.fov, e, l, asp < 1 ? fov * 1.25 : fov, dt, k * 1.55); else this.riel.quieta();
        if (!pesa) for (let i = 0; i < 3; i++) { this.eye[i] += (e[i] - this.eye[i]) * q; this.look[i] += (l[i] - this.look[i]) * q; }
        const fx = this.face[0] + (f0[0] / fl - this.face[0]) * q, fz = this.face[1] + (f0[1] / fl - this.face[1]) * q, n = Math.hypot(fx, fz);
        this.face = n > 0.05 ? [fx / n, fz / n] : [f0[0] / fl, f0[1] / fl];
        if (!pesa) this.fov += ((asp < 1 ? fov * 1.25 : fov) - this.fov) * q; this.first = false;
        const hit = cam.blow, push = hit && !replay && cam.shake > 0 ? hit.v * hit.v * Math.exp(-hit.t * 9) : 0; // el golpe empuja la cámara para el lado del choque y la acerca
        const sh = cam.shake * 0.12, ey = [this.eye[0] + Math.sin(time * 61) * sh + (hit?.dx ?? 0) * push * 0.45, this.eye[1] + Math.cos(time * 53) * sh - push * 0.12, this.eye[2] + (hit?.dz ?? 0) * push * 0.45];
        return { VP: mul(perspective(this.fov * (1 - push * 0.07), asp, this.flying ? 1 : 0.5, this.flying ? 4000 : 420), lookAt(ey, this.look)), ey, asp };
    }

    draw(f: Frame, cam: CamAsk, marks: { x: number; /** Con altura, la marca va parada: es un lugar del arco. */ y?: number; z: number; r: number; c: string; /** Grosor del aro parado, en metros. */ w?: number }[], time: number, dt: number, replay = false) {
        const gl = this.gl, c = this.canvas, li = this.light;
        const { VP, ey } = this.camera(f, cam, dt, time, replay); this.vp = VP;
        const out = this.out, rig = this.crew ?? this.rig, rugby = this.sport === 'rugby', b = drag(f), tier = TIER[this.quality];
        if (this.crew) this.crew.begin(time, b); else this.rig.begin(); for (const id of Object.keys(out) as MeshId[]) out[id].n = 0;
        // Los más cercanos a la cámara primero: esos van con todo el detalle.
        const far = (v: View) => (v.x - ey[0]) ** 2 + (v.z - ey[2]) ** 2, all = f.juez ? [...f.views, f.juez] : f.views, order = this.crew ? all.slice().sort((p, q) => far(p) - far(q)) : all;
        // El que agarra a otro se dibuja después: las manos necesitan saber dónde quedó el cuerpo.
        const shown = new Set(order.map((v) => v.i)), tied = (v: View) => v.tie >= 0 && shown.has(v.tie), line: View[] = [];
        for (const v of order) if (!tied(v)) { line.push(v); for (const w of order) if (w.tie === v.i) line.push(w); }
        const fresh = { on: false };
        for (const v of line) {
            v.tag = v.name && !v.gk && this.crew ? this.nameCell(v.name, fresh) : 0;
            const own = b.holder === v.i || (rugby && b.holder < 0 && ((v.anim === 'fall' && v.hug === 1 && v.at < LET) || (v.anim === 'dive' && v.how === APOYA && v.tie < 0 && v.at < POSADA)));
            rig.add(out, v, v.juez ? 'rugby' : this.sport, v.juez ? this.judge : v.gk ? this.gk : this.dress[v.team], own, this.female, own && !rugby ? { x: b.x, y: 0.05, z: b.z } : null);
            const card = v.juez && v.juez.at > 0.18 && ({ amarilla: [1, 0.78, 0.02], roja: [0.86, 0.05, 0.05], verde: [0.1, 0.62, 0.2] } as Record<string, RGB>)[v.juez.cual ?? ''];
            if (card) { const m = ident(), s = v.juez!.brazo * 0.24; move(m, v.x - Math.sin(v.dir) * s, 2.33, v.z + Math.cos(v.dir) * s); rotY(m, -v.dir); out.box.add(scale(m, 0.012, 0.15, 0.1), card, 0); }
            if (rugby && own && b.holder < 0 && rig.held) this.laid.hold(v.i, v.at, rig.held);
            if (this.crew) this.wear.put(rig.data, ((rig.n - 1) * HROW + HBONES * 3) * 4, v, rugby);
        }
        if (!replay) this.vive(f, dt);
        if (fresh.on) { gl.deleteTexture(this.names); this.names = this.pintaNombres(); }
        if (tier.mirror) this.spray(f, replay ? 0 : dt, out, replay ? undefined : cam.blow);
        // Pelota
        const bm = ident(); const hold = rugby ? rig.held : null; const low = Math.max(b.y, rugby ? BALL[1] : 0.06), set = rugby && !hold && b.holder < 0 ? this.laid.spot(line.find((v) => (v.anim === 'fall' && v.hug === 1 && v.at >= LET && v.at < LET + LAY + 0.1) || (v.anim === 'dive' && v.how === APOYA && v.at >= POSADA && v.at < POSADA + LAY + 0.1)), b, low) : null;
        // La pelota sale de las manos con el gesto del pase y alcanza enseguida a la de verdad.
        const thrower = rugby && !hold && !set && b.fly !== undefined && this.crew?.last?.i === b.from ? line.find((v) => v.i === b.from && v.anim === 'pass') : undefined, since = thrower ? (thrower.at - demora(b.fly!)) / alcanza(b.fly!) : 1, free = since < 1 ? this.crew!.last!.at : null;
        const boot = rugby && !hold && !set && b.holder < 0 ? this.booted(line, b, low) : null;
        if (hold) bm.set(hold); else if (set) move(bm, ...set); else if (boot) move(bm, ...boot); else if (free) { const k = Math.max(0, since); move(bm, free[0] + (b.x - free[0]) * k, free[1] + (low - free[1]) * k, free[2] + (b.z - free[2]) * k); } else move(bm, b.x, low, b.z);
        if (rugby) {
            this.shown = [bm[12], bm[13], bm[14]];
            const sp = Math.hypot(b.vx, b.vy, b.vz), h = f.views.find((v) => v.i === b.holder);
            if (!hold) { rotY(bm, h ? -h.dir : -Math.atan2(b.vz, b.vx || 1)); if (!h && sp > 3 && !(boot && this.leave!.at < GOLPE)) rotZ(bm, time * 14); }
            const [bl, bw] = this.crew ? HBALL : BALL; out.ball.add(scale(bm, bl, bw, bw), [0.96, 0.95, 0.91], 5, [0.05, 0.2, 0.62]);
        } else out.ball.add(scale(bm, 0.075, 0.075, 0.075), [1, 1, 1], 8);
        for (const k of marks) {
            if (k.y === undefined) { const r = ident(); move(r, k.x, 0.03, k.z); out.ring.add(scale(r, k.r, 1, k.r), rgb(k.c), 9, rgb(k.c), 0.9); continue; }
            // En el arco va parada y maciza: los aros del piso se pintan antes que los carteles y quedarían tapados.
            const n = 16, at = (i: number): [number, number, number] => [k.x, k.y! + Math.cos((i / n) * 2 * Math.PI) * k.r, k.z + Math.sin((i / n) * 2 * Math.PI) * k.r];
            for (let i = 0; i < n; i++) beam(out, ...at(i), ...at(i + 1), k.w ?? 0.04, rgb(k.c), 8);
            const r = ident(), d = (k.w ?? 0.04) * 2; move(r, k.x, k.y, k.z); out.ball.add(scale(r, d, d, d), rgb(k.c), 8);
        }

        // Huesos: una fila por jugador.
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.bones);
        if (rig.n) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.crew ? HROW : ROW, rig.n, gl.RGBA, gl.FLOAT, rig.data);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.nums);
        const P = this.main, D = this.skinned ?? this.body, parts = ['limb', 'ball', 'box'] as MeshId[], outside = this.outside && this.flying, haze = outside ? 0.42 : this.rain ? BRUMA : 1; // de lejos, sin tanta bruma
        // De noche alumbran varias torres, cada una con su parte; de día, el sol solo.
        const lamps = this.lamps.slice(0, tier.shadows), parted = this.bright ? (lamps.length > 2 ? [0.5, 0.28, 0.22, 1] : [0.6, 0.4, 0, 1]) : [1, 0, 0, 0], other = (i: number) => this.lamps[i] ?? li.L;
        const lights = (g: Prog) => { gl.uniform4fv(g.u('lampw'), parted); gl.uniform3fv(g.u('L2'), other(1)); gl.uniform3fv(g.u('L3'), other(2)); gl.uniform3f(g.u('spread'), rugby ? 0.0125 : 0.016, rugby ? 0.0165 : 0.021, this.bright && !outside ? 0.6 : 0); };
        for (const g of [P, D]) {
            gl.useProgram(g.p);
            gl.uniformMatrix4fv(g.u('VP'), false, VP); gl.uniform3fv(g.u('L'), li.L); gl.uniform3fv(g.u('sun'), li.sun); gl.uniform3fv(g.u('amb'), li.amb);
            gl.uniform3fv(g.u('eye'), ey); gl.uniform3fv(g.u('fog'), li.fog); gl.uniform1f(g.u('shadow'), 0); gl.uniform4fv(g.u('roofs'), this.roofs); gl.uniform1f(g.u('haze'), haze); gl.uniform1f(g.u('up'), 0); lights(g);
        }
        gl.useProgram(P.p); gl.uniform1f(P.u('lamp'), this.bright ? 1 : 0.12); gl.uniform1f(P.u('dusk'), 1); gl.useProgram(D.p);
        gl.uniform1i(D.u('nums'), 0); gl.uniform1i(D.u('bones'), 1); gl.uniform1f(D.u('fine'), tier.fine); gl.uniform1i(D.u('weave'), 11); gl.uniform1f(D.u('grass'), rugby ? 1 : 0);
        if (this.human) {
            const H = this.human.meta, q = H.bones;
            gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.skin); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(D.u('skin'), 2);
            gl.uniform3fv(D.u('rest'), [...q[14], ...q[15], ...q[18], ...q[19]]); gl.uniform1fv(D.u('leg'), H.muslo); gl.uniform3fv(D.u('eyes'), [q[22][0] + 0.19, q[22][1] - 0.06, 0]);
        }
        const group = (m: { vao: WebGLVertexArrayObject; n: number }, from: number, count: number) => { if (count <= 0) return; if (this.human) gl.uniform1i(D.u('base'), from); gl.bindVertexArray(m.vao); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0, count); };
        const people = (cast = false, floor = false) => {
            if (!rig.n) return;
            if (!this.human) { group(this.bodyMesh(tier.body), 0, rig.n); return; }
            if (cast) { group(this.personMesh(floor ? -1 : 0), 0, rig.n); return; }
            const k = Math.min(rig.n, tier.near); group(this.personMesh(tier.body), 0, k); group(this.personMesh(Math.max(0, tier.body - 1)), k, rig.n - k);
        };
        for (const id of Object.keys(out) as MeshId[]) this.upload(id, out);
        const finish = FINISH[this.quality];
        if (this.human) {
            gl.useProgram(D.p); gl.uniform1i(D.u('smap'), 5); gl.uniform1i(D.u('names'), 4);
            const M = this.shade(finish ? (finish > 1 ? 2048 : 1024) : 1, b, li.L, (m) => { gl.uniformMatrix4fv(D.u('VP'), false, m); gl.uniform1f(D.u('shadow'), -1); people(finish < 2); gl.uniform1f(D.u('shadow'), 0); gl.uniformMatrix4fv(D.u('VP'), false, VP); });
            gl.uniform1f(D.u('self'), M ? 1 : 0); if (M) gl.uniformMatrix4fv(D.u('LM'), false, M);
        }
        const see = [0, 1, 2].map((i) => this.look[i] - ey[i]), sl = Math.hypot(...see), ff = see.map((v) => v / sl), rl = Math.hypot(ff[0], ff[2]) || 1, rr = [-ff[2] / rl, 0, ff[0] / rl], uu = [rr[1] * ff[2] - rr[2] * ff[1], rr[2] * ff[0] - rr[0] * ff[2], rr[0] * ff[1] - rr[1] * ff[0]], tan = Math.tan(this.fov / 2), wide = (tan * c.width) / c.height;
        const sky = (flip: number) => {
            const S = this.sky; gl.disable(gl.DEPTH_TEST); gl.useProgram(S.p); gl.uniform3fv(S.u('top'), li.top); gl.uniform3fv(S.u('fog'), li.fog); gl.uniform1f(S.u('wet'), flip);
            gl.uniform3fv(S.u('ff'), ff); gl.uniform3fv(S.u('rr'), rr.map((v) => v * wide)); gl.uniform3fv(S.u('uu'), uu.map((v) => v * tan)); gl.uniform3fv(S.u('L'), li.L); gl.uniform3fv(S.u('sun'), li.sun); gl.uniform1f(S.u('night'), this.bright ? 1 : 0); gl.uniform1f(S.u('time'), time);
            gl.bindVertexArray(this.quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.DEPTH_TEST);
        };
        const wet = !rugby && tier.mirror && this.turf >= 0.6 ? 1 : 0;
        const X = rugby ? 64 : 51, Z = rugby ? 39 : 31, vx = this.look[0] - this.eye[0], vz = this.look[2] - this.eye[2], vl = Math.hypot(vx, vz) || 1;
        // La tribuna desde donde se filma no se dibuja, y la que queda a la espalda tampoco.
        const hidden = (g: Group) => { const [ox, oz] = OUT[g]; if (this.flying) return !!this.solo && this.solo !== 'estadio' && !!(ox || oz) && g !== this.solo; return !!(ox || oz) && (this.eye[0] * ox + this.eye[2] * oz > (ox ? X : Z) || (vx * ox + vz * oz) / vl < -0.7); };
        // De noche las torres apuntan a la cancha: las tribunas quedan en penumbra. De día, el cemento lleno de gente también oscurece.
        const shady = outside || this.flying ? 1 : this.bright ? 0.64 : 0.78;
        const fans = (M: M4) => {
            const Q = this.crowd; gl.useProgram(Q.p); gl.uniformMatrix4fv(Q.u('VP'), false, M); gl.uniform1i(Q.u('crowd'), 10); gl.uniform1f(Q.u('time'), time); gl.uniform1f(Q.u('hype'), this.hype); gl.uniform1f(Q.u('goza'), this.goza); gl.uniform1f(Q.u('night'), this.bright && shady < 1 ? 1 : 0); gl.uniform1f(Q.u('haze'), haze);
            gl.uniform3fv(Q.u('eye'), ey); gl.uniform3fv(Q.u('L'), li.L); gl.uniform3fv(Q.u('sun'), li.sun); gl.uniform3fv(Q.u('amb'), li.amb); gl.uniform3fv(Q.u('fog'), li.fog); gl.uniform4fv(Q.u('roofs'), this.roofs); lights(Q);
            for (const s of this.statics) if (s.id === 'fan' && !hidden(s.g)) { gl.bindVertexArray(s.vao); gl.drawElementsInstanced(gl.TRIANGLES, s.n, gl.UNSIGNED_SHORT, 0, s.count); }
        };
        const signs = (M: M4) => {
            const Q = this.signs, k = this.bright ? (shady < 1 ? [0.78, 0.78, 0.76] : [1, 1, 1]) : [0, 1, 2].map((i) => Math.min(1, li.amb[i] * 0.55 + li.sun[i] * 0.38));
            gl.useProgram(Q.p); gl.uniformMatrix4fv(Q.u('VP'), false, M); gl.uniform3fv(Q.u('lit'), k); gl.uniform3fv(Q.u('fog'), li.fog); gl.uniform3fv(Q.u('eye'), ey); gl.uniform1f(Q.u('haze'), haze); gl.uniform1i(Q.u('ads'), 0);
            gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.signsTex);
            // Los estadios tienen carteles con luz propia; las canchas chicas, chapas pintadas.
            const glow = !this.led ? 0 : this.bright ? 1.45 : 1.12; gl.uniform1f(Q.u('led'), glow); gl.uniform1f(Q.u('time'), time); gl.uniform1f(Q.u('piso'), 0);
            for (const q of this.signsMesh) if (!hidden(q.g)) { gl.bindVertexArray(q.vao); gl.drawArrays(gl.TRIANGLES, 0, q.piso); }
            if (glow && this.bright && tier.near) { gl.uniform1f(Q.u('piso'), 0.13); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); for (const q of this.signsMesh) if (!hidden(q.g)) { gl.bindVertexArray(q.vao); gl.drawArrays(gl.TRIANGLES, q.piso, q.n - q.piso); } gl.depthMask(true); gl.disable(gl.BLEND); }
            gl.uniform1f(Q.u('led'), 0); gl.uniform1f(Q.u('piso'), 1);
            if (outside && this.board) { gl.bindVertexArray(this.board.vao); gl.drawArrays(gl.TRIANGLES, 0, this.board.n); }
            gl.bindTexture(gl.TEXTURE_2D, this.nums);
        };
        gl.uniform1i((gl.useProgram(D.p), D).u('names'), 4); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, this.names); gl.activeTexture(gl.TEXTURE0);
        const fixed = (g: Group, ids?: MeshId[]) => { for (const q of this.statics) if (q.g === g && (ids ? ids.includes(q.id) : q.id !== 'fan')) { gl.bindVertexArray(q.vao); gl.drawElementsInstanced(gl.TRIANGLES, q.n, gl.UNSIGNED_SHORT, 0, q.count); } };
        const mask = tier.near > 0; if (!mask && this.cast.w) { this.cast.free(); this.mir.free(); } gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.STENCIL_TEST);
        if (mask) {
            // Las sombras, a media resolución o menos: un color por reflector y, en el alfa, lo que apoya en el piso. Guardan a qué altura está lo que tapa: el borde se ablanda y se pierde lejos del pie.
            // Con un piso: en una pantalla chica, a un tercio quedaban en cuadraditos y la cabeza, suelta del cuerpo.
            const menos = castScale(tier.fine, c.width, c.height); this.cast.open(c.width / menos, c.height / menos); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE);
            [...lamps, null].forEach((lamp, i) => {
                const at = lamp ? i : 3; gl.colorMask(at === 0, at === 1, at === 2, at === 3);
                for (const g of [P, D]) { gl.useProgram(g.p); gl.uniform1f(g.u('shadow'), 2); gl.uniform1f(g.u('dark'), lamp ? (this.bright ? 0.2 : 0.1) : 2.1); gl.uniform3fv(g.u('L'), lamp ?? [0, 1, 0]); if (g === P) { for (const id of parts) this.run(id, out); if (lamp) { fixed('c', ['limb', 'box']); fixed('pw'); fixed('pe'); } } else people(true, true); }
            });
            gl.colorMask(true, true, true, true); gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); this.cast.done(8);
            for (const g of [P, D]) { gl.useProgram(g.p); gl.uniform1f(g.u('shadow'), 0); gl.uniform3fv(g.u('L'), li.L); }
        }
        if (wet) {
            // El reflejo: el cielo, los arcos y la gente, dados vuelta y debajo del piso, en un lienzo chico. El piso lo lee borroso. Las tribunas, los techos y los carteles no van: dejaban franjas y cuadraditos de color cruzando la cancha.
            const M = mul(VP, scale(ident(), 1, -1, 1)); this.mir.open(c.width / (tier.mirror > 1 ? 3 : 4), c.height / (tier.mirror > 1 ? 3 : 4)); gl.clearColor(...li.fog, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); sky(1); gl.frontFace(gl.CW);
            gl.useProgram(P.p); gl.uniformMatrix4fv(P.u('VP'), false, M); for (const id of parts) this.run(id, out);
            if (tier.mirror > 1) fixed('c'); gl.uniformMatrix4fv(P.u('VP'), false, VP);
            // La gente va al final: se refleja fuerte en los pies y se pierde para arriba.
            gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(D.p); gl.uniform1f(D.u('shadow'), 0.25); gl.uniformMatrix4fv(D.u('VP'), false, M); people(true); gl.uniformMatrix4fv(D.u('VP'), false, VP); gl.uniform1f(D.u('shadow'), 0); gl.disable(gl.BLEND);
            gl.frontFace(gl.CCW); this.mir.done(9);
        }
        const post = finish > 0 && this.post.begin(c.width, c.height, finish > 1); if (!post) gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, c.width, c.height);
        gl.clearColor(...li.fog, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
        sky(0);
        // Cancha
        if (rugby) this.marcar(time);
        gl.useProgram(this.ground.p);
        const G = this.ground; if (rugby) gl.uniform1i(G.u('trod'), 12);
        gl.uniformMatrix4fv(G.u('VP'), false, VP); gl.uniform2f(G.u('size'), outside ? 3500 : 260, outside ? 3500 : 260); gl.uniform1f(G.u('turf'), this.turf); gl.uniform1f(G.u('haze'), haze); gl.uniform2fv(G.u('field'), rugby ? [62, 38] : [50, 31]); gl.uniform2fv(G.u('tex'), this.lines2);
        const k = this.turf, col = rugby ? [[0.375 - k * 0.105, 0.425 - k * 0.018, 0.22 - k * 0.045], [0.415 - k * 0.105, 0.465 - k * 0.01, 0.245 - k * 0.05], [0.28, 0.35, 0.175]] : this.turf < 0.6 ? [[0.17, 0.36, 0.2], [0.18, 0.38, 0.21], [0.2, 0.33, 0.17]] : [[0.12, 0.35, 0.58], [0.125, 0.365, 0.6], [0.14, 0.42, 0.34]]; // en hockey, las chicas son de arena y verdes
        // Desde afuera se ve todo el club junto: el verde va más lleno, como el de las otras canchas.
        if (outside) { col[2] = [0.17, 0.29, 0.13]; if (rugby) for (const [i, old] of [[0, [0.2, 0.385, 0.14]], [1, [0.235, 0.43, 0.16]]] as [number, number[]][]) col[i] = col[i].map((q, j) => q * 0.35 + old[j] * 0.65); }
        gl.uniform3fv(G.u('g1'), col[0]); gl.uniform3fv(G.u('g2'), col[1]); gl.uniform3fv(G.u('outer'), col[2]);
        gl.uniform3fv(G.u('sun'), li.sun); gl.uniform3fv(G.u('amb'), li.amb); gl.uniform3fv(G.u('fog'), li.fog); gl.uniform3fv(G.u('eye'), ey);
        gl.uniform1f(G.u('stripe'), rugby ? 10 : 11.4); gl.uniform1f(G.u('grass'), rugby ? 1 : 0); gl.uniform1i(G.u('grain'), 6); gl.uniform1i(G.u('shade'), 8); gl.uniform1i(G.u('mir'), 9); gl.uniform2f(G.u('view'), 1 / c.width, 1 / c.height); lights(G);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.lines); gl.uniform1i(G.u('lines'), 0);
        gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.badge); gl.uniform1i(G.u('badge'), 3); gl.uniform2fv(G.u('face'), this.face); gl.uniform1f(G.u('logo'), rugby ? 4.16 : 3.68); gl.activeTexture(gl.TEXTURE0);
        if (this.rain) gl.uniform1f(G.u('agua'), this.rain.barro); gl.uniform1f(G.u('wet'), wet); gl.uniform1f(G.u('near'), mask ? tier.fine : 0); gl.uniform3fv(G.u('L'), li.L); gl.uniform4fv(G.u('roofs'), outside ? NO_ROOFS : this.roofs); gl.bindVertexArray(this.quad);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindTexture(gl.TEXTURE_2D, this.nums);

        if (outside) {
            // Las veredas, la calle y las otras canchas van antes que las sombras. De todo lo quieto, una sola sombra.
            const still = (g: string, ids?: MeshId[]) => { for (const q of this.statics) if (q.g === g && (ids ? ids.includes(q.id) : q.id !== 'fan')) { gl.bindVertexArray(q.vao); gl.drawElementsInstanced(gl.TRIANGLES, q.n, gl.UNSIGNED_SHORT, 0, q.count); } };
            gl.useProgram(P.p); still('p');
            gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.enable(gl.STENCIL_TEST); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE); gl.stencilMask(128); gl.stencilFunc(gl.NOTEQUAL, 128, 128);
            gl.uniform1f(P.u('shadow'), 1); gl.uniform1f(P.u('up'), 0.06); gl.uniform1f(P.u('dark'), this.bright ? 0.3 : 0.4); gl.uniform3fv(P.u('L'), li.L); still('x'); for (const g of ['n', 's', 'e', 'w', 'pw', 'pe'] as Group[]) if (!hidden(g)) still(g, ['box', 'limb', 'ball']);
            gl.uniform1f(P.u('shadow'), 0); gl.uniform1f(P.u('up'), 0); gl.stencilMask(255); gl.disable(gl.STENCIL_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
        }
        // Sin la máscara (calidad baja), las sombras se aplastan contra el piso, una pasada por luz. Cada luz usa su bit para no sumarse consigo misma.
        const dark = lamps.length > 1 ? 0.62 / (lamps.length + 0.6) : 0.42;
        gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.enable(gl.STENCIL_TEST); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
        if (!mask) lamps.forEach((lamp, i) => {
            gl.stencilMask(1 << i); gl.stencilFunc(gl.NOTEQUAL, 1 << i, 1 << i);
            for (const g of [P, D]) { gl.useProgram(g.p); gl.uniform1f(g.u('shadow'), 1); gl.uniform1f(g.u('dark'), dark); gl.uniform3fv(g.u('L'), lamp); if (g === P) for (const id of parts) this.run(id, out); else people(true, true); }
        });
        gl.stencilMask(255); gl.disable(gl.STENCIL_TEST);
        gl.useProgram(D.p); gl.uniform1f(D.u('shadow'), 0); gl.uniform3fv(D.u('L'), li.L);
        gl.useProgram(P.p); gl.uniform1f(P.u('shadow'), 0); gl.uniform3fv(P.u('L'), li.L);
        this.run('ring', out);
        gl.depthMask(true); gl.disable(gl.BLEND);
        gl.useProgram(D.p); people(); gl.useProgram(P.p);
        for (const id of parts) this.run(id, out);
        signs(VP); gl.useProgram(P.p);
        for (const s of this.statics) {
            if (hidden(s.g) || s.g === 'p' || s.id === 'fan') continue;
            const side = s.g === 'pw' ? -1 : s.g === 'pe' ? 1 : 0, ghost = side !== 0 && this.eye[0] * side > 50 && this.look[0] * side < 50;
            if (ghost) { gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, 0.16); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); gl.depthMask(false); }
            gl.uniform1f(P.u('dusk'), OUT[s.g][0] || OUT[s.g][1] ? shady : 1); gl.bindVertexArray(s.vao); gl.drawElementsInstanced(gl.TRIANGLES, s.n, gl.UNSIGNED_SHORT, 0, s.count);
            if (ghost) { gl.disable(gl.BLEND); gl.depthMask(true); }
        }
        gl.uniform1f(P.u('dusk'), 1); fans(VP);
        this.rain?.dibuja(this.quality, { VP, ojo: ey, ff, rr, tan, w: c.width, h: c.height, pelota: b, mira: this.look, noche: this.bright, liso: !rugby }, replay ? dt * 0.62 : dt); // la repetición va a 0,62
        if (post) {
            // Con el cielo tapado, la cámara abre el diafragma.
            const [wb, aire] = TOMA[this.bright ? 'noche' : this.dusk ? 'tarde' : 'dia'];
            this.post.end(tan, this.bright, this.rain ? FRIO : this.bright ? [1.01, 1, 0.98] : [1.04, 1, 0.95], this.rain && !this.bright ? [1.3, 1.3, 1.3] : wb, [...(this.rain ? li.fog : aire), (this.bright ? 0.2 : 0.15) * (outside ? 0.4 : 1)], replay && !this.flying ? sl : 0);
        }
        gl.bindVertexArray(null);
        return VP;
    }
    private upload(id: MeshId, out: Batches) {
        const gl = this.gl, b = out[id];
        if (!b.n) return;
        gl.bindBuffer(gl.ARRAY_BUFFER, this.meshes[id].buf); gl.bufferData(gl.ARRAY_BUFFER, b.data.subarray(0, b.n * STRIDE), gl.DYNAMIC_DRAW);
    }
    private run(id: MeshId, out: Batches) {
        if (!out[id].n) return;
        const gl = this.gl, m = this.meshes[id];
        gl.bindVertexArray(m.vao); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0, out[id].n);
    }
    /** Punto de la cancha a coordenadas de pantalla (0..1), para los carteles sobre los jugadores. */
    static project(VP: M4, x: number, y: number, z: number): [number, number] | null {
        const w = VP[3] * x + VP[7] * y + VP[11] * z + VP[15];
        if (w <= 0) return null;
        return [((VP[0] * x + VP[4] * y + VP[8] * z + VP[12]) / w) * 0.5 + 0.5, 0.5 - ((VP[1] * x + VP[5] * y + VP[9] * z + VP[13]) / w) * 0.5];
    }
}

export function perspective(fov: number, asp: number, n: number, f: number): M4 {
    const t = 1 / Math.tan(fov / 2), m = new Float32Array(16);
    m[0] = t / asp; m[5] = t; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = (2 * f * n) / (n - f);
    return m;
}
export function lookAt(e: number[], c: number[]): M4 {
    let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2]; let q = Math.hypot(zx, zy, zz) || 1; zx /= q; zy /= q; zz /= q;
    let xx = zz, xz = -zx; q = Math.hypot(xx, xz) || 1; xx /= q; xz /= q;
    const yx = zy * xz, yy = zz * xx - zx * xz, yz = -zy * xx;
    return new Float32Array([xx, yx, zx, 0, 0, yy, zy, 0, xz, yz, zz, 0, -(xx * e[0] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1]);
}

/* ---------- texturas ---------- */
export function paintNumbers() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
    const g = c.getContext('2d')!; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 104px Outfit, Arial, sans-serif'; g.lineJoin = 'round';
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 32; i++) { const x = (i % 8) * 128 + 64, y = Math.floor(i / 8) * 128 + 68; g.strokeStyle = '#0f0'; g.lineWidth = 12; g.strokeText(String(i), x, y); g.fillStyle = '#f00'; g.fillText(String(i), x, y); }
    return c;
}
function paintLines(sport: Sport, half: [number, number], w: number) {
    const c = document.createElement('canvas'); c.width = w; c.height = Math.round((w * half[1]) / half[0]);
    const g = c.getContext('2d')!, k = w / (half[0] * 2);
    g.translate(w / 2, c.height / 2); g.scale(k, k);
    g.strokeStyle = g.fillStyle = '#ffffff'; g.lineWidth = 0.14;
    const ln = (x0: number, z0: number, x1: number, z1: number, dash: number[] = []) => { g.setLineDash(dash); g.beginPath(); g.moveTo(x0, z0); g.lineTo(x1, z1); g.stroke(); g.setLineDash([]); };
    if (sport === 'rugby') {
        // Ingoales
        g.save(); g.globalAlpha = 0.16; g.fillStyle = '#0b2a10'; g.fillRect(-60, -35, 10, 70); g.fillRect(50, -35, 10, 70); g.restore();
        g.strokeRect(-60, -35, 120, 70);
        for (const x of [-50, 50, -28, 28, 0]) ln(x, -35, x, 35);
        for (const x of [-10, 10, -45, 45]) ln(x, -35, x, 35, [5, 5]);
        for (const z of [-30, -20, 20, 30]) ln(-50, z, 50, z, [1, 9]);
        g.font = '900 5.4px Outfit, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = 0.85;
        for (const s of [-1, 1]) g.fillText('22', s * 23.6, 28);
    } else {
        const L = 45.7, W = 27.5;
        g.strokeRect(-L, -W, L * 2, W * 2);
        for (const x of [0, -22.9, 22.9]) ln(x, -W, x, W);
        for (const s of [-1, 1]) {
            const area = (r: number, dash: number[]) => {
                g.setLineDash(dash); g.beginPath();
                g.arc(s * L, -1.83, r, s > 0 ? Math.PI * 1.5 : Math.PI * 1.5, s > 0 ? Math.PI : Math.PI * 2, s > 0);
                g.lineTo(s * (L - r), 1.83);
                g.arc(s * L, 1.83, r, s > 0 ? Math.PI : 0, Math.PI * 0.5, s > 0);
                if (!dash.length) { g.globalAlpha = 0.08; g.fill(); g.globalAlpha = 1; } // el área, apenas más clara, justo hasta la línea
                g.stroke(); g.setLineDash([]);
            };
            area(14.63, []); area(19.63, [0.3, 3]);
            g.beginPath(); g.arc(s * (L - 6.4), 0, 0.17, 0, 7); g.fill();
            for (const z of [5, 10, -5, -10]) ln(s * L, z, s * (L + 0.35), z);
        }
    }
    return c;
}

/** En qué orden van: una de los clubes y una del juego. */
const FILA = [0, 4, 1, 5, 3, 6, 2, 7];
/** Los frentes de los carteles, apoyados sobre las cajas de la tribuna: mismos lugares y mismo orden. */
function signGeo(sport: Sport): { g: Group; v: number[]; piso: number }[] {
    const X = sport === 'rugby' ? 66 : 53, Z = sport === 'rugby' ? 42 : 34, l: Record<string, number[]> = { n: [], s: [], w: [], e: [] }, f: Record<string, number[]> = { n: [], s: [], w: [], e: [] };
    // La luz que tiran sobre el pasto: una tira acostada delante de cada uno.
    const floor = (v: number[], x: number, z: number, dx: number, dz: number, row: number) => { const p = (s: number, k: number) => v.push(x + dx * s * 3.7 - dz * k * 3, 0.02, z + dz * s * 3.7 + dx * k * 3, (s + 1) / 2, (row + 0.02 + k * 0.96) / LEYENDAS); p(-1, 0); p(1, 0); p(1, 1); p(-1, 0); p(1, 1); p(-1, 1); };
    const quad = (v: number[], x: number, z: number, dx: number, dz: number, row: number) => { const p = (s: number, y: number) => v.push(x + dx * s * 3.7, y, z + dz * s * 3.7, (s + 1) / 2, (row + (y > 0.5 ? 0.02 : 0.98)) / LEYENDAS); p(-1, 0); p(1, 0); p(1, 0.9); p(-1, 0); p(1, 0.9); p(-1, 0.9); };
    for (const s of [-1, 1]) { const A = s < 0 ? 'n' : 's', B = s < 0 ? 'w' : 'e'; for (let i = 0, x = -X + 6; x < X - 3; x += 7.4, i++) { quad(l[A], x, s * (Z - 1.7), -s, 0, FILA[i % 8]); floor(f[A], x, s * (Z - 1.72), -s, 0, FILA[i % 8]); } for (let i = 0, z = -Z + 6; z < Z - 3; z += 7.4, i++) { quad(l[B], s * (X - 1.3), z, 0, s, FILA[(i + 1) % 8]); floor(f[B], s * (X - 1.32), z, 0, s, FILA[(i + 1) % 8]); } }
    return Object.keys(l).map((g) => ({ g: g as Group, v: [...l[g], ...f[g]], piso: l[g].length / 5 }));
}

/* ---------- estadio ---------- */
const WHITEST: RGB = [0.93, 0.94, 0.96];
const ROWS = [3, 6, 10, 15, 20];
/** Desde qué tamaño los carteles tienen luz propia. */
const LED = 3;
/** Los escalones de una tribuna: los del tamaño, más los que sumaron las obras. Con cero, no hay tribuna. */
const rowsAt = (lv: number, side: Stand, more: Ground['more'] = {}) => {
    const up = GROW[more[side] ?? 0] ?? 0, base = side === 'n' ? ROWS[lv - 1] : side === 's' ? (lv >= 2 ? ROWS[lv - 1] : 0) : lv >= 3 ? Math.round(ROWS[lv - 1] * 0.75) : 0;
    return base || up ? (base || 2) + up : 0;
};
/** Desde qué tamaño tiene techo cada una. La popular y la cabecera también lo ganan con la segunda etapa de la obra. */
const covered = (lv: number, side: Stand, more: Ground['more'] = {}) => lv >= (side === 'n' ? 2 : side === 's' ? 3 : 4) || (side !== 'n' && side !== 's' && (more[side] ?? 0) >= 2);
/** La tercera etapa de la popular y de la lateral es otra tribuna, colgada arriba de la primera. */
const UPPER = 5, LIFT = 2.6, tiered = (side: Stand, more: Ground['more'] = {}) => (side === 'w' || side === 's') && (more[side] ?? 0) >= 3;
const topOf = (lv: number, side: Stand, more: Ground['more']) => 1 + rowsAt(lv, side, more) * 0.62 + (tiered(side, more) ? LIFT + UPPER * 0.8 : 0);
/** Hasta dónde llega cada tribuna, contando desde el centro de la cancha. */
export function edgesOf(sport: Sport, lv: number, more: Ground['more'] = {}): Edges {
    const deep = (side: Stand) => (sport === 'rugby' ? (side === 'n' || side === 's' ? 42 : 66) : side === 'n' || side === 's' ? 34 : 53) + (rowsAt(lv, side, more) ? rowsAt(lv, side, more) + (tiered(side, more) ? UPPER / 2 : 0) + 1 : 3);
    return { n: deep('n'), s: deep('s'), w: deep('w'), e: deep('e') };
}
/** Techos que pueden dar sombra: hacia dónde quedan, dónde empieza el borde y a qué altura. */
function roofsOf(sport: Sport, lv: number, more: Ground['more']): [number, number, number, number][] {
    const Z = sport === 'rugby' ? 42 : 34;
    return (['n', 's'] as const).filter((q) => covered(lv, q, more)).map((q) => { const r = rowsAt(lv, q, more); return [0, q === 'n' ? -1 : 1, Z - r * 0.08, topOf(lv, q, more) + 5]; });
}
export function stadium(sport: Sport, lv: number, kh: string[], ka: string[], st: number, ground?: Ground, /** Si está, se dibuja el club alrededor y acá quedan sus carteles. */ boards?: Sign[], /** Una sola parte. */ solo: Place | null = null): Record<Group, Batches> {
    const more = ground?.more ?? {}, li = ground?.lights ?? lv, hour = hourOf(ground, lv), night = hour === 'noche', lit = hour !== 'dia', paint = (c: string | undefined, or: RGB): RGB => (c && /^#[0-9a-f]{6}$/i.test(c) ? rgb(c) : or);
    const all: Record<Group, Batches> = { c: batches(), n: batches(), s: batches(), e: batches(), w: batches(), pw: batches(), pe: batches(), p: batches(), x: batches() };
    let o = all.c; const rugby = sport === 'rugby';
    const X = rugby ? 66 : 53, Z = rugby ? 42 : 34;
    let seed = 7 + lv; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number, c: RGB, mat = 0, ry = 0, ex = 0) => { const m = ident(); move(m, x, y, z); if (ry) rotY(m, ry); o.box.add(scale(m, sx, sy, sz), c, mat, c, ex); };
    const H = kh.map(rgb), A = ka.map(rgb), seat = ground?.seats ? paint(ground.seats, H[0]) : ([H[0][0] * 0.5 + 0.03, H[0][1] * 0.5 + 0.03, H[0][2] * 0.5 + 0.04] as RGB), trim = paint(ground?.roof, H[0]), chairs = lv >= 3 || !!ground?.seats, conc: RGB = lv >= 4 ? [0.3, 0.32, 0.38] : lv === 3 ? [0.46, 0.48, 0.52] : [0.57, 0.57, 0.56];
    /** Cuánto adorno lleva: 0 en la calidad baja, que queda como estaba; 2 en la alta. */
    const rico = st < 0.6 ? 2 : st < 0.8 ? 1 : 0;
    /** Una carta: su matriz, la ropa, qué es, la piel o el número, el segundo color y de quién es. */
    const carta = (m: M4, c: RGB, mat: number, skin: RGB, ph: number, two: RGB, de: number) => { m[3] = two[0]; m[7] = two[1]; m[11] = two[2]; m[15] = de; o.fan.add(m, c, mat, skin, ph); };
    const piel = () => PIEL[Math.floor(rnd() ** 1.5 * PIEL.length)], ropa = () => ROPA[Math.floor(rnd() * ROPA.length)];
    // Las butacas nuevas van a todo color, con una banda del otro color del club.
    const vivid = ground?.seats ? paint(ground.seats, H[0]) : H[0], band: RGB = Math.hypot(H[1][0] - vivid[0], H[1][1] - vivid[1], H[1][2] - vivid[2]) > 0.35 ? H[1] : [0.94, 0.95, 0.96];
    const person = (x: number, y: number, z: number, ry: number, c: RGB, size: number, mat = 7.4) => { const m = ident(), k = size * (0.94 + rnd() * 0.12); move(m, x, y, z); rotY(m, ry); carta(scale(m, k, k, k), c, mat, piel(), rnd(), [c[0] * 0.6, c[1] * 0.6, c[2] * 0.6], NADIE); };
    const tree = (x: number, z: number, h: number, g = 0.75 + rnd() * 0.4) => {
        beam(o, x, h * 0.5, z, x, 0, z, 0.3, [0.33, 0.24, 0.17]);
        // La copa: varios manojos chicos de hojas, más claros arriba.
        for (let k = 0; k < 7; k++) {
            const m = ident(), a = k * 2.4 + rnd(), up = k / 6, r = h * 0.24 * (1 - up * 0.75), w = h * (0.23 - up * 0.07) * (0.85 + rnd() * 0.3), t = g * (0.72 + up * 0.34 + rnd() * 0.12);
            move(m, x + Math.cos(a) * r, h * (0.46 + up * 0.45), z + Math.sin(a) * r); o.ball.add(scale(m, w, w * 0.78, w), [0.15 * t, 0.32 * t, 0.13 * t], 11);
        }
    };
    // Lo que no es de la parte que se mira va a un lote que no se dibuja: así, lo demás queda en su lugar de siempre.
    const bin = batches(), shows = (a: Area) => !solo || solo === a || (solo === 'estadio' && ['n', 's', 'w', 'e', 'pasto', 'luces'].includes(a)); let whose: Area = 'calle', level: 'p' | 'x' = 'x'; const aim = () => { o = shows(whose) ? all[level] : bin; };
    const pen: Pen = {
        on: (g) => { level = g; aim(); }, of: (a) => { whose = a; level = 'x'; aim(); }, box, person, tree, rnd, beam: (x0, y0, z0, x1, y1, z1, r, c, mat) => beam(o, x0, y0, z0, x1, y1, z1, r, c, mat),
        ball: (x, y, z, sx, sy, sz, c, mat = 0) => { const m = ident(); move(m, x, y, z); o.ball.add(scale(m, sx, sy, sz), c, mat); },
        slab: (at, u, v, thick, c, mat = 0) => { const n = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]], l = Math.hypot(...n) || 1; o.box.add(new Float32Array([...u, 0, (n[0] / l) * thick, (n[1] / l) * thick, (n[2] / l) * thick, 0, ...v, 0, ...at, 1]), c, mat); },
    };

    {
        // Arcos
        const wh: RGB = [0.97, 0.97, 0.97];
        for (const s of [-1, 1]) if (rugby) {
            o = s < 0 ? all.pw : all.pe;
            for (const z of [-2.8, 2.8]) { beam(o, s * 50, 11.5, z, s * 50, 0, z, 0.07, wh); const m = ident(); move(m, s * 50, 1, z); o.box.add(scale(m, 0.42, 2, 0.42), H[0]); }
            beam(o, s * 50, 3, -2.8, s * 50, 3, 2.8, 0.06, wh);
            o = all.c;
        } else {
            const L = 45.7;
            for (const z of [-1.86, 1.86]) { beam(o, s * L, 2.18, z, s * L, 0, z, 0.05, wh); beam(o, s * L, 2.18, z, s * (L + 0.9), 2.1, z, 0.025, wh); beam(o, s * (L + 0.9), 2.1, z, s * (L + 1.2), 0, z, 0.025, wh); box(s * (L + 0.6), 0.23, z, 1.2, 0.46, 0.05, [0.1, 0.16, 0.3]); }
            beam(o, s * L, 2.17, -1.86, s * L, 2.17, 1.86, 0.05, wh); box(s * (L + 1.2), 0.23, 0, 0.05, 0.46, 3.72, [0.1, 0.16, 0.3]);
            for (let k = 0; k <= 12; k++) { const z = -1.86 + k * 0.31; beam(o, s * (L + 0.9), 2.1, z, s * (L + 1.2), 0.4, z, 0.008, [0.8, 0.83, 0.88]); if (k < 8) beam(o, s * (L + 0.93 + k * 0.035), 2 - k * 0.21, -1.86, s * (L + 0.93 + k * 0.035), 2 - k * 0.21, 1.86, 0.008, [0.8, 0.83, 0.88]); }
        }
        // Banderines
        for (const x of rugby ? [-50, -28, 0, 28, 50] : [-45.7, 45.7]) for (const s of [-1, 1]) { const z = s * (rugby ? 35.6 : 27.8); beam(o, x, 1.3, z, x, 0, z, 0.025, wh); box(x + 0.2, 1.15, z, 0.4, 0.28, 0.02, H[0]); }
        // Carteles
        const bases: RGB[] = [H[0], [0.95, 0.95, 0.95], [0.07, 0.09, 0.14], A[0], ...LEMAS.map(([, c]) => rgb(c))], ads = FILA.map((q) => bases[q]), marco: RGB = [0.05, 0.055, 0.07];
        for (const s of [-1, 1]) { o = s < 0 ? all.n : all.s; for (let i = 0, x = -X + 6; x < X - 3; x += 7.4, i++) box(x, 0.45, s * (Z - 1.6), lv >= LED ? 7.42 : 7.2, lv >= LED ? 0.98 : 0.9, 0.14, lv >= LED ? marco : ads[i % 8], night && lv < LED ? 8 : 0); }
        for (const s of [-1, 1]) { o = s < 0 ? all.w : all.e; for (let i = 0, z = -Z + 6; z < Z - 3; z += 7.4, i++) box(s * (X - 1.2), 0.45, z, 0.14, lv >= LED ? 0.98 : 0.9, lv >= LED ? 7.42 : 7.2, lv >= LED ? marco : ads[(i + 1) % 8], night && lv < LED ? 8 : 0); }
    }
    /** Una tribuna de `rows` escalones; `u` corre a lo largo y `v` se aleja de la cancha. */
    const stand = (id: Stand, len: number, rows: number, put: (u: number, v: number) => [number, number], ry: number, fill: number, roof: boolean) => {
        const stage = more[id] ?? 0, tier = tiered(id, more), fancy = id === 'n' ? stage >= 1 : id === 's' && stage >= 2, deep = tier ? rows + UPPER / 2 : rows, v1 = rows - UPPER / 2, y1 = 1 + rows * 0.62 + LIFT, heightAt = (v: number) => (tier && v >= v1 ? y1 + (v - v1) * 0.8 : 1 + v * 0.62);
        // De quién es cada lugar: la visita va junta en el rincón del fondo, con un claro que la separa; la barra, en el medio de la popular.
        const border = lv < 2 ? null : id === 'n' ? len * 0.28 : id === 'e' ? -2 : null, away = (u: number) => border !== null && (id === 'n' ? u > border : u < border), barra = (u: number) => (id === 'w' && Math.abs(u) < len * 0.3) || (border !== null && away(u) && Math.abs(u - border) < len * 0.18), share = { w: 0.74, s: 0.55, n: 0.46, e: 0.6 }[id];
        const gap = len / Math.max(2, Math.round(len / 13)), some = (put2: [number, number], h: number, de: 0 | 1, hin: number, hop = false) => {
            const t = rnd(), K = de ? A : H, k = 0.78 + rnd() * 0.26, one = rnd() < 0.72 ? 0 : 1, wash = (q: number) => q * k + 0.025, c = t < hin ? (K[one].map(wash) as RGB) : ropa(), two = t < hin ? (K[1 - one].map(wash) as RGB) : ([c[0] * 0.6, c[1] * 0.6, c[2] * 0.6] as RGB), ph = rnd(); // la camiseta del club, gastada; el resto, ropa de calle
            const m = ident(); move(m, put2[0], h, put2[1]); if (ry) rotY(m, ry); const big = 0.92 + rnd() * 0.16; carta(scale(m, big, big, big), c, hop ? 7.2 : 7, piel(), ph, two, t < hin ? (de ? VISITA : LOCAL) : NADIE);
            // Las banderas las llevan los que vinieron con los colores.
            if (rico && t < hin && fill > 0.3 && rnd() < (hop ? 0.03 : 0.011) * rico) { const f = ident(), tall = 2 + rnd() * 1.1; move(f, put2[0], h + 0.9, put2[1]); carta(scale(f, tall, tall, tall), K[0], BANDERA, K[0], rnd(), K[1], de ? VISITA : LOCAL); }
        };
        // El túnel por donde salen, en el medio de la platea, y las bocas de acceso entre pasillo y pasillo.
        const tunel = id === 'n' && lv >= 3, bocas: number[] = []; if (lv >= 4 && rows >= 10) for (let a = -len / 2 + gap * 0.5, i = 0; a < len / 2 - 2; a += gap, i++) if (i % 2) bocas.push(a);
        const tread = (v0: number, y0: number, rise: number, n: number, hung: boolean) => {
            for (let r = 0; r < n; r++) {
                const [x, z] = put(0, v0 + r + 0.5), h = y0 + r * rise, g = 0.86 + (r % 2) * 0.14;
                box(x, hung ? h - 0.45 : h / 2, z, len, hung ? 0.9 : h, 1.02, [conc[0] * g, conc[1] * g, conc[2] * g], 0, ry);
                // Pasillos con escalones claros, y la gente repartida entre uno y otro.
                for (let a = -len / 2 + gap; a < len / 2 - 1; a += gap) { const [ax, az] = put(a, v0 + r + 0.2); box(ax, h - 0.12, az, 1, 0.36, 0.5, [0.74, 0.73, 0.68], 0, ry); }
                for (let u = -len / 2 + 0.6; u < len / 2 - 0.4; u += st) {
                    const q = ((u + len / 2) / gap) % 1; if (Math.min(q, 1 - q) * gap < 0.72) continue;
                    if (!hung && ((tunel && r < 3 && Math.abs(u) < 3) || (r > 3 && r < 8 && bocas.some((a) => Math.abs(u - a) < 1.6)))) continue;
                    // Los lugares vacíos vienen en grupos: arriba y en las puntas primero.
                    const lejos = away(u), claro = border !== null && Math.abs(u - border) < 1.7, knot = Math.sin(Math.floor(u / 2.6) * 12.9 + Math.floor(r / 2) * 78.2 + len) * 43758.5, clump = knot - Math.floor(knot), f = lejos ? Math.min(0.97, fill + 0.12) : Math.min(0.985, fill + (0.5 - r / n) * (1 - fill) * 0.7 + (0.55 - Math.abs(u / len) * 2) * (1 - fill) * 0.5 + (clump - 0.5) * (1 - fill) * 1.5);
                    if (claro || rnd() > f) { if (chairs || fancy) { const [sx, sz] = put(u, v0 + r + 0.78), c = fancy ? ((u + r * 1.15 + 400) % 17 < 4.2 ? band : vivid) : seat; box(sx, h + (fancy ? 0.26 : 0.2), sz, fancy ? 0.62 : 0.5, fancy ? 0.48 : 0.36, 0.1, c, 0, ry); if (fancy) { const [bx, bz] = put(u, v0 + r + 0.58); box(bx, h + 0.1, bz, 0.6, 0.07, 0.36, c, 0, ry); } } continue; }
                    const de = lejos || (lv < 2 && rnd() < 0.2) ? 1 : 0; some(put(u + (rnd() - 0.5) * 0.24, v0 + r + 0.5 + rnd() * 0.24), h, de, lejos ? 0.82 : barra(u) ? 0.92 : share, rico > 0 && fill > 0.4 && barra(u));
                }
                // La seguridad, en el claro entre las dos hinchadas.
                if (rico && border !== null && r % 7 === 3) { const [gx, gz] = put(border, v0 + r + 0.55); person(gx, h, gz, ry, [0.52, 0.42, 0.12], 1); }
            }
        };
        tread(0, 1, 0.62, rows, false);
        const at = (u: number, v: number, y: number, sx: number, sy: number, sz: number, c: RGB, mat = 0, ex = 0) => { const [x, z] = put(u, v); box(x, y, z, sx, sy, sz, c, mat, ry, ex); };
        if (lv >= 2) {
            // La baranda del frente, con los trapos colgados, y los pasamanos de las escaleras.
            const steel: RGB = [0.66, 0.68, 0.72]; at(0, 0.02, 1.92, len, 0.07, 0.07, steel); at(0, 0.02, 1.5, len, 0.04, 0.04, steel);
            if (rico) {
                for (let u = -len / 2; u <= len / 2; u += gap / 3) at(u, 0.02, 1.45, 0.07, 0.95, 0.07, steel);
                for (let u = -len / 2 + 1 + rnd() * 3; u < len / 2 - 3;) { const w = 2.2 + rnd() * 4, c = u + w / 2, de = away(c); if (u + w < len / 2 - 0.5 && !(tunel && Math.abs(c) < 3 + w / 2) && rnd() < fill * (id === 'w' || de ? 1.1 : 0.8)) { const [tx, tz] = put(c, -0.05), m = ident(), K = de ? A : H, i = rnd() < 0.7 ? 0 : 1; move(m, tx, 1.02, tz); if (ry) rotY(m, ry); carta(scale(m, w, 0.92, 1), K[i], TRAPO, K[i], rnd(), K[1 - i], de ? VISITA : LOCAL); } u += w + 0.5 + rnd() * (id === 'w' ? 1.5 : 5); }
            }
            if (rico > 1) for (let a = -len / 2 + gap; a < len / 2 - 1; a += gap) { if (tunel && Math.abs(a) < 3.2) continue; const v = tier ? v1 : rows, [ax, az] = put(a, 0.3), [cx, cz] = put(a, v - 0.4); beam(o, cx, 1.95 + (v - 0.9) * 0.62, cz, ax, 1.95, az, 0.035, steel); for (let r = 0; r < v; r += 3) at(a, r + 0.4, 1 + r * 0.62 + 0.48, 0.05, 0.98, 0.05, steel); }
        }
        const boca: RGB = lit ? [0.2, 0.17, 0.12] : [0.05, 0.055, 0.07];
        for (const a of bocas) { const y = heightAt(4); at(a, 5.9, y + 1.15, 2.7, 2.5, 3.6, [conc[0] * 1.08, conc[1] * 1.08, conc[2] * 1.08]); at(a, 4.08, y + 1.05, 1.9, 2.1, 0.06, boca, lit ? 8 : 0); at(a, 4.07, y + 1.75, 1.9, 0.5, 0.06, [boca[0] * 0.35, boca[1] * 0.35, boca[2] * 0.4]); }
        if (tunel) { at(0, 1.1, 1.5, 5.2, 3, 3, [conc[0] * 0.8, conc[1] * 0.8, conc[2] * 0.85]); at(0, -0.42, 1.2, 4.2, 2.4, 0.06, [0.035, 0.04, 0.05]); at(0, -0.44, 2.36, 4.2, 0.07, 0.08, [1, 0.96, 0.86], lit ? 8 : 0); at(0, -0.46, 2.74, 5.2, 0.5, 0.08, trim); at(0, -0.48, 2.52, 5.2, 0.07, 0.08, H[1]); at(0, 0.3, 3.04, 5.4, 0.08, 1.7, [trim[0] * 0.6, trim[1] * 0.6, trim[2] * 0.6]); }
        if (tier) {
            // La bandeja alta: su baranda con el color del club, las vigas que la sostienen y sus propias filas.
            const [fx, fz] = put(0, v1 - 0.1); box(fx, y1 + 0.1, fz, len, 1.5, 0.24, trim, 0, ry); box(fx, y1 + 0.92, fz, len, 0.12, 0.3, [0.95, 0.96, 1], night ? 8 : 0, ry, 1);
            for (let u = -len / 2 + 0.3; u <= len / 2; u += gap / 2) { const [ax, az] = put(u, v1), [cx, cz] = put(u, deep + 0.3); beam(o, ax, y1 - 0.9, az, cx, y1 - 2.4, cz, 0.16, [0.5, 0.52, 0.56]); }
            tread(v1, y1, 0.8, UPPER, true);
        }
        // Al pie de la tribuna, entre los carteles y la baranda: la seguridad, de espaldas a la cancha.
        if (rico && lv >= 3) for (let u = -len / 2 + 5; u < len / 2 - 3; u += 19) { if (tunel && Math.abs(u) < 4) continue; const [gx, gz] = put(u, -0.75); person(gx, 0, gz, ry + (id === 'n' || id === 'e' ? Math.PI : 0), (u + 200) % 3 < 1.5 ? [0.6, 0.47, 0.12] : [0.47, 0.56, 0.16], 1); }
        const top = topOf(lv, id, more), [bx, bz] = put(0, deep + 0.5);
        const wall = top + (roof ? 5 : 1.4), dark: RGB = [conc[0] * 0.62, conc[1] * 0.62, conc[2] * 0.68];
        box(bx, wall / 2, bz, len, wall, 0.5, dark, 0, ry);
        // Por fuera: la franja del club y las columnas.
        if (lv >= 3 || stage) { const [qx, qz] = put(0, deep + 0.8); box(qx, wall - 1.1, qz, len, 1.2, 0.16, trim, 0, ry); for (let u = -len / 2 + 0.4; u <= len / 2; u += gap) { const [ax, az] = put(u, deep + 0.95); box(ax, wall / 2, az, 0.7, wall, 0.5, [conc[0] * 1.05, conc[1] * 1.05, conc[2] * 1.08], 0, ry); }
            // Los ingresos abajo y, en las altas, una franja de ventanas.
            for (let u = -len / 2 + gap / 2 + 0.4, i = 0; u < len / 2; u += gap, i++) { const [ax, az] = put(u, deep + 0.8), wide = i % 2 ? 3 : 5; box(ax, 1.4, az, wide, 2.8, 0.14, [0.09, 0.11, 0.14], 0, ry); box(ax, 3.1, az, wide + 0.8, 0.5, 0.5, H[1], 0, ry); }
            if (wall > 9) { const [ax, az] = put(0, deep + 0.79), y = wall * 0.56; box(ax, y, az, len - 1, wall > 14 ? 3.4 : 1.9, 0.12, [0.75, 0.76, 0.78], 10, ry, y - (wall > 14 ? 1.7 : 0.95)); } }
        // Con mucha gente aparecen los trapos.
        if (id === 'w' && fill > 0.5 && (tier || !rico)) for (const [k, u] of [-0.36, -0.12, 0.13, 0.37].entries()) { const [tx, tz] = put(u * len, tier ? v1 - 0.26 : -0.06), y = tier ? y1 + 0.05 : 0.95; box(tx, y, tz, len * 0.17, 1.15, 0.06, k % 2 ? H[1] : H[0], 0, ry); box(tx, y, tz, len * 0.17, 0.34, 0.1, k % 2 ? H[0] : H[1], 0, ry); }
        if (roof) {
            // El fondo de vidrio, la franja del club y las columnas que sostienen el techo.
            const [gx, gz] = put(0, deep + 0.18), [fx, fz] = put(0, deep + 0.12);
            box(gx, top + 2.5, gz, len, 2.5, 0.2, [0.75, 0.76, 0.78], 10, ry, top + 1.25); box(fx, top + 0.95, fz, len, 0.5, 0.2, trim, 0, ry); box(fx, top + 4.1, fz, len, 0.5, 0.2, [0.8, 0.81, 0.83], 0, ry);
            const [rx, rz] = put(0, deep * 0.46), [ex, ez] = put(0, -deep * 0.08), n = Math.max(3, Math.round(len / 13));
            box(rx, top + 5.2, rz, len + 2, 0.35, deep * 1.1, [0.55, 0.58, 0.63], 0, ry);
            // El techo visto de arriba: las chapas claras del borde, la banda del club y las costillas.
            // De noche las torres alumbran la cancha, no las chapas.
            { const dim = night ? 0.42 : 1, at = (v: number, d: number, h: number, c: RGB) => { const [x, z] = put(0, v); box(x, top + 5.36 + h / 2, z, len + 2, h, d, c.map((q) => q * dim) as RGB, 0, ry); }; at(deep * 0.49, deep * 1.09, 0.03, [0.55, 0.58, 0.63]); at(deep * 0.03, deep * 0.2, 0.06, [0.74, 0.8, 0.86]); at(deep * 0.2, deep * 0.09, 0.08, trim); for (let u = -len / 2; u <= len / 2; u += gap / 2) { const [x, z] = put(u, deep * 0.46); box(x, top + 5.45, z, 0.22, 0.24, deep * 1.1, [0.66 * dim, 0.69 * dim, 0.74 * dim], 0, ry); } } box(ex, top + 5.1, ez, len + 2, 1.1, 0.3, trim, 0, ry); box(ex, top + 5.72, ez, len + 2, 0.16, 0.36, [0.95, 0.96, 1], night ? 8 : 0, ry, 1.4);
            // Por debajo: las correas a lo largo y, en la calidad alta, el reticulado del borde.
            if (rico) for (const q of [0.1, 0.3, 0.52, 0.74]) at(0, deep * q, top + 4.96, len, 0.16, 0.14, [0.4, 0.42, 0.46]);
            if (rico > 1) for (let i = 0; i < n * 2; i++) { const p = (k: number): [number, number] => put(-len / 2 + 0.6 + (k / (n * 2)) * (len - 1.2), deep * 0.03), [ax, az] = p(i), [cx, cz] = p(i + 1); beam(o, ax, top + (i % 2 ? 4.05 : 4.95), az, cx, top + (i % 2 ? 4.95 : 4.05), cz, 0.05, [0.62, 0.64, 0.68]); }
            if (rico > 1) at(0, deep * 0.03, top + 4.03, len - 1.2, 0.09, 0.09, [0.62, 0.64, 0.68]);
            for (let i = 0; i <= n; i++) {
                const u = -len / 2 + 0.6 + (i / n) * (len - 1.2), [ax, az] = put(u, -deep * 0.06), [cx, cz] = put(u, deep + 0.1), [px, pz] = put(u, deep * 0.72);
                beam(o, ax, top + 4.9, az, cx, top + 4.2, cz, 0.11, [0.62, 0.64, 0.68]); beam(o, px, top + 4.7, pz, px, heightAt(deep * 0.72), pz, 0.13, [0.66, 0.68, 0.72]);
                if (night && li >= 4 && i < n) for (const q of [0.25, 0.75]) { const [lx, lz] = put(u + (q * (len - 1.2)) / n, -deep * 0.02); box(lx, top + 4.42, lz, 2.1, 0.3, 0.5, [1, 0.98, 0.92], 8, ry, 2.6); }
            }
        }
        if (id === 'n' && stage >= 2) {
            // Los palcos: un balcón por familia, con su vidrio, su tabique y la gente asomada.
            const k = Math.max(4, Math.round(len / 6)), w = len / k, at = (u: number, v: number, y: number, sx: number, sy: number, sz: number, c: RGB, mat = 0, ex = 0) => { const [x, z] = put(u, v); box(x, y, z, sx, sy, sz, c, mat, ry, ex); };
            at(0, rows - 0.9, top + 1, len, 0.3, 2.5, [0.9, 0.9, 0.92]); at(0, rows - 0.9, top + 4, len, 0.24, 2.5, [0.9, 0.9, 0.92]); at(0, rows - 2.05, top + 1.45, len, 0.75, 0.16, trim);
            for (let i = 0; i <= k; i++) at(-len / 2 + i * w, rows - 0.9, top + 2.5, 0.2, 3, 2.4, [0.9, 0.9, 0.92]);
            for (let i = 0; i < k; i++) { const u = -len / 2 + (i + 0.5) * w; at(u, rows - 0.35, top + 2.55, w - 0.4, 2.7, 0.1, lit ? [1, 0.86, 0.6] : [0.3, 0.38, 0.45], lit ? 8 : 0, 0.1); at(u, rows - 0.42, top + 2.55, 0.08, 2.7, 0.12, [0.9, 0.9, 0.92]); for (let j = 0; j < 4; j++) if (rnd() < fill) some(put(u + (j - 1.5) * (w / 5), rows - 1.55 + rnd() * 0.3), top + 1.2, 0, 0.3); }
        }
        if (id === 'n' && stage >= 3) {
            // Las cabinas de prensa cuelgan del techo, con sus cámaras.
            const at = (u: number, v: number, y: number, sx: number, sy: number, sz: number, c: RGB, mat = 0, ex = 0) => { const [x, z] = put(u, v); box(x, y, z, sx, sy, sz, c, mat, ry, ex); };
            at(0, 2.6, top + 3.2, 24, 3, 2.6, WHITEST); at(0, 1.26, top + 3.4, 22.6, 1.5, 0.1, lit ? [0.62, 0.5, 0.32] : [0.12, 0.17, 0.22], lit ? 8 : 0); at(0, 1.2, top + 2.05, 24, 0.5, 0.12, H[0]); for (let i = 0; i <= 6; i++) at(-11.4 + i * 3.8, 1.18, top + 3.4, 0.3, 1.7, 0.14, WHITEST); for (let i = 0; i < 9; i++) { const u = -10 + i * 2.5; at(u, 1.19, top + 3.05, 0.6, 0.7, 0.06, [0.08, 0.08, 0.1]); at(u, 1.19, top + 3.55, 0.32, 0.36, 0.06, [0.08, 0.08, 0.1]); }
            for (const u of [-15.5, 15.5]) { at(u, 1.6, top + 2.4, 3, 0.2, 2.4, [0.5, 0.52, 0.56]); at(u, 1.3, top + 3.4, 0.6, 0.6, 1.1, [0.08, 0.09, 0.1]); at(u, 0.7, top + 3.4, 0.34, 0.34, 0.3, [0.2, 0.24, 0.3]); at(u, 1.3, top + 3.8, 0.16, 0.16, 0.16, [1, 0.15, 0.1], 8, 1); at(u, 1.5, top + 3.7, 0.12, 2.6, 0.12, [0.5, 0.52, 0.56]); }
        }
    };
    const fill = ground?.fill ?? usualFill(lv), len = [52, 84, X * 2 - 6, X * 2, X * 2 + 4][lv - 1], raise = (side: Stand, long: number, put: (u: number, v: number) => [number, number], ry: number, share: number) => { const r = rowsAt(lv, side, more); o = all[side]; if (r) stand(side, long, r, put, ry, share, covered(lv, side, more));
        else if (share > 0.02) {
            // Sin tribuna, la gente se arrima a la baranda.
            for (let u = -long / 2; u <= long / 2; u += 4) { const [x, z] = put(u, 0.4); beam(o, x, 1.05, z, x, 0, z, 0.05, WHITEST); } const [x, z] = put(0, 0.4); box(x, 1.05, z, long, 0.08, 0.08, WHITEST, 0, ry);
            for (let i = 0, n = Math.round(long * share * 0.5); i < n; i++) { const [px, pz] = put((rnd() - 0.5) * long, 1.1 + rnd() * (rnd() < 0.3 ? 3 : 0.8)); person(px, 0, pz, ry + (side === 'n' || side === 'e' ? 0 : Math.PI), rnd() < 0.3 ? H[rnd() < 0.7 ? 0 : 1] : ropa(), 1, 7.2); }
        }
        // La obra en marcha: los andamios contra la tribuna y la grúa detrás.
        if (ground?.site?.at === side) { const deep = r ? edgesOf(sport, lv, more)[side] - (side === 'n' || side === 's' ? Z : X) : 2; scaffold(pen, put, ry, Math.min(long * 0.62, 60), deep + 0.8, r ? topOf(lv, side, more) + 3 : 5, ground.site.done); const [cx, cz] = put(long * 0.16, deep + 6.5); crane(pen, cx, cz, (r ? topOf(lv, side, more) : 4) + 17, side === 'n' ? 2.2 : side === 's' ? -2.2 : side === 'w' ? 0.5 : 2.7, lit); }
    };
    raise('n', len, (u, v) => [u, -Z - v], 0, fill); raise('s', len, (u, v) => [u, Z + v], 0, fill);
    if (rico && shows('n')) {
        o = all.n; const dark: RGB = [0.13, 0.14, 0.17];
        if (lv >= 2) for (const s of [-1, 1]) {
            // Los bancos de suplentes, a los costados del túnel: techo curvo, butacas y los que esperan, con el buzo de su club.
            const K = s < 0 ? H : A, w = lv >= 3 ? 9 : 6, x = s * (lv >= 3 ? 13 : 11), z = -Z + 3.3; box(x, 0.95, z - 0.72, w, 1.9, 0.06, dark); box(x, 1.93, z - 0.3, w + 0.1, 0.07, 1, K[0]); box(x, 2.0, z - 0.3, w + 0.1, 0.05, 0.3, K[1]); for (const q of [-1, 1]) box(x + (q * w) / 2, 0.95, z - 0.35, 0.06, 1.9, 0.8, dark); box(x, 0.22, z - 0.3, w - 0.3, 0.44, 0.42, K[1]);
            for (let i = 0, n = Math.round(w / 1.05); i < n; i++) { const m = ident(); move(m, x + (i - (n - 1) / 2) * 1.02, 0.02, z - 0.28); carta(m, i % 3 ? K[0] : [0.12, 0.13, 0.16], 6.9, piel(), rnd(), K[1], NADIE); }
            for (const q of [-0.62, 0.68]) person(x + q * w * 0.5, 0, z + 0.5, 0, q < 0 ? K[0] : [0.1, 0.11, 0.14], 1);
        }
        // Los fotógrafos, sentados detrás de cada fondo, y las cámaras de la transmisión.
        if (lv >= 3) for (const s of [-1, 1]) { o = s < 0 ? all.w : all.e; for (const q of [-19, -13.5, -10, 9, 12.5, 18]) { const x = s * (X - 2.5), z = q + rnd() * 1.6, m = ident(); move(m, x, 0, z); carta(m, q % 2 ? [0.1, 0.32, 0.62] : dark, 6.9, piel(), rnd(), dark, NADIE); box(x - s * 0.34, 0.82, z, 0.5, 0.2, 0.2, [0.03, 0.03, 0.04]); } }
        if (lv >= 4) { o = all.n; for (const x of [-34, 34]) { const z = -Z + 2.8; box(x, 0.55, z, 0.1, 1.1, 0.1, dark); box(x, 1.4, z + 0.1, 0.42, 0.5, 0.9, [0.16, 0.17, 0.2]); box(x, 1.4, z + 0.62, 0.26, 0.26, 0.16, [0.03, 0.03, 0.05]); person(x, 0, z - 0.75, 0, dark, 1); } }
    }
    if (lv === 1 && shows('n')) {
        // La canchita: un alambrado bajo a cada lado de la tribuna, los que miran parados y el cerco verde del fondo.
        o = all.n; const wood: RGB = [0.72, 0.72, 0.7]; for (const s of [-1, 1]) { const w = X - len / 2 - 3, x = s * (len / 2 + 1.5 + w / 2); box(x, 1.02, -Z - 0.3, w, 0.08, 0.08, wood); for (let i = 0; i <= 9; i++) box(x + (i / 9 - 0.5) * w, 0.5, -Z - 0.3, 0.08, 1, 0.08, wood);
            for (let i = 0; i < 9 + 8 * fill; i++) person(x + (rnd() - 0.5) * w, 0, -Z - 0.9 - rnd() * (i % 3 ? 0.6 : 2.6), 0, i % 3 ? ropa() : H[i % 2], 1, 7.2); }
        for (let x = -X - 14; x < X + 14; x += 9) box(x, 1.05, -Z - 9.5 - rnd() * 0.5, 9.3, 1.9 + rnd() * 0.5, 1.5, [0.13, 0.27, 0.11], 11);
    }
    raise('w', Z * 2 - 4, (u, v) => [-(X + v), u], Math.PI / 2, fill * 0.9); raise('e', Z * 2 - 4, (u, v) => [X + v, u], Math.PI / 2, fill * 0.9);
    // La pantalla gigante, arriba de la cabecera.
    if ((more.e ?? 0) >= 3) { const r = rowsAt(lv, 'e', more), y = 1 + r * 0.62 + 10, x = X + r + 0.4; o = all.e; box(x, y, 0, 0.6, 7, 19, [0.1, 0.11, 0.13]); box(x - 0.34, y, 0, 0.1, 6.2, 18, trim, 8); box(x - 0.4, y + 1, 0, 0.1, 1.5, 12, [0.96, 0.97, 1], 8); box(x - 0.4, y - 1.4, 0, 0.1, 0.7, 7, [0.96, 0.97, 1], 8); for (const z of [-6, 6]) beam(o, x, y - 3, z, x, y - 7, z, 0.3, [0.5, 0.52, 0.56]); }
    o = all.c;
    // Las luces: de dos reflectores en un poste a torres altas, según el tamaño.
    {
        const top = Math.max(0, ...(['n', 's', 'w', 'e'] as const).filter((q) => rowsAt(lv, q, more)).map((q) => topOf(lv, q, more))), tall = Math.max([9, 13, 20, 27, 33][li - 1], lv > 1 ? top + 6 : 0), cols = [2, 3, 4, 5, 6][li - 1], rows = [1, 1, 2, 3, 4][li - 1], spots = li === 1 && lv > 1 ? [[-X - 6, -Z - 5], [X + 6, -Z - 5]] : li === 1 ? [[-X * 0.45, -Z - 2.4], [X * 0.45, -Z - 2.4]] : [-X - 6, X + 6].flatMap((x) => [-Z - 5, Z + 9].map((z) => [x, z]));
        for (const [x, z] of spots) {
            const t = li === 1 && lv === 1 ? 0 : x * z > 0 ? 0.6 : -0.6, w = cols * 1.05 + 0.3, h = rows * 0.95 + 0.2, y = tall + h / 2;
            o = !shows('luces') ? bin : solo === 'luces' ? all.c : li === 1 && lv === 1 ? all.n : x < 0 ? all.w : all.e; beam(o, x, tall, z, x, 0, z, li < 3 ? 0.14 : 0.2 + li * 0.03, li < 3 ? [0.42, 0.33, 0.25] : [0.6, 0.62, 0.66]); box(x, y, z, w, h, 0.5, [0.3, 0.31, 0.34], 0, t);
            // La pasarela de los técnicos, las riendas del tablero y los escalones del poste.
            if (rico && li >= 3) { box(x, tall - 0.1, z, w + 0.5, 0.1, 1.3, [0.42, 0.44, 0.48], 0, t); box(x, tall + 0.5, z, w + 0.5, 0.05, 1.34, [0.7, 0.72, 0.75], 0, t); for (const q of [-1, 1]) beam(o, x + Math.cos(t) * q * w * 0.42, tall, z - Math.sin(t) * q * w * 0.42, x, tall - 2.6, z, 0.07, [0.55, 0.57, 0.6]); if (rico > 1) for (let q = 2; q < tall - 1; q += 1.6) box(x, q, z, 0.9, 0.06, 0.06, [0.5, 0.52, 0.55], 0, t); }
            for (let i = 0; i < cols * rows; i++) { const u = ((i % cols) - (cols - 1) / 2) * 1.02; for (const f of [-0.3, 0.3]) box(x + Math.cos(t) * u + Math.sin(t) * f, tall + 0.58 + Math.floor(i / cols) * 0.95, z - Math.sin(t) * u + Math.cos(t) * f, 0.8, 0.72, 0.12, [1, 0.98, 0.9], lit ? 8 : 0, t, night ? 4 : 0.6); }
        }
    }
    // Árboles en las canchas chicas
    if (lv <= 3 && !boards) for (let i = 0; i < 116; i++) {
        const along = i < 88, s = i % 2 ? 1 : -1, x = along ? -120 + (i / 88) * 240 : s * (X + 14 + rnd() * 26), z = along ? s * (Z + (lv >= 2 ? 22 : 12) + rnd() * 16) : -50 + rnd() * 100, h = 5 + rnd() * 6, g = 0.75 + rnd() * 0.4;
        if (!along && (lv === 3 || rowsAt(lv, s < 0 ? 'w' : 'e', more))) continue;
        o = along ? (s < 0 ? all.n : all.s) : s < 0 ? all.w : all.e;
        tree(x, z, h, g);
    }
    if (boards) boards.push(...precinct(pen, edgesOf(sport, lv, more), { sport, size: lv, fill, club: ground?.club ?? usualClub(lv), museum: (more.n ?? 0) >= 3, site: ground?.site, kit: H, lit }).filter((q) => shows(q.of)));
    return all;
}
