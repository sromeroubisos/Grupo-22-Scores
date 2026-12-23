import test from 'node:test';
import assert from 'node:assert/strict';
import { leagueZone, titleZone } from '../season/zones.ts';

const at = (league: string, n: number, cut: number, up = 0, down = 0) => Array.from({ length: n }, (_, i) => leagueZone({ sport: 'rugby', league, n, cut, up, down, to: 'Primera A' }, i));
test('Cada puesto dice lo que se juega', () => {
    assert.deepEqual(at('sra', 8, 6).map((z) => z?.kind), ['playoff', 'playoff', 'playoff2', 'playoff2', 'playoff2', 'playoff2', undefined, undefined]);
    const fr = at('top14', 14, 4, 0, 1); assert.equal(fr[0]!.label, 'Playoffs: semifinal · Champions Cup'); assert.deepEqual(fr[5], { kind: 'copa', label: 'Champions Cup' }); assert.deepEqual(fr[8], { kind: 'copa', label: 'Challenge Cup' }); assert.deepEqual(fr[13], { kind: 'baja', label: 'Descenso' });
    assert.equal(titleZone(0, 0), null);
});
