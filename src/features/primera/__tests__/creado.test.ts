import assert from 'node:assert/strict';
import { test } from 'node:test';
import { armarBase, leerBase } from '../data/base.ts';
import { conHabilidad, conValoracion, creados, enPuesto, esCreado, nuevoJugador, perfil, ponerJugador, sacarJugador, TOPE } from '../data/creado.ts';
import { applyEdits, clubTactics, defaultTactics, findClub, genericSquad, ovr, POSITIONS, slotsOf, STARTERS, toMatchTeam, type Club } from '../data/model.ts';

const NADA = { edits: [], teams: [] as Club[] }, casi = () => findClub('rugby', 'ar-casi')!;
const mio = (): Club => ({ id: 'propio-aa', name: 'Mío', short: 'MIO', kit: { a: '#112233', b: '#ffffff', shorts: '#000000', pattern: 'liso' }, level: 50, gender: 'm', group: 'propio', land: 'ARG', tactics: defaultTactics('rugby'), squad: genericSquad('rugby', 'propio-aa', 50, 'm', 'xv') });
const listo = (club: Club, pos: 'AP' | 'WI' | 'PI', n = 1) => ({ ...nuevoJugador('rugby', club, pos, n), first: 'Tomi', last: 'Prueba' });

test('la ficha llega a la valoración que se pide, en cualquier puesto', () => {
    for (const sport of ['rugby', 'hockey'] as const) for (const pos of POSITIONS[sport]) for (const v of [20, 45, 60, 83, 95]) assert.equal(ovr({ sk: perfil(pos, v), pos } as never), v, `${pos} ${v}`);
    const p = conHabilidad(listo(casi(), 'AP'), 'pie', 99); assert.equal(p.sk.pie, 99);
    assert.equal(ovr(conValoracion(p, 70)), 70); const w = enPuesto(p, 'WI'); assert.equal(ovr(w), ovr(p)); assert.ok(w.pot >= ovr(w));
});

test('entra de titular en su puesto y el que estaba pasa al banco', () => {
    const p = listo(casi(), 'AP'), was = toMatchTeam('rugby', casi()).players, q = ponerJugador('rugby', NADA, casi(), p)!, c = q.edits[0], slots = slotsOf('rugby', clubTactics('rugby', c).formation);
    const at = c.squad!.findIndex((x) => x.id === p.id); assert.ok(at >= 0 && at < STARTERS.rugby); assert.equal(slots[at].pos, 'AP');
    assert.equal(c.squad!.length, was.length + 1); assert.deepEqual(new Set(c.squad!.filter((x) => !esCreado(x)).map((x) => x.id)), new Set(was.map((x) => x.id)));
    assert.equal(creados(q).length, 1);
    applyEdits('rugby', q.edits, []); assert.ok(toMatchTeam('rugby', findClub('rugby', 'ar-casi')!).players.some((x) => x.id === p.id), 'juega el partido'); applyEdits('rugby', [], []);
});

test('al sacarlo, el club del juego queda como venía', () => {
    const q = ponerJugador('rugby', NADA, casi(), listo(casi(), 'PI'))!, two = ponerJugador('rugby', q, q.edits[0], listo(casi(), 'WI', 2))!;
    assert.equal(creados(two).length, 2); assert.deepEqual(sacarJugador('rugby', two, listo(casi(), 'WI', 2).id).edits[0].squad, q.edits[0].squad);
    assert.deepEqual(sacarJugador('rugby', q, listo(casi(), 'PI').id), NADA);
});

test('se lo puede retocar, cambiar de puesto y pasar de club sin que quede repetido', () => {
    const own = { edits: [], teams: [mio()] }, p = listo(casi(), 'AP'), a = ponerJugador('rugby', own, casi(), p)!;
    const b = ponerJugador('rugby', a, casi(), { ...p, last: 'Otro' })!; assert.equal(creados(b).length, 1); assert.equal(creados(b)[0].p.last, 'Otro');
    const c = ponerJugador('rugby', b, b.edits[0], enPuesto(p, 'WI'))!; assert.equal(creados(c).length, 1); assert.equal(creados(c)[0].p.pos, 'WI');
    const d = ponerJugador('rugby', c, own.teams[0], enPuesto(p, 'PI'))!; assert.equal(d.edits.length, 0); assert.equal(creados(d)[0].club.id, 'propio-aa'); assert.equal(d.teams[0].squad!.length, 31);
    assert.equal(sacarJugador('rugby', d, p.id).teams[0].squad!.length, 30);
});

test('un plantel lleno no recibe a otro', () => {
    let q: Parameters<typeof creados>[0] = { edits: [], teams: [mio()] };
    for (let n = 1; q.teams[0].squad!.length < TOPE; n++) q = ponerJugador('rugby', q, q.teams[0], listo(mio(), 'AP', n))!;
    assert.equal(ponerJugador('rugby', q, q.teams[0], listo(mio(), 'AP', 99)), null);
});

test('uno de otro país viaja en una base de datos', () => {
    const q = ponerJugador('rugby', NADA, casi(), { ...listo(casi(), 'AP'), from: 'NZL' })!; assert.equal(creados(q)[0].p.from, 'NZL');
    assert.equal(creados(ponerJugador('rugby', NADA, casi(), { ...listo(casi(), 'AP'), from: 'ARG' })!)[0].p.from, undefined);
    const r = leerBase(armarBase('rugby', 'Prueba', { ...q, divisions: [] })); assert.ok(r.ok); assert.equal(creados(r.base)[0].p.last, 'Prueba');
});
