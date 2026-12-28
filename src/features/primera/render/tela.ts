/*
 * La ropa y la piel durante el partido: pliegues que se marcan donde el cuerpo dobla, y lo que se va juntando encima
 * (pasto, tierra, agua y transpiración). La cuenta la lleva `Wear`, sólo para mirar: no toca el juego.
 */
import { PART } from './human.ts';
import type { Frame } from './scene.ts';

/** `weave` es la tela de materia.ts. */
export const KNIT = `
uniform sampler2D weave; uniform float grass; uniform vec4 lampw; uniform vec3 L2, L3;
/** Inclina la normal según los pliegues y deja en 'H' la altura: 0 en el fondo, 1 en el lomo. Sin 'amp', solo la altura. */
vec3 folds(vec3 n, vec3 P, vec2 q, vec2 off, float bend, float amp, out float H){
  vec2 dx = dFdx(q), dy = dFdy(q); q += off; // el corrimiento cambia de golpe entre el frente y la espalda: no entra en la cuenta
  // Nunca el grano más fino: con los quiebres enteros parecía papel arrugado.
  float lod = max(.5*log2(max(dot(dx,dx),dot(dy,dy))*65536.+1e-9), 1.45); vec3 k = vec3(1.-.7*bend, .22+.95*bend, .1); k /= k.x+k.y+k.z; H = dot(textureLod(weave,q,lod).rgb, k); if (amp < .001) return n;
  const float e = 3.4/256.; vec2 g = vec2(dot(textureLod(weave,q+vec2(e,0.),lod).rgb,k), dot(textureLod(weave,q+vec2(0.,e),lod).rgb,k))-H; g *= amp*(1.+.9*bend)/e;
  vec3 a = dFdx(P), b = dFdy(P), r1 = cross(b,n), r2 = cross(n,a); float t = dot(a,r1); vec3 s = sign(t)*(dot(g,dx)*r1+dot(g,dy)*r2); float l = length(s), top = abs(t)*.9; if (l > top) s *= top/l;
  return normalize(abs(t)*n-s);
}`;

/** Lo que cambia en la ropa y en la piel. Va adentro del sombreado del cuerpo, con sus nombres; `P` son las partes de human.ts. */
export const worn = (P: Record<'skin' | 'shirt' | 'shorts' | 'sock' | 'boot' | 'hair' | 'eye' | 'cap', number>) => `  float wetness = t(10).w;
  {
    float far = length(eye-P), z = abs(O.z), cerca = fine > 1.5 ? smoothstep(10., 5., far) : 0.; vec4 spot = texture(weave, vec2(O.z+(O.x < 0. ? .43 : 0.), O.y)*1.15+T.z*vec2(7.7,3.9)); float dirt = t(9).w; int tape = int(t(11).w+.5);
    vec4 cara = t(12); float who = fract(dot(cara, vec4(3.1,7.7,5.3,2.9))+9.); // siempre el mismo para la misma persona
    if (r == ${P.skin}) {
      vec3 f = O-eyes;
      if (f.y > -.17) {
        // Rapado: el cuero cabelludo se ve apenas más oscuro que la cara, también en los rubios.
        if (t(3).w > 7.5 && f.y > -.03) { float s = max(smoothstep(.058,.074,f.y+3.2*f.z*f.z), smoothstep(-.055,-.075,f.x)*smoothstep(-.02,.0,f.y)); vec3 b = pow(S.rgb, vec3(1.25))*X.rgb*1.72; c = mix(b, mix(b*vec3(.72,.74,.78), H.rgb*.7, .45)*(.9+.2*spot.b), s*.9); }
        if (f.x > -.06) {
          // Ojeras, mejillas que se ponen coloradas con el partido y cejas.
          vec2 e = vec2(abs(f.z)-.03, f.y), m = vec2(e.x-.01, e.y+.042); c *= 1.-vec3(.2,.24,.24)*exp(-dot(e*e, vec2(3600.,5200.)));
          c *= 1.+vec3(.05,-.05,-.04)*exp(-dot(m*m, vec2(2400.,2100.)))*(.6+wetness);
          float arch = e.y-.0235+12.*(e.x-.004)*(e.x-.004), wide = .0032+.0012*who; c = mix(c, H.rgb*.5+.012, smoothstep(wide+.0016, wide-.0008, abs(arch)+.05*max(e.x,0.))*smoothstep(-.021,-.014,e.x)*smoothstep(.026,.016,e.x)*.8);
        }
      } else if (z < .3) c *= 1.+vec3(.03,-.06,-.06)*exp(-pow((O.y+.47)*22.,2.)); // las rodillas
      // La piel más clara se quemaba con los reflectores: queda con su color.
      float pale = dot(c, vec3(.3,.59,.11)); c *= 1.-.27*smoothstep(.38,.85,pale); c = mix(vec3(dot(c, vec3(.3,.59,.11))), c, 1.+.14*smoothstep(.3,.7,pale));
      if (cerca > 0.) { float poro = texture(weave, vec2(O.z+O.x*.6, O.y)*15.).b; c *= 1.+(poro-.5)*.1*cerca; gloss *= 1.+(poro-.5)*1.2*cerca; }
      sharp = 15.; gloss += .02;
      // Vendas: muñecas y arriba de la rodilla.
      vec3 e = vec3(O.x,O.y,z)-vec3(.021,.272,.386); float q = dot(e, vec3(.717,-.482,.503))/.276; bool lefty = O.z > 0.;
      if (z > .4 && q > .7 && q < .94 && ((tape & 1) > 0 && lefty || (tape & 2) > 0 && !lefty)) { c = vec3(.74,.73,.69)*(.86+.2*step(.5,fract(q*16.))); warm = 0.; }
      if (z < .3 && O.y > -.41 && O.y < -.325 && (tape & 4) > 0) { c = (tape & 3) > 0 ? vec3(.07) : vec3(.72,.71,.68); c *= .85+.2*step(.5,fract(O.y*48.)); warm = 0.; }
      if (z < .3 && O.y > -.56 && O.y < -.4 && (tape & 8) > 0 && O.z > 0.) { c = vec3(.06,.065,.08); warm = 0.; }
      gloss += .15*wetness*warm;
    } else if (r == ${P.hair}) { // cada uno con su tono, y mechones más parejos: el contraste de la foto lo hacía parecer plástico
      c = H.rgb*(.52+X.r*.92)*(.82+.4*who); float l = dot(H.rgb, vec3(.33)); c = mix(c, vec3(dot(c,vec3(.33))), .3*smoothstep(.3,.6,l))*(1.-.42*smoothstep(.28,.7,l)); gloss = .05;
    } else if (r == ${P.eye}) { // el iris de cada uno, y el párpado le hace sombra al ojo
      float s = smoothstep(.2,.42,(X.r-X.b)/max(X.r,.05)), y = O.y-eyes.y; vec3 iris = who < .55 || dot(S.rgb,vec3(.33)) < .6 ? vec3(.34,.2,.12) : who < .8 ? vec3(.4,.36,.2) : vec3(.36,.47,.55);
      c = mix(X.rgb*vec3(.8,.78,.76), iris*dot(X.rgb,vec3(.6)), s)*(1.-.6*smoothstep(-.001,.0085,y)); gloss = .25;
    } else if (r == ${P.boot}) { // talón, caña y una banda en el empeine
      float k = H.w; vec3 b = k < .5 ? vec3(.78) : k < 1.5 ? vec3(.12,.14,.2) : vec3(.08);
      if (U.y > .16) { float s = U.x-.075-.09*U.y; c = mix(c*.94, b, max(.65*smoothstep(.011,.008,abs(s))*smoothstep(.2,.24,U.y), smoothstep(-.012,-.018,U.x)*step(U.y,.62))*.9); c *= 1.-.45*smoothstep(.66,.7,U.y+.8*max(0.,.05-U.x)); if (cerca > 0.) c *= 1.-.1*cerca*step(.13,U.x)*(.5+.5*sin(U.x*1100.)); }
      gloss = .2; sharp = 20.;
    } else if (r == ${P.cap} && S.w < .5) { // el casco: gajos acolchados, a veces del color del club
      vec2 g = abs(fract(vec2(O.z*20.+.5, (O.x+O.y*.6)*20.))-.5); c = (who > .55 ? A.rgb*.5+.02 : vec3(.075))*mix(.45, 1., smoothstep(.47,.36,max(g.x,g.y))); gloss = .07;
    }
    if (cloth > 0.) {
      // La tela de verdad no es de un color puro: devuelve algo de gris y se ve más gastada. La blanca no llega a blanco.
      float lum = dot(c,vec3(.3,.59,.11)); c = (mix(vec3(lum), c, .87)*.93+.008)*(1.-.13*smoothstep(.55,.95,lum)); float fold, amp = cloth, w = (U.x-.5)/.4; vec2 q = (r == ${P.shirt} ? U.xy*vec2(.8,.7) : r == ${P.shorts} ? U.xy*vec2(.62,.42) : vec2(O.x+z,O.y)*2.4);
      if (r == ${P.shirt}) {
        // En el pecho y los hombros la tela apoya; cae y se arruga en la cintura. Costuras del cuello, del puño, del ruedo y de la sisa.
        float sisa = abs(abs(w)-.745), puno = min(abs(U.w-.16), abs(U.w-.905)); c *= 1.-.3*smoothstep(1.6,.4, puno/max(fwidth(U.w),.012)); amp *= mix(1.15, .5, smoothstep(.45,.78,U.y))*(1.-.7*smoothstep(.1,.0,sisa));
        if (cerca > 0.) c *= 1.-cerca*(.2*max(smoothstep(.006,.002,abs(U.y-.03)), smoothstep(.012,.004,sisa)*step(.5,U.y))+.05*sin(U.x*1500.)*sin(U.y*1300.)*smoothstep(1.6,.6,fwidth(U.x)*1500.));
      } else if (r == ${P.sock}) {
        // El puño de arriba, el tejido, y en el rugby la cinta que las sostiene.
        amp = .3+.5*smoothstep(.4,.12,U.y); if (U.y > .975) c *= .8; if (grass > .5 && who > .66 && U.y > .77 && U.y < .805) { c = vec3(.72,.71,.68); amp = 0.; }
        if (cerca > 0.) c *= 1.-.1*cerca*(.5+.5*sin((O.x+z)*950.));
      } else if (r == ${P.shorts} && cerca > 0.) c *= 1.-.18*cerca*smoothstep(.008,.003,abs(U.y-.045));
      nn = folds(nn, P, q, vec2(T.z*7.3+(O.x < 0. ? .37 : 0.), T.z*3.1), K, .046*amp*(fine > 1.5 ? smoothstep(60.,34.,far) : smoothstep(24.,14.,far)), fold); ao *= mix(1., (.72+.54*fold)*(1.-.3*K*(1.-fold)), min(amp,1.));
      // Transpiración: cuello, pecho, espalda y axilas.
      if (r == ${P.shirt}) { float m = smoothstep(.62,.95, wetness*.62+spot.a*.5+.16*smoothstep(.55,.95,U.y)-.2*abs(abs(w)-.35)); c *= 1.-.26*m; gloss += .05*m; }
    }
    // Lo que deja cada caída: rodillas, codos, cadera y cola primero.
    float low = r == ${P.shirt} ? (abs(U.x-.5) > .28 ? .05 : -.1)+.1*(1.-U.y) : r == ${P.shorts} ? (O.x < 0. ? .16 : .06)+.1*smoothstep(.06,.17,z) : r == ${P.sock} ? .1 : r == ${P.boot} ? .3 : r == ${P.skin} ? (O.y < -.3 ? .1+.1*smoothstep(-.6,-.48,O.y) : z > .3 ? .02 : -.4) : -1.;
    float soil = smoothstep(.0,.26, spot.a*.9+low+dirt*.72-.98);
    if (grass > .5) { vec3 mud = mix(vec3(.2,.21,.09), vec3(.3,.22,.14), smoothstep(.35,.65,spot.b)); c = mix(c, mud*(.75+.5*spot.g), soil*(r == ${P.skin} ? .5 : .74)); gloss *= 1.-.6*soil; }
    else { c *= 1.-.3*soil; gloss += .12*soil; } // en el sintético no hay barro: moja
    ao = mix(ao, 1., .22*smoothstep(22.,48.,far)); // de lejos, limpio contra el pasto
  }
`;
/** De noche pegan varias torres: la principal y las que recortan la silueta desde atrás. Después, lo que la luz hace en la piel, la tela, el pelo y el ojo. */
export const TOWERS = `  float torre = lampw.w > .5 ? lampw.x*1.42 : 1.;
  if (lampw.w > .5) { d *= torre; float e = pow(1.-v,2.); side = sun*((max(dot(nn,L2),0.)*lampw.y+max(dot(nn,L3),0.)*lampw.z)*(.5+.5*ao)*(1.05+e*.9)); float f = pool(P); sun *= f; side *= f; }
  if (fine > .5) {
    float borde = pow(1.-v,3.)*(.3+.7*h)*ao;
    if (warm > .5) { const vec3 w = vec3(.32,.18,.12); side += sun*torre*(max((raw+w)/(1.+w),0.)*mix(1.,ao,.45)-d/torre)+borde*amb*vec3(.3,.26,.24); } // la luz entra en la piel y sale colorada
    else if (cloth > .2) side += borde*amb*.26/max(c,vec3(.12)); // la pelusa de la tela, que recorta el contorno
    else if (r == ${PART.hair}) { vec3 g = normalize(cross(nn, cross(vec3(0.,1.,0.), nn)+1e-4)), k = normalize(L+V); float s = dot(g,k)+.25*X.r-.12; side += (sun*pow(max(1.-s*s,0.),36.)*(.08+.3*X.r)*max(raw+.35,0.)+borde*amb*.2)*(H.rgb*1.6+.05)/max(c,vec3(.03)); }
    else if (r == ${PART.eye}) side += .75*pow(max(dot(nn, normalize(V+vec3(0.,.5,0.)+.3*cross(V,vec3(0.,1.,0.)))),0.),150.)/max(c,vec3(.05)); // el brillo que le da vida al ojo
  }`;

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
