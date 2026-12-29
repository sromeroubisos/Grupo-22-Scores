/**
 * La Intermedia y la Preintermedia de los clubes, para `squads.inferiores.generated.ts`, y la Primera de los que no la tenían.
 *   node scripts/primera/planteles-inferiores.mjs <carpeta con forma.json y menores.txt> <copia sin cambiar de squads.clubs> <complemento> [--escribir]
 * Salen de las formaciones de 2026 en nuestra base: nombre y puesto, nada más. Quedan afuera los que en la base aparecen en
 * juveniles. Al juego va la inicial con el apellido cambiado (`limar`); el nombre de verdad queda solo en el complemento, que no
 * va al repo. Cada uno está en una sola división: la más alta en la que jugó.
 */
import fs from 'node:fs'; import path from 'node:path';
import { limar } from '../../src/features/primera/data/apellidos.ts'; import { RUGBY_ROWS } from '../../src/features/primera/data/clubs.generated.ts'; import { CLUB_SQUADS } from '../../src/features/primera/data/squads.clubs.generated.ts'; import { WORLD_SQUADS } from '../../src/features/primera/data/squads.generated.ts'; import { SRA_SQUADS } from '../../src/features/primera/data/sra2027.ts';
const [DIR, COPIA, PACK] = process.argv.slice(2), forma = JSON.parse(fs.readFileSync(path.join(DIR, 'forma.json'), 'utf8')), menores = new Set(fs.readFileSync(path.join(DIR, 'menores.txt'), 'utf8').split(' '));
const DATA = 'src/features/primera/data/', ORDER = ['PI', 'HO', 'SL', 'TL', 'MS', 'AP', 'CE', 'WI', 'FB'], XV = ['PI', 'HO', 'PI', 'SL', 'SL', 'TL', 'TL', 'TL', 'MS', 'AP', 'WI', 'CE', 'CE', 'WI', 'FB'];
const NEED = { PI: 2, HO: 1, SL: 2, TL: 3, MS: 1, AP: 1, CE: 2, WI: 2, FB: 1 }, FULL = { PI: 4, HO: 2, SL: 3, TL: 4, MS: 2, AP: 2, CE: 3, WI: 2, FB: 1 }, CAP = { PI: 5, HO: 3, SL: 4, TL: 6, MS: 2, AP: 2, CE: 4, WI: 3, FB: 2 };
/** Los de cada puesto en una división de treinta: el mismo cupo que `season/planteles.ts`. */
const CUPO = { PI: 5, HO: 3, SL: 4, TL: 5, MS: 3, AP: 2, CE: 3, WI: 3, FB: 2 };
const NEAR = { FB: ['WI', 'AP', 'CE'], WI: ['FB', 'CE'], CE: ['WI', 'FB', 'AP'], AP: ['FB', 'CE', 'MS'], MS: ['AP', 'WI'], SL: ['TL'], TL: ['SL', 'HO'], HO: ['PI', 'TL'], PI: ['HO', 'SL'] };
const WORD = [[/pilar|prop/i, 'PI'], [/hooker/i, 'HO'], [/segunda|lock/i, 'SL'], [/tercera|ala|octavo|flanker|8/i, 'TL'], [/medio scrum|medio mel|scrum/i, 'MS'], [/apertura|fly/i, 'AP'], [/centro|centre/i, 'CE'], [/wing/i, 'WI'], [/full/i, 'FB']], BENCH = { 16: 'HO', 17: 'PI', 18: 'PI', 19: 'SL', 20: 'TL', 21: 'MS', 22: 'AP', 23: 'CE' };
const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, ''), hash = (s) => { let h = 7; for (const c of s) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; return (h ^ (h >>> 15)) >>> 0; };
const cap = (w) => (w === w.toUpperCase() && w.length > 2 || w === w.toLowerCase() ? w.toLowerCase().replace(/(^|[-'’])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()) : w);
const tidy = (s) => (s ?? '').replace(/\(.*?\)/g, ' ').replace(/['´`]/g, '’').replace(/[/,;|":\\.]/g, ' ').replace(/\s+/g, ' ').trim().split(' ').map(cap).join(' ').replace(/\b([DO]’)(\p{Ll})/gu, (_, q, l) => q + l.toUpperCase());
const PART = /^(de|del|di|da|la|las|los|van|von|der|den|du|le|san|santa|mc|mac|o’|dos|ten|st|saint)$/i;
const lead = new Map(), tail = new Map(), up = (m, k) => m.set(k, (m.get(k) ?? 0) + 1), people = new Set();
for (const m of forma) for (const [, n] of m.l) people.add(tidy(n));
for (const n of people) { const w = n.split(' '); if (w.length < 2) continue; up(lead, plain(w[0])); up(tail, plain(w.at(-1))); }
const pila = (w) => ['cruz', 'maria', 'jose', 'jesus', 'angel', 'ignacio', 'manuel', 'pablo', 'bautista'].includes(w) || (lead.get(w) ?? 0) >= 4 && (lead.get(w) ?? 0) > (tail.get(w) ?? 0) * 0.5;
const COMMON = new Set([...tail].sort((a, b) => b[1] - a[1]).slice(0, 60).map(([k]) => k));
function split(n) {
    const w = n.split(' '); if (w.length < 2) return null;
    // Cargado al revés: el apellido adelante y el nombre atrás.
    if (w.length === 2 && (lead.get(plain(w[1])) ?? 0) >= 10 && (lead.get(plain(w[1])) ?? 0) > (tail.get(plain(w[1])) ?? 0) * 5 && (lead.get(plain(w[0])) ?? 0) <= 2) w.reverse();
    let i = 1; while (i < w.length - 1 && pila(plain(w[i]))) i++;
    let j = i; while (j < w.length - 1 && PART.test(w[j])) j++;
    return [w.slice(0, i).join(' '), w.slice(i, COMMON.has(plain(w[j])) ? j + 2 : j + 1).join(' ')];
}
function near1(a, b) { if (a === b) return true; if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; let k = 0; while (k < Math.min(a.length, b.length) - i && a.at(-1 - k) === b.at(-1 - k)) k++; return Math.max(a.length, b.length) - i - k <= 1; }
const raiz = (l) => plain(l.split(' ').filter((q) => !PART.test(q))[0] ?? l);
/* ---------- quién juega en cada división ---------- */
const clubs = new Map(); let young = 0;
for (const m of forma) for (const [pid, name, num, word, start] of m.l) {
    if (menores.has(pid)) { young++; continue; }
    const n = tidy(name), s = /\d|jugador|sin nombre|a confirmar|n n|\bvs\b/i.test(n) ? null : split(n); if (!s || plain(s[1]).length < 3 || !plain(s[0]) || !/^[\p{L}’ -]+$/u.test(s[1])) continue;
    const pos = num >= 1 && num <= 15 ? XV[num - 1] : WORD.find(([re]) => re.test(word ?? ''))?.[1] ?? BENCH[num], w = start || num <= 15 ? 1 : 0.35;
    const c = clubs.get(m.g) ?? clubs.set(m.g, {}).get(m.g), d = (c[m.d] ??= new Map()), key = `${plain(s[0].split(' ')[0])}.${raiz(s[1])}`, p = d.get(key) ?? d.set(key, { names: new Map(), at: {}, w: 0 }).get(key);
    p.names.set(s.join('/'), (p.names.get(s.join('/')) ?? 0) + 1); if (pos) p.at[pos] = (p.at[pos] ?? 0) + w; p.w += w;
}
/** Junta a los que son el mismo con una letra distinta y le pone a cada uno su puesto. */
function lista(d) {
    if (!d) return [];
    for (const [a, p] of d) for (const [b, q] of d) if (a !== b && p.w >= q.w && d.has(a) && d.has(b)) { const [f, x] = a.split('.'), [g, y] = b.split('.'); if (f !== g || !near1(x, y)) continue; p.w += q.w; for (const [k, n] of Object.entries(q.at)) p.at[k] = (p.at[k] ?? 0) + n; d.delete(b); }
    return [...d].map(([key, p]) => { const [first, last] = [...p.names].sort((a, b) => b[1] - a[1] || /[^\x00-\x7f]/.test(b[0]) - /[^\x00-\x7f]/.test(a[0]) || (a[0] < b[0] ? -1 : 1))[0][0].split('/'); return { key, first, last, w: p.w, pos: Object.entries(p.at).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0] }; }).filter((p) => p.pos).sort((a, b) => b.w - a.w || (a.key < b.key ? -1 : 1));
}
function repartir(l, full) { const of = (p) => l.filter((q) => q.pos === p); for (const [p, n] of Object.entries(full)) while (of(p).length < n) { const from = NEAR[p].map(of).find((q) => q.length > full[q[0]?.pos]); if (!from) break; from[Math.min(from.length - 1, full[from[0].pos])].pos = p; } return of; }
/* ---------- cómo se escribe cada uno ---------- */
const pack = JSON.parse(fs.readFileSync(PACK, 'utf8')), dic = new Map(Object.entries(pack.jugadores)), antes = dic.size;
/** La inicial, con un número si en el club ya hay otro igual o si ese apellido cambiado es el de otra persona. */
function corto(p, usados) {
    const i = [...p.first][0].toUpperCase(), now = limar(p.last), real = `${i}/${p.last}`;
    for (let n = 1; ; n++) { const k = `${i}${n > 1 ? n : ''}/${now}`; if (usados.has(k) || (dic.has(k) && dic.get(k) !== real)) continue; usados.add(k); if (now !== p.last) dic.set(k, real); return k; }
}
const level = new Map(RUGBY_ROWS.map((r) => { const q = r.split('|'); return [q[0], Number(q[7])]; })), copia = new Map([...fs.readFileSync(COPIA, 'utf8').matchAll(/^ {4}'([\w-]+)': '\d+:([^\n]*)',\r?$/gmu)].map((m) => [m[1], m[2]]));
const primera = [], bajo = [], falta = [], n = { pri: 0, int: 0, pre: 0 };
for (const [id, c] of [...clubs].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const arriba = new Set(), usados = new Set(), mio = (p) => `${plain([...p.first][0])}.${raiz(p.last)}`;
    for (const q of (copia.get(id) ?? '').split(/[;,]/)) { const [f, l] = q.split('/'); if (l) arriba.add(`${plain(f)}.${raiz(l)}`); }
    for (const t of [CLUB_SQUADS[id] ?? '', WORLD_SQUADS[id] ?? '']) for (const q of t.replace(/^\d+:/, '').split(/[;,]/)) usados.add(q.split('/').slice(0, 2).join('/'));
    if (Object.hasOwn(SRA_SQUADS, id)) falta.push(`${id}: ya tenía plantel propio`);
    if (c.pri && !Object.hasOwn(CLUB_SQUADS, id)) {
        let l = lista(c.pri); if (l.length < 20) falta.push(`${id}: Primera con ${l.length}`); else {
            const L = level.get(id), of = repartir(l, FULL), max = l[0].w; for (const p of l) p.v = (p.w / max) * 4 + (hash(id + p.key) % 5) * 0.4;
            l = ORDER.flatMap((p) => of(p).slice(0, CAP[p])); const first = ORDER.flatMap((p) => l.filter((q) => q.pos === p).slice(0, NEED[p])), by = L - first.reduce((s, p) => s + p.v, 0) / first.length, bench = l.filter((p) => !first.includes(p)), low = bench.length ? L - 4 - bench.reduce((s, p) => s + p.v, 0) / bench.length : 0;
            for (const p of l) arriba.add(mio(p)); n.pri += l.length;
            primera.push(`    '${id}': '${L}:${ORDER.map((p) => l.filter((q) => q.pos === p).map((q, i) => `${corto(q, usados)}/${Math.round(q.v + (i < NEED[p] ? by : low))}/${20 + (hash(`edad${q.key}${id}`) % 13)}/${p === 'AP' && !i ? 'k' : ''}`.replace(/\/+$/, '')).join(',')).join(';')}',`);
        }
    }
    const row = ['int', 'pre'].map((d) => {
        const l = lista(c[d]).filter((p) => !arriba.has(mio(p))); if (l.length < 12) { if (c[d]) falta.push(`${id}: ${d} con ${l.length}`); return ''; }
        const of = repartir(l, CUPO), out = ORDER.map((p) => of(p).slice(0, CUPO[p])); for (const p of out.flat()) arriba.add(mio(p)); n[d] += out.flat().length;
        return out.map((q) => q.map((p) => corto(p, usados)).join(',')).join(';');
    });
    if (row[0] || row[1]) bajo.push(`    '${id}': '${row.join('|')}',`);
}
console.log('primera', primera.length, 'inferiores', bajo.length, 'solo int', bajo.filter((t) => t.endsWith("|',")).length, 'solo pre', bajo.filter((t) => t.includes(": '|")).length, 'gente', JSON.stringify(n), 'juveniles afuera', young, 'KB', Math.round(bajo.join('').length / 1024), Math.round(primera.join('').length / 1024), 'nombres', antes, '→', dic.size); console.log(falta.join('\n'));
if (process.argv.includes('--escribir')) {
    fs.writeFileSync(`${DATA}squads.inferiores.generated.ts`, `/* Apellidos cambiados: scripts/primera/jugadores.mts */
// ARCHIVO GENERADO por scripts/primera/planteles-inferiores.mjs — no editar a mano.
// La Intermedia y la Preintermedia de las formaciones cargadas en G22 Scores en la temporada 2026, separadas por una barra. En cada
// una, los puestos en orden (PI HO SL TL MS AP CE WI FB) y, en cada puesto, inicial/apellido. Sin menores de edad.
export const INFERIORES: Record<string, string> = {
${bajo.join('\n')}
};
`);
    const f = `${DATA}squads.clubs.generated.ts`, t = fs.readFileSync(f, 'utf8'), eol = t.includes('\r\n') ? '\r\n' : '\n', rows = t.split(/\r?\n/), a = rows.findIndex((r) => r.startsWith("    '")), z = rows.findIndex((r) => r === '};');
    rows.splice(a, z - a, ...[...rows.slice(a, z), ...primera].sort((x, y) => (x.slice(0, x.indexOf(':')) < y.slice(0, y.indexOf(':')) ? -1 : 1))); fs.writeFileSync(f, rows.join(eol));
    fs.writeFileSync(PACK, JSON.stringify({ ...pack, jugadores: Object.fromEntries([...dic].sort(([a1], [b1]) => (a1 < b1 ? -1 : 1))) }));
}
