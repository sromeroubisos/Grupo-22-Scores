import assert from 'node:assert/strict';
import { test } from 'node:test';
import { teamLevel } from '../data/model.ts';
import { M20_SQUADS } from '../data/squads.m20.generated.ts';
import { M20_TEAMS, youthLevel, youthSquad } from '../season/m20.ts';

const plantel = (id: string, year: number, comp = 'r-m20') => youthSquad(comp, 'rugby', 'm', `nat-${id.toLowerCase()}`, year, youthLevel(id), 'xv');
const suyos = (id: string) => new Set([...M20_SQUADS[id].matchAll(/([^,;/]+)\/([^,;/]+)\/\d\d\/\d\d/g)].map((m) => `${m[1]} ${m[2]}`));

test('las selecciones M20 salen con su plantel de 2026, en edad y con su nivel', () => {
    for (const id of M20_TEAMS) {
        const l = plantel(id, 2027), son = suyos(id);
        assert.ok(l.filter((p) => son.has(`${p.first} ${p.last}`)).length >= 21, id);
        assert.ok(l.every((p) => p.age >= 18 && p.age <= 20), id);
        assert.equal(new Set(l.map((p) => `${p.first} ${p.last}`)).size, l.length, id);
        assert.ok(Math.abs(teamLevel('rugby', l, 'xv') - youthLevel(id)) <= 3, `${id} ${teamLevel('rugby', l, 'xv')} ${youthLevel(id)}`);
    }
});
test('al año siguiente quedan los que tienen edad y al tercero ya son otros', () => {
    const son = suyos('ARG'), cuantos = (y: number) => plantel('ARG', y).filter((p) => son.has(`${p.first} ${p.last}`)).length;
    assert.ok(cuantos(2028) > 0 && cuantos(2028) < cuantos(2027));
    assert.equal(cuantos(2030), 0);
    for (const y of [2028, 2029]) assert.ok(plantel('ARG', y).every((p) => p.age >= 18 && p.age <= 20));
});
test('los M18 son inventados siempre', () => {
    const l = plantel('ARG', 2027, 'r-m18europa'), son = suyos('ARG');
    assert.ok(l.every((p) => p.age < 19 && !son.has(`${p.first} ${p.last}`)));
});
