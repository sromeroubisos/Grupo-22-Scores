import test from 'node:test';
import assert from 'node:assert/strict';
import { CLUBS, conLogo, findClub, nombreDelJuego, ponerNombres } from '../data/model.ts';
import { imagenesZip } from '../data/pack.ts';
import { reconocedor } from '../data/reconocer.ts';

const de = reconocedor([
    { id: 'ar-los-ceibos', name: 'Tigre Verde', otros: ['Los Ceibos Rugby Club'] }, { id: 'ar-los-ceibos-f', name: 'Tigre Verde' },
    { id: 'fr-molino', name: 'Lyon Rojo', otros: ['Molino'] }, { id: 'ar-molino', name: 'Salta Azul', otros: ['El Molino'] }, { id: 'ar-nandu', name: 'Ñandú B', otros: ['Ñandú B'] },
]);
test('reconoce el archivo por el nombre puesto, el de antes o el id', () => {
    for (const f of ['Tigre Verde.png', 'logos/tigre_verde.JPG', 'Los Ceibos.webp', 'escudo-los-ceibos-500x500.png', 'Los Ceibos Rugby Club (1).png', 'ar-los-ceibos.png']) assert.deepEqual(de(f), ['ar-los-ceibos', 'ar-los-ceibos-f'], f);
    assert.deepEqual(de('ñandu b.png'), ['ar-nandu']);
});
test('no adivina: el que puede ser de dos, o de ninguno, queda para elegir', () => {
    for (const f of ['molino.png', 'IMG_2031.jpg', 'logo.png', '.png', '']) assert.equal(de(f), null, f);
    assert.deepEqual(de('el molino.png'), ['ar-molino']);
});
test('dos clubes que se llaman igual en países distintos no comparten logo', () => {
    const f = reconocedor([{ id: 'ar-nogal', name: 'Nogal', pais: 'ARG' }, { id: 'af-nogal', name: 'Nogal', pais: 'ARG' }, { id: 'cl-nogal', name: 'Nogal', pais: 'CHI' }, { id: 'ar-pino', name: 'Pino', pais: 'ARG' }, { id: 'af-pino', name: 'Pino', pais: 'ARG' }]);
    assert.equal(f('nogal.png'), null); assert.deepEqual(f('cl-nogal.png'), ['cl-nogal']); assert.deepEqual(f('pino.png'), ['ar-pino', 'af-pino']);
});
test('cada club del juego se reconoce por el nombre que muestra', () => {
    for (const sport of ['rugby', 'hockey'] as const) {
        const l = CLUBS[sport].filter((c) => c.group !== 'sel'), f = reconocedor(l), mal = l.filter((c) => { const r = f(`${c.name}.png`); return r && !r.includes(c.id); });
        assert.deepEqual(mal.map((c) => c.name), []); const si = l.filter((c) => f(`${c.name}.png`)).length; assert.ok(si > l.length * 0.98, `${sport}: ${si} de ${l.length}`);
    }
});
test('lo que no es un zip no rompe nada', async () => { for (const b of [new Blob([]), new Blob(['hola'])]) assert.equal((await imagenesZip(b)).ok, false); });
test('con un complemento puesto, una imagen con el nombre del juego sigue encontrando a su club', () => {
    const antes = findClub('rugby', 'ar-casi')!.name; ponerNombres('rugby', { 'ar-casi': ['Otro Nombre', 'OTR'] });
    try { assert.equal(findClub('rugby', 'ar-casi')!.name, 'Otro Nombre'); assert.equal(nombreDelJuego('rugby', 'ar-casi'), antes); const f = reconocedor(conLogo('rugby').map((c) => ({ id: c.id, name: c.name, otros: [nombreDelJuego('rugby', c.id) ?? c.name] }))); assert.ok(f(`${antes}.png`)?.includes('ar-casi')); assert.ok(f('otro nombre.png')?.includes('ar-casi')); } finally { ponerNombres('rugby'); }
});
