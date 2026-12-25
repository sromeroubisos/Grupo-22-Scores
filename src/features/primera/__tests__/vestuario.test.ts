import assert from 'node:assert/strict';
import { test } from 'node:test';
import { awayKit, bestShirt, CLUBS, dress, findClub, shirtsOf, thirdFor, type Kit } from '../data/model.ts';

const far = (x: string, y: string) => { const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), a = p(x), b = p(y); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); };

test('todos los clubes tienen una suplente que no se confunde con la titular', () => {
    for (const sport of ['rugby', 'hockey'] as const) for (const c of CLUBS[sport]) if (!c.kit.alt) assert.ok(far(c.kit.a, dress(c.kit, 'suplente').a) > 0.28, c.id);
});

test('la alternativa es opcional, distinta de las otras dos y conserva el escudo', () => {
    const kit: Kit = { ...findClub('rugby', 'club-stade-toulousain')!.kit, badge: { shape: 'redondo', field: 'liso', symbol: 'nada', top: 'nada', tone: 'camiseta' } as unknown as Kit['badge'] };
    assert.deepEqual(shirtsOf(kit), ['titular', 'suplente']);
    const full = { ...kit, third: thirdFor(kit) }; assert.equal(shirtsOf(full).length, 3);
    for (const q of ['titular', 'suplente'] as const) assert.ok(far(full.third.a, dress(full, q).a) > 0.28, q);
    for (const q of shirtsOf(full)) assert.equal(dress(full, q).badge, kit.badge);
});

test('arranca con una que no se confunde con el rival, y si te ponés otra se cambia el rival', () => {
    const red: Kit = { a: '#c01020', b: '#ffffff', shorts: '#ffffff', pattern: 'liso' }, other: Kit = { a: '#d01828', b: '#101010', shorts: '#101010', pattern: 'liso' };
    assert.equal(bestShirt(red, other), 'suplente');
    assert.equal(bestShirt(red, { ...other, a: '#101010' }), 'titular');
    assert.ok(far(red.a, awayKit(red, other).a) > 0.28);
});
