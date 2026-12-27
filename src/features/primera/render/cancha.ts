/*
 * El piso del partido: pasto con hebras, corte, zonas gastadas y barro, o sintético mojado. Las sombras llegan en una
 * máscara (un color por reflector y, en el alfa, dónde apoya cada cuerpo) y el reflejo, en otra. El grano sale de materia.ts.
 */
export const GVS = `#version 300 es
layout(location=0) in vec2 p; uniform mat4 VP; uniform vec2 size; out vec2 w;
void main(){ w = p*size; gl_Position = VP*vec4(w.x,0.,w.y,1.); }`;
/** Cómo se cae la luz de noche: el medio de la cancha está mejor alumbrado que las puntas. `spread` es 0 de día. */
export const POOL = `
uniform vec3 spread;
float pool(vec3 p){ vec2 q = p.xz*spread.xy; return mix(1., .6+.5*exp(-dot(q,q)), spread.z); }`;
/** `agua` es lo que agrega la lluvia (lluvia.ts): lo que pide, lo que le hace al piso y lo que brilla. En seco no va. */
export const gfs = (roof: string, agua?: { pide: string; piso: string; brillo: string }, /** Las marcas que va dejando el partido (huellas.ts). */ pisado?: { pide: string; piso: string }) => `#version 300 es
precision highp float; in vec2 w; out vec4 C;
uniform sampler2D lines, badge, grain, shade, mir; uniform vec2 field, tex, face, view; uniform float logo; uniform vec3 g1,g2,outer,sun,amb,fog,eye; uniform float stripe, grass, wet, near, turf, haze; uniform vec3 L, L2, L3; uniform vec4 lampw;${roof}${POOL}${agua?.pide ?? ''}${pisado?.pide ?? ''}
const vec2 TAP[8] = vec2[8](vec2(0.), vec2(.93,.31), vec2(-.34,.9), vec2(-.88,-.4), vec2(.36,-.91), vec2(.6,.35), vec2(-.6,.35), vec2(0.,-.7));
void main(){
  bool in_ = abs(w.x)<field.x && abs(w.y)<field.y;
  vec3 G = vec3(w.x,0.,w.y), E = eye-G; float d = length(E); E /= d; vec2 X = dFdx(w), Y = dFdy(w);
  vec4 big = texture(grain, w*.0087+.31), mid = texture(grain, mat2(.8,.6,-.6,.8)*w*.041), fine = texture(grain, w*.43);
  // El corte: franjas de borde desparejo. Se nota más cuanto mejor es el pasto; en las mejores canchas va cruzado, en cuadros.
  float rag = (mid.g-.5)*.1+(fine.g-.5)*.05, s = smoothstep(.4,.6,abs(fract(w.x/stripe)-.5)*2.+rag), s2 = smoothstep(.4,.6,abs(fract(w.y/stripe+.25)-.5)*2.+rag), cut2 = smoothstep(.8,1.,turf);
  vec3 c = in_ ? mix(g1,g2,mix(.5,mix(s,s*.62+s2*.38,cut2),min(1.,.1+turf*.62))) : outer;
  // El emblema de la competencia, pintado en el medio y derecho para la cámara elegida.
  vec2 q = vec2(dot(w,vec2(-face.y,face.x)),-dot(w,face))/logo; vec4 m = texture(badge, q*.5+.5)*(max(abs(q.x),abs(q.y))<1. ? .5 : 0.); m *= .8+.4*(fine.r-.5);
  float bad = 1.-turf, bare = 0., blade = fine.r;
  if (grass > .5) {
    // Manchas grandes y chicas: ninguna cancha es de un solo verde. Lo seco tira al amarillo.
    float dry = smoothstep(.42,.78, big.a*.6+mid.a*.4); c *= 1.+(big.b-.5)*.26+(mid.b-.5)*.2+(mid.g-.5)*.1;
    c = mix(c, c*vec3(1.24,1.04,.8), dry*(in_ ? .4+.35*bad : .15)); c = mix(c, c*vec3(.84,.95,.86), smoothstep(.55,.85,big.b)*.4);
    c *= 1. + (in_ ? s*2.-1. : 0.)*(.012+.02*E.z);
    // Donde más se juega, el pasto está pisado y asoma la tierra.
    float use = in_ ? .55+.45*exp(-w.y*w.y/420.) : .62, worn = in_ ? smoothstep(.5,.74, mid.a*.55+fine.g*.2+big.b*.25)*exp(-w.y*w.y/420.) : 0.;
    c = mix(c, vec3(.4,.36,.21)*(.75+.5*blade), worn*(.2+.25*bad));
    if (bad > .02) {
      c = mix(c, c*vec3(1.2,1.03,.74), bad*(.2+.6*big.a)); c *= 1.-bad*.26*smoothstep(.55,.8,mid.g);
      bare = smoothstep(0.,.13, (big.b*.45+mid.a*.35+fine.g*.2)*use-(.3+turf*.2))*smoothstep(.2,.6,bad)*(in_ ? 1. : .45); c = mix(c, vec3(.42,.34,.23)*(.7+.35*mid.b+.35*fine.g), bare*.9);
    }
${pisado?.piso ?? ''}    // De cerca, las hebras una por una; de lejos se pierden solas.
    if (near > .5) { vec4 tuft = near > 1.5 ? texture(grain, mat2(.6,-.8,.8,.6)*w*.81) : vec4(fine.r, .5, 0., 0.); blade = blade*.6+tuft.r*.4; float k = 1.-smoothstep(16.,60.,d); c *= 1.+(blade-.5)*1.25*(.25+.75*k)*(1.-bare*.6)+(tuft.g-.5)*.22; c += vec3(.05,.045,.0)*smoothstep(.62,.95,blade)*k*(1.-bare); }
    else c *= 1.+(blade-.5)*.5;
  } else {
    c *= 1.+(big.b-.5)*.16+(mid.g-.5)*.1+(mid.b-.5)*.08+(blade-.5)*.34*(1.-smoothstep(8.,44.,d)); c = mix(c, vec3(dot(c,vec3(.3,.59,.11))), .1);
    // Los paños del sintético y sus costuras.
    float seam = abs(fract(w.x/4.)-.5)*2.; c *= 1.-.05*step(.5,fract(w.x/8.))-.12*smoothstep(.985,1.,seam)*(1.-smoothstep(20.,60.,d));
    if (bad > .02 && in_) { c *= 1.-bad*.3*smoothstep(.96,1.,seam); bare = smoothstep(0.,.2, (big.b*.5+mid.a*.35+fine.g*.15)*(.55+.45*exp(-w.y*w.y/420.))-(.29+turf*.22))*smoothstep(.4,.75,bad); c = mix(c, vec3(.55,.49,.36), bare*.62); }
  }
${agua?.piso ?? ''}  c = mix(c, vec3(dot(c,vec3(.3,.59,.11)))*.4+m.rgb/max(m.a,.01)*.6, m.a);
  // La cal: blanco roto, más gastada donde se pisa, y con las hebras asomando.
  vec4 t = texture(lines, w/tex*.5+.5); float chalk = grass > .5 ? .62+.5*(mid.b-.2)-.55*(1.-blade)*(1.-smoothstep(20.,70.,d)*.5) : .97;
  c = mix(c, t.rgb*(grass > .5 ? vec3(.86,.87,.8) : vec3(.9,.92,.93)), t.a*clamp(chalk,0.,1.)*(1.-m.a*.8)*(1.-bad*(.06+.3*bare)));
  // Las luces, una por una: cada reflector tapado deja su propia sombra.
  float open = 1.-.86*roof(G,L), foot = 1.; vec3 lamp = vec3(1.);
  if (near > .5) {
    vec2 uv = gl_FragCoord.xy*view; vec4 any = textureLod(shade, uv, 4.);
    if (any.r+any.g+any.b+any.a > .003) {
      // Cuanto más lejos del pie, más blando el borde. El radio va en metros y se pasa a la pantalla con la perspectiva del piso.
      mat2 J = inverse(mat2(X,Y)); vec4 k = textureLod(shade, uv, 1.2); float high = 1.-max(max(k.r,k.g),k.b), r = mix(.022+.05*high, .035+.17*high, lampw.w), lod = clamp(log2(r/(length(X)*(near > 1.5 ? 3. : 3.6))+.001), 0., 3.); k = vec4(0.);
      int a = near > 1.5 ? 0 : 5, z = near > 1.5 ? 5 : 8; for (int i=a;i<z;i++) k += textureLod(shade, uv+(J*(TAP[i]*r))*view, lod); k /= float(z-a);
      lamp = 1.-clamp(k.rgb*mix(1.18,1.5,lampw.w),0.,1.); foot = 1.-.55*k.a;
    }
  }
  float lit = dot(lamp, lampw.xyz)*open, fall = pool(G);
  c *= (amb*mix(.62,.5,lampw.w)*mix(1.,fall,.6)*(.55+.45*foot) + sun*mix(.5,.58,lampw.w)*lit*fall)*(.4+.6*foot);
  if (grass > .5) c += c*sun*pow(1.-E.y,4.)*.35*lit*fall;
  if (wet > .01) {
    // Cancha de agua: una película fina sobre la alfombra. El reflejo se estira hacia la cámara, se borronea y sólo manda de costado.
    vec2 n = texture(grain, w*2.1+(near > 1.5 ? vec2(0.) : (mid.ba-.5)*1.7)).gb-.5; if (near > 1.5) n.y = texture(grain, w.yx*2.3+.37).g-.5; else n *= .35; vec2 uv = gl_FragCoord.xy*view; vec3 nn = normalize(vec3(n.x*.16, 1., n.y*.16)), R = vec3(0.); float film = in_ ? smoothstep(.28,.7, big.b*.45+mid.a*.35+fine.g*.2) : 0.;
    if (near > 1.5) for (int i=0;i<4;i++) R += textureLod(mir, uv+vec2(n.x*.006, n.y*.008+(float(i)-.6)*.009), 1.4+float(i)*.6).rgb*.25;
    else R = textureLod(mir, uv+vec2(n.x*.006, n.y*.008+.003), 1.8).rgb;
    c *= 1.-.2*wet*film; float k = min(wet*mix(1.,1.7,lampw.w)*(.17+.72*pow(1.-E.y,2.1))*(.5+.5*film)*(.8+.5*(blade-.5)), .6); c = mix(c, R, k)+c*k*.75*lampw.w; // de noche se suma: el cielo negro no apaga las líneas
    // De día alumbra el sol solo: las otras torres ni se calculan.
    vec3 h1 = normalize(L+E), H = vec3(pow(max(dot(h1,nn),0.),110.), 0., 0.), S = vec3(pow(max(h1.y,0.),14.), 0., 0.);
    if (lampw.w > .5) { vec3 h2 = normalize(L2+E), h3 = normalize(L3+E); H.yz = vec2(pow(max(dot(h2,nn),0.),110.), pow(max(dot(h3,nn),0.),110.)); S.yz = vec2(pow(max(h2.y,0.),14.), pow(max(h3.y,0.),14.)); }
    c += sun*dot(H*lamp, lampw.xyz)*(.35+.65*film)*.7*wet*fall; c += sun*dot(S*lamp, lampw.xyz)*vec3(.05,.06,.07)*(.4+film)*fall;
  }
${agua?.brillo ?? ''}  C = vec4(mix(c,fog,max(smoothstep(90.,280.,d*haze)*.8, smoothstep(420.,1500.,d))),1.);
}`;
