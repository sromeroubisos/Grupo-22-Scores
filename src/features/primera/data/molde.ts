/*
 * EL MOLDE DE UN TORNEO: una liga propia sin jugar, para compartirla. No viajan los resultados ni el formato crudo: viaja
 * lo que se elige con las flechas, y al abrirlo el formato se arma de nuevo acá. Puro.
 */
import { LEAGUE_MAX, newLeague, problem, type Laps, type League } from '../season/custom.ts';
import { FORM_CUTS, FORM_RULES, formOf, shapeFrom, type Form } from '../season/forma.ts';
import type { Area } from '../season/formato.ts';
import type { Club, Gender, Kit, Sport } from './model.ts';

/** De cada equipo van también el nombre y la camiseta, para mostrarlo antes de bajarlo. */
export interface Molde { name: string; gender: Gender; teams: { id: string; name: string; kit: Kit }[]; form: Form; zones?: Area[] }
type Busca = (id: string) => Club | undefined;

/** Los que se arman con las flechas. Uno de época, o con cruces propios, no sale igual del otro lado. */
export function moldeDe(l: League, club: Busca): Molde | null {
    const form = formOf(l.sport, l), teams = l.teams.map(club); if (l.shape?.old || form.own || form.part || (form.next ?? 0) < 0 || form.cross < 0 || l.guests?.length || teams.some((c) => !c)) return null;
    return { name: l.name, gender: l.gender, teams: teams.map((c) => ({ id: c!.id, name: c!.name, kit: c!.kit })), form, ...(l.shape?.zones ? { zones: l.shape.zones } : {}) };
}
const formato = (sport: Sport, m: Molde, club: Busca) => shapeFrom(sport, m.form, m.teams.map((t) => t.id), (id) => club(id)?.level ?? 50, undefined, m.zones);
/** Listo para jugar, con un sorteo nuevo y sin nadie manejado. */
export const torneoDe = (sport: Sport, m: Molde, club: Busca, how: Pick<League, 'difficulty' | 'seconds'>, seed: number): League => newLeague({ id: `liga-${seed.toString(36)}`, name: m.name, sport, gender: m.gender, teams: m.teams.map((t) => t.id), humans: [], ...formato(sport, m, club), ...how }, seed);

/** Lo que viene de afuera. Null si algo no es del juego. `text` corta con lo que no se puede leer. */
export function leerMolde(sport: Sport, q: Record<string, unknown>, club: Busca, text: (v: unknown) => string): Molde | null {
    const f = q.form as Record<string, unknown> | null, whole = (v: unknown, max: number) => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max;
    if (!Array.isArray(q.teams) || q.teams.length > LEAGUE_MAX || (q.gender !== 'm' && q.gender !== 'f') || typeof f !== 'object' || !f) return null;
    const ids = q.teams.map((t) => (t as { id?: unknown } | null)?.id), teams = ids.map((id) => (typeof id === 'string' ? club(id) : undefined)); if (new Set(ids).size !== ids.length || teams.some((c) => !c || c.gender !== q.gender)) return null;
    if (!whole(f.legs, 3) || !whole(f.zones, 16) || !f.zones || !whole(f.cross, LEAGUE_MAX) || !FORM_CUTS.some(([v]) => v === f.playoff) || !whole(f.cups, 3) || !FORM_RULES[sport].some(([id]) => id === f.rule) || ![3, 4, 5].includes(f.tryPts as number) || (f.next !== undefined && !whole(f.next, 2))) return null;
    const form: Form = { legs: f.legs as Laps, zones: f.zones as number, cross: f.cross as number, playoff: f.playoff as Form['playoff'], third: f.third === true, cups: f.cups as number, rule: f.rule as string, tryPts: f.tryPts as Form['tryPts'], seven: sport === 'rugby' && f.seven === true, ...(f.next ? { next: f.next as number } : {}) };
    let zones: Area[] | undefined;
    if (q.zones !== undefined) {
        if (!Array.isArray(q.zones) || q.zones.length !== form.zones || q.zones.some((z) => !Array.isArray(z?.ids) || !z.ids.length)) return null;
        zones = q.zones.map((z) => ({ name: text(z.name), ids: z.ids.slice(0, LEAGUE_MAX) })); const all = zones.flatMap((z) => z.ids); if (all.length !== ids.length || new Set(all).size !== all.length || all.some((id) => !ids.includes(id))) return null;
    }
    const m: Molde = { name: text(q.name), gender: q.gender, teams: teams.map((c) => ({ id: c!.id, name: c!.name, kit: c!.kit })), form, ...(zones ? { zones } : {}) }, o = formato(sport, m, club);
    return problem({ name: m.name, teams: m.teams.map((t) => t.id), legs: o.legs, playoff: o.playoff, shape: o.shape }) ? null : m;
}
