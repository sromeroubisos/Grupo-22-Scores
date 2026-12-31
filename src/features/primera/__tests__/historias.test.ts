import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Sport } from '../data/model.ts';
import { advance, askText, autoLineup, decide, ME, newCareer, nextMatch, nextSeason, renewAll, simulateMine, type Career } from '../season/club.ts';
import { DILEMMAS } from '../season/decisions.ts';
import { HISTORIAS } from '../season/historias.ts';

const kit = { a: '#14203a', b: '#ffd23f', shorts: '#14203a', pattern: 'aros' as const };
const club = (sport: Sport, seed = 5) => newCareer({ sport, gender: 'm', seed, club: { id: ME, name: 'Prueba', short: 'PRU', kit, level: 50, gender: 'm', group: 'propio' } });
const day = (c: Career): Career => { if (!nextMatch(c)) return advance(c, null); const q = autoLineup(c), r = simulateMine(q); return advance({ ...q, rng: r.rng }, r.played); };
const at = (id: string) => DILEMMAS.find((d) => d.id === id)!;
/** Una carrera con esa lesión y esa charla abierta. */
const herido = (inj: number, id: string, seed = 5) => { const c = structuredClone(club('rugby', seed)), p = c.squad[3]; p.inj = inj; c.ask = { id, pid: p.id }; c.credits = 99999; return { c, pid: p.id }; };
const de = (c: Career, pid: string) => c.squad.find((p) => p.id === pid)!;

test('una lesión larga sigue unas fechas después, en la misma temporada', () => {
    const { c, pid } = herido(6, 'les-larga'), n = decide(c, 1), t = n.threads.at(-1)!;
    assert.deepEqual([t.id, t.at, t.day, t.pid], ['les-vuelta', c.season, c.day + 2, pid]);
    const une = day(n); assert.notEqual(une.ask?.id, 'les-vuelta');
    let q = une; for (let i = 0; i < 4 && q.ask?.id !== 'les-vuelta'; i++) q = day(q);
    assert.equal(q.ask?.id, 'les-vuelta'); assert.equal(q.ask?.pid, pid); assert.ok(!askText(q, at('les-vuelta').text).includes('{j}'));
    assert.ok(!q.threads.some((x) => x.id === 'les-vuelta'));
});
test('si ya se curó, la charla de la lesión no llega', () => {
    const { c, pid } = herido(6, 'les-larga'), n = decide(c, 1); de(n, pid).inj = 0;
    let q = n; for (let i = 0; i < 5; i++) { q = day(q); if (q.ask) assert.notEqual(q.ask.id, 'les-vuelta'); de(q, pid).inj = 0; }
});
test('apurar la vuelta: o juega la próxima o recae y es peor', () => {
    const seen = new Set<number>();
    for (let s = 1; s < 30; s++) { const { c, pid } = herido(4, 'les-vuelta', s), n = decide(c, 1), p = de(n, pid); seen.add(p.inj); assert.ok(p.inj === 0 || p.inj === 6); if (p.inj) assert.ok(p.pot <= de(c, pid).pot); }
    assert.equal(seen.size, 2);
    const { c, pid } = herido(4, 'les-vuelta'); assert.equal(de(decide(c, 0), pid).inj, 4);
    const w = herido(4, 'les-larga'), d = decide(w.c, 0); assert.equal(de(d, w.pid).inj, 3); assert.ok(d.credits < w.c.credits);
});
test('el representante llama y después manda la oferta: aceptarla lo saca del club', () => {
    const c = { ...structuredClone(club('hockey')), ut: null } as Career, pid = c.squad[2].id; c.ask = { id: 'of-llamado', pid }; const n = decide(c, 0); assert.equal(n.threads.at(-1)!.id, 'of-oferta');
    let q = n; for (let i = 0; i < 4 && q.ask?.id !== 'of-oferta'; i++) q = day(q);
    assert.equal(q.ask?.id, 'of-oferta'); const f = decide(q, 0); assert.ok(f.credits > q.credits); assert.ok(!f.squad.some((p) => p.id === pid));
});
test('las historias salen en las temporadas, sin repetirse y siempre igual con la misma semilla', () => {
    const own = new Set(HISTORIAS.map((d) => d.id));
    const run = (sport: Sport, seed: number) => { let c: Career = { ...club(sport, seed), ut: null }, n = 0; const ids: string[] = []; for (let y = 0; y < 3; y++) { n = 0; while (!c.closed && n++ < 60) { if (c.ask) { ids.push(c.ask.id); c = decide(c, c.ask.id === 'of-oferta' ? 2 : ids.length % 2); c = { ...c, ask: null }; } c = day(c); } assert.equal(new Set(c.asked).size, c.asked.length); c = nextSeason(renewAll(c, 2)); assert.ok(!c.threads.some((t) => t.id.startsWith('les-'))); } return { ids, c }; };
    const all = [1, 2, 3, 4].flatMap((s) => [run('rugby', s), run('hockey', s)]), seen = all.flatMap((r) => r.ids);
    assert.ok(new Set(seen.filter((i) => own.has(i))).size >= 6, [...new Set(seen)].join()); assert.ok(seen.filter((i) => own.has(i)).length < seen.length * 0.75);
    assert.deepEqual(run('rugby', 2).c, all[2].c); assert.deepEqual(JSON.parse(JSON.stringify(all[0].c)), all[0].c);
});
