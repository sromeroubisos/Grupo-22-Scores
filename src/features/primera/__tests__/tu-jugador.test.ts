import assert from 'node:assert/strict';
import test from 'node:test';
import { findClub, nameOf, ovr, toMatchTeam } from '../data/model.ts';
import { emptyInput } from '../match/core.ts';
import { RugbyMatch } from '../match/rugby.ts';
import * as Y from '../season/yo.ts';

const T = (id: string) => toMatchTeam('rugby', findClub('rugby', id)!), ARG = T('nat-arg'), AUS = T('nat-aus');
const CLUB = findClub('rugby', 'ar-tala-rugby-club')!;
/** Un partido entero con un jugador que corre, tacklea, la pide y se mete en los rucks. */
function jugar(seed: number, slot: number, lado: 0 | 1 = 0) {
    const home = lado ? AUS : ARG, away = lado ? ARG : AUS, id = ARG.players[slot].id, m = new RugbyMatch(structuredClone(home), structuredClone(away), { seed, seconds: 240, difficulty: 'normal', human: lado, mio: { team: lado, id } }), i = emptyInput(), n = { otro: 0, pedida: 0, sinEl: 0 };
    let pide = -1;
    for (let k = 0; k < 60000 && !m.over; k++) {
        if (m.phase === 'half') { m.resume(); continue; }
        const u = m.mio, l = m.buttons, h = m.ball.holder; i.a = { down: false, hit: false, up: false, held: 0 }; i.b = { ...i.a }; i.c = { ...i.a }; i.mx = i.mz = 0; i.sprint = false;
        if (u && h === u.i) { if (pide > 0) n.pedida++; pide = -1; i.mx = m.att(lado); i.sprint = true; }
        else if (u && l[0] === 'Pedirla' && k % 30 === 0) { i.a.hit = true; pide = 60; }
        else if (u && l[2] === 'Entrar al ruck') i.c.hit = true;
        pide--; m.step(i);
        if (m.human === lado && m.ctl >= 0 && m.bodies[m.ctl].p.id !== id) n.otro++;
    }
    return { m, n, id };
}

test('tu jugador: se maneja a uno solo, la pide y se la dan, y el partido termina', () => {
    for (const [seed, slot, lado] of [[1, 6, 0], [2, 9, 1], [3, 13, 0], [4, 1, 1]] as const) {
        const { m, n, id } = jugar(seed, slot, lado);
        assert.ok(m.over, `semilla ${seed}: no terminó`); assert.equal(n.otro, 0, `semilla ${seed}: manejó a otro`); assert.ok(m.planilla[id], 'no tiene planilla');
        if (slot > 5) assert.ok(n.pedida > 0, `semilla ${seed}: nunca se la dieron`);
    }
    const a = jugar(7, 11), b = jugar(7, 11); assert.deepEqual([a.m.score, a.m.planilla], [b.m.score, b.m.planilla], 'misma semilla, mismo partido');
});

test('tu jugador: el que arranca en el banco entra después de los cincuenta', () => {
    const id = ARG.players[17].id, m = new RugbyMatch(structuredClone(ARG), structuredClone(AUS), { seed: 5, seconds: 240, difficulty: 'normal', human: 0, mio: { team: 0, id } });
    assert.equal(m.mio, null); assert.ok(m.entraEn(50)); assert.ok(m.mio && m.minute >= 50 && m.minute < 70, `entró a los ${m.minute}`);
});

test('tu jugador: arranca con 18 en la M19, juega con gente de 18 o más y va en su puesto', () => {
    const y = Y.nacer(CLUB, { first: 'Juan', last: 'Prueba', pos: 'WI' }, 9); assert.equal(y.p.age, 18); assert.equal(y.div, 0); assert.ok(ovr(y.p) < CLUB.level);
    for (const conf of [30, 70]) { const z = { ...y, conf }, q = Y.proxima(z)!, e = Y.equipos(z, q), l = [e.home, e.away][e.lado].players, k = l.findIndex((p) => p.id === y.p.id); assert.equal(k < 15, conf === 70); assert.ok(k >= 0, 'no está en el equipo'); assert.equal(l.length, 23); for (const p of [...e.home.players, ...e.away.players]) assert.ok(p.age >= 18, `${nameOf(p)} tiene ${p.age}`); }
});

const bien: Y.Hecho = { score: [20, 17], ht: 3, at: 2, mins: 1, tries: 1, pts: 5, q: { tackles: 10, errados: 1, metros: 70, quiebres: 3, pases: 8, robos: 1, perdidas: 0, penales: 0 } };
const mal: Y.Hecho = { ...bien, tries: 0, pts: 0, q: { tackles: 1, errados: 5, metros: 2, quiebres: 0, pases: 1, robos: 0, perdidas: 3, penales: 3 } };
/** La carrera entera, y lo que pasó en el camino. */
function carrera(seed: number, r?: Y.Hecho) {
    let y = Y.nacer(CLUB, { first: 'Juan', last: 'Prueba', pos: 'WI' }, seed); const top = [0], nivel = [ovr(y.p)];
    for (let n = 0; n < 900 && !y.fin; n++) { y = Y.termino(y) ? Y.otroAnio(y, Y.ofertas(y)[0]) : Y.cerrar(y, Y.proxima(y) ? r : undefined); assert.ok(Y.soundYo(JSON.parse(JSON.stringify(y))), 'se rompió lo guardado'); top.push(y.div); nivel.push(ovr(y.p)); }
    return { y, top: Math.max(...top), nivel };
}
test('tu jugador: jugando bien llega a la Primera y a la selección; jugando mal, no', () => {
    const a = carrera(3, bien), b = carrera(3, mal);
    assert.equal(a.top, 3); assert.ok(a.y.caps > 0, 'no lo llamaron nunca'); assert.ok(a.y.fin && a.y.p.age === Y.RETIRO); assert.ok(b.top < 3, 'llegó a Primera jugando mal'); assert.equal(b.y.caps, 0);
    assert.ok(Math.max(...a.nivel) <= a.y.p.pot, 'pasó su techo'); assert.deepEqual(carrera(3, bien), a, 'misma semilla, misma carrera');
    const c = carrera(4); assert.ok(c.y.fin && c.top >= 2, 'simulando todo tiene que poder avanzar');
});

test('tu jugador: la tabla cuenta el partido como se jugó y el torneo tiene un campeón', () => {
    let y = Y.nacer(CLUB, { first: 'J', last: 'P', pos: 'CE' }, 21); while (!Y.proxima(y)) y = Y.cerrar(y);
    const q = Y.proxima(y)!, n = Y.cerrar(y, { ...bien, score: [40, 0], at: 0 }), f = (id: string) => Y.tabla(n, y.div).find((r) => r.id === id)!; assert.ok(f(q.h).pf >= 40 && f(q.a).pc >= 40);
    y = n; while (!Y.termino(y)) y = Y.cerrar(y); assert.ok(Y.llave(y)?.campeon);
    assert.equal(Y.otroAnio(n), n, 'no se puede cerrar el año a mitad de torneo');
});

test('tu jugador: para el Mundial M20 hay que quedar entre los treinta de una lista de cincuenta', () => {
    let y = Y.nacer(CLUB, { first: 'Juan', last: 'Prueba', pos: 'WI' }, 3); const a = Y.lista(y)!;
    assert.equal(a.l.length, Y.LISTA); assert.equal(new Set(a.l.map((q) => q.name)).size, Y.LISTA, 'hay repetidos'); assert.deepEqual(Y.lista(y), a);
    const alto = Y.lista({ ...y, conf: 95 })!, bajo = Y.lista({ ...y, conf: 5 })!, lugar = (n: number) => n || 99; assert.ok(lugar(alto.puesto) < lugar(bajo.puesto), 'la confianza no cuenta');
    for (const [r, juega] of [[bien, true], [mal, false]] as const) { y = Y.nacer(CLUB, { first: 'Juan', last: 'Prueba', pos: 'WI' }, 3); for (let n = 0; n < 60 && y.ult?.corte === undefined; n++) y = Y.cerrar(y, Y.proxima(y) ? r : undefined); assert.equal(y.sel !== null, juega); assert.equal(y.ult!.corte! > 0 && y.ult!.corte! <= Y.CORTE, juega); }
    const grande = structuredClone(y); grande.p.age = 21; assert.equal(Y.lista(grande), null);
});
const BIEN = (ko: boolean): NonNullable<Parameters<typeof Y.cerrar>[1]> => ({ score: [24, 17], ht: 3, at: 2, ...(ko ? { w: 0 as const } : {}), q: { tackles: 5, metros: 30, quiebres: 2, robos: 1, pases: 5, errados: 1, perdidas: 0, penales: 0 }, mins: 1, tries: 0, pts: 0 });
test('tu jugador: el Super Rugby Américas se juega primero, se vuelve al club y abre la puerta de Europa', () => {
    const afuera = (id: string) => !id.startsWith('ar-') && !Y.enFranquicia(id); let con = 0, sin = 0;
    for (const llama of [true, false]) for (let seed = 1; seed <= 6; seed++) {
        let y = Y.nacer(CLUB, { first: 'Juan', last: 'Prueba', pos: 'WI' }, seed);
        for (let n = 0; n < 400 && y.p.age < 25; n++) {
            // Juega bien: con partidos del montón tarda mucho más en llegar.
            if (!Y.termino(y)) { const q = Y.proxima(y); y = Y.cerrar(y, q && q.rol !== 'afuera' ? BIEN(q.ko) : undefined); continue; }
            const f = Y.franquicia(y); if (Y.ofertas(y).some(afuera)) { if (llama) con++; else sin++; }
            if (llama && f) { const s = Y.otroAnio(y, f); assert.equal(s.club, f); assert.equal(s.casa!.club, y.club); assert.ok(Y.soundYo(s)); assert.ok(!Y.puedeRetirarse(s)); let z = s; while (!Y.termino(z)) { const q = Y.proxima(z); z = Y.cerrar(z, q && q.rol !== 'afuera' ? BIEN(q.ko) : undefined); } assert.ok(Y.vuelve(z)); assert.deepEqual(Y.ofertas(z), []); y = Y.otroAnio(z); assert.equal(y.club, s.casa!.club); assert.equal(y.casa, undefined); assert.equal(y.p.age, s.p.age); assert.equal(y.year, s.year); assert.ok(Y.pasoPorSra(y)); }
            else y = Y.otroAnio(y);
        }
    }
    assert.ok(con > sin * 1.5, `con el Super Rugby ${con}, sin ${sin}`); assert.ok(!Y.elegibles().some(Y.enFranquicia));
});
test('tu jugador: tiene país propio, y se cambia mientras no jugó con ninguna selección', () => {
    const d = { first: 'Juan', last: 'Prueba', pos: 'WI' as const }, y = Y.nacer(CLUB, { ...d, from: 'URU' }, 4);
    assert.equal(Y.seleccion(y)?.id, 'nat-uru'); assert.equal(Y.seleccion(Y.nacer(CLUB, d, 4))?.id, 'nat-arg');
    assert.equal(Y.seleccion(Y.conPais(y, 'ARG'))?.id, 'nat-arg'); assert.equal(Y.conPais({ ...y, caps: 1 }, 'ARG').p.from, 'URU');
});
test('tu jugador: tres objetivos por partido, siempre los mismos, y cumplirlos sube el puntaje', () => {
    for (const pos of ['PI', 'SL', 'TL', 'MS', 'AP', 'CE', 'WI', 'FB'] as const) for (let seed = 1; seed < 9; seed++) {
        const y = { ...Y.nacer(CLUB, { first: 'J', last: 'P', pos }, seed), conf: 70 }; if (!Y.proxima(y)) continue;
        const l = Y.metas(y); assert.equal(new Set(l.map((m) => m.id)).size, 3); assert.ok(l.every((m) => m.n >= 1)); assert.deepEqual(Y.metas(y), l);
        const banco = Y.metas({ ...y, conf: 30 }); assert.ok(banco.every((m, i) => m.n <= l[i].n)); assert.deepEqual(Y.metas({ ...y, fuera: 1 }), []);
        const n = Y.cerrar(y, bien); assert.equal(n.ult!.metas!.length, 3); assert.ok(Y.soundYo(JSON.parse(JSON.stringify(n))));
    }
    const nota = (metas: number, enseguida = 0) => Y.notaDe(bien.q!, 1, 0, 0, false, { metas, enseguida }); assert.ok(nota(3) > nota(0) && nota(0, 4) < nota(0));
});
test('tu jugador: cada jugada mueve el puntaje que se ve en vivo', () => {
    const cero: Y.Lleva = { q: { tackles: 0, errados: 0, metros: 0, quiebres: 0, pases: 0, robos: 0, perdidas: 0, penales: 0 }, tries: 0, pts: 0, enseguida: 0 }, l: Y.Meta[] = [{ id: 'tackles', n: 1 }];
    const uno = { ...cero, q: { ...cero.q, tackles: 1 } }, j = Y.jugadas(cero, uno, l, 360); assert.deepEqual(j.map((q) => q.id), ['tackles', 'meta']); assert.ok(Y.notaVivo(uno, l, 360) > Y.notaVivo(cero, l, 360));
    assert.ok(Y.jugadas(cero, { ...cero, enseguida: 1 }, l, 360)[0].v < 0); assert.deepEqual(Y.jugadas(uno, uno, l, 360), []);
});
test('tu jugador: jugando mal empeora, y lo que se simula no le saca nada', () => {
    let y = Y.nacer(CLUB, { first: 'J', last: 'P', pos: 'WI' }, 3); const v = ovr(y.p); let baja = false;
    while (!Y.termino(y)) { y = Y.cerrar(y, Y.proxima(y) ? mal : undefined); baja ||= !!y.ult?.baja; } assert.ok(baja && ovr(y.p) < v && ovr(y.p) > v - 8, `${v} a ${ovr(y.p)}`);
    let z = Y.nacer(CLUB, { first: 'J', last: 'P', pos: 'WI' }, 3); while (!Y.termino(z)) z = Y.cerrar(z); assert.ok(ovr(z.p) >= v);
});
