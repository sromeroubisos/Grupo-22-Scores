import assert from 'node:assert/strict';
import { test } from 'node:test';
import { REAL_KITS } from '../data/kits.ts';
import { leagueById } from '../data/leagues.ts';
import { awayKit, CLUBS, findClub, PATTERNS, type Kit } from '../data/model.ts';
import { SRA_KITS } from '../data/sra2027.ts';
import { dressOf } from '../render/figure.ts';

const LEAGUES = ['super-rugby', 'prem', 'en-challenger-union', 'top14', 'prod2', 'urc', 'us-mlr', 'jpn-d1', 'jpn-d2', 'currie-premier', 'za-curry-ascenso'];

test('todos los clubes de las ligas importantes llevan su camiseta de verdad', () => {
    for (const id of LEAGUES) { const l = leagueById('rugby', id); assert.ok(l, id); for (const c of l.clubs) assert.ok(REAL_KITS[c], `${id}: ${c}`); }
    for (const [id, k] of Object.entries(REAL_KITS)) { assert.deepEqual(findClub('rugby', id)?.kit, k, id); assert.ok(!SRA_KITS[id], id); }
});

test('colores y dibujos válidos, y cada dibujo tiene su lugar en la cancha', () => {
    for (const [id, k] of Object.entries(REAL_KITS)) {
        for (const v of [k.a, k.b, k.shorts, k.c, k.d, k.collar, k.cuff, k.side, k.sock]) assert.ok(v === undefined || /^#[0-9a-f]{6}$/.test(v), `${id} ${v}`);
        assert.ok(PATTERNS.some((p) => p.id === k.pattern), id); assert.notEqual(k.a, k.b, id);
    }
    // El dibujo se pinta por su número: el orden de la lista no se puede mover.
    assert.deepEqual(PATTERNS.map((p) => dressOf({ a: '#ffffff', b: '#000000', shorts: '#000000', pattern: p.id }).mat), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]);
    assert.deepEqual(PATTERNS.slice(-8).map((p) => p.id), ['cuartos', 'finos', 'pecho', 'canesu', 'mangas', 'degrade', 'tres', 'tresb']);
});

test('dos clubes de una misma liga no se confunden en la cancha', () => {
    const far = (a: string, b: string) => { const p = (x: string) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16) / 255), q = p(a), r = p(b); return Math.hypot(q[0] - r[0], q[1] - r[1], q[2] - r[2]); };
    for (const id of LEAGUES) { const cs = leagueById('rugby', id)!.clubs.map((c) => [c, findClub('rugby', c)!.kit] as [string, Kit]); for (const [x, k] of cs) for (const [y, q] of cs) if (x !== y) assert.ok(far(k.a, awayKit(k, q).a) > 0.25, `${x} - ${y}`); }
});
test('algunos clubes a rayas llevan tres colores, y el escudo no se entera', () => {
    const rayas = CLUBS.rugby.filter((c) => c.kit.pattern === 'aros' || c.kit.pattern === 'bastones'), tri = rayas.filter((c) => c.kit.c);
    assert.ok(tri.length >= 10 && tri.length < rayas.length / 3, String(tri.length));
    for (const { kit, id } of tri) { assert.equal(new Set([kit.a, kit.b, kit.c]).size, 3, id); assert.equal(dressOf(kit).mat, 13, id); }
    assert.equal(dressOf({ a: '#c8102e', b: '#1f4fa0', shorts: '#ffffff', pattern: 'tresb' }).c.join(), '1,1,1');
});
