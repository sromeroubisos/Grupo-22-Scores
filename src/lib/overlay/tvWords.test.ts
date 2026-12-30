import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readTvLang, tvWord } from './tvWords.ts';

test('los textos fijos salen en inglés y lo escrito a mano queda igual', () => {
  assert.equal(tvWord('en', 'TARJETA AMARILLA'), 'YELLOW CARD');
  assert.equal(tvWord('en', 'Penal y amarilla'), 'Penal y amarilla');
  assert.equal(tvWord('en', 'SÁB 12/04'), 'SAT 12/04');
  assert.equal(tvWord('es', 'Posiciones'), 'Posiciones');
});

test('la cuenta del jugador también se traduce', () => {
  assert.equal(tvWord('en', '2.º try en el partido'), '2nd try of the match');
  assert.equal(tvWord('en', '11.ª conversión en el partido'), '11th conversion of the match');
  assert.equal(tvWord('en', '4.º penal en el partido'), '4th penalty of the match');
  assert.equal(tvWord('en', '2º'), '2nd');
  assert.equal(tvWord('es', '2º'), '2º');
});

test('un idioma desconocido cae al español', () => {
  assert.equal(readTvLang('pt'), 'es');
  assert.equal(readTvLang('en'), 'en');
});
