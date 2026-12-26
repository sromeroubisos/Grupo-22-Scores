/* Lo mejor de 2026: los quince, el equipo del partido rápido y sus cartas en el sobre de oro. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { hashSeed, createRng } from '../../career/engine/random.ts';
import { enfrente, especiales, LEYENDAS, MEJORES } from '../data/especiales.ts';
import { LEGENDS, legendPlayer } from '../data/legends.ts';
import { mejores, mejoresLeft, mejorPlayer, siguientes } from '../data/mejores.ts';
import { CLUBS, findClub, locally, claveOf, ovr, toMatchTeam, toSevenTeam, type Player } from '../data/model.ts';
import { LOCAL_TOP, shownLocal } from '../data/scale.ts';
import { TOP_100 } from '../data/top.ts';
import { cardOf } from '../season/carta.ts';
import { cards, cardTier, LEGEND_RATE, type Where } from '../season/packs.ts';

const XV = ['PI', 'HO', 'PI', 'SL', 'SL', 'TL', 'TL', 'TL', 'MS', 'AP', 'WI', 'CE', 'CE', 'WI', 'FB'];

test('son el primero de cada puesto de la lista, con un punto más y 97 como mucho', () => {
    const l = mejores(); assert.equal(l.length, 15); assert.equal(new Set(l.map((q) => q.id)).size, 15);
    assert.deepEqual(l.map((q) => q.top.pos).sort(), [...XV].sort());
    for (const q of l) {
        const n = l.filter((x) => x.top.pos === q.top.pos).length; assert.ok(TOP_100.filter((t) => t.pos === q.top.pos).slice(0, n).includes(q.top), q.id);
        const p = mejorPlayer(q); assert.equal(ovr(p), Math.min(97, q.top.ovr + 1), q.id); assert.ok(p.pot >= ovr(p) && p.pot <= 97, q.id); assert.equal(p.esp, 'mejor'); assert.equal(p.leg, undefined);
        assert.equal(cardTier(p, ovr(p), 'rugby').id, 'mejor'); assert.equal(cardOf(p), null);
        if (q.club) assert.equal(findClub('rugby', q.club)!.group, 'pro'); assert.ok(q.age >= 18 && q.age <= 40);
        // En una liga amateur se guarda en su escala y se ve igual.
        const down = locally(p, LOCAL_TOP); assert.equal(shownLocal(ovr(down)), ovr(p), q.id); assert.ok(Object.values(down.sk).every((v) => v <= LOCAL_TOP)); assert.equal(down.esp, 'mejor');
    }
    assert.deepEqual(l.map((q) => claveOf(q.top)), ['O. Nchá', 'W. Lauw', 'M. Morx', 'T. Bairne', 'F. Hilland', 'A. Sovea', 'P. du Tait', 'J. Wellis', 'A. Dipont', 'M. Jolibert', 'J. Borrett', 'J. Krael', 'L. Baelle-Biarrey', 'C. Kilbe', 'W. Jirdan']);
    assert.ok(!mejoresLeft((f, x) => `${f} ${x}` === 'A Dipont').some((q) => q.top.last === 'Dipont'));
});

test('el equipo del partido rápido: los quince de titulares y los que siguen en la lista de suplentes', () => {
    const l = especiales('rugby'), c = l[4]; assert.equal(l.length, 5); assert.equal(c.id, MEJORES); assert.equal(c.name, 'Lo mejor de 2026'); assert.equal(enfrente(MEJORES)!.id, LEYENDAS);
    assert.deepEqual(especiales('hockey'), []); assert.equal(c.squad!.length, 23); assert.equal(new Set(c.squad!.map(claveOf)).size, 23);
    assert.deepEqual(c.squad!.slice(0, 15).map((p) => p.pos), XV); assert.ok(c.squad!.slice(0, 15).every((p) => p.esp === 'mejor')); assert.ok(c.squad!.slice(15).every((p) => !p.esp));
    const bench = c.squad!.slice(15), next = siguientes(); for (const p of bench) { const n = bench.filter((q) => q.pos === p.pos).length; assert.ok(next.filter((q) => q.pos === p.pos).slice(0, n).some((q) => claveOf(q) === claveOf(p)), claveOf(p)); }
    assert.ok(!CLUBS.rugby.some((q) => q.id === MEJORES)); assert.equal(toMatchTeam('rugby', c).players.length, 23); assert.ok(toSevenTeam(c).players.length >= 7);
});

const same = (v: number) => v, legends = LEGENDS.map((q) => legendPlayer(q)), bests = mejores().map((q) => mejorPlayer(q));
const at = (more: Partial<Where> = {}): Where => ({ sport: 'rugby', gender: 'm', into: same, see: same, level: () => 80, squad: () => [], top: 99, lasts: new Set(), fulls: new Set(), legends, bests, ...more });
const open = (seed: string, w: Where, pack: 'oro' | 'plata' = 'oro') => { let k = 0; return cards(createRng(hashSeed(seed)), pack, () => `s${++k}`, w).cards; };
/** El mismo sorteo, con una carta rara de cada cuatro. */
const lucky = (seed: number, w: Where) => { const r = createRng(hashSeed(`suerte:${seed}`)); let k = 0; return cards({ ...r, int: (a, b) => { const v = r.int(a, b); return b === 10000 && v <= 2500 ? 1 : v; } }, 'oro', () => `s${++k}`, w).cards; };

test('comparten la suerte de las leyendas: el total no cambia y un sobre sin ninguna trae lo mismo que antes', () => {
    const N = 700; let rare = 0, best = 0, great = 0;
    for (let i = 0; i < N; i++) {
        const now = open(`oro:${i}`, at()), was = open(`oro:${i}`, at({ bests: [] })), r = now.filter((p) => p.leg || p.esp); rare += r.length;
        assert.equal(r.length > 0, was.some((p) => p.leg)); if (!r.length) assert.deepEqual(now, was);
    }
    assert.ok(Math.abs(rare / (N * 5) - LEGEND_RATE / 10000) < 0.003, `${rare}`);
    // Con mucha suerte se ve el reparto: salen de los dos, y más leyendas, que son más.
    for (let i = 0; i < 120; i++) for (const p of lucky(i, at())) { great += Number(!!p.leg); best += Number(!!p.esp); } assert.ok(best > 5 && great > best, `${great} y ${best}`);
    for (let i = 0; i < 60; i++) assert.ok(open(`plata:${i}`, at(), 'plata').every((p) => !p.esp && !p.leg));
    // Con todas las leyendas en el club siguen saliendo, y sin nadie que pueda salir el sobre es uno común.
    let solo = 0; for (let i = 0; i < 40; i++) { solo += lucky(i, at({ legends: [] })).filter((p) => p.esp).length; assert.ok(lucky(i, at({ legends: [], bests: [] })).every((p) => !p.esp && !p.leg)); } assert.ok(solo > 0);
});

test('en un mismo sobre no vienen los dos: ni el de siempre y el mejorado, ni al revés', () => {
    // Un mundo en el que todos los clubes tienen a los quince de siempre: es lo peor que puede pasar.
    const plain = mejores().map((q): Player => { const p = { ...mejorPlayer(q) }; delete p.esp; return p; }), w = at({ legends: [], squad: () => plain }); let both = 0;
    for (let i = 0; i < 250; i++) { const l = lucky(i, w); if (l.some((p) => p.esp)) { both++; assert.equal(new Set(l.map(claveOf)).size, l.length, l.map(claveOf).join()); } }
    assert.ok(both > 20, `${both}`);
    // Y uno especial del plantel no vuelve como repetido.
    const mine = bests.map((p, i) => ({ ...p, id: `yo-${i}` })); for (let i = 0; i < 80; i++) { const { rep } = cards(createRng(i), 'oro', () => 'z', at({ mine, bests: [], legends: [] })); assert.deepEqual(rep, []); }
});
