/* Copas, selecciones, camino al Mundial y práctica: terminan, son deterministas y viajan por JSON. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLUBS, findClub, toMatchTeam, type Gender, type Sport } from '../data/model.ts';
import { emptyInput, PRACTICES } from '../match/core.ts';
import { createMatch } from '../match/run.ts';
import { startLevel, TOUR_POINTS } from '../season/sietes.ts';
import { cupLevel, MAX_GROWN, migrateCup, prepare, advanceCup, beginCup, canPlay, compsFor, cupGame, cupRounds, cupTeam, finish, forfeitCup, nations, tourStages, tourOver, tourTable, newCup, nextCup, order, playCup, roadIn, roadOut, roadTeams, roadPlan, CUP_VERSION,  type Cup } from '../season/cups.ts';

const play = (c: Cup) => { let n = 0; for (let q = c; ; q = playCup(q)) { const g = cupGame(q); if (!g) return q; assert.ok(g.h === q.me || g.a === q.me, 'siempre para en un partido propio'); assert.ok(++n < 60); } };
const base = { difficulty: 'normal' as const, seconds: 240 };
const each = (f: (s: Sport, g: Gender) => void) => { for (const s of ['rugby', 'hockey'] as Sport[]) for (const g of ['f', 'm'] as Gender[]) f(s, g); };

test('cada torneo se juega entero con cualquiera de sus selecciones', () => each((sport, gender) => {
    for (const k of compsFor(sport, gender)) for (const me of nations(sport, gender).filter((q, i, l) => canPlay(k, q.id) && (k.closed || i % 9 === 0 || i === l.length - 1))) {
        const c = newCup({ ...base, mode: 'torneo', sport, gender, me, comp: k.id, seed: 7 });
        const ids = k.groups ? c.groups.flat() : c.ko[0].pairs.flat();
        assert.equal(new Set(ids).size, k.size, `${k.id} sin repetidas`); assert.ok(ids.includes(me.id));
        for (const r of cupRounds(c)) assert.equal(new Set(r.flat()).size, r.flat().length, 'nadie juega dos veces en una fecha');
        const e = play(c);
        assert.ok(e.champion && finish(e)); assert.equal(order(e).length, k.size);
    }
}));

test('la copa relámpago son tres partidos si ganás, y acepta un equipo propio', () => each((sport, gender) => {
    const me = CLUBS[sport].find((c) => c.gender === gender && c.group === 'club')!;
    for (const q of [me, { ...me, id: 'propio-x', group: 'propio' as const }]) {
        let c = newCup({ ...base, mode: 'relampago', sport, gender, me: q, seed: 3 }), n = 0;
        assert.equal(cupTeam(c, q.id).id, q.id);
        for (let g = cupGame(c); g; g = cupGame(c)) { const h = g.h === q.id; c = playCup(c, { h: g.h, a: g.a, hs: h ? 9 : 0, as: h ? 0 : 9, ht: 0, at: 0, w: h ? 0 : 1 }); n++; }
        assert.equal(n, 3); assert.equal(finish(c), 'Campeón');
    }
}));

test('el camino real de 2027 llena un Mundial de 24, y el que queda afuera sigue', () => {
    let went = 0, out = 0; const stages = new Set<string>(), asia = nations('rugby', 'm').find((q) => q.id === 'nat-sri')!;
    assert.deepEqual(newCup({ ...base, mode: 'camino', sport: 'rugby', gender: 'm', me: asia, seed: 1 }).groups[0].slice().sort(), ['nat-hkg', 'nat-kor', 'nat-sri', 'nat-uae']);
    for (const me of roadTeams('rugby', 'm').filter((q) => newCup({ ...base, mode: 'camino', sport: 'rugby', gender: 'm', me: q, seed: 1 }).road)) for (let seed = 1; seed <= 8; seed++) {
        let c = play(newCup({ ...base, mode: 'camino', sport: 'rugby', gender: 'm', me, seed })), n = 0;
        while (c.year === 2027 && !c.comp.endsWith('mundial')) { assert.ok(n++ < 5); if (c.road) stages.add(c.road.stage); const won = roadIn(c), lost = roadOut(c); if (lost) { out++; assert.ok(roadPlan(c)!.why); } c = advanceCup(c); if (won) assert.ok(c.comp.endsWith('mundial')); if (lost) assert.ok(!c.comp.endsWith('mundial')); c = play(c); }
        if (c.comp.endsWith('mundial')) { went++; assert.equal(new Set(c.world!.slots).size, 24); assert.equal(c.groups.flat().length, 24); }
        else assert.equal(roadPlan(c)!.year, 2031);
        assert.ok(nextCup(c));
    }
    assert.ok(went > 0 && out > 0); assert.deepEqual([...stages].sort(), ['final', 'regional', 'repechaje']);
});

test('una partida vieja que terminó sin Mundial ahora puede seguir', () => {
    const me = nations('rugby', 'm').find((q) => q.id === 'nat-sri')!, c = newCup({ ...base, mode: 'camino', sport: 'rugby', gender: 'm', me, seed: 3 });
    const real = play({ ...c, v: 3, world: null, log: undefined } as Cup), gen = { ...real, road: null, comp: 'clasif', year: 2030, world: { ...c.world!, plan: [], slots: [], qual: { places: 1, slots: nations('rugby', 'm').filter((q) => !['nat-ken', 'nat-ger', 'nat-par', 'nat-hkg', 'nat-kor', 'nat-sri', 'nat-uae'].includes(q.id)).slice(0, 22).map((q) => q.id), next: ['nat-ken', 'nat-ger', 'nat-par'], seeds: [] } } } as Cup;
    for (const old of [real, gen]) { let q = migrateCup(JSON.parse(JSON.stringify(old)))!; assert.equal(q.v, CUP_VERSION); for (let i = 0; i < 12; i++) { assert.ok(nextCup(q)); q = play(advanceCup(q)); } assert.ok(q.year > old.year + 3); }
});

test('misma semilla, misma copa; y guardar y abrir no cambia nada', () => {
    const run = (json: boolean) => { let c = newCup({ ...base, mode: 'carrera', sport: 'rugby', gender: 'm', me: findClub('rugby', 'nat-arg')!, seed: 99 }); for (let i = 0; i < 40; i++) { if (json) c = JSON.parse(JSON.stringify(c)); c = cupGame(c) ? playCup(c) : advanceCup(c); } return JSON.stringify(c); };
    assert.equal(run(false), run(true));
});

test('dejar un partido empezado es perderlo', () => {
    const c = newCup({ ...base, mode: 'relampago', sport: 'hockey', gender: 'f', me: findClub('hockey', 'nd-arg')!, seed: 5 });
    assert.equal(forfeitCup(c).champion, null);
    const f = forfeitCup(beginCup(c));
    assert.ok(f.champion && f.champion !== c.me); assert.equal(f.live, false);
});

test('la práctica repite la jugada, sin reloj y sin final', () => {
    for (const sport of ['rugby', 'hockey'] as Sport[]) for (const p of PRACTICES[sport]) for (const human of [0, 1] as const) {
        const [a, b] = nations(sport, sport === 'hockey' ? 'f' : 'm'), m = createMatch(sport, toMatchTeam(sport, a), toMatchTeam(sport, b), { seed: 4, seconds: 240, difficulty: 'facil', human, practice: p.id });
        const inp = emptyInput(); let starts = 0, was = '', pt = 0;
        for (let i = 0; i < 60 * 180; i++) {
            const down = i % 50 < 12;
            inp.b = { ...inp.b, down, hit: i % 50 === 0, up: i % 50 === 12, held: down ? (i % 50) / 60 : 0.2 };
            m.step(inp);
            const drill = { palos: 'place', scrum: 'scrum', line: 'line', corto: 'set' }[p.id as string] ?? 'play';
            if (m.phase === drill && (was !== drill || m.pt < pt)) starts++;
            was = m.phase; pt = m.pt;
            for (const q of m.bodies) assert.ok(Number.isFinite(q.x) && Number.isFinite(q.z));
        }
        assert.equal(m.over, false); assert.equal(m.clock, 0, `${p.id}: sin reloj`);
        if (p.id !== 'cancha') assert.ok(starts >= 5, `${sport} ${p.id} lado ${human}: ${starts} repeticiones`);
    }
});
test('la preparación del año se elige una vez, se nota y no crece para siempre', () => {
    const me = findClub('rugby', 'sel-m-par') ?? nations('rugby', 'm')[40], start = () => newCup({ ...base, mode: 'carrera', sport: 'rugby', gender: 'm', me, seed: 9 });
    const a = start(), b = prepare(a, 'juntos');
    assert.equal(cupLevel(b, me.id), cupLevel(a, me.id) + 2); assert.equal(prepare(b, 'gira'), b);
    let c = start();
    for (let y = 0; y < 40; y++) { c = prepare(c, y % 2 ? 'gira' : 'juveniles'); const at = c.year; for (let n = 0; n < 200 && c.year === at; n++) c = cupGame(c) ? playCup(c) : advanceCup(c); assert.equal(c.year, at + 1); assert.equal(c.world!.focus, null); }
    assert.ok(c.world!.grown > 8 && c.world!.grown <= MAX_GROWN, `${c.world!.grown}`);
    assert.deepEqual(JSON.parse(JSON.stringify(c)), c);
});
test('una copa de la versión 2 sigue donde estaba', () => {
    const c = newCup({ ...base, mode: 'carrera', sport: 'hockey', gender: 'f', me: nations('hockey', 'f')[20], seed: 4 }), { focus, grown, ...world } = c.world!;
    assert.equal(focus, null); assert.equal(grown, 0);
    const m = migrateCup({ ...c, v: 2, world } as unknown as Cup)!; assert.deepEqual(m, c); assert.equal(migrateCup({ ...c, v: 1 }), null);
});

test('circuito de seven: etapas, una tabla y el Mundial al final del año', () => {
    for (const gender of ['m', 'f'] as Gender[]) {
        const me = nations('rugby', gender).find((q) => q.id.endsWith('-arg'))!, div = startLevel(gender, 'ARG');
        let c = newCup({ ...base, mode: 'siete', sport: 'rugby', gender, me, seed: 5 });
        assert.equal(cupTeam(c, me.id).players.length, 12); assert.equal(c.tour!.div, div);
        const n = c.groups.flat().length, each = TOUR_POINTS.slice(0, n).reduce((a, b) => a + b, 0), stages = tourStages(c);
        for (let k = 0; k < stages.length; k++) {
            assert.equal(c.tour!.stop, k); assert.equal(c.groups.flat().length, n); assert.ok(c.groups.flat().includes(me.id));
            c = play(c);
            assert.equal(tourTable(c).reduce((v, q) => v + q.points, 0), each * (k + 1), 'cada etapa reparte lo mismo');
            assert.equal(tourOver(c), k === stages.length - 1);
            if (k < stages.length - 1) c = advanceCup(c);
        }
        const top = findClub('rugby', tourTable(c)[0].id)!.name, next = nextCup(c)!; c = advanceCup(c);
        assert.equal(c.year, next.year); assert.equal(c.tour!.stop, 0); assert.equal(c.history[0].champion, top); assert.equal(c.history.length, stages.length + 1);
        assert.deepEqual(JSON.parse(JSON.stringify(c)), c);
    }
});
