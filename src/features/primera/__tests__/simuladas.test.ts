/* Los puntajes de lo simulado: a todos los que jugaron, siempre iguales, parejos entre puestos y sin cambiar el resultado. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEAGUES } from '../data/leagues.ts';
import { CLUBS, findClub, toMatchTeam, type Sport } from '../data/model.ts';
import { createRng } from '../../career/engine/random.ts';
import { sound } from '../season/backup.ts';
import { advance, ME, newCareer, nextMatch, puntosSimulados, simulateMine, type Career } from '../season/club.ts';
import { quick } from '../season/league.ts';
import { HECHOS } from '../season/scorers.ts';
import { puntosDe } from '../season/simuladas.ts';

const arranca = (sport: Sport): Career => { const l = LEAGUES[sport].find((q) => q.gender === 'm' && !q.up && q.clubs.length > 8)!, id = l.clubs[1]; return newCareer({ sport, gender: 'm', club: findClub(sport, id)!, from: id, league: l.id, seed: 9 } as Parameters<typeof newCareer>[0]); };
for (const sport of ['rugby', 'hockey'] as const) {
    test(`${sport}: al simular, todos los que jugaron tienen su puntaje y queda guardado`, () => {
        let c = arranca(sport); for (let k = 0; k < 6;) {
            if (!nextMatch(c)) { c = advance(c, null); continue; } k++;
            const q = simulateMine(c), { played } = q; assert.deepEqual(simulateMine(c), q); assert.deepEqual(Object.keys(played.notas!).sort(), played.ids);
            for (const v of Object.values(played.notas!)) assert.ok(v >= 3 && v <= 10);
            const [a, b] = puntosSimulados(c, played.result, played.relevos), mios = played.result.h === ME ? a : b, otros = mios === a ? b : a; assert.ok(otros.length >= (sport === 'rugby' ? 15 : 11)); for (const f of mios) assert.equal(f.nota, played.notas![f.id]);
            assert.equal(mios.reduce((v, f) => v + f.n, 0), Object.values(played.goals).reduce((v, n) => v + n, 0));
            // Lo mismo que dicen las tablas.
            for (const [id, ...n] of played.result.nu!.l) n.forEach((v, i) => assert.equal(v, Math.round(mios.find((f) => f.id === id)!.q[HECHOS[i]])));
            const was = Object.fromEntries(played.ids.map((id) => [id, c.files[id]?.ul?.length ?? 0])), n = advance({ ...c, rng: q.rng }, played); for (const p of n.squad) if (played.ids.includes(p.id)) assert.equal(n.files[p.id].ul!.length, was[p.id] + 1);
            c = n;
        }
        assert.ok(sound(c)); assert.ok(c.squad.every((p) => !c.files[p.id]?.yr), 'lo simulado no se mezcla con lo hecho en la cancha');
    });
    test(`${sport}: los puntajes salen parejos entre puestos, y el que gana saca más`, () => {
        const l = CLUBS[sport].filter((q) => q.gender === 'm' && q.group !== 'sel').slice(0, 60).map((q) => toMatchTeam(sport, q)), rng = createRng(7), by: Record<string, number[]> = {}, gana: number[] = [], pierde: number[] = [], m = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
        for (let i = 0; i < 400; i++) { const a = l[i % 60], b = l[(i * 7 + 1) % 60]; if (a.id === b.id) continue; const r = quick(sport, a.id, b.id, 60, 60, rng); for (const f of puntosDe(sport, r, [a, b], i).flat()) { (by[f.pos] ??= []).push(f.nota!); if (r.hs !== r.as) (r.hs > r.as === (f.side === 0) ? gana : pierde).push(f.nota!); } }
        for (const [pos, v] of Object.entries(by)) { assert.ok(Math.abs(m(v) - 6.5) < 0.35, `${pos}: ${m(v)}`); assert.ok(v.filter((x) => x >= 8.5).length / v.length < 0.06, pos); } assert.ok(m(gana) > m(pierde) + 0.6);
    });
}
