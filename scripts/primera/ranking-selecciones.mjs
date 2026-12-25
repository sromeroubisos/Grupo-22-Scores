/**
 * El nivel de las selecciones de rugby masculino, según el ranking de World Rugby: el promedio de los puntos de hoy y los de hace un año, más uno.
 *   node scripts/primera/ranking-selecciones.mjs [AAAA-MM-DD] [--seco]
 * Se corre después de `iniciales.mjs`, sobre los planteles ya armados. Con `--seco` muestra los cambios y no escribe. Repetirlo no cambia nada.
 *
 * - Debajo de 40 puntos el ranking se estira mucho (Grecia tiene 10): ahí se achica, para que el nivel siga siendo jugable.
 * - Las que tienen a cuatro o más entre los cien mejores del mundo no salen del ranking: su nivel lo pone esa lista (`top-mundial.mjs`, que va después de este).
 * - Una selección no baja de su franquicia. Son excepciones al ranking: las dice al final.
 * - El que juega en un club de Europa vale lo mismo ahí: si sube la selección, sube en los dos lados, y el club se vuelve a promediar.
 *   Los del Super Rugby Américas y los que ya tienen su número en otro club no se tocan; el resto se acomoda.
 */
import fs from 'node:fs';
import { CLUB_SQUADS } from '../../src/features/primera/data/squads.clubs.generated.ts'; import { WORLD_LEVELS, WORLD_SQUADS } from '../../src/features/primera/data/squads.generated.ts';
import { levelFrom, squadOf } from '../../src/features/primera/data/squads.ts'; import { SRA_SQUADS } from '../../src/features/primera/data/sra2027.ts'; import { CLUBS } from '../../src/features/primera/data/model.ts'; import { TOP_100 } from '../../src/features/primera/data/top.ts';

const F = 'src/features/primera/data/squads.generated.ts', dry = process.argv.includes('--seco'), day = process.argv.slice(2).find((a) => /^\d{4}-\d\d-\d\d$/.test(a)) ?? new Date().toISOString().slice(0, 10), ago = `${Number(day.slice(0, 4)) - 1}${day.slice(4)}`;
const ALIAS = { IRE: 'irl', IRI: 'irn', VIN: 'svg', BUR: 'bfa', INA: 'idn' };
/** Los equipos que son, en los hechos, la base de una selección, y los dos clubes que no pueden pasarla. */
const BASE = { uru: 'club-penarol-rugby', chi: 'club-selknam', par: 'club-yacare-xv', arg: 'club-pampas', usa: 'club-chicago-hounds', rou: 'club-lobos-de-rumania', bel: 'club-diablos-de-bruselas', ned: 'club-delta-xv', cze: 'club-guerreros-de-bohemia', por: 'club-lusitanos', esp: 'club-iberos', geo: 'club-black-lion', nzl: 'club-crusaders', aus: 'club-brumbies' };
/** Cuántos titulares por puesto, en el orden de las filas: PI HO SL TL MS AP CE WI FB. */
const NEED = [2, 1, 2, 3, 1, 1, 2, 2, 1];

async function points(date) {
    const r = await fetch(`https://api.wr-rims-prod.pulselive.com/rugby/v3/rankings/mru?date=${date}`); if (!r.ok) throw new Error(`World Rugby ${date}: ${r.status}`);
    const j = await r.json(); if (!(j.entries?.length > 90)) throw new Error(`World Rugby ${date}: ranking incompleto`);
    return { label: j.effective.label, pts: new Map(j.entries.map((e) => [ALIAS[e.team.abbreviation] ?? e.team.abbreviation.toLowerCase(), e.pts])) };
}
const [now, was] = await Promise.all([points(day), points(ago)]), club = new Map(CLUBS.rugby.filter((c) => c.gender === 'm').map((c) => [c.id, c]));
const levels = { ...WORLD_LEVELS }, rows = Object.fromEntries(Object.entries(WORLD_SQUADS).map(([id, t]) => [id, t.split(';').map((r) => (r ? r.split(',').map((p) => p.split('/')) : []))]));
const key = (p) => `${p[0]}/${p[1]}`, num = (p) => Number(p[2]), sra = new Map(Object.values(SRA_SQUADS).flatMap((s) => Object.values(s).flat()).map((p) => [`${p.first}/${p.last}`, p.ovr]));
const other = new Map(), europe = new Map(), push = (m, k, v) => m.set(k, [...(m.get(k) ?? []), v]);
for (const id of Object.keys(CLUB_SQUADS).filter((k) => k.startsWith('club-'))) for (const l of Object.values(squadOf(id))) for (const p of l) push(other, `${p.first}/${p.last}`, p.ovr);
for (const id of Object.keys(rows).filter((k) => k.startsWith('club-'))) for (const r of rows[id]) for (const p of r) push(europe, key(p), { id, p });
const avgTop = (sq, val, ok = () => true) => { const t = sq.flatMap((r, i) => r.filter(ok).map(val).sort((a, b) => b - a).slice(0, NEED[i])); return t.reduce((a, b) => a + b, 0) / t.length; };
const before = Object.fromEntries(Object.keys(rows).filter((k) => k.startsWith('club-')).map((id) => [id, avgTop(rows[id], num)])), touched = new Set(), forced = [], moved = [];

for (const [code, pts] of [...now.pts].sort(([a], [b]) => a.localeCompare(b))) {
    const id = `nat-${code}`, c = club.get(id); if (!c || !was.pts.has(code)) { console.log('sin par:', code); continue; }
    if (TOP_100.filter((q) => q.land.toLowerCase() === code).length >= 4) continue;
    const v = (pts + was.pts.get(code)) / 2, want = Math.round(v >= 40 ? v + 1 : 41 + (v - 40) * 0.4), floor = BASE[code] ? (levelFrom(BASE[code]) ?? club.get(BASE[code]).level) + 1 : 0, L = Math.max(want, floor);
    if (L > want) forced.push(`${c.name} ${want}→${L} por ${club.get(BASE[code]).name}`);
    if (L !== c.level) moved.push([v, `${c.name} ${c.level}→${L}`]);
    levels[id] = L; const sq = rows[id]; if (!sq || L === c.level) continue;
    // Detrás de la última lista van los que se pueden convocar: empiezan donde la valoración vuelve a subir. No cuentan para el nivel.
    const reserve = new Set(); for (const r of sq) { let on = false, last = 99; for (const p of r) { if (num(p) > last) on = true; last = num(p); if (on) reserve.add(p); } }
    const at = (p) => (europe.get(key(p)) ?? []).filter((q) => num(q.p) === num(p)), still = new Set(sq.flat().filter((p) => sra.has(key(p)) || other.get(key(p))?.includes(num(p)) || (reserve.has(p) && at(p).length)));
    let a = -30, b = 30, k = 0; for (let i = 0; i < 60; i++) { k = (a + b) / 2; if (avgTop(sq, (p) => num(p) + (still.has(p) ? 0 : k), (p) => !reserve.has(p)) < L) a = k; else b = k; }
    for (const p of sq.flat()) {
        if (still.has(p)) continue; const twins = at(p); p[2] = String(Math.max(30, Math.min(97, Math.round(num(p) + k))));
        for (const q of europe.get(key(p)) ?? []) if (twins.includes(q) || num(q.p) < num(p)) { q.p[2] = p[2]; touched.add(q.id); }
    }
    rows[id] = sq.map((r) => [...r].sort((x, y) => reserve.has(x) - reserve.has(y) || num(y) - num(x)));
}
const clubs = []; for (const id of [...touched].sort()) { const x = avgTop(rows[id], num), L = Math.abs(before[id] - levels[id]) <= 0.55 ? Math.round(x) : levels[id] + Math.round(x - before[id]); rows[id] = rows[id].map((r) => [...r].sort((p, q) => num(q) - num(p))); if (L !== levels[id]) clubs.push(`${club.get(id).name} ${levels[id]}→${L}`); levels[id] = L; }

console.log(`World Rugby ${now.label} y ${was.label}\n\nSelecciones: ${moved.sort((a, b) => b[0] - a[0]).map((m) => m[1]).join(' · ') || 'sin cambios'}\n\nPor su franquicia: ${forced.join(' · ') || 'ninguna'}\n\nClubes: ${clubs.join(' · ') || 'sin cambios'}`);
if (!dry) {
    let src = fs.readFileSync(F, 'utf8'); const block = /(export const WORLD_LEVELS: Record<string, number> = \{\r?\n)([\s\S]*?)(\};)/; if (!block.test(src)) throw new Error('no encuentro WORLD_LEVELS');
    src = src.replace(block, (_, a, __, c) => a + Object.entries(levels).sort(([x], [y]) => x.localeCompare(y)).map(([id, v]) => `    '${id}': ${v},\n`).join('') + c);
    for (const [id, sq] of Object.entries(rows)) { const t = sq.map((r) => r.map((p) => p.join('/')).join(',')).join(';'); if (t !== WORLD_SQUADS[id]) { const was = `'${id}': '${WORLD_SQUADS[id]}'`; if (src.split(was).length !== 2) throw new Error(`fila de ${id}`); src = src.replace(was, () => `'${id}': '${t}'`); } }
    fs.writeFileSync(F, src);
}
