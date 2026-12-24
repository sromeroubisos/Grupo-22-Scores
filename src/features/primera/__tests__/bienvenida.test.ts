/* El cartel de la primera visita: cuándo saluda por Navidad y a qué ritmo se escribe. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cartel, letras, tiempos } from '../../../app/juegos/minijuegos/primera/cartel.ts';

const titulo = (y: number, m: number, d: number) => { const c = cartel(new Date(y, m - 1, d)); return [c.saludo, c.titulo].filter(Boolean).join(' '); };
test('saluda por Navidad hasta Reyes; después queda la bienvenida', () => {
    for (const [y, m, d] of [[2026, 12, 24], [2026, 12, 31], [2027, 1, 6]] as const) assert.equal(titulo(y, m, d), 'Feliz Navidad y bienvenido a la beta de Primera Rugby');
    for (const [y, m, d] of [[2027, 1, 7], [2027, 7, 1]] as const) assert.equal(titulo(y, m, d), 'Bienvenido a la beta de Primera Rugby');
});
test('se escribe en orden y a un ritmo que se puede leer', () => {
    const c = cartel(new Date(2026, 11, 24)), bloques = [c.saludo!, c.titulo, ...c.parrafos.map((p) => p.map(letras).join(''))], t = tiempos(bloques);
    assert.equal(t.length, bloques.join('').length); assert.ok(t.every((v, i) => !i || v > t[i - 1]));
    const minutos = t.at(-1)! / 60000, ritmo = bloques.join(' ').split(/\s/).length / minutos;
    assert.ok(ritmo > 220 && ritmo < 330, `${Math.round(ritmo)} palabras por minuto`);
});
test('el Instagram es un enlace y su punto no corta la escritura', () => {
    const link = cartel(new Date()).parrafos.flat().find((p) => typeof p !== 'string'); assert.deepEqual(link, { texto: '@salidade.22', href: 'https://www.instagram.com/salidade.22/' });
    const t = tiempos(['@salidade.22']); assert.equal(new Set(t.slice(1).map((v, i) => v - t[i])).size, 1);
});
