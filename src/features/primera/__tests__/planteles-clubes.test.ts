import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RUGBY_ROWS } from '../data/clubs.generated.ts';
import { findClub, levelCargado, nameOf, ovr, rawLevel, teamLevel, toMatchTeam, toSevenTeam } from '../data/model.ts';
import { isAmateur, shownLocal } from '../data/scale.ts';
import { CLUB_SQUADS } from '../data/squads.clubs.generated.ts';
import { WORLD_SQUADS } from '../data/squads.generated.ts';
import { SRA_SQUADS } from '../data/sra2027.ts';
import { clubOfKnown, squadOf } from '../data/squads.ts';
import { newCareer } from '../season/club.ts';

const ids = Object.keys(CLUB_SQUADS), at = (id: string) => findClub('rugby', id)!;

test('los clubes con formaciones en la base salen con su gente, al nivel de siempre', () => {
    const level = new Map(RUGBY_ROWS.map((r) => { const q = r.split('|'); return [q[0], Number(q[7])]; }));
    assert.ok(ids.length >= 290);
    for (const id of ids) {
        const c = at(id), t = toMatchTeam('rugby', c), all = t.players.map((p) => `${p.first} ${p.last}`), known = new Set(Object.values(squadOf(id)!).flat().map((p) => `${p.first} ${p.last}`));
        // Tala va a la par de Newman, puesto a mano.
        const raw = id === 'ar-tala-rugby-club' ? level.get('ar-club-newman')! : level.get(id)!;
        assert.equal(levelCargado('rugby', id), raw, id); assert.equal(c.level, isAmateur('rugby', id) ? shownLocal(rawLevel('rugby', id)!) : rawLevel('rugby', id), id); assert.equal(new Set(all).size, all.length, id);
        assert.ok(Math.abs(teamLevel('rugby', t.players, 'xv') - c.level) <= 2, `${id} ${teamLevel('rugby', t.players, 'xv')} ${c.level}`);
        assert.ok(all.filter((n) => known.has(n)).length >= 13, `${id} ${all.filter((n) => known.has(n)).length}`);
        for (const p of Object.values(squadOf(id)!).flat()) assert.ok(p.last && !/[\d[\]{}|:]/.test(p.last) && p.age >= 18 && p.age <= 41, `${id} ${p.first} ${p.last} ${p.age}`);
    }
});
test('en los de la URBA de arriba nadie del plantel es inventado, y se nombra con el apellido', () => {
    const t = toMatchTeam('rugby', at('ar-casi')), known = new Set(Object.values(squadOf('ar-casi')!).flat().map((p) => `${p.first} ${p.last}`));
    for (const p of t.players) { assert.ok(known.has(`${p.first} ${p.last}`)); assert.match(nameOf(p), /^\p{L}[^.]*$/u); }
});
test('si el club sube o baja de nivel, su gente acompaña', () => {
    const c = at('ar-casi'), a = toMatchTeam('rugby', c), b = toMatchTeam('rugby', { ...c, level: c.level - 8 });
    assert.equal(a.players[0].last, b.players[0].last); assert.ok(ovr(a.players[0]) - ovr(b.players[0]) >= 6);
});
test('el que jugó la Currie Cup y el URC figura en su franquicia', () => { assert.equal(clubOfKnown('A', 'Dipont'), 'club-stade-toulousain'); assert.ok(clubOfKnown('C', 'Toylor') === 'club-crusaders'); });
test('la carrera arranca con el plantel real del club elegido', () => {
    const c = newCareer({ sport: 'rugby', gender: 'm', difficulty: 'normal', seconds: 240, from: 'ar-tucuman-rugby-club', league: 'ar-noa-a', club: at('ar-tucuman-rugby-club'), seed: 5 }), known = new Set(Object.values(squadOf('ar-tucuman-rugby-club')!).flat().map((p) => p.last));
    assert.ok(c.squad.filter((p) => known.has(p.last)).length >= 23, String(c.squad.filter((p) => known.has(p.last)).length));
});
test('de la gente de verdad solo viaja la inicial, nunca el nombre', () => {
    for (const id of [...Object.keys(SRA_SQUADS), ...Object.keys(WORLD_SQUADS), ...Object.keys(CLUB_SQUADS)]) for (const p of Object.values(squadOf(id)!).flat()) assert.match(p.first, /^\p{Lu}\d*$/u, `${id} ${p.first} ${p.last}`);
    for (const p of toSevenTeam(findClub('rugby', 'nat-arg')!).players) assert.match(p.first, /^\p{Lu}\d*$/u); assert.equal(nameOf({ first: 'J2', last: 'Gómez' }), 'Gómez');
});
