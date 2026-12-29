import test from 'node:test';
import assert from 'node:assert/strict';
import { findClub, nameOf, ovr, POSITIONS, STARTERS, type Sport } from '../data/model.ts';
import { LEAGUES } from '../data/leagues.ts';
import { ALTAS, dejan, proxima, puestosDe, queSiga, salidas, sumarBlock, sumarse, tope } from '../season/acercan.ts';
import { sound } from '../season/backup.ts';
import { advance, autoLineup, buy, canChoose, conContrato, decide, expiring, letGo, newCareer, nextMatch, nextSeason, raise, riseBlock, sell, setPago, simulateMine, youthOf, type Career } from '../season/club.ts';

const LIGA: Record<Sport, string> = { rugby: 'ar-urba-top14', hockey: LEAGUES.hockey[0].id };
const nuevo = (sport: Sport, seed = 3, pago?: 'am' | 'pro') => { const l = LEAGUES[sport].find((q) => q.id === LIGA[sport])!, id = l.clubs[2]; return newCareer({ sport, gender: l.gender ?? (sport === 'hockey' ? 'f' : 'm'), club: findClub(sport, id)!, from: id, league: l.id, seed, ...(pago ? { pago } : {}) }); };
const fecha = (c: Career): Career => { if (c.ask) c = decide(c, canChoose(c, 1) ? 1 : 0); if (!nextMatch(c)) return advance(c, null); if (c.squad.slice(0, STARTERS[c.sport]).some((p) => p.inj || p.energy < 60)) c = autoLineup(c); const q = simulateMine(c); return advance({ ...c, rng: q.rng }, q.played); };
const año = (c: Career, each: (c: Career) => Career = (q) => q): Career => { for (let i = 0; i < 200 && !c.closed; i++) c = fecha(each(c)); assert.ok(c.closed); return c; };
const primero = (c: Career) => { const p = c.market.find((q) => !sumarBlock(c, q.id)); return p ? sumarse(c, p.id) : c; };

for (const sport of ['rugby', 'hockey'] as const) {
    test(`${sport}: en una liga amateur se acercan tres, se suma a uno y vuelven otros a los tres partidos`, () => {
        let c = nuevo(sport); assert.equal(c.modo, 'am'); assert.ok(!conContrato(c)); assert.equal(c.market.length, 3);
        assert.deepEqual(Object.values(c.am!.who).map((v) => v.k), ['juega', 'amigo', 'pibe']);
        const id = c.market[0].id, plata = c.credits; assert.equal(buy(c, id), c, 'no se compra'); c = sumarse(c, id);
        assert.equal(c.credits, plata); assert.ok(c.squad.some((p) => p.id === id)); assert.equal(c.market.length, 0); assert.ok(c.files[id].prom!.n >= 2 && c.files[id].prom!.n <= 6);
        while (c.am!.pj < 3 && !c.closed) c = fecha(c);
        assert.equal(c.market.length, 3); assert.equal(proxima(c), 3); assert.ok(sound(JSON.parse(JSON.stringify(c))));
    });
    test(`${sport}: tres altas por año, nadie se vende y nadie se queda sin contrato`, () => {
        const c = año(nuevo(sport, 5), (q) => { assert.equal(q.bid, null); return primero(q); });
        assert.ok(c.am!.got <= ALTAS); assert.equal(expiring(c).length, 0); assert.equal(c.market.length, 0);
        const p = c.squad[c.squad.length - 1], plata = c.credits; assert.equal(sell(c, p.id).credits, plata);
    });
    test(`${sport}: seis años seguidos, con juveniles que suben y un plantel que no se desborda`, () => {
        let c = nuevo(sport, 7), suben = 0;
        for (let y = 0; y < 6; y++) { c = año(c, primero); const van = dejan(c); assert.ok(van.length <= 6); if (y === 0) assert.ok(van.length <= 4); c = nextSeason(c); suben += c.cierre!.suben.length; assert.ok(c.squad.length <= tope(c).cae + 2, `${c.squad.length}`); assert.ok(c.squad.length >= STARTERS[sport] + 3); assert.equal(new Set([...c.squad, ...c.inf!.kids, ...c.market].map((p) => p.id)).size, c.squad.length + c.inf!.kids.length + c.market.length); assert.ok(sound(JSON.parse(JSON.stringify(c)))); }
        assert.ok(suben >= 9 && suben <= 24, `${suben}`); assert.equal(fecha(c).cierre, undefined, 'el resumen se borra al jugar');
    });
}
test('la misma semilla y las mismas decisiones dan el mismo año', () => { const a = año(nuevo('rugby', 9), primero), b = año(nuevo('rugby', 9), primero); assert.deepEqual(a, b); assert.deepEqual(nextSeason(a), nextSeason(b)); });
test('al que se le pide que siga no se va; a dos como mucho', () => {
    let c = año(nuevo('rugby', 7)); for (let i = 0; i < 6 && dejan(c).length < 3; i++) c = año(nextSeason(c), primero);
    const l = dejan(c); assert.ok(l.length >= 3); let q = queSiga(queSiga(queSiga(c, l[0].id), l[1].id), l[2].id); assert.deepEqual(q.am!.siguen, [l[0].id, l[1].id]);
    q = nextSeason(q); assert.ok(!q.cierre!.dejan.includes(nameOf(l[0])) && q.cierre!.dejan.includes(nameOf(l[2])));
});
test('la promesa que no se cumple se paga al cerrar el año, y la cumplida trae a un amigo', () => {
    let c = nuevo('rugby', 4); const id = c.market[0].id; c = sumarse(c, id);
    const fuera = { ...c, closed: { n: 1 } as Career['closed'] }, next = JSON.parse(JSON.stringify(c)) as Career; assert.deepEqual(salidas(fuera, next).promesa, [nameOf(c.market.concat(c.squad).find((p) => p.id === id)!)]); assert.ok(!next.squad.some((p) => p.id === id));
    c = { ...c, files: { ...c.files, [id]: { ...c.files[id], prom: { n: 1, v: 0 } } } }; const i = c.squad.findIndex((p) => p.id === id), at = c.squad.findIndex((p) => p.pos === c.squad[i].pos), squad = c.squad.slice(); [squad[i], squad[at]] = [squad[at], squad[i]]; c = { ...c, squad };
    while (!nextMatch(c)) c = advance(c, null); const q = simulateMine(c), d = advance({ ...c, rng: q.rng }, { ...q.played, ids: [...new Set([...q.played.ids, id])], mins: { ...q.played.mins, [id]: 1 } });
    assert.equal(d.files[id].prom, undefined); assert.ok(d.news.some((t) => t.includes('más del club')));
});
test('amateur o profesional se elige, y el cambio empieza la temporada siguiente', () => {
    let c = nuevo('rugby', 3, 'pro'); assert.ok(conContrato(c) && !c.am && c.market.length > 3);
    c = setPago(c, 'am'); assert.ok(conContrato(c), 'este año sigue igual'); assert.equal(expiring(c).length, 0, 'a nadie se le vence si el año que viene es amateur');
    c = nextSeason(año(c)); assert.ok(c.am && !conContrato(c) && c.market.length === 3); assert.ok(c.inf!.kids.length <= 18);
    c = nextSeason(año(setPago(c, 'pro'))); assert.ok(!c.am && conContrato(c)); c = nextSeason(año(c)); assert.ok(sound(JSON.parse(JSON.stringify(c))));
});
test('una partida de antes termina su año con mercado y cambia en la siguiente, con aviso', () => {
    const pro = nuevo('rugby', 3, 'pro'), { modo, pago, ...vieja } = pro; assert.ok(modo && pago); let c = vieja as Career; assert.ok(!conContrato(c)); const p = c.market[0]; assert.notEqual(buy({ ...c, credits: 1e6 }, p.id), c);
    c = nextSeason(año(c)); assert.ok(c.am?.nuevo); assert.ok(c.news.some((t) => t.startsWith('Tu liga es amateur')));
});
test('se sube a cuatro juveniles a mano, sin ficha y desde los 18', () => {
    let c = nuevo('rugby', 6); const l = youthOf(c).kids; assert.ok(l.length >= 15 && l.length <= 18, 'alguno pudo subir para cubrir un puesto'); assert.ok(riseBlock(c, l.find((k) => k.age < 18)!));
    for (const k of l.filter((q) => q.age >= 18).slice(0, 5)) c = raise(c, k.id); assert.equal(c.am!.mano, 4); assert.equal(youthOf(c).kids.length, l.length - 4);
    const last = c.squad[c.squad.length - 1]; assert.ok(ovr(last) > 0); assert.ok(letGo(c, last.id).squad.length <= c.squad.length);
});
test('una copia rota no entra', () => { const c = nuevo('rugby', 3); assert.ok(sound(c)); assert.ok(!sound({ ...c, am: { ...c.am!, who: { nadie: { k: 'amigo', why: '' } } } })); assert.ok(!sound({ ...c, pago: 'x' as 'am' })); });
test('los que se acercan van rotando de puesto: pasan todos antes de repetir', () => {
    for (const sport of ['rugby', 'hockey'] as const) for (const seed of [3, 8, 21]) {
        const c = nuevo(sport, seed), all = POSITIONS[sport], seen = new Map<string, number>(); let n = 0;
        for (let t = 0; t < all.length * 2; t++) { const l = puestosDe(c, t); assert.equal(new Set(l).size, 3); for (const q of l) { seen.set(q, (seen.get(q) ?? 0) + 1); n++; } }
        for (const q of all) assert.ok((seen.get(q) ?? 0) >= (n / all.length) * 0.5, `${sport} ${seed} ${q} ${seen.get(q)}`);
    }
});
