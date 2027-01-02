import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { areaOf, LEAGUES } from '../data/leagues.ts';
import { CLUBS, feetOf, findClub, rawLevel, type Gender, type Sport } from '../data/model.ts';
import { clubsOf, regionInfo, regionOf, REGIONS, regionsFor, shapeOf, type Region } from '../data/regions.ts';
import { packCareer, sound, unpackCareer } from '../season/backup.ts';
import { isReg, advance, autoLineup, clubOf, contiName, cupName, homeName, leagueOf, levelOf, ME, migrateCareer, newCareer, nextMatch, nextSeason, others, pyramid, rivalLevel, simulateMine, standings, teamFor, trophies, type Career } from '../season/club.ts';
import { foreignOf } from '../season/continental.ts';
import { SCOUTED } from '../season/office.ts';
import { withParts } from '../season/works.ts';

const kit = { a: '#14203a', b: '#ffd23f', shorts: '#14203a', pattern: 'aros' as const };
const ALL = (['rugby', 'hockey'] as Sport[]).flatMap((sport) => (['f', 'm'] as Gender[]).map((gender) => ({ sport, gender })));
const EACH = ALL.flatMap((q) => regionsFor(q.sport, q.gender).map((r) => ({ ...q, region: r.id })));
/** Un club recién fundado, como queda después de guardarlo. */
const club = (sport: Sport, gender: Gender, region?: Region, seed = 5): Career => JSON.parse(JSON.stringify(newCareer({ sport, gender, region, seed, club: { id: ME, name: 'Prueba', short: 'PRU', kit, level: 50, gender, group: 'propio' } })));
const day = (c: Career): Career => { if (!nextMatch(c)) return advance(c, null); const q = autoLineup(c), r = simulateMine(q); return advance({ ...q, rng: r.rng }, r.played); };
const season = (c: Career) => { let n = 0; while (!c.closed && n++ < 60) c = day(c); assert.ok(c.closed); return c; };
const inside = (c: Career) => c.divs.flat().filter((id) => id !== ME);
/** Los argentinos, por el prefijo con el que los trae el catálogo: no depende de la tabla de regiones. */
const HOME = /^(ar|af|c|d)-/;
const old = (f: string): Career => JSON.parse(readFileSync(new URL(`./fixtures/${f}.json`, import.meta.url), 'utf8'));
/** Los de la Liga Mundial son de todas las regiones: no cuentan. */
const mixed = (c: Career) => [...inside(c), ...(c.mun ? [] : c.cont)].filter((id) => id !== ME && !foreignOf(id) && !HOME.test(id));
const clean = (c: Career) => { assert.deepEqual(mixed(c), []); assert.equal(new Set([...c.divs.flat(), ...c.cont]).size, c.divs.flat().length + c.cont.length); assert.ok(sound(c)); assert.deepEqual(JSON.parse(JSON.stringify(c)), c); };

test('cada región se ofrece donde le alcanzan los clubes', () => {
    const ids = (s: Sport, g: Gender) => regionsFor(s, g).map((r) => r.id).join(' ');
    assert.equal(ids('rugby', 'm'), 'ar sa eu na as oc af'); assert.equal(ids('rugby', 'f'), 'ar eu na as oc af'); assert.equal(ids('hockey', 'm'), 'ar'); assert.equal(ids('hockey', 'f'), 'ar');
    for (const { sport, gender, region } of EACH) { const l = pyramid(sport, gender, region); const nac = shapeOf(sport, gender, region)!.at.length; assert.ok(nac >= 2 && l.every((d, i) => d.length === (i < nac ? l[0].length : 100) && d.length >= 8)); assert.equal(l.length, nac + (sport === 'rugby' && gender === 'm' && region === 'ar' ? 2 : 0)); assert.ok(clubsOf(sport, gender, region).length >= l.flat().length - 1 + 4, `${sport} ${gender} ${region}`); }
    // Las que no se ofrecen no llegan a dos divisiones con suplentes.
    for (const { sport, gender } of ALL) for (const r of REGIONS) if (!regionsFor(sport, gender).includes(r)) assert.ok(clubsOf(sport, gender, r.id).length < 19, `${sport} ${gender} ${r.id}`);
});
const VECINOS = ['ar-san-jose-de-paraguay', 'af-mulitas-de-paysandu'];
test('todos los clubes del catálogo caen en la región de su liga', () => {
    for (const sport of ['rugby', 'hockey'] as Sport[]) {
        // Las que juntan países quedan afuera de la comparación, y San José y Mulitas, que son de Asunción y de Paysandú y juegan acá.
        for (const l of LEAGUES[sport]) if (!['urc', 'sra', 'supercopa', 'super-rugby'].includes(l.id)) for (const id of l.clubs) if (findClub(sport, id) && !VECINOS.includes(id)) assert.equal(regionOf(id), areaOf(l.zone), `${id} en ${l.id}`);
        for (const c of CLUBS[sport]) if (c.group === 'club') assert.equal(regionOf(c.id) === 'ar', HOME.test(c.id) && !VECINOS.includes(c.id), c.id);
    }
});
test('un club de Montevideo juega en Sudamérica y nunca en la Argentina', () => {
    const uy = CLUBS.rugby.find((c) => c.id === 'uy-montevideo-cricket')!; assert.equal(regionOf(uy.id), 'sa');
    assert.ok(clubsOf('rugby', 'm', 'sa').includes(uy)); assert.ok(!clubsOf('rugby', 'm', 'ar').includes(uy));
    for (const { sport, gender } of ALL) for (let seed = 1; seed <= 4; seed++) { let c = club(sport, gender, undefined, seed); clean(c); assert.equal(c.region, undefined); if (seed === 1) for (let y = 0; y < 3; y++) { c = nextSeason(season(c)); clean(c); assert.ok(c.divs.length >= 3); } }
});
for (const { sport, gender, region } of EACH) test(`${sport} ${gender}, ${regionInfo(region).label}: la pirámide, la copa y los otros torneos no mezclan`, () => {
    const run = () => {
        let c = club(sport, gender, region, 9); const n = c.divs.length, size = c.divs[0].length;
        assert.equal(c.div, c.reg ?? n - 1); assert.equal(homeName(c), regionInfo(region).label);
        for (let y = 0; y < 3; y++) {
            for (const id of inside(c)) assert.equal(regionOf(id), region, clubOf(c, id).name);
            assert.equal(c.divs.length, n); assert.ok(c.divs.every((d, i) => d.length === (isReg(c, i) ? 100 : size))); assert.equal(c.cont.length, c.mun ? 10 : 0); assert.equal(!!c.mun, sport === 'rugby'); assert.ok(!c.cont.some((id) => c.divs.flat().includes(id))); assert.equal(new Set(c.divs.flat()).size, c.divs.flat().length);
            // La Copa Continental junta a los de Primera con los de la región vecina. Norteamérica no la tiene.
            const q = c.conti?.groups.flat() ?? []; assert.equal(q.length, region === 'na' ? 0 : 16); assert.equal(new Set(q).size, q.length); assert.equal(q.filter((id) => c.divs[0].includes(id)).length, q.length / 2); assert.ok(q.every((id) => c.divs[0].includes(id) || foreignOf(id) || regionOf(id) !== region));
            assert.ok(c.cup.pairs.flat().every((id) => id === ME || regionOf(id) === region && !foreignOf(id)), 'copa');
            // Las ligas reales que se ven al lado son todas de otras regiones.
            for (const t of others(c)) if (t.group === 'pais' || t.group === 'mundo') assert.notEqual(areaOf(t.zone), region, t.name);
            assert.ok(sound(c)); assert.deepEqual(JSON.parse(JSON.stringify(c)), c); assert.equal(migrateCareer(c), c);
            const back = unpackCareer(packCareer(c), sport); assert.ok(back.ok); assert.deepEqual(back.career, c);
            c = season(c); assert.equal(standings(c).length, size); assert.ok(standings(c).every((r) => r.pj === (size - 1) * 2)); c = nextSeason(c);
        }
        return c;
    };
    assert.deepEqual(run(), run());
});
test('se arranca abajo y se puede subir: los saltos entre divisiones son parejos', () => {
    for (const { sport, gender, region } of EACH) {
        const c = club(sport, gender, region), avg = (l: string[]) => { const q = l.filter((id) => id !== ME); return q.reduce((v, id) => v + levelOf(c, id), 0) / q.length; }, l = c.divs.map(avg), at = `${sport} ${gender} ${region}: ${l.map((v) => v.toFixed(1)).join(' ')}`;
        for (let i = 1; i < l.length; i++) assert.ok(l[i - 1] > l[i] && l[i - 1] - l[i] <= 14, at);
        assert.ok(Math.abs(levelOf(c, ME) - rivalLevel(c)) < 4, at);
        // En la Copa Continental cada uno juega con su nivel, y las dos regiones no quedan a un mundo de distancia.
        if (c.conti) { const all = c.conti.groups.flat(), lv = (id: string) => levelOf(c, id), mean = (x: string[]) => x.reduce((v, id) => v + lv(id), 0) / x.length, home = all.filter((id) => c.divs[0].includes(id)), away = all.filter((id) => !home.includes(id)); assert.ok(Math.abs(mean(home) - mean(away)) < 14, `${at} / ${mean(home)} ${mean(away)}`); assert.ok(away.every((id) => Math.abs(lv(id) - mean(home)) < 24), `${at}: ${away.map((id) => lv(id).toFixed(0)).join(' ')}`); }
    }
});
test('la liga internacional y las copas se llaman por lo que son', () => {
    const ar = club('rugby', 'm'), eu = club('rugby', 'm', 'eu'); assert.equal(contiName(ar), 'Copa Continental'); assert.equal(contiName(eu), 'Copa Intercontinental');
    assert.equal(cupName(ar), 'Copa Nacional'); assert.equal(cupName(eu), 'Copa de Europa');
    const won = { ...eu, history: [{ n: 1, div: 0, pos: 3, cup: 'Campeón', move: 0 as const, conti: 'Campeón' }] }; assert.deepEqual(trophies(won).map((t) => t.label), ['Copa de Europa', 'Copa Intercontinental']);
    // El campeón de Norteamérica va directo al Mundial de Clubes.
    const na = season(club('rugby', 'm', 'na')); assert.equal(na.conti, undefined); assert.ok(nextSeason({ ...na, div: 0, closed: { ...na.closed!, div: 0, pos: 1, move: 0 } }).champs);
    // En el Mundial de Clubes juegan clubes de verdad, con su nombre, y ninguno es de la propia región.
    for (const region of ['sa', 'eu', 'oc', 'af'] as Region[]) { const c = season(club('rugby', 'm', region)), n = nextSeason({ ...c, div: 0, closed: { ...c.closed!, div: 0, pos: 5, move: 0, conti: 'Campeón' } }); assert.equal(n.champs!.rivals.length, 3); for (const q of n.champs!.rivals) { assert.ok(findClub('rugby', q), q); assert.doesNotMatch(clubOf(n, q).name, /undefined|Campeón/); assert.notEqual(regionOf(q), region, q); } }
});
test('los dos que recién suben no juegan la Copa Continental: hay que quedarse', () => {
    for (const region of ['ar', 'sa', 'eu'] as Region[]) {
        let c = season(club('rugby', 'm', region, 3)); const order = standings({ ...c, div: 0 }).map((r) => r.id); assert.ok(order.length); c = nextSeason(c);
        const old = new Set(c.conti!.groups.flat()), up = c.divs[0].filter((id) => !old.has(id)); assert.equal(up.length, 2); assert.equal(c.divs[0].length, 10);
    }
});
test('la gente de un club nuevo es de su región', () => {
    for (const region of ['sa', 'eu', 'as'] as Region[]) { const c = season(club('rugby', 'm', region)), l = regionInfo(region).lands, n = nextSeason(c); for (const p of [...c.squad, ...n.squad]) assert.ok(l.includes(p.from ?? 'ARG'), `${region}: ${p.from}`); }
    assert.ok(club('rugby', 'm').squad.every((p) => p.from === undefined));
});

/* ---------- partidas de cuando se mezclaba ---------- */
const rowsOf = (l: { id: string }[]) => l.map(({ id, ...q }) => { assert.ok(id); return q; });
test('una partida mezclada se arregla a mitad de temporada sin perder nada', () => {
    const raw = old('club-v5-mezcla-m'), was = structuredClone(raw), c = migrateCareer(raw)!; assert.deepEqual(raw, was, 'tocó la partida de antes');
    assert.ok(mixed(raw).length > 15); clean(c); assert.equal(c.region, undefined); assert.ok(!JSON.stringify({ ...c, squad: [], open: null, ut: null }).includes('Montevideo Cricket'));
    // Una sola vez: abrirla de nuevo no cambia nada.
    assert.equal(migrateCareer(c), c); assert.deepEqual(migrateCareer(old('club-v5-mezcla-m')), c);
    assert.deepEqual(c.squad, raw.squad.map(feetOf));
    for (const k of ['credits', 'fac', 'files', 'legends', 'history', 'cal', 'day', 'season', 'rng', 'goals', 'run', 'sponsor', 'staff', 'fans', 'trust', 'signed', 'week', 'you', 'div', 'live', 'closed'] as (keyof Career)[]) assert.deepEqual(c[k], raw[k], k); assert.equal(c.points, 0); assert.ok(c.ut!.mej!.length > 0, 'los puntos pasan a mejoras'); assert.deepEqual(c.works, withParts(raw.works, raw.fac.estadio)); assert.deepEqual(c.market, [], 'Mi Club no tiene mercado');
    // Los sobres sin abrir son los mismos, cambiados por los que van por valoración.
    const packs = (q: Career) => Object.values(q.ut!.own).reduce((a, b) => a + b, 0); assert.equal(packs(c), packs(raw)); assert.equal(c.ut!.abs, 2); assert.deepEqual(c.ut!.album, raw.ut!.album);
    // Cada uno en su lugar, con el mismo nivel; los argentinos que ya estaban siguen siendo ellos.
    const to = new Map(Object.entries(c.open!.was!).map(([a, b]) => [b, a])), id = (q: string) => to.get(q) ?? q; assert.equal(to.size, mixed(raw).length);
    assert.deepEqual(c.divs, raw.divs.map((d) => d.map(id))); assert.deepEqual(c.cont, raw.cont.map(id)); for (const q of [...raw.divs.flat(), ...raw.cont]) assert.ok(Math.abs(levelOf(raw, q) - levelOf(c, id(q))) < 1e-9, q);
    for (const [a, b] of to) assert.ok(Math.abs(rawLevel('rugby', a)! - rawLevel('rugby', b)!) <= 3, `${a} por ${b}`);
    assert.deepEqual(rowsOf(standings(c)), rowsOf(standings(raw))); assert.deepEqual(standings(c).map((r) => r.id), standings(raw).map((r) => id(r.id)));
    assert.deepEqual(c.results.map((r) => [r.h, r.a, r.hs, r.as]), raw.results.map((r) => [id(r.h), id(r.a), r.hs, r.as])); assert.deepEqual(c.cup.pairs, raw.cup.pairs.map((p) => p.map(id))); assert.deepEqual(c.local!.pairs, raw.local!.pairs.map((p) => p.map(id)));
    assert.ok(raw.bid); assert.equal(c.bid, null, 'en Mi Club nadie viene a llevarse a uno'); assert.deepEqual(Object.fromEntries(Object.entries(raw.h2h).map(([k, v]) => [id(k), v])), c.h2h);
    // Las otras divisiones van igual, hoy y al final del año: mismos partidos, puntos y puestos.
    for (const whole of [false, true]) {
        const a = others(raw, whole).filter((t) => t.group === 'tuya' || t.group === 'copa'), b = others(c, whole); assert.deepEqual(b.map((t) => t.id), others(raw, whole).map((t) => t.id));
        for (const t of a) { const q = b.find((x) => x.id === t.id)!; assert.deepEqual(rowsOf(q.rows), rowsOf(t.rows)); assert.deepEqual(q.rows.map((r) => r.id), t.rows.map((r) => id(r.id))); assert.equal(q.champion, t.champion && id(t.champion)); assert.ok(q.ids.every((x) => x === ME || !to.has(x))); }
    }
    assert.deepEqual(nextMatch(c), { ...nextMatch(raw)!, h: id(nextMatch(raw)!.h), a: id(nextMatch(raw)!.a), rival: id(nextMatch(raw)!.rival) }); assert.ok(teamFor(c, nextMatch(c)!.rival).players.length >= 15);
});
test('la partida arreglada termina el año, pasa al siguiente y siempre da lo mismo', () => {
    const run = () => { let c = migrateCareer(old('club-v5-mezcla-m'))!; const at = c.season; for (let y = 0; y < 3; y++) { c = season(c); clean(c); const pos = c.closed!, d = c.div; c = nextSeason(c); clean(c); assert.equal(c.div, d + pos.move); assert.equal(c.open!.was, undefined); assert.ok(leagueOf(c).includes(ME)); assert.equal(c.divs.length, 7); assert.equal(c.reg, 5); } assert.equal(c.season, at + 3); return c; };
    assert.deepEqual(run(), run());
});
test('una copia exportada antes del cambio se arregla al traerla', () => {
    const raw = old('club-v5-mezcla-m'), u = unpackCareer(packCareer(raw), 'rugby'); assert.ok(u.ok); clean(u.career); assert.deepEqual(u.career, migrateCareer(raw));
    const again = unpackCareer(packCareer(u.career), 'rugby'); assert.ok(again.ok); assert.deepEqual(again.career, u.career);
});
test('las partidas de versiones anteriores y las que no guardaban la semilla del año también', () => {
    for (const f of ['club-v3-rugby', 'club-v3-hockey']) { const c = migrateCareer(old(f))!; clean(c);
        // La copa de la división se suma recién al abrirla otra vez, como antes; después ya no cambia nada.
        const d = migrateCareer(c)!; clean(d); assert.deepEqual(d.divs, c.divs); assert.equal(migrateCareer(d), d); }
    const { open, ...rest } = old('club-v5-mezcla-m'), raw = rest as Career, c = migrateCareer(raw)!; assert.ok(open); clean(c);
    assert.deepEqual(others(c, true).filter((t) => t.group === 'tuya').map((t) => rowsOf(t.rows)), others(raw, true).filter((t) => t.group === 'tuya').map((t) => rowsOf(t.rows))); clean(nextSeason(season(c)));
    clean(migrateCareer({ ...old('club-v5-mezcla-m'), v: 4 })!);
});
test('en el rugby femenino ya alcanzan los clubes: la mezclada se arregla enseguida y sigue con sus cinco divisiones', () => {
    const raw = old('club-v5-mezcla-f'); assert.ok(mixed(raw).length > 15);
    let c = migrateCareer(raw)!; clean(c); assert.equal(migrateCareer(c), c); assert.deepEqual(rowsOf(standings(c)), rowsOf(standings(raw)));
    for (let y = 0; y < 2; y++) { const d = c.div; c = season(c); const { move } = c.closed!; c = nextSeason(c); clean(c); assert.equal(c.div, d + move); assert.equal(c.divs.length, raw.divs.length); assert.ok(c.divs.every((q) => q.length === 10)); }
});
test('donde no alcanzan los clubes, el año termina igual y el siguiente ya es solo de la región', () => {
    // Con un club de Oceanía: en el femenino hay pocos.
    const raw: Career = { ...old('club-v5-mezcla-f'), ut: null }, nz = clubsOf('rugby', 'f', 'oc').find((q) => ![...raw.divs.flat(), ...raw.cont].includes(q.id))!; raw.you = { ...raw.you, name: nz.name, kit: nz.kit };
    let c = migrateCareer(raw)!; const sinPie = (q: Career) => JSON.parse(JSON.stringify(q, (k, v) => (k === 'pie' ? 0 : v))); assert.deepEqual(sinPie({ ...c, ut: null }), sinPie({ ...raw, foot: 1, esc: 1, ut: null, works: withParts(raw.works, raw.fac.estadio) })); assert.equal(migrateCareer(c), c); assert.ok(sound(c)); c = season(c); const n = nextSeason(c);
    assert.equal(n.region, 'oc'); assert.equal(n.season, c.season + 1); assert.equal(n.history.length, c.history.length + 1); assert.equal(n.credits, c.credits); for (const id of inside(n)) assert.equal(regionOf(id), 'oc', id);
    assert.ok(n.ex.every((q) => n.divs.flat().includes(q.club) || n.cont.includes(q.club))); assert.deepEqual(nextSeason(c), n); assert.deepEqual(migrateCareer(n), n); assert.ok(sound(n));
});
test('la que se jugaba con un club real de otro país pasa a la región de ese club', () => {
    // Ese club era el propio, así que no estaba además como rival.
    const raw: Career = { ...old('club-v5-mezcla-m'), ut: null }, uy = clubsOf('rugby', 'm', 'sa').find((q) => ![...raw.divs.flat(), ...raw.cont].includes(q.id))!; raw.you = { ...raw.you, name: uy.name, kit: uy.kit };
    const c = migrateCareer(raw)!; assert.equal(c.region, 'sa'); for (const id of inside(c)) assert.equal(regionOf(id), 'sa'); assert.ok(!inside(c).includes(uy.id)); assert.ok(sound(c)); assert.deepEqual(rowsOf(standings(c)), rowsOf(standings(raw)));
    let n = c; for (let y = 0; y < 2; y++) n = nextSeason(season(n)); for (const id of inside(n)) assert.equal(regionOf(id), 'sa');
});
