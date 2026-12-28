import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultTactics, makeSquad, type MatchTeam } from '../data/model.ts';
import { emptyInput, feed, type Body, type Difficulty, type Input, type Side } from '../match/core.ts';
import { originalLeague } from '../data/leagues.ts';
import { ligaConContrato, LIGAS_CON_CONTRATO } from '../data/profesional.ts';
import { RELOJ, RugbyMatch, type Place } from '../match/rugby.ts';
import { advance, autoLineup, conContrato, expiring, ME, newCareer, nextMatch, nextSeason, simulateMine, type Career } from '../season/club.ts';

const team = (id: string): MatchTeam => { const tactics = defaultTactics('rugby'); return { id, name: id, short: id, kit: { a: '#ffffff', b: '#000000', shorts: '#000000', pattern: 'liso' }, players: makeSquad('rugby', id, 70, 'm', tactics.formation), tactics, stadium: 1 }; };
type In = { setPlace(k: string, t: Side, x: number, z: number): void; goneDead(k?: object): void; mejorPara(c: Body): Body | null; adv: unknown; brought: unknown; broughtBy: unknown };
const fresh = (seed: number, difficulty: Difficulty = 'normal', human: Side | -1 = 0) => new RugbyMatch(team('A'), team('B'), { seed, seconds: 360, difficulty, human });

/** Patea viendo la aguja en `en` medios verdes: el toque llega un instante después. La mira queda donde se pida. */
const patea = (seed: number, en: number, yaw = 0, wind = 0): Place => {
    const m = fresh(seed), i = emptyInput(), at = m.att(0); (m as unknown as In).setPlace('pen', 0, at * 20, 0);
    const p = m.placeKick!; p.air = [0, wind]; p.yaw = yaw;
    for (let k = 0; k < 60 * 40 && p.stage < 3; k++) {
        const v = m.meter?.v ?? 1, half = m.meter?.reloj?.half ?? 1; let b = false;
        if (p.stage === 0) b = p.t > 0.4; else if (p.pw === undefined) b = p.stage === 1 && v > p.need + 0.08; else if (p.stage === 1) b = v <= en * half - RELOJ.back * RELOJ.lag;
        feed(i.b, b); m.step(i);
    }
    return p;
};
test('a los palos: en el verde sale adonde apuntaste y fuera del verde no entra nunca', () => {
    for (let s = 1; s < 9; s++) {
        assert.equal(patea(s, 0).good, true, `centro ${s}`); assert.equal(patea(s, 0.6).good, true, `verde ${s}`);
        // Ni con la mira corrida ni con el viento a favor del error.
        for (const yaw of [-0.12, -0.06, 0, 0.06, 0.12]) for (const w of [-6, 0, 6]) { const p = patea(s, 1.6, yaw, w); assert.equal(p.good, false, `afuera ${s} ${yaw} ${w}`); }
    }
});
test('la zona verde cambia con la distancia, el ángulo y la dificultad', () => {
    const verde = (d: Difficulty, x: number, z: number) => { const m = fresh(3, d); (m as unknown as In).setPlace('pen', 0, m.att(0) * x, z); return m.placeKick!.half; };
    assert.ok(verde('normal', 35, 0) > verde('normal', 8, 0) * 1.4); assert.ok(verde('normal', 35, 0) > verde('normal', 35, 30) * 1.2); assert.ok(verde('facil', 25, 0) > verde('leyenda', 25, 0) * 2);
});
test('la pelota que se va por el fondo da a elegir: scrum donde la patearon o salida de 22', () => {
    for (const [boton, fase] of [['a', 'scrum'], ['b', 'restart']] as const) {
        const m = fresh(4), g = m as unknown as In, i = emptyInput(), at = m.att(1); for (let k = 0; k < 200; k++) m.step(i);
        g.adv = null; g.brought = null; g.broughtBy = null; m.ball.holder = -1; m.ball.x = at * 61; m.ball.z = 5;
        g.goneDead({ team: 1, x0: at * 10, z0: 4, kind: 'punt', bounced: true, lx: 0, lz: 0, t: 1, T: 1 });
        for (let k = 0; k < 600 && !m.choices; k++) m.step(i);
        assert.deepEqual(m.choices?.map((c) => c.id), ['scrum', 'veintidos']); for (let k = 0; k < 30; k++) m.step(i);
        feed((i as Input)[boton], true); m.step(i); assert.equal(m.phase, fase); assert.equal(m.poss, 0);
    }
});
test('al defender se toma al que está más cerca de la pelota', () => {
    const m = fresh(6, 'normal', 1), i = emptyInput(); let n = 0;
    for (let k = 0; k < 60 * 120 && n < 12; k++) {
        m.step(i); const c = m.bodies[m.ball.holder]; if (m.phase !== 'play' || c?.team !== 0 || k % 20) continue;
        const q = (m as unknown as In).mejorPara(c); if (!q) continue; n++;
        const lejos = (b: Body) => Math.hypot(b.x - c.x, b.z - c.z), min = Math.min(...m.bodies.filter((b) => b.team === 1 && b.i !== m.ctl && b.lock <= 0 && b.out <= 0 && b.anim !== 'bind').map(lejos));
        assert.ok(lejos(q) <= min + 3.5, `${lejos(q)} contra ${min}`);
    }
    assert.ok(n >= 6);
});
test('el que entra lleva su número de suplente y no el del que sale', () => {
    const m = fresh(7), b = m.bodies.find((q) => q.team === 0 && q.slot === 1)!; assert.equal(m.dorsal(b), 2);
    const S = 15, k = m.teams[0].players.findIndex((_, i) => i >= S && m.canEnter(m.teams[0].players[i])); assert.ok(m.substitute(0, 1, k)); assert.equal(m.dorsal(b), k + 1); assert.equal(b.num, 1, 'el puesto no cambia');
    assert.equal(m.dorsal(m.bodies.find((q) => q.team === 1 && q.slot === 1)!), 2);
});

const kit = { a: '#14203a', b: '#ffd23f', shorts: '#14203a', pattern: 'aros' as const };
const juega = (c: Career): Career => { let n = 0; while (!c.closed && n++ < 60) { if (!nextMatch(c)) { c = advance(c, null); continue; } const q = autoLineup(c), r = simulateMine(q); c = advance({ ...q, rng: r.rng }, r.played); } return c; };
test('en las divisiones amateurs no hay contratos: nadie se va por no firmar', () => {
    let c = newCareer({ sport: 'rugby', gender: 'm', seed: 9, club: { id: ME, name: 'Prueba', short: 'PRU', kit, level: 50, gender: 'm', group: 'propio' } }); assert.equal(conContrato(c), false);
    for (let y = 0; y < 3 && !conContrato(c); y++) {
        c = juega(c); assert.equal(expiring(c).length, 0); c = nextSeason(c); assert.ok(!c.news.some((q) => q.includes('sin contrato')));
        // Si asciende al profesionalismo no se le vencen todos a la vez.
        assert.ok(c.squad.every((p) => c.files[p.id].end >= c.season)); assert.ok(c.squad.filter((p) => c.files[p.id].end === c.season).length <= Math.ceil(c.squad.length * 0.7));
    }
});
test('la lista de ligas con contrato: existen todas, y lo demás es amateur', () => {
    for (const id of LIGAS_CON_CONTRATO) assert.ok(originalLeague('rugby', id), id);
    const de = (id: string) => ligaConContrato('rugby', id, originalLeague('rugby', id)!.clubs);
    for (const id of ['top14', 'fr-nacional-2', 'en-nacional-1', 'jpn-d3', 'urc', 'sra']) assert.equal(de(id), true, id);
    for (const id of ['ar-urba-top14', 'fr-federal-1a', 'en-nacional-2-este', 'ie-1a', 'sc-premier', 'nz-auckland-premier', 'za-varsity-cup']) assert.equal(de(id), false, id);
    // Una armada a mano vale lo que valen sus clubes.
    const pro = originalLeague('rugby', 'top14')!.clubs, am = originalLeague('rugby', 'ar-urba-top14')!.clubs;
    assert.equal(ligaConContrato('rugby', 'mia-1', [...pro.slice(0, 6), ...am.slice(0, 2)]), true); assert.equal(ligaConContrato('rugby', 'mia-1', [...pro.slice(0, 2), ...am.slice(0, 6)]), false);
    assert.equal(ligaConContrato('hockey', 'met-d', []), false);
});
