import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Arbitro } from '../match/arbitro.ts';
import { DT, emptyInput, type Seña } from '../match/core.ts';
import { FRASES, Relator } from '../match/relato.ts';
import { rgb } from '../render/../data/model.ts';
import { judgeDress } from '../render/figure.ts';
import { createMatch } from '../match/run.ts';
import { CLUBS, toMatchTeam, type Sport } from '../data/model.ts';
import { DIC as en } from '../../../app/juegos/minijuegos/primera/idioma/en.ts';

const arma = (sport: Sport, seed: number) => { const l = sport === 'rugby' ? ['nat-rsa', 'nat-nzl'] : ['nd-ned', 'nc-ned'], T = (id: string) => toMatchTeam(sport, CLUBS[sport].find((c) => c.id === id)!); return createMatch(sport, T(l[0]), T(l[1]), { seed, seconds: 180, difficulty: 'normal', human: -1, knockout: false, weather: 'seco' } as never); };
const entero = (sport: Sport, seed: number, mira: boolean) => {
    const m = arma(sport, seed), a = new Arbitro(), r = new Relator(), i = emptyInput(), dichas: { t: number; text: string }[] = [], señas = new Map<Seña, number>(); let cobro = 0, encima = 0, id = 0, n = 0, tope = 0, saltos = 0;
    let was: number[][] = [];
    for (; n < 60 * 600 && !m.over; n++) {
        if (m.phase === 'half') m.resume(); m.step(i); if (!mira) continue;
        const x = a.q.x, z = a.q.z, last = was; was = m.bodies.map((b) => [b.x, b.z]); a.step(m);
        if (n && Math.hypot(a.q.x - x, a.q.z - z) > 0.4 && m.bodies.filter((b, k) => Math.hypot(b.x - last[k][0], b.z - last[k][1]) > 3).length <= m.bodies.length / 3) saltos++; r.step(m, DT);
        if (Math.hypot(a.q.x - x, a.q.z - z) < 20) tope = Math.max(tope, Math.hypot(a.q.vx, a.q.vz));
        if (m.cobro.id !== cobro) { cobro = m.cobro.id; señas.set(m.cobro.que, (señas.get(m.cobro.que) ?? 0) + 1); }
        if (m.bodies.some((b) => b.out <= 0 && Math.hypot(b.x - a.q.x, b.z - a.q.z) < 0.6)) encima++;
        if (r.linea && r.linea.id !== id) { id = r.linea.id; dichas.push({ t: n * DT, text: r.linea.text }); }
    }
    return { m, dichas, señas, encima: encima / n, tope, saltos, sello: JSON.stringify([m.score, m.scores, m.bodies.map((b) => [b.x, b.z])]) };
};

test('el árbitro y el relator miran: el partido sale igual con ellos y sin ellos', () => {
    assert.equal(entero('rugby', 20, true).sello, entero('rugby', 20, false).sello);
});
test('el árbitro acompaña sin pisar a nadie y hace la seña de lo que cobra', () => {
    for (const sport of ['rugby', 'hockey'] as const) {
        const q = entero(sport, 20, true); assert.ok(q.encima < 0.02, `${sport}: encima ${q.encima}`); assert.ok(q.tope <= 10.6);
        assert.equal(q.saltos, 0, `${sport}: aparece de golpe en otro lado`);
        // En un partido de hockey limpio puede no haber más que laterales y goles: se miran tres.
        const vistas = new Set([q, ...(sport === 'hockey' ? [entero(sport, 21, true), entero(sport, 22, true)] : [])].flatMap((x) => [...x.señas.keys()])); assert.ok(vistas.size >= 3, [...vistas].join());
        if (sport === 'rugby') { assert.equal(q.señas.get('try') ?? 0, q.m.scores.filter((s) => s.kind.startsWith('Try')).length); assert.ok(q.señas.has('penal')); } else assert.ok(q.señas.has('lado'));
    }
});
test('el relator habla cada tanto, no se repite seguido y todo está traducido', () => {
    for (const sport of ['rugby', 'hockey'] as const) {
        const { dichas, m } = entero(sport, 20, true); assert.ok(dichas.length >= 4, `${sport} ${dichas.length}`);
        assert.ok(dichas.length < 60, `${sport} no para de hablar: ${dichas.length}`);
        for (let k = 1; k < dichas.length; k++) assert.notEqual(dichas[k].text, dichas[k - 1].text);
        assert.ok(dichas.length >= m.scores.length * 0.8);
    }
    for (const l of Object.values(FRASES)) for (const t of l) { assert.ok(t in en, t); assert.doesNotMatch(t, /[!¡]/); }
});
test('el árbitro no se viste como ninguno de los dos, tampoco como el segundo color', () => {
    const k = (a: string, b: string) => ({ a, b, shorts: a, pattern: 'aros' as const }), lejos = (kits: ReturnType<typeof k>[]) => { const q = judgeDress(kits).a; return Math.min(...kits.flatMap((x) => [x.a, x.b]).map((c) => Math.hypot(...rgb(c).map((v, i) => v - q[i])))); };
    for (const kits of [[k('#ffffff', '#6cb4e4'), k('#111111', '#ffffff')], [k('#ffd23f', '#14203a'), k('#1a7a3c', '#ffffff')], [k('#e8447c', '#ffffff'), k('#6cb4e4', '#ffd23f')]]) assert.ok(lejos(kits) > 0.3, `${lejos(kits)}`);
});
