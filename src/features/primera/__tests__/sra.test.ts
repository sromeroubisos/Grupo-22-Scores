import assert from 'node:assert/strict';
import { test } from 'node:test';
import { awayKit, boardName, CLUBS, findClub, lum, nameOf, ovr, PATTERNS, teamLevel, toMatchTeam, toSevenTeam, type Kit } from '../data/model.ts';
import { SRA_KITS, SRA_LEVELS, SRA_SQUADS } from '../data/sra2027.ts';
import { newCareer } from '../season/club.ts';
import { packCareer, sound, unpackCareer } from '../season/backup.ts';

const club = (id: string) => findClub('rugby', id)!;
const real = (id: string) => new Set(Object.values(SRA_SQUADS[id]).flatMap((l) => l!.map((p) => `${p.first} ${p.last}`)));

test('las franquicias argentinas salen con su plantel 2027, cada uno en su puesto y sin repetir', () => {
    for (const id of Object.keys(SRA_SQUADS)) for (const t of [toMatchTeam('rugby', club(id)), toSevenTeam(club(id))]) {
        const all = t.players.map((p) => `${p.first} ${p.last}`); assert.equal(new Set(all).size, all.length, id);
        for (const p of t.players) { assert.ok(real(id).has(`${p.first} ${p.last}`), `${id}: ${p.first} ${p.last}`); assert.ok(SRA_SQUADS[id][p.pos]!.some((q) => q.last === p.last && q.first === p.first)); assert.ok(!Array.isArray(p.from)); }
    }
    assert.equal(toMatchTeam('rugby', club('club-dogos-xv')).players[14].last, 'Siler');
});

test('los equipos quedan parejos, con el campeón arriba, y cada jugador con su valoración', () => {
    const lv = Object.values(SRA_LEVELS); assert.equal(lv.length, 7); assert.ok(Math.max(...lv) === 75 && Math.min(...lv) > 66); assert.equal(club('club-pampas').level, Math.max(...lv)); assert.ok(SRA_LEVELS['club-selknam'] > SRA_LEVELS['club-penarol-rugby']);
    for (const id of Object.keys(SRA_SQUADS)) for (const t of [toMatchTeam('rugby', club(id)), toSevenTeam(club(id))]) for (const p of t.players) {
        const q = SRA_SQUADS[id][p.pos]!.find((k) => k.last === p.last && k.first === p.first)!; assert.ok(Math.abs(ovr(p) - q.ovr) <= 1, `${id} ${p.last} ${ovr(p)} ${q.ovr}`); assert.equal(p.age, q.age); assert.ok(p.pot >= ovr(p)); if (q.tag === 'j') assert.ok(p.pot - ovr(p) >= 12);
    }
    const up = toMatchTeam('rugby', club('club-pampas'), 85), at = toMatchTeam('rugby', club('club-pampas')); assert.ok(Math.abs(teamLevel('rugby', up.players, 'xv') - teamLevel('rugby', at.players, 'xv') - 10) < 1.5);
});

test('los nombres no mueven la fuerza del equipo', () => {
    for (const id of Object.keys(SRA_SQUADS)) { const t = toMatchTeam('rugby', club(id)); assert.ok(Math.abs(teamLevel('rugby', t.players, 'xv') - club(id).level) < 3, `${id} ${teamLevel('rugby', t.players, 'xv')}`); assert.ok(t.players.every((p) => ovr(p) > 30)); }
});

test('el Modo carrera con una franquicia arranca con 26 jugadores de verdad y se guarda entero', () => {
    for (const id of Object.keys(SRA_SQUADS)) {
        const c = newCareer({ sport: 'rugby', gender: 'm', club: { ...club(id) }, from: id, league: 'sra', seed: 5 }), all = c.squad.map((p) => `${p.first} ${p.last}`);
        assert.equal(all.length, 26); assert.equal(new Set(all).size, 26, id); assert.ok(all.every((n) => real(id).has(n)), id); assert.ok(sound(c));
        const r = unpackCareer(packCareer(c), 'rugby'); assert.ok(r.ok && JSON.stringify(r.career) === JSON.stringify(c));
    }
});

test('los de los planteles se nombran con el apellido, y con la inicial los inventados y los que escribió alguien', () => {
    for (const first of ['J', 'J2', 'Á', '']) assert.equal(nameOf({ first, last: 'Pérez Rachel' }), 'Pérez Rachel'); assert.equal(nameOf({ first: 'Juan Cruz', last: 'Pérez Rachel' }), 'J. Pérez Rachel'); assert.equal(nameOf({ first: 'Juan Cruz', last: 'Pérez Rachel', ini: 1 }), 'J. Pérez Rachel'); assert.equal(nameOf({ first: '', last: 'Soler' }), 'Soler'); assert.equal(nameOf({ first: 'ángel', last: 'Ríos', ini: 1 }), 'Á. Ríos');
    assert.deepEqual([['Nicolás', 'Revol Pitt'], ['Gino', 'Di Capua'], ['Ana', 'De la Torre Gómez'], ['Mateo', 'Soler']].map(([first, last]) => boardName({ first, last, ini: 1 })), ['N. Revol', 'G. Di Capua', 'A. De la Torre', 'M. Soler']);
});

test('las siete llevan su camiseta y la alternativa de verdad cuando se confunden', () => {
    const hex = /^#[0-9a-f]{6}$/, ok = (k: Kit) => { for (const v of [k.a, k.b, k.shorts, k.c, k.d, k.collar, k.cuff, k.side, k.sock]) assert.ok(v === undefined || hex.test(v), v); assert.ok(PATTERNS.some((p) => p.id === k.pattern)); };
    assert.equal(Object.keys(SRA_KITS).length, 7);
    for (const [id, k] of Object.entries(SRA_KITS)) { assert.deepEqual(club(id).kit, k); ok(k); if (k.alt) ok(k.alt); }
    const k = (id: string) => club(id).kit;
    assert.equal(awayKit(k('club-dogos-xv'), k('club-tarucas')), k('club-tarucas').alt); assert.equal(awayKit(k('club-selknam'), k('club-pampas')), k('club-pampas').alt);
    assert.equal(awayKit(k('club-dogos-xv'), k('club-capibaras-xv')), k('club-capibaras-xv'));
    assert.ok(CLUBS.rugby.filter((c) => !SRA_KITS[c.id] && c.group !== 'sel').every((c) => !c.kit.alt));
});

test('las selecciones juegan con la suya, y si se confunden la visitante va de blanco', () => {
    const k = (id: string) => club(`nat-${id}`).kit, away = (h: string, a: string) => awayKit(k(h), k(a));
    // Francia de azul y los All Blacks de negro, también contra un verde.
    for (const h of ['rsa', 'irl', 'arg', 'eng', 'wal']) assert.equal(away(h, 'fra'), k('fra'), h);
    for (const h of ['rsa', 'irl', 'aus', 'arg', 'fij']) assert.equal(away(h, 'nzl'), k('nzl'), h);
    assert.equal(away('irl', 'sco'), k('sco'));
    for (const [h, a] of [['sco', 'fra'], ['ita', 'fra'], ['nzl', 'fra'], ['fra', 'nzl'], ['irl', 'rsa'], ['fra', 'usa'], ['wal', 'can'], ['wal', 'geo'], ['jpn', 'esp']]) assert.equal(away(h, a).a, '#f4f4f4', `${a} en ${h}`);
    // Ninguna selección oscura termina de rojo o amarillo por cambiar.
    const sel = CLUBS.rugby.filter((c) => c.group === 'sel');
    for (const h of sel) for (const a of sel) { const q = awayKit(h.kit, a.kit); if (q !== a.kit && lum(a.kit.a) < 0.5) assert.ok(lum(q.a) > 0.85 || lum(h.kit.a) > 0.5, `${a.id} en ${h.id}: ${q.a}`); }
});
