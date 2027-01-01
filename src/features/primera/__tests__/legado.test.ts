import { VIDA } from '../season/acercan.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { feetOf, ovr, STARTERS, type Sport } from '../data/model.ts';
import { packCareer, sound, unpackCareer } from '../season/backup.ts';
import { isReg,
    advance, answer, askText, autoLineup, buy, canChoose, careerOf, cheer, CAREER_VERSION, decide, derbyOf, expiring, farewell, levelOf, matchCost, MAX_SIGN, ME, migrateCareer, minSquad,
    newCareer, nextMatch, nextSeason, purse, renew, renewAll, renewAllCost, renewCost, sell, sign, simulateMine, startWork, teamFor, trophies, upgrade, workBlock, type Career,
} from '../season/club.ts';
import { contiTables } from '../season/continental.ts';
import { DILEMMAS, effectText } from '../season/decisions.ts';
import { budgetOf } from '../season/office.ts';
import { stepOf, weeklyOf, weekOf } from '../season/weekly.ts';
import { buildDays, workCost, workDays, WORKS } from '../season/works.ts';

const kit = { a: '#14203a', b: '#ffd23f', shorts: '#14203a', pattern: 'aros' as const }, SPORTS: Sport[] = ['rugby', 'hockey'];
const club = (sport: Sport, seed = 5) => newCareer({ sport, gender: sport === 'hockey' ? 'f' : 'm', seed, club: { id: ME, name: 'Prueba', short: 'PRU', kit, level: 50, gender: 'm', group: 'propio' } });
const day = (c: Career): Career => { if (!nextMatch(c)) return advance(c, null); const q = autoLineup(c), r = simulateMine(q); return advance({ ...q, rng: r.rng }, r.played); };
const season = (c: Career, act = (q: Career) => q) => { let n = 0; while (!c.closed && n++ < 60) c = day(act(c)); assert.ok(c.closed); return c; };
const free = (c: Career) => { if (c.ask) for (let i = 0; i < 3; i++) if (canChoose(c, i)) return decide(c, i); return c; };
const round = (c: Career) => { assert.deepEqual(JSON.parse(JSON.stringify(c)), c); return c; };
/** La carrera puesta en Primera desde el año anterior, a principio de temporada. */
const upstairs = (sport: Sport, seed = 3) => { const c = season(club(sport, seed)), d = c.div, swap = c.divs[0][0]; c.divs[0][0] = ME; c.divs[d] = c.divs[d].map((q) => (q === ME ? swap : q)); c.div = 0; c.results = c.divs[0].filter((q) => q !== ME).map((a) => ({ h: ME, a, hs: 40, as: 0, ht: 6, at: 0 })); return nextSeason({ ...c, closed: { ...c.closed!, div: 0, pos: 1, move: -1 } }); };

for (const sport of SPORTS) {
    test(`${sport}: la copia vuelve igual y sigue jugándose`, () => {
        let c = club(sport); for (let i = 0; i < 8; i++) c = day(free(c));
        const t = packCareer(c), u = unpackCareer(`  ${t.slice(0, 200)}\n${t.slice(200)}\n`, sport);
        assert.ok(u.ok); assert.deepEqual(u.career, c); assert.deepEqual(day(u.career), day(c));
        const why = (s: string, q: Sport = sport) => { const r = unpackCareer(s, q); assert.ok(!r.ok); assert.ok(r.why.length > 10); return r.why; };
        why(''); why('hola'); why(t.slice(0, -40)); why(t.replace('G22CLUB1', 'G22CLUB9')); assert.match(why(t, sport === 'rugby' ? 'hockey' : 'rugby'), /Importala desde ese juego/);
        for (const bad of [{ ...c, squad: c.squad.slice(0, 3) }, { ...c, divs: [] }, { ...c, credits: null }, { ...c, v: 99 }, { ...c, you: { ...c.you, kit: { a: 'url(x)' } } }, { ...c, squad: c.squad.map((p) => ({ ...p, sk: {} })) }, null, 7]) why(packCareer({ ...(bad as Career), sport } as Career));
    });
    test(`${sport}: se acuerda de cada jugador, premia el año y arma la vitrina`, () => {
        let c: Career = { ...club(sport, 11), ut: null };
        for (let y = 0; y < 8; y++) {
            c = season(c, free);
            assert.ok(c.closed!.star); if (c.closed!.top) assert.ok(c.closed!.top.g > 0);
            for (const p of c.squad) assert.equal(careerOf(c, p).pj, c.files[p.id].pj);
            c = nextSeason(renewAll({ ...c, credits: c.credits + 5000 }, 3));
            assert.deepEqual(Object.keys(c.files).sort(), c.squad.map((p) => p.id).sort());
        }
        assert.ok(c.squad.some((p) => c.files[p.id].yrs >= 5 && c.files[p.id].pj >= 60), 'nadie dura');
        assert.ok(c.legends.length > 0); assert.ok(c.legends.every((l) => l.yrs >= 3 || l.pj >= 50));
        const won = { ...c, history: [...c.history, { n: 90, div: 0, pos: 4, cup: 'Campeón', move: 0 as const, conti: 'Campeón', champs: 'Campeón' }] };
        assert.deepEqual(trophies(won).slice(-3).map((t) => t.kind), ['copa', 'continental', 'campeones']);
        assert.equal(farewell({ ...c, byes: c.legends }).byes.length, 0); round(c);
    });
    test(`${sport}: nadie se llama igual en el mercado ni en el plantel`, () => {
        let c = club(sport, 21), seen = 0; c = { ...c, ut: null, staff: { fisico: 0, ojeador: 3, formador: 0 } };
        for (let i = 0; i < 60; i++) {
            if (c.closed) c = nextSeason(renewAll({ ...c, credits: 9000 }, 2));
            c = day(free(c)); const all = c.market.map((p) => `${p.first} ${p.last}`); assert.equal(new Set(all).size, all.length); seen += all.length;
            const mine = new Set(c.squad.map((p) => `${p.first} ${p.last}`)); assert.ok(all.every((q) => !mine.has(q))); if (i === 59) assert.ok(seen > 300);
        }
    });
    test(`${sport}: los contratos vencen, se renuevan y sin firmar se van`, () => {
        const mio = season(club(sport, 4), free); assert.equal(expiring(mio).length, 0, 'en Mi Club no hay contratos');
        const c = season({ ...upstairs(sport, 4), ut: null }, free), out = expiring(c); assert.ok(out.length >= 3 && out.length <= 14, `${out.length}`);
        const rich = { ...c, credits: 99999 }, p = out[0], r = renew(rich, p.id, 2);
        assert.equal(r.credits, 99999 - renewCost(rich, p, 2)); assert.equal(r.files[p.id].end, c.season + 2); assert.equal(renew(r, p.id, 1), r); assert.equal(renew({ ...c, credits: 0 }, p.id, 1).credits, 0);
        const all = renewAll(rich, 1); assert.equal(expiring(all).length, 0); assert.equal(99999 - all.credits, renewAllCost(rich, 1));
        const gone = nextSeason(c), kept = nextSeason(renewAll(rich, 2)); assert.ok(out.every((q) => !gone.squad.some((x) => x.id === q.id)));
        assert.ok(out.filter((q) => kept.squad.some((x) => x.id === q.id)).length >= out.length - 2);
    });
    test(`${sport}: sin plata y sin renovar a nadie, siempre hay con quién jugar`, () => {
        let c = club(sport, 8);
        for (let y = 0; y < 9; y++) {
            c = nextSeason(season({ ...c, credits: -400 }, (q) => { assert.ok(q.squad.length >= minSquad(sport)); assert.ok(q.squad.slice(0, STARTERS[sport]).every((p) => !p.inj)); return q.bid ? answer(q, 'vender') : q; }));
            assert.ok(c.credits >= 0); if (sport === 'hockey') assert.ok(c.squad.some((p) => p.pos === 'AR'));
        }
        assert.ok(levelOf(c, ME) > 30, `nivel ${levelOf(c, ME)}`);
    });
    test(`${sport}: una oferta se vende, se iguala o se rechaza, y el que se va juega en el otro club`, () => {
        const c = club(sport, 6), p = c.squad[1], rival = c.divs[c.div].find((q) => q !== ME)!, b: Career = { ...c, credits: 5000, bid: { pid: p.id, club: rival, pay: 300 } };
        const sold = answer(b, 'vender'); assert.equal(sold.credits, 5300); assert.ok(!sold.squad.some((q) => q.id === p.id)); assert.ok(sold.squad.length >= minSquad(sport)); assert.equal(sold.bid, null);
        assert.ok(teamFor(sold, rival).players.some((q) => q.id === p.id)); assert.equal(teamFor(sold, rival).players.length, minSquad(sport));
        const kept = answer(b, 'igualar'); assert.equal(kept.credits, 5000 - matchCost(c, p)); assert.ok(kept.files[p.id].end >= c.season + 2);
        assert.equal(answer({ ...b, credits: 0 }, 'igualar').bid, b.bid);
        let sour = 0; for (let i = 0; i < 80; i++) if (answer({ ...b, rng: i * 7919 }, 'rechazar').files[p.id].sour) sour++; assert.ok(sour > 28 && sour < 60, `${sour}`);
        assert.ok(renewCost({ ...c, files: { ...c.files, [p.id]: { ...c.files[p.id], sour: true } } }, p, 2) > renewCost(c, p, 2)); round(sold);
    });
    test(`${sport}: el que se fue de chico vuelve con otra decisión`, () => {
        let c: Career = { ...club(sport, 2), credits: 90000 }; const kid = c.squad.find((p) => p.age <= 21) ?? c.squad[3];
        c = decide({ ...c, ask: { id: 'se-va-joven', pid: kid.id } }, 0); assert.ok(c.ex.some((q) => q.p.id === kid.id)); assert.equal(c.threads[0].id, 'vuelve'); assert.equal(c.threads[0].at, 3);
        let seen = false;
        for (let y = 0; y < 5 && !seen; y++) { c = season(c, (q) => { if (q.ask?.id === 'vuelve') { seen = true; assert.equal(q.ask.pid, kid.id); assert.ok(askText(q, '{j}').includes(kid.last)); const back = decide({ ...q, credits: 90000 }, 0); assert.ok(back.squad.some((p) => p.id === kid.id)); return back; } return free({ ...q, credits: 90000 }); }); c = nextSeason(renewAll(c, 2)); }
        assert.ok(seen, 'no volvió');
    });
    test(`${sport}: el que se queda en Primera juega la Copa Continental, y más arriba solo está la Liga Mundial, en rugby`, () => {
        const low = club(sport); assert.ok(low.div > 0 && low.conti && !low.conti.groups.flat().includes(ME)); assert.ok(!low.cal.some((d) => d.k === 'conti'));
        const far = season(low, free); assert.ok(far.conti!.champion); assert.equal(far.conti!.results.length, 24); assert.ok(far.closed!.rec!.otros.some(([t]) => t === 'Copa Continental')); assert.equal(far.closed!.conti, undefined);
        let c = upstairs(sport); assert.equal(c.div, 0); assert.equal(c.cont.length, sport === 'rugby' ? 10 : 0); assert.equal(!!c.mun, sport === 'rugby'); assert.ok(c.divs.every((d, i) => d.length === (isReg(c, i) ? 100 : 10))); round(c);
        const q = c.conti!, all = q.groups.flat(); assert.equal(q.groups.length, 4); assert.equal(new Set(all).size, 16); assert.ok(all.includes(ME));
        for (const g of q.groups) { assert.equal(g.length, 4); assert.equal(g.filter((id) => c.divs[0].includes(id)).length, 2, 'dos de cada lado por grupo'); }
        assert.equal(c.cal.filter((d) => d.k === 'conti').length, 6); assert.equal(c.local, null, 'ese año no hay copa de la división');
        const seen: string[] = []; c = season(c, (x) => { const n = nextMatch(x); if (n?.kind === 'conti') { seen.push(n.label); assert.ok(teamFor(x, n.rival).players.length >= STARTERS[sport]); } return free(x); });
        assert.ok(seen.length >= 3 && seen.length <= 6 && seen[0].startsWith('Copa Continental · Grupo'), seen.join()); assert.equal(c.conti!.results.length, 24); assert.deepEqual(c.conti!.ko.map((d) => d.length), [4, 2, 1]); assert.ok(c.conti!.champion);
        assert.equal(c.closed!.conti, c.conti!.out); assert.ok(c.closed!.rec!.copas.some((x) => x.t === 'Copa Continental')); assert.equal(contiTables(c.conti!, sport).flat().every((r) => r.pj === 3), true); round(c); assert.ok(sound(c));
        assert.equal(c.closed!.move, c.closed!.pos > 8 ? 1 : 0); const n = nextSeason(c); assert.equal(n.div, c.closed!.move); assert.equal(!!n.champs, c.closed!.conti === 'Campeón'); assert.ok(sound(n));
    });
    test(`${sport}: una obra tarda, se termina y deja algo`, () => {
        let c: Career = { ...club(sport, 9), credits: 60000 }; assert.match(workBlock(c, 'popular')!, /nivel 2/);
        // Agrandar el estadio también es una obra: mientras dura no se empieza otra.
        const lv = c.fac.estadio; c = upgrade(c, 'estadio'); assert.deepEqual(c.site, { id: 'estadio', left: buildDays('estadio', lv) }); assert.equal(c.fac.estadio, lv); assert.equal(upgrade(c, 'estadio'), c); assert.equal(workBlock(c, 'cesped'), 'Hay otra obra en marcha');
        for (let i = buildDays('estadio', lv); i > 0; i--) c = day(c); assert.equal(c.fac.estadio, lv + 1); assert.equal(c.site, null); c = { ...c, credits: 60000 };
        c = startWork(c, 'popular'); assert.equal(c.site!.left, workDays('popular', 0)); assert.equal(startWork(c, 'sede'), c);
        assert.ok(c.credits <= 60000 - workCost('popular', 0, purse(c))); for (let i = 0; i < workDays('popular', 0); i++) c = day(c);
        assert.equal(c.works.popular, 1); assert.equal(c.site, null);
        // Todas las obras juntas, de corrido, llevan entre seis y doce temporadas.
        const all = WORKS.reduce((n, w) => n + workDays(w.id, 0) + workDays(w.id, 1) + workDays(w.id, 2), 0) / 26; assert.ok(all > 6 && all < 12, `${all}`);
    });
    test(`${sport}: ganar una copa deja un festejo pendiente`, () => {
        let c = club(sport, 5); const f = c.cal.findLastIndex((d) => d.k === 'copa'), rival = c.divs.flat().find((q) => q !== ME)!;
        c = { ...c, day: f, cup: { ...c.cup, pairs: [[ME, rival]] } };
        const id = c.squad[9].id, n = advance(c, { result: { h: ME, a: rival, hs: 30, as: 12, ht: 4, at: 2, w: 0 }, ids: c.squad.slice(0, 15).map((p) => p.id), goals: { [id]: 3 } });
        assert.equal(n.party.length, 1); assert.equal(n.party[0].nth, 1); assert.equal(n.party[0].score, '30-12'); assert.ok(n.party[0].names[0].endsWith('(3)')); assert.equal(trophies(n).length, 1); round(n);
        assert.equal(cheer(n).party.length, 0);
    });
    test(`${sport}: el desafío semanal cuenta lo jugado a mano, paga una vez y no retrocede`, () => {
        const week = weekOf('2026-12-22')!; let w = week; while (weeklyOf(sport, w).kind !== 'ganar') w++;
        const def = weeklyOf(sport, w); let c: Career = { ...club(sport, 5), ut: null }, paid = 0;
        for (let i = 0; i < 9; i++) {
            const n = nextMatch(c); if (!n) { c = advance(c, null); continue; }
            const h = n.h === ME, result = { h: n.h, a: n.a, hs: h ? 21 : 3, as: h ? 3 : 21, ht: h ? 3 : 0, at: h ? 0 : 3, ...(n.knockout ? { w: (h ? 0 : 1) as 0 | 1 } : {}) }, was = c.weeks;
            assert.equal(advance(c, { result, ids: [], goals: {}, week: w }).week.n, c.week.n); // simulado: no cuenta
            c = advance(c, { result, ids: [], goals: {}, difficulty: 'normal', week: w }); if (c.weeks > was) paid++;
        }
        assert.equal(paid, 1); assert.deepEqual(c.week, { id: w, n: def.n, done: true, paid: 1 });
        const old = advance({ ...c, day: 0 }, { result: { h: ME, a: c.divs[c.div][0], hs: 9, as: 0, ht: 1, at: 0 }, ids: [], goals: {}, difficulty: 'normal', week: w - 1 }); assert.equal(old.week.id, w);
    });
}

test('las partidas de la versión 3 se abren, siguen y no pierden nada', () => {
    for (const f of ['rugby', 'hockey']) {
        const old = JSON.parse(readFileSync(new URL(`./fixtures/club-v3-${f}.json`, import.meta.url), 'utf8')) as Career; assert.equal(old.v, 3);
        const c = migrateCareer(structuredClone(old))!; assert.equal(c.v, CAREER_VERSION);
        for (const k of ['credits', 'season', 'div', 'day', 'fans', 'history', 'results', 'fac', 'staff', 'sponsor'] as const) assert.deepEqual(c[k], old[k], k);
        assert.deepEqual(c.squad, f === 'rugby' ? old.squad.map(feetOf) : old.squad); // los forwards pasan a patear como forwards
        // Las de siempre quedan igual; en el rugby se suman las regionales abajo.
        assert.deepEqual(c.divs.slice(0, old.divs.length), old.divs); assert.equal(c.divs.length, old.divs.length + (f === 'rugby' ? 2 : 0));
        assert.ok(sound(c)); round(c); assert.equal(expiring(c).length, 0);
        let n = c; for (let y = 0; y < 3; y++) n = nextSeason(renewAll(season(n, free), 2)); assert.ok(sound(n));
        const u = unpackCareer(packCareer(old), f as Sport); assert.ok(u.ok); assert.deepEqual(u.career, c);
    }
    assert.equal(migrateCareer({ v: 0 } as Career), null); assert.equal(migrateCareer({ v: 99 } as Career), null);
});
test('las decisiones: cuarenta, con costo a la vista y siempre una salida sin plata', () => {
    assert.ok(DILEMMAS.length >= 40); assert.equal(new Set(DILEMMAS.map((d) => d.id)).size, DILEMMAS.length);
    for (const s of SPORTS) assert.ok(DILEMMAS.filter((d) => !d.sport || d.sport === s).length >= 36);
    for (const d of DILEMMAS) {
        assert.ok(d.options.length >= 2, d.id); assert.ok(d.options.some((o) => o.out.every((q) => (q.fx.money ?? 0) >= 0)), `${d.id}: todo cuesta plata`);
        const t = JSON.stringify(d); assert.ok(!/[¡!]/.test(t), d.id); if (!d.who) assert.ok(!t.includes('{j}'), d.id); if (t.includes('{r}')) assert.ok(d.when === 'clasico' || d.follow || (d.by === 'prensa' && 'sobre' in d), d.id);
        for (const o of d.options) { assert.ok(o.hint); for (const q of o.out) { assert.ok(effectText(q.fx, 200)); if (q.fx.later) { const n = DILEMMAS.find((x) => x.id === q.fx.later!.id); assert.ok(n?.follow, `${d.id} abre algo que no existe`); } if (q.fx.own) assert.ok(d.who, d.id); } }
        if (d.follow && !VIDA.includes(d.id) && !d.id.startsWith('siete-')) assert.ok(DILEMMAS.some((x) => x.options.some((o) => o.out.some((q) => q.fx.later?.id === d.id))), `${d.id} no sale nunca`);
        const words = JSON.stringify(d).toLowerCase(); if (d.sport === 'hockey') assert.ok(!/scrum|try|tries|tackle|\bline\b/.test(words), d.id); if (d.sport === 'rugby') assert.ok(!/córner|bocha|\bgol(es)?\b/.test(words), d.id); if (!d.sport) assert.ok(!/scrum|tackle|\btries\b|córner|bocha|\bgoles\b/.test(words), d.id);
    }
});
test('lo que no se puede pagar no se elige', () => {
    const c: Career = { ...club('rugby'), credits: 0, ask: { id: 'luces' } }; assert.equal(canChoose(c, 0), false); assert.equal(decide(c, 0), c); assert.equal(decide(c, 1).ask, null);
});
test('la dirigencia recorta si no se cumple y nunca echa a nadie', () => {
    assert.ok(budgetOf(10) < budgetOf(30) && budgetOf(30) < budgetOf(50) && budgetOf(50) < budgetOf(90));
    let c = club('rugby', 14); const goals = c.goals.map((g) => ({ ...g, kind: 'racha' as const, n: 99 })); c = season({ ...c, goals }); assert.ok(c.trust < 55); assert.equal(c.closed!.goals, 0);
});
test('hay un cupo de fichajes, y vender o comprar deja el historial en orden', () => {
    let c: Career = { ...club('hockey', 3), ut: null, credits: 999999 }; while (!c.market.length) c = day(c); for (let i = 0; i < MAX_SIGN + 2; i++) c = buy(c, c.market[0].id);
    assert.equal(c.signed, MAX_SIGN); const last = c.squad.at(-1)!; assert.equal(c.files[last.id].end, 2); c = sell(c, last.id); assert.equal(c.files[last.id], undefined); assert.ok(c.ex.some((q) => q.p.id === last.id));
});
test('el clásico sale del historial y el que lleva años rinde más', () => {
    let c = season(club('rugby', 17), free); const total = Object.values(c.h2h).flat().reduce((a, b) => a + b, 0); assert.ok(total >= 18); assert.ok(derbyOf(c)); assert.ok(c.divs[c.div].includes(derbyOf(c)!));
    const p = c.squad[0]; c = { ...c, files: { ...c.files, [p.id]: { ...c.files[p.id], yrs: 6 } } }; assert.ok(ovr(teamFor(c, ME).players[0]) >= Math.min(99, ovr(p) + 2));
});
test('la semana sale de la fecha y cambia los lunes', () => {
    assert.equal(weekOf('1970-01-05'), 0); assert.equal(weekOf('2026-12-21'), weekOf('2026-12-27')); assert.equal(weekOf('2026-12-28')! - weekOf('2026-12-27')!, 1); assert.equal(weekOf('2028-03-06')! - weekOf('2028-02-28')!, 1);
    assert.equal(weekOf('hoy'), null); assert.equal(weekOf('2026-13-01'), null);
    for (const s of SPORTS) { const w = weekOf('2026-12-22')!; assert.deepEqual(weeklyOf(s, w), weeklyOf(s, w)); assert.equal(new Set([0, 1, 2, 3, 4, 5].map((i) => weeklyOf(s, w + i).kind)).size, 6); }
    const d = weeklyOf('hockey', 3); assert.ok(stepOf({ ...d, kind: 'cerrar' }, 'hockey', { won: true, my: 2, his: 1, scored: 2, young: 0, hard: false }) === 1); assert.equal(stepOf({ ...d, kind: 'dificil' }, 'hockey', { won: true, my: 2, his: 1, scored: 2, young: 0, hard: false }), 0);
});
test('misma semilla y mismas decisiones, misma historia larga', () => {
    const run = () => { let c = club('hockey', 44); for (let y = 0; y < 5; y++) c = nextSeason(renewAll(season(sign(c, 1), (q) => (q.bid ? answer(q, 'rechazar') : free(q))), 2)); return c; };
    const a = run(); assert.deepEqual(a, run()); assert.ok(purse(a) > 0);
});
