import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findClub } from '../data/model.ts';
import { clubCup } from '../season/clubcups.ts';
import { advanceCup, cupGame, cupRounds, enRev, finish, newCup, order, playCup, type Cup } from '../season/cups.ts';
import { winnerOf } from '../season/league.ts';

const nueva = (comp: string, me: string, seed = 5) => newCup({ mode: 'relampago', comp, sport: 'rugby', gender: 'm', me: findClub('rugby', me)!, difficulty: 'normal', seconds: 120, seed });
const fin = (c: Cup) => { for (let i = 0; i < 40 && !c.champion; i++) c = playCup(c); assert.ok(c.champion); return c; };
/** Las siete fechas de las placas de la UAR, partido por partido. */
const N: Record<string, string> = { T: 'tala-rugby-club', E: 'estudiantes-de-parana', S: 'santa-fe-r-c', U: 'tucuman-rugby-club', G: 'gimnasia-y-esgrima-de-rosario', A: 'cordoba-athletic-club', N: 'club-universitario-de-cordoba', C: 'curne', D: 'duendes-r-c', L: 'club-la-tablada', J: 'jockey-club-de-rosario', O: 'los-tordos-rugby-club', K: 'jockey-club-cordoba', R: 'crai', M: 'san-martin-de-villa-maria', H: 'huirapuca' };
const FECHAS = ['TC EN SA UG DH LM JR OK', 'CG AU NS TE HK RO MJ DL', 'EC ST UN GA LH JD OM KR', 'CA NG TU ES HR MK DO LJ', 'SC UE GT AN JH OL KD RM', 'CN TA EG SU HM DR LK JO', 'UC GS AE NT OH KJ RL MD'];

test('el Interior A tiene las zonas y las siete fechas oficiales de 2027', () => {
    const c = nueva('c-tdi-a', 'ar-duendes-r-c');
    assert.deepEqual(cupRounds(c), FECHAS.map((f) => f.split(' ').map((p) => [`ar-${N[p[0]]}`, `ar-${N[p[1]]}`])));
    const e = fin(c); assert.deepEqual(e.ko.map((k) => k.pairs.length), [4, 2, 1]);
    for (const g of e.groups) assert.equal(e.ko[0].pairs.flat().filter((id) => g.includes(id)).length, 4);
    for (const [a, b] of e.ko[0].pairs) assert.notEqual(e.groups[0].includes(a), e.groups[0].includes(b));
    assert.equal(order(e).length, 16); assert.deepEqual(advanceCup(e).groups, c.groups);
});
test('un club que no está entra en el lugar del más flojo, sin mover el fixture', () => {
    const c = nueva('c-tdi-a', 'ar-lince-rugby-club'), of = clubCup('c-tdi-a')!.zonas!;
    assert.equal(c.groups.flat().filter((id, i) => id !== of.flat()[i]).length, 1); assert.ok(c.groups.flat().includes(c.me)); assert.equal(cupRounds(c).length, 7); fin(c);
});
test('una copa guardada con los cuatro grupos de antes se termina igual', () => {
    const c = nueva('c-tdi-a', 'ar-duendes-r-c'), l = c.groups.flat(), v: Cup = { ...c, groups: [0, 4, 8, 12].map((i) => l.slice(i, i + 4)), advance: 2, results: [], ko: [] };
    assert.equal(cupRounds(v).length, 3); assert.equal(order(fin(v)).length, 16);
});
test('las reválidas del B se juegan primero, con el local que corresponde', () => {
    let won = 0, lost = 0;
    for (let seed = 1; seed <= 12; seed++) {
        const c = nueva('c-tdi-b', 'ar-neuquen-r-c', seed); assert.ok(enRev(c)); assert.equal(c.groups.length, 0);
        const g = cupGame(c)!; assert.deepEqual([g.h, g.a, g.label, g.knockout], ['ar-neuquen-r-c', 'ar-universitario-de-rosario', 'Reválida', true]);
        assert.deepEqual(c.rev!.pairs[2], ['ar-ipr-sporting', 'ar-liceo-rugby-club']);
        const e = fin(c); assert.equal(e.groups.flat().length, 16); assert.equal(new Set(e.groups.flat()).size, 16); assert.ok(e.rev!.results.every((r) => e.groups.flat().includes(winnerOf(r)))); assert.equal(order(e).length, 20);
        if (e.groups.flat().includes(e.me)) won++; else { lost++; assert.equal(finish(e), 'Perdiste la reválida'); }
        assert.deepEqual(JSON.parse(JSON.stringify(e)), e); assert.ok(enRev(advanceCup(e)));
    }
    assert.ok(won && lost, `${won} ${lost}`);
});
test('el que no juega la reválida la encuentra resuelta', () => {
    const c = nueva('c-tdi-b', 'ar-marista-rugby-club'); assert.ok(!enRev(c)); assert.equal(c.rev!.results.length, 4); assert.equal(c.groups.length, 4); assert.equal(cupGame(c)!.label.slice(0, 7), 'Fecha 1');
});
