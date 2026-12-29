/*
 * El estudio de fotos: retrata a un jugador con el mismo modelo que juega el partido, de la cintura para arriba
 * y sin fondo. Un solo lienzo de WebGL para todos; cada foto se copia a su propio lienzo.
 */
import { badgeOf } from '../data/badges.ts';
import type { Kit, Look, Sport } from '../data/model.ts';
import { CRESTS, drawBadge } from './badge.ts';
import { batches, dressOf, keeperDress, mul, type View } from './figure.ts';
import { Crew, HMAX, HROW, HSTRIDE, type Human } from './human.ts';
import { HFS, HVS, lookAt, paintNumbers, perspective, program } from './scene.ts';

export interface Pose { sport: Sport; female: boolean; kit: Kit; look: Look; gk: boolean; /** El lugar en la formación, como en el XV. */ num: number; fue: number; /** Cuánto está girado, en radianes. Sin el dato, apenas de costado. */ giro?: number }
/** De la cintura para arriba, la cara sola o de los pies a la cabeza. */
export type Shot = 'busto' | 'cara' | 'cuerpo';
/** La camiseta sola. Con `turn` en 0 se ve el pecho y en pi la espalda, con el número. Con `name` lleva el escudo del club. */
export interface Shirt { sport: Sport; female: boolean; kit: Kit; num?: number; name?: string; turn: number }
export class Studio {
    private gl: WebGL2RenderingContext; private cv: HTMLCanvasElement; private P: ReturnType<typeof program>; private human: Human; private vao: WebGLVertexArrayObject; private count: number; private bones: WebGLTexture; private crest: WebGLTexture | null = null; private worn = '';
    /** Uno solo para todas las fotos: armarlo de nuevo cada vez costaba más que la foto. */ private crew: Crew;
    constructor(h: Human) {
        const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
        if (!gl) throw new Error('webgl2');
        this.cv = cv; this.gl = gl; this.human = h; this.crew = new Crew(h.meta); this.P = program(gl, HVS, HFS);
        const g = (h.mesh[2] ?? h.mesh[1] ?? h.mesh[0])!, F = HSTRIDE; this.vao = gl.createVertexArray()!; this.count = g.i.length;
        gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, g.v, gl.STATIC_DRAW);
        for (let l = 0; l < 7; l++) gl.enableVertexAttribArray(l);
        gl.vertexAttribPointer(0, 3, gl.SHORT, true, F, 0); gl.vertexAttribPointer(1, 4, gl.BYTE, true, F, 8); gl.vertexAttribPointer(6, 2, gl.BYTE, true, F, 6); gl.vertexAttribPointer(2, 2, gl.SHORT, true, F, 12);
        gl.vertexAttribIPointer(3, 4, gl.UNSIGNED_BYTE, F, 16); gl.vertexAttribPointer(4, 4, gl.UNSIGNED_BYTE, true, F, 20); gl.vertexAttribIPointer(5, 4, gl.UNSIGNED_BYTE, F, 24);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.i, gl.STATIC_DRAW);
        const tex = (src: TexImageSource, unit: number) => {
            gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        };
        tex(paintNumbers(), 0); if (h.skin) tex(h.skin, 2);
        gl.activeTexture(gl.TEXTURE1); this.bones = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, this.bones); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, HROW, HMAX);
        for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
        for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    }
    get lost() { return this.gl.isContextLost(); }
    /** Suelta la placa de video. Queda perdido: la próxima foto arma otro. */
    suelta() { this.gl.getExtension('WEBGL_lose_context')?.loseContext(); this.cv.width = this.cv.height = 1; }
    /** La camiseta sola, de `w` por `h`. Mientras se gira conviene `fast`: se dibuja a tamaño justo. */
    shirt(p: Shirt, w: number, h: number, fast = false): HTMLCanvasElement {
        const { gl } = this;
        if (p.name) {
            const q = badgeOf(p.name, p.kit), key = `${q.key}${p.sport}${q.img && CRESTS.has(q.img)}`;
            if (key !== this.worn) {
                const c = document.createElement('canvas'); c.width = c.height = 256; drawBadge(c.getContext('2d')!, q, 256, p.sport === 'rugby'); this.worn = key;
                gl.activeTexture(gl.TEXTURE3); this.crest ??= gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.crest); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
                gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            }
        }
        return this.take({ sport: p.sport, female: p.female, kit: p.kit, look: { skin: '#c99', hair: '#222', style: 0 } as Look, gk: false, num: (p.num ?? 10) - 1, fue: 0.6 }, w, h, 'busto', { turn: p.turn, only: p.name ? 2 : 1, S: fast ? 1 : 2 });
    }
    /** La foto, de `w` por `h`. */
    take(p: Pose, w: number, h: number, shot: Shot, cloth?: { turn: number; only: number; S: number }): HTMLCanvasElement {
        const { gl, P } = this, S = cloth?.S ?? 2, H = this.human.meta, q = H.bones, crew = this.crew, out = batches(), turnBy = cloth ? cloth.turn : p.giro ?? (((p.look.f ?? 0) % 7) - 3) * 0.05 - 0.2;
        const v: View = { i: 9, team: 0, slot: p.num, num: cloth ? 9 : p.num, x: 0, z: 0, dir: turnBy, vx: 0, vz: 0, anim: 'move', at: 0, phase: 0, lift: 0, side: 1, tie: -1, how: 0, hug: 0, fue: p.fue, out: 0, look: p.look, gk: p.gk, photo: true };
        // Sin pelota ni palo: brazos sueltos.
        crew['memo'].clear(); // cada foto arranca de cero: nadie viene de otra pose
        crew.begin(0, { x: 40, y: 0, z: 0, vx: 0, vy: 0, vz: 0, holder: -1 }); crew.add(out, v, 'rugby', p.gk ? keeperDress([p.kit]) : dressOf(p.kit), false, p.female, null);
        if (this.cv.width !== w * S || this.cv.height !== h * S) { this.cv.width = w * S; this.cv.height = h * S; }
        gl.viewport(0, 0, w * S, h * S); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
        const top = this.headTop(crew), face = shot === 'cara', todo = shot === 'cuerpo', mid = todo ? top * 0.495 : top - (face ? 0.155 : cloth ? 0.6 : 0.35), half = todo ? top * 0.525 : face ? 0.2 : cloth ? 0.345 : 0.39, fov = 0.24, eye = [half / Math.tan(fov / 2), mid + (face ? -0.06 : 0.02), 0];
        const VP = mul(perspective(fov, w / h, 0.5, 30), lookAt(eye, [0, mid, 0])), n = Math.hypot(0.62, 0.62, 0.48);
        gl.useProgram(P.p); gl.uniformMatrix4fv(P.u('VP'), false, VP); gl.uniform3f(P.u('L'), 0.62 / n, 0.62 / n, 0.48 / n); gl.uniform3f(P.u('sun'), 0.74, 0.71, 0.67); gl.uniform3f(P.u('amb'), 0.6, 0.62, 0.66);
        gl.uniform3fv(P.u('eye'), eye); gl.uniform3f(P.u('fog'), 1, 1, 1); gl.uniform1f(P.u('shadow'), 0); gl.uniform1f(P.u('fine'), cloth && w > 150 ? 2 : 1); gl.uniform1f(P.u('only'), cloth?.only ?? 0); gl.uniform1i(P.u('crest'), 3); gl.uniform1i(P.u('names'), 0); gl.uniform1i(P.u('nums'), 0); gl.uniform1i(P.u('bones'), 1); gl.uniform1i(P.u('skin'), 2); gl.uniform1i(P.u('base'), 0); gl.uniform1i(P.u('smap'), 5);
        gl.uniform3fv(P.u('rest'), [...q[14], ...q[15], ...q[18], ...q[19]]); gl.uniform1fv(P.u('leg'), H.muslo); gl.uniform3fv(P.u('eyes'), [q[22][0] + 0.19, q[22][1] - 0.06, 0]);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.bones); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, HROW, 1, gl.RGBA, gl.FLOAT, crew.data.subarray(0, HROW * 4));
        gl.bindVertexArray(this.vao); gl.drawElementsInstanced(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0, 1);
        const o = document.createElement('canvas'); o.width = w; o.height = h; const g = o.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(this.cv, 0, 0, w, h);
        return o;
    }
    /** La altura de la coronilla con la pose puesta: el hueso de la cabeza más lo que mide. */
    private headTop(c: Crew) { const b = this.human.meta.bones[5], o = 5 * 12, D = c.data; return D[o + 4] * b[0] + D[o + 5] * (b[1] + 0.23) + D[o + 6] * b[2] + D[o + 7]; }
}
