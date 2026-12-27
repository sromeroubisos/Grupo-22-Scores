import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LARGOS } from '../data/apellidos-largos.ts';
import { CLASICO_PLUS, clasicoDe, elegido, esClasico, rivalDe } from '../data/clasicos.ts';
import { applyEdits, CLUBS, findClub, genericSquad, reforzado, teamLevel, toMatchTeam, type Club } from '../data/model.ts';
import { lastNames, moreLasts } from '../data/names.ts';
import { derbyOf, invented, ME, newCareer, nextMatch, simulateMine, sortearNombres, type Career } from '../season/club.ts';
import { sound } from '../season/backup.ts';

const mio = (clasico?: string, gender: 'm' | 'f' = 'm'): Club => ({ ...CLUBS.rugby.find((q) => q.group === 'club')!, id: 'propio-abc', name: 'Cinco Ríos', group: 'propio', gender, clasico });
const funda = (seed: number, clasico?: string, name = 'Cinco Ríos') => newCareer({ sport: 'rugby', gender: 'm', seed, club: { ...mio(clasico), id: ME, name } });

test('el clásico elegido vale en los dos sentidos, en los dos deportes, y se ignora si no sirve', () => {
    for (const sport of ['rugby', 'hockey'] as const) {
        const vs = CLUBS[sport].find((q) => q.group === 'club')!, c: Club = { ...vs, id: 'propio-abc', group: 'propio', clasico: vs.id };
        applyEdits(sport, [], [c]);
        try {
            assert.equal(clasicoDe(sport, c.id)?.id, vs.id); assert.equal(rivalDe(sport, c).id, vs.id); assert.ok(esClasico(sport, c.id, vs.id)); assert.ok(esClasico(sport, vs.id, c.id));
            for (const bad of ['no-existe', c.id, CLUBS[sport].find((q) => q.gender !== c.gender)!.id]) assert.equal(elegido(sport, { ...c, clasico: bad }), undefined, bad);
        } finally { applyEdits(sport, []); }
    }
});
test('en Mi Club manda el clásico elegido, y sin elegir sale del historial', () => {
    const c = funda(7), n = nextMatch(c)!; assert.equal(derbyOf(c), null);
    const d = funda(7, n.rival); assert.equal(derbyOf(d), n.rival); assert.ok(sound(JSON.parse(JSON.stringify(d))));
    assert.equal(derbyOf({ ...d, you: { ...d.you, clasico: 'no-existe' } }), null);
});
test('en un clásico el rival juega con dos puntos más, sin tocar su ficha', () => {
    const c = findClub('rugby', 'ar-casi')!, t = toMatchTeam('rugby', c), was = JSON.stringify(t), up = reforzado(t, CLASICO_PLUS);
    assert.equal(JSON.stringify(t), was); assert.ok(Math.abs(teamLevel('rugby', up.players, up.tactics.formation) - teamLevel('rugby', t.players, t.tactics.formation) - CLASICO_PLUS) < 0.5);
    // Simulado, con los mismos partidos, al clásico se le gana menos.
    let a = 0, b = 0; const base = funda(3), n = nextMatch(base)!, vs: Career = { ...base, you: { ...base.you, clasico: n.rival } };
    const diff = (q: Career) => { const r = simulateMine(q).played.result; return r.h === ME ? r.hs - r.as : r.as - r.hs; };
    for (let i = 0; i < 400; i++) { a += diff({ ...base, rng: i * 7919 + 1 }); b += diff({ ...vs, rng: i * 7919 + 1 }); }
    assert.ok(b < a, `${a} ${b}`);
});
test('hay cientos de apellidos en los idiomas grandes, sin repetidos ni raros', () => {
    for (const k of ['ARG', 'URU', 'CHI', 'ESP', 'ITA', 'ENG', 'FRA', 'BRA', 'USA', 'AUS', 'NZL']) assert.ok(moreLasts(k, 'm').length >= 400, `${k} ${moreLasts(k, 'm').length}`);
    for (const [k, l] of LARGOS) for (const g of ['f', 'm'] as const) { const q = moreLasts(k, g); assert.equal(new Set(q).size, q.length, k); for (const x of lastNames(k, g)) assert.ok(q.includes(x)); assert.ok(l.every((x) => /^[\p{L}' ]{2,18}$/u.test(x)), k); }
});
test('dos clubes nuevos casi no comparten apellidos, y en un plantel no se repiten', () => {
    const lasts = (c: Career) => c.squad.map((p) => p.last), all = [1, 2, 3, 4, 5, 6].map((s) => lasts(funda(s * 991)));
    for (const l of all) assert.equal(new Set(l).size, l.length);
    for (let i = 1; i < all.length; i++) { const same = all[i].filter((q) => all[0].includes(q)).length; assert.ok(same <= 6, `${same}`); }
    const g = [1, 2].map((s) => genericSquad('rugby', `x${s}`, 45, 'm', 'xv').map((p) => p.last)); for (const l of g) assert.equal(new Set(l).size, 30);
    assert.ok(g[0].filter((q) => g[1].includes(q)).length <= 6);
});
test('sortear otros nombres cambia solo el nombre de los inventados', () => {
    const c = funda(11); c.squad[0] = { ...c.squad[0], first: 'Juan', last: 'Mío', aka: ['A', 'B'] }; c.squad[1] = { ...c.squad[1], club: 'ar-casi' };
    const d = sortearNombres(c, 99), bare = (q: Career) => q.squad.map(({ first: _f, last: _l, ...p }) => { void _f; void _l; return p; });
    assert.equal(invented(c).length, c.squad.length - 2); assert.deepEqual(bare(d), bare(c)); assert.deepEqual(d.files, c.files);
    d.squad.forEach((p, i) => (i < 2 ? assert.equal(p.last, c.squad[i].last) : assert.notEqual(p.last, c.squad[i].last))); assert.equal(new Set(d.squad.map((p) => p.last)).size, d.squad.length);
    assert.deepEqual(sortearNombres(c, 99), d);
});
