/* La figura del club: elegir, los tres objetivos, la carta y lo que cambia en el equipo. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRng, hashSeed } from '../../career/engine/random.ts';
import { CLUBS, locally, nameOf, ovr, POSITIONS, starPlayer, STARTERS, type Gender, type Player, type Sport } from '../data/model.ts';
import { LOCAL_TOP } from '../data/scale.ts';
import { TOP_100 } from '../data/top.ts';
import { squadOf } from '../data/squads.ts';
import { sound } from '../season/backup.ts';
import { advance, amateurs, autoLineup, copy, letGo, levelOf, ME, newCareer, nextMatch, nextSeason, rivalLevel, roof, sellBlock, shownIn, simulateMine, swap, wages, type Career, type Played } from '../season/club.ts';
import { FIG_GAMES, FIG_WINS, figuraBlock, figuraCard, figuraDone, figuraGain, figuraGoals, figuraGoalsOf, figuraLabel, figuraOf, figuraPicks, figuraReady, giveFigura, pickFigura, soundFig, stepFigura } from '../season/figura.ts';
import { quick, winnerOf } from '../season/league.ts';
import { cardTier } from '../season/packs.ts';
import type { Region } from '../data/regions.ts';

const born = (sport: Sport, gender: Gender = 'm', region?: Region, seed = 7) => newCareer({ sport, gender, seed, ...(region ? { region } : {}), club: { id: ME, name: 'Prueba', short: 'PRU', kit: { a: '#112233', b: '#ffffff', shorts: '#112233', pattern: 'liso' }, level: 50, gender, group: 'propio' } });
/** Un partido a mano ganado `my`-`his`. */
const game = (c: Career, ids: string[], goals: Record<string, number> = {}, more: Partial<Played> = {}, [hs, as, ht, at] = [21, 5, 3, 1]): Played => ({ result: { h: ME, a: 'x', hs, as, ht, at }, ids, goals, difficulty: 'normal', ...more });
/** `c` con uno de valoración `v`, de las que se ven, en el lugar de otro de su puesto. */
function withOne(prev: Career, v: number, pos = prev.squad[0].pos, extra: Partial<Player> = {}): { c: Career; p: Player } {
    const c = copy(prev), i = c.squad.findIndex((q) => q.pos === pos), base = starPlayer(c.squad[i].id, pos, { first: 'Zz', last: 'Prueba', ovr: v, age: 27 } as never, 'ARG');
    c.squad[i] = { ...(amateurs(c) ? locally(base, LOCAL_TOP) : base), ...extra }; return { c, p: c.squad[i] };
}

test('sube justo lo prometido en cada valoración, puesto y escala', () => {
    for (const [base, cap] of [[born('rugby'), 86], [born('rugby', 'm', 'eu'), 86], [born('hockey', 'f'), 97]] as const) {
        const see = shownIn(base); let seen = 0;
        for (const pos of POSITIONS[base.sport]) for (let v = 20; v <= 97; v++) {
            const { c, p } = withOne(base, v, pos), was = see(ovr(p)); if (was !== v) continue; seen++;
            const want = Math.max(0, Math.min(v <= 75 ? 3 : v <= 83 ? 2 : 1, cap - v)), next = figuraCard(c, p), id = `${base.sport} ${base.region} ${pos} ${v}`;
            assert.equal(figuraGain(c, p), want, id); assert.equal(see(ovr(next)), v + want, id); assert.equal(next.esp, 'figura');
            assert.ok(next.pot >= ovr(next) && see(next.pot) >= see(p.pot), id); assert.equal(see(next.pot), Math.max(see(p.pot), Math.min(see(p.pot) + want, cap)), id);
            assert.ok(Object.values(next.sk).every((q) => Number.isInteger(q) && q <= roof(c)), id); assert.ok(Object.entries(next.sk).every(([k, q]) => q >= p.sk[k as 'vel']), id);
        }
        assert.ok(seen >= POSITIONS[base.sport].length * 70, `${base.sport} ${seen}`);
    }
});

test('los del top 100 llegan a 97 y nadie los pasa', () => {
    const t = TOP_100.find((q) => q.ovr === 96)!, club = CLUBS.rugby.find((q) => q.id.startsWith('club-') && Object.values(squadOf(q.id) ?? {}).some((l) => l?.some((p) => p.last === t.last && p.first === t.first)))!;
    for (const region of ['ar', 'eu'] as const) for (const [v, up] of [[87, 1], [96, 1], [97, 0]]) {
        const { c, p } = withOne(born('rugby', 'm', region), v, t.pos, { first: t.first, last: t.last, club: club.id });
        assert.equal(figuraGain(c, p), up); assert.equal(shownIn(c)(ovr(figuraCard(c, p))), v + up);
        // Con otro nombre puesto a mano sigue siendo él.
        assert.equal(figuraGain(c, { ...p, first: 'A', last: 'B', aka: [t.first, t.last] }), up);
    }
});

test('los objetivos van con el puesto: solo los que anotan dependen de anotar', () => {
    for (const s of ['rugby', 'hockey'] as const) for (const pos of POSITIONS[s]) {
        const g = figuraGoals(s, pos); assert.equal(g.length, 3); assert.equal(g[0].n, FIG_GAMES); assert.equal(g[1].n, FIG_WINS);
        assert.equal(/^Hacer/.test(g[2].text), ['WI', 'CE', 'FB', 'DL'].includes(pos), pos); assert.match(g[2].text, s === 'rugby' ? /tries/ : /goles/);
    }
});

test('cuentan solo los partidos a mano, con el elegido en la cancha', () => {
    const base = born('rugby'), wing = base.squad.find((p) => p.pos === 'WI')!, c = pickFigura(base, wing.id), a = () => c.fig!.a;
    assert.equal(base.fig, undefined); assert.equal(figuraOf(c)?.id, wing.id); assert.equal(pickFigura(c, wing.id), c);
    stepFigura(c, game(c, [wing.id], { [wing.id]: 1 }, { difficulty: undefined }), true); assert.deepEqual(a(), [0, 0, 0]);
    stepFigura(c, game(c, [wing.id], {}, { forfeit: true }), false); assert.deepEqual(a(), [0, 0, 0]);
    stepFigura(c, game(c, [c.squad[0].id], { [c.squad[0].id]: 2 }), true); assert.deepEqual(a(), [0, 0, 0]);
    stepFigura(c, game(c, [wing.id], { [wing.id]: 2 }), true); assert.deepEqual(a(), [1, 1, 2]);
    stepFigura(c, game(c, [wing.id]), false); assert.deepEqual(a(), [2, 1, 2]);
    // Entró desde el banco: suma el partido, no la victoria de titular.
    const i = c.squad.findIndex((p) => p.id === wing.id); [c.squad[i], c.squad[20]] = [c.squad[20], c.squad[i]];
    stepFigura(c, game(c, [wing.id]), true); assert.deepEqual(a(), [3, 1, 2]);
    // Un pilar cumple por lo que hace el rival, de local y de visitante.
    const d = pickFigura(base, base.squad[0].id); stepFigura(d, game(d, [d.squad[0].id]), true); stepFigura(d, game(d, [d.squad[0].id], {}, {}, [21, 30, 3, 4]), false); assert.deepEqual(d.fig!.a, [2, 1, 1]);
    const q = game(d, [d.squad[0].id]); q.result = { h: 'x', a: ME, hs: 5, as: 21, ht: 1, at: 3 }; stepFigura(d, q, true); assert.deepEqual(d.fig!.a, [3, 2, 2]);
    // Fuera de Mi Club no existe.
    const real = { ...base, ut: null }; assert.equal(figuraLabel(real), null); assert.equal(pickFigura(real, wing.id), real); stepFigura(real, game(real, [wing.id]), true); assert.equal(real.fig, undefined);
});

/** Juega la temporada como a mano: el mejor equipo de cada fecha, con el elegido de titular, y los resultados de la simulación. */
function season(c: Career): Career {
    const S = STARTERS[c.sport];
    for (let n = 0; !c.closed && n < 200; n++) {
        if (!nextMatch(c)) { const q = advance(c, null); if (q === c) break; c = q; continue; }
        c = autoLineup(c); const i = c.squad.findIndex((p) => p.id === c.fig?.id), j = c.squad.findIndex((p, k) => k < S && p.pos === c.squad[i]?.pos); if (i >= S && j >= 0) c = swap(c, j, i);
        const { played, rng } = simulateMine(c); c = advance({ ...c, rng }, { ...played, difficulty: 'normal' });
    }
    assert.ok(c.closed); return c;
}
test('se cumple jugando una temporada, en todos los puestos', () => {
    const N = 5;
    for (const [sport, gender] of [['rugby', 'm'], ['hockey', 'f']] as const) for (const pos of POSITIONS[sport]) {
        let ok = 0; for (let seed = 1; seed <= N; seed++) { const b = born(sport, gender, undefined, seed); ok += Number(figuraReady(season(pickFigura(b, b.squad.slice(0, STARTERS[sport]).find((p) => p.pos === pos)!.id)))); }
        assert.ok(ok >= 3, `${sport} ${pos}: ${ok} de ${N}`);
    }
});

test('dar la carta: una por temporada, una sola vez por jugador, y no se vende', () => {
    const base = born('rugby'), a = base.squad[0], b = base.squad[1], done = pickFigura(base, a.id); done.fig!.a = [6, 4, 3];
    assert.ok(figuraReady(done)); assert.equal(figuraBlock(done, b.id), 'Primero dale su carta'); assert.equal(giveFigura(base), base); assert.ok(figuraLabel(done)!.hot);
    const c = giveFigura(done), p = c.squad[0], see = shownIn(c);
    assert.equal(done.squad[0].esp, undefined); assert.equal(p.id, a.id); assert.equal(see(ovr(p)), see(ovr(a)) + 3); assert.equal(p.pj, a.pj); assert.ok(figuraDone(c)); assert.equal(giveFigura(c), c); assert.ok(c.news[0].includes(nameOf(p)));
    assert.equal(cardTier(p, see(ovr(p)), 'rugby').id, 'figura'); assert.ok(sellBlock({ ...c, squad: [...c.squad.slice(1), p] }, p.id)); assert.equal(pickFigura(c, b.id), c); assert.deepEqual(figuraPicks(c), []);
    assert.equal(giveFigura({ ...done, bid: { pid: a.id, club: 'x', pay: 10 } }).bid, null);
    const next = nextSeason(season(c)); if (next.squad.some((q) => q.id === p.id)) assert.equal(figuraBlock(next, p.id), 'Ya tiene una carta especial');
    assert.ok(!figuraDone(next) && figuraPicks(next).length > 5); assert.ok(sound(c) && soundFig(c.fig)); assert.ok(!soundFig({ n: 'x' }) && !soundFig(null) && soundFig(undefined));
});

test('si no llega, el avance queda para el mismo; el que cumplió no pierde la carta', () => {
    const base = born('rugby'), [a, b] = base.squad, c = pickFigura(base, a.id); c.fig!.a = [5, 2, 1];
    const next: Career = { ...copy(c), season: c.season + 1 };
    assert.equal(figuraOf(next), null); assert.equal(figuraGoalsOf(next, a)[0].at, 5); assert.deepEqual(pickFigura(next, a.id).fig, { n: next.season, id: a.id, a: [5, 2, 1] }); assert.deepEqual(pickFigura(next, b.id).fig!.a, [0, 0, 0]);
    stepFigura(next, game(next, [a.id]), true); assert.deepEqual(next.fig!.a, [5, 2, 1]);
    // Cumplió en la última fecha: la cobra al año siguiente y además puede elegir la de ese año.
    const late: Career = { ...copy(c), season: c.season + 1 }; late.fig!.a = [6, 4, 3]; const got = giveFigura(late); assert.equal(got.squad[0].esp, 'figura'); assert.equal(figuraBlock(got, b.id), null);
});

test('si el elegido se va, el lugar queda libre', () => {
    const base = born('rugby'), S = STARTERS.rugby, out = base.squad.slice(S).find((p) => letGo(base, p.id) !== base) ?? null;
    const c = pickFigura(base, (out ?? base.squad[S]).id), gone = out ? letGo(c, out.id) : { ...copy(c), squad: c.squad.filter((p) => p.id !== c.fig!.id) };
    assert.equal(figuraOf(gone), null); assert.ok(!figuraReady(gone)); assert.equal(giveFigura(gone), gone); const again = pickFigura(gone, gone.squad[0].id); assert.equal(figuraOf(again)?.id, gone.squad[0].id);
    const g = copy(gone); stepFigura(g, game(g, [g.squad[0].id]), true); assert.deepEqual(g.fig, gone.fig);
});

test('cuánto cambia el equipo: poco, y sin fundirlo', () => {
    const rows: string[] = [];
    for (const [sport, gender, region] of [['rugby', 'm', 'ar'], ['rugby', 'm', 'eu'], ['hockey', 'f', 'ar']] as const) {
        const c = born(sport, gender, region), p = c.squad.slice(0, STARTERS[sport]).sort((x, y) => ovr(y) - ovr(x) || x.id.localeCompare(y.id))[0], after = copy(c); after.squad = after.squad.map((q) => (q.id === p.id ? figuraCard(c, q) : q));
        const was = levelOf(c, ME), now = levelOf(after, ME), riv = rivalLevel(c), win = (lv: number) => { const rng = createRng(hashSeed('figura')); let n = 0; for (let i = 0; i < 20000; i++) if (winnerOf(quick(sport, ME, 'x', lv, riv, rng, true)) === ME) n++; return n / 200; };
        const w0 = win(was), w1 = win(now); rows.push(`${sport} ${region}: ${was.toFixed(2)} -> ${now.toFixed(2)}, gana ${w0.toFixed(1)}% -> ${w1.toFixed(1)}%, sueldos ${wages(c)} -> ${wages(after)}`);
        assert.ok(now > was && now - was < 0.5); assert.ok(w1 - w0 < 3); assert.equal(wages(c), 0, 'en Mi Club no hay sueldos'); assert.equal(wages(after), 0);
    }
    console.log(rows.join('\n'));
});

test('simular lo que falta no cuenta para la figura', () => {
    const { c, p } = withOne(born('rugby'), 60), d = pickFigura(c, p.id); stepFigura(d, game(d, [p.id], {}, { cut: true }), true); assert.deepEqual(d.fig!.a, [0, 0, 0]);
    stepFigura(d, game(d, [p.id]), true); assert.equal(d.fig!.a![0], 1);
});
