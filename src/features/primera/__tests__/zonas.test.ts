import test from 'node:test';
import assert from 'node:assert/strict';
import { deOtros, leagueZone, titleZone, tono, type Zone } from '../season/zones.ts';

const at = (league: string, n: number, cut: number, up = 0, down = 0) => Array.from({ length: n }, (_, i) => leagueZone({ sport: 'rugby', league, n, cut, up, down, to: 'Primera A' }, i));
test('Cada puesto dice lo que se juega', () => {
    assert.deepEqual(at('sra', 8, 6).map((z) => z?.kind), ['playoff', 'playoff', 'playoff2', 'playoff2', 'playoff2', 'playoff2', undefined, undefined]);
    const fr = at('top14', 14, 4, 0, 1); assert.equal(fr[0]!.label, 'Playoffs: semifinal · Champions Cup'); assert.deepEqual(fr[5], { kind: 'copa', label: 'Champions Cup' }); assert.deepEqual(fr[8], { kind: 'copa', label: 'Challenge Cup' }); assert.deepEqual(fr[13], { kind: 'baja', label: 'Descenso' });
    assert.equal(titleZone(0, 0), null);
});

test('al mirar otra liga argentina se ve la clasificación al Interior, juegues lo que juegues', () => {
    for (const path of [undefined, 'pais', 'america', 'liga', 'europa', 'final'] as const) for (const league of ['ar-centro-top10', 'ar-litoral-top10', 'ar-oeste-oro', 'ar-noa-a', 'ar-nea-a', 'ar-pampeana-a']) {
        const l = Array.from({ length: 8 }, (_, i) => leagueZone({ sport: 'rugby', league, n: 8, cut: 4, up: 0, down: 1, ...deOtros({ path }, league) }, i)?.label ?? '');
        assert.ok(l.some((q) => q.includes('Torneo del Interior')), `${league} ${path}`);
    }
});

test('los colores: naranja y rojo solo para lo malo, y dos copas no comparten color', () => {
    const l: Zone[] = [{ kind: 'ascenso', label: 'Ascenso' }, { kind: 'playoff', label: 'Play-out por el ascenso' }, { kind: 'copa', label: 'Torneo del Interior A' }, { kind: 'copa', label: 'Torneo del Interior B' }, { kind: 'baja', label: 'Play-out por la permanencia' }, { kind: 'baja', label: 'Descenso' }];
    assert.deepEqual(l.map((z) => tono(z, l)), ['ascenso', 'playoff2', 'copa', 'copa2', 'riesgo', 'baja']);
});
