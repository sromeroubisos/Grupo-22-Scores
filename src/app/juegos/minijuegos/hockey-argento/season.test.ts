import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { simScore, winnerOf } from './comp.ts';
import { seeded } from './random.ts';
import {
    answerCall, applyWeek, baseLevel, createCup, createSeason, firstKnockout, forfeit, goalMet, isClasico, isRunState, levelOf, matchSeed, myGame, myPos, myTeam, nextEdition, nextSeason, openMatch,
    playRound, seasonOffers, setPlan, skipAhead, squadNames, tableOf, TRAIN_MAX, trainBonus, type MyResult, type RunState,
} from './season.ts';
import { FACETS, LEAGUES, NATIONS, leagueById, skillsFor, teamOf, trainedTeam } from './teams.ts';
import { LOCAL } from './ligas.ts';
import { hasNames, poolOf } from './nombres.ts';

const win: MyResult = { us: 4, them: 0, ourScorers: [5, 5, 6, 6], theirScorers: [] };
const lose: MyResult = { us: 0, them: 4, ourScorers: [], theirScorers: [6, 6, 6, 6] };
/** Juega la temporada entera con el mismo resultado en todos los partidos propios. */
const season = (start: RunState, res: MyResult | null, until: RunState['stage'] = 'fin') => {
    let s = start;
    for (let i = 0; i < 90 && s.stage !== until && s.stage !== 'fin'; i++) s = playRound(answerCall(s, false), myGame(s) ? res : null);
    return s;
};
const at = (id: string, seed = 7) => createSeason(id, 'normal', 4, seed);

describe('la semana', () => {
    it('entrenar suma y cansa; descansar recupera', () => {
        const s = { ...at('d-lit-newell-s'), energy: 50 };
        const t = applyWeek(setPlan(s, 'marca'));
        assert.equal(t.train.marca, 1);
        assert.ok(t.energy < 50);
        assert.ok(applyWeek(setPlan(s, 'descanso')).energy > 50);
    });
    it('se aplica una sola vez por partido y no se cambia después de salir a jugar', () => {
        const s = openMatch(setPlan(at('d-lit-newell-s'), 'fisico'));
        assert.deepEqual(openMatch(setPlan(s, 'marca')).train, s.train);
        assert.equal(playRound(s, win).train.fisico, 1);
    });
    it('cansados se rinde menos, y el entrenamiento tiene techo', () => {
        const s = at('d-lit-newell-s');
        assert.ok(baseLevel({ ...s, energy: 20 }) < baseLevel(s));
        const full = { ...s, plan: 'marca' as const, train: { ...s.train, marca: TRAIN_MAX } };
        assert.equal(applyWeek(full).train.marca, TRAIN_MAX);
    });
    it('lo entrenado llega al motor y vale lo mismo que en la simulación', () => {
        const t = teamOf('d-met-geba');
        const train = { fisico: 5, tecnica: 5, definicion: 5, marca: 5 };
        const avg = (id: string, r: number) => skillsFor(id, r).flatMap((x) => Object.values(x)).reduce((a, b) => a + b, 0) / 28;
        const trained = avg(trainedTeam(t, train).id, 60);
        assert.ok(trained > avg(t.id, 60));
        assert.ok(Math.abs(trained - avg(t.id, 60 + trainBonus(train))) < 0.15);
    });
});

describe('irse o cortar un partido', () => {
    it('abandonar lo pierde 0 a 3 y avanza la fecha', () => {
        const s = openMatch(at('d-met-geba'));
        const n = forfeit(s);
        assert.equal(n.round, 1);
        assert.equal(n.records.gc, 3);
        assert.equal(n.records.p, 1);
        assert.equal(n.open, 0);
    });
    it('volver a empezarlo es el mismo partido, no otro sorteo', () => {
        const a = openMatch(at('d-met-geba'));
        const b = openMatch(a);
        assert.equal(matchSeed(a), matchSeed(b));
        assert.equal(b.open, 2);
    });
    it('en un cruce, irse te elimina', () => {
        const s = forfeit(season(at('d-met-geba'), win, 'playoff'));
        assert.ok(s.path.length === 1);
        assert.equal(myGame(s), null);
    });
});

describe('ascensos, descensos y Promoción', () => {
    it('ganar todo asciende y perder todo desciende', () => {
        const up = season(at('d-lit-newell-s'), win);
        assert.match(up.note, /^Ascenso/);
        assert.equal(nextSeason(up).leagueId, 'lit-a-d');
        const down = season(at('d-lit-newell-s'), lose);
        assert.match(down.note, /^Descenso/);
        assert.equal(nextSeason(down).leagueId, 'lit-c-d');
    });
    it('la Promoción que jugás decide tu categoría, y la nota dice la verdad', () => {
        let played = 0;
        for (const id of ['d-lit-newell-s', 'd-lit-somisa', 'd-tuc-lince', 'd-mdp-sporting']) for (let seed = 1; seed <= 60; seed++) {
            const s = season(at(id, seed), null);
            const n = nextSeason(s);
            const before = leagueById(s.leagueId ?? '')?.level ?? 0;
            const after = leagueById(n.leagueId ?? '')?.level ?? 0;
            assert.equal(after - before, s.note.startsWith('Ascenso') ? -1 : s.note.startsWith('Descenso') ? 1 : 0, `${id} ${seed}: ${s.note}`);
            if (s.promo) {
                played++;
                assert.ok([s.promo.up, s.promo.down].includes(id));
            }
        }
        assert.ok(played > 10);
    });
});

describe('dirigencia, receso y convocatoria', () => {
    it('cumplir el objetivo mejora los refuerzos', () => {
        const good = season(at('d-met-olivos'), win);
        const bad = season(at('d-met-olivos'), lose);
        assert.ok(goalMet(good) && !goalMet(bad));
        const most = (s: RunState) => Math.max(...seasonOffers(s).flatMap((o) => Object.values(o.add)));
        assert.ok(most(good) > most(bad));
    });
    it('la incorporación ocupa el puesto y juega', () => {
        const s = season(at('d-met-olivos'), win);
        const o = seasonOffers(s).find((x) => x.slot !== null);
        assert.ok(o && o.slot !== null);
        const n = nextSeason(s, o.id);
        assert.equal(squadNames(n)[o.slot], o.name);
        assert.equal(myTeam(n).names[o.slot], o.name);
        assert.ok(isRunState(JSON.parse(JSON.stringify(n))));
    });
    it('cederla baja el nivel dos partidos y después vuelve mejor', () => {
        let s = at('d-met-geba');
        while (s.stage === 'liga' && s.call?.state !== 'pendiente') s = playRound(s, win);
        assert.equal(s.call?.state, 'pendiente');
        const slot = s.call?.slot ?? 0;
        const out = answerCall(s, true);
        assert.ok(levelOf(out, out.me) < levelOf(s, s.me));
        assert.notEqual(myTeam(out).names[slot], squadNames(out)[slot]);
        const back = playRound(playRound(out, win), win);
        assert.equal(back.call?.state, 'cerrada');
        assert.equal(back.train.tecnica, out.train.tecnica + 2);
        assert.ok(answerCall(s, false).energy < s.energy);
    });
    it('cada liga tiene un clásico y se cuenta en los récords', () => {
        for (const l of LEAGUES) for (const c of l.clubs) assert.ok(at(c).rival && at(c).rival !== c);
        let s = at('d-cba-tala');
        for (let i = 0; i < 40 && s.stage === 'liga'; i++) {
            const g = myGame(s);
            const before = s.records.clasico[0];
            const n = playRound(s, win);
            assert.equal(n.records.clasico[0] - before, g && isClasico(s, g) ? 1 : 0);
            s = n;
        }
        assert.equal(s.records.streak, s.records.pj);
    });
});

describe('selecciones', () => {
    it('el anticipo del cuadro es el cuadro', () => {
        let s = createCup('mundial', 'nc-arg', 'normal', 4, 3);
        while (s.round < s.rounds.length - 1) s = playRound(s, null);
        s = playRound(s, null);
        assert.deepEqual(s.ko[0].map((g) => [g.h, g.a]), firstKnockout(s).map((g) => [g.h, g.a]));
    });
    it('otra edición conserva la historia', () => {
        const s = season(createCup('mundial', 'nd-arg', 'normal', 4, 3), win);
        assert.equal(s.titles.length, 1);
        const n = nextEdition(s);
        assert.equal(n.year, s.year + 4);
        assert.equal(n.history.length, 1);
        assert.equal(n.records.pj, 6);
    });
});

describe('equilibrio', () => {
    it('entre tres y cinco goles por partido parejo', () => {
        const r = seeded(4);
        let goals = 0;
        for (let i = 0; i < 4000; i++) goals += simScore(70, 66, r).reduce((a, b) => a + b, 0);
        assert.ok(goals / 4000 > 3 && goals / 4000 < 5);
    });
    it('el más fuerte es el campeón más repetido, pero no siempre', () => {
        const clubs = LEAGUES[0].clubs;
        const won = clubs.map(() => 0);
        for (let i = 0; i < 300; i++) won[clubs.indexOf(tableOf(season(at(clubs[13], i * 97 + 1), null, 'playoff'))[0].id)]++;
        assert.ok(won[0] > 60 && won[0] < 180);
        assert.ok(won[0] + won[1] + won[2] > won.slice(7).reduce((a, b) => a + b, 0) * 5);
    });
    it('un club de tercera llega a primera en varios años si se lo trabaja', () => {
        let ok = 0;
        for (let i = 0; i < 40; i++) {
            let s = at('d-lit-adeo', i * 31 + 1);
            for (let y = 0; y < 12 && leagueById(s.leagueId ?? '')?.level !== 1; y++) {
                while (s.stage !== 'fin') s = myGame(s) ? playRound(setPlan(s, s.energy >= 80 ? FACETS[s.tick % 4] : 'descanso'), null) : skipAhead(s);
                s = nextSeason(s, seasonOffers(s)[y % 3].id);
            }
            if (leagueById(s.leagueId ?? '')?.level === 1) ok++;
        }
        assert.ok(ok > 30);
    });
    it('el cuadro nunca queda sin ganador y la temporada siempre cierra', () => {
        for (const l of LEAGUES) {
            const s = season(at(l.clubs[2], 5), null);
            assert.equal(s.stage, 'fin');
            assert.ok(s.ko.flat().every((g) => winnerOf(g)));
            assert.ok(myPos(s) > 0);
        }
    });
});

describe('guardado', () => {
    it('uno de la versión anterior cae en el aviso', () => {
        const old: Partial<RunState> & { schema: number } = { ...at('d-met-geba'), schema: 1 };
        delete old.energy;
        assert.equal(isRunState(old), false);
        assert.equal(isRunState(null), false);
        assert.equal(isRunState({ schema: 2, me: 'd-met-geba' }), false);
    });
    it('uno incompleto no pasa: la pantalla no puede romperse al abrirlo', () => {
        const good = JSON.parse(JSON.stringify(at('d-met-geba'))) as Record<string, unknown>;
        assert.ok(isRunState(good));
        for (const k of ['gender', 'drift', 'scorers', 'titles', 'path', 'history', 'members', 'stage', 'round', 'news', 'last', 'ko', 'rounds']) {
            const cut = { ...good };
            delete cut[k];
            assert.equal(isRunState(cut), false, k);
        }
        assert.equal(isRunState({ ...good, records: {} }), false);
        assert.equal(isRunState({ ...good, rounds: [null] }), false);
    });
});

describe('nombres', () => {
    it('cada selección tiene los de su país, y sin apellidos repetidos', () => {
        for (const n of NATIONS) {
            assert.ok(n.flag && hasNames(n.flag), n.name);
            const pool = poolOf(n.flag);
            const split = n.names.map((x) => [x.slice(0, x.indexOf(' ')), x.slice(x.indexOf(' ') + 1)]);
            for (const [first, last] of split) assert.ok(pool[n.gender].includes(first) && pool.last.includes(last), `${n.name}: ${first} ${last}`);
            assert.equal(new Set(split.map((x) => x[1])).size, 7);
        }
    });
});

describe('ligas de todo el país', () => {
    it('cada una está bien armada: sin clubes repetidos, y los ascensos se corresponden', () => {
        for (const l of LEAGUES) {
            assert.ok(l.zone, l.id);
            assert.ok(l.clubs.length >= 4 && l.clubs.length <= 16, `${l.id}: ${l.clubs.length}`);
            assert.equal(new Set(l.clubs).size, l.clubs.length, l.id);
            if (l.up) assert.equal(leagueById(l.up)?.down, l.id);
            if (l.down) assert.equal(leagueById(l.down)?.up, l.id);
        }
        assert.equal(new Set(LEAGUES.flatMap((l) => l.clubs)).size, LEAGUES.flatMap((l) => l.clubs).length);
    });

    it('en todas se puede jugar una temporada y empezar la siguiente', () => {
        for (const l of LEAGUES) {
            let s = createSeason(l.clubs[0], 'normal', 4, 9);
            for (let i = 0; i < 90 && s.stage !== 'fin'; i++) s = playRound(s, null);
            assert.equal(s.stage, 'fin', l.id);
            assert.ok(isRunState(JSON.parse(JSON.stringify(nextSeason(s)))), l.id);
        }
    });

    it('una partida de antes, sin las ligas nuevas, se abre y sigue en cualquier momento de la temporada', () => {
        const old = (s: ReturnType<typeof createSeason>) => {
            const c = JSON.parse(JSON.stringify(s));
            for (const { id } of LOCAL) {
                delete c.members[id];
                delete c.order[id];
            }
            return c;
        };
        for (const league of ['cba-d', 'lit-c-d', 'pat-d', 'met-c']) {
            const ids = leagueById(league)?.clubs ?? [];
            for (const stage of ['liga', 'playoff', 'fin']) {
                let s = createSeason(ids[ids.length - 2], 'normal', 4, 21);
                for (let i = 0; i < 90 && s.stage !== stage; i++) s = playRound(s, null);
                let c = old(s);
                assert.ok(isRunState(c), `${league} ${stage}`);
                for (let i = 0; i < 90 && c.stage !== 'fin'; i++) c = playRound(c, null);
                assert.equal(c.stage, 'fin');
                assert.ok(isRunState(nextSeason(c)));
            }
        }
    });
});
