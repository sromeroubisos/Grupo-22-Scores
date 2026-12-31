/* Los puntajes de un partido: parejos entre compañeros, según el puesto, lo que hizo el club, el rival y el resultado. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultTactics, makeSquad, type MatchTeam, type Pos, type Sport } from '../data/model.ts';
import { emptyInput, type Planilla, type Side } from '../match/core.ts';
import { HockeyMatch } from '../match/hockey.ts';
import { RugbyMatch } from '../match/rugby.ts';
import { deSobra, notaEn, type Hizo } from '../season/notas.ts';

const XV: Pos[] = ['PI', 'HO', 'PI', 'SL', 'SL', 'TL', 'TL', 'TL', 'MS', 'AP', 'WI', 'CE', 'CE', 'WI', 'FB'];
const hoja = (more: Partial<Planilla> = {}): Planilla => ({ tackles: 4, errados: 1, metros: 20, quiebres: 1, pases: 3, robos: 0, perdidas: 0, penales: 0, ...more });
/** Dos equipos iguales. `cambia` toca lo que hizo uno. */
const partido = (cambia: (h: Hizo, i: number) => Partial<Hizo> = () => ({})): Hizo[] => ([0, 1] as Side[]).flatMap((side) => XV.map((pos, i): Hizo => { const h: Hizo = { id: `${side}-${i}`, side, pos, mins: 1, q: hoja(), n: 0, pie: 0 }; return { ...h, ...cambia(h, i) }; }));
const nota = (l: Hizo[], id: string, score: [number, number] = [20, 20]) => notaEn('rugby', l.find((h) => h.id === id)!, l, score)!;
const media = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
const equipo = (l: Hizo[], side: Side, score: [number, number]) => media(l.filter((h) => h.side === side).map((h) => nota(l, h.id, score)));

test('un try solo da un buen partido, no uno perfecto, y no hunde a los compañeros', () => {
    const l = partido((h) => (h.id === '0-10' ? { n: 1 } : {})), v = nota(l, '0-10', [27, 20]), antes = partido();
    assert.ok(v > nota(antes, '0-10', [27, 20]) + 0.3 && v < nota(antes, '0-10', [27, 20]) + 1.9 && v < 9, `${v}`);
    for (const h of l) if (h.side === 0 && h.id !== '0-10') assert.ok(nota(l, h.id, [27, 20]) > nota(antes, h.id, [27, 20]) - 0.5, h.id);
    const tres = partido((h) => (h.id === '0-10' ? { n: 3 } : {})); assert.ok(nota(tres, '0-10', [27, 20]) > v && nota(tres, '0-10', [27, 20]) <= 10);
});
test('el resultado mueve a todo el plantel, y más cuanto más amplio', () => {
    const l = partido(); assert.ok(equipo(l, 0, [28, 15]) > equipo(l, 0, [20, 20]) + 0.3); assert.ok(equipo(l, 1, [28, 15]) < equipo(l, 1, [20, 20]) - 0.3); assert.ok(equipo(l, 0, [60, 3]) > equipo(l, 0, [23, 20]));
});
test('cuenta el puesto: lo mismo vale más en el que no suele hacerlo', () => {
    const suyo = (l: Hizo[], id: string) => deSobra('rugby', l.find((h) => h.id === id)!, l), mas = (i: number) => suyo(partido((h) => (h.id === `0-${i}` ? { q: hoja({ tackles: 9 }) } : {})), `0-${i}`) - suyo(partido(), `0-${i}`);
    assert.ok(mas(10) > mas(5), 'los tackles del wing pesan más que los del tercera línea');
});
test('cuentan los compañeros y el rival: si nadie avanzó no es culpa de uno, y ganarles en la cancha suma', () => {
    const sin = partido((h) => (h.side === 0 ? { q: hoja({ metros: 0, quiebres: 0 }) } : {})), solo = partido((h) => (h.id === '0-6' ? { q: hoja({ metros: 0, quiebres: 0 }) } : {}));
    assert.ok(nota(solo, '0-6') < nota(partido(), '0-6')); assert.ok(nota(sin, '0-6') > 5, `${nota(sin, '0-6')}`);
    const mejor = partido((h) => (h.side === 0 ? { q: hoja({ metros: 40 }) } : {})); assert.ok(equipo(mejor, 0, [20, 20]) > equipo(mejor, 1, [20, 20]) + 0.12);
});
test('el que casi no jugó no tiene puntaje', () => { const l = partido((h) => (h.id === '0-3' ? { mins: 0.1 } : {})); assert.equal(notaEn('rugby', l.find((h) => h.id === '0-3')!, l, [0, 0]), null); });
test('en partidos enteros quedan parejos: entre 5 y 9 casi siempre, y el que gana arriba', () => {
    const team = (sport: Sport, id: string): MatchTeam => { const tactics = defaultTactics(sport); return { id, name: id, short: id, kit: { a: '#ffffff', b: '#000000', shorts: '#000000', pattern: 'liso' }, players: makeSquad(sport, id, 68, 'm', tactics.formation), tactics, stadium: 1 }; };
    for (const sport of ['rugby', 'hockey'] as const) {
        const all: number[] = [], gana: number[] = [], pierde: number[] = [];
        for (let seed = 301; seed < 305; seed++) {
            const m = new (sport === 'rugby' ? RugbyMatch : HockeyMatch)(team(sport, `A${seed}`), team(sport, `B${seed}`), { seed, seconds: 240, difficulty: 'normal', human: -1 }), i = emptyInput();
            for (let k = 0; k < 90000 && !m.over; k++) { if (m.phase === 'half') m.resume(); m.step(i); }
            const n = m.notas(); for (const t of [0, 1] as Side[]) for (const p of m.teams[t].players) { const v = n[p.id]; assert.equal(v ?? null, m.notaDe(p)); if (v === undefined) continue; all.push(v); if (m.score[t] !== m.score[1 - t]) (m.score[t] > m.score[1 - t] ? gana : pierde).push(v); }
        }
        assert.ok(Math.abs(media(all) - 6.5) < 0.3, `${sport} ${media(all)}`); assert.ok(all.filter((v) => v < 4.9 || v > 9).length < all.length * 0.08, `${sport}`); if (gana.length) assert.ok(media(gana) > media(pierde) + 0.5);
    }
});
