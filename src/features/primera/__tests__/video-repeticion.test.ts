/* La repetición a video: desde dónde se graba, y que el escudo cargado en el dispositivo no salga nunca. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { alVideo, Repe } from '../../../app/juegos/minijuegos/primera/cinta.ts';
import { nitidez } from '../../../app/juegos/minijuegos/primera/ajuste.ts';
import { castScale } from '../render/scene.ts';
import { sinImagen } from '../data/badges.ts';
import type { Frame } from '../render/scene.ts';

const l = Array.from({ length: 900 }, (_, i) => ({ views: [], ball: { x: i, y: 0, z: 0, vx: 0, vy: 0, vz: 0, holder: -1 } }) as Frame);
test('va desde donde está la barra, y entera si queda muy poco', () => {
    const q = new Repe(l); assert.equal(q.resto.length, 900); q.lleva(600); assert.equal(q.resto[0], l[600]); assert.equal(q.resto.length, 300);
    q.lleva(899); assert.equal(q.resto.length, 900); q.lleva(850); assert.equal(q.resto.length, 900); assert.ok(alVideo(true) < alVideo(false));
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
