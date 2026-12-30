import test from 'node:test';
import assert from 'node:assert/strict';
import { overlayRequestErrors, overlayRequestSchema } from './overlayRequest.ts';

const good = { nombre: 'Ana Paz', email: ' Ana@Club.COM ', canal: 'Club Norte', programa: 'obs' };

test('un pedido completo pasa, con el mail en minúsculas y sin espacios', () => {
  const parsed = overlayRequestSchema.parse(good);
  assert.equal(parsed.email, 'ana@club.com');
  assert.equal(parsed.mensaje, '');
});

test('cada dato que falta trae su mensaje', () => {
  const parsed = overlayRequestSchema.safeParse({ nombre: '', email: 'ana@club', canal: ' ', programa: 'x' });
  assert.equal(parsed.success, false);
  if (!parsed.success) assert.deepEqual(Object.keys(overlayRequestErrors(parsed.error)).sort(), ['canal', 'email', 'nombre', 'programa']);
});
