import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CLUBS, toMatchTeam, type Sport } from '../data/model.ts';
import { emptyInput, type Match } from '../match/core.ts';
import { createMatch } from '../match/run.ts';
import { gfs } from '../render/cancha.ts';
import { parseHuman, type Human } from '../render/human.ts';
import { embarrado, GOTA_FS, GOTA_VS, GOTAS, Lluvia, lote, MANCHA, MOJADO, nublado, TAPADO, TOPE, tramo } from '../render/lluvia.ts';
import { CAMERAS, PROGRAMS, Scene, sfs, snap, type CamAsk, type Frame, type Light, type Quality } from '../render/scene.ts';
import { Wear } from '../render/tela.ts';

const NIVELES: Quality[] = ['alta', 'media', 'baja'], AZUL = PROGRAMS[4][1], PISO = PROGRAMS[3][1];
/** Una placa de mentira: contesta a todo y anota lo que le piden. */
function placa() {
    const l: { n: string; a: unknown[] }[] = []; let id = 0;
    const gl = new Proxy({} as Record<string, unknown>, { get: (o, k: string) => (o[k] ??= /^[A-Z0-9_]+$/.test(k) ? k : (...a: unknown[]) => { l.push({ n: k, a }); return k.startsWith('create') ? { n: k, id: ++id } : k === 'getExtension' || k === 'isContextLost' ? null : k === 'getParameter' ? 4096 : k === 'getUniformLocation' ? a[1] : k === 'checkFramebufferStatus' ? 'FRAMEBUFFER_COMPLETE' : k.endsWith('Parameter') ? true : null; }) });
    return { gl: gl as unknown as WebGL2RenderingContext, l, cuenta: (re: RegExp) => l.filter((q) => re.test(q.n)).length };
}
const hoja = (ctx: unknown) => ({ width: 960, height: 540, clientWidth: 960, clientHeight: 540, getContext: () => ctx });
const lapiz = () => new Proxy({} as Record<string, unknown>, { get: (o, k: string) => o[k] ?? (k === 'measureText' ? () => ({ width: 90 }) : /Gradient$/.test(k) ? () => ({ addColorStop() {} }) : () => {}), set: (o, k: string, v) => { o[k] = v; return true; } });
const cuerpo = (n: number) => { const b = readFileSync(new URL(`../../../../public/juegos/primera/cuerpo2-m-${n}.bin`, import.meta.url)); return parseHuman(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer); };
const gente = (() => { const l = [0, 1, 2].map(cuerpo); return { meta: l[0].meta, mesh: { 0: l[0].mesh, 1: l[1].mesh, 2: l[2].mesh }, skin: null } as Human; })();
const partido = (sport: Sport, weather?: 'seco' | 'lluvia'): Match => { const [a, b] = CLUBS[sport].filter((c) => c.group === 'sel').slice(0, 2).map((c) => toMatchTeam(sport, c)), m = createMatch(sport, a, b, { seed: 7, seconds: 120, difficulty: 'normal', human: -1, ...(weather ? { weather } : {}) }), i = emptyInput(); for (let k = 0; k < 500; k++) m.step(i); return m; };
const toma: CamAsk = { mode: 'tv', at: null, shake: 0, id: CAMERAS[0].id, zoom: 1, attack: 1, tight: false };
/** Arma la escena entera en la placa de mentira y dibuja; devuelve lo que se pidió al armar y en el último cuadro. */
function escena(m: Match, quality: Quality, calm = false) {
    const was = globalThis.document; (globalThis as { document: unknown }).document = { createElement: () => hoja(lapiz()) };
    try {
        const p = placa(), sc = new Scene(hoja(p.gl) as unknown as HTMLCanvasElement, m, { female: false, quality, calm, human: gente }), f = snap(m); for (let k = 0; k < 3; k++) sc.draw(f, toma, [], k / 60, 1 / 60);
        const armar = p.l.length; sc.draw(f, toma, [], 0.05, 1 / 60); const l = p.l.slice(armar), src = p.l.filter((q) => q.n === 'shaderSource').map((q) => q.a[1] as string);
        return { l, src, dibujos: l.filter((q) => q.n.startsWith('draw') && q.n !== 'drawBuffers').length, sube: l.filter((q) => /^(bufferData|texImage2D|texStorage2D|create)/.test(q.n) && q.a[0] !== 'ELEMENT_ARRAY_BUFFER').length, gotas: l.filter((q) => q.n === 'drawElements') };
    } finally { (globalThis as { document: unknown }).document = was; }
}

test('sin el dato es seco, y la lluvia queda anotada en el partido', () => { for (const s of ['rugby', 'hockey'] as const) { assert.equal(partido(s).wet, false); assert.equal(partido(s, 'seco').wet, false); assert.equal(partido(s, 'lluvia').wet, true); } });
test('cada nivel dibuja un tramo del mismo lote, dentro del tope, y con menos movimiento no cae nada', () => {
    const { v, i } = lote(), n = i.length / 6; assert.equal(v.length, n * 16); assert.ok(n * 4 <= TOPE.vertices && n * 4 < 65536); assert.ok(v.byteLength + i.byteLength <= TOPE.bytes, `${v.byteLength + i.byteLength}`); assert.ok(i.every((q) => q < n * 4));
    for (const q of NIVELES) { const t = tramo(q); assert.equal(t.desde, GOTAS.alta.salpica - GOTAS[q].salpica); assert.ok(t.desde + t.n <= n); assert.equal(t.n, GOTAS[q].cae + GOTAS[q].salpica); assert.deepEqual(tramo(q, true), { desde: 0, n: 0 }); }
    assert.ok(tramo('alta').n > tramo('media').n && tramo('media').n > tramo('baja').n); assert.equal(GOTAS.baja.salpica, 0); assert.ok(GOTAS.baja.cae * 3 < GOTAS.alta.cae);
});
test('el lote sale siempre igual, con las cuatro esquinas de cada gota en el mismo lugar y las gotas bien repartidas', () => {
    const { v } = lote(); assert.deepEqual(lote().v, v); for (let g = 0; g < v.length; g += 16) for (let k = 4; k < 16; k++) assert.equal(v[g + k], v[g + (k % 4)]);
    for (let c = 0; c < 4; c++) { const cajas = new Array(8).fill(0); let n = 0; for (let g = c; g < v.length; g += 16, n++) cajas[v[g] >> 13]++; assert.ok(cajas.every((q) => q > n / 8 * 0.8 && q < n / 8 * 1.2), cajas.join()); }
});
test('en seco el piso y el cielo son los de siempre: lo de la lluvia se agrega aparte', () => {
    const roof = PISO.slice(PISO.indexOf('uniform vec4 lampw;') + 19, PISO.indexOf('\nuniform vec3 spread')); assert.equal(gfs(roof), PISO); assert.equal(sfs(), AZUL);
    const mojado = gfs(roof, MOJADO); assert.equal(Object.values(MOJADO).reduce((s, q) => { assert.ok(s.includes(q)); return s.replace(q, ''); }, mojado), PISO); assert.ok(sfs(TAPADO).includes(TAPADO)); assert.ok(sfs(TAPADO).length < AZUL.length);
    for (const [vs, fs] of PROGRAMS) assert.ok(!/float agua|charco|reloj/.test(vs + fs)); assert.equal(Object.values(MOJADO).join('').match(/texture/g), null, 'el piso mojado no lee más texturas');
});
for (const sport of ['rugby', 'hockey'] as const) for (const q of NIVELES) test(`${sport}, ${q}: la lluvia suma una llamada de dibujo y nada que subir en cada cuadro`, () => {
    const seco = escena(partido(sport), q), agua = escena(partido(sport, 'lluvia'), q), calma = escena(partido(sport, 'lluvia'), q, true);
    assert.equal(seco.gotas.length, 0); assert.ok(seco.src.every((s) => s !== GOTA_VS && !s.includes('charco')));
    assert.equal(agua.dibujos - seco.dibujos, TOPE.llamadas); assert.equal(agua.sube, seco.sube); assert.equal(agua.gotas.length, 1); assert.deepEqual(agua.gotas[0].a, ['TRIANGLES', tramo(q).n * 6, 'UNSIGNED_SHORT', tramo(q).desde * 12]);
    // Deja todo como estaba: sin mezcla y escribiendo la profundidad.
    const at = agua.l.indexOf(agua.gotas[0]), ultimo = (n: string) => agua.l.slice(at).find((z) => z.n === n)!.a; assert.deepEqual(ultimo('depthMask'), [true]); assert.deepEqual(ultimo('disable'), ['BLEND']);
    // Con menos movimiento quedan el cielo gris y el piso mojado, sin gotas ni su programa.
    assert.equal(calma.dibujos, seco.dibujos); assert.ok(calma.src.some((s) => s.includes('charco'))); assert.ok(!calma.src.includes(GOTA_FS));
});
test('las gotas se arman una sola vez y con el juego en pausa quedan quietas', () => {
    const p = placa(); let hechos = 0; const r = new Lluvia(p.gl, () => { hechos++; return { p: {} as WebGLProgram, u: (n) => n as unknown as WebGLUniformLocation }; }); assert.equal(p.l.length, 0, 'crearla no le pide nada a la placa');
    const t = { VP: new Float32Array(16).fill(1), ojo: [0, 13, 30], ff: [0, -0.4, -0.9], rr: [1, 0, 0], tan: 0.25, w: 960, h: 540, pelota: { x: 0, y: 1, z: 0 }, mira: [0, 0, 0], noche: false, liso: false }, reloj = () => p.l.filter((q) => q.n === 'uniform1f').at(-1)!.a[1];
    r.dibuja('media', t, 0.1); const uno = reloj(); r.dibuja('media', t, 0); assert.equal(reloj(), uno); r.dibuja('baja', t, 0.1); assert.ok((reloj() as number) > (uno as number)); assert.equal(hechos, 1); assert.equal(p.cuenta(/^bufferData$/), 2); assert.equal(p.cuenta(/^drawElements$/), 3);
});
test('con el cielo tapado hay menos sol y más luz pareja, todo más gris, y de noche siguen las torres', () => {
    const dia: Light = { L: [0, 1, 0], sun: [1.3, 1.17, 0.94], amb: [0.56, 0.63, 0.74], fog: [0.74, 0.84, 0.92], top: [0.2, 0.44, 0.78] }, copia = structuredClone(dia), g = nublado(dia, false), color = (c: number[]) => (Math.max(...c) - Math.min(...c)) / Math.max(...c);
    assert.deepEqual(dia, copia); for (let i = 0; i < 3; i++) { assert.ok(g.sun[i] < dia.sun[i] * 0.6); assert.ok(g.amb[i] > dia.amb[i]); } for (const k of ['sun', 'amb', 'fog', 'top'] as const) assert.ok(color(g[k]) < color(dia[k]) * 0.6, k);
    const n = nublado(dia, true); assert.ok(n.sun.every((v, i) => v > dia.sun[i] * 0.9)); assert.deepEqual(n.L, dia.L);
});
test('el barro crece con el partido, sin pasarse, y nadie queda limpio', () => {
    assert.equal(embarrado(0), 0); let was = 0; for (const s of [30, 120, 300, 900]) { const k = embarrado(s); assert.ok(k > was && k < 1); was = k; } assert.ok(embarrado(120) > 0.4 && embarrado(120) < 0.7);
    const r = new Lluvia({} as WebGL2RenderingContext, () => { throw new Error('no'); }); r.pasa(0); assert.equal(r.barro, 0); r.pasa(60); const k = r.barro; r.pasa(0); assert.equal(r.barro, k);
    const f = { views: [{ i: 0, slot: 4, name: 'A. Uno', vx: 3, vz: 0, anim: 'move', at: 0 }], ball: {} } as unknown as Frame, lee = (w: Wear) => { const d = new Float32Array(60); w.put(d, 0, f.views[0], true); return [d[39], d[43]]; }, corre = (...a: [number, number?]) => { const w = new Wear(); for (let t = 0; t < 120; t += 0.1) w.feed(f, 0.1, ...a); return lee(w); };
    const seco = corre(0), mojado = corre(MANCHA, 0.006); assert.deepEqual(corre(0, 0), seco); assert.ok(mojado[0] > seco[0] * 1.8 && mojado[1] > seco[1] + 0.5); assert.ok(mojado.every((v) => v <= 1));
});
