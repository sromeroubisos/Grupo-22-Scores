/* La racha del rival, los puntos del grupo, la pelea por el puesto y el pulso de la tribuna. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { codigo, leerResultado, puntosRival, type Resultado } from '../daily/grupos.ts';
import { CLUBS, POSITIONS } from '../data/model.ts';
import { CALMA, decide, SILENCIO, tribuna, type Momento } from '../render/ambiente.ts';
import { ME, newCareer, type Career } from '../season/club.ts';
import type { Result } from '../season/league.ts';
import { endRival, RACHA, rachaDe, rachaPaga, rivalPicks, rivalTally, takeRival } from '../season/rival.ts';
import { weekOf } from '../season/weekly.ts';
import { cerrar, equipos, marca, nacer, otroAnio, peleaCon, proxima, soundYo, termino } from '../season/yo.ts';

const W = weekOf('2026-12-26')!, win: Result = { h: ME, a: 'x', hs: 20, as: 10, ht: 2, at: 1, w: 0 };
const sobres = (c: Career) => Object.values(c.ut!.own).reduce((v, n) => v! + n!, 0)!;
const gana = (c: Career, w: number) => { const n = endRival(c, w, win), p = rivalPicks(n)[0]; return p ? takeRival(n, p.id) : n; };

test('tres semanas seguidas dejan un sobre, saltearse una corta la racha y cada rival se cuenta una vez', () => {
    let c = newCareer({ sport: 'rugby', gender: 'm', club: { ...CLUBS.rugby.find((q) => q.gender === 'm')!, name: 'Los Ceibos', squad: undefined }, seed: 7 });
    const antes = sobres(c); assert.equal(rachaDe(c, W), 0);
    for (let n = 0; n < RACHA; n++) { c = gana(c, W + n); assert.equal(rachaDe(c, W + n), n + 1); assert.equal(rachaPaga(c, W + n), n === RACHA - 1); }
    assert.equal(sobres(c), antes + 1); assert.equal(rivalTally(c)[0], RACHA);
    assert.equal(sobres(endRival(c, W + RACHA - 1, win)), antes + 1, 'repetirlo no paga dos veces');
    assert.equal(rachaDe(c, W + RACHA), RACHA); assert.equal(rachaDe(c, W + RACHA + 1), 0);
    const d = gana(c, W + RACHA + 1); assert.equal(rachaDe(d, W + RACHA + 1), 1); assert.equal(sobres(d), antes + 1);
    // Una partida de antes, sin la racha guardada, sigue contando desde la que ganó.
    const viejo = structuredClone(gana(newCareer({ sport: 'rugby', gender: 'm', club: { ...CLUBS.rugby[0], squad: undefined }, seed: 3 }), W)); delete viejo.riv!.racha; delete viejo.riv!.won;
    assert.equal(rachaDe(gana(viejo, W + 1), W + 1), 2); assert.equal(rivalTally(gana(viejo, W + 1))[0], 2);
});

test('los puntos: ganar vale más que perder, crecen con la diferencia, la dificultad y la desventaja, y nunca se van de 0 a 1000', () => {
    const r: Resultado = { sport: 'rugby', gender: 'm', week: W, dif: 5, nivel: 60, difficulty: 'normal' }, p = (q: Partial<Resultado>) => puntosRival({ ...r, ...q });
    for (let d = -40; d < 40; d++) assert.ok(p({ dif: d + 1 }) >= p({ dif: d }), String(d));
    assert.ok(p({ dif: -1 }) < p({ dif: 0 }) && p({ dif: 0 }) < p({ dif: 1 })); assert.ok(p({ difficulty: 'extremo' }) > p({ difficulty: 'facil' })); assert.ok(p({ nivel: 50 }) > p({ nivel: 80 }));
    for (const sport of ['rugby', 'hockey'] as const) for (const gender of ['m', 'f'] as const) for (let w = 0; w < 30; w++) for (const dif of [-150, 0, 150]) for (const nivel of [1, 99]) for (const difficulty of ['facil', 'leyenda'] as const) { const v = puntosRival({ sport, gender, week: W + w, dif, nivel, difficulty }); assert.ok(Number.isInteger(v) && v >= 0 && v <= 1000, String(v)); }
    assert.deepEqual(leerResultado({ ...r, accion: 'anotar' }), r);
    for (const mal of [null, 'x', {}, { ...r, dif: 1.5 }, { ...r, dif: 999 }, { ...r, nivel: 0 }, { ...r, week: NaN }, { ...r, difficulty: 'dios' }, { ...r, sport: 'hockey', difficulty: 'extremo' }, { ...r, gender: 'x' }]) assert.equal(leerResultado(mal), null);
    assert.equal(codigo(' abc-234 '), 'ABC234'); for (const mal of ['', 'ABC23', 'ABC2345', 'ABC10O']) assert.equal(codigo(mal), null);
});

const club = CLUBS.rugby.find((q) => q.group === 'club' && q.gender === 'm')!;
test('un compañero pelea el puesto: se turna la titularidad, va al banco cuando no arranca y la partida se puede retomar', () => {
    let cambios = 0, jugo = 0;
    for (let seed = 1; seed <= 6; seed++) {
        let y = nacer(club, { first: 'Juan', last: 'Prueba', pos: POSITIONS.rugby[seed % POSITIONS.rugby.length] }, seed);
        for (let a = 0; a < 3 && !y.fin; a++) {
            for (let n = 0; n < 40 && !termino(y); n++) {
                const q = proxima(y), v = marca(y); assert.ok(v >= 40 && v <= 62, String(v));
                if (q && q.rol === 'titular' && !y.sel) { const con = peleaCon(y)!, t = equipos(y, q)[q.h === y.club ? 'home' : 'away'], k = t.players.findIndex((p) => p.id === con.p.id); assert.ok(t.players.findIndex((p) => p.id === y.p.id) < 15); assert.ok(k < 0 || k >= 15, 'el otro va al banco'); }
                y = cerrar(y); if (y.ult?.puesto) cambios++; if (y.ult?.el?.nota) jugo++; assert.ok(soundYo(JSON.parse(JSON.stringify(y))));
            }
            y = otroAnio(y);
        }
    }
    assert.ok(cambios > 0, 'nadie cambió de lugar'); assert.ok(jugo > 0, 'el otro no jugó nunca');
});

test('la tribuna se calla solo en la patada que puede decidir, y explota si entra', () => {
    const m: Momento = { fiesta: false, goza: -1, dif: -2, minuto: 78, avance: 0, ataca: 0, tantos: 3, patea: { team: 0, vale: 3 } };
    assert.ok(decide(m)); assert.ok(!decide({ ...m, minuto: 30 })); assert.ok(!decide({ ...m, dif: 5 })); assert.ok(!decide({ ...m, dif: -9 })); assert.ok(decide({ ...m, dif: 2, patea: { team: 1, vale: 2 } }));
    const t = tribuna(false), quieto = { ...m, patea: null, dif: 20 };
    assert.equal(t(quieto, 0.016).voz, CALMA); assert.equal(t(m, 0.016).voz, SILENCIO); assert.equal(t({ ...m, patea: null, dif: 1, tantos: 4, goza: 0 }, 0.016).hype, 1);
    assert.ok(t({ ...quieto, avance: 0.95 }, 9).voz > t(quieto, 9).voz); assert.ok(tribuna(true)(quieto, 0.016).voz > CALMA);
    // Un partido que se retoma no festeja lo que ya estaba.
    assert.equal(tribuna(false)({ ...quieto, tantos: 9 }, 0.016).hype, CALMA);
});
