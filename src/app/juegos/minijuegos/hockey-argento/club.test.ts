import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { bestLineup, build, clubLevel, improve, improveBlock, lineupOf, memberOvr, sell, sign, signBlock, SQUAD_MIN, swap, type Club } from './club.ts';
import { HockeyMatch } from './engine.ts';
import { createCup, createMyClub, divisionOf, growthCap, isRunState, myGame, myTeam, nextEdition, nextSeason, playRound, scorerName, topScorers, withClub, type RunState } from './season.ts';
import { CLUBS, NATIONS, PYRAMID, ratingsOf, teamOf } from './teams.ts';

const kit = CLUBS[0].kit;
const found = (seed = 7) => createMyClub({ name: 'Los Teros', kit, gender: 'damas' }, 'normal', 4, seed);
const clubOf = (s: RunState) => s.club as Club;
const finish = (s: RunState) => {
    let out = s;
    for (let i = 0; i < 80 && out.stage !== 'fin'; i++) out = playRound(out, null);
    return out;
};

describe('Mi Club', () => {
    it('arranca en la última categoría, y cada club de la pirámide está una sola vez', () => {
        const s = found();
        assert.equal(divisionOf(s), 5);
        const all = Object.values(s.members).flat();
        assert.equal(new Set(all).size, 50);
        assert.ok(all.includes(s.me));
        for (const l of PYRAMID) assert.equal(new Set(l.clubs).size, 10);
    });

    it('la misma semilla da la misma carrera, y el guardado vuelve igual', () => {
        const run = () => finish(nextSeason(finish(found(3))));
        const a = JSON.stringify(run());
        assert.equal(a, JSON.stringify(run()));
        assert.ok(isRunState(JSON.parse(a)));
        assert.ok(!isRunState({ ...JSON.parse(a), club: { ...JSON.parse(a).club, lineup: [1, 2, 3] } }), 'un plantel roto no se abre');
    });

    it('jugar siempre deja créditos, y ganar deja más', () => {
        const s = found();
        const g = myGame(s);
        assert.ok(g);
        const after = (us: number, them: number) => clubOf(playRound(s, { us, them, ourScorers: Array(us).fill(5), theirScorers: Array(them).fill(5) })).credits - clubOf(s).credits;
        assert.ok(after(0, 3) > 0);
        assert.ok(after(2, 0) > after(0, 3) + 5);
    });

    it('fichar, mejorar, ampliar y vender cobran lo que dicen, y sin créditos no pasa nada', () => {
        const base = clubOf(found());
        const rich = { ...base, credits: 5000 };
        const m = rich.market[0];
        assert.ok(sign(rich, m.id).squad.includes(m) && sign(rich, m.id).credits < rich.credits);
        const poor = { ...base, credits: 0 };
        assert.ok(signBlock(poor, m));
        assert.equal(sign(poor, m.id), poor);
        assert.equal(build(poor, 'cancha'), poor);
        const p = lineupOf(rich)[5];
        assert.ok(memberOvr(improve(rich, p.id, 90).squad.find((x) => x.id === p.id) ?? p) > memberOvr(p));
        assert.ok(improveBlock(rich, p, 30));
        let c: Club = rich;
        for (const x of [...rich.squad]) c = sell(c, x.id);
        assert.equal(c.squad.length, SQUAD_MIN);
        assert.ok(c.squad.some((x) => x.pos === 0) && c.lineup.every((id) => c.squad.some((x) => x.id === id)));
    });

    it('la formación: la mejor pone un arco en el arco, y los cambios no repiten a nadie', () => {
        const c = clubOf(found());
        const best = { ...c, lineup: bestLineup(c.squad) };
        assert.equal(lineupOf(best)[0].pos, 0);
        const bench = c.squad.find((m) => !c.lineup.includes(m.id));
        assert.ok(bench);
        const after = swap(c, c.lineup[3], bench.id);
        assert.equal(new Set(after.lineup).size, 7);
        assert.ok(clubLevel(best) >= clubLevel(after));
    });

    it('cada una juega con sus skills, y los goles van a su nombre', () => {
        const s = withClub(found(), (c) => improve({ ...c, credits: 999 }, c.lineup[6], 90));
        const team = myTeam(s);
        const m = new HockeyMatch({ home: team, away: teamOf(s.groups[0].find((id) => id !== s.me) ?? ''), difficulty: 'normal', minutes: 4, knockout: false, seed: 1 });
        assert.deepEqual(m.players.slice(0, 7).map((p) => p.sk), team.own);
        const after = playRound(s, { us: 30, them: 0, ourScorers: Array(30).fill(6), theirScorers: [] });
        const top = topScorers(after, 1)[0];
        assert.equal(scorerName(after, top.team, top.slot), lineupOf(clubOf(s))[6].name);
        // Aunque después se vaya, el nombre queda.
        const gone = withClub(after, (c) => sell(c, top.slot));
        assert.equal(scorerName(gone, top.team, top.slot), lineupOf(clubOf(s))[6].name);
    });

    it('diez temporadas no rompen nada, y nadie pasa el techo por entrenar', () => {
        let s = found(11);
        for (let y = 0; y < 10; y++) {
            const cap = growthCap(s);
            s = withClub(s, (c) => c.lineup.reduce((now, id) => improve(now, id, cap), c));
            s = finish(s);
            assert.ok(isRunState(JSON.parse(JSON.stringify(s))));
            assert.ok(clubOf(s).credits >= 0);
            s = nextSeason(s);
        }
    });
});

describe('valoraciones y modos', () => {
    it('la valoración de las siete promedia el nivel del equipo', () => {
        for (const t of [...CLUBS, ...NATIONS]) {
            const r = ratingsOf(t);
            assert.ok(Math.abs(r.reduce((a, b) => a + b, 0) / 7 - t.rating) < 6, `${t.name}: ${r.join()}`);
            assert.ok(new Set(r).size > 1);
        }
    });

    it('la Copa relámpago se define en tres partidos y se puede jugar otra', () => {
        for (const id of ['nd-arg', CLUBS[0].id]) {
            const s = createCup('copa', id, 'normal', 4, 5);
            assert.deepEqual([s.ko[0].length, !!myGame(s)], [4, true]);
            const end = finish(s);
            assert.equal(end.ko.length, 3);
            assert.ok(isRunState(JSON.parse(JSON.stringify(end))));
            assert.ok(myGame(nextEdition(end)));
        }
    });

    it('la carrera de selecciones tiene Mundial cada cuatro años', () => {
        let s = createCup('carrera', 'nc-uru', 'normal', 4, 5);
        const seen: string[] = [];
        for (let i = 0; i < 8; i++) {
            seen.push(`${s.year}${s.cup === 'mundial' ? '*' : ''}`);
            s = nextEdition(finish(s));
        }
        assert.deepEqual(seen, ['2027', '2028', '2029', '2030*', '2031', '2032', '2033', '2034*']);
        assert.equal(s.history.length, 8);
    });

    it('la práctica no tiene reloj y repite la jugada', () => {
        for (const practice of ['cancha', 'corto', 'penal', 'atajar'] as const) {
            const m = new HockeyMatch({ home: teamOf('nd-arg'), away: teamOf('nd-ned'), difficulty: 'normal', minutes: 2, knockout: false, seed: 4, practice });
            for (let i = 0; i < 60 * 200; i++) {
                if (m.duel && i % 40 === 0) m.shootDown();
                m.update(1 / 60);
            }
            assert.notEqual(m.phase, 'end');
            if (practice !== 'cancha') assert.ok(m.stats.shots[practice === 'atajar' ? 1 : 0] > 5);
        }
    });
});
