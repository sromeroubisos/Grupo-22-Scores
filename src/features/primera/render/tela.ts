/*
 * La ropa y la piel durante el partido: pliegues que se marcan donde el cuerpo dobla, y lo que se va juntando encima
 * (pasto, tierra, agua y transpiración). La cuenta la lleva `Wear`, sólo para mirar: no toca el juego.
 */
import type { Frame } from './scene.ts';

/** `weave` es la tela de materia.ts. */
export const KNIT = `
uniform sampler2D weave; uniform float grass; uniform vec4 lampw; uniform vec3 L2, L3;
/** Inclina la normal según los pliegues y deja en 'H' la altura: 0 en el fondo, 1 en el lomo. */
vec3 folds(vec3 n, vec3 P, vec2 q, vec2 off, float bend, float amp, bool close, out float H){
  vec2 dx = dFdx(q), dy = dFdy(q); q += off; // el corrimiento cambia de golpe entre el frente y la espalda: no entra en la cuenta
  vec3 k = vec3(1.-.7*bend, .22+.95*bend, .16); k /= k.x+k.y+k.z; H = dot(textureGrad(weave,q,dx,dy).rgb, k); if (!close) return n;
  const float e = 1.6/256.; vec2 g = vec2(dot(textureGrad(weave,q+vec2(e,0.),dx,dy).rgb,k), dot(textureGrad(weave,q+vec2(0.,e),dx,dy).rgb,k))-H; g *= amp*(1.+.9*bend)/e;
  vec3 a = dFdx(P), b = dFdy(P), r1 = cross(b,n), r2 = cross(n,a); float t = dot(a,r1); vec3 s = sign(t)*(dot(g,dx)*r1+dot(g,dy)*r2); float l = length(s), top = abs(t)*.9; if (l > top) s *= top/l;
  return normalize(abs(t)*n-s);
}`;

/** Lo que cambia en la ropa y en la piel. Va adentro del sombreado del cuerpo, con sus nombres; `P` son las partes de human.ts. */
export const worn = (P: Record<'skin' | 'shirt' | 'shorts' | 'sock' | 'boot' | 'hair', number>) => `  {
    float far = length(eye-P), z = abs(O.z); vec4 spot = texture(weave, vec2(O.z+(O.x < 0. ? .43 : 0.), O.y)*1.15+T.z*vec2(7.7,3.9)); float dirt = t(9).w, wetness = t(10).w; int tape = int(t(11).w+.5);
    if (r == ${P.skin}) {
      // Vendas: muñecas y arriba de la rodilla.
      vec3 e = vec3(O.x,O.y,z)-vec3(.021,.272,.386); float q = dot(e, vec3(.717,-.482,.503))/.276; bool lefty = O.z > 0.;
      if (z > .4 && q > .7 && q < .94 && ((tape & 1) > 0 && lefty || (tape & 2) > 0 && !lefty)) { c = vec3(.74,.73,.69)*(.86+.2*step(.5,fract(q*16.))); warm = 0.; }
      if (z < .3 && O.y > -.41 && O.y < -.325 && (tape & 4) > 0) { c = (tape & 3) > 0 ? vec3(.07) : vec3(.72,.71,.68); c *= .85+.2*step(.5,fract(O.y*48.)); warm = 0.; }
      if (z < .3 && O.y > -.56 && O.y < -.4 && (tape & 8) > 0 && O.z > 0.) { c = vec3(.06,.065,.08); warm = 0.; }
      gloss += .13*wetness*warm;
    } else if (r == ${P.hair}) { float l = dot(H.rgb, vec3(.33)); c = mix(c, vec3(dot(c,vec3(.33))), .3*smoothstep(.3,.6,l))*(1.-.42*smoothstep(.28,.7,l)); }
    if (cloth > 0.) {
      // La tela de verdad no es de un color puro: devuelve algo de gris y se ve más gastada.
      c = mix(vec3(dot(c,vec3(.3,.59,.11))), c, .87)*.93+.008; float fold; vec2 q = (r == ${P.shirt} ? U.xy*vec2(.9,.95) : r == ${P.shorts} ? U.xy*vec2(.62,.42) : U.xy*vec2(.5,.45));
      nn = folds(nn, P, q, vec2(T.z*7.3+(O.x < 0. ? .37 : 0.), T.z*3.1), K, .021*cloth, fine > 1.5 ? far < 60. : far < 24., fold); ao *= mix(1., (.62+.72*fold)*(1.-.3*K*(1.-fold)), cloth);
      // Transpiración: cuello, pecho, espalda y axilas.
      if (r == ${P.shirt}) { float m = smoothstep(.62,.95, wetness*.62+spot.a*.5+.16*smoothstep(.55,.95,U.y)-.2*abs(abs((U.x-.5)/.4)-.35)); c *= 1.-.26*m; gloss += .05*m; }
    }
    // Lo que deja cada caída: rodillas, codos, cadera y cola primero.
    float low = r == ${P.shirt} ? (abs(U.x-.5) > .28 ? .05 : -.1)+.1*(1.-U.y) : r == ${P.shorts} ? (O.x < 0. ? .16 : .06)+.1*smoothstep(.06,.17,z) : r == ${P.sock} ? .1 : r == ${P.boot} ? .3 : r == ${P.skin} ? (O.y < -.3 ? .1+.1*smoothstep(-.6,-.48,O.y) : z > .3 ? .02 : -.4) : -1.;
    float soil = smoothstep(.0,.26, spot.a*.9+low+dirt*.72-.98);
    if (grass > .5) { vec3 mud = mix(vec3(.2,.21,.09), vec3(.3,.22,.14), smoothstep(.35,.65,spot.b)); c = mix(c, mud*(.75+.5*spot.g), soil*(r == ${P.skin} ? .5 : .74)); gloss *= 1.-.6*soil; }
    else { c *= 1.-.3*soil; gloss += .12*soil; } // en el sintético no hay barro: moja
  }
`;
/** De noche pegan varias torres: la principal y las que recortan la silueta desde atrás. */
export const TOWERS = `  if (lampw.w > .5) { d *= lampw.x*1.42; float e = pow(1.-v,2.); side = sun*((max(dot(nn,L2),0.)*lampw.y+max(dot(nn,L3),0.)*lampw.z)*(.5+.5*ao)*(1.05+e*.9)); float f = pool(P); sun *= f; side *= f; }`;

/** Los gestos con el cuerpo contra el piso, también mientras se levanta. */
const LOW = new Set<string>(['fall', 'dive', 'save', 'up']);
interface Mark { who: string; dirt: number; sweat: number; down: boolean }
export class Wear {
    private all = new Map<number, Mark>();
    /** Pasa un rato de partido. `rough` es cuánta tierra hay en la cancha: 0 impecable, 1 pelada; con lluvia, más. `soak` es lo que empapa la lluvia por segundo. */
    feed(f: Frame, dt: number, rough: number, soak = 0) {
        if (dt <= 0) return;
        for (const v of f.views) {
            const who = v.name ?? ''; let w = this.all.get(v.i); if (!w || w.who !== who) this.all.set(v.i, (w = { who, dirt: 0, sweat: 0, down: false })); // el que entra del banco entra limpio
            const down = LOW.has(v.anim), k = 0.8 + rough * 0.7;
            w.sweat = Math.min(1, w.sweat + dt * (0.0012 + soak + Math.hypot(v.vx, v.vz) * 0.00055));
            w.dirt = Math.min(1, w.dirt + k * (dt * (0.0008 + (down ? 0.04 : v.anim === 'bind' ? 0.002 : 0)) + (down && !w.down ? 0.09 : 0))); w.down = down;
        }
    }
    /** Tierra, transpiración y vendas de cada uno, en los lugares libres de su fila. */
    put(data: Float32Array, at: number, v: Frame['views'][number], rugby: boolean) {
        const w = this.all.get(v.i), k = (v.i * 7 + v.slot * 3) % 10;
        data[at + 39] = w?.dirt ?? 0; data[at + 43] = w?.sweat ?? 0;
        // Vendas: en las muñecas de algunos y, en el rugby, arriba de la rodilla de los que saltan en el line.
        data[at + 47] = (k < 3 ? 1 : k < 5 ? 2 : k < 6 ? 3 : 0) + (rugby && (v.slot === 3 || v.slot === 4 || v.slot === 5) ? 4 : 0) + (rugby && k === 8 ? 8 : 0);
    }
}
