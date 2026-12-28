import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { adentro, CHICO, correr, corridoDe, DE_FABRICA, GRANDE, leerMano, lugarDe, tocada } from '../../../app/juegos/minijuegos/primera/mano.ts';

test('sin tocar nada, cada botón está en su lugar', () => {
    assert.deepEqual(corridoDe(DE_FABRICA, 'pases', 'b'), [0, 0, 1]); assert.equal(tocada(DE_FABRICA), false);
});
test('mover un botón vale solo para ese momento del partido', () => {
    const m = correr(DE_FABRICA, 'defensa', 'b', [-0.1, 0.05, 1.2]);
    assert.deepEqual(corridoDe(m, 'defensa', 'b'), [-0.1, 0.05, 1.2]); assert.deepEqual(corridoDe(m, 'pases', 'b'), [0, 0, 1]); assert.equal(tocada(m), true);
    assert.deepEqual(DE_FABRICA.btn, {}, 'el de fábrica no se pisa');
});
test('los pases van al mismo lugar con la pelota y en el ruck, se muevan desde donde se muevan', () => {
    for (const g of ['pases', 'mio']) { const m = correr(DE_FABRICA, g, 'pl', [-0.2, 0, 1]); assert.deepEqual(corridoDe(m, 'mio', 'pl'), [-0.2, 0, 1]); assert.deepEqual(corridoDe(m, 'pases', 'pl'), [-0.2, 0, 1]); }
});
test('el zurdo ve el espejo, y el pase a la izquierda sigue a la izquierda', () => {
    const d = correr(DE_FABRICA, 'pases', 'pr', [-0.1, 0, 1]), z = { ...d, zurdo: true };
    assert.deepEqual(corridoDe(z, 'pases', 'pl'), [-0.1, 0, 1]); assert.deepEqual(corridoDe(z, 'pases', 'pr'), [0, 0, 1]);
    assert.equal(lugarDe('b', true), 'b'); assert.equal(tocada({ ...DE_FABRICA, zurdo: true }), true);
});
test('el tamaño tiene tope de los dos lados', () => {
    assert.equal(corridoDe(correr(DE_FABRICA, 'uno', 'b', [0, 0, 9]), 'uno', 'b')[2], GRANDE); assert.equal(corridoDe(correr(DE_FABRICA, 'uno', 'b', [0, 0, 0]), 'uno', 'b')[2], CHICO);
});
test('nada queda fuera de la pantalla', () => {
    const z = { x0: 4, y0: 62, x1: 776, y1: 356 };
    for (const [x, y] of [[-50, 0], [900, 500], [300, 100], [770, 62]]) { const c = { x, y, w: 90, h: 90 }, [a, b] = adentro(c, z); assert.ok(x + a >= z.x0 && x + a + 90 <= z.x1 && y + b >= z.y0 && y + b + 90 <= z.y1, `${x},${y}`); }
    assert.deepEqual(adentro({ x: 300, y: 100, w: 90, h: 90 }, z), [0, 0]);
});
test('lo guardado que no se entiende vuelve a su lugar, y lo que se entiende va y vuelve igual', () => {
    for (const v of [undefined, null, 4, 'x', [], { btn: 3, stick: 'a' }, { btn: { pases: null } }]) assert.deepEqual(leerMano(v), DE_FABRICA);
    assert.deepEqual(leerMano({ zurdo: 1, stick: [9, NaN], btn: { pases: { b: [5, 'x', 40], c: 'no' } } }), { zurdo: false, stick: [1, 0], btn: { pases: { b: [1, 0, GRANDE] } } });
    const m = { ...correr(DE_FABRICA, 'defensa', 'a', [0.1, -0.2, 0.8]), zurdo: true }; assert.deepEqual(leerMano(JSON.parse(JSON.stringify(m))), m);
});
/* El video se arma con el navegador: acá se mira lo que se puede leer. */
const ui = (f: string) => readFileSync(new URL(`../../../app/juegos/minijuegos/primera/${f}`, import.meta.url), 'utf8');
test('el video prueba MP4 antes que WebM y no lleva escudos', () => {
    const s = ui('clip.ts'), l = /FORMATOS = \[(.*)\];/.exec(s)![1]; assert.ok(l.lastIndexOf('mp4') < l.indexOf('webm')); assert.doesNotMatch(s, /Crest|crest|<img|fetch\(/);
});
test('guardar el video no queda fijo en el partido: solo durante la repetición', () => {
    const l = ui('MatchScreen.tsx').split('\n').filter((q) => q.includes('c5.guardar')); assert.equal(l.length, 1); assert.match(l[0], /hud\.replay && conClip/);
});
