/* La repetición a video: desde dónde se graba, y que el escudo cargado en el dispositivo no salga nunca. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { alVideo, Cinta, DEL_VIDEO, Repe, SOLA, VISTAS } from '../../../app/juegos/minijuegos/primera/cinta.ts';
import { nitidez } from '../../../app/juegos/minijuegos/primera/ajuste.ts';
import { castScale } from '../render/scene.ts';
import { sinImagen } from '../data/badges.ts';
import type { Frame } from '../render/scene.ts';

const l = Array.from({ length: 900 }, (_, i) => ({ views: [], ball: { x: i, y: 0, z: 0, vx: 0, vy: 0, vz: 0, holder: -1 } }) as Frame);
test('va desde donde está la barra, y entera si queda muy poco', () => {
    const q = new Repe(l); assert.equal(q.resto.length, 900); q.lleva(600); assert.equal(q.resto[0], l[600]); assert.equal(q.resto.length, 300);
    q.lleva(899); assert.equal(q.resto.length, 900); q.lleva(850); assert.equal(q.resto.length, 900); assert.ok(alVideo(true) < alVideo(false));
});
test('la que arranca sola muestra los últimos quince segundos, va más lenta al anotar y termina sola si nadie la toca', () => {
    const c = new Cinta(); for (let i = 0; i < 1300; i++) c.mete({ views: [], ball: { ...l[0].ball, x: i } } as Frame);
    // Se anotó en el cuadro 1200: quince segundos antes y uno y medio después.
    const t = c.todo(SOLA.antes + SOLA.despues, 1299 - 1200 - SOLA.despues); assert.equal(t.length, 495); assert.equal(t[t.length - 1 - SOLA.despues].ball.x, 1200); assert.ok(SOLA.antes / 30 >= 15);
    assert.equal(c.todo().length, 900); assert.equal(c.todo(50, 10)[0].ball.x, 1240);
    const clave = t.length - 1 - SOLA.despues, corre = (q: Repe) => { let s = 0; for (; !q.termino && s < 60; s += 1 / 60) q.pasa(1 / 60); return s; }, q = new Repe(t, clave), s = corre(q);
    assert.ok(q.lista && s > 17.5 && s < 20, `${s.toFixed(1)} s`);
    // Con cualquier control queda en manos de quien mira: no se cierra, y se puede volver atrás desde el final.
    const r = new Repe(t, clave); r.atras(); corre(r); assert.ok(r.termino && !r.lista); r.atras(); assert.ok(r.anda && r.t === r.fin - 90 && r.salto);
    // La cámara da toda la vuelta y no cuenta como tocarla. La de la pausa no se cierra nunca sola.
    const v = new Repe(t, clave), vio = VISTAS.map(() => { v.camara(); return v.vista; }); assert.equal(new Set(vio).size, VISTAS.length); assert.ok(VISTAS.length >= 6); assert.equal(v.vista, 'tv'); corre(v); assert.ok(v.lista);
    const p = new Repe(t); corre(p); assert.ok(p.termino && !p.lista && !p.sola);
});
test('el video lleva el escudo del juego, no la imagen cargada', () => {
    const kit = { a: '#112233', b: '#ffffff', shorts: '#112233', pattern: 'liso' as const }, badge = { shape: 'clasico', field: 'liso', symbol: 'sigla', top: 'nada', tone: 'camiseta', img: 'x1' };
    assert.equal(sinImagen('Prueba', { ...kit, badge } as never).img, undefined);
});
test('lo que se vuelve a ver no baja de nitidez, y el video llega a 1280 por 720 en cualquier pantalla', () => {
    for (const [w, h] of [[667, 320], [780, 360], [844, 390], [1280, 720], [1024, 768]]) for (const c of ['alta', 'media', 'baja'] as const) for (const q of [0.6, 1, 2]) {
        const v = nitidez('video', c, q, 1, w, h), r = nitidez('repe', c, q, 3, w, h); assert.ok(v >= q && r >= q);
        if (c !== 'baja') assert.ok(v * w >= 1279.9 && v * h >= 719.9, `${w}x${h}`); assert.ok(r <= Math.max(q, 2));
    }
    // La sombra, en un celular con la calidad media: antes iba a un tercio.
    assert.ok(castScale(1, 1000, 480) < 1.3); assert.equal(castScale(2, 2400, 1200), 2); assert.equal(castScale(1, 3000, 1500), 3); assert.equal(castScale(1, 400, 200), 1);
});
test('el video de la jugada dura quince segundos y no cambia aunque el partido siga', () => {
    const c = new Cinta(), v = (x: number) => ({ i: 1, name: 'A', x, anim: 'run', look: {} }) as never; for (let i = 0; i < 1300; i++) c.mete({ views: [v(i)], ball: { ...l[0].ball, x: i } } as Frame);
    const copia = c.copia(DEL_VIDEO), antes = copia(); assert.ok(antes.length / alVideo(false) >= 15); assert.equal(antes.at(-1)!.views[0].x, 1299);
    for (let i = 0; i < 1000; i++) c.mete({ views: [v(-5)], ball: l[0].ball } as Frame); assert.deepEqual(copia(), antes); c.borra(); assert.deepEqual(copia(), antes); assert.equal(c.van, 2300);
});
