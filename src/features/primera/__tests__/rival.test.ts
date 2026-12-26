/* El rival de la semana: quién toca, a qué nivel juega y el premio. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRng, hashSeed } from '../../career/engine/random.ts';
import { especial } from '../data/especiales.ts';
import { CLUBS, findClub, nameOf, ovr, teamLevel, type Gender, type Sport } from '../data/model.ts';
import { sound } from '../season/backup.ts';
import { advance, clubOf, levelOf, ME, newCareer, shopOf, shownIn, simulateMine, squadMax, type Career } from '../season/club.ts';
import { quick, type Result } from '../season/league.ts';
import { packRange } from '../season/packs.ts';

import { EDGE, endRival, prizeBlock, RIVAL_PRIZES, rivalBlock, rivalId, rivalLabel, rivalOf, rivalPending, rivalPicks, rivalPitch, rivalsFor, rivalStrength, takeRival } from '../season/rival.ts';
import { weekOf } from '../season/weekly.ts';

const W = weekOf('2026-12-26')!, BRANCHES: [Sport, Gender][] = [['rugby', 'm'], ['rugby', 'f'], ['hockey', 'm'], ['hockey', 'f']];
const born = (sport: Sport = 'rugby', gender: Gender = 'm', extra: Partial<Parameters<typeof newCareer>[0]> = {}): Career => newCareer({ sport, gender, club: { ...CLUBS[sport].find((q) => q.gender === gender)!, name: 'Los Ceibos', squad: undefined }, seed: 7, ...extra });
const win: Result = { h: ME, a: 'x', hs: 20, as: 10, ht: 2, at: 1, w: 0 }, lose: Result = { ...win, hs: 10, as: 20, w: 1 };

test('cada semana hay un rival, pasan todos antes de repetir y existen de verdad', () => {
    for (const [sport, gender] of BRANCHES) {
        const l = rivalsFor(sport, gender); assert.equal(new Set(l).size, l.length);
        for (const id of l) assert.equal((especial(id) ?? findClub(sport, id))?.gender, gender, id);
        for (let w = W; w < W + 60; w++) { assert.equal(rivalOf(sport, gender, w), rivalOf(sport, gender, w)); assert.equal(new Set(l.map((_, k) => rivalOf(sport, gender, w + k))).size, l.length); }
        assert.ok(l.includes(rivalOf(sport, gender, -3)));
    }
});

test('un club parejo le gana cerca de 45 de cada 100', () => {
    for (const sport of ['rugby', 'hockey'] as const) {
        const rng = createRng(hashSeed(`rival:${sport}`)), N = 40000; let n = 0;
        for (let k = 0; k < N; k++) if (quick(sport, ME, 'x', 60, 60 + EDGE[sport], rng, true).w === 0) n++;
        assert.ok(Math.abs(n / N - 0.45) < 0.015, `${sport}: ${n / N}`);
    }
});

test('todos entran a la cancha con el nivel justo, en todas las ramas y también en Europa', () => {
    for (const c of [...BRANCHES.map(([s, g]) => born(s, g)), born('rugby', 'm', { region: 'eu' as never })]) {
        const was = JSON.stringify(c), gap = new Set<number>();
        c.squad[0].energy = 40;
        rivalsFor(c.sport, c.gender).forEach((_, k) => {
            const { home, away, see } = rivalPitch(c, W + k); assert.equal(home.id, ME); assert.equal(away.id, rivalId(c, W + k)); assert.ok(away.players.length >= 15);
            assert.ok(home.players.every((p) => p.energy === 100));
            const mine = teamLevel(c.sport, home.players, home.tactics.formation), his = teamLevel(c.sport, away.players, away.tactics.formation);
            gap.add(Math.round((his - mine) * 10) / 10); assert.ok(Math.abs(his - mine - EDGE[c.sport]) < 1, `${c.sport} ${c.gender} ${away.name}: ${his - mine}`);
            assert.ok(Math.abs(see(his) - shownIn(c)(rivalStrength(c))) <= 2, away.name);
        });
        c.squad[0].energy = 100; assert.equal(JSON.stringify(c), was);
    }
});

test('ganarle da tres para elegir, siempre los mismos, y no toca nada más', () => {
    for (const [sport, gender] of BRANCHES) {
        const c = born(sport, gender), was = JSON.stringify(c), d = endRival(c, W, win); assert.equal(JSON.stringify(c), was);
        assert.equal(endRival(c, W, lose), c); assert.deepEqual(endRival(c, W, win), d); assert.equal(JSON.stringify({ ...d, riv: undefined }), JSON.stringify({ ...c, riv: undefined }));
        const l = rivalPicks(d), { from, to } = packRange(d.riv!.pack!, shopOf(d)), see = shownIn(d); assert.equal(l.length, 3); assert.equal(new Set(l.map(nameOf)).size, 3);
        for (const p of l) { assert.ok(!c.squad.some((q) => nameOf(q) === nameOf(p))); assert.ok(see(ovr(p)) >= from - 1 && see(ovr(p)) <= to + 1, `${sport} ${see(ovr(p))} fuera de ${from}-${to}`); }
        assert.ok(rivalPending(d)); assert.ok(sound(JSON.parse(JSON.stringify(d))));
        const e = takeRival(d, l[1].id), p = e.squad.at(-1)!; assert.equal(nameOf(p), nameOf(l[1])); assert.equal(e.squad.length, c.squad.length + 1);
        assert.ok(e.files[p.id].cap! > 0 && e.files[p.id].hold! > 0); assert.equal(e.credits, c.credits); assert.equal(e.rng, c.rng);
        assert.equal(rivalPending(e), false); assert.equal(e.riv!.got, nameOf(p)); assert.equal(takeRival(e, l[0].id), e); assert.ok(sound(e));
    }
});

test('no se ofrece a uno que ya está en un sobre abierto o con la inicial del nombre', () => {
    const c = endRival(born(), W, win), l = rivalPicks(c), in1 = { ...c, ut: { ...c.ut!, open: { id: 'bronce', cards: [l[0]] } } } as Career;
    assert.ok(!rivalPicks(in1).some((p) => nameOf(p) === nameOf(l[0]))); assert.equal(rivalPicks(in1).length, l.length - 1);
    const in2 = { ...c, squad: [...c.squad, { ...l[1], id: 'z', first: l[1].first.slice(0, 1) }] }; assert.ok(!rivalPicks(in2).some((p) => nameOf(p) === nameOf(l[1])));
});

test('sin lugar el premio espera, también al pasar la fecha', () => {
    let c = born(); const l = rivalPicks(c = endRival(c, W, win)).map(nameOf), full = { ...c, squad: [...c.squad, ...Array.from({ length: squadMax(c) - c.squad.length }, (_, k) => ({ ...c.squad[0], id: `z${k}` }))] };
    assert.ok(rivalBlock(full)); assert.equal(takeRival(full, rivalPicks(full)[0].id), full); assert.ok(rivalPending(full));
    const q = simulateMine(c), d = advance({ ...c, rng: q.rng }, q.played); assert.deepEqual(rivalPicks(d).map(nameOf), l);
    // Con uno pendiente, otra semana no lo pisa.
    assert.equal(endRival(d, W + 1, win), d);
});

test('una vez por semana, sin volver el reloj atrás y con tope por temporada', () => {
    let c = born();
    const go = (w: number) => { const n = c.squad.length; c = endRival(c, w, win); if (rivalPending(c)) c = takeRival(c, rivalPicks(c)[0].id); return c.squad.length - n; };
    assert.equal(go(W), 1); assert.equal(go(W), 0); assert.equal(go(W - 1), 0); assert.ok(prizeBlock(c, W) && prizeBlock(c, W - 1)); assert.equal(prizeBlock(c, W + 1), null);
    let n = 1; for (let k = 1; k < 30; k++) n += go(W + k); assert.equal(n, RIVAL_PRIZES);
    // En la temporada que sigue hay premios otra vez, pero no por las semanas de antes.
    c = { ...c, season: c.season + 1 }; assert.equal(go(W + 29), 0); assert.equal(go(W + 30), 1);
});

test('la línea de Inicio y las partidas que no son de Mi Club', () => {
    const c = born(); assert.deepEqual(rivalLabel(c, W), { title: 'Rival de la semana', sub: clubOf(c, rivalId(c, W)).name, soft: true }); assert.equal(rivalLabel(c, null), null);
    const d = endRival(c, W, win); assert.equal(rivalLabel(d, W)!.title, 'Elegí a tu jugador'); assert.equal(rivalLabel(d, W)!.soft, false); assert.equal(rivalLabel(takeRival(d, rivalPicks(d)[0].id), W)!.soft, true);
    const no = { ...c, ut: null }; assert.equal(rivalLabel(no, W), null); assert.equal(endRival(no, W, win), no); assert.ok(levelOf(c, ME) < rivalStrength(c));
});
