/* El calendario del año, simular hasta un día y dirigir desde el banco. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEAGUES } from '../data/leagues.ts';
import { findClub, STARTERS, toMatchTeam, CLUBS, type Sport } from '../data/model.ts';
import { DT, emptyInput } from '../match/core.ts';
import { createMatch } from '../match/run.ts';
import { antes, dias, fechas, mes, pasarHasta, pendiente, semana, sumar, type Fecha } from '../season/calendario.ts';
import { advance, answer, autoLineup, decide, ME, newCareer, nextMatch, nextSeason, sign, simulateMine, type Career } from '../season/club.ts';
import { DILEMMAS } from '../season/decisions.ts';
import { winnerOf } from '../season/league.ts';

const kit = { a: '#14203a', b: '#ffd23f', shorts: '#14203a', pattern: 'aros' as const };
const propio = (sport: Sport, seed = 5): Career => newCareer({ sport, gender: sport === 'hockey' ? 'f' : 'm', seed, club: { id: ME, name: 'Prueba', short: 'PRU', kit, level: 50, gender: 'm', group: 'propio' } });
const real = (sport: Sport, league: string, at = 1): Career => { const l = LEAGUES[sport].find((q) => q.id === league)!, id = l.clubs[at]; return newCareer({ sport, gender: l.gender ?? 'm', club: { ...findClub(sport, id)! }, from: id, league, seed: 4 }); };
/** El plantel, mucho mejor: gana casi todo y llega a las copas. */
const fuerte = (c: Career) => c.squad.map((p) => ({ ...p, sk: Object.fromEntries(Object.entries(p.sk).map(([k, v]) => [k, Math.min(99, v + 25)])) as typeof p.sk }));
const orden = (q: { y: number; m: number; d: number }) => q.y * 10000 + q.m * 100 + q.d;

test('los días: el almanaque da bien, la liga cae sábado y las copas miércoles', () => {
    assert.equal(semana({ y: 2026, m: 12, d: 28 }), 0); assert.equal(semana({ y: 2027, m: 2, d: 28 }), 6); assert.equal(semana({ y: 2028, m: 2, d: 29 }), 1);
    assert.deepEqual(sumar({ y: 2027, m: 12, d: 30 }, 3), { y: 2028, m: 1, d: 2 }); assert.deepEqual(sumar({ y: 2028, m: 2, d: 28 }, 1), { y: 2028, m: 2, d: 29 });
    const l = mes(2027, 3); assert.equal(l.length % 7, 0); assert.equal(l.filter(Boolean).length, 31); assert.equal(l.indexOf(1), semana({ y: 2027, m: 3, d: 1 }));
    for (const c of [propio('rugby'), propio('hockey'), real('rugby', 'ar-urba-top14')]) {
        const d = dias(c); assert.equal(d.length, c.cal.length);
        d.forEach((q, i) => { assert.equal(semana(q), ['local', 'inter', 'conti', 'campeones'].includes(c.cal[i].k) ? 2 : 5); if (i) assert.ok(orden(q) > orden(d[i - 1])); });
    }
});
/** Juega el año a mano y en cada fecha mira el calendario. Devuelve los partidos que se vieron de cada torneo. */
function mirar(from: Career, nombre: string, guarda = false): { c: Career; de: Record<string, number> } {
    let c = from, etapa = c.real?.noa?.stage; const de: Record<string, number> = {}, dicho = new Map<number, string>(), pasado = new Map<number, string>();
    const firma = (f: Fecha) => [f.torneo, f.rival, f.local, f.my, f.his, f.como, f.libre].join('|');
    for (let guard = 0; !c.closed && guard < 120; guard++) {
        const l = fechas(c), n = nextMatch(c), i = c.day, hoy = l[i], t = `${nombre} ${orden(hoy.dia)} ${n?.label ?? 'libre'}`;
        if (c.real?.noa?.stage !== etapa) { etapa = c.real!.noa!.stage; dicho.clear(); }
        for (const f of [...antes(c), ...l]) if (f.estado === 'jugada') { const era = pasado.get(orden(f.dia)); if (era) assert.equal(firma(f), era, `${t}: cambió lo del ${orden(f.dia)}`); }
        for (const f of l) { if (f.estado === 'jugada') pasado.set(orden(f.dia), firma(f)); else if (f.rival && i !== f.i) dicho.set(orden(f.dia), f.rival); if (f.i) assert.ok(orden(f.dia) > orden(l[f.i - 1].dia)); }
        assert.equal(hoy.estado, 'hoy'); assert.equal(hoy.rival, n?.rival, t); assert.equal(hoy.libre, n ? undefined : 'libre', t);
        if (!n) { c = advance(c, null); continue; }
        assert.equal(hoy.local, n.h === ME, t); if (dicho.has(orden(hoy.dia))) assert.equal(n.rival, dicho.get(orden(hoy.dia)), `${t}: era otro rival`);
        const torneo = hoy.torneo, q = autoLineup(c), s = simulateMine(q), r = s.played.result, local = r.h === ME, era = c; c = advance({ ...q, rng: s.rng }, s.played);
        // Con copas en la primera etapa del NOA hace falta el calendario de antes.
        if (guarda && c.real?.noa?.stage !== era.real?.noa?.stage) c.real!.noa!.first = Object.assign(c.real!.noa!.first!, { cal: era.cal });
        const f = (c.real?.noa?.stage === era.real?.noa?.stage ? fechas(c) : antes(c)).find((x) => orden(x.dia) === orden(hoy.dia))!;
        assert.ok(f, `${t}: se perdió`); assert.equal(f.rival, n.rival, t); assert.equal(f.torneo, torneo, t); assert.equal(f.local, local, t); assert.deepEqual([f.my, f.his], local ? [r.hs, r.as] : [r.as, r.hs], t);
        assert.equal(f.como, r.hs === r.as && !n.knockout ? 'E' : winnerOf(r) === ME ? 'G' : 'P', t); de[n.kind] = (de[n.kind] ?? 0) + 1;
    }
    assert.ok(c.closed, `${nombre}: el año termina`); const fin = fechas(c); assert.ok(fin.every((f) => f.estado === 'jugada' && f.libre !== 'definir' && f.libre !== 'perdido')); assert.ok(fin.at(-1)!.dia.y === from.season + 2026, `${nombre}: entra en el año`);
    return { c, de };
}
test('cada partido del año aparece en su día, antes con el rival y después con el resultado, y lo jugado no se corre', () => {
    const total: Record<string, number> = {}, van = (from: Career, nombre: string, anios = 1) => { let c = from; for (let k = 0; k < anios; k++) { const o = mirar(c, `${nombre} ${c.season}`); for (const [q, n] of Object.entries(o.de)) total[q] = (total[q] ?? 0) + n; if (k + 1 < anios) c = nextSeason({ ...o.c, party: [] }); } };
    van({ ...propio('rugby', 1), squad: fuerte(propio('rugby', 1)) }, 'Mi Club', 1); van(propio('hockey', 9), 'Mi Club hockey'); 
    const casos: [Sport, string, number, number][] = [['rugby', 'ar-urba-top14', 0, 2], ['rugby', 'ar-noa-a', 2, 2], ['rugby', 'ar-noa-b', 5, 1], ['rugby', 'sra', 1, 2], ['rugby', 'urc', 0, 2], ['rugby', 'top14', 0, 2], ['rugby', 'pe-liga', 3, 1], ['rugby', 'usf-d1-oeste', 1, 1], ['rugby', 'es-dh', 0, 1], ['rugby', 'ar-noa-desarrollo', 0, 1], ['hockey', 'met-d', 2, 1]].filter(([q, id]) => LEAGUES[q as Sport].some((l) => l.id === id)) as [Sport, string, number, number][];
    for (const [sport, league, at, anios] of casos) van(real(sport, league, at), league, anios);
    { let c = real('rugby', 'ar-noa-a', 0); for (let k = 0; k < 3; k++) { const o = mirar({ ...c, squad: fuerte(c) }, `NOA con copas ${c.season}`, true); for (const [q, n] of Object.entries(o.de)) total[q] = (total[q] ?? 0) + n; c = nextSeason({ ...o.c, party: [] }); } }
    for (const liga of ['ar-noa-desarrollo', 'ar-noa-b']) { let c = real('rugby', liga, 0); if (liga !== 'ar-noa-b') c = { ...c, squad: fuerte(c) }; for (const [q, n] of Object.entries(mirar(c, 'reclasificación').de)) total[q] = (total[q] ?? 0) + n; }
    // De la última división a la copa de su región y la del mundo.
    { let c = propio('hockey', 1); for (let k = 0; k < 9; k++) { const o = mirar({ ...c, squad: fuerte(c) }, `Mi Club ${c.season}`); for (const [q, n] of Object.entries(o.de)) total[q] = (total[q] ?? 0) + n; c = nextSeason({ ...o.c, party: [] }); } }
    for (const q of ['liga', 'copa', 'local', 'conti', 'campeones', 'ascenso', 'reclas']) assert.ok(total[q] > 1, `${q}: ${JSON.stringify(total)}`);
});
test('todas las ligas del juego entran en el año, sin dos fechas el mismo día', () => {
    for (const sport of ['rugby', 'hockey'] as const) for (const l of LEAGUES[sport]) { const c = real(sport, l.id, 0), d = dias(c); assert.ok(d.at(-1)!.m <= 12 && d.at(-1)!.y === 2027, l.id); d.forEach((q, i) => assert.ok(!i || orden(q) > orden(d[i - 1]))); }
    const cal = Array.from({ length: 76 }, (_, n) => ({ k: 'liga' as const, n })), d = dias({ cal, season: 1, real: null }); assert.equal(d.at(-1)!.y, 2027); assert.deepEqual([...new Set(d.map(semana))].sort(), [2, 5]);
});
/** Como lo hace Inicio (`after` y `onSim` en ClubMode): simula una, y las fechas en las que el club no juega pasan solas. */
function aMano(c: Career, S: number): Career {
    if (!nextMatch(c)) return advance(c, null);
    const flojos = (q: Career) => q.squad.slice(0, S).filter((p) => p.energy < 60).length, roto = (q: Career) => q.squad.slice(0, S).some((p) => p.inj), best = autoLineup(c); if (roto(c) || flojos(best) < flojos(c)) c = best;
    const q = simulateMine(c); let n = advance({ ...c, rng: q.rng }, q.played);
    while (!n.closed && !nextMatch(n) && !n.party.length && !n.ask && !n.bid && !n.offers.length) { const x = advance(n, null); if (x === n) break; n = { ...x, news: [...n.news, ...x.news] }; }
    return n;
}
/** Contesta lo que haya, siempre lo primero. */
const resolver = (c: Career): Career => { let q = { ...c, party: [] as Career['party'] }; if (q.ask) { const x = decide(q, 0); q = x.ask ? { ...x, ask: null } : x; } if (q.bid) q = answer(q, 'rechazar'); return q.offers.length ? sign(q, 0) : q; };
test('simular hasta un día da lo mismo que simular a mano fecha por fecha, y no saltea nada', () => {
    const vio: Record<string, number> = {};
    for (const from of [propio('rugby', 7), propio('hockey', 7), real('rugby', 'ar-urba-top14', 9), real('rugby', 'ar-noa-a', 2)]) {
        const S = STARTERS[from.sport], foto = JSON.stringify(from); assert.equal(pasarHasta(from, 4, S).freno, from.offers.length ? 'decision' : pasarHasta(from, 4, S).freno);
        let c = from;
        for (let k = 0; k < 120 && !c.closed; k++) {
            c = resolver(c); assert.ok(!pendiente(c)); const hasta = k % 3 ? c.cal.length - 1 : Math.min(c.cal.length - 1, c.day + 4), tope = orden(dias(c)[hasta]), etapa = c.real?.noa?.stage, o = pasarHasta(c, hasta, S);
            assert.equal(JSON.stringify(pasarHasta(c, hasta, S).c), JSON.stringify(o.c)); assert.equal(o.n, o.pg + o.pe + o.pp);
            // A mano, se para donde la pantalla muestra algo para resolver.
            let m = c, n = 0; while (!m.closed && !m.party.length && !pendiente(m) && m.real?.noa?.stage === etapa && orden(dias(m)[m.day]) <= tope && !(n && o.freno === 'mail' && m.day === o.c.day)) { if (nextMatch(m)) n++; m = aMano(m, S); }
            if (o.freno !== 'plantel') { assert.equal(JSON.stringify(o.c), JSON.stringify(m), `fecha ${c.day} hasta ${hasta}, ${o.freno}`); assert.equal(o.n, n); }
            if (!o.freno) assert.ok(orden(dias(o.c)[o.c.day]) > tope); else vio[o.freno] = (vio[o.freno] ?? 0) + 1;
            assert.ok(o.c !== c, 'siempre avanza'); c = o.c;
        }
        assert.ok(c.closed); assert.equal(pasarHasta(c, 99, S).c, c, 'con el año cerrado no hace nada'); assert.equal(JSON.stringify(from), foto, 'no toca la partida de antes');
    }
    assert.ok(vio.decision > 0 && vio.fin === 4 && vio.etapa === 1, JSON.stringify(vio));
});
test('con algo sin decidir el tiempo no pasa, y un título frena', () => {
    const c = resolver(propio('rugby', 7)), S = STARTERS.rugby;
    for (const q of [{ ...c, ask: { id: DILEMMAS[0].id } as Career['ask'] }, { ...c, bid: { pid: c.squad[0].id, club: c.divs[c.div].find((id) => id !== ME)!, pay: 10 } }, { ...c, offers: propio('rugby', 7).offers }]) if (pendiente(q)) { const o = pasarHasta(q, 5, S); assert.equal(o.freno, 'decision'); assert.equal(o.c, q); assert.equal(o.n, 0); }
    const f = pasarHasta({ ...c, party: [{ kind: 'liga', title: 'x', n: 1, prize: 0, nth: 1, names: [] }] }, 5, S); assert.equal(f.freno, 'titulo'); assert.equal(f.n, 0);
    // Una oferta por alguien que ya no está no traba nada.
    assert.ok(!pendiente({ ...c, bid: { pid: 'nadie', club: 'x', pay: 1 } }));
    const roto = { ...c, squad: c.squad.map((p) => ({ ...p, inj: 3 })) }, r = pasarHasta(roto, 5, S); assert.equal(r.freno, 'plantel'); assert.equal(r.c, roto);
});
test('dirigir: la táctica se cambia en pleno partido y los cambios los hace el usuario', () => {
    for (const sport of ['rugby', 'hockey'] as const) {
        const [x, y] = CLUBS[sport], jugar = (coach?: 0 | 1, ancho = 0.5) => {
            const m = createMatch(sport, toMatchTeam(sport, x, 3), toMatchTeam(sport, y, 4), { seed: 10, seconds: 120, difficulty: 'normal', human: -1, coach });
            for (let n = 0; n < 60 / DT * 12 && !m.over; n++) { if (m.phase === 'half') m.resume(); if (n === 900) m.teams[0].tactics = { ...m.teams[0].tactics, ancho }; m.step(emptyInput()); }
            assert.ok(m.over); return m;
        };
        const solo = jugar(), banco = jugar(0), mas = jugar(0, 1);
        assert.equal(banco.subs[0], 0, 'nadie cambia por vos'); assert.ok(banco.subs[1] > 0); assert.ok(solo.subs[0] > 0);
        assert.notEqual(JSON.stringify([mas.score, mas.stats]), JSON.stringify([banco.score, banco.stats]), 'la orden se nota');
    }
});
