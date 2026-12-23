import { closeYear, field, formOf, LANDS, openCupos, playCopa, rollYear, landOf, lift } from '../../src/features/primera/season/cupos';
import { findClub } from '../../src/features/primera/data/model';
import { createRng } from '../../src/features/career/engine/random';
const Y = 25, S = 30, at = [5, 10, 15, 25], avg: Record<number, Record<string, number[]>> = {}; let champ: Record<string, number> = {}, early = 0, moves = 0, t0 = Date.now(), qf = [0, 0], minA = 99;
for (let s = 0; s < S; s++) { let q = openCupos(); for (let y = 1; y <= Y; y++) {
  if (y <= 3 || y >= 23) { const lvl = (id: string) => findClub('rugby', id)!.level + lift(q, id); const p = playCopa(field(q, 'lib', `${s}:${y}`), lvl, createRng(s * 99 + y)); const ko = p.results.slice(-7).flatMap((r) => [r.h, r.a]); const four = p.results.slice(48 + 8, 48 + 12).flatMap((r) => [r.h, r.a]); qf[y <= 3 ? 0 : 1] += four.filter((id) => landOf(id) !== 'ARG').length / (S * 3); void ko; }
  q = rollYear(q, y, 'x' + s, 'ZZZ', { won: 0, lost: 0 }); if (!q.news[0].startsWith('Los lug')) moves += q.news.length;
  const sum = (k: 'lib' | 'sud') => LANDS.reduce((v, l) => v + q.now[k][l], 0); if (sum('lib') !== 32 || sum('sud') !== 32) throw new Error('suma'); minA = Math.min(minA, q.now.lib.ARG);
  const c = q.champs[0]; const k = y <= 5 ? 'a1-5' : y <= 15 ? 'a6-15' : 'a16-25'; champ[k + ' ' + (field(openCupos(), 'lib').some((id) => landOf(id) === 'ARG' && findClub('rugby', id)!.name === c.lib) || field(openCupos(), 'sud').some((id) => landOf(id) === 'ARG' && findClub('rugby', id)!.name === c.lib) ? 'ARG' : 'otro')] = (champ[k + ' ' + (field(openCupos(), 'lib').some((id) => landOf(id) === 'ARG' && findClub('rugby', id)!.name === c.lib) || field(openCupos(), 'sud').some((id) => landOf(id) === 'ARG' && findClub('rugby', id)!.name === c.lib) ? 'ARG' : 'otro')] ?? 0) + 1;
  if (at.includes(y)) for (const l of LANDS) ((avg[y] ??= {})[l] ??= []).push(q.now.lib[l] * 100 + q.now.sud[l]);
  if (s === 0 && (y % 4 === 0)) console.log(y, LANDS.map((l) => `${l} ${q.now.lib[l]}/${q.now.sud[l]}`).join('  '), q.news.join(' '), 'crece', LANDS.map((l) => q.grow[l].toFixed(0)).join(' '));
} }
for (const y of at) console.log('año', y, LANDS.map((l) => { const v = avg[y][l], m = (f: (x: number) => number) => (v.reduce((a, x) => a + f(x), 0) / v.length).toFixed(1), L = v.map((x) => Math.floor(x / 100)); return `${l} ${m((x) => Math.floor(x / 100))}(${Math.min(...L)}-${Math.max(...L)})/${m((x) => x % 100)}`; }).join('  '));
console.log(champ, 'no argentinos en cuartos', qf.map((x) => x.toFixed(2)), 'movimientos por año', (moves / S / Y).toFixed(2), 'mín ARG', minA, Date.now() - t0, 'ms');
