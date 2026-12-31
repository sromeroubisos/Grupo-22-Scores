import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLUBS, COMPLEMENTOS, conPuesto, findClub, juegaDe, makeSquad, otroPuesto, ovr, ovrAt, pasaA, porAprender, POSITIONS, slotsOf, susPuestos, type Player, type Pos } from '../data/model.ts';
import { sound } from '../season/backup.ts';
import { cardOf, playerOf, readCard } from '../season/carta.ts';
import { advance, aprender, aprenderBlock, aprenderCosto, cheer, decide, migrateCareer, newCareer, nextMatch, simulateMine, type Career } from '../season/club.ts';
import { COMODIN } from '../season/mejoras.ts';
import { cadaCuanto, cambiaPuesto, cerrar, energia, entrenar, equipos, nacer, proxima, sirve, soundYo, type Yo } from '../season/yo.ts';

const club = findClub('rugby', 'ar-hindu-club')!;
const de = (pos: Pos, extra: Partial<Player> = {}): Player => ({ ...makeSquad('rugby', 'p', 70, 'm', '', 0, 'ARG').find((p) => p.pos === pos)!, pos2: null, ...extra });
/** Una fecha, resolviendo lo que aparezca. */
const fecha = (c: Career): Career => { while (c.party.length) c = cheer(c); if (c.ask) c = decide(c, 0); const n = nextMatch(c), q = n ? simulateMine(c) : null; return advance(q ? { ...c, rng: q.rng } : c, q?.played ?? null); };

test('cada uno juega de tres puestos como mucho, y solo de los que se complementan', () => {
    assert.ok(COMPLEMENTOS.CE.includes('TL') && COMPLEMENTOS.TL.includes('HO')); assert.ok(!COMPLEMENTOS.WI.includes('TL') && !COMPLEMENTOS.TL.includes('WI') && !COMPLEMENTOS.PI.includes('WI'));
    for (const [pos, l] of Object.entries(COMPLEMENTOS) as [Pos, Pos[]][]) for (const q of l) assert.ok(COMPLEMENTOS[q].includes(pos) , `${pos} y ${q}`);
    let p = de('CE'); assert.deepEqual(susPuestos(p), ['CE']); p = conPuesto(p, 'WI'); p = conPuesto(p, 'TL'); assert.deepEqual(susPuestos(p), ['CE', 'WI', 'TL']); assert.ok(juegaDe(p, 'TL') && !juegaDe(p, 'AP'));
    assert.deepEqual(porAprender(p), ['AP', 'FB']); assert.deepEqual(susPuestos(conPuesto(p, 'AP')), ['CE', 'WI', 'AP']); assert.deepEqual(susPuestos(pasaA(p, 'TL')), ['TL', 'CE', 'WI']); assert.equal(pasaA(p, 'PI'), p);
});
test('en el segundo puesto rinde hasta dos menos, y en el tercero, hasta cuatro', () => {
    const p = de('CE', { pos2: 'WI', pos3: 'TL' }), own = ovr(p); assert.ok(own - ovrAt(p, 'WI') <= 2 && own - ovrAt(p, 'TL') <= 4 && ovrAt(p, 'TL') <= own); assert.ok(ovrAt({ ...p, pos3: null }, 'TL') <= ovrAt(p, 'TL'));
});
test('en la carrera se aprende con puntos y con fechas; jugando ahí, el doble de rápido', () => {
    let c: Career = { ...newCareer({ sport: 'rugby', gender: 'm', club, from: club.id, seed: 3 }), points: 100 }; const slots = slotsOf('rugby', c.tactics.formation), at = c.squad.findIndex((p, i) => i >= slots.length && porAprender(p).length > 0), p = c.squad[at], pos = porAprender(p)[0], { fechas, cuesta } = aprenderCosto(c, p);
    assert.equal(aprenderBlock({ ...c, points: 0 }, p), `Faltan ${cuesta} puntos`); assert.equal(aprender(c, p.id, 'AR'), c);
    c = aprender(c, p.id, pos); assert.equal(c.points, 100 - cuesta); assert.deepEqual(c.squad[at].ap, { pos, n: fechas }); assert.ok(sound(c)); assert.ok(aprenderBlock(c, c.squad[at])); assert.ok(!juegaDe(c.squad[at], pos));
    const id = p.id, el = (q: Career) => q.squad.find((x) => x.id === id); let n = 0; while (el(c)?.ap && n < 40) { c = fecha(c); n++; } assert.ok(n >= fechas / 2 && n <= fechas, `${n} fechas`); assert.ok(juegaDe(el(c)!, pos)); assert.ok(sound(migrateCareer(JSON.parse(JSON.stringify(c)))!));
});
test('en Mi Club se aprende con mejoras', () => {
    let c = newCareer({ sport: 'rugby', gender: 'm', club: { ...club, name: 'Mío' }, seed: 5 }); c = { ...c, ut: { ...c.ut!, mej: ['pie', COMODIN, 'man'] } }; const p = c.squad.find((q) => susPuestos(q).length === 1 && porAprender(q).length)!, pos = porAprender(p)[0];
    c = aprender(c, p.id, pos); assert.equal(c.ut!.mej!.length, 2); assert.ok(c.ut!.mej!.includes(COMODIN), 'gasta la que menos elección da'); assert.equal(aprenderBlock({ ...c, ut: { ...c.ut!, mej: [] } }, c.squad.find((q) => q.id !== p.id && porAprender(q).length)!)?.startsWith('Faltan'), true);
});
test('los puestos que aprendió viajan con la carta, y no entran los que no se complementan', () => {
    const p = de('CE', { pos2: 'WI', pos3: 'TL' }), k = readCard('rugby', 'm', JSON.parse(JSON.stringify(cardOf(p))))!; assert.deepEqual([k.p2, k.p3], ['WI', 'TL']); assert.deepEqual(susPuestos(playerOf(k, 'x')), ['CE', 'WI', 'TL']);
    const raro = readCard('rugby', 'm', { ...cardOf(p), p2: 'PI', p3: 'nada' })!; assert.equal(raro.p2, undefined); assert.equal(raro.p3, undefined);
});
test('los de todos los clubes tienen puestos válidos', () => {
    for (const s of ['rugby', 'hockey'] as const) for (const q of CLUBS[s].slice(0, 40)) for (const p of makeSquad(s, q.id, q.level, q.gender, '')) { const l = susPuestos(p); assert.ok(l.length <= 3 && new Set(l).size === l.length && l.every((x) => POSITIONS[s].includes(x))); assert.ok(otroPuesto(p) === null || COMPLEMENTOS[p.pos].includes(otroPuesto(p)!)); }
});

const nuevo = (pos: Pos = 'CE'): Yo => nacer(club, { first: 'Juan', last: 'Prueba', pos, from: 'ARG' }, 11);
test('tu jugador entrena una habilidad: suma cada tantas fechas, nunca pasa su techo, y cambiar de idea empieza de nuevo', () => {
    let y = entrenar(nuevo(), { foco: 'pie' }); const antes = y.p.sk.pie, cada = cadaCuanto(y); assert.equal(cada, 8); assert.equal(cadaCuanto(entrenar(y, { doble: true })), 5); let n = 0, sumo = 0;
    while (n < cada && proxima(y)) { y = cerrar(y); n++; if (y.ult?.entreno) sumo++; } assert.equal(sumo, 1); assert.ok(y.p.sk.pie > antes); assert.ok(soundYo(JSON.parse(JSON.stringify(y))));
    y = cerrar(y); assert.ok((y.av ?? 0) > 0); assert.equal(entrenar(y, { foco: 'man' }).av, 0); assert.equal(entrenar(y, { foco: 'pie' }).av, y.av);
    const techo = { ...y.p, pot: ovr(y.p) }; let p = techo; for (let i = 0; i < 60 && sirve(p, 'fue'); i++) p = { ...p, sk: { ...p.sk, fue: p.sk.fue + 1 } }; assert.equal(ovr(p), ovr(techo));
});
test('el doble turno se paga en las piernas, y con el preparador, menos', () => {
    let y = entrenar(entrenar(nuevo(), { foco: 'man' }), { doble: true }); assert.equal(energia(y), 90); y = { ...y, hist: [{ ...y.t, pj: 12, year: 0, club: y.club, div: 0 }] }; assert.equal(energia(y), 95); assert.equal(energia(entrenar(y, { doble: false })), 100);
    const q = proxima(y)!, e = equipos(y, { ...q, rol: 'titular' }), t = e.lado ? e.away : e.home; assert.equal(t.players.find((x) => x.id === y.p.id)!.energy, 95);
});
test('tu jugador aprende otro puesto y puede pasar a jugar de eso', () => {
    let y = entrenar(nuevo('CE'), { apr: porAprender(nuevo('CE').p)[0] }); const pos = y.apr!; assert.ok(pos); assert.equal(y.foco, null); assert.equal(entrenar(y, { apr: 'PI' }).apr, undefined);
    let n = 0; while (y.apr && n < 40) { if (!proxima(y)) break; y = cerrar(y); n++; } assert.equal(y.apr, undefined); assert.ok(juegaDe(y.p, pos)); const z = cambiaPuesto(y, pos); assert.equal(z.p.pos, pos); assert.ok(juegaDe(z.p, 'CE')); assert.equal(z.riv, undefined); assert.ok(soundYo(z)); assert.ok(cerrar(z));
});
