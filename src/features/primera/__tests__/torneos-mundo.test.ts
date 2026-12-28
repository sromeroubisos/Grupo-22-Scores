/* Los torneos de selecciones que se sumaron: la Nations Cup, el Mundial M20, las segundas divisiones y el seven. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findClub, type Gender } from '../data/model.ts';
import { advanceCup, agenda, canCall, canPlay, COMPS, cupGame, cupLevel, cupTables, cupTeam, cupWin, finish, nations, newCup, nextCup, playCup, titled, tourOver, tourStages, tourTable, type Cup } from '../season/cups.ts';
import { isYouth } from '../season/m20.ts';
import { cupStages, toursOf } from '../season/tours.ts';
import { LEVEL_NAME, LEVEL_TEAMS, SEVEN_ZONES, sevenCups, STAGES, startHint, swapTiers, turnLevels, WORLD_SEVEN, zoneOf } from '../season/sietes.ts';
import { codeOf, divName } from '../season/world.ts';

const base = { difficulty: 'normal' as const, seconds: 240, sport: 'rugby' as const };
const nat = (code: string, gender: Gender = 'm', sport: 'rugby' | 'hockey' = 'rugby') => nations(sport, gender).find((q) => codeOf(q.id) === code)!;
const play = (c: Cup) => { let n = 0; for (let q = c; ; q = playCup(q)) { if (!cupGame(q)) return q; assert.ok(++n < 60); } };
const force = (c: Cup, won: boolean) => { for (let q = c; ;) { const g = cupGame(q); if (!g) return q; const h = (g.h === q.me) === won; q = playCup(q, { h: g.h, a: g.a, hs: h ? 40 : 0, as: h ? 0 : 40, ht: h ? 6 : 0, at: h ? 0 : 6 }); } };
const comp = (id: string) => COMPS.find((q) => q.id === id)!;

test('todas las selecciones de cada torneo existen y no se repiten', () => {
    for (const k of COMPS) { assert.equal(new Set(k.teams).size, k.teams.length, k.id); if (k.teams.length) assert.equal(k.teams.length, k.size, k.id); for (const q of k.teams) assert.ok(nat(q, k.gender === 'f' ? 'f' : 'm', k.sport), `${k.id} ${q}`); }
    assert.ok(comp('r-africa').teams.includes('MAR') && !comp('r-africa').teams.includes('ZAM'));
    // Nadie está en dos divisiones del mismo continente.
    for (const l of [['r-europa', 'r-trophy', 'r-conference'], ['r-asia', 'r-asia1'], ['r-africa', 'r-africa2'], ['r-sudamerica', 'r-sudb', 'r-norte'], ['r-pacifico', 'r-oceania']]) { const all = l.flatMap((id) => comp(id).teams); assert.equal(new Set(all).size, all.length, l.join()); }
});

test('Nations Cup: seis contra las seis del otro grupo, sin final y con una sola campeona', () => {
    const c = play(newCup({ ...base, mode: 'torneo', comp: 'r-copa', gender: 'm', me: nat('CHI'), seed: 3 }));
    assert.equal(c.results.length, 36); assert.equal(c.ko.length, 0); assert.ok(cupTables(c).flat().every((r) => r.pj === 6));
    const best = cupTables(c).flat().sort((a, b) => b.pts - a.pts)[0]; assert.equal(cupTables(c).flat().find((r) => r.id === c.champion)!.pts, best.pts); assert.equal(titled(c), c.champion);
    const w = force(newCup({ ...base, mode: 'torneo', comp: 'r-copa', gender: 'm', me: nat('CHI'), seed: 3 }), true); assert.equal(finish(w), 'Campeón'); assert.equal(cupWin(w)!.title, 'Nations Cup');
    // En la carrera se juega los años pares; las doce grandes tienen la suya.
    let q = newCup({ ...base, mode: 'carrera', gender: 'm', me: nat('CHI'), seed: 3 }); while (q.year < 2028) q = advanceCup(play(q)); assert.deepEqual(agenda(q), ['Sudamericano', 'Nations Cup']);
    q = newCup({ ...base, mode: 'carrera', gender: 'm', me: nat('ARG'), seed: 3 }); while (q.year < 2028) q = advanceCup(play(q)); assert.deepEqual(agenda(q), ['Rugby Championship', 'Nations Championship']);
});

test('Mundial M20: juveniles de 18 a 20, otros cada año, y sin convocatoria', () => {
    const me = nat('ARG'); let c = newCup({ ...base, mode: 'torneo', comp: 'r-m20', gender: 'm', me, seed: 9 }); const y = c.year, one = cupTeam(c, me.id).players;
    assert.equal(c.groups.length, 4); assert.equal(Object.keys(c.rank).length, 16); assert.equal(canCall(c), false); assert.equal(one.length, 23);
    assert.ok(one.every((p) => p.age >= 18 && p.age <= 20)); assert.ok(cupLevel(c, me.id) < me.level); assert.ok(!canPlay(comp('r-m20'), nat('CHI').id));
    assert.deepEqual(cupStages(c).map((k) => k.games.length), [2, 1]);
    c = play(c); assert.ok(c.champion); assert.equal(nextCup(c)!.year, y + 1); const t = toursOf(advanceCup(c))[1]; assert.equal(t.q!.champion, c.champion); assert.deepEqual(cupTables(t.q!), cupTables(c));
    c = advanceCup(c); assert.ok(cupTeam(c, me.id).players.every((p) => !one.some((q) => q.id === p.id)));
});

test('los torneos juveniles: otra edad, otro nivel, y todos terminan con una campeona', () => {
    const young = COMPS.filter((k) => k.juv); assert.equal(young.length, 12);
    for (const k of young) {
        assert.ok(isYouth(k.id), k.id); const gender = k.gender as Gender, me = nat(k.teams[0], gender, k.sport), small = k.id.includes('m18');
        let c = newCup({ ...base, sport: k.sport, mode: 'torneo', comp: k.id, gender, me, seed: 4 }); const l = cupTeam(c, me.id).players;
        assert.equal(Object.keys(c.rank).length, k.size); assert.ok(l.every((p) => (small ? p.age === 17 || p.age === 18 : p.age >= 18 && p.age <= 20)), k.id); assert.ok(cupLevel(c, me.id) < me.level); assert.equal(canCall(c), false);
        c = play(c); assert.ok(c.champion && k.teams.includes(codeOf(c.champion)), k.id); c = play(advanceCup(c)); assert.ok(c.champion, `${k.id}, segundo año`);
    }
    assert.ok(COMPS.filter((k) => !k.juv).every((k) => !isYouth(k.id)));
    // Ocho a un solo partido: cuatro, dos y uno.
    const e = play(newCup({ ...base, mode: 'torneo', comp: 'r-m18europa', gender: 'm', me: nat('ESP'), seed: 2 })); assert.deepEqual(e.ko.map((d) => d.results.length), [4, 2, 1]); assert.equal(e.results.length, 0);
});

test('las segundas divisiones arrancan como en la realidad', () => {
    const c = newCup({ ...base, mode: 'carrera', gender: 'm', me: nat('GER'), seed: 1 }), l = c.world!.ladders;
    assert.equal(c.title, 'Rugby Europe Trophy'); assert.deepEqual(l.Europa![1].map(codeOf).sort(), comp('r-trophy').teams.slice().sort()); assert.deepEqual(l.Asia![1].map(codeOf).sort(), comp('r-asia1').teams.slice().sort());
    assert.equal(divName('rugby', 'm', 'América', 1), 'Americas Rugby Challenge');
});

test('el circuito de seven sube y baja, y la que no está empieza en su zona', () => {
    for (const gender of ['m', 'f'] as Gender[]) {
        for (const q of LEVEL_TEAMS[gender].flat()) assert.ok(nat(q, gender), q);
        assert.deepEqual(LEVEL_TEAMS[gender].map((l) => l.length), [8, 6, 6]);
        // El tercer nivel es uno por zona, y todas las del circuito están en el torneo grande de la suya.
        assert.equal(new Set(LEVEL_TEAMS[gender][2].map((q) => zoneOf(gender, q).id)).size, 6);
        for (const q of LEVEL_TEAMS[gender].flat()) assert.ok(zoneOf(gender, q).tiers[0].teams.includes(q), q);
        const all = SEVEN_ZONES[gender].flatMap((z) => z.tiers.flatMap((t) => t.teams)); assert.equal(new Set(all).size, all.length);
        for (const [code, won] of [['PAR', true], ['NZL', false], ['BRA', true], ['UGA', false], ['LTU', true], ['SCO', true], ['CUB', true]] as [string, boolean][]) {
            if (!nations('rugby', gender).some((q) => codeOf(q.id) === code)) continue;
            let c = newCup({ ...base, mode: 'siete', gender, me: nat(code, gender), seed: 7 }); const seen: number[] = [];
            for (let n = 0; c.year < 2034 && n < 90; n++) {
                const t = c.tour!; assert.equal(new Set(t.divs!.flat()).size, 20); assert.deepEqual(t.divs!.map((l) => l.length), [8, 6, 6]); assert.equal(!!t.zona, t.div === 3); assert.ok((t.zona?.[t.tier!] ?? t.divs![t.div!]).includes(c.me));
                if (t.zona) { assert.equal(new Set(t.zona.flat()).size, t.zona.flat().length); assert.deepEqual(t.zona.map((l) => l.length), zoneOf(gender, code).tiers.map((k) => k.teams.length)); assert.ok(!t.divs!.flat().includes(c.me)); }
                if (!t.stop && !t.final) seen.push(t.div! * 10 + (t.tier ?? 0));
                c = force(c, won); const nx = nextCup(c)!, was = c.year; c = advanceCup(c); assert.equal(c.year, nx.year); assert.ok(c.year === was || !c.tour!.final);
            }
            if (won) assert.equal(seen.at(-1), 0, `${code} ${seen}`); else assert.ok(seen.at(-1)! >= 30, `${code} ${seen}`);
            assert.ok(seen.every((v, i) => !i || (won ? v <= seen[i - 1] : v >= seen[i - 1])), `${code} ${seen}`);
        }
    }
});

test('del torneo de la zona se entra al tercer nivel, y se sale si no se asciende', () => {
    const c = newCup({ ...base, mode: 'siete', gender: 'm', me: nat('LTU'), seed: 7 }); assert.equal(c.title, 'Seven de Makarska'); assert.equal(c.tour!.tier, 1); assert.equal(c.groups.flat().length, 12);
    assert.match(startHint('m', 'LTU', () => 50), /Seven de Europa Trophy/); assert.match(startHint('m', 'COL', () => 50), /Seven Sudamericano/);
    // Chile está en el tercero: si pierde todo, vuelve al Sudamericano, y otra ocupa su lugar.
    let q = force(newCup({ ...base, mode: 'siete', gender: 'm', me: nat('CHI'), seed: 7 }), false); assert.equal(q.tour!.div, 2); q = advanceCup(q);
    assert.equal(q.title, 'Seven de Villa Carlos Paz'); assert.ok(q.tour!.note!.startsWith('Para volver al circuito')); assert.ok(q.tour!.divs![2].some((id) => zoneOf('m', codeOf(id)).id === 'sudamerica'));
    assert.deepEqual(swapTiers([[...'abcd'], [...'efgh'], [...'ijkl']], 1), [[...'abce'], [...'dfgi'], [...'hjkl']]);
});

test('ganar el primer nivel y el Mundial son dos títulos', () => {
    let c = newCup({ ...base, mode: 'siete', gender: 'm', me: nat('ARG'), seed: 2 });
    for (let k = 0; k < STAGES[0].length; k++) { c = force(c, true); if (k < STAGES[0].length - 1) c = advanceCup(c); }
    assert.equal(cupWin(c)!.title, LEVEL_NAME[0]); assert.equal(nextCup(c)!.label, `Ir al ${WORLD_SEVEN}`); c = advanceCup(c); assert.equal(c.groups.flat().length, 12); assert.equal(tourStages(c).length, 3);
    for (; !tourOver(c); c = advanceCup(c)) { c = force(c, true); if (tourOver(c)) break; }
    assert.equal(cupWin(c)!.title, WORLD_SEVEN); const n = advanceCup(c); assert.equal(n.year, 2028); assert.equal(n.tour!.div, 0); assert.deepEqual(n.history.filter((q) => q.finish === 'Campeón' && [LEVEL_NAME[0], WORLD_SEVEN].includes(q.title)).length, 2);
});

test('un circuito empezado antes de los tres niveles termina su año y después sigue en el nuevo', () => {
    let c = newCup({ ...base, mode: 'siete', gender: 'm', me: nat('CHI'), seed: 6 });
    // Así se guardaba: doce por nivel de quince y sin niveles.
    const ids = nations('rugby', 'm').slice(0, 11).map((q) => q.id).concat(c.me); c = JSON.parse(JSON.stringify({ ...c, title: 'Seven de Dubái', tour: { stop: 0, points: {} }, groups: [0, 1, 2].map((g) => ids.filter((_, i) => i % 3 === g)), advance: 2, thirds: 2, results: [], champion: null }));
    for (let k = 0; k < 6; k++) { c = play(c); assert.equal(tourTable(c).length, 12); assert.equal(tourOver(c), k === 5); if (k < 5) c = advanceCup(c); }
    c = advanceCup(c); assert.equal(c.year, 2028); assert.ok(c.tour!.divs); assert.ok(c.groups.flat().includes(c.me)); c = play(c); assert.ok(c.champion);
});

test('los torneos de seven sueltos se juegan enteros y vuelven cuando toca', () => {
    for (const gender of ['m', 'f'] as Gender[]) for (const k of sevenCups(gender)) {
        for (const q of k.teams) assert.ok(nat(q, gender), `${k.id} ${gender} ${q}`); assert.equal(new Set(k.teams).size, k.teams.length);
        let c = newCup({ ...base, mode: 'siete', comp: k.id, gender, me: nat(k.teams.at(-1)!, gender), seed: 4 }); assert.equal(c.year, k.from); assert.equal(c.groups.flat().length, k.teams.length); assert.equal(cupTeam(c, c.me).players.length, 12);
        c = play(c); assert.ok(findClub('rugby', c.champion!)); const n = nextCup(c)!; assert.equal(n.year, k.from + k.every); c = advanceCup(c); assert.equal(c.title, k.name); assert.equal(c.year, n.year); assert.ok(play(c).champion);
    }
    const j = newCup({ ...base, mode: 'siete', comp: 's-juegos', gender: 'm', me: nat('CHI'), seed: 4 }); assert.ok(j.groups.flat().includes(nat('CHI').id)); assert.equal(j.groups.flat().length, 12);
});

test('los niveles del año que viene salen de lo que pasó', () => {
    const A = 'abcdefgh'.split(''), end = [...A.slice(0, 6), 'i', 'j', 'k', 'l', 'g', 'h'];
    assert.deepEqual(turnLevels(end, [...'opqrst'], [[...'aou'], [...'vk'], ['p', 'g', 'w']]), [[...'abcdefij'], [...'klghop'], [...'uvw']]);
});
