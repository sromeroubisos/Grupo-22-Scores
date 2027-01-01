import assert from 'node:assert/strict';
import test from 'node:test';
import { findClub, ovr } from '../data/model.ts';
import { scorers, works } from '../season/scorers.ts';
import { jugarVeco, zonasVeco } from '../season/veco.ts';
import * as M from '../season/yo-mundo.ts';
import * as Y from '../season/yo.ts';

const TALA = findClub('rugby', 'ar-tala-rugby-club')!, nace = (seed: number, club = TALA) => Y.nacer(club, { first: 'Ana', last: 'Prueba', pos: 'CE' }, seed);
const HOJA = { tackles: 6, metros: 35, quiebres: 2, robos: 1, pases: 6, errados: 1, perdidas: 0, penales: 0 };
/** Juega el año ganando siempre, con dos tries propios por partido. */
function gana(y: Y.Yo, hasta = (q: Y.Yo) => Y.termino(q)) {
    for (let i = 0; i < 60 && !hasta(y); i++) { const q = Y.proxima(y); if (!q || q.rol === 'afuera') { y = Y.cerrar(y); continue; } const l = Y.equipos(y, q).lado; y = Y.cerrar(y, { score: l ? [3, 40] : [40, 3], ht: l ? 0 : 6, at: l ? 6 : 0, ...(q.ko ? { w: l } : {}), q: HOJA, mins: 1, tries: 2, pts: 10 }); }
    return y;
}
test('se ve lo que se juega: sus divisiones, las otras ligas y las copas, y es siempre lo mismo', () => {
    const y = gana(nace(3), (q) => q.k >= 6), l = M.mundo(y); assert.deepEqual(M.mundo(y), l); assert.ok(l.length > 30);
    assert.equal(new Set(l.map((t) => t.id)).size, l.length, 'hay torneos repetidos'); assert.ok(!l.some((t) => t.id === M.claveDiv(y.div)) && l.filter((t) => t.id.startsWith('division-')).length === 3);
    for (const t of l) { assert.ok(t.siete || !t.champion, `${t.name} ya tiene campeón a mitad de año`); for (const id of t.ids) assert.ok(findClub('rugby', id), `${t.name}: ${id}`); }
    const fin = M.mundo(gana(y)); assert.ok(fin.every((t) => t.champion), 'al terminar el año falta un campeón');
});
test('su liga por dentro da lo mismo que su tabla, y lo que hizo él es lo que dice su carrera', () => {
    const y = gana(nace(4), (q) => q.k >= 7), t = M.division(y, y.div); assert.deepEqual(t.rows, Y.tabla(y));
    const d = 0 as const, a = M.conPlanilla(y, M.division(y, d), d), squad = (id: string) => M.plantelDe(y, a, id), g = scorers('rugby', a.results, squad, 1).find((q) => q.id === y.p.id), w = works('rugby', a.results, squad, 1).find((q) => q.id === y.p.id);
    const en = Object.keys(y.mios).filter((k) => k.startsWith('0:')).length; assert.ok(en > 0); assert.equal(g?.n, en * 2); assert.equal(g?.pts, en * 10); assert.equal(w?.tackles, en * 6);
    // Los tantos de su club cierran con el marcador.
    for (const r of a.results) for (const s of [0, 1] as const) if (r.sc?.[s]) assert.equal(r.sc[s]!.reduce((v, q) => v + q[3], 0), s ? r.as : r.hs);
});
test('el plantel de su división lo tiene a él, y el de las otras, no', () => {
    const y = nace(5); for (const d of [0, 1, 2, 3] as const) { const l = Y.equipoDe(y, y.club, d, true).players; assert.ok(l.length >= 23); assert.equal(l.some((p) => p.id === y.p.id), d === y.div); if (!d) assert.ok(l.every((p) => p.age >= 18)); }
});
test('el campeón M19 juega el Veco Villegas: tres partidos y la final', () => {
    const z = zonasVeco(9, { liga: 'ar-centro-top10', id: TALA.id }); assert.deepEqual(z.map((q) => q.length), [4, 4]); assert.equal(new Set(z.flat()).size, 8); assert.ok(z.flat().includes(TALA.id));
    assert.equal(jugarVeco(z, 2, (_k, h, a) => ({ h, a, hs: 10, as: 3, ht: 1, at: 0 })).final, null);
    // Con la confianza quieta no lo suben: termina el año en la M19.
    let y = nace(6); for (let i = 0; i < 60 && Y.proxima(y)?.etapa !== 'veco' && !Y.termino(y); i++) { y = gana(y, ((n) => () => n++ > 0)(0)); y.conf = 60; }
    assert.equal(y.div, 0); const q = Y.proxima(y)!; assert.equal(q.etapa, 'veco'); assert.ok(Y.soundYo(JSON.parse(JSON.stringify(y))));
    const claves: string[] = []; while (Y.proxima(y)?.etapa === 'veco') { claves.push(Y.proxima(y)!.clave); y = gana(y, ((n) => () => n++ > 0)(0)); }
    assert.deepEqual(claves, ['v:0', 'v:1', 'v:2', 'v:3']); assert.ok(Y.ganoVeco(y)); const t = M.mundo(y).find((x) => x.id === M.CLAVE_VECO)!; assert.equal(t.champion, y.club);
    while (!Y.termino(y)) y = Y.cerrar(y); assert.equal(Y.otroAnio(y).hist[0].veco, true);
    // Un club de una liga que no lo juega sigue de largo.
    const b = findClub('rugby', 'ar-carlos-paz-r-c'); if (b && Y.ligaDe(b.id)) { let x = nace(6, b); for (let i = 0; i < 60 && !Y.termino(x); i++) { assert.notEqual(Y.proxima(x)?.etapa, 'veco'); x = gana(x, ((n) => () => n++ > 0)(0)); x.conf = 60; } }
});
test('crece despacio: un año muy bueno son menos de cinco puntos, y el entrenador lo saca si viene mal o cansado', () => {
    let y = nace(7); const l = [ovr(y.p)]; for (let i = 0; i < 6; i++) { y = Y.otroAnio(gana(y)); l.push(ovr(y.p)); }
    l.slice(1).forEach((v, i) => assert.ok(v - l[i] <= 5, `${l}`)); assert.ok(l[6] - l[0] >= 9, `casi no creció: ${l}`);
    assert.equal(Y.loSacan(40, 2, 1), null); assert.equal(Y.loSacan(52, 3.5, 1), 'mal'); assert.equal(Y.loSacan(52, 4.3, 1), null); assert.equal(Y.loSacan(62, 4.3, 1), 'mal'); assert.equal(Y.loSacan(62, 8, 0.2), 'cansado'); assert.equal(Y.loSacan(62, 8, 0.8), null); assert.equal(Y.loSacan(55, 3, 1, 50), null);
});
