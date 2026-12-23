import { existsSync } from 'node:fs';
import { teamFlag } from '../data/flags.ts';
/* El ecosistema de selecciones: se sostiene en el tiempo, el ranking se mueve entero y al Mundial se llega ganando. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLUBS, cycleOf, squadIn, teamLevel, toMatchTeam, type Gender, type Sport } from '../data/model.ts';
import { continentOf, known } from '../data/names.ts';
import { advanceCup, agenda, cupGame, cupTeam, moves, mundialOf, nations, newCup, nextCup, playCup, ranking, roadIn, roadOut, roadTeams, roadYear, type Cup } from '../season/cups.ts';
import { allot, codeOf, placeOf } from '../season/world.ts';

const base = { difficulty: 'normal' as const, seconds: 240 };
const play = (c: Cup) => { let n = 0; for (let q = c; ; q = playCup(q)) { const g = cupGame(q); if (!g) return q; assert.ok(g.h === q.me || g.a === q.me); assert.ok(++n < 60); } };
const win = (c: Cup) => { for (let q = c; ;) { const g = cupGame(q); if (!g) return q; const h = g.h === q.me; q = playCup(q, { h: g.h, a: g.a, hs: h ? 40 : 0, as: h ? 0 : 40, ht: h ? 5 : 0, at: h ? 0 : 5, w: h ? 0 : 1 }); } };

test('todas las selecciones tienen país, continente y nombres propios', () => {
    for (const sport of ['rugby', 'hockey'] as Sport[]) for (const g of ['f', 'm'] as Gender[]) for (const c of nations(sport, g)) { assert.ok(known(codeOf(c.id)), c.id); assert.ok(continentOf(codeOf(c.id))); }
    const last = (id: string) => toMatchTeam('rugby', nations('rugby', 'm').find((c) => c.id === id)!).players.map((p) => p.last);
    assert.ok(!last('nat-jpn').some((q) => last('nat-arg').includes(q)));
});

test('el plantel se renueva sin saltos: el mismo jugador cumple años y después deja el lugar', () => {
    for (const [sport, id] of [['rugby', 'nat-uru'], ['hockey', 'nd-arg']] as const) {
        const club = nations(sport, sport === 'rugby' ? 'm' : 'f').find((c) => c.id === id)!, f = toMatchTeam(sport, club, 75, 2027).tactics.formation;
        const at = (y: number) => squadIn(sport, club, 75, f, y);
        for (let y = 2027; y < 2045; y++) {
            const a = at(y), b = at(y + 1), out = a.filter((p, i) => p.id !== b[i].id).length;
            assert.ok(out <= 7, `${out} bajas juntas`); assert.ok(Math.abs(teamLevel(sport, a, f) - 75) < 5, `nivel ${teamLevel(sport, a, f)}`);
            a.forEach((p, i) => { if (p.id !== b[i].id) { assert.equal(cycleOf(id, i, y + 1).t, 0); return; } assert.equal(b[i].age, p.age + 1); assert.equal(b[i].last, p.last); assert.deepEqual(b[i].look, p.look); });
            assert.ok(a.every((p) => p.age >= 19 && p.age <= 35));
        }
        assert.ok(at(2027).every((p) => !at(2045).some((q) => q.id === p.id)));
    }
});

for (const sport of ['rugby', 'hockey'] as Sport[]) for (const gender of ['f', 'm'] as Gender[]) {
    const l = nations(sport, gender), pick = [l[0], l[Math.floor(l.length / 2)], l[l.length - 1]];
    test(`${sport} ${gender}: el mundo aguanta veinticuatro años`, () => {
        for (const me of pick) {
            let c = newCup({ ...base, mode: 'carrera', sport, gender, me, seed: 11 });
            const first = ranking(c).slice(0, 10).join(); let worlds = 0;
            for (let n = 0; c.year < 2051; n++) {
                assert.ok(n < 200);
                if (c.comp.endsWith('mundial')) { worlds++; assert.equal(new Set(c.groups.flat()).size, mundialOf(sport, gender).size); assert.ok(c.groups.flat().includes(me.id)); }
                c = play(c); const nx = nextCup(c)!; assert.ok(nx); c = advanceCup(c); assert.equal(c.year, nx.year);
                const all = Object.values(c.world!.ladders).flat(2); assert.equal(new Set(all).size, all.length);
                assert.ok(Object.values(c.world!.ladders).flat().every((d) => d.length >= 4 && d.length <= 9), JSON.stringify(Object.values(c.world!.ladders).map((d) => d.map((q) => q.length))));
                if (c.world!.slots.length) assert.equal(new Set(c.world!.slots).size, mundialOf(sport, gender).size);
            }
            const v = Object.values(c.rank);
            assert.ok(Math.max(...v) < 125 && Math.min(...v) > 5, `ranking ${Math.min(...v)} a ${Math.max(...v)}`);
            assert.equal(v.length, l.length); assert.notEqual(ranking(c).slice(0, 10).join(), first);
            if (me === l[0]) assert.ok(worlds >= 4, `${worlds} mundiales`);
            assert.ok(JSON.stringify(c).length < 60000, `pesa ${JSON.stringify(c).length}`);
        }
    });
    test(`${sport} ${gender}: la última del ranking llega al Mundial si gana todo, y sube`, () => {
        let c = newCup({ ...base, mode: 'carrera', sport, gender, me: l[l.length - 1], seed: 4 });
        const div = placeOf(c.world!.ladders, c.me)!; let went = false;
        while (c.year < 2032) { went ||= c.comp.endsWith('mundial'); c = advanceCup(win(c)); }
        assert.ok(went, 'jugó un Mundial'); assert.ok(c.world!.best < l.length - 30, `mejor puesto ${c.world!.best} de ${l.length}`);
        const now = placeOf(c.world!.ladders, c.me)!; assert.ok(now.region === 'Mundo' || now.div < div.div || div.div === 0);
    });
    test(`${sport} ${gender}: el camino general clasifica o corta, sin lugares de más`, () => {
        let went = 0, out = 0;
        for (const me of roadTeams(sport, gender).filter((q, i) => i % 11 === 0 && roadYear(sport, gender, q.id) !== 2027)) for (const seed of [1, 2]) {
            let c = play(newCup({ ...base, mode: 'camino', sport, gender, me, seed }));
            for (let i = 0; nextCup(c); i++) { assert.ok(i < 5); const won = roadIn(c); c = advanceCup(c); if (won) assert.ok(c.comp.endsWith('mundial')); c = play(c); }
            if (c.comp.endsWith('mundial')) { went++; assert.equal(new Set(c.groups.flat()).size, mundialOf(sport, gender).size); } else { out++; assert.ok(roadOut(c)); }
        }
        assert.ok(out > 0 && went + out > 5);
    });
}

test('cada fecha mueve el ranking de todos, no solo el tuyo', () => {
    const me = nations('rugby', 'm').find((c) => c.id === 'nat-arg')!, a = newCup({ ...base, mode: 'carrera', sport: 'rugby', gender: 'm', me, seed: 3 }), b = playCup(a);
    const changed = Object.keys(b.rank).filter((id) => b.rank[id] !== b.was[id]);
    assert.ok(changed.length > 40, `${changed.length} cambiaron`); assert.ok(b.abroad.length >= 5); assert.ok(Object.values(moves(b)).some((v) => v > 0));
    assert.equal(agenda(a).length, 2); assert.equal(cupTeam(b, 'nat-arg').players.length, 23);
});

test('los lugares por continente suman justo y nunca entran todas', () => {
    for (const sport of ['rugby', 'hockey'] as Sport[]) for (const g of ['f', 'm'] as Gender[]) { const l = nations(sport, g).slice(8).map((c) => c.id), p = allot(l, 7); assert.equal(Object.values(p).reduce((n, v) => n + v!, 0), 7); assert.ok(Object.values(p).every((v) => v! >= 1)); }
});

test('todas las selecciones tienen su bandera guardada en el sitio, y los clubes ninguna', () => {
    for (const sport of ['rugby', 'hockey'] as const) for (const c of CLUBS[sport]) {
        const f = teamFlag(c.id);
        if (c.group === 'sel') assert.ok(f && existsSync(`public${f}`), `${c.id} no tiene bandera`); else assert.equal(f, null, c.id);
    }
});
