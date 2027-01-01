import assert from 'node:assert/strict';
import test from 'node:test';
import { leagueById } from '../data/leagues.ts';
import { findClub } from '../data/model.ts';
import { reglaDe } from '../data/reglas.ts';
import { abreSiete, applyCampeonatos, mioNow, propiosDe, sieteHoy, YO } from '../season/campeonatos.ts';
import { advance, cambiarCodigo, codigoBlock, decide, newCareer, nextMatch, nextSeason, seeTurn, setRegla, simulateMine, turnOf, yearOf, type Career } from '../season/club.ts';
import { copasDe, lugares } from '../season/copas.ts';
import { newLeague, nextGame, playAll } from '../season/custom.ts';
import { sound } from '../season/backup.ts';
import { hayJuegos, sietesDe } from '../season/mundo-siete.ts';
import { PLANTEL, puedeIr, WINDOW } from '../season/windows.ts';

const abre = (liga: string, club?: string, seed = 7): Career => { const id = club ?? leagueById('rugby', liga)!.clubs[0]; return newCareer({ sport: 'rugby', gender: 'm', club: { ...findClub('rugby', id)! }, from: id, league: liga, seed }); };
const paso = (c: Career): Career => { if (!nextMatch(c)) return advance(c, null); const q = simulateMine(c); return advance({ ...c, rng: q.rng }, q.played); };
const hasta = (c: Career, f: (c: Career) => boolean, n = 90) => { for (let i = 0; i < n && !f(c) && !c.closed; i++) { if (c.ask) c = decide(c, 1); c = paso(c); } return c; };
const liga = (ids: string[]) => newLeague({ id: 'mi-siete', name: 'Mi seven', sport: 'rugby', gender: 'm', teams: ids, humans: [], legs: 2, playoff: 4, difficulty: 'normal', seconds: 180, shape: { seven: true }, carrera: true } as never, 5);

test('los dos Mundiales esperan a que terminen las ligas', () => {
    const y = { ...yearOf(abre('top14')), season: 1 }, de = (done: number) => copasDe({ ...y, done }), es = (q: { id: string; sel?: boolean; juv?: boolean; name: string }) => (q.sel && !q.juv && q.id.endsWith('mundial')) || q.name === 'Mundial de Clubes';
    for (const done of [0, 0.3, 0.7, 0.99]) for (const q of de(done).filter(es)) { assert.equal(q.results.length, 0, `${q.name} a ${done}`); assert.equal(q.espera, true); }
    const fin = de(1).filter(es); assert.ok(fin.some((q) => q.sel), 'en 2027 hay Mundial'); for (const q of fin) assert.ok(q.champion);
    for (const s of [2, 3, 4]) assert.ok(!copasDe({ ...y, season: s, done: 1 }).some((q) => q.sel && !q.juv && q.id.endsWith('mundial')), `temporada ${s}`);
    assert.ok(copasDe({ ...y, season: 5, done: 1 }).some((q) => q.sel && !q.juv && q.id.endsWith('mundial')));
});

test('el seven del mundo avanza con el año y termina con campeones', () => {
    const y = yearOf(abre('top14'));
    for (const gender of ['m', 'f'] as const) for (const season of [1, 2]) {
        const fin = sietesDe({ ...y, gender, season, done: 1 }), medio = sietesDe({ ...y, gender, season, done: 0.45 });
        assert.ok(fin.length >= 6); for (const q of fin) { assert.ok(q.champion, q.name); assert.ok(q.ids.every((id) => findClub('rugby', id)), q.name); }
        assert.equal(fin.some((q) => q.name === 'Juegos Olímpicos'), hayJuegos(season));
        const a = medio.find((q) => q.id === 'copa-siete-1')!, b = fin.find((q) => q.id === 'copa-siete-1')!; assert.ok(a.now > 0 && a.now < 6 && !a.champion); assert.deepEqual(a.results, b.results.slice(0, a.results.length));
        assert.equal(fin.find((q) => q.id === 'copa-siete-mundial')!.ids.length, 12);
        // Cada partido está en su lugar: la pantalla los busca por orden.
        for (const q of [...medio, ...fin].filter((x) => x.etapas)) q.rounds.slice(0, q.now).flat().forEach((g, i) => assert.deepEqual([q.results[i].h, q.results[i].a], g));
    }
    assert.equal(sietesDe({ ...y, season: 2, done: 1 }).find((q) => q.name === 'Juegos Olímpicos')!.ids.length, 12);
    const l = lugares('rugby', 'm', 1, copasDe({ ...y, done: 1 })).find((q) => q.id === 'seven')!; assert.deepEqual(l.parts.map((p) => p.title), ['Selecciones', 'Ligas profesionales']);
});

test('cada unión cita con su regla y se puede cambiar', () => {
    const c = abre('top14'), p = { ...c.squad[0], age: 24 }; assert.equal(reglaDe(undefined, 'ENG'), 'liga'); assert.equal(reglaDe(undefined, 'ARG'), 'libre');
    assert.ok(puedeIr(p, 'ENG', 'ENG')); assert.ok(!puedeIr(p, 'ENG', 'FRA')); assert.ok(puedeIr(p, 'FRA', 'FRA')); assert.ok(puedeIr(p, 'RSA', 'FRA')); assert.ok(!puedeIr(p, 'WAL', 'FRA')); assert.ok(puedeIr({ ...p, age: 30 }, 'WAL', 'FRA'));
    const q = setRegla(setRegla(c, 'ENG', 'libre'), 'RSA', 'liga'); assert.ok(puedeIr(p, 'ENG', 'FRA', q.real!.reglas)); assert.ok(!puedeIr(p, 'RSA', 'FRA', q.real!.reglas)); assert.ok(sound(q));
});

test('en una ventana se van muchos y el club llega a los cuarenta', () => {
    let most = 0;
    for (const id of leagueById('rugby', 'top14')!.clubs.slice(0, 6)) {
        const c = hasta(abre('top14', id), (q) => q.squad.some((p) => p.sel && p.inj === WINDOW)), fuera = c.squad.filter((p) => p.sel && p.sel !== '7S').length; most = Math.max(most, fuera);
        if (fuera > 3) assert.ok(c.squad.length >= PLANTEL, `${id}: ${c.squad.length}`); assert.ok(c.squad.filter((p) => !p.inj).length >= 23, id);
    }
    assert.ok(most > 5, `el que más cede, ${most}`);
});

test('el seven propio se juega durante el año, deja algo de plata y se puede jugar a mano', () => {
    const L = leagueById('rugby', 'top14')!.clubs; applyCampeonatos('rugby', [liga(L.slice(0, 8))]);
    try {
        let c = abre('top14', L[0]); const sin = (() => { applyCampeonatos('rugby', []); const q = paso(abre('top14', L[0])); applyCampeonatos('rugby', [liga(L.slice(0, 8))]); return q.credits; })();
        const uno = paso(c); assert.ok(uno.news.some((q) => q.startsWith('Seven: ')) || uno.credits === sin);
        // A mano: se abre en el partido propio, y al avanzar no se vuelve a jugar.
        c = hasta(c, (q) => !!sieteHoy(q)); const h = sieteHoy(c)!; assert.ok(h); let a = abreSiete(c); const g = nextGame(mioNow(a, h.id)!.l)!; assert.ok([g.h, g.a].includes(YO));
        a = { ...a, mios: a.mios!.map((m) => ({ ...m, l: playAll(m.l, [], 1) })) }; const r = mioNow(a, h.id)!.l.results.at(-1)!, b = paso(a); assert.deepEqual(mioNow(b, h.id)!.l.results[mioNow(a, h.id)!.l.results.length - 1], r);
        // Uno pasa al seven y no está para el quince.
        const p = c.squad.slice().reverse().find((x) => !codigoBlock(c, x))!; let d = cambiarCodigo(c, p.id); assert.equal(d.squad.find((x) => x.id === p.id)!.sel, '7S'); assert.ok(codigoBlock(d, d.squad.find((x) => x.id === p.id)!)); assert.ok(sound(d));
        d = paso(d); assert.equal(d.squad.find((x) => x.id === p.id)?.sel, '7S'); assert.ok(d.squad.slice(0, 15).every((x) => x.sel !== '7S'));
        c = hasta(d, () => false); assert.ok(c.closed); const m = mioNow(c, 'mi-siete')!; assert.ok(m.l.champion && m.paid); assert.ok((m.cobrados ?? 0) >= 14); assert.ok(c.done?.some((x) => x.t === 'Mi seven')); assert.ok(propiosDe(c)[0].champion); assert.ok(sound(c));
        while (turnOf(c)) { const n = seeTurn(c); if (n === c) break; c = n; } const n = nextSeason(c); assert.ok(!n.mios); const s = n.squad.find((x) => x.id === p.id); if (s) { assert.equal(s.sel, '7S'); assert.equal(codigoBlock(n, s), null); assert.equal(cambiarCodigo(n, p.id).squad.find((x) => x.id === p.id)!.sel, undefined); }
    } finally { applyCampeonatos('rugby', []); }
});

test('sin un seven propio, de vez en cuando uno pide irse y vuelve', () => {
    let pidio = 0, volvio = 0;
    for (const [n, id] of leagueById('rugby', 'top14')!.clubs.slice(0, 8).entries()) {
        let c = abre('top14', id, 20 + n); for (let i = 0; i < 40 && !c.closed; i++) { if (c.ask?.id.startsWith('siete-')) { pidio++; const pid = c.ask.pid!; c = decide(c, 0); assert.equal(c.squad.find((p) => p.id === pid)!.sel, '7S'); const k = c.files[pid].s7!.k; if (k !== 'club') { for (let n = 0; n < 9 && !c.closed && c.files[pid]?.s7; n++) { if (c.ask) c = decide(c, 1); c = paso(c); } if (!c.closed && !c.squad.find((p) => p.id === pid)?.sel) volvio++; } } else if (c.ask) c = decide(c, 1); c = paso(c); }
    }
    assert.ok(pidio >= 1 && pidio <= 7, `${pidio} pidieron`); assert.ok(volvio <= pidio);
});
