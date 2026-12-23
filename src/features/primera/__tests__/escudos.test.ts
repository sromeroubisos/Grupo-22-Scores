import test from 'node:test';
import assert from 'node:assert/strict';
import { badgeOf, FIELDS, initials, ratio, SHAPES, suggest, SYMBOLS, TONES, TOPS } from '../data/badges.ts';
import { CLUBS, ovr, type Kit } from '../data/model.ts';
import { advance, clubOf, divisionName, hasPlayoffs, leagueOf, levelOf, ME, newCareer, nextMatch, nextSeason, rounds, simulateMine, standings, type Career } from '../season/club.ts';
import { packCareer, unpackCareer } from '../season/backup.ts';

const KIT: Kit = { a: '#0f4c5c', b: '#f2a541', shorts: '#0b2f3a', pattern: 'banda' };
const born = (land: string, seed = 7): Career => newCareer({ sport: 'rugby', gender: 'm', seed, league: 'sra', land, club: { id: ME, name: 'Halcones del Sur', short: 'HAL', kit: { ...KIT, badge: suggest('Halcones del Sur', KIT) }, level: 50, gender: 'm', group: 'propio' } });
const season = (c: Career): Career => { for (let n = 0; n < 120 && !c.closed; n++) { if (nextMatch(c)) { const q = simulateMine(c); c = advance({ ...c, rng: q.rng }, q.played); } else { const q = advance(c, null); if (q === c) break; c = q; } c.party = []; } return c; };

test('cada club tiene un escudo, siempre el mismo, y se lee', () => {
    for (const sport of ['rugby', 'hockey'] as const) for (const c of CLUBS[sport]) {
        const q = badgeOf(c.name, c.kit);
        assert.equal(q.key, badgeOf(c.name, c.kit).key); assert.ok(q.text.length > 0 && q.text.length <= 4, c.name);
        assert.ok(ratio(q.a, q.ink) >= 3, `${c.name}: ${q.a} ${q.ink}`); assert.notEqual(q.a.toLowerCase(), q.b.toLowerCase(), c.name);
    }
});
test('cualquier combinación del editor se lee, con cualquier camiseta', () => {
    const colors = ['#ffffff', '#000000', '#b3202c', '#ffd23f', '#808080', '#0f4c5c'];
    for (const a of colors) for (const b of colors) for (const tone of TONES) {
        const q = badgeOf('Club', { a, b, shorts: a, pattern: 'liso', badge: { shape: 'recto', field: 'liso', symbol: 'sigla', top: 'sigla', tone: tone.id } });
        assert.ok(ratio(q.a, q.ink) >= 3, `${a} ${b} ${tone.id}`); assert.equal(q.top, 'nada', 'las iniciales no van dos veces');
    }
});
test('el equipo B lleva el escudo del club y un escudo roto se repara', () => {
    assert.deepEqual(suggest('Tala', KIT), suggest('Tala "B"', KIT));
    const q = badgeOf('Tala', { ...KIT, badge: { shape: 'x', field: 'x', symbol: 'x', top: 'x', tone: 'x' } as never });
    for (const [l, v] of [[SHAPES, q.shape], [FIELDS, q.field], [SYMBOLS, q.symbol], [TOPS, q.top], [TONES, q.tone]] as const) assert.ok((l as readonly { id: string }[]).some((o) => o.id === v));
    assert.equal(initials('CASI'), 'CASI'); assert.equal(initials('Jockey Club de Rosario'), 'JR'); assert.equal(initials('Selknam'), 'SEL');
});
test('la franquicia entra al Super Rugby Américas como una más', () => {
    const c = born('CHI');
    assert.equal(leagueOf(c).length, 8); assert.match(divisionName(c.div, c), /Super Rugby Am/); assert.ok(hasPlayoffs(c));
    assert.equal(rounds(c).length, 14); assert.ok(rounds(c).every((r) => r.length === 4 && r.flat().includes(ME)), 'nadie queda libre');
    assert.ok(c.squad.every((p) => p.from === 'CHI')); assert.equal(c.ut, null);
    const avg = leagueOf(c).filter((id) => id !== ME).reduce((v, id) => v + levelOf(c, id), 0) / 7;
    assert.ok(Math.abs(levelOf(c, ME) - avg) < 4, `${levelOf(c, ME)} contra ${avg}`);
    assert.ok(born('ARG').squad.every((p) => ovr(p) > 40));
});
test('la franquicia juega tres temporadas, no desciende, y la misma semilla da lo mismo', () => {
    let c = born('URU'), d = born('URU');
    for (let n = 1; n <= 3; n++) {
        c = season(c); d = season(d); assert.ok(c.closed, `la temporada ${n} termina`); assert.deepEqual(c, d);
        assert.equal(standings(c).length, 8); c = nextSeason(c); d = nextSeason(d);
        assert.ok(leagueOf(c).includes(ME) && leagueOf(c).length === 8); assert.equal(c.season, n + 1);
    }
    const back = unpackCareer(packCareer(c), 'rugby'); assert.ok(back.ok); assert.deepEqual(clubOf(c, ME).kit.badge, suggest('Halcones del Sur', KIT));
});
