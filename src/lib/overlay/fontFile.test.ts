import test from 'node:test';
import assert from 'node:assert/strict';

import { fontDisplayName, sniffFontFormat } from './fontFile.ts';
import { parseCustomFont } from '../../app/overlay/_lib/fonts.ts';

const bytes = (...values: Array<number | string>) => Uint8Array.from(values.flatMap((value) => (typeof value === 'string' ? [...value].map((c) => c.charCodeAt(0)) : [value])));

test('reconoce cada formato de fuente por sus primeros bytes', () => {
  assert.equal(sniffFontFormat(bytes('wOF2', 0, 1)), 'woff2');
  assert.equal(sniffFontFormat(bytes('wOFF', 0, 1)), 'woff');
  assert.equal(sniffFontFormat(bytes('OTTO', 0, 1)), 'otf');
  assert.equal(sniffFontFormat(bytes(0, 1, 0, 0, 0, 12)), 'ttf');
  assert.equal(sniffFontFormat(bytes('true', 0)), 'ttf');
});

test('un archivo que no es una fuente no pasa, aunque se llame .ttf', () => {
  assert.equal(sniffFontFormat(bytes(0x89, 'PNG', 13, 10)), null);
  assert.equal(sniffFontFormat(bytes('<svg')), null);
  assert.equal(sniffFontFormat(bytes(0, 1)), null);
});

test('el nombre de la fuente sale del archivo', () => {
  assert.equal(fontDisplayName('Mi_Fuente-Bold.woff2'), 'Mi Fuente Bold');
  assert.equal(fontDisplayName('.ttf'), 'Fuente propia');
});

test('la URL pública de una fuente subida la acepta el overlay al aire', () => {
  const url = 'https://abc.supabase.co/storage/v1/object/public/overlay-fonts/u1/3f2a9c.woff2';
  assert.deepEqual(parseCustomFont(`url:${url}`), { kind: 'url', url });
});
