import assert from 'node:assert/strict';
import { test } from 'node:test';
import { VINTAGE } from '../data/vintage.ts';
import { ERAS } from '../data/eras.ts';
import { fate, firstTables, leagueBracket, leagueRounds, newLeague, nextGame, playGame, problem, restarts, sideBrackets, type League, type LeagueFormat } from '../season/custom.ts';
import { evened, zoneRounds } from '../season/formato.ts';
import { fitConf } from '../season/real.ts';
import { formOf, shapeFrom, type Form } from '../season/forma.ts';

const edit = (v: (typeof VINTAGE)[number], p: object) => shapeFrom(v.sport, { ...formOf(v.sport, v), ...p }, v.teams, () => 50, v.shape, v.shape.zones, v);

test('tocar las reglas de un torneo vintage no le cambia los cruces ni las zonas', () => {
    for (const v of VINTAGE) {
        const o = edit(v, v.sport === 'rugby' ? { tryPts: v.shape.tryPts === 4 ? 5 : 4 } : { rule: v.shape.pts ? 'hoy' : '21' }), q = o.shape!;
        assert.deepEqual([q.keys, q.zones, q.cross, q.pass, q.wild, q.names, q.third, q.cups, o.playoff, o.legs], [v.shape.keys, v.shape.zones, v.shape.cross, v.shape.pass, v.shape.wild, v.shape.names, v.shape.third, v.shape.cups, v.playoff, v.legs], v.id);
        assert.equal(problem({ name: v.name, teams: v.teams, legs: o.legs, playoff: o.playoff, shape: q }), null, v.id);
    }
});
test('elegir otros playoffs en un formato con repechaje arma un cuadro que se puede jugar', () => {
    const v = VINTAGE.find((q) => q.id === 'rwc-1999')!; assert.equal(formOf('rugby', v).own, true);
    for (const playoff of [2, 4, 8] as const) { const o = edit(v, { playoff }); assert.equal(o.playoff, playoff); assert.equal(problem({ name: 'x', teams: v.teams, legs: o.legs, playoff, shape: o.shape }), null); }
});

const whole = (l: League) => { let q = l; for (let i = 0; i < 1500 && nextGame(q); i++) q = playGame(q, []); return q; };
const start = (v: { sport: 'rugby' | 'hockey'; gender: 'm' | 'f' }, teams: string[], o: Pick<LeagueFormat, 'legs' | 'playoff' | 'shape'>, humans = [teams[0]]) => newLeague({ id: 'x', name: 'x', sport: v.sport, gender: v.gender, teams, humans, legs: o.legs, playoff: o.playoff, shape: o.shape, difficulty: 'normal', seconds: 240 }, 5);
/** Todo lo que el editor deja guardar se puede jugar hasta el final, y todos los equipos juegan. */
const plays = (v: { sport: 'rugby' | 'hockey'; gender: 'm' | 'f' }, teams: string[], o: Pick<LeagueFormat, 'legs' | 'playoff' | 'shape'>, name: string) => {
    if (problem({ name, teams, legs: o.legs, playoff: o.playoff, shape: o.shape })) return false;
    const l = whole(start(v, teams, o)); assert.ok(l.champion, `${name}: sin campeón`);
    const on = new Set([...l.results, ...l.ko.flatMap((k) => k.results)].flatMap((r) => [r.h, r.a])); assert.equal(on.size, teams.length, `${name}: ${teams.length - on.size} no jugaron`); return true;
};
test('cualquier cambio que el editor deja guardar en un torneo vintage se juega hasta el final', () => {
    let ok = 0;
    for (const v of VINTAGE) {
        const f = formOf(v.sport, v), other = [...new Set(VINTAGE.flatMap((q) => (q.sport === v.sport && q.gender === v.gender ? q.teams : [])))].filter((id) => !v.teams.includes(id));
        for (const zones of [1, 2, 3, 4, 5, 6]) if (zones !== f.zones && v.teams.length / zones >= 3) { const p = { ...f, zones, cross: f.cross < 0 ? -1 : f.cross, own: false, playoff: f.playoff || 4 } as Form; ok += Number(plays(v, v.teams, shapeFrom(v.sport, p, v.teams, () => 50, v.shape, undefined, v), `${v.id} zonas ${zones}`)); }
        for (const playoff of [2, 4, 6, 8] as const) ok += Number(plays(v, v.teams, edit(v, { playoff }), `${v.id} playoffs ${playoff}`));
        for (const next of [0, 1, 2]) for (const playoff of [0, 4] as const) ok += Number(plays(v, v.teams, edit(v, { next, playoff }), `${v.id} segunda fase ${next}, playoffs ${playoff}`));
        for (const teams of [v.teams.slice(1), v.teams.slice(0, -1), [...v.teams, ...other.slice(0, 1)], [...v.teams, ...other.slice(0, Math.max(0, 16 - v.teams.length))]]) if (teams.length > 3) ok += Number(plays(v, teams, shapeFrom(v.sport, f, teams, () => 50, v.shape, undefined, v), `${v.id} con ${teams.length}`));
    }
    assert.ok(ok > 250, `${ok} formatos`);
});
test('la segunda fase elegida con las flechas vuelve igual, y juega quien corresponde', () => {
    const f: Form = { legs: 1, zones: 4, cross: 0, playoff: 4, third: false, cups: 0, rule: 'hoy', tryPts: 5, seven: false }, v = VINTAGE.find((q) => q.id === 'int-2003')!;
    for (const [next, zones] of [[1, 1], [1, 2], [1, 4], [2, 4]]) {
        const o = shapeFrom('rugby', { ...f, next, zones }, v.teams, () => 50); assert.equal(formOf('rugby', { ...o, teams: v.teams }).next, next); assert.ok(plays(v, v.teams, o, `${next} con ${zones}`));
        const l = whole(start(v, v.teams, o)), T = firstTables(l), half = T.flatMap((t) => t.slice(0, Math.ceil(t.length / 2)).map((r) => r.id)); assert.deepEqual(new Set(l.ko.flatMap((k) => k.pairs.flat()).filter((id) => !half.includes(id))).size, 0);
        assert.equal(l.second!.flatMap((z) => z.ids).length, next === 1 ? 16 : 8); assert.match(nextGame(start(v, v.teams, o))!.label, /^Primera fase · Fecha 1 de /);
    }
});
test('una liga que se juega solo entre zonas respeta cuántos pasan', () => {
    const v = VINTAGE.find((q) => q.id === 'rwc-1999')!;
    for (const n of [6, 8, 10, 12]) for (const playoff of [2, 4] as const) { const teams = v.teams.slice(0, n), o = shapeFrom('rugby', { legs: 0, zones: 2, cross: n / 2, playoff, third: false, cups: 0, rule: 'hoy', tryPts: 5, seven: false }, teams, () => 50); assert.ok(plays(v, teams, o, `${n} equipos`)); assert.equal(whole(start(v, teams, o)).ko[0].pairs.length, playoff / 2); }
});
test('cambiar solo a quién manejás no borra lo jugado', () => {
    for (const v of VINTAGE) { let l = start(v, v.teams, v); for (let i = 0; i < 3; i++) l = playGame(l, []); const o = { teams: l.teams, humans: [v.teams[1]], ...shapeFrom(v.sport, formOf(v.sport, l), l.teams, () => 50, l.shape, l.shape?.zones, l) }; assert.equal(restarts(l, o), false, v.id); }
});
test('el que espera en la ronda siguiente sigue en carrera', () => {
    const v = VINTAGE.find((q) => q.id === 'super-2011')!; let l = start(v, v.teams, v); while (!l.ko.length) l = playGame(l, []);
    const first = l.ko[0].pairs.flat(), wait = v.teams.filter((id) => !first.includes(id) && fate(l, id) === null); assert.equal(wait.length, 2);
    const end = whole(l); for (const id of v.teams) assert.ok(fate(end, id), id);
});
test('las conferencias desparejas juegan casi la misma cantidad, y ninguna queda con un club solo', () => {
    for (const e of Object.values(ERAS).flat()) if (e.conf) { const pj = new Map<string, number>(); for (const g of zoneRounds(e.conf.of, e.laps, e.conf.cross, evened(e.conf.of, e.laps, e.conf.cross)).flat()) for (const id of g) pj.set(id, (pj.get(id) ?? 0) + 1); assert.ok(Math.max(...pj.values()) - Math.min(...pj.values()) <= 2, e.id); }
    const q = { names: ['A', 'B', 'C', 'D'], of: [['a', 'b', 'c', 'd'], ['e', 'f', 'g', 'h'], ['i', 'j', 'k'], ['l', 'm', 'n']], cross: 0 };
    assert.deepEqual(fitConf(q, ['a', ...q.of.slice(1).flat()]).of.map((z) => z.length), [2, 3, 3, 3]);
    const few = fitConf(q, ['a', 'e', 'i', 'l', 'b']); assert.equal(few.of.length, 2); assert.equal(few.names.length, 2); assert.equal(few.of.flat().length, 5);
});
test('no dice que terminaste si te queda el tercer puesto o una copa', () => {
    for (const v of VINTAGE) for (const me of v.teams.slice(0, 6)) {
        let l = start(v, v.teams, v, [me]), said: string | null = null;
        for (let i = 0; i < 400; i++) { const g = nextGame(l); if (!g) break; if (g.h === me || g.a === me) assert.equal(said, null, `${v.id}: ${me} ${said} y después juega ${g.label}`); l = playGame(l, []); if (l.results.length >= leagueRounds(l).flat().length) said = fate(l, me); }
    }
});
test('el tercer puesto se juega el día de la final y las copas de los que pierden, después de esa ronda', () => {
    const v = VINTAGE.find((q) => q.id === 'rwc-1999')!, l = whole(start(v, v.teams, v)), third = sideBrackets(l).find((b) => b.name === 'Tercer puesto')!; assert.equal(third.stages[0].day, leagueBracket(l).length);
});
test('sacar equipos baja los playoffs en vez de trabar el formato', () => {
    const f: Form = { legs: 1, zones: 1, cross: 0, playoff: 8, third: false, cups: 1, rule: 'hoy', tryPts: 5, seven: false }, ids = VINTAGE[0].teams.concat(['a', 'b', 'c', 'd', 'e', 'f', 'g']);
    assert.deepEqual([8, 7, 5, 4, 3].map((n) => shapeFrom('rugby', f, ids.slice(0, n), () => 50).playoff), [8, 6, 4, 4, 2]);
});
