/**
 * Los planteles reales de los clubes, para `squads.clubs.generated.ts`.
 *   node scripts/primera/planteles-clubes.mjs <carpeta con forma.json, afuera.json, mapa-ok.json y menores.txt>
 * Salen de las formaciones de primera de 2026 en nuestra base: nombre y puesto, nada más. No viaja ningún otro dato de la
 * persona: la edad es inventada y la valoración sale del nivel del club y de cuánto jugó. Quedan afuera los que en la base
 * aparecen en juveniles.
 */
import fs from 'node:fs'; import path from 'node:path';
import { RUGBY_ROWS } from '../../src/features/primera/data/clubs.generated.ts'; import { WORLD_SQUADS } from '../../src/features/primera/data/squads.generated.ts'; import { SRA_SQUADS } from '../../src/features/primera/data/sra2027.ts';
const DIR = process.argv[2], read = (f) => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
const forma = read('forma.json'), afuera = read('afuera.json'), mapa = read('mapa-ok.json'), menores = new Set(fs.readFileSync(path.join(DIR, 'menores.txt'), 'utf8').split(' '));
const ORDER = ['PI', 'HO', 'SL', 'TL', 'MS', 'AP', 'CE', 'WI', 'FB'], XV = ['PI', 'HO', 'PI', 'SL', 'SL', 'TL', 'TL', 'TL', 'MS', 'AP', 'WI', 'CE', 'CE', 'WI', 'FB'];
const NEED = { PI: 2, HO: 1, SL: 2, TL: 3, MS: 1, AP: 1, CE: 2, WI: 2, FB: 1 }, FULL = { PI: 4, HO: 2, SL: 3, TL: 4, MS: 2, AP: 2, CE: 3, WI: 2, FB: 1 }, CAP = { PI: 5, HO: 3, SL: 4, TL: 6, MS: 2, AP: 2, CE: 4, WI: 3, FB: 2 };
const NEAR = { FB: ['WI', 'AP', 'CE'], WI: ['FB', 'CE'], CE: ['WI', 'FB', 'AP'], AP: ['FB', 'CE', 'MS'], MS: ['AP', 'WI'], SL: ['TL'], TL: ['SL', 'HO'], HO: ['PI', 'TL'], PI: ['HO', 'SL'] };
/** En el banco el número dice menos: primero lo que diga el puesto escrito. */
const WORD = [[/pilar|prop/i, 'PI'], [/hooker/i, 'HO'], [/segunda|lock/i, 'SL'], [/tercera|ala|octavo|flanker|8/i, 'TL'], [/medio scrum|medio mel|scrum/i, 'MS'], [/apertura|fly/i, 'AP'], [/centro|centre/i, 'CE'], [/wing/i, 'WI'], [/full/i, 'FB']];
const BENCH = { 16: 'HO', 17: 'PI', 18: 'PI', 19: 'SL', 20: 'TL', 21: 'MS', 22: 'AP', 23: 'CE' };
const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, ''), hash = (s) => { let h = 7; for (const c of s) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; return (h ^ (h >>> 15)) >>> 0; };
const cap = (w) => (w === w.toUpperCase() && w.length > 2 || w === w.toLowerCase() ? w.toLowerCase().replace(/(^|[-'’])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()) : w);
const tidy = (s) => (s ?? '').replace(/\(.*?\)/g, ' ').replace(/['´`]/g, '’').replace(/[/,;|":\\]/g, ' ').replace(/\s+/g, ' ').trim().split(' ').map(cap).join(' ').replace(/\b([DO]’)(\p{Ll})/gu, (_, q, l) => q + l.toUpperCase());
const PART = /^(de|del|di|da|la|las|los|van|von|der|den|du|le|san|santa|mc|mac|o’|dos|ten|st|saint)$/i;
/* ---------- nombre y apellido ---------- */
const lead = new Map(), tail = new Map(), up = (m, k) => m.set(k, (m.get(k) ?? 0) + 1), people = new Set();
for (const m of forma) for (const l of [m.H, m.A]) for (const [, n] of l) people.add(tidy(n));
for (const n of people) { const w = n.split(' '); if (w.length < 2) continue; up(lead, plain(w[0])); up(tail, plain(w.at(-1))); }
const pila = (w) => ['cruz', 'maria', 'jose', 'jesus', 'angel', 'ignacio', 'manuel', 'pablo', 'bautista'].includes(w) || (lead.get(w) ?? 0) >= 4 && (lead.get(w) ?? 0) > (tail.get(w) ?? 0) * 0.5;
const COMMON = new Set([...tail].sort((a, b) => b[1] - a[1]).slice(0, 60).map(([k]) => k));
function split(n, local) {
    const w = n.split(' '); if (w.length < 2) return null;
    // Cargado al revés: el apellido adelante y el nombre atrás.
    if (local && w.length === 2 && (lead.get(plain(w[1])) ?? 0) >= 10 && (lead.get(plain(w[1])) ?? 0) > (tail.get(plain(w[1])) ?? 0) * 5 && (lead.get(plain(w[0])) ?? 0) <= 2) w.reverse();
    let i = 1;
    if (local) while (i < w.length - 1 && pila(plain(w[i]))) i++;
    // Un solo apellido, con su partícula. Los muy comunes van con el segundo, que es como se los conoce.
    if (!local) return [w[0], w.slice(1).join(' ')];
    let j = i; while (j < w.length - 1 && PART.test(w[j])) j++;
    return [w.slice(0, i).join(' '), w.slice(i, COMMON.has(plain(w[j])) ? j + 2 : j + 1).join(' ')];
}
/* ---------- quién juega en cada club ---------- */
const rows = new Map(RUGBY_ROWS.map((r) => { const q = r.split('|'); return [q[0], { level: Number(q[7]), name: q[1] }]; })), clubs = new Map();
/** Las que están cargadas con dos nombres y sin apellido. */
const TWO = new Set('ailin ariana belen camilo candela elena ornella mercedes agustina florencia sofia victoria lujan guadalupe milagros rocio soledad antonella micaela abril aylen paula delosangeles delcarmen angeles eugenia stefania delpilar marina ayelen macarena'.split(' '));
/** La misma palabra con una letra de más, de menos o cambiada. */
function near1(a, b) { if (a === b) return true; if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; let k = 0; while (k < Math.min(a.length, b.length) - i && a.at(-1 - k) === b.at(-1 - k)) k++; return Math.max(a.length, b.length) - i - k <= 1; }
function add(id, name, pos, w, when, local, rating) {
    const n = tidy(name), s = /\d|jugador|sin nombre|a confirmar|n n|\bvs\b/i.test(n) ? null : split(n, local); if (!s || plain(s[1]).length < 2 || plain(s[0]).length < 1) return;
    if (id.startsWith('af-') && TWO.has(plain(s[1]))) return;
    const c = clubs.get(id) ?? clubs.set(id, new Map()).get(id), key = `${plain(s[0].split(' ')[0])}.${plain(s[1].split(' ').filter((q) => !PART.test(q))[0] ?? s[1])}`;
    const p = c.get(key) ?? c.set(key, { names: new Map(), at: {}, w: 0, last: '', rate: [] }).get(key);
    p.names.set(s.join('/'), (p.names.get(s.join('/')) ?? 0) + 1); if (pos) p.at[pos] = (p.at[pos] ?? 0) + w; p.w += w; if (when > p.last) p.last = when; if (rating) p.rate.push(Number(rating));
}
const back = new Map(); for (const [id, l] of Object.entries(mapa)) for (const k of l) back.set(k, id);
let young = 0;
for (const m of forma) for (const [k, l] of [[m.h, m.H], [m.a, m.A]]) {
    // Pueyrredón de Mar del Plata tiene partidos cargados con el club de Buenos Aires.
    const id = k === 'pueyrredon' && !/URBA/.test(m.t) ? 'ar-pueyrredon-de-mar-del-plata' : back.get(k); if (!id) continue;
    for (const [pid, name, num, word, start] of l) {
        if (pid && menores.has(pid)) { young++; continue; }
        const said = WORD.find(([re]) => re.test(word ?? ''))?.[1], pos = num >= 1 && num <= 15 ? XV[num - 1] : said ?? BENCH[num];
        add(id, name, pos, start || num <= 15 ? 1 : 0.35, m.d, true);
    }
}
/** Afuera no dice de qué lado jugó cada uno: es el equipo que se repite en sus partidos. */
const TEAM = { 'Pro D2': { Agen: 'club-su-agen', Aurillac: 'club-stade-aurillacois', Beziers: 'club-as-beziers', Biarritz: 'club-biarritz-olympique', Brive: 'club-ca-brive', Colomiers: 'club-colomiers-rugby', Dax: 'club-us-dax', Grenoble: 'club-fc-grenoble', Narbonne: 'club-rc-narbonnais', Nice: 'club-nissa-rugby', Oyonnax: 'club-oyonnax', 'Provence Rugby': 'club-provence-rugby', 'Soyaux Angouleme': 'club-soyaux-angouleme-xv', 'US Montauban': 'club-us-montauban', 'USON Nevers': 'club-uson-nevers', 'Valence Romans': 'club-valence-romans' }, 'Super Rugby Pacific': { Force: 'club-western-force' }, 'Currie Cup': { Bulls: 'club-blue-bulls', 'Vodacom Bulls XV': 'club-blue-bulls', Cheetahs: 'club-free-state-cheetahs', 'DHL Western Province': 'club-western-province', Kavaliers: 'club-boland-kavaliers', Lions: 'club-golden-lions', Sharks: 'club-natal-sharks', 'Sharks XV': 'club-natal-sharks' } };
const byName = new Map([...rows].filter(([id]) => /^(club|fen|nz)-/.test(id)).map(([id, c]) => [`${id.startsWith('fen') ? 'f' : 'm'}${plain(c.name)}`, id]));
const missed = new Set(), idOf = (t, n) => { const id = TEAM[t]?.[n] ?? byName.get((t.includes('Women') ? 'f' : 'm') + plain(n.replace(/ Women( RFC)?$/, '').replace(/^Trailfinders$/, 'Ealing Trailfinders'))); if (!id || !rows.has(id)) missed.add(`${t}: ${n}`); return id && rows.has(id) ? id : null; };
const seen = new Map();
for (const m of afuera) for (const p of m.p) { const k = `${m.tournament_name}|${plain(p[0])}`; (seen.get(k) ?? seen.set(k, []).get(k)).push([m, p]); }
for (const [k, l] of seen) {
    const t = k.split('|')[0]; l.sort((a, b) => (a[0].date_time < b[0].date_time ? 1 : -1));
    const n = {}, near = l.slice(0, 5); for (const [m] of near) for (const q of [m.h, m.a]) n[q] = (n[q] ?? 0) + 1;
    const top = Object.entries(n).sort((a, b) => b[1] - a[1]); if (top[0][1] === top[1]?.[1]) continue;
    const id = idOf(t, top[0][0]); if (!id) continue;
    for (const [m, p] of l) if (m.h === top[0][0] || m.a === top[0][0]) add(id, p[0], XV[p[1] - 1], Math.max(0.2, Math.min(1, p[2] / 60)), m.date_time, false, p[3]);
}
/* ---------- armar el renglón ---------- */
const born = new Map(), nation = new Map(); for (const [id, row] of Object.entries(WORLD_SQUADS)) if (id.startsWith('nat-')) for (const q of row.split(/[;,]/)) { const [a, b, , age] = q.split('/'); if (b) { nation.set(plain(a + b), id.slice(4).toUpperCase()); born.set(plain(a + b), Number(age)); } }
const out = [], report = [];
for (const [id, c] of [...clubs].sort(([a], [b]) => (a < b ? -1 : 1))) {
    if (Object.hasOwn(WORLD_SQUADS, id) || Object.hasOwn(SRA_SQUADS, id) || !rows.has(id)) { report.push(`${id}: ya tenía plantel o no está`); continue; }
    const L = rows.get(id).level;
    for (const [a, p] of c) for (const [b, q] of c) if (a !== b && p.w >= q.w && c.has(a) && c.has(b)) {
        const [f, x] = a.split('.'), [g, y] = b.split('.'); if (f !== g || !near1(x, y)) continue;
        p.w += q.w; for (const [k, n] of Object.entries(q.at)) p.at[k] = (p.at[k] ?? 0) + n; c.delete(b);
    }
    let l = [...c].map(([key, p]) => { const [first, last] = [...p.names].sort((a, b) => b[1] - a[1] || /[^\x00-\x7f]/.test(b[0]) - /[^\x00-\x7f]/.test(a[0]) || (a[0] < b[0] ? -1 : 1))[0][0].split('/'); return { key, first, last, w: p.w, pos: Object.entries(p.at).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0], rate: p.rate.length > 2 ? p.rate.reduce((s, q) => s + q, 0) / p.rate.length : 6 }; }).filter((p) => p.pos).sort((a, b) => b.w - a.w || (a.key < b.key ? -1 : 1));
    if (l.length < 15) { report.push(`${id}: solo ${l.length}`); continue; }
    const of = (p) => l.filter((q) => q.pos === p);
    for (const [p, n] of Object.entries(FULL)) while (of(p).length < n) { const from = NEAR[p].map(of).find((q) => q.length > FULL[q[0]?.pos]); if (!from) break; from[Math.min(from.length - 1, FULL[from[0].pos])].pos = p; }
    const max = l[0].w; for (const p of l) p.v = (p.w / max) * 4 + (p.rate - 6) * 1.2 + (hash(id + p.key) % 5) * 0.4;
    l = ORDER.flatMap((p) => of(p).slice(0, CAP[p]));
    const first = ORDER.flatMap((p) => l.filter((q) => q.pos === p).slice(0, NEED[p])), by = L - first.reduce((s, p) => s + p.v, 0) / first.length, bench = l.filter((p) => !first.includes(p)), low = bench.length ? L - 4 - bench.reduce((s, p) => s + p.v, 0) / bench.length : 0;
    const text = ORDER.map((p) => l.filter((q) => q.pos === p).map((q, i) => { const pro = id.startsWith('club-'), age = (pro && born.get(plain(q.first + q.last))) || (pro ? 22 : 20) + (hash(`edad${q.key}${pro ? '' : id}`) % (pro ? 11 : 13)), from = id.startsWith('club-') ? nation.get(plain(q.first + q.last)) ?? '' : ''; return `${q.first}/${q.last}/${Math.round(q.v + (i < NEED[p] ? by : low))}/${age}/${p === 'AP' && !i ? 'k' : ''}/${from}`.replace(/\/+$/, ''); }).join(',')).join(';');
    const short = ORDER.filter((p) => of(p).length < NEED[p]); if (short.length) report.push(`${id}: sin ${short}`);
    out.push(`    '${id}': '${L}:${text}',`);
}
fs.writeFileSync('src/features/primera/data/squads.clubs.generated.ts', `// ARCHIVO GENERADO por scripts/primera/planteles-clubes.mjs — no editar a mano.
// Nombres y puestos: las formaciones de primera cargadas en G22 Scores en la temporada 2026. Las edades de acá son un relleno: después de regenerar hay que correr scripts/primera/edades.mts. Las valoraciones son una estimación propia.
// Nivel del club, dos puntos, y los puestos en orden (PI HO SL TL MS AP CE WI FB) separados por punto y coma: nombre/apellido/valoración/edad/marca/país si es de afuera.
export const CLUB_SQUADS: Record<string, string> = {
${out.join('\n')}
};
`.replace(/\n/g, '\r\n'));
console.log('clubes', out.length, 'juveniles afuera', young, 'KB', Math.round(out.join('').length / 1024)); console.log(report.join('\n')); console.log('sin equipo en el juego:', [...missed].join(' | '));
