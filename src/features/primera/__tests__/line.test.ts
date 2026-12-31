import assert from 'node:assert/strict';
import test from 'node:test';
import { CLUBS, toMatchTeam } from '../data/model.ts';
import { emptyInput } from '../match/core.ts';
import { createMatch } from '../match/run.ts';

test('la pelota del line queda donde llegó, la gane quien la gane', () => {
    const [a, b] = CLUBS.rugby.filter((c) => c.group === 'sel').slice(0, 2).map((c) => toMatchTeam('rugby', c));
    let stolen = 0, kept = 0, away = 0;
    for (let seed = 1; seed < 60; seed++) for (const call of [0, 1, 2]) {
        const m: any = createMatch('rugby', a, b, { seed: seed * 10 + call, seconds: 240, difficulty: 'normal', human: 0 }), i = emptyInput();
        m.setLine(0, 10, 1); m.line.call = call;
        let from = 0, guess = -1, where = 0;
        for (let n = 0; n < 60 * 12 && m.phase === 'line'; n++) { from = m.ball.z; if (m.line) { guess = m.line.guess; } m.step(i); }
        if (m.phase !== 'base') continue; // torcida
        if (m.poss === 1) { stolen++; if (guess !== call) away++; } else kept++;
        assert.ok(Math.abs(m.base.z - from) < 1.5, `llegó a ${from} y se jugó en ${m.base.z}`);
        for (let n = 0; n < 40 && m.phase === 'base'; n++) { where = m.ball.z; m.step(i); assert.ok(m.phase !== 'base' || Math.abs(m.ball.z - where) < 0.6, 'la pelota saltó'); }
    }
    assert.ok(stolen > 8 && kept > 60 && away > 0, `${stolen} robados, ${away} con el saltador en otro lado, ${kept} ganados`);
});
test('si saltás en el verde con tu saque, nunca te la cobran torcida; a destiempo, a veces', () => {
    const [a, b] = CLUBS.rugby.filter((c) => c.group === 'sel').slice(0, 2).map((c) => toMatchTeam('rugby', c));
    const veces = (bien: boolean) => {
        let torcida = 0, ganada = 0;
        for (let seed = 1; seed <= 150; seed++) {
            const m: any = createMatch('rugby', a, b, { seed, seconds: 240, difficulty: 'leyenda', human: 0 }); m.setLine(0, 10, 1); m.line.call = seed % 3; let toco = false;
            for (let n = 0; n < 60 * 12 && m.phase === 'line'; n++) { const i = emptyInput(), v = m.meter?.v; if (!toco && v !== undefined && (bien ? m.meter.alert : v > 0.2)) { i.a.hit = true; toco = true; } m.step(i); }
            assert.ok(toco); if (m.phase !== 'base') torcida++; else if (m.poss === 0) ganada++;
        }
        return { torcida, ganada };
    };
    const bien = veces(true), mal = veces(false); assert.equal(bien.torcida, 0); assert.ok(mal.torcida > 2, `${mal.torcida}`); assert.ok(bien.ganada > mal.ganada + 10, `${bien.ganada} ${mal.ganada}`);
});
