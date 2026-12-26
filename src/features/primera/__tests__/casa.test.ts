import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findClub, claveOf, ovr, type Gender, type Sport } from '../data/model.ts';
import { nombreDePais } from '../data/paises.ts';
import { sound } from '../season/backup.ts';
import { askRange, playerOf, readCard } from '../season/carta.ts';
import { DURA, POR_TANDA, sinRepetir, TANDAS, tanda, vueltaDe, type DeCasa } from '../season/casa.ts';
import { newCareer, saleValue, type Career } from '../season/club.ts';
import { filtrar, GRUPOS, nombreDe, opciones, ordenar, puesta } from '../season/filtros.ts';
import { tierOf } from '../season/packs.ts';
import { buyBlock, buyCasa, trOf } from '../season/traspasos.ts';

const NOW = Date.UTC(2026, 11, 26, 15);
const born = (sport: Sport = 'rugby', gender: Gender = 'm'): Career => ({ ...newCareer({ sport, gender, club: { ...findClub('rugby', 'ar-hindu-club')!, name: 'Mío' }, seed: 3 }), credits: 50_000 });
const todo = (c: Career): DeCasa[] => sinRepetir(c, Array.from({ length: TANDAS }, (_, b) => tanda(c, b, vueltaDe(b, NOW))).flat());
const M = born(), L = todo(M);

test('hay entre mil y dos mil, de bronce y de plata, en los dos deportes', () => {
    for (const [s, g] of [['rugby', 'm'], ['rugby', 'f'], ['hockey', 'f'], ['hockey', 'm']] as [Sport, Gender][]) {
        const c = born(s, g), l = s === 'rugby' && g === 'm' ? L : todo(c), n = (t: string) => l.filter((q) => tierOf(ovr(playerOf(q.carta, 'x')), s).id === t).length;
        assert.ok(l.length >= 1000 && l.length <= 2000, `${s} ${g}: ${l.length}`); assert.equal(n('bronce') + n('plata'), l.length); assert.ok(n('bronce') > 400 && n('plata') > 400, `${s} ${g}: ${n('bronce')} y ${n('plata')}`);
        for (const q of l) { assert.deepEqual(readCard(s, g, q.carta), q.carta, 'la carta es de las que acepta el mercado'); const r = askRange(s, playerOf(q.carta, 'x')); assert.ok(q.precio >= r.min && q.precio <= r.max); }
        assert.equal(new Set(l.map((q) => q.id)).size, l.length);
    }
});
test('son los mismos para la misma hora, y cambian de a una tanda', () => {
    assert.deepEqual(tanda(M, 2, vueltaDe(2, NOW)), tanda(born(), 2, vueltaDe(2, NOW)));
    const step = DURA / TANDAS, turn = (t: number) => Array.from({ length: TANDAS }, (_, b) => vueltaDe(b, t)), a = turn(NOW), b = turn(NOW + step);
    assert.equal(a.filter((v, i) => v !== b[i]).length, 1);
    for (const q of L) assert.ok(q.fin > NOW && q.fin <= NOW + DURA);
    assert.ok(tanda(M, 0, 5).length <= POR_TANDA);
});
test('comprarle al juego: paga, firma, y ya no está en venta', () => {
    const q = L[7], si = buyCasa(M, q.id, q.precio, q.carta), p = si.squad.at(-1)!;
    assert.equal(buyBlock(M, q.precio, true), null, 'desde el primer día'); assert.ok(buyBlock(M, q.precio));
    assert.equal(si.credits, M.credits - q.precio); assert.equal(si.squad.length, M.squad.length + 1); assert.equal(claveOf(p), claveOf(playerOf(q.carta, 'x'))); assert.equal(trOf(si).buy, null); assert.ok(sound(si));
    assert.ok(!todo(si).some((x) => claveOf(playerOf(x.carta, 'x')) === claveOf(p) && x.carta.club === q.carta.club));
    const poor = { ...M, credits: q.precio - 1 }; assert.equal(buyCasa(poor, q.id, q.precio, q.carta), poor);
});
test('comprar y vender rápido nunca deja ganancia', () => {
    for (const c of [M, born('hockey', 'f')]) for (const q of c === M ? L : todo(c)) assert.ok(saleValue(playerOf(q.carta, 'x')) < q.precio, `${q.id}: ${q.precio}`);
});
test('los filtros se suman, y cada opción dice cuántos deja', () => {
    const l = L.map(puesta), f = { nivel: 'plata', pais: 'ARG' }, r = filtrar(l, f, 'rugby', 500);
    assert.ok(r.length && r.every((q) => q.v >= 61 && q.v <= 75 && !q.p.from));
    for (const g of GRUPOS) for (const o of opciones(l, f, g, 'rugby', 500)) { assert.ok(o.label, `${g} ${o.id}`); assert.equal(filtrar(l, { ...f, [g]: o.id }, 'rugby', 500).length, o.n); }
    assert.ok(opciones(l, {}, 'club', 'rugby', 0).length > 200); assert.ok(opciones(l, {}, 'pais', 'rugby', 0).length > 15);
    assert.ok(opciones(l, {}, 'pais', 'rugby', 0).every((o) => o.label !== o.id), 'todos los países tienen nombre'); assert.equal(nombreDePais('ARG'), 'Argentina'); assert.equal(nombreDe('precio', 'puedo', 'rugby'), 'Los que puedo pagar');
    const cheap = ordenar(l, 'barato'); assert.ok(cheap[0].precio <= cheap[9].precio); assert.ok(ordenar(l, 'mejor')[0].v >= cheap[0].v);
});
