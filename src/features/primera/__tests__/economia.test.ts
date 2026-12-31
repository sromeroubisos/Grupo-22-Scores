import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { findClub, ovr, STARTERS, type Gender, type Sport } from '../data/model.ts';
import { cartaSale, price } from '../season/carta.ts';
import { sound } from '../season/backup.ts';
import {
    advance, answer, bills, CAP_GAMES, cheer, FACILITIES, freshCards, keepCards, matchCost, MAX_LEVEL, migrateCareer, newCareer, nextMatch, nextSeason, nextStep, openPack, purse, renewCost, RESERVE, salaryOf, saleValue, shopOf, simulateMine,
    startWork, takings, upgrade, upgradeBlock, upgradeCost, WAGE_CAP, wages, workBlock, type Career,
} from '../season/club.ts';
import { ALBUM_STEP, cardSale, packCost, packsFor } from '../season/packs.ts';
import { cardBlock, fromList, LIST, listCard, quick as quickSale, quickCard, quickValue, toList, trOf } from '../season/traspasos.ts';
import { WEEK_PRIZES, weeklyOf } from '../season/weekly.ts';
import { MAX_STAGE, workCost, workDays, WORKS } from '../season/works.ts';

const mine = (sport: Sport = 'rugby', seed = 3): Career => { const gender: Gender = sport === 'rugby' ? 'm' : 'f', from = findClub('rugby', 'ar-hindu-club')!; return newCareer({ sport, gender, club: { ...from, name: 'Mío' }, seed }); };
const day = (c: Career): Career => { if (!nextMatch(c)) return advance(c, null); const r = simulateMine(c); return advance({ ...c, rng: r.rng }, r.played); };
const year = (c: Career): Career => { for (let i = 0; i < 90 && !c.closed; i++) { if (c.bid) c = answer(c, 'rechazar'); while (c.party.length) c = cheer(c); c = day(c); } return c; };
/** Todos con esa habilidad. */
const all = (c: Career, v: number): Career => ({ ...c, squad: c.squad.map((p) => ({ ...p, sk: Object.fromEntries(Object.keys(p.sk).map((k) => [k, v])) as typeof p.sk, pot: Math.max(p.pot, v) })) });
const both = ['rugby', 'hockey'] as const;
/** La misma partida, como en Modo carrera: ahí sí hay sueldos y dirigencia que gasta. */
const carrera = (sport: Sport = 'rugby', seed = 3): Career => ({ ...mine(sport, seed), ut: null });

test('las obras y las instalaciones cuestan lo mismo en fechas de ingresos, en cualquier división', () => {
    const low = mine(), top = { ...low, div: 0 }; assert.ok(purse(top) > purse(low) * 1.5);
    for (const w of WORKS) for (let n = 0; n < MAX_STAGE; n++) {
        const k = [low, top].map((c) => workCost(w.id, n, purse(c)) / purse(c)); assert.ok(Math.abs(k[0] - k[1]) < 0.1, `${w.id} ${k}`); assert.ok(workCost(w.id, n, purse(low)) % 10 === 0);
        if (n) assert.ok(workCost(w.id, n, purse(low)) > workCost(w.id, n - 1, purse(low)) && workDays(w.id, n) > workDays(w.id, n - 1));
    }
    for (let lv = 1; lv < MAX_LEVEL; lv++) { assert.ok(upgradeCost(lv, top) > upgradeCost(lv, low)); if (lv > 1) assert.ok(upgradeCost(lv, low) > upgradeCost(lv - 1, low)); }
    const c = { ...low, credits: 5000 }, id = FACILITIES[1].id; assert.equal(upgrade(c, id).credits, 5000 - upgradeCost(c.fac[id], c)); assert.equal(startWork(c, 'cesped').credits, 5000 - workCost('cesped', 0, purse(c)));
    assert.equal(upgradeBlock({ ...c, credits: upgradeCost(1, c) }, id), null); assert.match(upgradeBlock({ ...c, credits: upgradeCost(1, c) - 1 }, id)!, /^Faltan 1 créditos$/); assert.match(workBlock({ ...c, credits: workCost('cesped', 0, purse(c)) - 7 }, 'cesped')!, /^Faltan 7 créditos$/);
});
test('los sueldos tienen un tope: ni con un plantel de figuras se funde el club', () => {
    for (const sport of both) {
        const c = carrera(sport), stars = all(c, 97); assert.equal(wages(mine(sport)), 0); assert.ok(wages(c) < purse(c) * WAGE_CAP); assert.equal(wages(stars), Math.round(purse(c) * WAGE_CAP));
        // Con lo básico, perder también deja algo.
        assert.ok(bills(stars) < purse(c) * 1.05, `${bills(stars)} de ${purse(c)}`); assert.ok(takings(stars) > bills(stars));
        const w = salaryOf(c, c.squad[0]); assert.ok(w.plays > w.rests && w.rests >= 1 && w.plays < purse(c) * WAGE_CAP);
    }
});
test('lo que se muestra por partido es lo que pasa', () => {
    for (const sport of both) for (const seed of [2, 5]) {
        let c = mine(sport, seed), said = 0, real = 0; c = { ...c, credits: 5000, sponsor: null, offers: [], goals: [] };
        for (let i = 0; i < 90 && !c.closed; i++) { if (c.bid) c = answer(c, 'rechazar'); while (c.party.length) c = cheer(c); const was = c, n = nextMatch(c); c = day(c); if (n) { said += takings(was) - bills(was); real += Number(/Entraron (\d+)/.exec(c.news.find((q) => q.startsWith('Entraron')) ?? '')?.[1] ?? 0) - bills(was); } }
        assert.ok(Math.abs(said - real) < Math.abs(real) * 0.25 + 200, `${sport} ${seed}: dice ${said}, fue ${real}`);
    }
});
test('el que salió de un sobre sigue a precio de sobre cuarenta partidos; los de antes, cinco', () => {
    const c = keepCards(openPack({ ...mine(), credits: 1e6 }, 'oro')), p = c.squad.at(-1)!, b = c.files[p.id]; assert.equal(b.hold, CAP_GAMES); assert.equal(CAP_GAMES, 40);
    const cheap = { ...b, cap: 5 }; assert.equal(saleValue({ ...p, pj: 39 }, cheap), 5); assert.ok(saleValue({ ...p, pj: 40 }, cheap) > 5);
    const { hold: _, ...old } = cheap; void _; assert.equal(saleValue({ ...p, pj: 4 }, old), 5); assert.ok(saleValue({ ...p, pj: 5 }, old) > 5); assert.ok(sound(c));
});
test('un repetido se vende rápido a precio de sobre', () => {
    let seen = 0;
    for (let seed = 1; seed < 40 && seen < 3; seed++) {
        let c: Career = { ...mine('rugby', seed), credits: 1e6 }; for (let i = 0; i < 4; i++) c = keepCards(openPack(c, 'plata'));
        const q = c.tr?.list.find((x) => x.rep); if (!q) continue; seen++;
        assert.ok(q.cap! > 0 && quickValue(q) <= q.cap!); assert.equal(quickSale(c, q.p.id).credits, c.credits + quickValue(q)); assert.equal(quickValue({ p: q.p }), saleValue(q.p, undefined, true)); assert.ok(sound(c));
    }
    assert.ok(seen > 0);
});
test('del sobre se puede mandar a uno a la lista de traspasos: no pasa por el plantel y sigue a precio de sobre', () => {
    for (const sport of both) {
        const o = openPack({ ...mine(sport), credits: 1e6 }, 'plata'), l = freshCards(o), p = l[0], pay = cardSale('plata', p, shopOf(o)), n = listCard(o, p.id), q = trOf(n).list.find((x) => x.p.id === p.id)!;
        assert.equal(n.squad.length, o.squad.length); assert.deepEqual(n.squad.map((x) => x.id), o.squad.map((x) => x.id)); assert.ok(!n.files[p.id]); assert.equal(n.credits, o.credits); assert.equal(freshCards(n).length, l.length - 1); assert.ok(sound(n));
        assert.equal(quickValue(q), Math.min(pay, cartaSale(p))); assert.equal(quickSale(n, p.id).credits, o.credits + quickValue(q));
        // Si vuelve al plantel no se saca de encima el precio de sobre.
        const back = fromList(n, p.id); assert.equal(back.files[p.id].hold, CAP_GAMES); assert.equal(saleValue(back.squad.at(-1)!, back.files[p.id], true), quickValue(q)); assert.ok(n.ut!.album.includes(p.club!));
        // El último cierra el sobre. Lo que ya no está no se vuelve a mandar.
        let c = o; for (const x of l) c = listCard(c, x.id); assert.equal(c.ut!.open, null); assert.equal(trOf(c).list.filter((x) => !x.rep).length, l.length); assert.equal(listCard(c, p.id), c); assert.ok(sound(c));
        let full = c; for (const x of full.squad.slice().reverse()) { if (trOf(full).list.length >= LIST) break; full = toList(full, x.id); }
        if (trOf(full).list.length >= LIST) { const again = openPack(full, 'plata'), f = freshCards(again)[0]; assert.match(cardBlock(again)!, /completa/); if (f) assert.equal(listCard(again, f.id), again); }
    }
});
test('la venta rápida desde el sobre también sirve para un repetido', () => {
    let seen = 0;
    for (let seed = 1; seed < 40 && seen < 3; seed++) {
        let c: Career = { ...mine('rugby', seed), credits: 1e6 }; for (let i = 0; i < 4 && !c.ut!.open?.rep; i++) c = openPack(keepCards(c), 'plata');
        const id = c.ut!.open?.rep?.[0]; if (!id) continue; seen++;
        const q = trOf(c).list.find((x) => x.p.id === id)!, n = quickCard(c, id); assert.equal(n.credits, c.credits + quickValue(q)); assert.ok(!trOf(n).list.some((x) => x.p.id === id)); assert.ok(!n.ut!.open?.cards.some((x) => x.id === id)); assert.equal(quickCard(n, id), n); assert.ok(sound(n));
        const f = freshCards(c)[0]; if (f) assert.equal(quickCard(c, f.id).credits, c.credits + cardSale('plata', f, shopOf(c)));
    }
    assert.ok(seen > 0);
});
test('lo que trae un sobre ya está decidido: volver a una copia de la partida no lo cambia', () => {
    const c = { ...mine('rugby', 4), credits: 1e6 }, ids = (q: Career) => freshCards(q).map((p) => `${p.first} ${p.last} ${ovr(p)}`).join(), first = openPack(c, 'plata');
    assert.equal(ids(openPack({ ...c, rng: 99 }, 'plata')), ids(first), 'mover el azar no lo cambia');
    assert.equal(ids(openPack(keepCards(openPack(c, 'bronce')), 'plata')).split(',').length, 5);
    const next = openPack(keepCards(first), 'plata'); assert.notEqual(ids(next), ids(first)); assert.equal(next.ut!.seen!.plata, 2);
});
test('el álbum da un sobre chico cada veinte clubes', () => {
    assert.equal(ALBUM_STEP, 20); const c = { ...mine('hockey'), credits: 1e6 }; c.ut = { ...c.ut!, album: Array.from({ length: 19 }, (_, i) => `x${i}`) };
    const o = openPack(c, 'bronce'), n = keepCards(o); assert.equal(n.ut!.own.bronce ?? 0, (o.ut!.own.bronce ?? 0) + 1); assert.equal(n.ut!.own.oro, o.ut!.own.oro);
});
test('el desafío semanal paga tres veces por temporada; después, un sobre de bronce', () => {
    let c = mine(), paid = 0; const n = nextMatch(c)!, h = n.h === 'yo', win = { h: n.h, a: n.a, hs: h ? 60 : 0, as: h ? 0 : 60, ht: h ? 9 : 0, at: h ? 0 : 9 };
    const young = (q: Career): Career => ({ ...q, day: 0, squad: q.squad.map((p) => ({ ...p, age: 19, inj: 0, energy: 100 })) });
    for (let week = 3000; week < 3006; week++) {
        const start = c.weeks; let tries = 0;
        while (c.weeks === start && tries++ < 6) {
            const was = young(c); c = advance(was, { result: win, ids: was.squad.slice(0, STARTERS.rugby).map((p) => p.id), goals: {}, difficulty: 'dificil', week });
            if (c.weeks > start) { const got = c.news.find((q) => q.startsWith('Desafío'))!; assert.ok(!/puntos/.test(got)); assert.equal(c.points, was.points); if (/créditos/.test(got)) paid++; else assert.ok(c.news.some((q) => /por el desafío/.test(q))); }
        }
        assert.equal(c.weeks, start + 1);
    }
    assert.equal(paid, WEEK_PRIZES); assert.equal(c.week.paid, WEEK_PRIZES); assert.ok(sound(c));
});
test('renovar y retener a una figura tiene un techo según la división', () => {
    const c = all(mine(), 90), p = c.squad[0]; assert.ok(price(p) > purse(c) * 12); assert.ok(renewCost(c, p, 3) <= purse(c) * 6 * 0.42 + 5); assert.ok(matchCost(c, p) <= purse(c) * 12 * 0.35 + 5);
});
test('el próximo paso es lo más barato que ya se puede pedir, y dice cuánto falta', () => {
    for (const sport of both) {
        const c = mine(sport), s = nextStep({ ...c, credits: 0 })!; assert.equal(s.short, s.cost); assert.equal(nextStep({ ...c, credits: s.cost })!.short, 0);
        for (const f of FACILITIES) if (!/^Se habilita/.test(upgradeBlock({ ...c, credits: 0 }, f.id) ?? '')) assert.ok(upgradeCost(c.fac[f.id], c) >= s.cost);
        // Con una obra en marcha no propone otra.
        const busy = startWork({ ...c, credits: 9999 }, 'cesped'); assert.ok(FACILITIES.some((f) => f.id === nextStep(busy)!.what));
    }
    const done = mine(); done.fac = { estadio: 5, entrenamiento: 5, inferiores: 5, medico: 5 }; for (const w of WORKS) done.works[w.id] = MAX_STAGE; assert.equal(nextStep(done), null);
});
test('la plata que sobra: la dirigencia usa la mitad de lo que pasa del tope', () => {
    const c = year({ ...carrera(), credits: 60000 }), top = purse(c) * RESERVE; assert.ok(c.closed); assert.ok(c.credits < top + (60000 - top) * 0.62 && c.credits > top, `${c.credits}`);
    // En Mi Club los créditos son del usuario: nadie los toca.
    const u = year({ ...mine(), credits: 60000 }); assert.ok(u.credits >= 60000, `${u.credits}`);
});
test('las partidas guardadas de antes se abren, y una obra empezada no tarda más que las de ahora', () => {
    const c = mine(), old: Career = JSON.parse(JSON.stringify({ ...c, credits: -3000, fac: { ...c.fac, estadio: 3 }, site: { id: 'popular', left: 11 } })), n = migrateCareer(old)!;
    assert.equal(n.site!.left, workDays('popular', 0)); assert.equal(migrateCareer(n), n); assert.ok(sound(n)); assert.equal(migrateCareer({ ...old, site: { id: 'popular', left: 2 } })!.site!.left, 2);
    // La deuda de antes no crece sola: con el tope de los sueldos, el año cierra mejor de lo que arrancó.
    const end = year(n); assert.ok(end.closed && end.credits >= 0); assert.ok(sound(nextSeason(end)));
    for (const f of ['club-v3-hockey', 'club-v3-rugby', 'club-v5-mezcla-f', 'club-v5-mezcla-m']) { const raw: Career = JSON.parse(readFileSync(new URL(`./fixtures/${f}.json`, import.meta.url), 'utf8')), q = migrateCareer(raw)!; assert.ok(q, f); const z = year(q); assert.ok(z.closed && z.credits >= 0, f); assert.ok(sound(nextSeason(z)), f); }
});
test('esperar los cuarenta partidos para revender un sobre tampoco es negocio', () => {
    for (const sport of both) for (const { id } of packsFor(sport)) {
        const c = { ...mine(sport), credits: 1e6 }; let back = 0; const N = 60;
        for (let i = 0; i < N; i++) { const o = openPack({ ...c, open: { ...c.open!, seed: 500 + i * 7919 } }, id); for (const p of freshCards(o)) back += cartaSale(p); }
        // En Mi Club nadie cobra sueldo: igual, las cinco cartas no llegan a lo que costó el sobre.
        const gain = back / N - packCost(id, shopOf(c)); assert.ok(gain < 0, `${sport} ${id}: ${Math.round(gain)}`);
    }
});
