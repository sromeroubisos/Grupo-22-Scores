/* Las conferencias de prensa, y la historia que se guarda de cada club. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findClub, type Sport } from '../data/model.ts';
import { packCareer, sound, unpackCareer } from '../season/backup.ts';
import { advance, askText, decide, ME, newCareer, nextMatch, simulateMine, type Career } from '../season/club.ts';
import { DILEMMAS, effectText } from '../season/decisions.ts';
import { pasarDeAnio } from '../season/palmares.ts';
import { PRENSA, PROMESA } from '../season/prensa.ts';
import { KEEP_VIDA, saltos, soundVidas, vidaDe } from '../season/vida.ts';

const start = (id: string, league: string, seed = 7, pago?: 'am' | 'pro', sport: Sport = 'rugby') => newCareer({ sport, gender: findClub(sport, id)!.gender, club: { ...findClub(sport, id)! }, from: id, league, seed, ...(pago ? { pago } : {}) });
const day = (c: Career) => { const m = nextMatch(c), s = m ? simulateMine(c) : null; return advance(s ? { ...c, rng: s.rng } : c, s?.played ?? null); };
const casos = [['ar-casi', 'ar-urba-top14', undefined], ['ar-casi', 'ar-urba-top14', 'pro']] as const;
/** Un año entero contestando siempre algo, con lo que fue saliendo. */
function anio(c: Career, on?: (c: Career, id: string) => void) { let n = 0; while (!c.closed && n++ < 80) { if (c.ask) { on?.(c, c.ask.id); c = decide(c, n % 2); c = { ...c, ask: null }; } c = day(c); } assert.ok(c.closed); return c; }

test('salen en su momento, espaciadas, sin repetirse en el año y siempre igual', () => {
    const ids = new Set(PRENSA.map((d) => d.id)); let total = 0, anios = 0; const vistas = new Set<string>();
    for (const [id, league, pago] of casos) for (const seed of [1, 2, 3]) {
        const run = () => { const l: { id: string; day: number }[] = []; const c = anio(start(id, league, seed, pago), (q, a) => { if (ids.has(a)) { l.push({ id: a, day: q.day }); const d = DILEMMAS.find((z) => z.id === a)!; for (const o of d.options) assert.ok(!/[{}]/.test(askText(q, o.label + o.hint + d.text))); if (a === 'pre-clasico' || a === 'pre-clasico-si' || a === 'pre-clasico-no') assert.ok(q.ask!.club); } }); return { l, c }; };
        const a = run(); if (seed === 1) assert.deepEqual(run().c, a.c);
        assert.equal(new Set(a.l.map((q) => q.id)).size, a.l.length); a.l.forEach((q, i) => { vistas.add(q.id); if (i) assert.ok(q.day - a.l[i - 1].day >= 2); }); total += a.l.length; anios++; assert.ok(sound(a.c));
    }
    assert.ok(total / anios >= 2 && total / anios <= 9, `${total / anios} por año`); assert.ok(vistas.size >= 5, [...vistas].join());
});
test('prometer el triunfo se cobra en el partido que sigue, para bien o para mal', () => {
    const visto = new Set<string>();
    for (let seed = 1; seed < 14 && visto.size < 2; seed++) {
        const c = structuredClone(start('ar-casi', 'ar-urba-top14', seed)); c.ask = { id: 'pre-clasico', club: nextMatch(c)!.rival }; c.fans = 50;
        const q = decide(c, 0); assert.equal(q.promete, 1); assert.ok(sound(q)); const s = simulateMine(q), r = s.played!.result!, dif = r.h === ME ? r.hs - r.as : r.as - r.hs, n = advance({ ...q, rng: s.rng }, s.played);
        assert.equal(n.promete, undefined); assert.ok(n.news.some((t) => t.startsWith('Prometiste ganar'))); visto.add(dif > 0 ? 'si' : 'no');
        assert.ok(n.news.some((t) => t.startsWith(dif > 0 ? 'Prometiste ganar y ganaste' : 'Prometiste ganar y no se pudo')));
    }
    assert.equal(visto.size, 2); assert.ok(PROMESA.no.fans < 0); assert.match(effectText({ promesa: true }, 100), /próximo partido/);
});
test('las historias de vida salen en un club amateur y las de representante en uno profesional', () => {
    const run = (pago: 'am' | 'pro') => { const l = new Set<string>(); for (let seed = 1; seed <= 12 && (seed <= 3 || ![...l].some((q) => q.startsWith(pago === 'am' ? 'vida-' : 'of-'))); seed++) { let c = start('ar-casi', 'ar-urba-top14', seed, pago); for (let y = 0; y < 2; y++) { c = anio(c, (_, id) => l.add(id)); if (y < 1) c = pasarDeAnio(c); } } return l; };
    const am = run('am'), pro = run('pro');
    assert.ok([...am].some((q) => q.startsWith('vida-')), [...am].join()); assert.ok(![...am].some((q) => q === 'of-llamado'));
    assert.ok([...pro].some((q) => q === 'of-llamado' || q === 'of-oferta'), [...pro].join()); assert.ok(![...pro].some((q) => q.startsWith('vida-')));
});
test('de cada club queda el nivel, la división y el puesto de cada temporada', () => {
    let c = start('ar-casi', 'ar-urba-top14', 4); const id = c.divs[0].find((q) => q !== ME)!; assert.deepEqual(vidaDe(c.vidas, id), []);
    for (let y = 0; y < 3; y++) c = pasarDeAnio(anio(c));
    const l = vidaDe(c.vidas, id); assert.deepEqual(l.map((q) => q.n), [1, 2, 3]); assert.ok(l.every((q) => q.level > 20 && q.level < 100 && q.pos > 0 && q.div >= 0)); assert.equal(vidaDe(c.vidas, ME).length, 3);
    const movidos = Object.keys(c.vidas!).filter((q) => saltos(vidaDe(c.vidas, q), c.divs.findIndex((d) => d.includes(q))).length); if (c.divs.length > 1) assert.ok(movidos.length > 0);
    assert.ok(sound(c)); const u = unpackCareer(packCareer(c), 'rugby'); assert.ok(u.ok); assert.deepEqual(u.career.vidas, c.vidas); assert.ok(JSON.stringify(c.vidas).length < 14000 * 3, `${JSON.stringify(c.vidas).length}`);
    assert.deepEqual(saltos([{ n: 1, level: 50, div: 1, pos: 1 }, { n: 2, level: 52, div: 0, pos: 12 }], 1), [{ n: 1, sube: true }, { n: 2, sube: false }]);
    for (const mal of [[], { a: [1, 2] }, { a: ['x', 1, 1, 1] }, { a: Array(4 * KEEP_VIDA + 4).fill(1) }]) assert.equal(soundVidas(mal), false);
});
