/* Los treinta de cada división, subir y bajar, y los llamados a la selección juvenil. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findClub, ovr, STARTERS, type Sport } from '../data/model.ts';
import { packCareer, sound, unpackCareer } from '../season/backup.ts';
import { advance, autoLineup, bajar, bajarBlock, cupoLeft, deCasa, letGo, ME, newCareer, nextMatch, nextSeason, planteles, sell, sellBlock, setAuto, simulateMine, squadMax, subir, subirBlock, youthOf, type Career } from '../season/club.ts';
import { POR_DIVISION } from '../season/planteles.ts';
import { RISE_AGE, SUBEN } from '../season/inferiores.ts';
import { convocados, DEL_CLUB, DURA } from '../season/sub20.ts';

const start = (sport: Sport, from: string, league: string, pago?: 'am' | 'pro', seed = 3) => newCareer({ sport, gender: findClub(sport, from)!.gender, seed, from, league, club: { ...findClub(sport, from)! }, ...(pago ? { pago } : {}) });
const suelto = (sport: Sport, seed = 5) => newCareer({ sport, gender: 'm', seed, club: { id: ME, name: 'Prueba', short: 'PRU', kit: { a: '#14203a', b: '#ffd23f', shorts: '#14203a', pattern: 'aros' }, level: 50, gender: 'm', group: 'propio' } });
const day = (c: Career, arma = true): Career => { if (!nextMatch(c)) return advance(c, null); const q = arma ? autoLineup(c) : c, r = simulateMine(q); return advance({ ...q, rng: r.rng }, r.played); };
const entero = (c: Career, msg: string) => { assert.ok(sound(c), msg); assert.deepEqual(Object.keys(c.files).sort(), c.squad.map((p) => p.id).sort(), msg); assert.deepEqual(JSON.parse(JSON.stringify(c)), c, msg); };
const casos = (): [string, Career][] => [['urba', start('rugby', 'ar-casi', 'ar-urba-top14', 'am')], ['urba pro', start('rugby', 'ar-casi', 'ar-urba-top14', 'pro')], ['mi club', suelto('rugby')], ['hockey', suelto('hockey')]];

test('cada división tiene treinta, de su edad, con todos los puestos y nadie repetido', () => {
    for (const [n, c] of casos()) {
        const l = planteles(c), ids = l.flatMap((d) => d.l.map((f) => f.p.id)); assert.equal(new Set(ids).size, ids.length, n);
        for (const d of l) { assert.equal(d.l.length, POR_DIVISION, `${n} ${d.id}`); const top = Number(/\d+$/.exec(d.id)?.[0] ?? 99); assert.ok(d.l.every((f) => f.p.age <= top && f.p.pot >= ovr(f.p)), `${n} ${d.id}`); assert.ok(new Set(d.l.map((f) => f.p.pos)).size >= (c.sport === 'rugby' ? 9 : 4), `${n} ${d.id}`); }
        const media = l.map((d) => d.l.reduce((v, f) => v + ovr(f.p), 0) / d.l.length); assert.ok(media[0] > media[1] + 1.5 && media.at(-2)! > media.at(-1)!, `${n} ${media.map(Math.round)}`);
        const nombres = l.flatMap((d) => d.l.map((f) => `${f.p.first[0]} ${f.p.last}`)); assert.ok(new Set(nombres).size > nombres.length * 0.93, `${n}: ${nombres.length - new Set(nombres).size} repetidos`);
        assert.deepEqual(planteles(c), l);
    }
});
test('el año siguiente son los mismos, un año más grandes y con el mismo nombre', () => {
    let c = suelto('rugby'); const antes = new Map(planteles(c).flatMap((d) => d.l).map((f) => [f.p.id, f.p])); while (!c.closed) c = day(c); c = nextSeason(c);
    const l = planteles(c).flatMap((d) => d.l).filter((f) => f.de === 'plantel'), siguen = l.filter((f) => antes.has(f.p.id)); assert.ok(siguen.length > l.length * 0.55, `${siguen.length} de ${l.length}`);
    for (const f of siguen) { const q = antes.get(f.p.id)!; assert.equal(f.p.age, q.age + 1); assert.deepEqual([f.p.first, f.p.last, f.p.pos], [q.first, q.last, q.pos]); }
});
test('se sube desde la M19, con un tope por año, y el que subió no queda en los dos lados ni se vende', () => {
    for (const [n, a] of casos()) {
        let c = a; const l = planteles(c), chico = l.flatMap((d) => d.l).find((f) => f.p.age < RISE_AGE)!; assert.match(subirBlock(c, chico)!, /18/); assert.equal(subir(c, chico), c);
        for (let i = 0; i < SUBEN; i++) { const f = planteles(c)[i % 2].l.find((q) => q.de === 'plantel')!, b = subir(c, f); if (c.squad.length >= squadMax(c)) break; assert.equal(b.squad.length, c.squad.length + 1, n); assert.ok(!planteles(b).some((d) => d.l.some((q) => q.p.id === f.p.id))); assert.ok(planteles(b).every((d) => d.l.length === POR_DIVISION)); entero(b, n); c = b; }
        if (c.squad.length < squadMax(c)) { assert.equal(cupoLeft(c), 0); assert.match(subirBlock(c, planteles(c)[0].l.find((q) => q.de === 'plantel')!)!, /Ya subiste/); }
        const casa = c.squad.find(deCasa)!; if (!c.am) assert.ok(sellBlock(c, casa.id)); assert.equal(c.am ? sell(c, casa.id).credits : letGo(c, casa.id).credits, c.credits, 'subir gente daba plata');
    }
});
test('el que baja a la Intermedia se lleva su contrato, juega ahí y vuelve igual de entero', () => {
    for (const [n, a] of casos()) {
        let c = day(a); const p = c.squad.slice(STARTERS[c.sport]).find((q) => !bajarBlock(c, q.id)); if (!p) { assert.fail(`${n}: nadie puede bajar`); }
        assert.ok(bajarBlock(c, c.squad[0].id)); const ficha = c.files[p.id]; c = bajar(c, p.id); entero(c, n); assert.equal(planteles(c)[0].l.find((f) => f.p.id === p.id)!.de, 'primera'); assert.equal(planteles(c)[0].l.length, POR_DIVISION);
        const u = unpackCareer(packCareer(c), c.sport); assert.ok(u.ok, n); assert.deepEqual(u.career, c);
        for (let i = 0; i < 5; i++) c = day(c); const f = planteles(c)[0].l.find((q) => q.p.id === p.id)!; assert.ok(youthOf(c).abajo![0].f >= 4); c = subir(c, f); entero(c, n); assert.deepEqual([c.files[p.id].since, c.files[p.id].end], [ficha.since, ficha.end]); assert.equal(c.inf!.abajo, undefined);
        // Si nadie lo sube, vuelve solo al cerrar el año.
        c = autoLineup(c); const q = c.squad.slice(STARTERS[c.sport]).find((z) => !bajarBlock(c, z.id))!; if (!q) continue; c = bajar(c, q.id); while (!c.closed) c = day(c); assert.ok(c.squad.some((z) => z.id === q.id)); entero(c, n); entero(nextSeason(c), n);
    }
});
test('en automático suben y bajan solos, sin tocar titulares ni dejar un puesto corto, y siempre da lo mismo', () => {
    let subidas = 0, bajadas = 0;
    for (const [n, a] of casos()) {
        const run = () => { let c = setAuto(a, true); for (let y = 0; y < 2; y++) { while (!c.closed) { c = day(c); entero(c, `${n} ${c.season}/${c.day}`); assert.ok(c.squad.length <= squadMax(c) || c.closed, `${n}: ${c.squad.length}`); subidas += c.news.filter((q) => / sube a Primera:/.test(q)).length; bajadas += c.news.filter((q) => / baja a la /.test(q)).length; } c = nextSeason(c); entero(c, n); assert.equal(c.inf!.auto, 1); } return c; };
        assert.deepEqual(run(), run(), n);
    }
    assert.ok(subidas > 4 && bajadas > 4, `${subidas} subidas y ${bajadas} bajadas`);
    // A mano no se mueve nadie.
    let c = suelto('rugby'); while (!c.closed) { c = day(c); assert.ok(!c.news.some((q) => / sube a Primera:| baja a la /.test(q))); }
});
test('la selección juvenil llama según el país: a los clubes fuertes sí, a los flojos no, y vuelven mejores', () => {
    const clubes: [string, string][] = [['ar-casi', 'ar-urba-top14']]; let fueron = 0;
    for (const [from, league] of clubes) for (let seed = 1; seed <= 4; seed++) {
        let c = start('rugby', from, league, 'am', seed);
        while (!c.closed) {
            c = day(c); const s = c.inf!.sel; if (c.closed || !s?.left) continue; assert.ok(s.ids.length <= DEL_CLUB);
            for (const id of s.ids) { const f = planteles(c).flatMap((d) => d.l).find((q) => q.p.id === id)!; assert.ok(f.sel); assert.ok(f.p.age >= 18 && f.p.age <= 20); assert.match(subirBlock(c, f)!, /Sub 20/); /* El día que lo llaman todavía puede haber sido la figura. */ if (s.left < DURA) assert.ok(!c.inf!.dia?.some((q) => q.fig?.id === id)); }
            if (c.news.some((q) => /^Convocados a la Sub 20 de Argentina/.test(q))) fueron += s.ids.length;
        }
        assert.ok((c.inf!.sel?.v ?? 0) <= 2); assert.equal(nextSeason(c).inf!.sel, undefined);
    }
    assert.ok(fueron > 0, 'no llamaron a nadie');
    const p = { ...youthOf(suelto('rugby')).kids.find((k) => k.age === 19)! }, igual = (v: number) => () => v;
    assert.equal(convocados('rugby', 'm', [p], 'NZL', igual(56)).length, 0); assert.equal(convocados('rugby', 'm', [p], 'URU', igual(56)).length, 1); assert.equal(convocados('rugby', 'm', [{ ...p, age: 21 }], 'URU', igual(90)).length, 0); assert.equal(convocados('rugby', 'm', [{ ...p, from: 'URU' }], 'ARG', igual(56))[0].pais, findClub('rugby', 'nat-uru')!.name);
});
test('una partida de antes toma sus planteles y no cambian al seguir', () => {
    let c = suelto('rugby'); delete c.inf!.sem; const l = planteles(c); assert.ok(sound(c)); c = day(c); assert.deepEqual(planteles(c).map((d) => d.l.filter((f) => f.de === 'plantel').map((f) => f.p.id)), l.map((d) => d.l.filter((f) => f.de === 'plantel').map((f) => f.p.id)));
    while (!c.closed) c = day(c); assert.ok(Number.isFinite(nextSeason(c).inf!.sem));
    for (const inf of [{ ...c.inf!, auto: 2 }, { ...c.inf!, fuera: [1] }, { ...c.inf!, abajo: [{}] }, { ...c.inf!, sel: {} }]) assert.ok(!unpackCareer(packCareer({ ...c, inf } as unknown as Career), 'rugby').ok);
});
