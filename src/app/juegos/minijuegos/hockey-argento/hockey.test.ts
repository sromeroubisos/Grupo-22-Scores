import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { roundRobin, seedBracket, standings } from './comp.ts';
import { HockeyMatch, type DuelKind, type MatchConfig, type Player, type Side } from './engine.ts';
import { kitOfClub } from './colores.ts';
import { seeded } from './random.ts';
import { createCup, createSeason, isRunState, myGame, nextSeason, playRound, type RunState } from './season.ts';
import { CLUBS, LEAGUES, NATIONS, teamOf } from './teams.ts';

const cfg = (seed: number, extra: Partial<MatchConfig> = {}): MatchConfig => ({
    home: teamOf('d-met-geba'), away: teamOf('d-met-club-italiano'), difficulty: 'normal', minutes: 2, knockout: false, seed, auto: true, ...extra,
});
const run = (c: MatchConfig) => {
    const m = new HockeyMatch(c);
    m.simulateRest();
    return m;
};

describe('equipos', () => {
    it('no repite ids y cada liga apunta a otra que existe', () => {
        const ids = [...CLUBS, ...NATIONS].map((t) => t.id);
        assert.equal(new Set(ids).size, ids.length);
        for (const l of LEAGUES) {
            if (l.up) assert.equal(LEAGUES.find((x) => x.id === l.up)?.down, l.id);
            if (l.down) assert.equal(LEAGUES.find((x) => x.id === l.down)?.up, l.id);
        }
    });
    it('los colores son hexadecimales de seis dígitos', () => {
        for (const t of [...CLUBS, ...NATIONS]) for (const c of [t.kit.shirt, t.kit.shirt2, t.kit.shorts]) assert.match(c, /^#[0-9a-f]{6}$/);
    });
});

describe('camisetas', () => {
    const kit = (name: string, region?: string) => CLUBS.find((t) => t.name === name && (!region || LEAGUES.some((l) => l.region === region && l.clubs.includes(t.id))))?.kit;
    it('el club viste igual en todas sus ligas y el segundo equipo, como el primero', () => {
        assert.deepEqual(kit('Tucumán Rugby B'), kit('Tucumán Rugby'));
        for (const l of LEAGUES) for (const id of l.clubs) assert.deepEqual(teamOf(id).kit, kitOfClub(teamOf(id).name, l.region));
    });
    it('el que se llama por un color lleva ese color', () => {
        assert.equal(kit('Tarcos Blanco')?.shirt, '#f4f4f4');
        assert.equal(kit('Cauquén Negro')?.shirt, '#1c1c20');
        assert.notEqual(kit('Remo de Azul')?.shirt2, undefined);
    });
    it('Urú Curé va de azul y no lleva rojo', () => {
        assert.deepEqual([kit('Urú Curé')?.shirt, kit('Urú Curé')?.pattern], ['#1b2848', 'cuartos']);
        assert.equal(Object.values(kit('Urú Curé') ?? {}).includes('#c8102e'), false);
    });
    it('dos clubes con el mismo nombre no comparten camiseta', () => {
        assert.notDeepEqual(kit('San Martín Rojo', 'Tucumán'), kit('San Martín', 'Buenos Aires'));
    });
    it('todos los colores y dibujos existen', () => {
        for (const t of CLUBS) {
            assert.ok([t.kit.shirt, t.kit.shirt2, t.kit.shorts, t.kit.socks].every(Boolean), t.name);
            assert.notEqual(t.kit.shirt, t.kit.shirt2, t.name);
            assert.ok(['liso', 'aros', 'banda', 'bastones', 'cuartos'].includes(t.kit.pattern), t.name);
        }
    });
});

describe('competencias', () => {
    it('en una rueda cada par se cruza una vez', () => {
        const ids = ['a', 'b', 'c', 'd', 'e'];
        const games = roundRobin(ids, 1, seeded(1)).flat();
        assert.equal(games.length, 10);
        assert.equal(new Set(games.map((g) => [g.h, g.a].sort().join('-'))).size, 10);
    });
    it('el 1 y el 2 recién se cruzan en la final', () => {
        const g = seedBracket(['1', '2', '3', '4', '5', '6', '7', '8']);
        assert.equal(g[0].h, '1');
        assert.equal(g.slice(0, 2).some((x) => x.h === '2'), false);
    });
    it('la tabla suma tres y uno', () => {
        const t = standings(['a', 'b'], [{ h: 'a', a: 'b', s: [2, 1] }, { h: 'b', a: 'a', s: [0, 0] }]);
        assert.deepEqual(t.map((r) => [r.id, r.pts]), [['a', 4], ['b', 1]]);
    });
});

const toEnd = (start: RunState) => {
    let s = start;
    for (let i = 0; i < 80 && s.stage !== 'fin'; i++) s = playRound(s, null);
    return s;
};

describe('temporada', () => {
    it('todas las ligas se juegan enteras varios años sin perder clubes', () => {
        for (const l of LEAGUES) {
            let s = createSeason(l.clubs[0], 'normal', 4, 7);
            const total = Object.values(s.members).flat().length;
            for (let y = 0; y < 4; y++) {
                s = toEnd(s);
                assert.equal(s.stage, 'fin');
                s = nextSeason(s);
                const now = Object.values(s.members).flat();
                assert.equal(now.length, total);
                assert.equal(new Set(now).size, total);
            }
            assert.equal(s.history.length, 4);
            assert.ok(isRunState(JSON.parse(JSON.stringify(s))));
        }
    });
    it('misma semilla, misma temporada', () => {
        assert.deepEqual(toEnd(createSeason('d-tuc-huirapuca', 'normal', 4, 3)), toEnd(createSeason('d-tuc-huirapuca', 'normal', 4, 3)));
    });
    it('el resultado propio queda del lado que corresponde', () => {
        const s = createSeason('c-met-mitre', 'normal', 4, 5);
        const g = myGame(s);
        if (!g) throw new Error('sin partido');
        const next = playRound(s, { us: 5, them: 1, ourScorers: [5, 5, 6, 4, 3], theirScorers: [6] });
        const done = next.rounds[0].find((x) => x.h === s.me || x.a === s.me);
        assert.deepEqual(done?.s, g.h === s.me ? [5, 1] : [1, 5]);
        assert.equal(next.scorers['c-met-mitre#5'], 2);
    });
    it('Mundial y Pro League terminan con campeón', () => {
        for (const cup of ['mundial', 'proleague'] as const) assert.equal(toEnd(createCup(cup, 'nd-uru', 'normal', 4, 9)).stage, 'fin');
    });
    it('un guardado de otro esquema no se abre', () => {
        assert.equal(isRunState({ ...createSeason('d-met-geba', 'normal', 4, 1), schema: 0 }), false);
    });
});

describe('partido', () => {
    it('misma semilla, mismo partido', () => {
        const a = run(cfg(11));
        const b = run(cfg(11));
        assert.deepEqual(a.score, b.score);
        assert.deepEqual(a.log, b.log);
    });
    it('termina siempre, con números de hockey: goles contados, cortos y quites', () => {
        let goals = 0;
        let corners = 0;
        let tackles = 0;
        for (let i = 0; i < 24; i++) {
            const m = run(cfg(100 + i, { minutes: 4, ratings: [72, 72] }));
            assert.equal(m.phase, 'end');
            assert.equal(m.log.length, m.score[0] + m.score[1]);
            goals += m.log.length;
            corners += m.stats.corners[0] + m.stats.corners[1];
            tackles += m.stats.tackles[0] + m.stats.tackles[1];
        }
        assert.ok(goals / 24 > 2.8 && goals / 24 < 5.5, `goles ${goals / 24}`);
        assert.ok(corners / 24 > 1.8 && corners / 24 < 4.2, `cortos ${corners / 24}`);
        assert.ok(tackles / 24 > 8, `quites ${tackles / 24}`);
    });
    it('el más fuerte gana más', () => {
        let w = 0;
        let l = 0;
        for (let i = 0; i < 20; i++) {
            const m = run(cfg(500 + i, { minutes: 4, ratings: [88, 58] }));
            if (m.score[0] > m.score[1]) w++;
            else if (m.score[0] < m.score[1]) l++;
        }
        assert.ok(w > l * 2);
    });
    it('un cruce de eliminación nunca queda empatado', () => {
        for (let i = 0; i < 24; i++) {
            const m = run(cfg(900 + i, { knockout: true }));
            if (m.score[0] === m.score[1]) assert.notEqual(m.pens?.[0], m.pens?.[1]);
        }
    });
});

/** Las tripas del motor, para armar una situación sin jugar hasta que aparezca. */
interface Guts {
    startDuel(kind: DuelKind, side: Side): void;
    afterDuel(): void;
    foul(by: Player, on: Player, behind?: boolean): void;
    foot(p: Player): void;
    give(p: Player): void;
    release(p: Player, vx: number, vy: number, vz: number): void;
    deflect(p: Player, keep: number): void;
}
const guts = (m: HockeyMatch) => m as unknown as Guts;
const live = (seed = 1, extra: Partial<MatchConfig> = {}) => {
    const m = new HockeyMatch(cfg(seed, { minutes: 4, auto: false, ...extra }));
    while (m.phase !== 'play') m.update(1 / 60);
    return m;
};
const put = (p: Player, x: number, y: number) => {
    p.x = x;
    p.y = y;
    p.vx = p.vy = 0;
};
const until = (m: HockeyMatch, done: () => boolean, max = 1200) => {
    for (let i = 0; i < max && !done(); i++) m.update(1 / 60);
    assert.ok(done(), 'no llegó');
};

describe('definición por penales', () => {
    const shootout = (kicks: string) => {
        const m = live(1, { knockout: true });
        m.pens = [0, 0];
        let n = 0;
        guts(m).startDuel('definicion', 0);
        for (const k of kicks) {
            assert.notEqual(m.phase, 'end', `se cortó antes, en el ${n}`);
            if (!m.duel) throw new Error('sin penal');
            assert.equal(m.duel.side, n % 2);
            m.duel.result = k === 'x' ? 'gol' : 'atajada';
            guts(m).afterDuel();
            n++;
        }
        return m;
    };
    it('corta apenas está decidida', () => {
        assert.equal(shootout('x-x-x-').phase, 'end'); // 3 a 0 con dos por patear
        assert.equal(shootout('x-x--').phase, 'duel'); // 2 a 0 y a la rival le quedan tres
        assert.equal(shootout('xxxx-xx-x').phase, 'duel'); // 4 a 3 y le queda el quinto
        assert.equal(shootout('xxxx-xxx-').phase, 'end'); // 3 a 4 y ya pateó los cinco
    });
    it('empatada a los cinco, sigue de a uno por lado', () => {
        assert.equal(shootout('xxxxxxxxxx').phase, 'duel');
        assert.equal(shootout('xxxxxxxxxxx').phase, 'duel');
        const m = shootout('xxxxxxxxxxx-');
        assert.equal(m.phase, 'end');
        assert.deepEqual(m.pens, [6, 5]);
        assert.equal(m.penLog[1].length, 6);
    });
});

describe('reglas', () => {
    it('falta o pie de la defensa en el área es corto o penal; lejos, tiro libre', () => {
        const near = live();
        put(near.players[5], 80, 20);
        guts(near).foul(near.players[8], near.players[5]);
        assert.equal(near.duel?.kind, 'corto');
        const far = live();
        put(far.players[5], 50, 20);
        guts(far).foul(far.players[8], far.players[5]);
        assert.equal(far.duel, null);
        assert.equal(far.ball.holder?.side, 0);
        const foot = live();
        foot.ball.holder = null;
        foot.ball.x = 8;
        foot.ball.y = 25;
        guts(foot).foot(foot.players[1]);
        assert.deepEqual([foot.duel?.kind, foot.duel?.side], ['corto', 1]);
    });
    it('el tiro libre pegado al área se juega de afuera, con las rivales a cinco metros', () => {
        const m = live();
        put(m.players[5], 70, 27);
        guts(m).foul(m.players[8], m.players[5]);
        assert.ok(!m.inCircle(0, m.ball.x, m.ball.y));
        for (const p of m.players) if (p.side === 1 && p.i > 0) assert.ok(Math.hypot(p.x - m.ball.x, p.y - m.ball.y) >= 4.5);
    });
    it('a la tercera falta es verde, y la que sigue amarilla, que dura más', () => {
        const m = live();
        const by = m.players[8];
        for (let i = 0; i < 3; i++) guts(m).foul(by, m.players[3]);
        const green = by.off;
        assert.ok(green > 0);
        by.off = 0;
        for (let i = 0; i < 2; i++) guts(m).foul(by, m.players[3]);
        assert.ok(by.off > green);
    });
    const strike = (x: number, touched: boolean) => {
        const m = live();
        for (const p of m.players) put(p, 25 + p.i * 2, p.side === 0 ? 3 : 52);
        const p = m.players[5];
        put(p, x, 27.5);
        m.ball.x = x;
        m.ball.y = 27.5;
        guts(m).release(p, 30, 0, 0);
        if (touched) {
            guts(m).deflect(m.players[8], 0.3);
            m.ball.x += 3; // la roza unos metros más allá
            m.ball.vx = 30;
            m.ball.vy = 0;
        }
        until(m, () => m.phase !== 'play');
        return m;
    };
    it('de afuera del área no vale; de adentro sí, aunque la roce una defensora', () => {
        assert.deepEqual(strike(70, false).score, [0, 0]);
        assert.deepEqual(strike(80, false).score, [1, 0]);
        const m = strike(80, true);
        assert.deepEqual(m.score, [1, 0]);
        assert.equal(m.log[0].slot, 5);
    });
    it('el corto del cierre se juega y después termina el cuarto', () => {
        const m = live();
        m.clock = 0.01;
        guts(m).startDuel('corto', 0);
        until(m, () => m.duel?.stage === 'aimX');
        if (m.duel) m.duel.left = 0.01;
        until(m, () => !m.duel);
        assert.equal(m.phase, 'break');
    });
});

describe('controles', () => {
    const toMate = () => {
        const m = live();
        for (const p of m.players) if (p.side === 1 && p.i > 0) put(p, 10, 4 + p.i);
        put(m.players[3], 66, 27.5);
        put(m.players[5], 80, 27.5);
        for (const i of [1, 2, 4, 6]) put(m.players[i], 30, 6 + i * 6);
        m.ball.x = 66;
        m.ball.y = 27.5;
        guts(m).give(m.players[3]);
        m.setMove(1, 0);
        m.pass();
        assert.equal(m.ctrl, m.players[5]);
        return m;
    };
    it('el pase llega aunque sigas con la palanca apretada, y el control va con la bocha', () => {
        const m = toMate();
        until(m, () => m.ball.holder !== null, 200);
        assert.equal(m.ball.holder, m.players[5]);
    });
    it('el tiro cargado mientras llega el pase sale de primera', () => {
        const m = toMate();
        m.shootDown();
        m.shootUp();
        assert.equal(m.hud().first, true);
        until(m, () => m.stats.shots[0] === 1, 200);
        assert.equal(m.ball.last, m.players[5]);
    });
    it('mantener el pase levanta la bocha que acaba de salir', () => {
        const m = toMate();
        put(m.players[4], 86, 40);
        put(m.players[6], 88, 20);
        for (let i = 0; i < 6; i++) m.update(1 / 60);
        m.loft();
        m.update(1 / 60);
        assert.ok(m.ball.z > 0);
        assert.equal(m.ball.last, m.players[3]);
    });
    it('apretar regate seguido encadena regates, y cada uno protege menos', () => {
        const m = live();
        for (const p of m.players) if (p.side === 1 && p.i > 0) put(p, 10, 4 + p.i);
        const p = m.players[3];
        put(p, 50, 27.5);
        guts(m).give(p);
        const seen = new Set<number>();
        let idle = 0;
        for (let i = 0; i < 60; i++) {
            if (i % 8 === 0) m.skill();
            m.update(1 / 60);
            if (p.dodge > 0) seen.add(p.spent);
            else idle++;
        }
        assert.ok(seen.size >= 3, `regates ${seen.size}`);
        assert.ok(idle <= 4, `cuadros sin responder ${idle}`);
    });
    it('el quite apretado de más no se pierde: sale apenas se puede', () => {
        const m = live();
        guts(m).give(m.players[12]);
        put(m.players[12], 60, 27.5);
        put(m.ctrl, 40, 10);
        m.shootDown();
        assert.ok(m.ctrl.tackle > 0);
        for (let i = 0; i < 12; i++) m.update(1 / 60);
        const left = m.ctrl.tackle;
        m.shootDown();
        for (let i = 0; i < 9; i++) m.update(1 / 60);
        assert.ok(m.ctrl.tackle > left);
    });
    it('en defensa la jugadora no cambia más de una vez cada medio segundo', () => {
        const m = live(4);
        let last = m.ctrl;
        let at = -9;
        for (let i = 0; i < 60 * 60; i++) {
            m.update(1 / 60);
            if (m.phase !== 'play' || (m.ball.holder ?? m.ball.target)?.side === 0) {
                last = m.ctrl;
                at = -9;
                continue;
            }
            if (m.ctrl === last) continue;
            assert.ok(m.time - at > 0.5);
            at = m.time;
            last = m.ctrl;
        }
    });
    it('en el corto conviene tirarle a contrapierna a la arquera', () => {
        const rate = (against: boolean) => {
            let g = 0;
            for (let i = 0; i < 120; i++) {
                const m = live(i, { ratings: [72, 72] });
                guts(m).startDuel('corto', 0);
                until(m, () => m.duel?.stage === 'aimX');
                const d = m.duel;
                if (!d) throw new Error('sin corto');
                for (let k = 0; k < 190 && Math.abs(d.x - 0.75 * (against ? -1 : 1) * (Math.sign(d.kx) || 1)) > 0.07; k++) m.update(1 / 60);
                m.pass();
                for (let k = 0; k < 190 && Math.abs(d.z - 0.45) > 0.06; k++) m.update(1 / 60);
                m.pass();
                until(m, () => d.result !== null);
                if (d.result === 'gol') g++;
            }
            return g / 120;
        };
        const [good, bad] = [rate(true), rate(false)];
        assert.ok(good > bad + 0.12, `${good} contra ${bad}`);
        assert.ok(good < 0.75);
    });
});
