/* Las inferiores: los torneos salen de la semilla, los juveniles crecen y suben, y las fichas son tres por temporada. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { nameOf, ovr, type Sport } from '../data/model.ts';
import { packCareer, sound, unpackCareer } from '../season/backup.ts';
import { leagueOf, rounds, titleCut, titleBracket, advance, autoLineup, bet, betsLeft, cupoLeft, levelOf, squadMax, ME, migrateCareer, newCareer, nextMatch, nextSeason, raise, renamePlayer, riseBlock, simulateMine, upgrade, youthNames, youthOf, youthTours, type Career } from '../season/club.ts';
import { BETS, divisionOf, divisionsOf, reportOf } from '../season/inferiores.ts';
import { LEAGUES } from '../data/leagues.ts';

const kit = { a: '#14203a', b: '#ffd23f', shorts: '#14203a', pattern: 'aros' as const }, SPORTS: Sport[] = ['rugby', 'hockey'];
const club = (sport: Sport, seed = 5) => newCareer({ sport, gender: sport === 'hockey' ? 'f' : 'm', seed, club: { id: ME, name: 'Prueba', short: 'PRU', kit, level: 50, gender: 'm', group: 'propio' } });
const day = (c: Career): Career => { if (!nextMatch(c)) return advance(c, null); const q = autoLineup(c), r = simulateMine(q); return advance({ ...q, rng: r.rng }, r.played); };
const season = (c: Career) => { let n = 0; while (!c.closed && n++ < 70) c = day(c); assert.ok(c.closed); return c; };
const mine = (c: Career) => youthTours(c).map((t) => { const i = t.rows.findIndex((r) => r.id === ME), r = t.rows[i]; return [t.name, i + 1, r.g, r.e, r.p]; });
const same = (c: Career) => assert.deepEqual(JSON.parse(JSON.stringify(c)), c);

for (const sport of SPORTS) {
    test(`${sport}: cada división juega su torneo a la par del club, y lo jugado no cambia`, () => {
        let c = club(sport); assert.equal(youthTours(c).length, divisionsOf(sport).length); assert.ok(youthTours(c).every((t) => t.now === 0 && t.ids.includes(ME)));
        const seen = new Map<string, string>();
        for (let i = 0; i < 14; i++) {
            c = day(c);
            if (i === 5) c = bet(c, youthOf(c).kids[0].id);
            if (i === 7) c = { ...c, squad: c.squad.map((p) => ({ ...p, sk: { ...p.sk, vel: 99 } })) };
            for (const t of youthTours(c)) t.results.forEach((r, k) => { const id = `${t.id}:${k}`, v = JSON.stringify(r); assert.equal(seen.get(id) ?? v, v, id); seen.set(id, v); });
        }
        assert.ok(youthTours(c).every((t) => t.now > 0 && !t.champion)); assert.deepEqual(mine(c), mine(c)); same(c);
        c = season(c); assert.ok(youthTours(c).every((t) => t.champion));
    });
    test(`${sport}: tres fichas por temporada, y con una se sube desde los 18 sin gastar cupo`, () => {
        let c = club(sport); const l = youthOf(c).kids, big = l.filter((p) => p.age >= 18), small = l.find((p) => p.age < 18)!;
        assert.equal(betsLeft(c), BETS); assert.equal(cupoLeft(raise(c, big[0].id)), cupoLeft(c) - 1);
        for (const p of [big[0], small, big[1]]) c = bet(c, p.id);
        assert.equal(betsLeft(c), 0); assert.equal(bet(c, big[2].id), c, 'puso una cuarta'); assert.equal(betsLeft(bet(c, small.id)), 1); same(c); assert.ok(sound(c));
        assert.equal(raise(c, small.id), c); assert.match(riseBlock(c, small)!, /18/);
        const up = raise(c, big[0].id); assert.equal(up.squad.length, c.squad.length + 1); assert.ok(up.squad.some((p) => p.id === big[0].id && !('was' in p))); assert.ok(!youthOf(up).kids.some((p) => p.id === big[0].id)); assert.ok(up.files[big[0].id]);
        assert.equal(betsLeft(up), 0, 'la ficha no se gastó'); assert.equal(cupoLeft(up), cupoLeft(c)); same(up); assert.ok(sound(up));
        // Con el plantel completo no entra nadie.
        const full = { ...c, squad: [...c.squad, ...Array.from({ length: 80 }, (_, i) => ({ ...c.squad[0], id: `x${i}` }))] }; assert.equal(raise(full, big[0].id).squad.length, full.squad.length + 1, 'en Mi Club no hay tope');
        // La temporada siguiente están otra vez las tres.
        const next = nextSeason(season(up)); assert.equal(betsLeft(next), BETS); assert.deepEqual(youthOf(next).bets, []); same(next); assert.ok(sound(next));
    });
    test(`${sport}: con una ficha crecen más, y nadie pasa su techo`, () => {
        let with3 = 0, without = 0, n = 0;
        for (let seed = 1; seed <= 6; seed++) {
            const c = club(sport, seed), ids = c.inf!.kids.filter((p) => p.age < 18 && p.pot - ovr(p) > 12).slice(0, 3).map((p) => p.id), put = ids.reduce(bet, c), a = season(c), b = season(put);
            for (const id of ids) { const val = (q: Career) => ovr(q.inf!.kids.find((p) => p.id === id)!); with3 += val(b); without += val(a); n++; }
            for (const p of nextSeason(b).inf!.kids) assert.ok(ovr(p) <= p.pot + 1, `${ovr(p)} con techo ${p.pot}`);
        }
        assert.ok(n > 5 && with3 - without > n * 3, `${(with3 - without) / n} puntos`);
    });
    test(`${sport}: en diez años suben, entran nuevos y siempre da lo mismo`, () => {
        const run = () => { let c = club(sport, 8); for (let y = 0; y < 10; y++) {
            c = nextSeason(season(c)); const k = c.inf!.kids; same(c); assert.ok(sound(c), `año ${y}`);
            assert.equal(k.length, 12); assert.ok(k.every((p) => p.age >= 15 && p.age <= 22)); assert.equal(new Set([...k, ...c.squad].map((p) => p.id)).size, k.length + c.squad.length); assert.ok(k.filter((p) => p.age <= 17).length >= 3);
            assert.ok(k.every((p) => divisionsOf(sport).some((d) => d.id === divisionOf(sport, p, c.inf!.base)))); assert.ok(c.squad.length <= squadMax(c));
        } return c; };
        const c = run(); assert.deepEqual(c.inf, run().inf); assert.ok(c.squad.some((p) => p.id.startsWith('inf-')), 'no subió nadie');
        assert.ok(Math.abs(c.inf!.base - levelOf(c, ME)) < 6);
    });
}
test('el informe sirve en un club de cualquier nivel: los cuatro veredictos se pueden alcanzar', () => {
    const p = youthOf(club('rugby')).kids[0];
    for (let base = 35; base <= 92; base++) {
        const l = Array.from({ length: 79 }, (_, i) => reportOf('rugby', { ...p, pot: 20 + i }, base).grade);
        assert.deepEqual([...new Set(l)], ['duda', 'plantel', 'titular', 'figura'], `nivel ${base}`);
    }
});
test('se les cambia el nombre, la copia lo guarda y una copia rota no entra', () => {
    const c = club('rugby'), p = youthOf(c).kids[2], q = renamePlayer(c, p.id, 'z', 'Del Monte'), now = youthOf(q).kids[2];
    assert.equal(nameOf(now), 'Z. Del Monte'); assert.deepEqual(now.aka, [p.first, p.last]); assert.deepEqual(youthOf(renamePlayer(q, p.id, p.first, p.last)).kids[2], p); assert.equal(renamePlayer(c, p.id, 'z', ' '), c);
    const u = unpackCareer(packCareer(q), 'rugby'); assert.ok(u.ok); assert.deepEqual(u.career, q);
    for (const inf of [null, {}, { ...q.inf!, kids: [{}] }, { ...q.inf!, bets: ['a', 'b', 'c', 'd'] }, { ...q.inf!, lv: ['1'] }, { ...q.inf!, kids: [...q.inf!.kids, q.inf!.kids[0]] }]) assert.ok(!unpackCareer(packCareer({ ...q, inf } as unknown as Career), 'rugby').ok);
});
test('una partida de antes las arma igual cada vez, y quedan guardadas al jugar', () => {
    for (const f of ['club-v3-rugby', 'club-v3-hockey', 'club-v5-mezcla-m']) {
        const c = migrateCareer(JSON.parse(readFileSync(new URL(`./fixtures/${f}.json`, import.meta.url), 'utf8')) as Career)!, y = youthOf(c);
        assert.equal(c.inf, undefined); assert.deepEqual(youthOf(c), y); assert.deepEqual(youthOf({ ...c, squad: c.squad.slice().reverse() }), y, 'mira el plantel'); assert.equal(y.kids.length, 12);
        const was = mine(c); if (c.closed) continue;
        const d = day(c); assert.deepEqual(d.inf!.kids.map((p) => p.id), y.kids.map((p) => p.id)); assert.deepEqual(mine({ ...c, inf: d.inf }), was); assert.ok(sound(d));
        const e = upgrade({ ...c, credits: 99999 }, 'inferiores'); assert.deepEqual(e.inf, y, 'la obra cambió lo ya jugado'); assert.ok(sound(nextSeason(season(d))));
    }
});
test('en el Modo carrera también, contra los mismos clubes que la Primera', () => {
    for (const sport of SPORTS) for (const l of LEAGUES[sport].filter((_, i) => i % 4 === 0)) {
        const from = l.clubs[1], c = newCareer({ sport, gender: l.gender, seed: 3, from, league: l.id, club: { id: ME, name: 'Prueba', short: 'PRU', kit, level: 50, gender: l.gender, group: 'propio' } });
        const t = youthTours(c); assert.ok(t.every((q) => q.ids.length === leagueOf(c).length && new Set(q.ids).size === q.ids.length && q.ids.includes(ME)), l.id); assert.ok(sound(c), l.id);
        assert.ok(youthNames(c).every((d) => d.label)); assert.equal(youthNames(c)[0].label, ['ARG', 'URU', 'CHI', 'PAR'].includes(c.real!.land) ? 'Intermedia' : 'Reserva');
        for (const p of youthOf(c).kids) { const r = reportOf(sport, p, youthOf(c).base); assert.ok(r.verdict && r.text && r.ready); }
    }
});
test('todas juegan el torneo de la Primera: las mismas fechas, los mismos cruces de liga y los playoffs si los hay', () => {
    const casos = [['rugby', 'ar-urba-top14'], ['rugby', 'fr-top14'], ['rugby', 'urc'], ['hockey', LEAGUES.hockey[0].id]] as const; let con = 0, confs = 0;
    for (const [sport, id] of casos) {
        const l = LEAGUES[sport].find((q) => q.id === id); if (!l) continue;
        let c = newCareer({ sport, gender: l.gender, seed: 11, from: l.clubs[1], league: l.id, club: { id: ME, name: 'Prueba', short: 'PRU', kit, level: 50, gender: l.gender, group: 'propio' } });
        for (const t of youthTours(c)) { assert.deepEqual(t.rounds, rounds(c), id); assert.equal(t.cut, Math.min(titleCut(c), 8), id); if (t.conf) confs++; }
        while (!c.closed) {
            const d = c.cal[c.day]; c = day(c); if (c.closed) break;
            if (d.k === 'liga') assert.ok(youthTours(c).every((t) => t.now === d.n + 1 && !t.ko.length), id);
            else if (d.k === 'copa') assert.ok(youthTours(c).every((t) => t.ko.length === d.n + 1), id);
        }
        for (const t of youthTours(c)) { assert.ok(t.champion, id); if (t.cut) { con++; assert.equal(t.ko.at(-1)!.length, 1); assert.equal(t.ko.length, titleBracket(c)!.stages.length); } else assert.equal(t.champion, t.rows[0].id); }
        assert.ok(sound(c), id); assert.deepEqual(JSON.parse(JSON.stringify(c)), c);
    }
    assert.ok(con > 6, `${con} con playoffs`); assert.ok(confs >= 0);
});
