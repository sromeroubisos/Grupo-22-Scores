/* Negociar un precio en el Modo carrera, y la plata en dólares. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { enDolares, plata } from '../../../app/juegos/minijuegos/primera/idioma/moneda.ts';
import { createRng } from '../../career/engine/random.ts';
import { packCareer, unpackCareer } from '../season/backup.ts';
import { advance, answer, buy, maxYears, ME, newCareer, nextMatch, ofrecer, pedirMas, price, simulateMine, tratoDe, type Career } from '../season/club.ts';
import { conAnios, responder, VUELTAS, type Trato } from '../season/trato.ts';

const kit = { a: '#14203a', b: '#ffd23f', shorts: '#14203a', pattern: 'aros' as const };
const carrera = (seed: number): Career => { let c: Career = { ...newCareer({ sport: 'rugby', gender: 'm', seed, club: { id: ME, name: 'Prueba', short: 'PRU', kit, level: 60, gender: 'm', group: 'propio' } }), ut: null, credits: 1e6 }; for (let i = 0; i < 12 && !c.market.length; i++) { const r = nextMatch(c) ? simulateMine(c) : null; c = advance(r ? { ...c, rng: r.rng } : c, r?.played ?? null); } assert.ok(c.market.length); return c; };

test('el otro nunca pasa de su límite, se acerca de a poco y a la tercera es su última palabra', () => {
    let cortes = 0, tratos = 0;
    for (let seed = 1; seed < 200; seed++) for (const [limite, propone] of [[85, 60], [130, 160]] as const) {
        const rng = createRng(seed); let t: Trato | null = { n: 0, pide: 100, base: 100 };
        for (let i = 0; i < 6 && t && !t.fin; i++) { const was: Trato = t; t = responder(was, propone, limite, rng); if (t) assert.ok(limite < 100 ? t.pide <= was.pide && t.pide >= limite : t.pide >= was.pide && t.pide <= limite, `${was.pide} ${t.pide}`); }
        if (t) { tratos++; assert.ok(t.fin && t.n <= VUELTAS); } else cortes++;
    }
    assert.ok(cortes > 40 && tratos > 40, `${cortes} ${tratos}`);
    assert.deepEqual(responder({ n: 0, pide: 100, base: 100 }, 90, 85, createRng(1)), { n: 0, pide: 90, base: 100, fin: true, si: true });
});
test('comprar: se paga lo negociado y las temporadas que se firman, y la misma oferta contesta siempre igual', () => {
    let bajo = 0, corto = 0;
    for (let seed = 1; seed <= 12; seed++) {
        const c = carrera(seed), p = c.market[0], q = ofrecer(c, p.id, Math.round(price(p) * 0.8)); assert.deepEqual(ofrecer(c, p.id, Math.round(price(p) * 0.8)), q);
        if (!q.market.some((x) => x.id === p.id)) { corto++; continue; }
        const pide = tratoDe(q, p).pide, y = Math.min(2, maxYears(p)); assert.ok(pide <= price(p) && pide >= price(p) * 0.75 - 5); if (pide < price(p)) bajo++;
        assert.ok(unpackCareer(packCareer(q), 'rugby').ok); const d = buy(q, p.id, y); if (d === q) continue;
        assert.equal(q.credits - d.credits, conAnios(pide, y)); assert.equal(d.files[p.id].end, q.season + y); assert.equal(buy(q, p.id, 9), q); assert.ok(!d.tratos?.[p.id]);
    }
    assert.ok(bajo > 3, `${bajo} ${corto}`);
});
test('vender: pedir más sube la oferta o la pierde, y al aceptar entra lo negociado', () => {
    let subio = 0, seFue = 0;
    for (let seed = 1; seed <= 6; seed++) { const c0 = carrera(seed), p = c0.squad[4]; for (let day = 0; day < 6; day++) {
        const c: Career = { ...c0, day: c0.day + day, bid: { pid: p.id, club: c0.divs[c0.div].find((id) => id !== ME)!, pay: 100 } }, q = pedirMas(c, 135);
        if (!q.bid) { seFue++; assert.ok(q.squad.some((x) => x.id === p.id)); assert.ok(q.news[0]); continue; }
        assert.ok(q.bid.pay >= 100 && q.bid.pay <= 140); if (q.bid.pay > 100) subio++; assert.equal(pedirMas(q, 1), q);
        const v = answer(q, 'vender'); assert.equal(v.credits - q.credits, q.bid.pay); assert.ok(!v.squad.some((x) => x.id === p.id));
    } }
    assert.ok(subio > 5 && seFue > 0, `${subio} ${seFue}`);
});
test('la plata: en el Modo carrera los créditos se leen en dólares, en todos los idiomas', () => {
    const leer = (t: string, m?: string) => plata(t, m).replace(/\u00a0/g, ' '); enDolares(true);
    try {
        assert.equal(leer('Pasaste de ronda: 280 créditos.'), 'Pasaste de ronda: USD 28.000.'); assert.equal(leer('+1.200 créditos y −4 de hinchada'), '+USD 120.000 y −4 de hinchada'); assert.equal(leer('-35 créditos'), '−USD 3.500'); assert.equal(leer('They want 50 credits', ','), 'They want USD 5,000'); assert.equal(leer('希望額は50クレジット', ','), '希望額はUSD 5,000'); assert.equal(leer('Ganaste 28 a 15'), 'Ganaste 28 a 15'); assert.equal(leer('0 créditos'), 'USD 0');
    } finally { enDolares(false); }
    assert.equal(leer('280 créditos'), '280 créditos');
});
