/* Las leyendas, los equipos especiales, el top 100 de hoy y el partido contra las Leyendas. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { hashSeed, createRng } from '../../career/engine/random.ts';
import { enfrente, especial, especiales, LEYENDAS, MEJORES, MUNDO, NORTE, SUR } from '../data/especiales.ts';
import { rivalDe } from '../data/clasicos.ts';
import { teamFlag } from '../data/flags.ts';
import { LEGENDS, legendPlayer } from '../data/legends.ts';
import { CLUBS, findClub, claveOf, ovr, POSITIONS, STARTERS, teamLevel, toMatchTeam, toSevenTeam } from '../data/model.ts';
import { squadOf } from '../data/squads.ts';
import { REST, TOP_100, topOf } from '../data/top.ts';
import { cardOf } from '../season/carta.ts';
import { sound } from '../season/backup.ts';
import { clubOf, facing, handicapped, levelOf, ME, newCareer, nextSeason, onPitch, shownIn, squadMax, type Career } from '../season/club.ts';
import { endIcons, iconBlock, iconPending, iconPicks, ICONS_CUP, iconsNow, iconsOn, iconsReady, simulateIcons, startIcons, takeIcon } from '../season/iconos.ts';
import { cards, cardTier, LEGEND_EVERY, LEGEND_RATE } from '../season/packs.ts';
import { cardBlock, listBlock } from '../season/traspasos.ts';

test('Limu y Corter son los mejores, con 98, y nadie más los alcanza', () => {
    assert.deepEqual(LEGENDS.filter((q) => q.ovr >= 98).map(claveOf).sort(), ['D. Corter', 'J. Limu']);
    assert.equal(new Set(LEGENDS.map((q) => q.id)).size, LEGENDS.length);
    for (const q of LEGENDS) { const p = legendPlayer(q); assert.equal(ovr(p), q.ovr, q.last); assert.ok(p.pot >= q.ovr && p.pot <= 99, q.last); assert.equal(p.leg, 1); assert.ok(teamFlag(`nat-${q.land.toLowerCase()}`), q.land); }
    for (const pos of POSITIONS.rugby) assert.ok(LEGENDS.filter((q) => q.pos === pos).length >= 7, pos);
});

test('la lista de los cien manda: el orden no se da vuelta y los demás no la pasan', () => {
    assert.equal(TOP_100.length, 100);
    for (let i = 1; i < 100; i++) assert.ok(TOP_100[i].ovr <= TOP_100[i - 1].ovr);
    const seen = new Set<number>();
    for (const c of CLUBS.rugby) if (c.gender === 'm' && /^(club|nat)-/.test(c.id)) for (const l of Object.values(squadOf(c.id) ?? {})) for (const p of l ?? []) {
        const t = topOf(c.id, p.first, p.last); if (t) { seen.add(t.n); assert.equal(p.ovr, t.ovr, `${c.id} ${p.last}`); } else assert.ok(p.ovr <= REST, `${c.id} ${p.first} ${p.last}: ${p.ovr}`);
    }
    assert.equal(seen.size, 100);
});

test('los cuatro equipos especiales están completos y no se meten en el catálogo', () => {
    const l = especiales('rugby'); assert.deepEqual(l.map((c) => c.id), [LEYENDAS, MUNDO, NORTE, SUR, MEJORES]); assert.deepEqual(especiales('hockey'), []);
    for (const c of l) {
        assert.equal(c.squad!.length, 23); assert.equal(new Set(c.squad!.map((p) => `${p.first}/${p.last}`)).size, 23, c.name);
        assert.deepEqual(c.squad!.slice(0, STARTERS.rugby).map((p) => p.pos), ['PI', 'HO', 'PI', 'SL', 'SL', 'TL', 'TL', 'TL', 'MS', 'AP', 'WI', 'CE', 'CE', 'WI', 'FB']);
        assert.ok(!CLUBS.rugby.some((q) => q.id === c.id)); assert.equal(findClub('rugby', c.id), undefined);
        assert.equal(toMatchTeam('rugby', c).players.length, 23); assert.ok(toSevenTeam(c).players.length >= 7);
        if (c.id !== MEJORES) assert.equal(enfrente(enfrente(c.id)!.id)!.id, c.id); assert.equal(rivalDe('rugby', c).id, enfrente(c.id)!.id);
    }
    const [ley, world, north, south] = l; assert.ok(ley.level > world.level && world.level >= Math.max(north.level, south.level));
    for (const n of ['J. Limu', 'D. Corter', 'R. McCow']) assert.ok(ley.squad!.slice(0, 15).some((p) => claveOf(p) === n), n);
    // Nadie juega para los dos hemisferios, y los del World XV salen de ahí.
    const of = (c: typeof ley) => new Set(c.squad!.map((p) => `${p.first}/${p.last}`)); assert.ok(![...of(north)].some((q) => of(south).has(q)));
    assert.ok(north.squad!.every((p) => ['ENG', 'FRA', 'IRL', 'SCO', 'WAL', 'ITA', 'GEO', 'JPN', 'POR', 'ESP', 'ROU', 'USA', 'CAN'].includes(p.from!)));
});

/** Un club que acaba de ganar el Mundial de Clubes. */
function champion(): Career {
    const c = newCareer({ sport: 'rugby', gender: 'm', seed: 7, club: { id: 'nuevo', name: 'Los Teros', short: 'TER', kit: { a: '#0b6b3a', b: '#ffffff', shorts: '#ffffff', pattern: 'aros' }, level: 40, gender: 'm', group: 'propio' } } as Parameters<typeof newCareer>[0]);
    c.closed = { n: c.season, div: 0, pos: 1, cup: 'Campeón', move: 0, champs: 'Campeón' }; return c;
}
test('el campeón del mundo juega una sola vez contra las Leyendas, y no cambia nada más', () => {
    const c = champion(); assert.ok(iconsOn(c) && iconsReady(c)); assert.ok(sound(c));
    assert.ok(!iconsOn({ ...c, closed: null })); assert.ok(!iconsOn({ ...c, closed: { ...c.closed!, champs: 'Semifinal' } })); assert.ok(!iconsOn({ ...c, closed: { ...c.closed!, extra: 'Copa Ibérica' } })); assert.ok(!iconsOn({ ...c, ut: null } as Career));
    const { home, away } = onPitch(c, ME, LEYENDAS); assert.equal(home.players.length >= 15 && away.players.length, 23); assert.equal(clubOf(c, LEYENDAS).name, 'Leyendas');
    const q = simulateIcons(c); assert.ok(iconsNow(q)!.r); assert.ok(!iconsReady(q)); assert.equal(simulateIcons(q), q); assert.ok(sound(q));
    assert.deepEqual(q.divs, c.divs); assert.equal(q.closed!.pos, 1); assert.equal(q.done!.at(-1)!.t, ICONS_CUP);
    assert.deepEqual(simulateIcons(c), q);
    // Irse a la mitad es perder.
    const left = endIcons(startIcons(c), null); assert.equal(left.ico!.won, false); assert.equal(left.credits, c.credits); assert.deepEqual(iconPicks(left), []);
});

test('ganarles da un título, créditos y una de tres leyendas', () => {
    const c = champion(), won = endIcons(startIcons(c), { h: ME, a: LEYENDAS, hs: 24, as: 19, ht: 3, at: 3 }), l = iconPicks(won);
    assert.ok(won.credits > c.credits && won.closed!.cups!.includes(ICONS_CUP) && iconPending(won)); assert.equal(l.length, 3); assert.equal(new Set(l.map((p) => p.pos)).size, 3); assert.deepEqual(iconPicks(won), l);
    const got = takeIcon(won, l[1].id), p = got.squad.at(-1)!; assert.equal(claveOf(p), claveOf(l[1])); assert.equal(p.leg, 1); assert.ok(sound(got), 'la copia se puede guardar'); assert.ok(!iconPending(got)); assert.equal(takeIcon(got, l[0].id), got);
    // No se vende en el mercado de traspasos, y no vuelve a salir.
    assert.equal(cardOf(p), null); assert.ok(cardBlock(got, p)); assert.ok(listBlock(got, p.id));
    const full = { ...won, squad: [...won.squad, ...Array.from({ length: squadMax(won) - won.squad.length }, (_, i) => ({ ...won.squad[0], id: `x${i}` }))] }; assert.ok(iconBlock(full)); assert.equal(takeIcon(full, l[0].id), full);
    const next = nextSeason(got); assert.equal(next.ico, undefined);
});

test('las Leyendas juegan con su valoración, haya o no handicap', () => {
    const c = champion(), see = shownIn(c), real = especial(LEYENDAS)!; assert.ok(handicapped(c)); assert.ok(real.level >= 90, `${real.level}`);
    assert.equal(see(facing(c, LEYENDAS)), real.level);
    // Y en la cancha también: el equipo que entra vale eso, no solo el número de la previa.
    const { away, see: eye } = onPitch(c, ME, LEYENDAS), there = eye(teamLevel('rugby', away.players, away.tactics.formation)); assert.ok(Math.abs(there - real.level) <= 3, `${there} ${real.level}`);
});

test('las leyendas salen de a poco en el sobre de oro, y en ningún otro', () => {
    const id = (v: number) => v, w = { sport: 'rugby' as const, gender: 'm' as const, into: id, see: id, level: () => 80, squad: () => [], top: 99, lasts: new Set<string>(), fulls: new Set<string>(), legends: LEGENDS.map((q) => legendPlayer(q)) };
    const rng = createRng(hashSeed('sobres de oro')); let n = 0, hit = 0; const N = 1500, great = new Map<string, number>();
    for (let i = 0; i < N; i++) { let k = 0; const l = cards(rng, 'oro', () => `s${++k}`, w).cards.filter((p) => p.leg); n += l.length; hit += Number(l.length > 0); for (const p of l) { great.set(claveOf(p), (great.get(claveOf(p)) ?? 0) + 1); assert.equal(cardTier(p, 50, 'rugby').id, 'leyenda'); } }
    assert.ok(Math.abs(n / (N * 5) - LEGEND_RATE / 10000) < 0.002, `${n}`); assert.ok(Math.abs(N / hit - LEGEND_EVERY) < 20, `${N / hit}`); assert.ok(great.size > 5);
    for (const pack of ['bronce', 'plata'] as const) for (let i = 0; i < 100; i++) assert.ok(cards(rng, pack, () => 'z', w).cards.every((p) => !p.leg));
});
