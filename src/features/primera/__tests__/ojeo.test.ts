/* Otros torneos (copas del mundo, dónde va cada uno, estadísticas) y el ojeo del Modo carrera. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findClub, type Gender, type Sport } from '../data/model.ts';
import { packCareer, unpackCareer } from '../season/backup.ts';
import { advance, hasMarket, newCareer, others, teamFor, yearOf, type Career } from '../season/club.ts';
import { copasDe, lugares, mundialIn } from '../season/copas.ts';
import { EYES, eyeBlock, eyeId, eyesOf, fichar, follow, mails, newEyes, openMail, regatear, signBlock, tantear, unfollow } from '../season/ojeo.ts';
import { topWork, works } from '../season/scorers.ts';

const real = (seed = 4) => newCareer({ sport: 'rugby', gender: 'm', club: findClub('rugby', 'ar-hindu-club')!, from: 'ar-hindu-club', league: 'ar-urba-top14', pago: 'pro', seed });
const mine = (sport: Sport = 'rugby', gender: Gender = 'm') => newCareer({ sport, gender, club: { ...findClub('rugby', 'ar-hindu-club')!, name: 'Mío' }, seed: 5 });
const go = (c: Career, n: number) => { for (let i = 0; i < n && !c.closed; i++) c = advance(c, null); return c; };
const year = (sport: Sport, gender: Gender, season: number, done = 1) => ({ sport, gender, season, seed: 9, done, level: (id: string) => findClub(sport, id)?.level ?? 50 });
const rivals = (c: Career) => c.divs[c.div].filter((id) => id !== 'yo' && id !== c.you.id);

test('las copas terminan con campeón, son siempre iguales y nadie juega contra sí mismo', () => {
    for (const [s, g] of [['rugby', 'm'], ['rugby', 'f'], ['hockey', 'f'], ['hockey', 'm']] as const) for (const season of [1, 2]) {
        const l = copasDe(year(s, g, season)); assert.ok(l.length, `${s} ${g}`); assert.deepEqual(copasDe(year(s, g, season)), l);
        assert.equal(new Set(l.map((t) => t.id)).size, l.length);
        for (const t of l) {
            assert.ok(t.champion && t.ids.includes(t.champion), `${s} ${g} ${t.name}: sin campeón`);
            for (const r of [...t.results, ...t.ko.flat()]) { assert.notEqual(r.h, r.a, t.name); assert.ok(t.ids.includes(r.h) && t.ids.includes(r.a), t.name); }
        }
    }
});
test('a mitad de año la copa va por la mitad y lo jugado no cambia después', () => {
    const half = copasDe(year('rugby', 'm', 1, 0.5)), end = copasDe(year('rugby', 'm', 1));
    for (const t of half) { const e = end.find((q) => q.id === t.id)!; if (t.siete && t.champion) assert.equal(t.champion, e.champion, t.name); else assert.equal(t.champion, null, t.name); assert.deepEqual(e.results.slice(0, t.results.length), t.results, t.name); assert.deepEqual(e.ko.slice(0, t.ko.length), t.ko, t.name); }
});
test('el Mundial de selecciones se juega cada cuatro años', () => {
    for (const [s, g] of [['rugby', 'm'], ['rugby', 'f'], ['hockey', 'f']] as const) { const on = Array.from({ length: 12 }, (_, i) => copasDe(year(s, g, i + 1)).some((t) => t.name === 'Mundial de selecciones')); assert.equal(on.filter(Boolean).length, 3); on.forEach((v, i) => assert.equal(v, !mundialIn(s, g, i + 1))); }
});
test('cada torneo aparece en un solo lugar, salvo los de tu pirámide, que también están en su país', () => {
    for (const c of [go(real(), 5), go(mine(), 5), go(mine('hockey', 'f'), 5)]) {
        const l = [...others(c), ...copasDe(yearOf(c))], q = lugares(c.sport, c.gender, c.season, l), got = q.flatMap((x) => x.parts.flatMap((p) => p.l.map((t) => t.id)));
        assert.deepEqual([...new Set(got)].sort(), l.map((t) => t.id).sort()); const dos = got.filter((id, i) => got.indexOf(id) !== i); assert.ok(dos.every((id) => l.some((t) => t.id === id && t.group === 'tuya'))); assert.equal(dos.length > 0, !!c.real); assert.equal(q[0].id, 'tuya'); assert.equal(new Set(q.map((x) => x.id)).size, q.length);
        for (const x of q) assert.ok(x.off || x.kind === 'tuya' || x.parts.length, x.name);
        assert.ok(!q.find((x) => x.id === 'internacional')?.parts.some((p) => p.l.some((t) => /^Mundial/.test(t.name) && !t.juv)));
    }
});
test('tackles y metros: salen de los partidos, son siempre iguales y lo jugado en la cancha va como fue', () => {
    const c = go(real(), 8), sq = (id: string) => teamFor(c, id), l = works('rugby', c.results, sq, 3); assert.deepEqual(works('rugby', c.results, sq, 3), l);
    for (const by of ['tackles', 'metros'] as const) { const t = topWork(l, by); assert.equal(t.length, 10); assert.ok(t.every((q, i) => !i || t[i - 1][by] >= q[by])); assert.ok(t[0][by] / t[0].in < (by === 'tackles' ? 9 : 90)); }
    const r = c.results[0], p = teamFor(c, r.h).players[3], one = works('rugby', [{ ...r, nu: { s: 0, l: [[p.id, 7, 41]] } }], sq, 3).filter((q) => q.team === r.h);
    assert.deepEqual(one.map((q) => [q.id, q.tackles, q.metros]), [[p.id, 7, 41]]);
});
test('ojeo: hasta cinco, y solo en el Modo carrera', () => {
    let c = real(); const club = rivals(c)[0], l = teamFor(c, club).players;
    for (const p of l.slice(0, 7)) c = follow(c, club, p);
    assert.equal(eyesOf(c).length, EYES); assert.match(eyeBlock(c, club)!, /5/); assert.equal(follow(c, club, l[0]), c);
    c = unfollow(c, eyeId(club, l[0])); assert.equal(eyeBlock(c, club), null);
    const m = mine(); assert.ok(eyeBlock(m, rivals(m)[0])); assert.equal(follow(m, rivals(m)[0], teamFor(m, rivals(m)[0]).players[0]), m);
});
test('ojeo: el precio llega por mail, se regatea en el momento y al fichar se va de su club', () => {
    let priced = 0, no = 0, signed = 0;
    for (let seed = 1; seed <= 8; seed++) {
        let c: Career = { ...real(seed), credits: 1e6 }; const club = rivals(c)[seed % 5], l = teamFor(c, club).players.slice(0, 5);
        for (const p of l) c = tantear(follow(c, club, p), eyeId(club, p));
        assert.equal(mails(c).length, 0); assert.ok(c.eyes!.every((q) => q.w! >= 1 && q.w! <= 3));
        const a = go(c, 1); assert.deepEqual(go(c, 1).eyes, a.eyes);
        for (let i = 0; i < 3; i++) { c = go(c, 1); for (const x of eyesOf(c)) if (x.q.no) no++; else if (x.q.ask) { priced++; assert.ok(x.q.ask >= 5 && x.q.ask % 5 === 0); } }
        const x = eyesOf(c).find((q) => q.q.ask && !q.q.w); if (!x) continue;
        c = openMail(c, x.q.id); const low = regatear(c, x.q.id, Math.round(x.q.ask! * 0.85)), after = eyesOf(low).find((q) => q.q.id === x.q.id)!.q; assert.ok(after.no || after.ask! <= x.q.ask!); assert.deepEqual(regatear(c, x.q.id, Math.round(x.q.ask! * 0.85)), low); assert.equal(regatear(c, x.q.id, x.q.ask!), c);
        if (signBlock(c, x.q)) continue;
        const n = c.squad.length, d = fichar(c, x.q.id); signed++;
        assert.equal(d.squad.length, n + 1); assert.equal(d.credits, c.credits - x.q.ask!); assert.equal(d.signed, c.signed + 1); assert.ok(!teamFor(d, club).players.some((p) => p.first === x.p.first && p.last === x.p.last)); assert.ok(d.files[d.squad.at(-1)!.id]); assert.equal(fichar(d, x.q.id), d);
        assert.ok(unpackCareer(packCareer(d), 'rugby').ok);
    }
    assert.ok(priced > 5 && signed > 2, `${priced} precios, ${no} negativas, ${signed} fichajes`);
});
test('ojeo: el precio vence, el año nuevo limpia y una copia rota no entra', () => {
    let c = real(2); const club = rivals(c)[1], p = teamFor(c, club).players[4]; c = tantear(follow(c, club, p), eyeId(club, p));
    for (let i = 0; i < 9; i++) c = go(c, 1);
    assert.ok(!c.eyes![0].ask && !c.eyes![0].w); assert.deepEqual(Object.keys(newEyes([{ ...c.eyes![0], no: 'x', mail: true }])![0]).sort(), ['club', 'f', 'id', 'l']);
    assert.ok(unpackCareer(packCareer(c), 'rugby').ok); assert.ok(!unpackCareer(packCareer({ ...c, eyes: [{ id: 3 }] as never }), 'rugby').ok);
});
test('cada modo con lo suyo: el ojeo es del Modo carrera y los sobres, de Mi Club', () => {
    for (const sport of ['rugby', 'hockey'] as const) {
        const club = mine(sport, sport === 'hockey' ? 'f' : 'm'); assert.ok(club.ut && !hasMarket(club)); assert.equal(club.eyes, undefined); assert.equal(go(club, 4).eyes, undefined);
        const forced = { ...club, eyes: [{ id: 'x|A|B', club: 'x', f: 'A', l: 'B' }] }; assert.equal(fichar(forced, 'x|A|B'), forced);
    }
    const c = real(); assert.ok(!c.ut && hasMarket(c)); assert.equal(eyeBlock(c, rivals(c)[0]), null);
});

test('en la carrera se juegan los torneos juveniles y los regionales, cada uno en su año', () => {
    const names = (s: 'rugby' | 'hockey', g: 'm' | 'f', n: number) => copasDe(year(s, g, n)).filter((t) => t.sel).map((t) => t.name);
    for (const n of ['Mundial M20', 'Challenger M20', 'Seis Naciones M20', 'Rugby Championship M20', 'Europeo M20', 'Europeo M18', 'Sudamericano M20', 'Sudamericano M18', 'Copa de África M20', 'Asiático M20']) assert.ok(names('rugby', 'm', 1).includes(n), n);
    for (const n of ['WXV Global Series', 'WXV Challenger', 'Copa de África', 'Campeonato de Asia', 'Copa de Oceanía']) assert.ok(names('rugby', 'f', 1).includes(n), n);
    for (const g of ['m', 'f'] as const) { assert.ok(names('hockey', g, 1).includes('Mundial Junior') && names('hockey', g, 1).includes('EuroHockey')); assert.ok(!names('hockey', g, 2).includes('Mundial Junior') && !names('hockey', g, 2).includes('EuroHockey')); assert.ok(names('hockey', g, 2).includes('Nations Cup')); }
    for (const [s, g] of [['rugby', 'm'], ['rugby', 'f'], ['hockey', 'm'], ['hockey', 'f']] as const) for (let n = 1; n < 5; n++) { const l = copasDe(year(s, g, n)).filter((t) => t.sel); assert.equal(new Set(l.map((t) => t.name)).size, l.length); for (const t of l) assert.ok(t.champion, `${s} ${g} ${t.name}`); }
    const q = lugares('rugby', 'm', 1, copasDe(year('rugby', 'm', 1))).find((x) => x.id === 'internacional')!; assert.equal(q.parts.find((p) => p.title === 'Juveniles')!.l.length, 10);
});
