/* Los números de cada jugador en las carreras: se suman por año y en el club, no pesan y una partida de antes abre igual. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { makePlayer, nameOf, POSITIONS, STARTERS, type Sport } from '../data/model.ts';
import type { Planilla } from '../match/core.ts';
import { createMatch, runMatch } from '../match/run.ts';
import { packCareer, sound, unpackCareer } from '../season/backup.ts';
import { advance, answer, autoLineup, ME, migrateCareer, newCareer, nextMatch, nextSeason, renewAll, sell, simulateMine, squadMax, teamFor, type Career, type Played } from '../season/club.ts';
import { DATOS, destacados, leer, ROTULO, sana, sumar } from '../season/cuenta.ts';
import { IDEAL, NOMBRE } from '../season/premios.ts';
import { fromList, toList } from '../season/traspasos.ts';
import { createRng } from '../../career/engine/random.ts';

const kit = { a: '#14203a', b: '#ffd23f', shorts: '#14203a', pattern: 'aros' as const }, SPORTS: Sport[] = ['rugby', 'hockey'];
const club = (sport: Sport, seed = 5) => newCareer({ sport, gender: sport === 'hockey' ? 'f' : 'm', seed, club: { id: ME, name: 'Prueba', short: 'PRU', kit, level: 50, gender: 'm', group: 'propio' } });
const hoja = (n = 1): Planilla => ({ tackles: 7 * n, errados: n, metros: 31 * n, quiebres: 0, pases: 12 * n, robos: n, perdidas: n, penales: 0, asistencias: n, palos: 0, tiros: 0 });
/** Una fecha. `cancha`: se juega y el motor deja la planilla de cada uno; si no, se simula. */
const day = (c: Career, cancha = false, planilla?: (ids: string[]) => Record<string, Planilla>): Career => {
    if (!nextMatch(c)) return advance(c, null);
    const q = autoLineup(c), r = simulateMine(q), played: Played = cancha ? { ...r.played, planilla: planilla ? planilla(r.played.ids) : Object.fromEntries(r.played.ids.map((id) => [id, hoja()])) } : r.played;
    return advance({ ...q, rng: r.rng }, played);
};
const season = (c: Career, cancha: (n: number) => boolean) => { for (let n = 0; !c.closed && n < 80; n++) c = day(c, cancha(n)); assert.ok(c.closed); return c; };
const json = <T,>(q: T): T => JSON.parse(JSON.stringify(q));
/** La misma partida sin los campos nuevos, como la guardaba la versión anterior. */
const antes = (c: Career): Career => { const o = json(c); for (const b of [...Object.values(o.files), ...o.ex.map((q) => q.bio as { yr?: unknown; st?: unknown } | undefined)]) if (b) { delete b.yr; delete b.st; delete (b as { ul?: unknown }).ul; } delete o.rec?.mejor; return JSON.parse(JSON.stringify(o, (k, v) => (k === 'nu' ? undefined : v))) as Career; };
/** Los premios de la liga miran lo que hizo cada uno, así que ahí sí cuenta haberlo jugado. */
const sinPremios = (c: Career): Career => { const o = json(c); delete o.closed?.aw; const l = [...Object.values(NOMBRE[c.sport]), IDEAL[c.sport]]; o.news = o.news.filter((q) => !l.some((n) => q.startsWith(n))); return o; };

test('una cuenta suma partidos, redondea y aguanta lo que falta', () => {
    const a = sumar(undefined, { ...hoja(), metros: 31.6 }), b = sumar(a, undefined), c = sumar(b, { ...hoja(), metros: NaN, pases: -3 });
    assert.deepEqual(leer(a), { n: 1, ...hoja(), metros: 32 }); assert.deepEqual(leer(b), { ...leer(a)!, n: 2 }); assert.deepEqual(leer(c), { ...hoja(2), n: 3, metros: 32, pases: 12 });
    assert.equal(leer(undefined), null); assert.equal(leer([]), null); assert.equal(leer([2, 5])!.tackles, 5); assert.equal(leer([2, 5])!.penales, 0, 'una lista corta es de antes');
    assert.ok(sana(undefined) && sana(a)); for (const bad of [null, 'x', [], [1, null], [1, -2], [1, 'a'], Array(99).fill(0)]) assert.ok(!sana(bad), JSON.stringify(bad));
    assert.deepEqual([...DATOS].sort(), Object.keys(hoja()).sort()); for (const s of SPORTS) assert.ok(DATOS.every((k) => ROTULO[s][k]));
});

for (const sport of SPORTS) {
    test(`${sport}: suma lo jugado en el año y en el club; lo simulado no, y al empezar otro año el del año vuelve a cero`, () => {
        let c = club(sport, 11); const got = new Map<string, number>(), here = new Map<string, number>();
        for (let y = 0; y < 3; y++) {
            here.clear();
            for (let n = 0; !c.closed; n++) {
                const mine = !!nextMatch(c), cancha = n % 3 === 0, q = day(c, cancha);
                // Quiénes jugaron: a los que les subió la cuenta de partidos.
                if (mine && cancha) for (const p of q.squad) { const was = c.squad.find((x) => x.id === p.id); if (was && p.pj > was.pj) { got.set(p.id, (got.get(p.id) ?? 0) + 1); here.set(p.id, (here.get(p.id) ?? 0) + 1); } }
                c = q;
            }
            for (const p of c.squad) {
                const yr = leer(c.files[p.id].yr), st = leer(c.files[p.id].st), a = here.get(p.id) ?? 0, b = got.get(p.id) ?? 0;
                assert.equal(yr?.n ?? 0, a); assert.equal(st?.n ?? 0, b); assert.ok(a <= p.pj);
                if (yr) assert.deepEqual(yr, { ...hoja(a), n: a }); if (st) assert.deepEqual(st, { ...hoja(b), n: b });
            }
            assert.ok(here.size >= STARTERS[sport]); assert.ok(sound(c)); assert.deepEqual(json(c), c);
            c = nextSeason(renewAll({ ...c, credits: 99999 }, 3));
            assert.ok(Object.values(c.files).every((b) => b.yr === undefined)); assert.ok(c.squad.some((p) => leer(c.files[p.id].st)));
        }
        assert.ok(c.squad.some((p) => (got.get(p.id) ?? 0) > (here.get(p.id) ?? 0)), 'alguien suma más de un año');
    });
    test(`${sport}: simular todo no deja números, y sumarlos no le cambia nada al resto de la temporada`, () => {
        const a = season(club(sport, 3), () => false), b = season(club(sport, 3), () => true);
        assert.ok(Object.values(a.files).every((q) => !q.yr && !q.st)); assert.ok(Object.values(b.files).some((q) => q.st)); assert.deepEqual(sinPremios(antes(b)), sinPremios(antes(a)));
        // Si el motor no dejó ninguna planilla, no se anotan partidos en cero.
        const c = day(club(sport, 3), true, () => ({})); assert.ok(Object.values(c.files).every((q) => !q.yr && !q.st));
        // El que jugó y no hizo nada sí suma su partido.
        const d = day(club(sport, 3), true, (ids) => ({ [ids[0]]: hoja() })), l = Object.values(d.files).filter((q) => q.yr); assert.ok(l.length >= STARTERS[sport]); assert.equal(l.filter((q) => leer(q.yr)!.tackles > 0).length, 1);
    });
    test(`${sport}: una partida de antes abre igual, no inventa y empieza a contar desde ahí`, () => {
        let c = club(sport, 8); for (let i = 0; i < 6; i++) c = day(c, true); const old = antes(c), open = migrateCareer(json(old))!;
        assert.deepEqual(open, old); assert.ok(sound(open)); assert.ok(open.squad.some((p) => p.pj > 0)); assert.ok(open.squad.every((p) => leer(open.files[p.id].yr) === null && leer(open.files[p.id].st) === null));
        const u = unpackCareer(packCareer(old), sport); assert.ok(u.ok); assert.deepEqual(u.career, old);
        let n = open; while (!nextMatch(n)) n = day(n); n = day(n, true); const p = n.squad.find((q) => n.files[q.id].st)!; assert.equal(leer(n.files[p.id].st)!.n, 1, 'los partidos de antes no se cuentan'); assert.ok(n.squad.some((q) => q.pj > (leer(n.files[q.id].st)?.n ?? 0) && n.files[q.id].st));
        // Las guardadas de verdad con la versión 3 y con la 5.
        for (const f of [`club-v3-${sport}`, ...(sport === 'rugby' ? ['club-v5-mezcla-m'] : [])]) {
            const raw = JSON.parse(readFileSync(new URL(`./fixtures/${f}.json`, import.meta.url), 'utf8')) as Career, q = migrateCareer(raw)!; assert.ok(sound(q), f); assert.ok(q.squad.every((x) => !leer(q.files[x.id].st)));
            assert.ok(sound(nextSeason(renewAll(season(q, () => true), 2))), f);
        }
    });
    test(`${sport}: la copia de seguridad lleva los números y rechaza los rotos`, () => {
        const c = day(club(sport, 6), true), u = unpackCareer(packCareer(c), sport), id = c.squad[0].id; assert.ok(u.ok); assert.deepEqual(u.career, c);
        for (const bad of [null, [1, null], 'x', [1, -4]]) for (const k of ['yr', 'st']) assert.ok(!unpackCareer(packCareer({ ...c, files: { ...c.files, [id]: { ...c.files[id], [k]: bad } } } as Career), sport).ok, `${k} ${JSON.stringify(bad)}`);
    });
    test(`${sport}: con cuarenta en el plantel pesa poco y no crece con los años`, () => {
        let c = club(sport, 2); const rng = createRng(1), kilos: number[] = [];
        for (let i = 0; c.squad.length < 40; i++) { const p = makePlayer(rng, `yo-9${i}`, POSITIONS[sport][i % POSITIONS[sport].length], 45, c.gender); c.squad.push(p); c.files[p.id] = { since: 1, yrs: 0, pj: 0, g: 0, end: 30 }; }
        const gorda: Planilla = { tackles: 18, errados: 11, metros: 120, quiebres: 10, pases: 40, robos: 10, perdidas: 10, penales: 10 };
        // El peor caso: los cuarenta juegan todas las fechas.
        for (let y = 0; y < 12; y++) {
            for (const b of Object.values(c.files)) { delete b.yr; for (let n = 0; n < 24; n++) { b.yr = sumar(b.yr, gorda); b.st = sumar(b.st, gorda); } }
            kilos.push(JSON.stringify(c).length - JSON.stringify(antes(c)).length);
        }
        assert.ok(c.squad.length === 40 && kilos.at(-1)! < 40 * 110, kilos.join(' ')); assert.ok(kilos.at(-1)! - kilos[1] < 40 * 12, 'solo suma alguna cifra'); assert.ok(squadMax(c) >= 40);
    });
}

test('el que se va se lleva lo que hizo en el club, y el que pasa por la lista de traspasos no arrastra el año', () => {
    let c = club('rugby', 4); for (let i = 0; i < 4; i++) c = day(c, true); c = { ...c, credits: 90000 };
    // Uno de los que no son fundadores, que son los que se pueden vender.
    const p0 = c.squad[STARTERS.rugby + 1], id = 'yo-700', p = { ...p0, id }; c = { ...c, squad: c.squad.map((q) => (q.id === p0.id ? p : q)), files: { ...Object.fromEntries(Object.entries(c.files).filter(([k]) => k !== p0.id)), [id]: { ...c.files[p0.id], yr: sumar(undefined, hoja()), st: sumar(sumar(undefined, hoja()), hoja()) } } };
    const sold = sell(c, id); assert.notEqual(sold, c); assert.deepEqual(sold.ex.at(-1)!.bio?.st, c.files[id].st); assert.ok(sound(sold));
    const gone = answer({ ...c, bid: { pid: id, club: c.divs[c.div].find((q) => q !== ME)!, pay: 10 } }, 'vender'); assert.deepEqual(gone.ex.at(-1)!.bio?.st, c.files[id].st); assert.ok(sound(gone));
    const away = toList(c, id); assert.notEqual(away, c); assert.deepEqual(away.tr!.list[0].bio!.yr, c.files[id].yr); assert.deepEqual(fromList(away, id).files[id].st, c.files[id].st);
    const next = nextSeason(renewAll(season(away, () => false), 3)), q = next.tr!.list.find((x) => x.p.id === id)!; assert.equal(q.bio!.yr, undefined); assert.deepEqual(q.bio!.st, c.files[id].st); assert.ok(sound(next));
});

test('los destacados son los mejores de los dos equipos, siempre los mismos y sin nadie en cero', () => {
    for (const sport of SPORTS) {
        const c = club(sport, 9), n = nextMatch(c)!, a = teamFor(c, ME).players, b = teamFor(c, n.rival).players, X = { ...hoja(), quiebres: 3 };
        const hojas = { [a[0].id]: { ...X, tackles: 20 }, [b[1].id]: { ...X, metros: 200 }, [a[2].id]: { ...X, robos: 5 }, [b[3].id]: X, nadie: { ...X, tackles: 99 } }, l = destacados(sport, hojas, [a, b]), at = (k: string) => l.find((q) => q.k === k)!;
        assert.equal(l.length, 3); assert.deepEqual([at('metros').id, at('metros').side, at('metros').n, at('metros').name], [b[1].id, 1, 200, nameOf(b[1])]); assert.deepEqual([at('robos').id, at('robos').side], [a[2].id, 0]);
        if (sport === 'rugby') assert.deepEqual([at('tackles').id, at('tackles').n], [a[0].id, 20], 'el que no está en ningún equipo no sale');
        assert.deepEqual(destacados(sport, Object.fromEntries(Object.entries(hojas).reverse()), [a, b]), l);
        assert.deepEqual(destacados(sport, {}, [a, b]), []); assert.deepEqual(destacados(sport, { [a[0].id]: { ...hoja(0) } }, [a, b]), []);
    }
});
test('lo que deja el motor entra en la carrera y en los destacados', () => {
    for (const sport of SPORTS) {
        const c = autoLineup(club(sport, 5)), n = nextMatch(c)!, m = runMatch(createMatch(sport, teamFor(c, n.h), teamFor(c, n.a), { seed: 3, seconds: 120, difficulty: 'normal', human: -1 })), side = n.h === ME ? 0 : 1; assert.ok(m.over);
        const ids = m.teams[side].players.slice(0, STARTERS[sport]).map((p) => p.id), r = simulateMine(c), q = advance({ ...c, rng: r.rng }, { ...r.played, ids, planilla: m.planilla }), some = Object.keys(m.planilla).length > 0;
        assert.equal(ids.every((id) => leer(q.files[id].yr)?.n === 1), some, 'sin planillas del motor no se anota nada'); assert.ok(sound(q));
        for (const id of ids) if (m.planilla[id]) assert.equal(leer(q.files[id].yr)!.tackles, Math.round(m.planilla[id].tackles));
        assert.equal(destacados(sport, m.planilla, [m.teams[0].players, m.teams[1].players]).length > 0, some);
    }
});
