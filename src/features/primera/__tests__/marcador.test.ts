/* El marcador: cada zona el suyo, la copa nunca igual a una liga y dorado solo en la final. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emblemOf } from '../data/emblems.ts';
import { LEAGUES } from '../data/leagues.ts';
import { esFinal, marcadorDe } from '../data/marcador.ts';

test('ninguna liga usa el marcador de las copas ni el del amistoso', () => {
    const vistas = new Set<string>();
    for (const l of LEAGUES.rugby) { const f = marcadorDe(emblemOf({ sport: 'rugby', name: l.name, zone: l.zone }), 'liga', 'Final').forma; assert.ok(f !== 'copa' && f !== 'barra', l.name); vistas.add(f); }
    assert.equal(vistas.size, 5);
});
test('las divisiones de una zona comparten la forma', () => {
    for (const zone of new Set(LEAGUES.rugby.map((l) => l.zone))) { const f = [0, 1, 2].map((tier) => marcadorDe(emblemOf({ sport: 'rugby', name: 'Primera', zone, tier }), 'liga').forma); assert.equal(new Set(f).size, 1, zone); }
});
test('el color de la liga nunca es blanco, tampoco en las divisiones de abajo', () => {
    for (const l of LEAGUES.rugby) for (const tier of [0, 1]) { const c = marcadorDe(emblemOf({ sport: 'rugby', name: l.name, zone: l.zone, tier }), 'liga').color; assert.ok([1, 3, 5].some((i) => parseInt(c.slice(i, i + 2), 16) <= 200), `${l.name} ${c}`); }
});
test('la copa va dorada solo en la final', () => {
    const e = emblemOf({ sport: 'rugby', name: 'Copa' });
    assert.equal(marcadorDe(e, 'copa', 'Copa · Final').final, true); assert.equal(marcadorDe(e, 'copa', 'Copa · Semifinal').final, false);
    for (const t of ['Cuartos de final', 'Clasificatorio final', 'Copa · Semifinal', '', undefined]) assert.equal(esFinal(t), false, t);
    assert.equal(esFinal('Final'), true); assert.equal(esFinal('Copa · Gran final'), true);
});
