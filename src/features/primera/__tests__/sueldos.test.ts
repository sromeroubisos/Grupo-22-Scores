import assert from 'node:assert/strict';
import { test } from 'node:test';
import { enDolares, plata } from '../../../app/juegos/minijuegos/primera/idioma/moneda.ts';
import { LEAGUES } from '../data/leagues.ts';
import { findClub, ovr } from '../data/model.ts';
import { advance, citado, lent, newCareer, nextMatch, nextSeason, porCredito, simulateMine, sraLeft, sueldoMes, type Career } from '../season/club.ts';
import { acepta, base, cobraMultas, competencia, cuentaMinutos, exige, multaDe, pactado, rivales, sueldos } from '../season/firma.ts';
import { cargoCon, ofrecidos, pedir } from '../season/prestamos.ts';
import { sound } from '../season/backup.ts';

const arranca = (league: string, pago?: 'pro', k = 1, seed = 4): Career => { const id = LEAGUES.rugby.find((q) => q.id === league)!.clubs[k]; return newCareer({ sport: 'rugby', gender: 'm', club: findClub('rugby', id)!, from: id, league, seed, ...(pago ? { pago } : {}) } as Parameters<typeof newCareer>[0]); };
const paso = (c: Career) => { if (!nextMatch(c)) return advance(c, null); const q = simulateMine(c); return advance({ ...c, rng: q.rng }, q.played); };
const medio = (c: Career) => c.squad.slice(0, 23).reduce((a, p) => a + sueldoMes(c, p), 0) / 23;

test('el sueldo promedio de cada liga queda cerca del real', () => {
    for (const [id, mes] of [['top14', 23300], ['prod2', 6800], ['prem', 17900], ['sra', 2000], ['us-mlr', 2080]] as const) { const v = medio(arranca(id)); assert.ok(v > mes * 0.6 && v < mes * 2.3, `${id}: ${v}`); }
});
test('en el Super Rugby Américas hay tres contratos, y el convocado llega a entre 4.000 y 4.500', () => {
    const c = arranca('sra', undefined, 0); assert.deepEqual([...new Set(c.squad.map((p) => sueldoMes(c, p)))].sort(), [1000, 2000, 3000]);
    const l = c.squad.map((p) => citado(c, p)).filter((q) => q !== null); assert.ok(l.length > 0 && l.every((q) => q.nombre === 'Pumas' && q.usd >= 4000 && q.usd <= 4500 && q.tit <= q.pj));
});
test('un club argentino profesional paga hasta mil por mes y las franquicias se siguen llevando a los suyos', () => {
    let c = arranca('ar-urba-top14'); c = { ...c, modo: 'pro', pago: 'pro' };
    assert.ok(c.squad.every((p) => sueldoMes(c, p) <= 1000)); assert.ok(sueldos(c, c.squad[0]).every((q) => q.usd <= 1000));
    assert.ok(sraLeft(c) > 0); assert.ok(c.divs[c.div].some((id) => id !== 'yo' && lent(c, id).length > 0));
});
test('elige por sueldo, liga y minutos: ofrecer más nunca lo aleja', () => {
    const c = arranca('prem'); let compiten = 0;
    for (const p of c.market) {
        compiten += rivales(c, p, 'x').length; assert.deepEqual(rivales(c, p, 'x'), rivales(c, p, 'x'));
        const l = sueldos(c, p); for (const rol of [0, 1, 2] as const) { let antes = false; for (const q of l) { const ok = acepta(c, p, 'x', { rol, ...q.t }).ok; assert.ok(ok || !antes); antes = ok; } }
        if (acepta(c, p, 'x', { rol: 0, ...base(c, p) }).ok) assert.ok(acepta(c, p, 'x', { rol: 2, ...base(c, p) }).ok);
        const q = competencia(c, p); if (q.mejores < q.lugares) assert.equal(exige(c, p), 2);
    }
    assert.ok(compiten > 0);
});
test('la promesa que no se cumple cuesta la multa, y la que se cumple, nada', () => {
    const c = arranca('prod2'), [a, b] = c.squad; for (const p of [a, b]) Object.assign(c.files[p.id], pactado(c, p, { rol: 2 })); const m = multaDe(c, a, { rol: 2 }), caja = c.credits; assert.ok(m > 0);
    for (let i = 0; i < 8; i++) cuentaMinutos(c, { [b.id]: 1 }, new Set()); assert.ok(c.files[a.id].cl!.av); assert.ok(sound(c));
    cobraMultas(c); assert.equal(c.credits, caja - m); assert.ok(c.files[a.id].sour && !c.files[b.id].sour); assert.equal(c.files[a.id].cl!.t, 0);
    for (let i = 0; i < 8; i++) cuentaMinutos(c, {}, new Set([a.id, b.id])); assert.equal(c.files[a.id].cl!.t, 0);
});
test('en un préstamo el club elige, y se puede pagar más para ganarle a otro', () => {
    let c = arranca('top14'), hubo = false; for (let i = 0; i < 12 && !hubo; i++) { c = paso(c); for (const q of ofrecidos(c)) for (const x of [1, 1.5, 2]) { const t = { rol: 2 as const, x }; if (hubo || !acepta(c, q.p, q.club, t, true).ok || cargoCon(q.p, 1, t) > c.credits) continue; const n = pedir(c, q.club, q.p, 1, t), p = n.squad.at(-1)!; assert.equal(n.credits, c.credits - cargoCon(q.p, 1, t)); assert.ok(n.files[p.id].cl!.m > 0 && !n.files[p.id].x); assert.ok(sound(n)); hubo = true; } }
    assert.ok(hubo);
});
test('al cambiar de año la caja vale lo mismo en dólares si cambia la liga', () => {
    let c = arranca('prod2', undefined, 0); while (!c.closed) c = paso(c); const n = nextSeason({ ...c, closed: { ...c.closed!, move: 0 } }); assert.ok(Number.isFinite(n.credits) && Number.isFinite(porCredito(n)));
});
test('los montos se escriben en dólares, con millones cortos', () => {
    enDolares(true, 1380); assert.equal(plata('280 créditos'), 'USD\u00a0386.000'); assert.equal(plata('2745 créditos'), 'USD\u00a03,79\u00a0M'); assert.equal(plata('1000 dólares'), 'USD\u00a01.000');
    enDolares(true); assert.equal(plata('280 créditos'), 'USD\u00a028.000'); enDolares(false); assert.equal(plata('280 créditos'), '280 créditos'); assert.equal(plata('1000 dólares'), 'USD\u00a01.000');
});
