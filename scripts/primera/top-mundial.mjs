/**
 * Lleva la lista de los cien mejores del mundo (`data/top.ts`) a los planteles: cada uno vale lo que dice su puesto, igual en
 * su club y en su selección, y los que no están quedan por debajo. Después vuelve a promediar el nivel de cada equipo.
 *   node --experimental-strip-types scripts/primera/top-mundial.mjs [--seco]
 * Va último, después de `ranking-selecciones.mjs`. Con `--seco` muestra los cambios y no escribe. Repetirlo no cambia nada.
 */
import fs from 'node:fs';
import { CLUBS } from '../../src/features/primera/data/model.ts'; import { CLUB_SQUADS } from '../../src/features/primera/data/squads.clubs.generated.ts';
import { WORLD_LEVELS, WORLD_SQUADS } from '../../src/features/primera/data/squads.generated.ts'; import { REST, TOP_100, topOf } from '../../src/features/primera/data/top.ts';

const D = 'src/features/primera/data/', dry = process.argv.includes('--seco'), ORDER = ['PI', 'HO', 'SL', 'TL', 'MS', 'AP', 'CE', 'WI', 'FB'];
/** Cuántos titulares por puesto, en el orden de las filas. */
const NEED = [2, 1, 2, 3, 1, 1, 2, 2, 1];
/** Los que la fuente tenía en otro puesto, y el que le faltaba: Tyrel Lomax firmó con Hurricanes y Nueva Zelanda hasta 2029. */
const MOVE = [['nat-nzl', 'W/Sititi', 'TL'], ['nat-nzl', 'F/Holland', 'SL']], EXTRA = [['club-hurricanes', 'PI', ['T', 'Lomax', '87', '30', '', 'NZL']]];

const men = new Set(CLUBS.rugby.filter((c) => c.gender === 'm').map((c) => c.id)), name = new Map(CLUBS.rugby.map((c) => [c.id, c.name]));
const read = (t) => t.split(';').map((r) => (r ? r.split(',').map((p) => p.split('/')) : [])), write = (sq) => sq.map((r) => r.map((p) => p.join('/').replace(/\/+$/, '')).join(',')).join(';');
const team = {}; for (const [id, t] of Object.entries(WORLD_SQUADS)) if (men.has(id)) team[id] = { sq: read(t), lv: WORLD_LEVELS[id], was: t };
for (const [id, t] of Object.entries(CLUB_SQUADS)) if (men.has(id) && id.startsWith('club-')) team[id] = { sq: read(t.slice(t.indexOf(':') + 1)), lv: parseInt(t, 10), was: t, club: true };
const num = (p) => Number(p[2]), ids = Object.keys(team).sort(), avg = (sq, skip = new Set()) => { const l = sq.flatMap((r, i) => r.filter((p) => !skip.has(p)).map(num).sort((a, b) => b - a).slice(0, NEED[i])); return l.reduce((a, b) => a + b, 0) / l.length; };
// Detrás de la última lista van los que se pueden convocar: empiezan donde la valoración vuelve a subir. No cuentan para el nivel.
const spare = (sq) => { const s = new Set(); for (const r of sq) { let on = false, last = 99; for (const p of r) { if (num(p) > last) on = true; last = num(p); if (on) s.add(p); } } return s; };

for (const id of ids) team[id].back = spare(team[id].sq), team[id].old = avg(team[id].sq, team[id].back);
const high = ids.some((id) => team[id].sq.flat().some((p) => !topOf(id, p[0], p[1]) && num(p) > REST));
for (const [id, who, to] of MOVE) { const { sq } = team[id], i = sq.findIndex((r) => r.some((p) => `${p[0]}/${p[1]}` === who)); if (i >= 0 && ORDER[i] !== to) sq[ORDER.indexOf(to)].push(...sq[i].splice(sq[i].findIndex((p) => `${p[0]}/${p[1]}` === who), 1)); }
for (const [id, pos, p] of EXTRA) { const r = team[id].sq[ORDER.indexOf(pos)]; if (!r.some((q) => q[0] === p[0] && q[1] === p[1])) r.push([...p]); }
// Los de la lista que no estaban en su selección, a su selección.
const joined = []; for (const t of TOP_100) {
    const id = `nat-${t.land.toLowerCase()}`; if (team[id].sq.flat().some((p) => topOf(id, p[0], p[1]) === t)) continue;
    const from = ids.flatMap((q) => team[q].sq.flat().filter((p) => topOf(q, p[0], p[1]) === t))[0]; if (!from) throw new Error(`${t.first} ${t.last} no está en ningún plantel`);
    team[id].sq[ORDER.indexOf(t.pos)].push([from[0], from[1], from[2], from[3], from[4] ?? '']); joined.push(`${t.first}. ${t.last}`);
}
const out = []; for (const id of ids) {
    const q = team[id];
    for (const p of q.sq.flat()) { const t = topOf(id, p[0], p[1]); if (t) { p[2] = String(t.ovr); q.back.delete(p); } else if (high && num(p) > 84) p[2] = String(84 + Math.round((num(p) - 84) / 6)); }
    q.sq = q.sq.map((r) => [...r].sort((a, b) => q.back.has(a) - q.back.has(b) || num(b) - num(a)));
    const x = avg(q.sq, q.back), L = Math.abs(q.old - q.lv) <= 0.55 ? Math.round(x) : q.lv + Math.round(x - q.old);
    if (L !== q.lv) out.push([id.startsWith('nat-') ? 0 : 1, L, `${name.get(id)} ${q.lv}→${L}`]); q.lv = L;
}
console.log(`Entran a su selección: ${joined.join(', ') || 'nadie'}\n\nSelecciones: ${out.filter((q) => !q[0]).sort((a, b) => b[1] - a[1]).map((q) => q[2]).join(' · ') || 'sin cambios'}\n\nClubes: ${out.filter((q) => q[0]).sort((a, b) => b[1] - a[1]).map((q) => q[2]).join(' · ') || 'sin cambios'}`);
if (!dry) {
    const swap = (src, a, b) => { if (a === b) return src; if (src.split(a).length !== 2) throw new Error(`no encuentro una sola vez ${a.slice(0, 80)}`); return src.replace(a, () => b); };
    let w = fs.readFileSync(`${D}squads.generated.ts`, 'utf8'), c = fs.readFileSync(`${D}squads.clubs.generated.ts`, 'utf8'), r = fs.readFileSync(`${D}clubs.generated.ts`, 'utf8');
    for (const id of ids) {
        const q = team[id], t = write(q.sq);
        if (!q.club) { w = swap(w, `'${id}': '${q.was}'`, `'${id}': '${t}'`); w = swap(w, `    '${id}': ${WORLD_LEVELS[id]},`, `    '${id}': ${q.lv},`); continue; }
        c = swap(c, `'${id}': '${q.was}'`, `'${id}': '${q.lv}:${t}'`);
        const row = r.match(new RegExp(`(['\`"\\n])(${id}\\|[^'\`"\\n]*)`)); if (!row) throw new Error(`${id} no está en clubs.generated.ts`);
        const f = row[2].split('|'); f[7] = String(q.lv); r = swap(r, row[1] + row[2], row[1] + f.join('|'));
    }
    fs.writeFileSync(`${D}squads.generated.ts`, w); fs.writeFileSync(`${D}squads.clubs.generated.ts`, c); fs.writeFileSync(`${D}clubs.generated.ts`, r);
}
