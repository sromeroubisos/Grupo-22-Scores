import { existsSync } from 'node:fs';
import { teamFlag } from '../data/flags.ts';
/* El ecosistema de selecciones: se sostiene en el tiempo, el ranking se mueve entero y al Mundial se llega ganando. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLUBS, cycleOf, squadIn, teamLevel, toMatchTeam, type Gender, type Sport } from '../data/model.ts';
import { continentOf, known } from '../data/names.ts';
import { advanceCup, agenda, cupGame, cupTeam, cupTables, moves, mundialOf, nations, newCup, logOf, nextCup, playCup, ranking, roadPlan, roadTeams, type Cup } from '../season/cups.ts';
import { cupStages, toursOf } from '../season/tours.ts';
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
                assert.ok(Object.values(c.world!.ladders).flat().every((d) => d.length >= 4 && (d.length <= 9 || sport === 'rugby' && gender === 'm')), JSON.stringify(Object.values(c.world!.ladders).map((d) => d.map((q) => q.length))));
                if (c.world!.slots.length) assert.equal(new Set(c.world!.slots).size, mundialOf(sport, gender).size);
            }
            const v = Object.values(c.rank);
            assert.ok(Math.max(...v) < 125 && Math.min(...v) > 5, `ranking ${Math.min(...v)} a ${Math.max(...v)}`);
            assert.equal(v.length, l.length); assert.notEqual(ranking(c).slice(0, 10).join(), first);
            if (me === l[0]) assert.ok(worlds >= 4, `${worlds} mundiales`);
            assert.ok(JSON.stringify(c).length < 70000, `pesa ${JSON.stringify(c).length}`);
        }
    });
    test(`${sport} ${gender}: la última del ranking llega al Mundial si gana todo, y sube`, () => {
        let c = newCup({ ...base, mode: 'carrera', sport, gender, me: l[l.length - 1], seed: 4 });
        const div = placeOf(c.world!.ladders, c.me)!; let went = false;
        while (c.year < 2032) { went ||= c.comp.endsWith('mundial'); c = advanceCup(win(c)); }
        assert.ok(went, 'jugó un Mundial'); assert.ok(c.world!.best < l.length - 30, `mejor puesto ${c.world!.best} de ${l.length}`);
        const now = placeOf(c.world!.ladders, c.me)!; assert.ok(now.region === 'Mundo' || now.div < div.div || div.div === 0);
    });
    test(`${sport} ${gender}: el camino sigue hasta llegar a un Mundial`, () => {
        for (const me of roadTeams(sport, gender).filter((q, i) => i % 23 === 0)) {
            let c = newCup({ ...base, mode: 'camino', sport, gender, me, seed: 1 }), n = 0;
            for (; !c.comp.endsWith('mundial'); c = advanceCup(win(c))) { assert.ok(n++ < 14, me.id); const p = roadPlan(c)!; assert.ok(p.steps.length && p.year >= c.year && p.steps.filter((q) => q.on).length <= 1, JSON.stringify(p)); }
            assert.ok(c.groups.flat().includes(me.id)); assert.equal(new Set(c.groups.flat()).size, mundialOf(sport, gender).size);
            // Ganando todo se llega al primero o, si otra invicta suma más, al que sigue: pasa una de cada seis veces.
            assert.ok(c.year <= 2036, `${me.id} ${c.year}`);
            for (n = 0; n < 6; n++) { c = play(c); const e = nextCup(c)!; c = advanceCup(c); assert.equal(c.year, e.year); }
        }
    });
}

test('en Asia se sube ganándole a la última del Campeonato, y se ven los resultados de todos', () => {
    const me = nations('rugby', 'm').find((q) => q.id === 'nat-ind')!; let c = win(newCup({ ...base, mode: 'camino', sport: 'rugby', gender: 'm', me, seed: 5 }));
    assert.equal(nextCup(c)!.label, 'Jugar por el ascenso'); c = win(advanceCup(c)); assert.ok(c.world!.duel); c = advanceCup(c);
    assert.deepEqual(placeOf(c.world!.ladders, c.me), { region: 'Asia', div: 0 });
    assert.ok(c.log!.length > 10); for (const l of c.log!) assert.equal(logOf(c, l).length, l.r.split(',').length);
});

test('cada fecha mueve el ranking de todos, no solo el tuyo', () => {
    const me = nations('rugby', 'm').find((c) => c.id === 'nat-arg')!, a = newCup({ ...base, mode: 'carrera', sport: 'rugby', gender: 'm', me, seed: 3 }), b = playCup(a);
    const changed = Object.keys(b.rank).filter((id) => b.rank[id] !== b.was[id]);
    assert.ok(changed.length > 40, `${changed.length} cambiaron`); assert.ok(Object.values(moves(b)).some((v) => v > 0));
    assert.equal(agenda(a).length, 2); assert.equal(cupTeam(b, 'nat-arg').players.length, 23);
});

test('los otros torneos van a la par del tuyo y terminan con él', () => {
    for (const [mode, id] of [['carrera', 'nat-arg'], ['camino', 'nat-uru'], ['camino', 'nat-col']] as const) {
        const me = nations('rugby', 'm').find((c) => c.id === id)!; let c = newCup({ ...base, mode, sport: 'rugby', gender: 'm', me, seed: 8 });
        const all = toursOf(c), n = all.length; assert.ok(n > 8, `${id}: ${n}`); assert.equal(all[0].mine, true); assert.ok(all.slice(1).every((t) => t.live && t.stage === 'Por empezar' && !t.champion && !t.q!.results.length));
        assert.equal(new Set(all.map((t) => t.title)).size, n);
        let seen = 0;
        while (cupGame(c)) {
            c = playCup(c); const l = toursOf(c).slice(1, n), now = l.reduce((v, t) => v + t.q!.results.length + t.q!.ko.reduce((x, k) => x + k.results.length, 0), 0); assert.ok(now >= seen); seen = now;
            if (cupGame(c)) assert.ok(l.every((t) => !t.q!.champion), id);
        }
        const end = toursOf(c).slice(1, n); assert.ok(end.every((t) => !t.live && t.stage === 'Terminó' && t.q!.champion && !cupGame(t.q!))); assert.equal(c.world!.around, undefined);
        // El orden con el que se decide quién sube es el mismo que se ve.
        for (const t of end) if (t.champion) assert.ok(Object.values(c.world!.done!).some((o) => o[0] === t.champion), t.title);
    }
});

test('un torneo terminado se puede volver a mirar entero, con sus grupos y su cuadro', () => {
    for (const [comp, id] of [['r-mundial', 'nat-arg'], ['r-naciones', 'nat-fra'], ['r-europa', 'nat-geo'], ['r-seis', 'nat-ita']] as const) {
        const me = nations('rugby', 'm').find((c) => c.id === id)!, c = play(newCup({ ...base, mode: 'torneo', comp, sport: 'rugby', gender: 'm', me, seed: 21 })), n = advanceCup(c), t = toursOf(n)[1];
        assert.ok(t.mine && !t.live); assert.deepEqual(cupTables(t.q!), cupTables(c)); assert.equal(t.q!.champion, c.champion); assert.deepEqual(t.q!.ko.map((k) => k.pairs), c.ko.map((k) => k.pairs));
        const s = cupStages(t.q!); assert.equal(s.length, c.ko.length); if (s.length) assert.equal(s.at(-1)!.games.length, 1);
    }
    // El cuadro de un Mundial recién empezado ya tiene su forma.
    const q = newCup({ ...base, mode: 'torneo', comp: 'r-mundial', sport: 'rugby', gender: 'm', me: nations('rugby', 'm')[0], seed: 2 }); assert.deepEqual(cupStages(q).map((k) => k.games.length), [8, 4, 2, 1]);
});

test('los resultados guardados antes, sin grupos ni tries, se siguen viendo', () => {
    const c = newCup({ ...base, mode: 'carrera', sport: 'rugby', gender: 'm', me: nations('rugby', 'm')[0], seed: 2 });
    c.log = [{ y: 2026, t: 'Copa de África', r: 'ZIM NAM 20 10,KEN UGA 7 9' }, { y: 2026, t: 'Amistosos', r: 'ZIM KEN 3 0' }, { y: 2026, t: 'Amistosos', r: 'NAM KEN 3 0' }]; delete c.world!.around;
    const l = toursOf(JSON.parse(JSON.stringify(c))); assert.deepEqual(l.map((t) => [t.title, t.loose.length]).slice(1), [['Copa de África', 2], ['Amistosos', 2]]);
    assert.ok(playCup(c).log!.length >= 3);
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
