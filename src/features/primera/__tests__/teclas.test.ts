/* Las teclas que cambia la persona: ninguna acción se queda sin la suya y la ayuda dice siempre la que vale. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { ACCIONES, cambiar, conTeclas, limpio, mapaDe, rotuloDe, sirve, teclaDe, type Cambios } from '../../../app/juegos/minijuegos/primera/teclas.ts';

test('de fábrica quedan las de siempre, con sus segundas teclas', () => {
    const era: Record<string, string> = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', KeyJ: 'a', KeyZ: 'a', KeyK: 'b', KeyX: 'b', KeyL: 'c', KeyC: 'c', KeyI: 'x2', KeyO: 'x3', ShiftLeft: 'run', ShiftRight: 'run', Space: 'run', KeyQ: 'pl', KeyE: 'pr', KeyV: 'cam' };
    assert.deepEqual(mapaDe('rugby', {}), era);
    assert.equal(mapaDe('hockey', {}).KeyG, 'arq'); assert.equal(conTeclas('Mantené Q o E', 'rugby', {}), 'Mantené Q o E');
});
test('si la tecla era de otra acción, se cambian entre ellas', () => {
    const { cambios, otra } = cambiar('rugby', {}, 'b', ['KeyW', 'W']); assert.equal(otra, 'u');
    const m = mapaDe('rugby', cambios); assert.equal(m.KeyW, 'b'); assert.equal(m.KeyK, 'u'); assert.equal(m.ArrowUp, 'u');
    assert.deepEqual(cambiar('rugby', cambios, 'b', ['KeyK', 'K']).cambios, {}, 'volver atrás deja todo de fábrica');
});
test('después de muchos cambios, cada acción sigue con una tecla propia', () => {
    const pool = ['KeyW', 'KeyA', 'Space', 'ArrowUp', 'KeyJ', 'Numpad4', 'KeyP', 'Semicolon', 'ShiftLeft', 'KeyZ'];
    for (const sport of ['rugby', 'hockey'] as const) {
        let q: Cambios = {}; const l = ACCIONES[sport];
        for (let i = 0; i < 400; i++) { q = cambiar(sport, q, l[(i * 7) % l.length][0], [pool[(i * 3 + (i >> 3)) % pool.length], 'x']).cambios; const m = mapaDe(sport, q); for (const [a] of l) assert.equal(m[teclaDe(q, a)[0]], a); }
        assert.deepEqual(limpio(JSON.parse(JSON.stringify(q)), sport), q);
    }
});
test('la ayuda habla con las teclas elegidas', () => {
    let q = cambiar('rugby', {}, 'pl', ['KeyN', 'N']).cambios; assert.equal(conTeclas('Mantené Q o E', 'rugby', q), 'Mantené N o E');
    q = cambiar('rugby', q, 'run', ['Space', 'Espacio']).cambios; assert.equal(conTeclas('Shift o espacio', 'rugby', q), 'Espacio');
    assert.equal(conTeclas('Un toque de K', 'rugby', cambiar('rugby', {}, 'b', ['KeyL', 'L']).cambios), 'Un toque de L');
    let f: Cambios = {}; for (const [a, c, r] of [['u', 'ArrowUp', '↑'], ['d', 'ArrowDown', '↓'], ['l', 'ArrowLeft', '←'], ['r', 'ArrowRight', '→']] as const) f = cambiar('rugby', f, a, [c, r]).cambios;
    assert.equal(conTeclas('WASD o flechas', 'rugby', f), 'Flechas');
});
test('las del navegador no se pueden elegir y el rótulo es el del teclado de la persona', () => {
    for (const c of ['Escape', 'Tab', 'ControlLeft', 'AltLeft', 'MetaLeft', 'F5', 'CapsLock', '']) assert.ok(!sirve(c), c);
    assert.equal(rotuloDe('Semicolon', 'ñ'), 'Ñ'); assert.equal(rotuloDe('KeyQ', 'a'), 'A'); assert.equal(rotuloDe('Numpad4', '4'), 'Num 4'); assert.equal(rotuloDe('Space', ' '), 'Espacio');
});
test('lo guardado que no se entiende vuelve a las de fábrica', () => {
    assert.deepEqual(limpio({ b: ['KeyW', 'W'] }, 'rugby'), {}); assert.deepEqual(limpio({ b: 'KeyW', zz: ['KeyM', 'M'], a: ['F5', 'F5'] }, 'rugby'), {}); assert.deepEqual(limpio(null, 'rugby'), {});
});
