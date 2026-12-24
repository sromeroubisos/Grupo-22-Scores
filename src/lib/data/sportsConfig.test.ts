import test from 'node:test';
import assert from 'node:assert/strict';

import type { Sport } from '@/lib/types';
import { SPORTS } from './sports.ts';
import { defaultSports, mergeSportsConfig, selectableSports } from './sportsConfig.ts';

const sport = (id: string, extra: Partial<Sport> = {}): Sport => ({
    id: id as Sport['id'],
    name: id,
    nameEs: id,
    icon: '',
    isActive: true,
    priority: 1,
    ...extra,
});
const ids = (sports: Sport[]) => sports.map((s) => s.id);

const catalogo = [
    sport('rugby', { priority: 1 }),
    sport('football', { priority: 2 }),
    sport('cricket', { priority: 3 }),
    sport('motorsport', { priority: 4, isActive: false }),
    sport('rugby-union', { priority: 5, groupKey: 'rugby' }),
];

test('la fila que la base no devuelve es un deporte oculto', () => {
    // Lo que ve un visitante: RLS filtra las filas con is_visible = false.
    const merged = mergeSportsConfig(catalogo, [
        { id: 'rugby', is_visible: true, display_order: 1 },
        { id: 'motorsport', is_visible: true, display_order: 2 },
    ]);
    assert.deepEqual(ids(selectableSports(merged)), ['rugby', 'motorsport']);
});

test('visitante y administrador ven la misma lista', () => {
    const visibles = [
        { id: 'football', is_visible: true, display_order: 1 },
        { id: 'rugby', is_visible: true, display_order: 2 },
    ];
    const visitante = mergeSportsConfig(catalogo, visibles);
    const admin = mergeSportsConfig(catalogo, [
        ...visibles,
        { id: 'cricket', is_visible: false, display_order: 3 },
        { id: 'motorsport', is_visible: false, display_order: 4 },
    ]);
    assert.deepEqual(ids(selectableSports(visitante)), ['football', 'rugby']);
    assert.deepEqual(ids(selectableSports(admin)), ids(selectableSports(visitante)));
});

test('sin respuesta o con todo oculto quedan los estáticos', () => {
    const estaticos = ids(selectableSports(defaultSports(catalogo)));
    assert.deepEqual(estaticos, ['rugby', 'football', 'cricket']);
    assert.deepEqual(ids(selectableSports(mergeSportsConfig(catalogo, []))), estaticos);
    assert.deepEqual(ids(selectableSports(mergeSportsConfig(catalogo, null))), estaticos);
    assert.deepEqual(
        ids(selectableSports(mergeSportsConfig(catalogo, [{ id: 'rugby', is_visible: false, display_order: 1 }]))),
        estaticos,
    );
});

test('el catálogo real arranca con los ocho deportes de la plataforma, en orden', () => {
    assert.deepEqual(ids(selectableSports(defaultSports(Object.values(SPORTS)))), [
        'rugby', 'football', 'basketball', 'field-hockey', 'american-football', 'handball', 'motorsport', 'tennis',
    ]);
});
