/*
 * Los planteles de los equipos de antes del Super Rugby Américas que tienen región: Ceibos sale de los clubes de
 * Córdoba, Jaguares XV de los de Buenos Aires, Olimpia Lions de los de Paraguay.
 * node scripts/primera/historicos.ts > src/features/primera/data/squads.past.generated.ts
 */
import { clubTactics, findClub, makeSquad, ovr, teamLevel } from '../../src/features/primera/data/model.ts';
import { at, complete, fullName, HOME_ZONE, NEED, poolOf, rivalsIn, zoneById } from '../../src/features/primera/season/plantel.ts';

const ORDER = ['PI', 'HO', 'SL', 'TL', 'MS', 'AP', 'CE', 'WI', 'FB'];
const used = new Set<string>();
const rows = Object.entries(HOME_ZONE).map(([id, zone]) => {
    const c = findClub('rugby', id)!, f = clubTactics('rugby', c).formation, had = complete(2020, zone, [], rivalsIn('sra')).filter((q) => q.zone === zone && !used.has(fullName(q.p)));
    // Todos de la región: donde entraba un comodín, o uno que ya está en otro de estos equipos, va el que sigue de ese puesto.
    for (const [pos, n] of NEED) for (const q of poolOf(zone, rivalsIn('sra'))) if (q.p.pos === pos && had.filter((x) => x.p.pos === pos).length < n && !used.has(fullName(q.p)) && !had.some((x) => fullName(x.p) === fullName(q.p))) had.push(q);
    for (const q of had) used.add(fullName(q.p));
    const l = had.map((q) => q.p).sort((a, b) => ovr(b) - ovr(a) || a.id.localeCompare(b.id));
    // La misma gente, corrida al nivel que tenía el equipo: se ordena por puesto y se mide el quince.
    let by = 0; const line = () => { const n: Record<string, number> = {}; return makeSquad('rugby', id, c.level, 'm', f, 0, zoneById(zone)!.land).map((p) => { const q = l.filter((x) => x.pos === p.pos)[(n[p.pos] = (n[p.pos] ?? -1) + 1)]; return q ? at(q, ovr(q) + by, q.pot + by) : p; }); };
    for (let i = 0; i < 6; i++) by += c.level - teamLevel('rugby', line(), f);
    return ` "${id}": "${ORDER.map((pos) => l.filter((p) => p.pos === pos).map((p) => `${p.first}/${p.last}/${Math.round(ovr(p) + by)}/${p.age}${p.from && p.from !== zoneById(zone)!.land ? `//${p.from}` : ''}`).join(',')).join(';')}",`;
});
console.log(`/* Generado por scripts/primera/historicos.ts: no se edita a mano. */\nexport const PAST_SQUADS: Record<string, string> = {\n${rows.join('\n')}\n};`);
