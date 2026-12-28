/* La carrera de pateador: siempre igual, se puede pasar entera, cada etapa cuesta más y lo guardado roto no rompe nada. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRng, type Rng } from '../../career/engine/random.ts';
import { adentroDe, anotar, armar, DESAFIOS, estrellas, ETAPAS, leerAvance, metros, pasados, PATADAS, pieDe, POR_ETAPA, viento, type Avance, type Desafio } from '../daily/pateador.ts';
import { findClub } from '../data/model.ts';
import { emptyInput, feed } from '../match/core.ts';
import { RELOJ, RugbyMatch } from '../match/rugby.ts';

/** Cómo patea el que juega. Sin `rng`, perfecto; con él, con el pulso, la fuerza y el cálculo del viento de una persona. */
const jugar = (d: Desafio, rng?: Rng, pie = ETAPAS[d.etapa].pie, club = 'ar-casi') => {
    const { home, away, opt } = armar(d, pie, 'Prueba', findClub('rugby', club)!), m = new RugbyMatch(home, away, { ...opt, human: 0, practice: 'palos' }), i = emptyInput(), at = m.att(0), notes: string[] = [];
    // En Fácil la mira ya dice adónde la lleva el viento, y hasta Normal se marca la fuerza que hace falta: ahí no hay nada que calcular.
    const ve = d.difficulty === 'facil' || d.difficulty === 'normal';
    const mano = () => (rng ? { slip: rng.normal(0.035, 0.045), viento: rng.normal(1, d.difficulty === 'facil' ? 0 : 0.28), extra: rng.normal(0.08, ve ? 0.035 : 0.07), mira: rng.normal(0, 0.5) } : { slip: 0.03, viento: 1, extra: 0.03, mira: 0 });
    let h = mano(), last = 9, was: unknown = null, k = 0; const lugares: number[][] = [];
    for (; k < 60 * 240 && !m.over; k++) {
        const p = m.placeKick!; let b = false; i.mx = i.mz = 0;
        if (p !== was) { was = p; h = mano(); last = 9; lugares.push([p.x * at, p.z * at, ...p.air]); }
        if (p.stage < 2) {
            const D = Math.hypot(50 * at - p.x, p.z), a = Math.atan2(-p.z, 50 * at - p.x), T = Math.max(1.75, 1.15 + (D * 1.5) / 48) / 1.5, want = -Math.atan2(((p.air[1] * RELOJ.blow * T * T) / 2) * h.viento + h.mira, D);
            if (p.stage === 0) { const q = want - p.yaw; if (Math.abs(q) > 0.002) { const v = Math.sign(q) * Math.min(1, 0.15 + Math.abs(q) * 8); i.mx = -Math.sin(a) * v; i.mz = Math.cos(a) * v; } else b = p.t > 0.4; }
            else if (p.pw === undefined) b = m.meter!.v > Math.min(0.98, p.need + h.extra);
            else { const v = m.meter!.v, sp = last < 9 ? (last - v) * 60 : 1; last = v; b = v <= -h.slip * sp; }
        }
        feed(i.b, b); const id = m.noticeId; m.step(i); if (m.noticeId !== id) notes.push(`${m.notice!.text}|${m.notice!.sub ?? ''}`);
    }
    return { m, notes, lugares, seg: k / 60 };
};

test('son veinticuatro, en cuatro etapas, de cinco patadas adentro de la cancha', () => {
    assert.equal(DESAFIOS.length, 24); assert.equal(new Set(DESAFIOS.map((d) => d.id)).size, 24); assert.equal(new Set(DESAFIOS.map((d) => d.title)).size, 24);
    for (const d of DESAFIOS) {
        assert.equal(d.tiros.length, PATADAS); assert.ok(d.piden >= 2 && d.piden < PATADAS); assert.doesNotMatch(d.title, /[!¡]/);
        for (const q of d.tiros) assert.ok(q.fondo >= 5 && q.fondo <= 55 && Math.abs(q.lado) <= 33, d.id);
        // Con lo que se pide, el partido de atrás se gana; con una menos, no.
        if (d.partido) { const v = d.partido[0] - d.partido[1]; assert.ok(v + 3 * d.piden > 0 && v + 3 * (d.piden - 1) === -2, d.id); }
    }
});
test('todos se pueden pasar con tres estrellas, con el Pie de la etapa, y duran menos de dos minutos', () => {
    for (const d of DESAFIOS) { const { m, seg } = jugar(d); assert.equal(m.over, true); assert.equal(m.adentro, 5, `${d.id}: ${m.tiros}`); assert.ok(seg < 120, `${d.id} ${seg}`); assert.equal(adentroDe(d, m.score[0]), 5); assert.equal(m.score[1], d.partido?.[1] ?? 0); }
});
test('el mismo desafío es siempre el mismo, con cualquier club', () => {
    const d = DESAFIOS[14], a = jugar(d, createRng(3)), b = jugar(d, createRng(3)), c = jugar(d, createRng(3), undefined, 'nat-nzl');
    assert.deepEqual(a.m.tiros, b.m.tiros); assert.deepEqual(a.m.ball, b.m.ball); assert.deepEqual(a.lugares, b.lugares); assert.deepEqual(a.lugares, c.lugares); assert.deepEqual(a.m.tiros, c.m.tiros);
    // Cada patada sale de donde dice.
    assert.deepEqual(a.lugares.slice(0, 5).map(([x, z]) => [Math.round(50 - x), Math.round(z)]), d.tiros.map((q) => [q.fondo, q.lado]));
});
test('cada etapa cuesta más que la anterior, y con más Pie cuesta menos', () => {
    const N = 40, media = (d: Desafio, pie?: number) => { let v = 0, ok = 0; for (let s = 0; s < N; s++) { const n = jugar(d, createRng(s * 31 + d.n), pie).m.adentro; v += n / N; if (n >= d.piden) ok += 1 / N; } return [v, ok]; };
    const l = DESAFIOS.map((d) => media(d)), etapa = ETAPAS.map((_, e) => l.slice(e * POR_ETAPA, (e + 1) * POR_ETAPA).reduce((v, q) => v + q[0], 0) / POR_ETAPA);
    if (process.env.VER) DESAFIOS.forEach((d, i) => console.log(d.id, d.title, metros(d), viento(d), l[i].map((v) => v.toFixed(2))));
    for (let e = 1; e < etapa.length; e++) assert.ok(etapa[e] < etapa[e - 1] - 0.15, `${etapa}`);
    for (let e = 0; e < ETAPAS.length; e++) assert.ok(l[e * POR_ETAPA][0] > l[e * POR_ETAPA + POR_ETAPA - 1][0], `etapa ${e}`);
    // Nadie se queda trabado: el más difícil sale cada tanto con un pulso común.
    for (const [i, q] of l.entries()) assert.ok(q[1] > 0.2, `${DESAFIOS[i].id} ${q}`);
    assert.ok(media(DESAFIOS[17], 96)[0] > l[17][0]);
});
test('entre patada y patada se dice por cuál va, y en la última, cómo va el partido', () => {
    const solo = jugar(DESAFIOS[0]).notes; assert.ok(solo.includes('Patada 3 de 5|Llevás 2 adentro'));
    const d = DESAFIOS[11], { home, away, opt } = armar(d, 72, 'Prueba', findClub('rugby', 'ar-casi')!), m = new RugbyMatch(home, away, { ...opt, human: 0, practice: 'palos' });
    assert.deepEqual([m.notice!.text, m.notice!.sub], ['Patada 1 de 5', 'Perdés por 8']);
    m.tiros = [true, true, false, false]; m.score = [15, 17]; (m as unknown as { drill(): void }).drill(); assert.equal(m.notice!.sub, 'Última jugada, perdés por 2'); assert.equal(m.clock, 80 * 60);
});
test('las estrellas, el paso al siguiente y el Pie', () => {
    const d = DESAFIOS[3]; assert.deepEqual([0, 2, 3, 4, 5].map((n) => estrellas(d, n)), [0, 0, 1, 2, 3]); assert.equal(estrellas(DESAFIOS[0], 2), 1);
    let a: Avance = {}; assert.equal(pasados(a), 0); assert.equal(pieDe(a), 62);
    a = anotar(a, DESAFIOS[0], 1); assert.equal(pasados(a), 0); a = anotar(a, DESAFIOS[0], 4); assert.equal(pasados(a), 1); assert.equal(anotar(a, DESAFIOS[0], 2), a);
    for (const q of DESAFIOS.slice(0, 6)) a = anotar(a, q, 3); assert.equal(a['club-1'], 4); assert.equal(pasados(a), 6); assert.equal(pieDe(a), 72);
    for (const q of DESAFIOS) a = anotar(a, q, 5); assert.equal(pasados(a), 24); assert.equal(pieDe(a), 96);
});
test('lo guardado que no se entiende se descarta y lo demás sigue', () => {
    for (const v of [undefined, null, 7, 'x', [], [3], true]) assert.deepEqual(leerAvance(v), {});
    assert.deepEqual(leerAvance({ 'club-1': 5, 'club-2': 9, 'club-3': '4', 'club-4': 2.5, 'club-5': -1, 'club-6': null, 'luna-1': 5, __proto__: { 'regional-1': 5 } }), { 'club-1': 5 });
    assert.deepEqual(leerAvance(JSON.parse(JSON.stringify({ 'club-1': 3, 'regional-2': 4 }))), { 'club-1': 3, 'regional-2': 4 });
});
test('la práctica de siempre no cambia: sin serie, un penal atrás de otro', () => {
    const { home, away } = armar(DESAFIOS[0], 70, 'Prueba', findClub('rugby', 'ar-casi')!), m = new RugbyMatch(home, away, { seed: 4, seconds: 360, difficulty: 'normal', human: 0, practice: 'palos' }), i = emptyInput();
    const x = m.placeKick!.x; for (let k = 0; k < 60 * 40; k++) m.step(i); assert.equal(m.over, false); assert.notEqual(m.placeKick!.x, x); assert.equal(m.tiros.length, 0);
});
