/* Cambiar cuántos clubes tiene la liga de una carrera, y que Difícil sea difícil aunque tu plantel sea mejor. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyDivisions, LEAGUES, partOf, tops } from '../data/leagues.ts';
import { defaultTactics, findClub, makeSquad, type MatchTeam } from '../data/model.ts';
import { seArrima } from '../match/adapt.ts';
import { DIFFICULTIES, CPU, emptyInput } from '../match/core.ts';
import { createMatch } from '../match/run.ts';
import { apodar, llamar, advance, clubOf, editTour, ME, newCareer, nextSeason, shapeOfTour, standings, under, type Career } from '../season/club.ts';
import type { Edit } from '../season/real.ts';
import { juntar } from '../season/mi-liga.ts';
import { sound } from '../season/backup.ts';

const open = (league: string, seed = 4) => { const l = LEAGUES.rugby.find((q) => q.id === league)!, id = l.clubs[1]; return newCareer({ sport: 'rugby', gender: 'm', club: findClub('rugby', id)!, from: id, league, seed }); };
const edit = (c: Career, o: Partial<Edit>): Edit => { const q = shapeOfTour(c); return { league: q.league, fmt: { laps: q.laps as 1 | 2, cut: q.cut }, add: [], out: [], ...o }; };
const go = (c: Career, n = 400) => { for (let i = 0; i < n && !c.closed; i++) c = advance(c, null); return c; };
const whole = (c: Career) => c.divs.flat().slice().sort();

test('con la temporada empezada, los que faltan ascienden de la división de abajo al año siguiente', () => {
    const c = go(open('ar-urba-top14'), 3), n = c.divs[c.div].length, low = under(c)!, q = editTour(c, edit(c, { size: n + 2 }));
    assert.equal(q.divs[q.div].length, n); assert.equal(shapeOfTour(q).extra, 2);
    const end = go(q), next = nextSeason(end), i = c.div; assert.equal(next.divs[i].length, n + 2); assert.deepEqual(whole(next), whole(c)); assert.equal(new Set(next.divs.flat()).size, next.divs.flat().length);
    const fresh = next.divs[i].filter((id) => !end.divs[i].includes(id)); assert.ok(fresh.length >= 2 && fresh.every((id) => low.ids.includes(id)));
    assert.ok(standings(next).length > 0 || next.day === 0); assert.ok(go(next).closed); assert.equal(nextSeason(go(next)).divs[i].length, n + 2, 'el tamaño nuevo queda');
});
test('achicarla baja a los peores, nunca de más y sin que se pierda ninguno', () => {
    const c = go(open('ar-urba-top14'), 3), n = c.divs[c.div].length, end = go(editTour(c, edit(c, { size: n - 2 }))), table = standings(end).map((r) => r.id), next = nextSeason(end);
    assert.equal(next.divs[c.div].length, n - 2); assert.deepEqual(whole(next), whole(c)); if (table.indexOf(ME) < n - 4) assert.ok(next.divs[c.div].includes(ME));
    for (const id of table.slice(0, 5)) assert.ok(next.divs[c.div].includes(id), clubOf(end, id).name);
});
test('hacer ascender a uno elegido: sube aunque termine último, y la liga queda con uno más', () => {
    const c = go(open('ar-urba-top14'), 3), n = c.divs[c.div].length;
    for (const id of under(c)!.ids.slice(0, 3)) { const next = nextSeason(go(editTour(c, edit(c, { add: [id], size: n + 1 })))); assert.ok(next.divs[c.div].includes(id)); assert.equal(next.divs[c.div].length, n + 1); assert.deepEqual(whole(next), whole(c)); }
});
test('antes de la primera fecha vale enseguida, y el calendario es el de esa cantidad', () => {
    const c = open('ar-urba-top14'), n = c.divs[c.div].length, q = editTour(c, edit(c, { size: n + 2, fmt: { laps: 1, cut: 4 } }));
    assert.equal(q.divs[q.div].length, n + 2); assert.ok(q.cal.filter((d) => d.k === 'liga').length >= n + 1); assert.deepEqual(whole(q), whole(c)); assert.ok(go(q).closed);
    assert.equal(under(open('top14')) === null, open('top14').divs.length < 2);
});
test('varias divisiones abajo: también crece, y cada una conserva lo mínimo', () => {
    let seen = 0;
    for (const l of LEAGUES.rugby.filter((q) => q.gender === 'm')) { const kids = LEAGUES.rugby.filter((q) => q.up === l.id); if (kids.length < 2) continue; const c = open(l.id); if (!shapeOfTour(c) || c.real!.noa) continue; const low = under(c); if (!low || low.up < 1 || c.divs[c.div].length >= 20) continue; seen++; const q = editTour(c, edit(c, { size: c.divs[c.div].length + 1 })); assert.equal(q.divs[q.div].length, c.divs[c.div].length + 1, l.name); assert.ok(q.divs.every((d) => !d.length || d.length >= 4)); assert.deepEqual(whole(q), whole(c)); }
    console.log(`ligas con varias abajo: ${seen}`);
});
test('en Difícil y Leyenda el rival más flojo se arrima; el mejor no se toca, y nunca pasa al tuyo', () => {
    for (const d of ['facil', 'normal'] as const) assert.equal(seArrima(d, 80, 60), 0);
    for (const d of ['dificil', 'leyenda'] as const) { assert.equal(seArrima(d, 60, 80), 0); assert.ok(seArrima(d, 80, 60) > 10 && 60 + seArrima(d, 80, 60) < 80); }
    assert.equal(seArrima('extremo', 80, 60), 20); // te empareja del todo, sin pasarte
    for (const s of ['rugby', 'seven', 'hockey'] as const) for (const k of ['speed', 'tackle', 'brain'] as const) { const T = CPU[s]; DIFFICULTIES.slice(1).forEach(({ id }, i) => assert.ok(T[DIFFICULTIES[i].id][k] < T[id][k], `${s} ${k} ${id}`)); }
});
test('atacar a un plantel mejor cuesta más; contra uno igual o peor no cambia nada', () => {
    const side = (id: string, level: number): MatchTeam => { const tactics = defaultTactics('rugby'); return { id, name: id, short: id, kit: { a: '#ffffff', b: '#000000', shorts: '#000000', pattern: 'liso' }, players: makeSquad('rugby', id, level, 'm', tactics.formation), tactics, stadium: 1 }; };
    const gap = (mine: number, his: number, human: 0 | -1 = 0) => (createMatch('rugby', side('A', mine), side('B', his), { seed: 3, seconds: 300, difficulty: 'normal', human }) as unknown as { brecha(t: number): number }).brecha(0);
    assert.equal(gap(50, 35), 0); assert.ok(gap(50, 50) < 0.03); assert.ok(gap(35, 50) > 0.08); assert.ok(gap(35, 65) > gap(35, 50)); assert.equal(gap(35, 65, -1), 0, 'entre dos máquinas no corre');
});
test('un pase lo corta el que está en el camino y de frente: de espaldas, lejos o pasado de largo, nunca', () => {
    const side = (id: string): MatchTeam => { const tactics = defaultTactics('rugby'); return { id, name: id, short: id, kit: { a: '#ffffff', b: '#000000', shorts: '#000000', pattern: 'liso' }, players: makeSquad('rugby', id, 65, 'm', tactics.formation), tactics, stadium: 1 }; };
    type B = { x: number; z: number; vx: number; vz: number; dir: number; lock: number; i: number };
    const cut = (where: 'frente' | 'espaldas' | 'lejos' | 'pasado') => {
        let n = 0;
        for (let s = 0; s < 150; s++) {
            const m = createMatch('rugby', side('A'), side('B'), { seed: s, seconds: 300, difficulty: 'normal', human: -1 }) as unknown as { bodies: B[]; poss: number; ball: { x: number; y: number; z: number; holder: number }; pass: unknown; notice: { text: string } | null; att(t: number): number; enterPlay(): void; throwTo(a: B, b: B): void; stepPass(i: unknown): void }, at = m.att(0);
            m.bodies.forEach((b, i) => { b.x = -at * 40; b.z = (i % 15) * 2 - 14; b.vx = b.vz = 0; });
            const [c, to, d] = [m.bodies[9], m.bodies[11], m.bodies[27]]; m.enterPlay(); m.poss = 0;
            c.x = 0; c.z = -6; to.x = -at * 2; to.z = 6; m.ball.x = 0; m.ball.z = -6; m.ball.y = 1; m.ball.holder = c.i; m.throwTo(c, to);
            const still = () => { d.x = at * (where === 'lejos' ? 2.5 : 0.1); d.z = 0; d.vx = where === 'pasado' ? at * 5 : 0; d.vz = 0; d.dir = (at > 0) === (where === 'espaldas') ? 0 : Math.PI; d.lock = 0; };
            for (let k = 0; k < 120 && m.pass; k++) { still(); m.stepPass(emptyInput()); }
            if (m.notice?.text === 'Intercepción') n++;
        }
        return n;
    };
    const front = cut('frente'); assert.ok(front > 15 && front < 90, `de frente ${front} de 150`); assert.equal(cut('lejos'), 0);
    for (const q of ['espaldas', 'pasado'] as const) { const v = cut(q); assert.ok(v < front / 3, `${q} ${v}, de frente ${front}`); }
});

/** Una pirámide de cuatro divisiones, la primera de 30 y con Apertura y Clausura. */
function grande(club: number) {
    const P = juntar('rugby', tops('rugby', 'm').filter((q) => partOf(q.zone) === 'Argentina').map((q) => q.id)), N = [30, 16, 14, 14], id = (i: number) => `mia-can-${i}`; let at = 0;
    applyDivisions('rugby', N.map((n, i) => ({ id: id(i), name: `Liga Uno, ${i + 1}`, zone: 'Argentina', gender: 'm' as const, up: i ? id(i - 1) : null, swap: i ? 2 : 0, down: null, clubs: P.slice(at, (at += n)), ...(i ? {} : { fmt: { laps: 1 as const, cut: 8, dos: true } }) })));
    return newCareer({ sport: 'rugby', gender: 'm', club: findClub('rugby', P[club])!, from: P[club], league: id(0), seed: 6 });
}
test('de 30 a 14: quedan los 14 primeros de la anual, los demás bajan en cadena y nadie se pierde', () => {
    for (const k of [0, 29]) {
        const c = go(grande(k), 3), q = editTour(c, edit(c, { size: 14 })); assert.equal(shapeOfTour(q).extra, -16);
        const end = go(q), table = standings(end).map((r) => r.id), next = nextSeason(end), yo = table.indexOf(ME);
        assert.deepEqual(next.divs.map((d) => d.length), [14, 16, 14, 30]); assert.deepEqual(whole(next), whole(c)); assert.deepEqual(next.divs[0].slice().sort(), table.slice(0, 14).sort());
        // Los de la 15 a la 30 quedan en la segunda, que también conserva su tamaño; los de la segunda bajan un escalón.
        assert.ok(table.slice(14).every((id) => next.divs[1].includes(id))); assert.ok(end.divs[1].every((id) => !next.divs[0].includes(id)));
        assert.equal(next.div, yo < 14 ? 0 : 1); assert.equal(end.closed!.pasa ?? end.closed!.move, yo < 14 ? 0 : 1); console.log('puesto', yo + 1, 'división', next.div + 1);
        assert.ok(go(next).closed); assert.deepEqual(nextSeason(go(next)).divs.map((d) => d.length), [14, 16, 14, 30]);
        // Y de vuelta a 30: suben de abajo, también en cadena.
        const otra = go(next, 2), mas = nextSeason(go(editTour(otra, { ...edit(otra), league: 'mia-can-0', fmt: { laps: 1, cut: 8 }, size: 30 }))); assert.deepEqual(mas.divs.map((d) => d.length), [30, 16, 14, 14]); assert.deepEqual(whole(mas), whole(c));
    }
    applyDivisions('rugby', []);
});
test('el nombre de una división cambia enseguida, también en lo ya jugado, y no mueve nada más', () => {
    const c = nextSeason(go(open('ar-urba-top14'))), t = c.real!.tiers[c.div], q = llamar(c, t.id, ' Liga del Río '); assert.equal(q.real!.tiers[q.div].name, 'Liga del Río');
    assert.equal(JSON.stringify(q).replaceAll('"Liga del Río"', JSON.stringify(t.name)), JSON.stringify(c)); assert.equal(q.history[0].rec!.liga.t, 'Liga del Río'); assert.ok(sound(q));
    assert.equal(llamar(c, t.id, ''), c); const other = c.real!.tiers.find((x) => x.id !== t.id)!; assert.equal(llamar(c, t.id, other.name), c); assert.equal(nextSeason(go(q)).real!.tiers[c.div].name, 'Liga del Río');
    const a = apodar(q, 'Top 14', 'Liga Francesa'); assert.deepEqual(a.nombres, { 'Top 14': 'Liga Francesa' }); assert.ok(sound(a)); assert.equal(apodar(a, 'Top 14', 'Top 14').nombres, undefined); assert.ok(!sound({ ...a, nombres: { x: 3 } as never }));
});
