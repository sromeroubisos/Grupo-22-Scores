import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { findClub, ovr, SKILL_KEYS, type Player, type Sport } from '../data/model.ts';
import { sound } from '../season/backup.ts';
import { aLaVara, advance, answer, cheer, conContrato, keepCards, levelOf, ME, mejorar, mejorarBlock, migrateCareer, newCareer, nextMatch, nextSeason, openPack, simulateMine, standings, takings, wages, type Career } from '../season/club.ts';
import { conMejoras, cual, cuantas, opciones, SUBE_MAX, sinMejoras, sortear, suena } from '../season/mejoras.ts';
import { DILEMMAS } from '../season/decisions.ts';
import { objetivosOf } from '../season/weekly.ts';
import { bajo, subo } from '../season/parejo.ts';

const mine = (sport: Sport = 'rugby', seed = 4): Career => ({ ...newCareer({ sport, gender: 'm', club: { ...findClub(sport, sport === 'rugby' ? 'ar-hindu-club' : 'ho-m-geba') ?? findClub('rugby', 'ar-hindu-club')!, name: 'Mío' }, seed }), credits: 200_000 });
const year = (c: Career) => { for (let i = 0; i < 120 && !c.closed; i++) { while (c.party.length) c = cheer(c); if (c.bid) c = answer(c, 'rechazar'); const n = nextMatch(c), q = n ? simulateMine(c) : null; c = advance(q ? { ...c, rng: q.rng } : c, q?.played ?? null); } while (c.party.length) c = cheer(c); assert.ok(c.closed); return c; };

test('cada sobre trae una mejora además de los cinco, y queda guardada', () => {
    for (const sport of ['rugby', 'hockey'] as const) {
        let c = mine(sport); assert.equal(c.ut!.mej!.length, 2, 'arranca con dos para cualquier cosa'); for (let n = 3; n <= 6; n++) { const o = openPack(c, 'bronce'); assert.equal(o.ut!.open!.cards.length, 5); assert.ok(suena(o.ut!.open!.mej)); c = keepCards(o); assert.equal(c.ut!.mej!.length, n); assert.ok(sound(c)); }
        assert.ok(new Set(c.ut!.mej).size > 1); assert.deepEqual(openPack(mine(sport), 'bronce').ut!.mej, openPack(mine(sport), 'bronce').ut!.mej);
    }
});
test('con el Centro de entrenamiento se elige entre más habilidades, y en el último nivel entre todas', () => {
    for (let n = 1; n <= 4; n++) assert.equal(opciones(sortear('a', n)).length, n); assert.equal(opciones(sortear('a', 5)).length, SKILL_KEYS.length);
    assert.equal(suena('pie-man'), true); for (const x of ['', 'nada', 3, null, 'pie-xx']) assert.equal(suena(x), false);
    // Se gasta la que menos elección da.
    const [a, b] = SKILL_KEYS; assert.equal(cual([`${a}-${b}`, a], a), 1); assert.equal(cual([a], b), -1); assert.equal(cuantas([`${a}-${b}`, a], a), 2);
});
test('el usuario decide a quién: sube un punto, se gasta una, y hay un tope por carta', () => {
    const k = SKILL_KEYS[0], recien = mine(), base: Career = { ...recien, ut: { ...recien.ut!, mej: [] } }, p = base.squad[0]; let c: Career = { ...base, ut: { ...base.ut!, mej: Array(60).fill(k) } };
    assert.equal(mejorarBlock(base, p, k), 'No tenés mejoras para eso'); assert.equal(mejorar(base, p.id, k), base);
    c = mejorar(c, p.id, k); const q = c.squad[0]; assert.equal(q.sk[k], p.sk[k] + 1); assert.equal(q.mej![k], 1); assert.equal(c.ut!.mej!.length, 59); assert.ok(q.pot >= ovr(q)); assert.ok(sound(c)); assert.deepEqual(sinMejoras(q).sk, p.sk);
    for (let i = 0; i < 59; i++) c = mejorar(c, p.id, k); assert.ok(ovr(c.squad[0]) - ovr(p) <= SUBE_MAX); assert.ok(sound(c));
    const carrera = newCareer({ sport: 'rugby', gender: 'm', club: findClub('rugby', 'ar-hindu-club')!, from: 'ar-hindu-club', seed: 2 }); assert.ok(mejorarBlock(carrera, carrera.squad[0], k));
});
test('las mejoras son del jugador: pasan a la carta que lo reemplaza', () => {
    const p = mine().squad[0], k = SKILL_KEYS[1], q = conMejoras(p, { [k]: 3 }, 99); assert.equal(q.sk[k], p.sk[k] + 3); assert.deepEqual(q.mej, { [k]: 3 }); assert.deepEqual(sinMejoras(q).sk, p.sk);
    const top = conMejoras({ ...p, sk: { ...p.sk, [k]: 98 } } as Player, { [k]: 3 }, 99); assert.equal(top.sk[k], 99); assert.deepEqual(top.mej, { [k]: 1 });
});
test('en Mi Club nadie crece, envejece ni se retira solo, y no hay contratos ni sueldos', () => {
    for (const sport of ['rugby', 'hockey'] as const) {
        const a = mine(sport); a.squad[3] = { ...a.squad[3], age: 38 }; assert.equal(conContrato({ ...a, div: 0 }), false); assert.equal(wages(a), 0);
        const c = nextSeason(year(a)); assert.ok(sound(c)); assert.equal(c.points, a.points); assert.equal(c.bid, null);
        for (const p of a.squad) { const q = c.squad.find((x) => x.id === p.id); assert.ok(q, `${sport} ${p.id}`); assert.deepEqual(q.sk, p.sk); assert.equal(q.age, p.age); }
    }
});
test('la vara de hoy baja más a los de arriba, y tiene vuelta', () => {
    assert.deepEqual([40, 60, 80, 88, 92].map((v) => bajo(v)), [40, 60, 75, 81, 84]); for (const v of [50, 60, 71, 84, 90]) assert.ok(Math.abs(subo(bajo(v)) - v) < 1e-9); assert.equal(bajo(88, 1), 88);
});
test('una partida de antes pasa a la vara de hoy al empezar el año: nadie gana ni pierde terreno', () => {
    const viejo = { ...mine('rugby', 6) } as Career; delete viejo.vara; viejo.squad = viejo.squad.map((p, i) => (i < 6 ? { ...p, sk: Object.fromEntries(Object.entries(p.sk).map(([k, v]) => [k, Math.min(99, v + 30)])) as Player['sk'], pot: 99 } : p));
    const c = aLaVara(viejo); assert.equal(c.vara, 2); assert.ok(sound(c)); assert.equal(aLaVara(c), c);
    for (const id of [...c.divs.flat(), ...Object.values(c.mundo ?? {}).flat(2)]) if (id !== ME) assert.ok(Math.abs(levelOf(c, id) - bajo(levelOf(viejo, id))) < 0.75, `${id}: ${levelOf(viejo, id)} a ${levelOf(c, id)}`);
    c.squad.forEach((p, i) => assert.ok(Math.abs(ovr(p) - bajo(ovr(viejo.squad[i]))) <= 1.2, `${ovr(viejo.squad[i])} a ${ovr(p)}`)); assert.deepEqual(standings(c).length, standings(viejo).length);
    // Con el año empezado se espera al que viene.
    let mitad = viejo; const n = nextMatch(mitad), q = n ? simulateMine(mitad) : null; mitad = advance(q ? { ...mitad, rng: q.rng } : mitad, q?.played ?? null); assert.equal(aLaVara(mitad), mitad); assert.equal(migrateCareer(mitad)!.vara, undefined); const sig = nextSeason(year(mitad)); assert.equal(sig.vara, 2); assert.ok(sound(sig));
});
test('las partidas guardadas de antes se siguen abriendo', () => {
    for (const f of ['club-v3-hockey', 'club-v3-rugby', 'club-v5-mezcla-f', 'club-v5-mezcla-m']) { const c = migrateCareer(JSON.parse(readFileSync(new URL(`./fixtures/${f}.json`, import.meta.url), 'utf8')))!; assert.ok(c && sound(c), f); assert.equal(c.vara, undefined); }
});

test('los tres objetivos de la semana dejan una mejora cada uno, una sola vez', () => {
    for (const sport of ['rugby', 'hockey'] as const) for (let w = 3000; w < 3012; w++) {
        const l = objetivosOf(sport, w).map((q) => q.kind); assert.equal(new Set(l).size, 3); assert.ok(objetivosOf(sport, w + 1).every((q) => !l.includes(q.kind)), 'se repite de una semana a la otra');
    }
    const base = mine(), n = nextMatch(base)!, h = n.h === ME, win = { h: n.h, a: n.a, hs: h ? 60 : 0, as: h ? 0 : 60, ht: h ? 9 : 0, at: h ? 0 : 9 };
    const juega = (c: Career, week: number, a_mano = true) => { const q: Career = { ...c, day: 0, squad: c.squad.map((p) => ({ ...p, age: 19, inj: 0, energy: 100 })) }; return advance(q, { result: win, ids: q.squad.slice(0, 15).map((p) => p.id), goals: {}, ...(a_mano ? { difficulty: 'dificil' as const } : {}), week }); };
    let c = base; const was = c.ut!.mej!.length; c = juega(c, 3000, false); assert.equal(c.ut!.mej!.length, was, 'lo simulado no cuenta');
    for (let i = 0; i < 6; i++) c = juega(c, 3000); assert.equal(c.ut!.mej!.length, was + 3); assert.ok(c.ut!.mej!.every(suena)); assert.ok(sound(c));
    c = juega(c, 3000); assert.equal(c.ut!.mej!.length, was + 3, 'se cobra una vez');
    for (let i = 0; i < 6; i++) c = juega(c, 3001); assert.equal(c.ut!.mej!.length, was + 6); assert.ok(sound(c));
    // En el modo carrera sigue habiendo uno solo.
    const carrera = juega({ ...base, ut: null }, 3000); assert.equal(carrera.week.n2, undefined);
});

test('en Mi Club el dueño es el usuario: nadie lo evalúa, le recorta ni lo echa', () => {
    const base = mine(); assert.equal(base.dt, undefined); assert.equal(takings({ ...base, trust: 5 }), takings({ ...base, trust: 95 }));
    for (const sport of ['rugby', 'hockey'] as const) {
        let c: Career = { ...mine(sport, 8), trust: 3 };
        for (let y = 0; y < 3; y++) { while (!c.closed) { assert.ok(!/jefatura|dirigencia/i.test(c.news.join(' ')), c.news.join(' ')); if (c.ask) assert.ok(!/jefatura|dirigencia/i.test(JSON.stringify(DILEMMAS.find((d) => d.id === c.ask!.id)))); while (c.party.length) c = cheer(c); if (c.bid) c = answer(c, 'rechazar'); const n = nextMatch(c), q = n ? simulateMine(c) : null; c = advance(q ? { ...c, rng: q.rng } : c, q?.played ?? null); } assert.ok(!/jefatura|dirigencia/i.test(c.news.join(' '))); while (c.party.length) c = cheer(c); c = nextSeason(c); }
    }
});
