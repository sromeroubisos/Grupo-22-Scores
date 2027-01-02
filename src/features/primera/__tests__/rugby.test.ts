import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLUBS, defaultTactics, makeSquad, toSevenTeam, type MatchTeam } from '../data/model.ts';
import { DT, emptyInput, feed, type Body, type Difficulty, type Input, type Side } from '../match/core.ts';
import { RugbyMatch, type Advantage, type Action } from '../match/rugby.ts';

const team = (id: string): MatchTeam => {
    const tactics = defaultTactics('rugby');
    return { id, name: id, short: id, kit: { a: '#ffffff', b: '#000000', shorts: '#000000', pattern: 'liso' }, players: makeSquad('rugby', id, 70, 'm', tactics.formation), tactics, stadium: 1 };
};
/** Lo privado del motor que hace falta para armar una jugada puntual. */
interface Inside {
    enterPlay(): void; give(b: Body): void; setRuck(c: Body): void; setRestart(t: Side, x: number, drop: boolean): void;
    knockOn(b: Body, x: number, z: number): void; launch(k: string, t: Side, x: number, z: number, T: number): void; toBase(k: string, x: number, z: number, gap: number): void;
}
const make = (seed: number, difficulty: Difficulty = 'normal', human: Side | -1 = 0) => {
    const m = new RugbyMatch(team('A'), team('B'), { seed, seconds: 360, difficulty, human });
    const g = m as unknown as Inside;
    g.enterPlay();
    return { m, g, at: m.att(0) };
};
const until = (m: RugbyMatch, i: Input, ok: () => boolean, max = 900) => { for (let k = 0; k < max && !ok(); k++) m.step(i); assert.ok(ok(), `no llegó: quedó en ${m.phase}`); };
/** Todos lejos salvo los que se piden. */
const clear = (m: RugbyMatch, x: number) => m.bodies.forEach((b, k) => { b.x = x; b.z = (k % 15) * 3 - 21; b.vx = b.vz = 0; });

/** Un ruck armado en el medio, con el equipo 0 o el 1 atacando. */
const ruck = (seed: number, attack: Side) => {
    const s = make(seed), { m, g } = s, at = m.att(attack), c = m.bodies[attack * 15 + 11], d = m.bodies[(1 - attack) * 15 + 12];
    m.bodies.forEach((b, k) => { b.x = b.team === attack ? -at * 3 : at * 4; b.z = ((k % 15) - 7) * 1.4; });
    c.x = 0; c.z = 0; d.x = at * 0.5; d.z = 0; c.lock = d.lock = 1.6;
    m.poss = attack;
    g.setRuck(c);
    return s;
};
const mine = (m: RugbyMatch) => m.ruck!.joined.filter((i) => m.bodies[i].team === 0).length;

test('repetir pick and go cierra a la defensa sobre el ruck', () => {
    const near = (picks: number) => {
        const { m, g } = make(3, 'normal'), i = emptyInput();
        m.bodies.forEach((b, k) => { b.x = b.team === 0 ? -m.att(0) * 4 : m.att(0) * 4; b.z = ((k % 15) - 7) * 4; });
        m.poss = 0; g.toBase('ruck', 0, 0, 1); m.picks = picks;
        for (let k = 0; k < 120; k++) m.step(i);
        return m.bodies.filter((b) => b.team === 1 && Math.abs(b.z) < 4.5 && Math.abs(b.x) < 3).length;
    };
    assert.ok(near(3) >= near(0) + 3, `${near(0)} contra ${near(3)}`);
});

test('pick and go y correr derecho no gana la mitad de los partidos en difícil', () => {
    let won = 0;
    const N = 16;
    for (let s = 0; s < N; s++) {
        const m = new RugbyMatch(team(`A${s}`), team(`B${s}`), { seed: 500 + s, seconds: 360, difficulty: 'dificil', human: 0 }), i = emptyInput();
        for (let k = 0; k < 90000 && !m.over; k++) {
            if (m.phase === 'half') m.resume();
            let a = false, b = false, c = false;
            i.mx = i.mz = 0; i.sprint = true;
            const h = m.ball.holder, me = m.bodies[m.ctl], at = m.att(0);
            if (m.phase === 'ruck' || m.phase === 'scrum') a = k % 10 < 3;
            else if (m.phase === 'base' && m.poss === 0) c = k % 20 < 3;
            else if (m.phase === 'penalty' || m.phase === 'line') a = m.pt > 0.4;
            else if (m.phase === 'place' && m.placeKick!.team === 0 && m.meter) b = ((q) => (q.stage === 0 ? q.t > 0.3 : q.pw === undefined ? m.meter!.v > q.need + 0.03 : Math.abs(m.meter!.v) < 0.03))(m.placeKick!);
            else if (m.phase === 'play' && me) {
                if (h === m.ctl) i.mx = at;
                else {
                    const o = h >= 0 ? m.bodies[h] : m.ball, dx = o.x + o.vx * 0.3 - me.x, dz = o.z + o.vz * 0.3 - me.z, d = Math.hypot(dx, dz) || 1;
                    i.mx = dx / d; i.mz = dz / d;
                    b = h >= 0 && m.bodies[h].team === 1 && Math.hypot(o.x - me.x, o.z - me.z) < 2 && k % 8 < 4;
                }
            }
            feed(i.a, a); feed(i.b, b); feed(i.c, c);
            m.step(i);
        }
        if (m.score[0] > m.score[1]) won++;
    }
    assert.ok(won <= N / 2, `ganó ${won} de ${N}`);
});

test('en el ruck cada toque suma un hombre y apretar más rápido no suma más', () => {
    const run = (every: number, held = 3) => {
        const { m } = ruck(5, 0), i = emptyInput(), from = mine(m);
        for (let k = 0; k < 40; k++) { feed(i.a, every > 0 && k % every < held); m.step(i); }
        return mine(m) - from;
    };
    assert.equal(run(0), 0);
    assert.equal(run(100), 1);
    assert.equal(run(4, 2), run(8), 'veinte toques valen lo mismo que cinco');
});

test('pescar en la ventana roba o saca penal; afuera de la ventana es penal en contra', () => {
    const run = (when: 'antes' | 'justo' | 'tarde') => {
        let won = 0, against = 0;
        for (let s = 0; s < 120; s++) {
            const { m } = ruck(s, 1), i = emptyInput(), r = m.ruck!; m.phases = 2; const t = when === 'antes' ? r.open - 0.1 : when === 'justo' ? (r.open + r.shut) / 2 : r.shut + 0.05;
            while (m.phase === 'ruck' && m.pt < t) m.step(i);
            feed(i.b, true); m.step(i);
            // El primer apuro solo se avisa: la falta es insistir.
            if (when === 'antes') { assert.equal(m.notice?.text, 'Todavía no'); assert.notEqual(m.adv?.why, 'Manos en el ruck'); feed(i.b, false); m.step(i); feed(i.b, true); m.step(i); }
            if ((m.phase === 'base' && m.poss === 0) || m.notice?.sub?.startsWith('No suelta la pelota')) won++;
            if (m.adv?.team === 1 && m.adv.kind === 'penal' && m.adv.why !== 'offside') against++;
        }
        return { won, against };
    };
    const a = run('antes'), j = run('justo'), t = run('tarde');
    assert.ok(j.won > 30, `justo ganó ${j.won}`);
    assert.equal(j.against, 0);
    assert.equal(a.won + t.won, 0);
    assert.ok(a.against > 50 && t.against > 40, `${a.against} y ${t.against}`);
});

test('apurarse a pescar en el primer ruck de una posesión gasta el intento, pero no es penal', () => {
    for (let s = 0; s < 80; s++) {
        const { m } = ruck(s, 1), i = emptyInput(), r = m.ruck!; assert.ok(m.phases <= 1);
        while (m.phase === 'ruck' && m.pt < r.open - 0.1) m.step(i);
        for (let k = 0; k < 40 && m.phase === 'ruck'; k++) { feed(i.b, k % 4 < 2); m.step(i); assert.notEqual(m.adv?.why, 'Manos en el ruck'); }
        assert.equal(r.fished, true); assert.equal(m.poss, 1, 'apretar sin parar tampoco la roba');
    }
});

test('un ruck limpio, con gente y sin manos, nunca termina en penal', () => {
    let seen = 0;
    for (let s = 0; s < 150; s++) {
        const { m } = ruck(s, 0), i = emptyInput();
        m.ruck!.fish = 99; m.teams[1].tactics.presion = -1; // sin apuro nadie se adelanta: el offside no entra en esta cuenta
        while (m.phase === 'ruck') { m.step(i); assert.equal(m.adv, null); }
        if (m.phase === 'base') seen++;
        assert.notEqual(m.notice?.text, 'Penal');
    }
    assert.equal(seen, 150);
});

test('el offload sale con el pase lateral y para el lado pedido', () => {
    let done = 0;
    for (const side of [-1, 1]) for (let s = 0; s < 60; s++) {
        const { m, g, at } = make(s), i = emptyInput(), c = m.bodies[11], d = m.bodies[21];
        clear(m, -at * 40);
        c.x = 0; c.z = 0; d.x = at; d.z = 0;
        for (const [k, z] of [[12, 4], [10, -4]]) { m.bodies[k].x = -at * 2; m.bodies[k].z = z; }
        g.give(c);
        i.side = side;
        m.step(i);
        if (!m.pass) continue;
        done++;
        assert.equal(Math.sign(m.pass.z1), side);
        // Al soltar la tecla no sale otro pase solo.
        const to = m.pass.to;
        until(m, i, () => !m.pass);
        if (m.ball.holder !== to) continue;
        i.pass = true; m.step(i);
        assert.equal(m.pass, null);
    }
    assert.ok(done > 30, `${done} offloads`);
});

test('anular: si la entró tu equipo es scrum a cinco del rival, si la pateó el rival es salida de goal', () => {
    const own = make(1), i = emptyInput(), c = own.m.bodies[14];
    clear(own.m, own.at * 30);
    c.x = -own.at * 47; c.z = 0; own.g.give(c);
    i.mx = -own.at;
    until(own.m, i, () => (own.m.action as Action | null)?.id === 'anular' && -c.x * own.at > 51);
    assert.equal(own.m.buttons[0], 'Anular');
    own.m.choose('anular');
    i.mx = 0;
    until(own.m, i, () => own.m.phase === 'scrum');
    assert.equal(own.m.scrum!.team, 1);
    assert.ok(Math.abs(own.m.scrum!.x + own.at * 45) < 1);

    const kick = make(2), e = emptyInput(), f = kick.m.bodies[14];
    clear(kick.m, kick.at * 30);
    f.x = -kick.at * 54; f.z = 0;
    kick.m.ball = { ...kick.m.ball, x: 0, y: 0.5, z: 0 };
    kick.g.launch('punt', 1, -kick.at * 54, 0, 2);
    until(kick.m, e, () => kick.m.ball.holder === f.i);
    kick.m.step(e);
    assert.equal(kick.m.action?.id, 'anular');
    kick.m.choose('anular');
    until(kick.m, e, () => kick.m.phase === 'restart');
    assert.equal(kick.m.restartInfo.team, 0);
    assert.equal(kick.m.restartInfo.x, -kick.at * 50);
});

test('ventaja: el knock-on con un rival cerca sigue, y vuelve al scrum si no se gana nada', () => {
    const start = (seed: number) => {
        const s = make(seed), { m, g, at } = s, c = m.bodies[11], r = m.bodies[21];
        clear(m, at * 30);
        c.x = 0; c.z = 0; r.x = at * 3; r.z = 0;
        g.give(c); g.knockOn(c, 0, 0);
        assert.equal(m.phase, 'play');
        assert.notEqual(m.notice?.text, 'Ventaja'); // alcanza con la plaquita del costado
        assert.equal((m.adv as Advantage | null)?.team, 1);
        return s;
    };
    // El infractor la vuelve a tocar: se corta y es scrum del rival.
    const a = start(1), i = emptyInput();
    a.g.give(a.m.bodies[12]);
    until(a.m, i, () => a.m.phase === 'scrum');
    assert.equal(a.m.scrum!.team, 1);
    // El rival la levanta y gana terreno: no se vuelve.
    const b = start(2), r = b.m.bodies[21];
    b.g.give(r); r.x = -b.at * 12;
    b.m.step(i); b.m.step(i);
    assert.equal(b.m.adv, null);
    assert.equal(b.m.phase, 'play');
    assert.equal(b.m.notice?.text, 'Ventaja ganada');
    // Un ruck no la corta: se juega hasta el tercero, y si en esos tres no ganó diez metros, se vuelve al scrum.
    const k = start(4); let rucks = 0, was = '';
    for (let s = 0; s < 60 * 60 && k.m.phase !== 'scrum' && rucks < 5; s++) {
        const holder = k.m.bodies[21];
        if (k.m.phase === 'play' && k.m.adv) { k.m.bodies.forEach((q) => { if (q !== holder) q.lock = 9; }); holder.lock = 0; holder.x = 0; k.g.give(holder); k.g.setRuck(holder); }
        if (k.m.phase === 'ruck' && was !== 'ruck') rucks++;
        was = k.m.phase; if (rucks < 3) assert.ok(k.m.adv, `la ventaja se cortó en el ruck ${rucks}`);
        k.m.step(i);
    }
    assert.equal(rucks, 3); assert.equal(k.m.phase, 'scrum'); assert.equal(k.m.scrum!.team, 1);
    // Nadie la agarra: vuelve.
    const n = start(3);
    n.m.bodies.forEach((q) => { q.lock = 9; });
    until(n.m, i, () => n.m.phase === 'scrum', 400);
});

test('con la pelota en el aire la botonera no ofrece pasar ni patear', () => {
    const { m, g } = make(4);
    g.launch('punt', 1, 0, 0, 2);
    assert.equal(m.poss, 0);
    assert.deepEqual(m.buttons, ['Cambiar', '', '', '']);
});

/* ---------- lo que marcó la prueba de juego ---------- */
const press = (i: Input, k: 'a' | 'b' | 'c', down: boolean) => feed(i[k], down);

test('el botón que venías apretando para defender no patea ni pasa al recuperar la pelota', () => {
    for (const k of ['a', 'b'] as const) for (let seed = 1; seed <= 10; seed++) {
        const { m, g, at } = make(seed), i = emptyInput(), c = m.bodies[11], d = m.bodies[26];
        clear(m, -at * 20); d.x = at * 20; d.z = 0; g.give(d);
        press(i, k, true); m.step(i); press(i, k, true); m.step(i);
        c.x = at * 20; c.z = 10; g.give(c);
        press(i, k, true); m.step(i);
        press(i, k, false); m.step(i);
        assert.equal(m.ball.holder, c.i, `${k}: la sigue teniendo`);
        // Y apretado de nuevo, ahora sí.
        press(i, 'b', true); m.step(i); for (let n = 0; n < 12; n++) { press(i, 'b', true); m.step(i); } press(i, 'b', false); m.step(i);
        assert.notEqual(m.ball.holder, c.i);
    }
});

test('el pase pedido a un lado sale para ese lado o no sale', () => {
    let out = 0;
    for (let seed = 1; seed <= 40; seed++) for (const side of [-1, 1]) {
        const { m, g } = make(seed), i = emptyInput();
        m.bodies.forEach((b, k) => { b.x = b.team === 0 ? -m.att(0) * (4 + (k % 4)) : m.att(0) * 6; b.z = 12 + ((k % 15) - 7) * 2.4; });
        m.poss = 0; g.toBase('ruck', 0, 22, 1);
        for (let n = 0; n < 40; n++) m.step(i);
        const can = m.sides[side > 0 ? 1 : 0];
        i.side = side; i.pass = true; m.step(i); i.pass = false; i.side = 0;
        for (let n = 0; n < 130 && !m.pass && m.phase === 'base'; n++) m.step(i); // la orden espera al nueve
        if (!m.pass) { assert.ok(!can || m.phase !== 'base', 'la flecha prendida tiene que servir'); continue; }
        out++; assert.equal(Math.sign(m.pass.z1 - 22), side);
    }
    assert.ok(out > 20, `${out} pases`);
});

test('pescar siempre contesta algo', () => {
    let said = 0;
    for (let seed = 1; seed <= 60; seed++) {
        const { m } = ruck(seed, 1), i = emptyInput(), id = m.notice?.id;
        for (let n = 0; n < 20 + (seed % 5) * 12 && m.phase === 'ruck'; n++) m.step(i);
        if (m.phase !== 'ruck') continue;
        press(i, 'b', true); m.step(i);
        assert.ok(m.notice?.id !== id || m.adv, `semilla ${seed}: mudo`); said++;
    }
    assert.ok(said > 30);
});

test('el reloj se clava en 40 y en 80, y la pelota muerta no ofrece botones', () => {
    const m = new RugbyMatch(team('A'), team('B'), { seed: 8, seconds: 60, difficulty: 'normal', human: 0 }), i = emptyInput();
    for (let n = 0; n < 60 * 600 && !m.over; n++) {
        if (m.phase === 'half') m.resume();
        if (m.phase === 'penalty' && m.choices) { press(i, 'a', true); } else press(i, 'a', false);
        m.step(i);
        assert.ok(m.clock <= 2400 * m.period + 1e-6);
        if (m.phase === 'dead' || m.phase === 'penalty') assert.deepEqual(m.buttons, ['', '', '', '']);
    }
});
test('hasta que llega el medio scrum solo se suma gente, y el que sigue tocando no la patea ni la pasa', () => {
    type Key = 'a' | 'b' | 'c' | 'd' | 'pase'; let sin = 0, listas = 0;
    for (const k of ['a', 'b', 'c', 'd', 'pase'] as Key[]) for (let seed = 1; seed <= 10; seed++) {
        const { m } = ruck(seed, 0), i = emptyInput(), toca = (on: boolean) => { if (k === 'pase') { i.pass = on; i.side = on ? 1 : 0; } else feed(i[k], on); }, x = m as unknown as { order: unknown; called: [number, number] };
        // Toca sin parar hasta que llega, y el último toque lo suelta recién después.
        let q = 0; for (; q < 400 && m.espera && m.phase === 'ruck'; q++) { toca(q % 8 < 4); m.step(i); if (m.espera) { assert.equal(x.order, null, `${k} quedó anotado`); assert.equal(x.called[0], 0); } }
        if (m.phase !== 'ruck' || m.poss !== 0) continue;
        sin++; toca(true); if (k !== 'pase') m.step(i); toca(false); m.step(i); m.step(i);
        if (k === 'b' || k === 'a') assert.equal(x.order, null, `${k} salió al soltar`);
    }
    assert.ok(sin > 25, `solo ${sin}`);
    // El pulgar que suma gente sigue un rato más, ya con la pelota afuera: en la pantalla cae en Patear y en el teclado en Pase.
    for (const k of ['a', 'b'] as const) for (let seed = 1; seed <= 12; seed++) {
        const { m } = ruck(seed, 0), i = emptyInput(); let t = 0, q = 0;
        for (; q < 700 && (m.phase === 'ruck' || (m.phase === 'base' && t < 0.5)); q++) { const on = q % 10 < 5; if (m.phase === 'base') t += DT; feed(i.a, on && (m.phase === 'ruck' || k === 'a')); feed(i.b, on && m.phase === 'base' && k === 'b'); m.step(i); }
        if (m.poss !== 0 || m.phase === 'dead' || m.phase === 'penalty') continue;
        assert.equal(m.phase, 'base', `${k}, semilla ${seed}: se jugó sola`); listas++;
        // Deja de tocar y, con un toque nuevo, sale enseguida.
        for (let w = 0; w < 40; w++) { feed(i.a, false); feed(i.b, false); m.step(i); } assert.equal(m.espera, false); assert.equal(m.phase, 'base');
        for (const on of [true, true, false, false]) { press(i, k, on); m.step(i); } assert.equal(m.phase, 'play', `${k}: el toque nuevo no salió`);
    }
    assert.ok(listas > 12, `solo ${listas}`);
});

test('cuando llega el medio scrum hay un respiro para verlo, y recién después aparece Patear', () => {
    let n = 0, pedidas = 0;
    for (let seed = 1; seed <= 30; seed++) {
        const { m } = ruck(seed, 0), i = emptyInput(), x = m as unknown as { vino: boolean }; let vio = 0, q = 0;
        for (; q < 900 && (m.phase === 'ruck' || m.phase === 'base') && m.buttons[1] !== 'Patear'; q++) { if (x.vino && m.poss === 0) vio += DT; if (m.poss === 0) assert.equal(m.buttons[0], 'Sumar gente', `semilla ${seed}`); m.step(i); }
        if (m.phase !== 'base' || m.poss !== 0) continue; n++; assert.ok(vio >= 0.55, `semilla ${seed}: se vio ${vio.toFixed(2)} s`);
    }
    // En ese respiro la pelota ya se juega: el pase sale aunque se venía sumando gente.
    let pases = 0;
    for (let seed = 1; seed <= 30; seed++) {
        const { m } = ruck(seed, 0), i = emptyInput(); for (let q = 0; q < 900 && !(m.respiro && m.phase === 'base') && (m.phase === 'ruck' || m.phase === 'base'); q++) { feed(i.a, q % 10 < 5); m.step(i); }
        if (m.phase !== 'base' || m.poss !== 0) continue; for (let w = 0; w < 3; w++) { feed(i.a, false); m.step(i); } i.side = 1; i.pass = true; m.step(i); i.side = 0; i.pass = false;
        for (let q = 0; q < 90 && m.phase === 'base'; q++) m.step(i); pases++; assert.ok(m.phase !== 'base', `semilla ${seed}: el pase no salió`);
    }
    assert.ok(pases > 8, `${pases}`);
    // El que ya eligió un lado no espera nada.
    for (let seed = 1; seed <= 30; seed++) {
        const { m } = ruck(seed, 0), i = emptyInput(), x = m as unknown as { order: unknown }; for (let q = 0; q < 400 && m.phase === 'ruck' && (m.espera || m.pt <= 0.35); q++) m.step(i);
        if (m.phase !== 'ruck' || m.poss !== 0) continue; i.side = 1; i.pass = true; m.step(i); i.side = 0; i.pass = false; if (!x.order) continue;
        for (let q = 0; q < 400 && m.phase === 'ruck'; q++) m.step(i); if ((m.phase as string) !== 'base' || m.poss !== 0) continue; pedidas++; assert.equal(m.espera, false);
    }
    assert.ok(n > 10 && pedidas > 5, `${n} y ${pedidas}`);
});

test('con ventaja de penal se puede patear: si no la recupera, se vuelve al penal', () => {
    const start = (t: Side, kind: 'penal' | 'scrum') => {
        const s = make(3), { m, g } = s, c = m.bodies[t * 15 + 11], at = m.att(t); clear(m, at * 30); c.x = -at * 5; c.z = 0; c.lock = 0; g.give(c);
        (m as unknown as { giveAdvantage(a: object): void }).giveAdvantage({ team: t, kind, x: -at * 8, z: 0, why: 'offside' }); m.step(emptyInput());
        (m as unknown as { punt(c: Body, pw: number, x: number, z: number): void }).punt(c, 0.4, at, 0); return { ...s, c, at };
    }, adv = (m: RugbyMatch) => m.adv as Advantage | null;
    for (const t of [0, 1] as Side[]) {
        // Mientras está en el aire o picando, la ventaja sigue, aunque ya haya pasado los quince metros.
        const a = start(t, 'penal'), i = emptyInput(); assert.equal(adv(a.m)?.team, t); a.m.ball.x = a.at * 20; a.m.step(i); assert.equal(adv(a.m)?.team, t);
        // La agarra el rival: penal para el que pateó, donde fue la falta.
        a.g.give(a.m.bodies[(t ? 0 : 15) + 14]); until(a.m, i, () => a.m.phase === 'penalty'); assert.equal(a.m.pen!.team, t); assert.ok(Math.abs(a.m.pen!.x + a.at * 8) < 0.01);
        // La recupera un compañero: sigue, y con los metros ya está ganada.
        const b = start(t, 'penal'), r = b.m.bodies[t * 15 + 13]; r.x = b.at * 18; r.z = 0; r.lock = 0; b.g.give(r); assert.equal(adv(b.m)?.team, t); b.m.step(i); b.m.step(i); assert.equal(adv(b.m), null); assert.equal(b.m.phase, 'play'); assert.equal(b.m.notice?.text, 'Ventaja ganada');
        // Se va afuera: tampoco la mantuvo.
        const d = start(t, 'penal'); d.m.ball.z = 35.5; until(d.m, i, () => d.m.phase === 'penalty'); assert.equal(d.m.pen!.team, t);
        // La de un scrum es como siempre: patear la gasta.
        assert.equal(adv(start(t, 'scrum').m), null);
    }
});

test('lo que pedís cuando ya llegó el medio scrum se cumple apenas la levanta', () => {
    for (const [k, when, done] of [['c', 'ruck', (m) => m.picks > 0], ['c', 'base', (m) => m.picks > 0], ['b', 'base', (m) => m.ball.holder < 0 && m.ball.vy > 3]] as ['b' | 'c', string, (m: RugbyMatch) => boolean][]) {
        let ok = 0, n = 0;
        for (let seed = 1; seed <= 25; seed++) {
            const { m } = ruck(seed, 0), i = emptyInput();
            for (let q = 0; q < 200 && !(m.phase === when && !m.espera && (when === 'base' || m.pt > 0.35)); q++) m.step(i);
            if (m.phase !== when) continue;
            for (let q = 0; q < (k === 'b' ? 26 : 1) && m.phase === when; q++) { press(i, k, true); m.step(i); } press(i, k, false); m.step(i); press(i, k, false);
            let lost = false;
            for (let q = 0; q < 260 && (m.phase === 'ruck' || m.phase === 'base'); q++) { lost ||= m.poss !== 0; m.step(i); }
            if (m.phase !== 'play' || lost) continue; // penal o robo: ahí no hay pedido que cumplir
            n++; if (done(m)) ok++;
        }
        assert.ok(n > 8 && ok === n, `${k} en ${when}: ${ok} de ${n}`);
    }
});
test('chocar siempre sin pasarla se paga, y un pase limpia la memoria', () => {
    type In = { solo: number; moved: boolean; stale: () => number; hands: [number, number]; setRuck: (c: Body) => void };
    const { m, g } = make(5), q = m as unknown as In, c = m.bodies[11];
    for (const want of [1, 2, 3]) { g.give(c); q.setRuck(c); assert.equal(q.solo, want); }
    g.give(c); assert.equal(q.stale(), 3); q.moved = true; assert.equal(q.stale(), 0);
    q.setRuck(c); assert.equal(q.solo, 0);
    g.give(m.bodies[20]); assert.equal(q.solo, 0, 'al perderla se empieza de nuevo');
});
test('los gestos se ven: cinco tackles con agarre, levantadores en el line, y el amague se termina solo', () => {
    const how = new Set<number>(), seen = new Set<string>(); let pairs = 0;
    // El de los tobillos sale una vez cada dos o tres partidos: se sigue hasta verlo, con un tope.
    for (let seed = 1; seed <= 14 && (seed < 4 || how.size < 5 || !pairs); seed++) {
        const m = new RugbyMatch(team('A'), team('B'), { seed, seconds: 360, difficulty: 'normal', human: -1 }), i = emptyInput();
        for (let k = 0; k < 60 * 400 && !m.over; k++) {
            m.step(i);
            for (const b of m.bodies) {
                seen.add(b.anim);
                if (b.anim === 'step' || b.anim === 'fend') assert.ok(b.at < 0.7);
                if (b.tie < 0) continue;
                const o = m.bodies[b.tie];
                if (b.anim === 'dive') { assert.notEqual(o.team, b.team); how.add(b.how); } else { assert.equal(b.anim, 'lift'); assert.equal(o.team, b.team); }
            }
            const up = m.bodies.find((b) => b.anim === 'jump' && b.lift > 1.2);
            if (up) { const l = m.bodies.filter((b) => b.anim === 'lift' && b.tie === up.i); if (l.length === 2) { pairs++; for (const b of l) assert.ok(Math.hypot(b.x - up.x, b.z - up.z) < 0.8, 'el levantador quedó lejos'); } }
        }
    }
    // A las piernas, de frente, de atrás por la cintura, de los tobillos y el segundo arriba.
    assert.deepEqual([...how].sort(), [0, 1, 2, 3, 4]);
    for (const a of ['step', 'fend', 'lift', 'up']) assert.ok(seen.has(a), a);
    assert.ok(pairs > 0);
});

/** Mano a mano: uno con la pelota lanzado contra un tackleador, muchas veces. Devuelve qué parte de las veces pasa. */
const duel = (side: number, set: (c: Body, d: Body) => void, { speed = 1, help = 0 } = {}) => {
    let past = 0; const N = 300;
    for (let s = 0; s < N; s++) {
        const { m, g, at } = make(s, 'leyenda'), c = m.bodies[11], d = m.bodies[15 + 12];
        clear(m, -at * 30); c.x = 0; c.z = 0; d.x = at * 1.1; d.z = 0; c.dir = at > 0 ? 0 : Math.PI;
        for (const b of [c, d]) for (const k of ['vel', 'fue', 'man', 'def', 'res', 'st'] as const) b[k] = 0.65;
        for (let k = 0; k < help; k++) { const h = m.bodies[15 + 3 + k]; h.x = at * 1.2; h.z = k ? -1 : 1; h.cd = 9; }
        set(c, d); g.give(c); c.vx = at * m.topSpeed(c) * speed;
        const p = m as unknown as { dodge(c: Body, side: number): void; tryTackle(d: Body, c: Body, b: number): void };
        p.dodge(c, side); if (side) c.vz = 0;
        p.tryTackle(d, c, 0);
        if (m.phase === 'play' && m.ball.holder === c.i && c.anim !== 'fall') past++;
    }
    return past / N;
};
/** Uno corre derecho y la persona lo tacklea con el botón, desde donde diga `set`. Qué parte de las veces lo baja, con `taps` apretadas seguidas. */
const bringDown = (set: (c: Body, d: Body, at: number) => void, taps = 1) => {
    let got = 0; const N = 300;
    for (let s = 0; s < N; s++) {
        const m = new RugbyMatch(team('A'), team('B'), { seed: s, seconds: 360, difficulty: 'leyenda', human: 1 }), g = m as unknown as { give(b: Body): void; ctl: number; tackles(c: Body, i: Input): void; burst: number; safe: number }, at = m.att(0), c = m.bodies[11], d = m.bodies[15 + 12], i = emptyInput();
        m.phase = 'play'; clear(m, -at * 30); c.x = 0; c.z = 0; c.dir = at > 0 ? 0 : Math.PI; for (const b of [c, d]) for (const k of ['vel', 'fue', 'man', 'def', 'res', 'st'] as const) b[k] = 0.65;
        g.give(c); g.ctl = d.i; g.burst = g.safe = 0; c.vx = at * 5; set(c, d, at); i.b.hit = true; const was = m.stats[1].a;
        for (let k = 1; k < taps; k++) { d.cd = 1; g.tackles(c, i); }
        d.cd = 0; g.tackles(c, i); if (m.stats[1].a > was) got++;
    }
    return got / N;
};
test('tacklear con el botón: rinde llegar de frente, con envión y a tiempo, no apretar muchas veces', () => {
    const good = (c: Body, d: Body, at: number) => { d.x = at * 1.4; d.z = 0; d.vx = -at * 4.5; d.dir = Math.atan2(0, -at); }, far = (c: Body, d: Body, at: number) => { good(c, d, at); d.x = at * 2.4; }, cross = (c: Body, d: Body, at: number) => { good(c, d, at); d.vx = 0; d.dir = Math.PI / 2; };
    const a = bringDown(good), b = bringDown(far), x = bringDown(cross), many = bringDown(good, 4);
    assert.ok(a > b + 0.12, `a tiempo ${a.toFixed(2)}, de lejos ${b.toFixed(2)}`); assert.ok(a > x + 0.08, `derecho ${a.toFixed(2)}, cruzado ${x.toFixed(2)}`); assert.ok(a > many + 0.05, `una vez ${a.toFixed(2)}, cuatro ${many.toFixed(2)}`);
});
test('el choque decide para dónde caen: un pilar lanzado lleva para atrás a un wing parado, y al revés gana metros', () => {
    const run = (cn: number, dn: number, vc: number, vd: number) => { let sum = 0; const N = 60; for (let s = 0; s < N; s++) { const { m, g, at } = make(s), c = m.bodies[cn], d = m.bodies[15 + dn]; clear(m, -at * 30); c.x = 0; c.z = 0; d.x = at; d.z = 0; c.dir = at > 0 ? 0 : Math.PI; c.vx = at * vc; d.vx = -at * vd; c.fue = cn < 8 ? 0.8 : 0.55; d.fue = dn < 8 ? 0.8 : 0.55; g.give(c); (m as unknown as { tackled(c: Body, d: Body): void }).tackled(c, d); const k = emptyInput(); for (let t = 0; t < 70; t++) m.step(k); sum += c.x * at; } return sum / N; };
    const back = run(13, 1, 2, 6), on = run(1, 13, 6, 1); assert.ok(back < -0.3, `el wing: ${back.toFixed(2)} m`); assert.ok(on > 1, `el pilar: ${on.toFixed(2)} m`);
});
test('la finta depende de las manos y la velocidad; el choque, del físico, de ir lanzado y de que sea uno solo', () => {
    const skilful = duel(1, (c) => { c.man = c.vel = 0.85; }), clumsy = duel(1, (c) => { c.man = c.vel = 0.45; });
    assert.ok(skilful > clumsy + 0.3, `finta: hábil ${skilful}, torpe ${clumsy}`);
    const strong = duel(0, (c) => { c.fue = c.res = 0.85; }), light = duel(0, (c) => { c.fue = c.res = 0.45; });
    assert.ok(strong > light + 0.3, `choque: fuerte ${strong}, liviano ${light}`);
    const still = duel(0, (c) => { c.fue = c.res = 0.85; }, { speed: 0.2 }), two = duel(0, (c) => { c.fue = c.res = 0.85; }, { help: 2 });
    assert.ok(strong > still + 0.25, `parado ${still}`);
    assert.ok(strong > two + 0.2, `contra varios ${two}`);
    assert.ok(duel(0, (c, d) => { c.fue = c.res = 0.85; d.fue = d.def = 0.9; }) < strong - 0.15, 'contra otro fuerte cuesta más');
});
test('el ataque ocupa la cancha: las puntas abiertas, nadie amontonado y tres atrás de la línea', () => {
    let wide = 0, close = 0, deep = 0, n = 0;
    for (let s = 1; s <= 12; s++) { // de un partido a otro el ancho va de 43 a 50: con cuatro, el promedio era una lotería
        const m = new RugbyMatch(team(`A${s}`), team(`B${s}`), { seed: s, seconds: 360, difficulty: 'normal', human: -1 }), i = emptyInput();
        for (let k = 0; k < 9000 && !m.over; k++) {
            if (m.phase === 'half') m.resume();
            m.step(i);
            if (k % 20 || m.phase !== 'ruck') continue;
            const A = m.squad(m.poss), D = m.squad((1 - m.poss) as Side), at = m.att(m.poss), zs = A.map((b) => b.z);
            wide += Math.max(...zs) - Math.min(...zs); close += A.filter((b) => Math.hypot(b.x - m.ball.x, b.z - m.ball.z) < 6).length; deep += D.filter((b) => (b.x - m.ball.x) * at > 5).length; n++;
        }
    }
    assert.ok(wide / n > 45, `ancho ${wide / n}`);
    assert.ok(close / n < 7, `cerca de la pelota ${close / n}`);
    assert.ok(deep / n > 1.8, `atrás ${deep / n}`);
});
test('el maul termina siempre: sale, se traba, se derrumba o es try', () => {
    const ends = new Set<string>();
    for (let s = 0; s < 60; s++) {
        const { m, g, at } = make(s), i = emptyInput();
        m.bodies.forEach((b) => { b.x = at * (s % 2 ? 44 : 10) + (b.team ? at : -at) * 2; b.z = (b.slot - 7) * 2; });
        m.poss = 0; g.toBase('lineout', at * (s % 2 ? 44 : 10), 0, 10);
        until(m, i, () => { feed(i.c, false); if (m.phase === 'base') feed(i.c, true); m.step(i); return m.phase === 'maul'; });
        feed(i.c, false);
        for (let k = 0; k < 900 && m.phase === 'maul'; k++) { feed(i.a, k % 12 < 6); feed(i.b, s % 3 === 0 && k === 200); m.step(i); }
        assert.notEqual(m.phase, 'maul'); assert.equal(m.maul, null);
        ends.add(m.phase === 'base' ? 'sale' : m.notice!.text);
    }
    assert.ok(ends.size >= 3, [...ends].join(', '));
});

test('el drop y la patada al aire son dos botones distintos, y el drop pica antes de salir', () => {
    const { m, g, at } = make(3), c = m.bodies[9], i = emptyInput();
    clear(m, -at * 30); c.x = at * 25; c.z = 0; g.give(c); m.ctl = c.i;
    assert.equal(m.buttons[1], 'Patear'); assert.equal(m.buttons[3], 'Drop');
    for (let k = 0; k < 30; k++) { feed(i.d, true); m.step(i); }
    feed(i.d, false); m.step(i);
    assert.equal(c.anim, 'drop'); assert.equal(m.ball.holder, c.i);
    for (let k = 0; k < 24; k++) { feed(i.d, false); m.step(i); }
    assert.equal(m.ball.holder, -1); assert.equal((m as unknown as { kick: { kind: string } }).kick.kind, 'drop');
    const n = make(3), q = n.m.bodies[9], j = emptyInput();
    clear(n.m, -n.at * 30); q.x = n.at * 25; q.z = 0; n.g.give(q); n.m.ctl = q.i;
    for (let k = 0; k < 30; k++) { feed(j.b, true); n.m.step(j); }
    feed(j.b, false); n.m.step(j);
    assert.equal((n.m as unknown as { kick: { kind: string } }).kick.kind, 'punt', 'quieto y a tiro, al aire sigue siendo al aire');
    q.x = 0;
    const far = make(4), w = far.m.bodies[9]; clear(far.m, -far.at * 30); w.x = -far.at * 20; far.g.give(w); far.m.ctl = w.i;
    assert.equal(far.m.buttons[3], '', 'de lejos no se ofrece');
});
/** Un ruck propio a `far` metros del ingoal rival, listo para cantar el drop. */
const near = (seed: number, far: number) => {
    const s = make(seed), { m, g, at } = s, x = at * (50 - far), c = m.bodies[6];
    m.bodies.forEach((b) => { b.x = x + (b.team ? at : -at) * (2 + (b.slot % 5)); b.z = (b.slot - 7) * 3.4; b.vx = b.vz = 0; });
    c.x = x; c.z = 0; m.poss = 0; g.give(c); g.setRuck(c);
    return s;
};
test('el drop se canta desde el ruck: el apertura se para atrás y la recibe para patear', () => {
    let got = 0, kicked = 0;
    for (let s = 0; s < 60; s++) {
        const { m } = near(40 + s, 20), i = emptyInput(); assert.equal(m.buttons[3], 'Drop'); for (let q = 0; q < 200 && m.espera; q++) m.step(i); if (m.phase !== 'ruck' || m.poss !== 0) continue;
        feed(i.d, true); m.step(i); feed(i.d, false); m.step(i); assert.match(m.notice!.text, /Drop cantado/);
        const ten = m.bodies[9]; let k = 0, held = 0;
        for (; k < 900 && m.poss === 0 && !(m as unknown as { kick: unknown }).kick; k++) {
            const mine = m.phase === 'play' && m.ball.holder === ten.i; if (mine && !held) { got++; assert.ok(Math.abs(ten.x - m.att(0) * 30) > 3, 'recibe atrás del ruck'); }
            if (mine) held++; feed(i.d, mine && held > 10 && held < 34); m.step(i);
        }
        if ((m as unknown as { kick: { kind: string } | null }).kick?.kind === 'drop') kicked++;
    }
    assert.ok(got >= 45, `la recibe ${got} de 60`); assert.ok(kicked >= 35, `patea ${kicked} de 60`);
});
test('de lejos el drop no se puede cantar', () => { const { m } = near(60, 62); assert.equal(m.buttons[3], ''); });
test('el lastimado sale con el juego parado, no vuelve, y sin cambios el equipo queda con uno menos', () => {
    const { m } = make(5), b = m.bodies[4], id = b.p.id, x = m as unknown as { hurt(b: Body): void; stop(f: () => void): void }, i = emptyInput();
    x.hurt(b); x.stop(() => {});
    for (let k = 0; k < 400 && b.p.id === id; k++) m.step(i);
    assert.notEqual(b.p.id, id); assert.ok(m.injured.has(id));
    const j = m.teams[0].players.findIndex((p) => p.id === id);
    assert.ok(j >= 15); assert.equal(m.substitute(0, 4, j), false);
    m.subs[0] = 8; const c = m.bodies[5]; x.hurt(c); x.stop(() => {});
    for (let k = 0; k < 400 && c.out <= 0; k++) m.step(i);
    assert.ok(c.out > 1e8);
});
test('el que sale por un cambio no puede volver a entrar', () => {
    const { m } = make(6), out = m.teams[0].players[9].id;
    assert.ok(m.substitute(0, 9, 17)); assert.equal(m.teams[0].players[17].id, out);
    assert.equal(m.substitute(0, 9, 17), false);
});
test('si la metió en las 22 su propio equipo, patearla directo afuera no gana terreno', () => {
    for (const back of [true, false]) {
        const { m, at } = make(7), x = m as unknown as { kick: unknown; kickOut(k: unknown): void; line: { x: number } | null }, i = emptyInput();
        m.ball.holder = -1; m.ball.x = at * 10; m.ball.z = 36;
        x.kickOut({ team: 0, x0: -at * 35, z0: 0, kind: 'punt', bounced: false, lx: 0, lz: 0, t: 1, T: 1, back });
        for (let k = 0; k < 200 && m.phase !== 'line'; k++) m.step(i);
        assert.ok(Math.abs(x.line!.x - (back ? -at * 35 : at * 10)) < 0.01, `${back} ${x.line!.x}`);
    }
});

test('el pase largo va más lejos que el corto y nunca cruza al otro lado', () => {
    for (const side of [-1, 1]) {
        const got = [false, true].map((far) => {
            const { m, g, at } = make(8), c = m.bodies[9], i = emptyInput(); clear(m, -at * 30);
            for (const b of m.bodies) if (b.team === 0 && b !== c) b.x = at * 20;
            c.x = 0; c.z = 0; g.give(c); m.ctl = c.i;
            [[14, 1.5], [11, 5], [12, 11]].forEach(([k, z], n) => { const b = m.bodies[k]; b.x = -at * (3 + n); b.z = side * z; b.vz = k === 14 ? -side * 7 : 0; b.lock = 0; });
            i.side = side; i.far = far; i.pass = true; m.step(i);
            const p = (m as unknown as { pass: { z1: number; to: number } }).pass; assert.ok(p.z1 * side > 1, `lado ${side} largo ${far}: ${p.z1}`); return Math.abs(p.z1);
        });
        assert.ok(got[1] > got[0] + 4, `${got}`);
    }
});

/** El 9 lleva la pelota con dos compañeros de ese lado y los rivales que se pidan: a quién le sale el pase. */
const elige = (side: number, near: [number, number], wide: [number, number], foes: [number, number][], ask = side) => {
    const { m, g, at } = make(8), c = m.bodies[9], i = emptyInput(); clear(m, -at * 30);
    for (const b of m.bodies) if (b !== c) b.x = b.team === 0 ? at * 20 : -at * 30;
    c.x = 0; c.z = 0; g.give(c); m.ctl = c.i;
    [[11, near], [13, wide]].forEach(([k, p]) => { const b = m.bodies[k as number], [back, z] = p as [number, number]; b.x = -at * back; b.z = side * z; b.lock = 0; });
    foes.forEach(([x, z], n) => { const b = m.bodies[15 + 10 + n]; b.x = at * x; b.z = side * z; b.lock = 0; });
    i.side = ask; i.pass = true; m.step(i); return (m as unknown as { pass: { to: number } }).pass.to;
};
test('el pase corto va al que está libre y en línea, no al que viene atrás', () => {
    for (const side of [-1, 1]) for (const ask of [side, 0]) {
        assert.equal(elige(side, [5, 2.5], [1, 8], [[2.5, 0.5], [1, 2.5]], ask), 13, 'libre en línea contra uno de atrás marcado');
        assert.equal(elige(side, [4, 2], [1.2, 7], [[3, -1]], ask), 13);
        // Con los dos en línea y sin apuro sigue siendo el primero; y si el de afuera es el que está tapado, también.
        assert.equal(elige(side, [1.5, 5], [3, 11], [[7, 0], [7, 5], [7, 11]], ask), 11);
        assert.equal(elige(side, [3, 3], [1, 8], [[2, 8]], ask), 11, 'el de afuera está marcado');
    }
});

/* ---------- seven ---------- */
const sevens = (seed: number, knockout = true, seconds = 120) => { const l = CLUBS.rugby.filter((c) => c.group === 'sel' && c.gender === 'm').slice(0, 2).map((c) => toSevenTeam(c)); return new RugbyMatch(l[0], l[1], { seed, seconds, difficulty: 'normal', human: -1, knockout }); };
const whole = (m: RugbyMatch) => { const i = emptyInput(); for (let k = 0; k < 60 * 60 * 20 && !m.over; k++) { if (m.phase === 'half') m.resume(); m.step(i); } assert.ok(m.over, `no terminó: ${m.phase}`); return m; };

test('el seven es de siete, termina siempre con ganador y es determinista', () => {
    for (let seed = 1; seed <= 6; seed++) {
        const m = whole(sevens(seed)), again = whole(sevens(seed));
        assert.equal(m.bodies.length, 14); assert.ok(m.winner() === 0 || m.winner() === 1);
        assert.deepEqual([m.score, m.scores], [again.score, again.scores]);
        for (const b of m.bodies) assert.ok(Number.isFinite(b.x) && Number.isFinite(b.z));
    }
});

test('en el seven saca el que anotó y en el quince el que recibió el tanto', () => {
    for (const [m, who] of [[sevens(3), 1], [make(3).m, 0]] as [RugbyMatch, Side][]) {
        const x = m as unknown as { kickoff(scorer: Side): void; restartInfo: { team: Side } };
        x.kickoff(1); assert.equal(x.restartInfo.team, who);
    }
});

test('en el scrum suma el que empuja en el verde, y tocar por tocar resta', () => {
    const run = (green: boolean) => {
        const { m } = make(4, 'normal'), i = emptyInput(), x = m as unknown as { setScrum(t: Side, x: number, z: number): void; scrum: { push: number } | null };
        x.setScrum(0, 0, 0); let push = 0, was = false;
        for (let k = 0; k < 400 && m.phase === 'scrum'; k++) { const q = m.meter; const on = !!q && q.v > q.lo! + 0.1 && q.v < q.hi!; i.a.hit = green ? on && !was : k % 6 === 0; was = on; m.step(i); push = x.scrum?.push ?? push; }
        return push;
    };
    assert.ok(run(true) > run(false) + 0.4, `${run(true)} ${run(false)}`);
});

test('los primeros pasos sirven cada jugada', () => {
    const m = new RugbyMatch(team('A'), team('B'), { seed: 2, seconds: 600, difficulty: 'facil', human: 0, practice: 'cancha' }), i = emptyInput();
    for (const k of ['correr', 'pase', 'defensa', 'tanto', 'correr'] as const) {
        m.lesson(k); m.step(i);
        assert.equal(m.phase, 'play'); assert.equal(m.poss, k === 'defensa' ? 1 : 0, k); assert.ok(m.ball.holder >= 0);
    }
});

test('un toque es rastrón, mantenido va al aire, y las dos salen hacia donde se apunta', () => {
    for (const side of [-1, 1]) for (const frames of [4, 40]) {
        const { m, g, at } = make(3), c = m.bodies[9], i = emptyInput();
        clear(m, -at * 30); c.x = -at * 10; c.z = 0; g.give(c); m.ctl = c.i; i.mz = side; i.mx = at * 0.6;
        for (let k = 0; k < frames; k++) { feed(i.b, true); m.step(i); }
        assert.ok(m.mark, 'se ve dónde cae');
        feed(i.b, false); m.step(i);
        const k = (m as unknown as { kick: { grub?: boolean } }).kick;
        assert.equal(!!k.grub, frames === 4); assert.ok(m.ball.vz * side > 1, `${frames}: ${m.ball.vz}`);
    }
});
test('en el ingoal cualquier botón apoya: no hay finta ni patada', () => {
    for (const key of ['a', 'b', 'c'] as const) {
        const { m, g, at } = make(3), c = m.bodies[11], i = emptyInput(); clear(m, -at * 30);
        c.x = at * 51.5; c.z = 20; g.give(c); m.ctl = c.i; m.step(i);
        assert.deepEqual(m.buttons.slice(0, 3), ['Apoyar', '', '']);
        feed(i[key], true); m.step(i); assert.equal(m.score[m.human as 0 | 1], 5, key);
    }
});
test('si se le cae para adelante y la juega uno que estaba adelantado, es penal', () => {
    let called = 0;
    for (let s = 0; s < 40 && !called; s++) {
        const { m, g, at } = make(s), c = m.bodies[11], q = m.bodies[12], i = emptyInput(); clear(m, -at * 30);
        c.x = 0; c.z = 0; q.x = at * 1.2; q.z = 0; m.bodies[15 + 12].x = at * 6; m.bodies[15 + 12].z = 2; g.give(c);
        g.knockOn(c, c.x, c.z); assert.equal(m.notice?.text, 'Knock-on'); assert.equal(m.adv?.team, 1);
        // El que estaba adelante va a buscarla igual.
        m.ctl = q.i; for (let k = 0; k < 90 && m.phase === 'play' && m.ball.holder < 0; k++) { const x = m.ball.x - q.x, z = m.ball.z - q.z, d = Math.hypot(x, z) || 1; i.mx = x / d; i.mz = z / d; m.step(i); }
        if (/adelantado/.test(m.notice?.sub ?? '')) { called++; assert.equal(m.pen?.team, 1); }
    }
    assert.ok(called);
});
/** Uno solo, corriendo a fondo hacia el ingoal rival, con los demás lejos y quietos. */
const runner = (seed = 3) => {
    const s = make(seed), { m, g, at } = s, c = m.bodies[9], i = emptyInput();
    clear(m, -at * 48); m.bodies.forEach((b) => { if (b !== c) b.lock = 99; });
    c.x = -at * 25; c.z = 0; g.give(c); m.ctl = c.i; i.mx = at; i.sprint = true;
    for (let k = 0; k < 90; k++) m.step(i);
    return { ...s, c, i };
};
const boot = (m: RugbyMatch, i: Input, frames: number) => { for (let k = 0; k < frames; k++) { feed(i.b, true); m.step(i); } feed(i.b, false); m.step(i); feed(i.b, false); };
test('el rastrón rueda corto: más apretado, más lejos, y nunca se va', () => {
    const roll = (frames: number) => { const { m, i, at } = runner(), z = () => m.ball.x * at; boot(m, i, frames); const from = z(); i.mx = -at; for (let k = 0; k < 300 && m.phase === 'play'; k++) m.step(i); return z() - from; };
    const short = roll(3), long = roll(14);
    assert.ok(short > 13 && short < 19, `${short}`); assert.ok(long > short + 2 && long < 25, `${long}`);
});
test('el rastrón se adelanta, parado y en carrera: no le queda en los pies al que patea', () => {
    const ahead = (frames: number, still = false) => { const { m, i, c, at } = runner(); if (still) { i.mx = 0; for (let k = 0; k < 60; k++) m.step(i); } boot(m, i, frames); i.mx = at; let far = 0; for (let k = 0; k < 300 && m.ball.holder < 0 && m.phase === 'play'; k++) { far = Math.max(far, (m.ball.x - c.x) * at); m.step(i); } assert.equal(m.ball.holder, c.i, 'la vuelve a tener'); return far; };
    for (const still of [false, true]) { const short = ahead(3, still), long = ahead(14, still); assert.ok(short > 3.5 && short < 6, `${short}`); assert.ok(long > short + 1.5 && long < 9, `${long}`); }
});
test('de cada salida, casi todas se juegan: el knock-on antes del primer ruck es raro', () => {
    let drops = 0, all = 0;
    for (let s = 0; s < 260; s++) {
        const { m, g } = make(s), i = emptyInput(), t = (s % 2) as Side; m.score[0] = m.score[1] = 0;
        (g as unknown as { setRestart(t: Side, x: number, d: boolean): void }).setRestart(t, 0, false);
        const was = m.stats[0].d + m.stats[1].d; for (let k = 0; k < 40; k++) { feed(i.b, t === 0 && k < 34); m.step(i); } feed(i.b, false); m.step(i); feed(i.b, false);
        for (let k = 0; k < 900 && ['restart', 'play'].includes(m.phase); k++) { const c = m.ball.holder >= 0 ? m.bodies[m.ball.holder] : null; i.mx = c?.team === 0 ? m.att(0) : 0; i.sprint = !!c; m.step(i); if (m.stats[0].d + m.stats[1].d > was) break; }
        all++; if (m.stats[0].d + m.stats[1].d > was) drops++;
    }
    assert.ok(drops < all * 0.09, `${drops} de ${all}`);
});
test('apretar Patear sin parar no deja afuera al rival: la pelota se la puede quedar', () => {
    let tries = 0, theirs = 0; const N = 60;
    for (let s = 0; s < N; s++) {
        const { m } = ruck(s, 0), i = emptyInput(), at = m.att(0), had = m.score[0];
        for (let k = 0; k < 1500; k++) {
            const c = m.bodies[m.ctl], loose = m.phase === 'play' && m.ball.holder < 0, hold = m.ball.holder >= 0 ? m.bodies[m.ball.holder].team : -1;
            if (m.score[0] > had) { tries++; break; } if (hold === 1) { theirs++; break; }
            if (!['play', 'ruck', 'base'].includes(m.phase)) break;
            const d = Math.hypot(m.ball.x - c.x, m.ball.z - c.z) || 1; i.sprint = true;
            i.mx = loose ? (m.ball.x - c.x) / d : at; i.mz = loose ? (m.ball.z - c.z) / d : 0;
            feed(i.b, m.phase === 'play' && m.ball.x * at < 44 && k % 6 < 3); feed(i.a, hold === 0 && c.x * at > 50 && k % 8 < 2); feed(i.c, m.phase === 'base' && k % 20 < 3); m.step(i);
        }
    }
    assert.ok(tries < N * 0.2, `${tries} tries de ${N}`); assert.ok(theirs > N * 0.5, `${theirs} de ${N} la levanta el rival`);
});
test('patear no frena al que patea ni le saca el control', () => {
    for (const frames of [3, 14, 45]) {
        const { m, i, c } = runner(), before = Math.hypot(c.vx, c.vz); let low = before;
        for (let k = 0; k < frames; k++) { feed(i.b, true); m.step(i); low = Math.min(low, Math.hypot(c.vx, c.vz)); }
        feed(i.b, false); m.step(i); feed(i.b, false);
        for (let k = 0; k < 40 && m.ball.holder < 0; k++) { assert.equal(m.ctl, c.i); m.step(i); low = Math.min(low, Math.hypot(c.vx, c.vz)); }
        assert.ok(low > before * 0.93, `${frames}: de ${before} a ${low}`);
    }
});
test('el rastrón se puede volver a patear en carrera, y si no se pide la levanta', () => {
    const { m, i, c, at } = runner(); boot(m, i, 6); let again = 0;
    for (let n = 0; n < 2; n++) {
        for (let k = 0; k < 20; k++) m.step(i);
        assert.equal(m.buttons[1], 'Patear'); const kick = () => (m as unknown as { kick: { x0: number } | null }).kick, was = kick();
        for (let k = 0; k < 150 && kick() === was && m.ball.holder < 0; k++) { feed(i.b, k % 12 < 3); m.step(i); }
        feed(i.b, false); m.step(i); feed(i.b, false); if (m.ball.holder < 0 && kick() !== was) again++;
    }
    assert.equal(again, 2); assert.equal(m.ctl, c.i); assert.ok((m.ball.x - c.x) * at > 0, 'le quedó adelante');
    for (let k = 0; k < 240 && m.ball.holder < 0; k++) { i.mz = Math.max(-1, Math.min(1, (m.ball.z - c.z) / 2)); m.step(i); }
    assert.equal(m.ball.holder, c.i);
});

/* ---------- lo que pidieron los que lo probaron ---------- */
const lineout = (seed: number, team: Side, jump: 'bien' | 'mal' | 'nada') => {
    const { m } = make(seed, 'normal'), i = emptyInput(), x = m as unknown as { setLine(t: Side, x: number, s: number): void };
    x.setLine(team, 0, 1); let hit = false;
    for (let k = 0; k < 900 && m.phase === 'line'; k++) {
        if (m.choices && m.pt > 0.3) m.choose('1');
        const q = m.meter; let now = false;
        if (q && !hit && jump !== 'nada') { now = jump === 'bien' ? q.v > (q.lo! + q.hi!) / 2 : q.v > 0.2; hit = now; }
        feed(i.a, now); m.step(i);
    }
    return m;
};
test('en el line el salto a tiempo gana más pelotas, con saque propio y ajeno', () => {
    const won = (team: Side, how: 'bien' | 'mal' | 'nada') => { let n = 0; for (let s = 0; s < 150; s++) { const m = lineout(s, team, how); if (m.phase === 'base' && m.poss === 0) n++; } return n; };
    for (const t of [0, 1] as Side[]) { const a = won(t, 'bien'), b = won(t, 'nada'), c = won(t, 'mal'); assert.ok(a > b && b > c, `${t}: ${a} ${b} ${c}`); }
    assert.ok(won(1, 'bien') > 25, 'el line del rival se puede robar');
});
test('el amague del line muestra a quién marcan y se usa una vez', () => {
    const { m } = make(3, 'normal'), i = emptyInput(); (m as unknown as { setLine(t: Side, x: number, s: number): void }).setLine(0, 0, 1);
    for (let k = 0; k < 30; k++) m.step(i);
    assert.ok(m.choices!.some((c) => c.id === 'amague')); m.choose('amague'); m.step(i);
    assert.ok(!m.choices!.some((c) => c.id === 'amague')); assert.equal(m.choices!.filter((c) => c.hint === 'Ahí te esperan').length, 1);
});
test('el scrum del rival se puede ganar empujando en el verde', () => {
    let won = 0;
    for (let s = 0; s < 100; s++) {
        const { m } = make(s, 'normal'), i = emptyInput(); (m as unknown as { setScrum(t: Side, x: number, z: number): void }).setScrum(1, 0, 0); let was = false;
        for (let k = 0; k < 500 && m.phase === 'scrum'; k++) { const q = m.meter, on = !!q && q.v > q.lo! + 0.1 && q.v < q.hi!; feed(i.a, on && !was); was = on; m.step(i); }
        if (m.poss === 0 || m.pen?.team === 0) won++;
    }
    assert.ok(won > 35 && won < 85, `${won} de 100`);
});
test('finta y choque son dos botones: la finta sin stick busca el lado libre', () => {
    for (const key of ['c', 'e'] as const) {
        const { m, g, at } = make(4), c = m.bodies[11], i = emptyInput(); clear(m, -at * 30); c.x = 0; c.z = 0; g.give(c);
        i.mx = at; i.sprint = true; for (let k = 0; k < 20; k++) m.step(i);
        assert.ok(m.buttons[2].startsWith('Finta') && m.bump.startsWith('Choque'));
        feed(i[key]!, true); m.step(i); assert.equal(c.anim, key === 'c' ? 'step' : 'charge'); assert.equal(c.side !== 0, key === 'c');
    }
});
test('a los palos hay quince segundos para apuntar', () => {
    const { m } = make(2), i = emptyInput(); (m as unknown as { setPlace(k: string, t: Side, x: number, z: number): void }).setPlace('conv', 0, 20 * m.att(0), 5);
    m.step(i); assert.equal(m.meter?.left, 15); for (let k = 0; k < 120; k++) m.step(i); assert.equal(m.meter?.left, 13); for (let k = 0; k < 60 * 13 + 5; k++) m.step(i); assert.equal(m.placeKick!.stage, 1); assert.equal(m.meter?.left, undefined);
});

test('el scrum se arma en orden, queda trabado y se desarma de a poco, sin saltos', () => {
    for (const seed of [3, 8]) {
        const { m } = make(seed, 'normal', -1), i = emptyInput(), x = m as unknown as { setScrum(t: Side, x: number, z: number): void };
        x.setScrum(0, 5, 4);
        const pack = m.bodies.filter((b) => b.num < 8), clock = m.clock, level: number[] = [];
        assert.ok(pack.every((b) => b.anim === 'bind' && b.how === b.num + 1));
        let ball = { ...m.ball }, was = pack.map((b) => ({ x: b.x, z: b.z })), locked = false;
        for (let k = 0; k < 60 * 6 && (m.phase === 'scrum' || (m.phase === 'base' && pack.some((b) => b.anim === 'bind'))); k++) {
            m.step(i); level.push(pack[0].hug);
            // Nadie se teletransporta y la pelota tampoco.
            pack.forEach((b, n) => assert.ok(Math.hypot(b.x - was[n].x, b.z - was[n].z) < 0.2, `salta el ${b.num + 1}`));
            if (m.phase === 'scrum') assert.ok(Math.hypot(m.ball.x - ball.x, m.ball.z - ball.z) < 0.4, 'salta la pelota');
            if (m.phase === 'scrum' && k === 90) assert.equal(m.clock, clock, 'el reloj espera a que se arme');
            if (m.phase === 'scrum' && k === 130) {
                locked = true;
                // Trabados: abajo del todo, y cada uno mirando al rival.
                for (const b of pack) { assert.ok(b.hug > 0.99); assert.ok(Math.cos(b.dir) * m.att(b.team) > 0.9); }
                const front = (t: Side) => pack.filter((b) => b.team === t && b.num < 3), gap = Math.abs(front(0)[0].x - front(1)[0].x);
                assert.ok(gap > 1.1 && gap < 1.6, `entre primeras líneas ${gap}`);
            }
            ball = { ...m.ball }; was = pack.map((b) => ({ x: b.x, z: b.z }));
        }
        assert.ok(locked); assert.ok(level.slice(0, 95).every((v, n, l) => !n || v >= l[n - 1] - 1e-9), 'baja, no sube y baja');
    }
});

test('despacio se mueve mirando la pelota, y corriendo mira para donde va', () => {
    const { m } = make(5, 'normal', -1), i = emptyInput(); let slow = 0, back = 0, fast = 0, ahead = 0;
    for (let k = 0; k < 60 * 120 && !m.over; k++) {
        if (m.phase === 'half') m.resume(); m.step(i); if (m.phase !== 'play') continue;
        for (const b of m.bodies) {
            const sp = Math.hypot(b.vx, b.vz), dx = m.ball.x - b.x, dz = m.ball.z - b.z, d = Math.hypot(dx, dz);
            if (b.anim !== 'move' || b.out > 0 || b.lock > 0 || b.i === m.ball.holder) continue;
            if (sp < 2 && d > 2 && d < 25) { slow++; if ((Math.cos(b.dir) * dx + Math.sin(b.dir) * dz) / d < -0.2) back++; }
            if (sp > 6) { fast++; if ((Math.cos(b.dir) * b.vx + Math.sin(b.dir) * b.vz) / sp > 0.7) ahead++; }
        }
    }
    assert.ok(slow > 1000 && back / slow < 0.12, `de espaldas ${back / slow}`); assert.ok(fast > 1000 && ahead / fast > 0.9, `corriendo derecho ${ahead / fast}`);
});

test('la barra del ruck dice los hombres de cada uno y se inclina para el que empuja más', () => {
    let seen = 0, lean = 0;
    for (let s = 0; s < 40; s++) for (const human of [0, 1] as Side[]) {
        const { m } = make(s, 'normal', human), g = m as unknown as Inside & { inRuck(t: Side): Body[]; weight(l: Body[]): number }, at = m.att(human), c = m.bodies[human * 15 + 11], d = m.bodies[(1 - human) * 15 + 12];
        m.bodies.forEach((b, k) => { b.x = b.team === human ? -at * 3 : at * 4; b.z = ((k % 15) - 7) * 1.4; });
        c.x = 0; c.z = 0; d.x = at * 0.5; d.z = 0; c.lock = d.lock = 1.6; m.poss = human; g.setRuck(c); m.ruck!.fish = 99;
        // La barra se calcula en medio del paso: tiene que coincidir con lo que había justo antes o justo después.
        const i = emptyInput(), look = () => { const a = g.inRuck(0), b = g.inRuck(1); return { men: [a.length, b.length], edge: g.weight(a) - g.weight(b) }; };
        for (;;) {
            const was = look(); m.step(i); if (m.phase !== 'ruck') break;
            const q = m.meter!, now = [was, look()].find((x) => x.men.join() === q.men!.join() && Math.abs(Math.min(0.94, Math.max(0.06, 0.5 + x.edge * 0.13)) - q.v) < 1e-9);
            assert.equal(q.kind, 'mash'); assert.ok(now, `${q.men} y ${q.v} no son los del ruck`); if (now.edge) lean++;
            if (!q.men![human]) assert.equal(q.label, 'Sumá gente o te la roban');
            seen++;
        }
    }
    assert.ok(seen > 1000 && lean > 300, `${seen} y ${lean}`);
});

test('cuando se roba una pelota, el aviso dice por qué y los números son los de verdad', () => {
    const why = new Set<string>();
    for (let s = 0; s < 480; s++) {
        const { m } = ruck(s, 0), g = m as unknown as Inside & { inRuck(t: Side): Body[] }, i = emptyInput();
        // Según la vuelta llegan todos a limpiar, no llega nadie, o llega uno solo contra varios.
        const own = m.ruck!.joined.filter((k) => m.bodies[k].team === 0), late = s % 3 === 0 ? [] : s % 3 === 1 ? own : own.slice(1);
        for (const k of late) m.bodies[k].lock = 9;
        if (s % 3 === 2) { m.ruck!.fish = 99; (g as unknown as { commit(t: Side): boolean }).commit(1); (g as unknown as { commit(t: Side): boolean }).commit(1); }
        let men: [number, number] = [0, 0];
        while (m.phase === 'ruck') { men = [g.inRuck(0).length, g.inRuck(1).length]; m.step(i); }
        if (m.notice?.text !== 'Pelota robada') continue;
        const t = m.notice.sub!; why.add(t.replace(/\d/g, '#').replace(/^La pescó .+/, 'La pescó'));
        const n = /^Eran (\d) contra (\d)$/.exec(t); if (n) assert.ok(+n[1] > +n[2] && Math.abs(+n[1] - men[1]) <= 1 && Math.abs(+n[2] - men[0]) <= 1, `${t} con ${men}`);
        if (t === 'Nadie llegó a limpiar') assert.equal(men[0], 0);
    }
    for (const t of ['La pescó', 'Nadie llegó a limpiar', 'Eran # contra #']) assert.ok(why.has(t), `faltó «${t}»: ${[...why]}`);
});

test('con la pelota esperando, el ruck queda quieto: nadie sigue de largo ni se corre al costado', () => {
    for (let s = 1; s <= 24; s++) for (const attack of [0, 1] as Side[]) {
        const { m } = ruck(s, attack), i = emptyInput(), at = m.att(attack), sumar = s % 3;
        // Se suma gente hasta el final: el último viene corriendo cuando la pelota ya está para salir.
        for (let k = 0; k < 600 && m.phase === 'ruck'; k++) { feed(i.a, sumar > 0 && k % 40 === 39); m.step(i); }
        if (m.phase !== 'base' || m.poss !== attack) continue;
        feed(i.a, false); const r = m.ruck!, was = r.joined.map((j) => ({ ...m.bodies[j] }));
        // El rival la juega cuando quiere: se mira mientras dure. La propia espera hasta cinco segundos.
        for (let k = 0; k < 290 && m.phase === 'base'; k++) {
            m.step(i); if (m.phase !== 'base') break;
            r.joined.forEach((j, n) => {
                const b = m.bodies[j]; if (b.lock > 0) return; const e = `semilla ${s}, ataca ${attack}, paso ${k}, el ${b.num + 1} de ${b.team}`;
                if (was[n].anim === 'bind') assert.ok(Math.hypot(b.x - was[n].x, b.z - was[n].z) < 0.75, `${e}: agarrado y se corrió`);
                assert.ok(Math.hypot(b.x - r.x, b.z - r.z) < 4, `${e}: se fue de largo`);
                if (k > 60) assert.ok((b.x - r.x) * (b.team === attack ? at : -at) < 0.3, `${e}: quedó del otro lado`);
            });
        }
    }
});

test('el que venía de lejos cuando la pelota ya salió vuelve a su línea', () => {
    const { m } = ruck(5, 0), i = emptyInput(); until(m, i, () => m.phase === 'ruck' && m.pt > 0.5);
    const late = m.bodies.find((b) => b.team === 0 && b.num < 8 && b.lock <= 0 && !m.ruck!.joined.includes(b.i))!; late.x = -m.att(0) * 9; late.z = 9; late.vx = m.att(0) * 6; late.vz = -6; m.ruck!.joined.push(late.i); m.ruck!.T = m.pt + 0.1;
    until(m, i, () => m.phase === 'base', 30); assert.ok(!m.ruck!.joined.includes(late.i));
    for (let k = 0; k < 120 && m.phase === 'base'; k++) m.step(i);
    assert.equal(m.phase, 'base'); assert.ok((late.x - m.ball.x) * m.att(0) < -0.5, 'quedó adelantado'); assert.ok(Math.hypot(late.vx, late.vz) < 5);
});

test('sacarse a uno de encima pasa; al tercero casi siempre se cae, y pasar a cuatro es rarísimo', () => {
    /** Uno lanzado, con finta, contra uno atrás de otro: a cuántos deja en el camino. */
    const N = 400, past = [0, 0, 0, 0];
    for (let s = 0; s < N; s++) {
        const { m, g, at } = make(s, 'facil'), c = m.bodies[11]; clear(m, -at * 30); c.x = 0; c.z = 0; c.dir = at > 0 ? 0 : Math.PI;
        for (const k of ['vel', 'fue', 'man', 'res', 'st'] as const) c[k] = 0.9;
        g.give(c); const p = m as unknown as { dodge(c: Body, side: number): void; tryTackle(d: Body, c: Body, b: number): void; tackles(c: Body, i: Input): void; safe: number }, i = emptyInput(); p.safe = 9; p.tackles(c, i);
        for (let k = 0; k < 4; k++) { const d = m.bodies[15 + 5 + k]; for (const q of ['vel', 'fue', 'def', 'res', 'st'] as const) d[q] = 0.5; d.x = c.x + at * 1.1; d.z = c.z; c.vx = at * m.topSpeed(c); p.dodge(c, 1); c.vz = 0; p.tryTackle(d, c, 0); if (m.phase !== 'play' || m.ball.holder !== c.i || c.anim === 'fall') break; past[k]++; }
    }
    const [one, two, three, four] = past; assert.ok(one > N * 0.4, `uno: ${past}`); assert.ok(two > one * 0.35, `dos: ${past}`); assert.ok(three < two * 0.2, `tres: ${past}`); assert.ok(four <= N * 0.01, `cuatro: ${past}`);
});
