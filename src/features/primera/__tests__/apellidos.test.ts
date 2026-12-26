/* Los apellidos de los jugadores: ninguno queda como el de verdad, se leen sin inicial, las partidas de antes se ponen al día y un complemento cambia solo lo que se lee. */
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { limar, ponerApodos } from '../data/apellidos.ts';
import { armarBase, leerBase } from '../data/base.ts';
import { genteAlDia } from '../data/gente.ts';
import { LEGENDS } from '../data/legends.ts';
import { boardName, claveOf, findClub, nameOf, toMatchTeam, type Player } from '../data/model.ts';
import { allSquads } from '../data/squads.ts';
import { advance, migrateCareer, newCareer, nextMatch, renamePlayer, simulateMine, ME, type Career } from '../season/club.ts';
import { cardOf, readCard } from '../season/carta.ts';

afterEach(() => ponerApodos());
const start = () => newCareer({ sport: 'rugby', gender: 'm', club: { ...findClub('rugby', 'ar-casi')! }, from: 'ar-casi', league: 'ar-urba-top14', seed: 4 });
const day = (c: Career) => { const m = nextMatch(c), s = m && (m.h === ME || m.a === ME) ? simulateMine(c) : null; return advance(s ? { ...c, rng: s.rng } : c, s?.played ?? null); };

test('cambia una sola letra, siempre la misma, y se sigue reconociendo', () => {
    for (const [de, a] of [['Lomu', 'Limu'], ['Pérez', 'Párez'], ['de Allende', 'de Ollende'], ['O’Connell', 'O’Cinnell'], ['McCaw', 'McCow'], ['Quesada', 'Quasada'], ['Lynch', 'Linch'], ['van Wyk', 'van Wik']]) assert.equal(limar(de), a);
    for (const w of ['Duckham', 'Pinet', 'Virga', 'Butcher', 'Hill', 'Noguera']) { const x = limar(w); assert.equal(x.length, w.length); assert.equal([...x].filter((c, i) => c !== w[i]).length, 1); assert.doesNotMatch(x, /^(Dick|Pene|Verga|Bitch|Hell$|Nig)/); }
});
test('en el juego se lee el apellido solo, y la inicial si el nombre lo escribió una persona', () => {
    for (const p of toMatchTeam('rugby', findClub('rugby', 'nat-nzl')!).players) { assert.equal(nameOf(p), p.last); assert.doesNotMatch(boardName(p), /^\p{L}\. /u); }
    assert.ok(LEGENDS.some((q) => nameOf(q) === 'Limu')); assert.ok(!LEGENDS.some((q) => q.last === 'Lomu')); const c = start(), p = c.squad[0]; assert.equal(nameOf(renamePlayer(c, p.id, 'z', 'Prueba').squad[0]), 'Z. Prueba');
});
test('una partida de antes pasa a los apellidos de hoy, sin otro cambio', () => {
    const hoy = start(), known = new Map(allSquads().map((q) => [`${q.first}/${q.last}`, q])); let n = 0;
    // Un apellido que con una vocal cambiada da el de hoy.
    const antes = (l: string) => { for (let i = 0; i < l.length; i++) for (const v of 'aeiouáéíóúAEIOU') { const w = l.slice(0, i) + v + l.slice(i + 1); if (w !== l && limar(w) === l) return w; } return null; };
    const vieja = structuredClone(hoy); vieja.squad = vieja.squad.map((p) => { const w = known.has(`${p.first}/${p.last}`) && antes(p.last); if (!w || known.has(`${p.first}/${w}`)) return p; n++; return { ...p, last: w }; });
    assert.ok(n > 10, `${n}`); assert.deepEqual(migrateCareer(vieja)!.squad.map((p) => p.last), hoy.squad.map((p) => p.last)); assert.equal(genteAlDia(hoy), hoy);
    const p = vieja.squad.find((q, i) => q.last !== hoy.squad[i].last)!, k = `${p.first} ${p.last}`, now = `${p.first} ${limar(p.last)}`;
    assert.deepEqual(genteAlDia({ gone: { 'ar-casi': [k, 'X Y'] } }), { gone: { 'ar-casi': [now, 'X Y'] } });
    assert.deepEqual(genteAlDia({ ...p, last: 'Mío', aka: [p.first, p.last] } as Player).aka, [p.first, limar(p.last)]);
    const carta = cardOf(hoy.squad.find((q) => q.id === p.id)!)!; assert.deepEqual(readCard('rugby', 'm', { ...carta, l: p.last }), carta);
});
test('un complemento cambia lo que se lee y nada de lo que se guarda', () => {
    const c = start(), p = c.squad.find((q) => /^\p{L}\d*$/u.test(q.first))!, t = armarBase('rugby', 'Los míos', { edits: [], teams: [], divisions: [], nombres: { 'ar-casi': ['Otro', 'OTR'] }, jugadores: { [`${p.first}/${p.last}`]: 'Q/Distinto' } }), r = leerBase(t); assert.ok(r.ok);
    const sin = JSON.stringify(day(c)); ponerApodos(r.base.jugadores); assert.equal(nameOf(p), 'Q. Distinto'); assert.equal(boardName(p), 'Q. Distinto'); assert.notEqual(claveOf(p), nameOf(p));
    const con = day(c); assert.deepEqual(con.squad, (JSON.parse(sin) as Career).squad); assert.equal(con.rng, (JSON.parse(sin) as Career).rng); ponerApodos(); assert.equal(nameOf(p), p.last);
    assert.ok(!leerBase(t.replace('Q/Distinto', '<b>')).ok); assert.ok(!leerBase(t.replace('Q/Distinto', 'Q/<b>')).ok);
});
