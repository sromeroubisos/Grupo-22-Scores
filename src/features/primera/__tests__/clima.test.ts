import assert from 'node:assert/strict';
import test from 'node:test';
import { defaultTactics, makeSquad, type MatchTeam } from '../data/model.ts';
import { emptyInput, windOf, type MatchOptions } from '../match/core.ts';
import { chanceDeLluvia, climaDe, mesDe } from '../match/clima.ts';
import { HockeyMatch } from '../match/hockey.ts';
import { RugbyMatch } from '../match/rugby.ts';

const team = (id: string, sport: 'rugby' | 'hockey' = 'rugby'): MatchTeam => {
    const tactics = defaultTactics(sport);
    return { id, name: id, short: id, kit: { a: '#ffffff', b: '#000000', shorts: '#000000', pattern: 'liso' }, players: makeSquad(sport, id, 70, 'm', tactics.formation), tactics, stadium: 1 };
};
const match = (seed: number, more: Partial<MatchOptions> = {}): any => new RugbyMatch(team(`A${seed}`), team(`B${seed}`), { seed, seconds: 360, difficulty: 'normal', human: -1, ...more });
/** Juega solo hasta el final y va anotando todo lo que se mueve. */
function trace(m: any): string[] {
    const out: string[] = [], inp = emptyInput();
    for (let s = 0; s < 60 * 1500 && !m.over; s++) { if (m.phase === 'half') m.resume(); m.step(inp); if (s % 20 === 0) out.push([m.rng.state, m.phase, ...m.score, m.ball.x, m.ball.z, ...m.bodies.map((b: any) => b.x)].join('|')); }
    assert.ok(m.over); return out;
}
/** Un equipo patea una sola vez, con el viento que se pida, y se mira dónde pica. `human` 0 es la persona. */
function kick(seed: number, wind: { x: number; z: number }, go: (m: any, c: any) => void, human: 0 | -1 = 0) {
    const m = match(seed, { weather: 'lluvia', human }); Object.assign(m.wind, wind); m.enterPlay();
    const c = m.at(0, 9); c.x = -20 * m.att(0); c.z = 0; m.give(c); go(m, c);
    const aim = { x: m.kick.lx, z: m.kick.lz }; for (let s = 0; s < 400 && !m.kick.bounced; s++) m.fly();
    return { m, aim, x: m.ball.x * m.att(0), z: m.ball.z };
}
const punt = (m: any, c: any) => m.punt(c, 0.8, m.att(0), 0);

test('sin el dato es seco, y en seco no hay viento ni cambia nada', () => {
    const a = match(5), b = match(5, { weather: 'seco' });
    for (const m of [a, b]) { assert.equal(m.wet, false); assert.deepEqual(m.wind, { x: 0, z: 0 }); }
    assert.deepEqual(trace(a), trace(b));
});
test('la misma semilla da el mismo viento, y no le gasta azar al partido', () => {
    assert.deepEqual(windOf(77), windOf(77)); assert.notDeepEqual(windOf(77), windOf(78));
    const wet = match(77, { weather: 'lluvia' }), dry = match(77);
    assert.equal(wet.wet, true); assert.deepEqual(wet.wind, windOf(77)); assert.equal(wet.rng.state, dry.rng.state);
    const l = Array.from({ length: 3000 }, (_, s) => { const w = windOf(s); return Math.hypot(w.x, w.z); }), mid = l.filter((v) => v > 4).length / l.length;
    assert.ok(Math.max(...l) <= 6 && Math.min(...l) >= 1.2); assert.ok(mid > 0.12 && mid < 0.21, `${mid}`);
});
test('un partido con lluvia termina, y con la misma semilla sale igual', () => {
    assert.deepEqual(trace(match(9, { weather: 'lluvia' })), trace(match(9, { weather: 'lluvia' })));
    const m = match(9, { weather: 'lluvia' }), was = { ...m.wind }; trace(m); assert.deepEqual(m.wind, was); assert.equal(m.flip, true);
});
test('a favor llega más lejos que en contra, cruzado se corre, y pica donde se dijo', () => {
    for (let g = 0; g < 6; g++) {
        const at = match(g).att(0), calm = kick(g, { x: 0, z: 0 }, punt), back = kick(g, { x: 5 * at, z: 0 }, punt), face = kick(g, { x: -5 * at, z: 0 }, punt), side = kick(g, { x: 0, z: 5 }, punt);
        assert.ok(back.x > calm.x + 2.5 && face.x < calm.x - 2.5, `${back.x} ${calm.x} ${face.x}`); assert.ok(side.z > calm.z + 2.5 && side.z < calm.z + 8);
        for (const k of [back, face, side]) assert.ok(Math.hypot(k.x - k.aim.x * at, k.z - k.aim.z) < 0.9, 'el que recibe va adonde cae');
    }
});
test('cuanto más tiempo en el aire, más se corre; el rastrón, nada', () => {
    const w = { x: 0, z: 5 }, off = (go: (m: any, c: any) => void) => kick(3, w, go).z - kick(3, { x: 0, z: 0 }, go).z;
    const short = off((m, c) => m.punt(c, 0.3, m.att(0), 0)), long = off(punt), high = off((m, c) => m.punt(c, 0.8, m.att(0), 0, true));
    assert.ok(short < long && long < high, `${short} ${long} ${high}`);
    const roll = (wind: { x: number; z: number }) => { const m = match(3, { weather: 'lluvia', human: 0 }); Object.assign(m.wind, wind); m.enterPlay(); const c = m.at(0, 9); m.give(c); m.grubber(c, 0, 15); for (let s = 0; s < 60; s++) m.fly(); return [m.ball.x, m.ball.z]; };
    assert.deepEqual(roll(w), roll({ x: 0, z: 0 }));
});
test('el círculo de la persona no lo tiene en cuenta; la máquina corrige y casi no pierde precisión', () => {
    const m = match(4, { weather: 'lluvia', human: 0 }), c = m.at(0, 9), was = m.landing(c, 0.8, 0.2); Object.assign(m.wind, { x: 6, z: 6 }); assert.deepEqual(m.landing(c, 0.8, 0.2), was);
    const miss = (z: number, human: 0 | -1) => { let v = 0; for (let g = 0; g < 80; g++) v += Math.abs(kick(g, { x: 0, z }, punt, human).z) / 80; return v; };
    const calm = miss(0, -1), cpu = miss(5, -1), you = miss(5, 0);
    assert.ok(cpu < calm + 1, `la máquina erra ${cpu.toFixed(2)} contra ${calm.toFixed(2)} sin viento`); assert.ok(you > cpu + 1.5, `sin corregir ${you.toFixed(2)}`);
});
test('el drop de la máquina entra casi lo mismo con viento cruzado', () => {
    const good = (z: number) => { let n = 0; for (let g = 0; g < 150; g++) { const m = match(g, { weather: 'lluvia' }); Object.assign(m.wind, { x: 0, z }); m.enterPlay(); const c = m.at(0, 9), at = m.att(0); c.x = 26 * at; c.z = 6; for (const b of m.bodies) if (b.team === 1) b.x = -40 * at; m.give(c); m.strike(c, Math.min(0.86, Math.max(0.3, Math.hypot(24, 6) / 52)) + 0.065); let r: boolean | null = null; for (let s = 0; s < 300 && r === null && !m.kick.bounced; s++) r = m.fly(); n += Number(r === true); } return n / 150; };
    const calm = good(0), wind = good(5); assert.ok(calm > 0.4 && wind > calm - 0.15, `${wind} contra ${calm}`);
});
test('el pase largo mojado se cae bastante más que el seco; el corto, casi igual', () => {
    // Un pase solo, sin nadie cerca, muchas veces: contarlos en partidos enteros depende de la suerte de cada uno.
    const drops = (weather: 'seco' | 'lluvia', far: number) => { let n = 0; for (let g = 0; g < 400; g++) {
        const m = match(g, { weather }); m.enterPlay(); const at = m.att(0), c = m.at(0, 9), r = m.at(0, 12), ko = m.knockOn; let fell = 0; m.knockOn = function (...a: any[]) { fell = 1; return ko.apply(this, a); };
        for (const b of m.bodies) if (b.team === 1) b.x = 45 * at; c.x = 0; c.z = -10; r.x = -2 * at; r.z = -10 + far; m.give(c); m.throwTo(c, r);
        for (let s = 0; s < 120 && !fell && m.ball.holder !== r.i; s++) m.step(emptyInput()); n += fell; } return n; };
    const [dl, wl, ds, ws] = [drops('seco', 16), drops('lluvia', 16), drops('seco', 6), drops('lluvia', 6)], all = JSON.stringify({ dl, wl, ds, ws });
    assert.ok(wl > dl + 8 && wl < 60, all); assert.ok(ws < ds + 10 && ws < wl, all);
});
test('con lluvia se patea más y se hacen menos tries, sin que sea un festival', () => {
    const N = 12, sum = (weather: 'seco' | 'lluvia') => { const v = { ko: 0, kicks: 0, tries: 0 }; for (let g = 0; g < N; g++) { const m = match(1000 + g, { weather }), ko = m.knockOn, launch = m.launch; m.knockOn = function (...a: any[]) { v.ko++; return ko.apply(this, a); }; m.launch = function (...a: any[]) { if (a[0] === 'punt') v.kicks++; return launch.apply(this, a); }; trace(m); v.tries += m.scores.filter((k: any) => k.kind === 'Try').length; } return v; };
    const dry = sum('seco'), wet = sum('lluvia'), all = JSON.stringify({ dry, wet });
    assert.ok(wet.ko < dry.ko * 3 && wet.ko / N < 7, all); assert.ok(wet.kicks > dry.kicks * 1.15, all); assert.ok(wet.tries / N > 3 && wet.tries < dry.tries, all);
});
test('en hockey el viento solo corre la bocha que va por el aire, y poco', () => {
    const lob = (wind: { x: number; z: number }) => { const m: any = new HockeyMatch(team('HA', 'hockey'), team('HB', 'hockey'), { seed: 3, seconds: 240, difficulty: 'normal', human: -1, weather: 'lluvia' }); Object.assign(m.wind, wind); for (const b of m.bodies) if (b.team === 1) b.x = 40; const c = m.at(0, 5), q = m.at(0, 8); c.x = -10; c.z = 0; m.give(c); m.lob(c, { q, x: 12, z: 0, T: 1.5 }); assert.ok(m.air); const to = m.air.z; while (m.ball.y > 0.05 || m.ball.vy > 0) m.roll(); return { z: m.ball.z, to }; };
    const calm = lob({ x: 0, z: 0 }), side = lob({ x: 0, z: 5 }); assert.ok(side.z > calm.z + 0.3 && side.z < calm.z + 1.2, `${side.z} ${calm.z}`); assert.ok(Math.abs(side.z - side.to) < 0.4);
});

const cita = { seed: 11, season: 1, round: 4, rounds: 18, home: 'club-x', land: 'IRL' };
test('el clima de una fecha es siempre el mismo y cambia de una a otra', () => {
    assert.equal(climaDe(cita), climaDe({ ...cita }));
    const year = (seed: number) => Array.from({ length: 18 }, (_, round) => climaDe({ ...cita, seed, round })[0]).join('');
    assert.equal(year(11), year(11)); assert.ok(new Set([1, 2, 3, 4, 5].map(year)).size > 3);
    const one = Array.from({ length: 40 }, (_, k) => climaDe({ ...cita, home: `club-${k}` })); assert.ok(one.includes('seco') && one.includes('lluvia'), 'en la misma fecha no llueve en todas las canchas');
});
test('llueve según dónde y cuándo', () => {
    const rate = (land: string, zone?: string) => { let n = 0; for (let seed = 0; seed < 200; seed++) for (let round = 0; round < 18; round++) n += Number(climaDe({ seed, season: 1, round, rounds: 18, home: 'x', land, zone }) === 'lluvia'); return n / 3600; };
    const ba = rate('ARG', 'Buenos Aires'), cba = rate('ARG', 'Córdoba'), wal = rate('WAL'), nzl = rate('NZL');
    assert.ok(ba > 0.12 && ba < 0.2, `${ba}`); assert.ok(cba < ba * 0.7, `${cba}`); assert.ok(wal > ba && nzl > ba && wal < 0.32, `${wal} ${nzl}`);
    assert.ok(chanceDeLluvia('ARG', 0, 'Córdoba') > chanceDeLluvia('ARG', 6, 'Córdoba') * 3);
});
test('las fechas caen en la temporada de cada lado del mundo, y un país sin datos no rompe nada', () => {
    assert.deepEqual([mesDe('ARG', 0, 18), mesDe('ARG', 17, 18)], [2, 9]); assert.deepEqual([mesDe('FRA', 0, 26), mesDe('FRA', 25, 26)], [8, 4]); assert.equal(mesDe('ARG', 0, 1), 6);
    for (const land of ['POL', 'TGA', 'PER', 'BOT', 'QAT', 'CRC', '', 'ZZZ']) for (let m = 0; m < 12; m++) { const p = chanceDeLluvia(land, m); assert.ok(p >= 0 && p <= 0.6, `${land} ${m} ${p}`); }
});
