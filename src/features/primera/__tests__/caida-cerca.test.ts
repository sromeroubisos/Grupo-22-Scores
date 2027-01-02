import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultTactics, makeSquad } from '../data/model.ts';
import { emptyInput } from '../match/core.ts';
import { LEJOS, PEGADO } from '../match/choque.ts';
import { RugbyMatch } from '../match/rugby.ts';

const mk = (id: string) => ({ id, name: id, short: id, kit: { a: '#c8202c', b: '#fff', shorts: '#fff', pattern: 'aros' }, players: makeSquad('rugby', id, 70, 'm', defaultTactics('rugby').formation), tactics: defaultTactics('rugby'), stadium: 3 });
/* eslint-disable-next-line @typescript-eslint/no-explicit-any */
type Any = any;
test('después de un tackle caen cerca de donde se agarraron, y juntos, aunque el que tacklea se haya estirado', () => {
    for (const difficulty of ['normal', 'extremo']) {
        const m: Any = new RugbyMatch(mk('Rojo') as Any, mk('Azul') as Any, { seed: 11, seconds: 360, difficulty, human: 0 } as Any), old = m.tackled.bind(m); let on: Any[] = [], n = 0;
        m.tackled = (c: Any, d: Any, k: Any) => { const s = { c, d, x: c.x, z: c.z, t: 0 }; old(c, d, k); if (c.anim === 'fall' && m.phase === 'ruck') on.push(s); };
        for (let k = 0; k < 60 * 300 && !m.over; k++) {
            const i = emptyInput(); i.mx = m.att(0); i.mz = Math.sin(k / 90) * 0.3; i.a.hit = i.a.down = k % 45 === 0; m.step(i);
            for (const s of on) if (++s.t === 38 && s.c.anim === 'fall' && s.d.anim === 'dive') { n++; assert.ok(Math.hypot(s.c.x - s.x, s.c.z - s.z) < LEJOS + 0.15); assert.ok(Math.hypot(s.c.x - s.d.x, s.c.z - s.d.z) < PEGADO + 0.35); }
            on = on.filter((s) => s.t < 50);
        }
        assert.ok(n >= 4, `${difficulty}: ${n}`);
    }
});
