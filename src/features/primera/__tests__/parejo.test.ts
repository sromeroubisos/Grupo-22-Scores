import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLUBS, ovr, STARTERS, teamLevel, type Player } from '../data/model.ts';
import { LOGROS, LOGRO_MAX, LOGRO_SUM, logrosDe } from '../data/logros.ts';
import { clubsOf, regionOf, regionsFor, type Region } from '../data/regions.ts';
import { packCareer, sound, unpackCareer } from '../season/backup.ts';
import { advance, canEven, facing, handicapped, leagueOf, join, keepCards, levelOf, logrosFor, ME, migrateCareer, NEAR_BY, newCareer, nextMatch, nextSeason, openPack, rivalLevel, setPar, shopOf, shownIn, simulateMine, teamFor, toEven, type Career } from '../season/club.ts';
import { packCost, packsFor } from '../season/packs.ts';
import { groupsOf } from '../season/grupos.ts';
import { evenBand } from '../season/parejo.ts';
import { sevensOn } from '../season/sevens.ts';

const KIT = { a: '#112233', b: '#ffffff', shorts: '#000000', pattern: 'bastones' as const };
const mine = (region?: Region, seed = 7, extra: object = {}): Career => newCareer({ sport: 'rugby', gender: 'm', seed, region, club: { id: 'nuevo', name: 'Los Teros', short: 'TER', kit: KIT, level: 40, gender: 'm', group: 'propio' }, ...extra } as Parameters<typeof newCareer>[0]);
const day = (c: Career) => { const n = nextMatch(c); if (!n) return advance(c, null); const q = simulateMine(c); return advance({ ...c, rng: q.rng }, q.played); };
const season = (c: Career) => { for (let i = 0; i < 90 && !c.closed; i++) c = day(c); assert.ok(c.closed); return c; };
const strong = (c: Career, to: number): Career => { const by = Math.round(to - levelOf(c, ME)); return { ...c, squad: c.squad.map((p) => ({ ...p, sk: Object.fromEntries(Object.entries(p.sk).map(([k, v]) => [k, Math.max(1, Math.min(99, v + by))])) as Player['sk'] })) }; };
/** El club propio, puesto en Primera. */
const top = (c: Career): Career => { const d = c.divs.map((l) => l.slice()), was = d[0][0]; d[0][0] = ME; d[c.div][d[c.div].indexOf(ME)] = was; return { ...c, divs: d, div: 0 }; };
const inside = (c: Career, where: string) => c.divs.forEach((d, i) => { const [hi, lo] = evenBand(c.gender, c.region ?? 'ar', i); for (const id of d) if (id !== ME) { const v = levelOf(c, id); assert.ok(v <= hi + 0.01 && v >= lo - 0.01, `${where} división ${i + 1} ${id}: ${v}`); } });

test('el mejor de cada división vale lo mismo en cualquier región, y el último también', () => {
    const of = (r: Region) => { const c = mine(r); return c.divs.map((d) => d.filter((id) => id !== ME).map((id) => Math.round(levelOf(c, id))).sort((a, b) => b - a)); }, eu = of('eu');
    for (const { id } of regionsFor('rugby', 'm')) { const l = of(id); assert.equal(l.length, id === 'ar' ? eu.length + 2 : eu.length); l.slice(0, eu.length).forEach((d, i) => { assert.equal(d[0], eu[i][0], `${id} ${i}`); assert.ok(Math.abs(d.at(-1)! - eu[i].at(-1)!) <= 1, `${id} ${i}`); }); }
    // Los mejores, un poco por encima de 80: nadie arranca imposible.
    assert.ok(eu[0][0] >= 79 && eu[0][0] <= 83 && eu[0].at(-1)! >= 76, `${eu[0]}`);
});
test('en la División 6 y la 7 todos los grupos valen lo mismo, y cada categoría es más floja que la de arriba', () => {
    let c = mine(); assert.equal(c.div, 5); const check = (when: string) => {
        const lv = (d: string[]) => d.filter((id) => id !== ME).map((id) => levelOf(c, id)).sort((a, b) => b - a), mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
        for (const i of [5, 6]) { const g = groupsOf(c.divs[i]); assert.equal(g.length, 10); const top = g.filter((d) => !d.includes(ME)).map((d) => lv(d)); for (const l of top) { assert.ok(Math.abs(l[0] - top[0][0]) < 0.02 && Math.abs(l[9] - top[0][9]) < 0.02, `${when} ${i}: ${l[0]} ${top[0][0]}`); } }
        const by = c.divs.map((d) => mean(lv(d))); by.slice(1).forEach((v, i) => assert.ok(v < by[i] - 2, `${when} ${by}`)); };
    check('al empezar'); const base = new Map(c.divs[5].map((id) => [id, levelOf(c, id)])); c = nextSeason(season(c)); check('al año'); assert.ok([...base].filter(([id, v]) => id !== ME && c.divs[5].includes(id) && Math.abs(levelOf(c, id) - v) > 0.3).length > 20);
});
test('un club vale lo mismo se empiece donde se empiece', () => {
    const a = mine('ar'), b = mine('sa'), c = mine('eu');
    for (const r of ['ar', 'sa', 'eu'] as const) for (const q of clubsOf('rugby', 'm', r).slice(0, 12)) { const v = levelOf(a, q.id); assert.equal(levelOf(b, q.id), v, q.id); assert.equal(levelOf(c, q.id), v, q.id); const t = teamFor(b, q.id); assert.ok(Math.abs(teamLevel('rugby', t.players, t.tactics.formation) - v) <= 2.5, q.id); }
});
test('los clubes viven su vida dentro del rango de su división, y no miran al jugador', () => {
    let c = strong(mine(), 90); const start = new Map(c.divs[0].map((id) => [id, levelOf(c, id)])); let moved = 0;
    for (let y = 0; y < 4; y++) { inside(c, `año ${y + 1}`); assert.ok(sound(c)); c = nextSeason(season(c)); for (const id of c.divs[0]) if (start.has(id) && Math.abs(levelOf(c, id) - start.get(id)!) >= 0.5) moved++; }
    inside(c, 'al final'); assert.ok(moved > 5, `${moved}`);
});
test('abajo nadie se acerca: recién en Primera, los que ya pasaste, de a poco y nunca del todo', () => {
    const low = nextSeason(season(strong(mine(), 80))); if (low.div > 0) for (const id of leagueOf(low)) assert.equal(facing(low, id), levelOf(low, id));
    // Si gana la copa de los campeones sube a la Liga Mundial: se busca un año en el que siga en Primera.
    let c = mine(); for (let seed = 7; c.div !== 0 && seed < 19; seed++) c = nextSeason(season(top(strong(mine('ar', seed), 92)))); assert.equal(c.div, 0);
    const me = levelOf(c, ME), l = leagueOf(c).filter((id) => id !== ME); assert.ok(me > 86, `${me}`); assert.ok(l.some((id) => facing(c, id) > levelOf(c, id)));
    for (const id of l) { const v = levelOf(c, id), f = facing(c, id); assert.ok(f >= v && (f === v || f <= me - NEAR_BY + 2.5), `${id} ${v} ${f} ${me}`); assert.ok(f <= (v + me) / 2 + 2.5); }
    assert.equal(handicapped(c), true); const off = setPar(c, true); for (const id of l) assert.equal(facing(off, id), levelOf(off, id));
});
test('dejar a los mejores en el banco no baja a los rivales', () => {
    // Un año solo depende mucho de los sorteos: se mira el promedio de tres.
    const difs = [3, 7, 11].map((seed) => {
        const c = season(top(strong(mine('ar', seed), 95))), weak: Career = { ...c, squad: [...c.squad.slice(STARTERS.rugby), ...c.squad.slice(0, STARTERS.rugby)] }, sum = (q: Career) => { const n = nextSeason(q); return n.div === 0 ? Object.values(n.near ?? {}).reduce((a, b) => a + b, 0) : -1; };
        return (sum(c) - sum(weak)) / leagueOf(c).length;
    });
    assert.ok(Math.abs(difs.reduce((a, b) => a + b, 0) / difs.length) < 1, difs.join());
});
test('un sobre de oro cuesta más de un año de ahorro abajo, y no hay sobre básico', () => {
    const c = mine(), w = shopOf(c); assert.deepEqual(packsFor('rugby', true).map((q) => [q.id, packCost(q.id, w)]), [['bronce', 500], ['plata', 1600], ['oro', 4500]]);
    // Un año cualquiera, el del medio entre ocho: el que sale campeón junta más, y está bien.
    const l = [7, 1, 2, 3, 4, 5, 6, 8].map((seed) => season(mine(undefined, seed))), ahorro = l.map((e) => e.credits - 600).sort((a, b) => a - b); assert.ok((ahorro[3] + ahorro[4]) / 2 < 4500, `${ahorro}`);
    for (const e of l) assert.ok(!Object.keys(e.ut!.own).includes('oro'));
    assert.deepEqual(packsFor('hockey').map((q) => packCost(q.id, { ...w, sport: 'hockey', even: undefined })), [200, 500, 1500]);
});
test('con las regiones a la par también hay sevens, y los clubes armados a mano entran al nivel de Desarrollo', () => {
    assert.ok(sevensOn(season(mine())));
    const c = mine('ar', 7, { dev: { clubs: [], here: false } }), l = c.divs[c.dev!]; assert.ok(l.every((id) => levelOf(c, id) > 36 && levelOf(c, id) < 50), l.map((id) => levelOf(c, id)).join());
});
test('una partida de antes se pasa a la escala nueva sin que nadie pierda', () => {
    for (const region of ['ar', 'sa', 'eu'] as const) {
        let c = mine(region, 11, { old: true }); assert.equal(c.even, undefined); assert.equal(c.v, 5); c = nextSeason(season(c)); assert.ok(canEven(c)); c = { ...c, credits: 4321, ut: { ...c.ut!, own: { ...c.ut!.own, basico: 2, bronce: 1 } } };
        const n = toEven(c), see = shownIn(c); assert.equal(n.even, true); assert.equal(n.v, 6); assert.ok(sound(n)); assert.equal(n.credits, 4321); assert.equal(n.ut!.own.bronce, 3); assert.equal(n.ut!.own.basico, undefined);
        assert.deepEqual(n.divs.map((d) => d.slice().sort()), c.divs.map((d) => d.slice().sort())); assert.equal(n.season, c.season);
        n.squad.forEach((p) => { const was = c.squad.find((q) => q.id === p.id)!; assert.ok(ovr(p) >= see(ovr(was)) && p.pot >= ovr(p) && p.pot >= see(was.pot) - 1, `${see(ovr(was))} ${ovr(p)}`); });
        const gap = levelOf(n, ME) - rivalLevel(n); assert.ok(gap > -8 && gap < 8, `${region} ${gap}`); inside(n, region);
        const u = unpackCareer(packCareer(n), 'rugby'); assert.ok(u.ok); assert.ok(migrateCareer(structuredClone(n))); assert.equal(canEven(n), false); assert.ok(sound(nextSeason(season(n))));
        assert.equal(canEven(day(c)), false); assert.equal(toEven(day(c)).even, undefined);
    }
});
test('los sobres traen gente de todas las regiones, sin que ninguna los llene', () => {
    let c = mine(); const seen: Record<string, number> = {}; let all = 0;
    for (let i = 0; i < 40; i++) { const o = openPack({ ...c, ut: { ...c.ut!, open: null, own: { oro: 1 } } }, 'oro'); for (const p of o.ut!.open!.cards) { const v = Math.round(ovr(p)); assert.ok(v >= 76, `${v}`); if (p.club) { const r = regionOf(p.club); seen[r] = (seen[r] ?? 0) + 1; all++; } } c = { ...c, rng: o.rng, ut: { ...c.ut!, seen: o.ut!.seen } }; }
    assert.ok(Object.keys(seen).length >= 4 && Math.max(...Object.values(seen)) / all < 0.35, JSON.stringify(seen));
});
test('los que se destacaron en el año: su club juega con la especial, en el sobre sale la de siempre, y es solo de Mi Club', () => {
    const c = mine(); for (const q of LOGROS) { const l = teamFor(c, q.club, levelOf(c, q.club), true).players, was = l.find((p) => p.first === q.first && p.last === q.last); assert.ok(was, `${q.club} ${q.last}`); assert.ok(was.age >= 18, q.last); const now = teamFor(c, q.club).players.find((p) => p.first === q.first && p.last === q.last)!; assert.equal(now.esp, 'mejor'); assert.equal(Math.round(ovr(now)), Math.max(Math.round(ovr(was)), Math.min(95, Math.round(ovr(was)) + q.by)), q.last); }
    for (const id of new Set(LOGROS.map((q) => q.club))) { const l = logrosDe(id); assert.ok(l.length <= LOGRO_MAX && l.reduce((a, q) => a + q.by, 0) <= LOGRO_SUM, id); }
    assert.ok(teamFor(mine('ar', 7, { old: true }), 'ar-club-newman').players.every((p) => !p.esp));
});
test('con la de siempre en tu club, el suyo conserva la especial; si te toca la especial, ocupa el lugar de la otra', () => {
    const c = structuredClone(mine()), id = 'ar-club-newman', p = teamFor(c, id, levelOf(c, id), true).players.find((x) => x.last === 'Solese')!; join(c, { ...p, id: 'yo-900', club: id }); assert.equal(c.squad.at(-1)!.id, 'yo-900');
    assert.ok(teamFor(c, id).players.some((x) => x.last === 'Solese' && x.esp)); const s = logrosFor(c).find((x) => x.last === 'Solese')!, n = c.squad.length; assert.ok(ovr(s) > ovr(p));
    c.ut!.open = { pack: 'oro', cards: [{ ...s, id: 'yo-901' }] }; const k = keepCards(c); assert.equal(k.squad.length, n); assert.deepEqual(k.squad.filter((x) => x.last === 'Solese').map((x) => [x.id, x.esp]), [['yo-900', 'mejor']]); assert.ok(k.files['yo-900'] && !k.files['yo-901']); const de = k.tr!.list.at(-1)!; assert.deepEqual([de.p.id, de.p.last, de.p.esp, de.rep, ovr(de.p)], ['yo-901', 'Solese', undefined, true, ovr(p)], 'la de antes no se pierde: queda en la lista'); assert.ok(sound({ ...k, nextId: 950 })); assert.ok(!logrosFor(k).some((x) => x.last === 'Solese'));
});
test('un jugador sale del sobre con la misma valoración para todos, suba o baje su club en cada partida', () => {
    const a = { ...mine(), credits: 1e6 }, id = 'ar-club-newman', all = new Set(CLUBS.rugby.map((q) => q.id)), b: Career = { ...a, adj: Object.fromEntries([...all].map((q, i) => [q, i % 2 ? -9 : 9])) };
    assert.ok(Math.abs(levelOf(a, id) - levelOf(b, id)) > 5, 'en cada partida el club anda distinto');
    for (const pack of ['bronce', 'plata', 'oro'] as const) { const see = (c: Career) => openPack(c, pack).ut!.open!.cards.map((p) => [p.first, p.last, p.club, p.sk, p.pot]); assert.deepEqual(see(a), see(b)); }
    assert.deepEqual(logrosFor(a).map((p) => [p.last, ovr(p)]), logrosFor(b).map((p) => [p.last, ovr(p)]));
});
