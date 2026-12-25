/*
 * El formato de una liga propia o de un torneo vintage, como lo elige el editor: con flechas. De la elección sale el
 * formato, y del formato vuelve la elección. Lo que no se toca queda como estaba. Puro.
 */
import type { Sport } from '../data/model.ts';
import type { Cut, Laps, League, LeagueFormat } from './custom.ts';
import { consolation, cupsFit, keysFit, sizeOf, splitZones, type Area, type Shape } from './formato.ts';

/** Lo que se elige con las flechas. De acá sale el formato, y del formato vuelve esto. */
export interface Form { legs: Laps; zones: number; cross: number; playoff: Cut; third: boolean; cups: number; rule: string; tryPts: 3 | 4 | 5; seven: boolean; /** Los playoffs tienen cruces propios, de los que no salen con las flechas. */ own?: boolean }
/** Cómo se suman los puntos. */
export const FORM_RULES: Record<Sport, [string, string, Pick<Shape, 'pts' | 'plain' | 'bonus'>][]> = {
    rugby: [['hoy', '4, 2 y bonus', {}], ['tres', '4, 2 y bonus por tres tries de más', { bonus: 'tres' }], ['def', '4, 2 y bonus defensivo', { bonus: 'defensivo' }], ['seco', '4 y 2, sin bonus', { plain: true }], ['321', '3, 2 y 1', { pts: [3, 2, 1], plain: true }], ['21', '2 y 1', { pts: [2, 1, 0], plain: true }]],
    hockey: [['hoy', '3 y 1', {}], ['21', '2 y 1', { pts: [2, 1, 0] }]],
};
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
export const formOf = (sport: Sport, l: Pick<League, 'legs' | 'playoff' | 'shape'>): Form => {
    const q = l.shape ?? {}; return { legs: l.legs, playoff: l.playoff, zones: q.zones?.length ?? 1, cross: typeof q.cross === 'object' ? -1 : q.cross ?? 0, third: !!q.third, cups: q.cups?.length ?? 0, ...((l.legs > 0 || (q.zones?.length ?? 0) > 1) && !l.playoff && q.keys ? { own: true } : {}), tryPts: q.tryPts ?? 5, seven: !!q.seven, rule: FORM_RULES[sport].find(([, , r]) => same([r.pts, !!r.plain, r.bonus], [q.pts, !!q.plain, q.bonus]))?.[0] ?? 'hoy' };
};
/** Si hay fechas antes de los cruces. Con zonas y sin ruedas, se juega solo contra las otras zonas. */
export const tabled = (f: Pick<Form, 'legs' | 'zones' | 'cross'>) => f.legs > 0 || (f.zones > 1 && f.cross !== 0);
/** Con menos equipos que lugares, los playoffs bajan solos a los que entren. */
export const cutFor = (cut: Cut, teams: number): Cut => (cut <= teams ? cut : FORM_CUTS.map(([v]) => v).filter((v) => v <= teams).at(-1) ?? 0);
/** El formato que corresponde a esas elecciones. `was` y `from`: el que había, para no perder lo que no se tocó. */
export function shapeFrom(sport: Sport, form: Form, ids: string[], level: (id: string) => number, was?: Shape, zones?: Area[], from?: Pick<LeagueFormat, 'legs' | 'playoff'>): Pick<LeagueFormat, 'legs' | 'playoff' | 'shape'> {
    const f = { ...form, playoff: cutFor(form.playoff, ids.length) }, table = tabled(f), n = table ? f.zones : 1, size = table ? f.playoff : ids.length, old = was && from && tabled(formOf(sport, { ...from, shape: was })) === table && from.playoff === f.playoff && formOf(sport, { ...from, shape: was }).cross === f.cross && (was.zones?.length ?? 1) === n ? was : undefined;
    const areas = n > 1 ? zones ?? fitZones(was?.zones?.length === n ? was.zones : undefined, ids, n, level) : undefined;
    const q: Shape = { ...(areas ? { zones: areas } : {}), ...(areas && f.cross > 0 ? { cross: Math.min(f.cross, Math.min(...areas.map((z) => z.ids.length))) } : areas && f.cross < 0 ? (typeof was?.cross === 'object' && was.cross.length === areas.length ? { cross: was.cross } : f.legs ? {} : { cross: 1 }) : {}), ...(f.third && thirdFits(f, size) ? { third: true } : {}), ...FORM_RULES[sport].find(([id]) => id === f.rule)![2], ...(sport === 'rugby' && f.tryPts !== 5 ? { tryPts: f.tryPts } : {}), ...(f.seven ? { seven: true } : {}), ...(was?.lv ? { lv: was.lv } : {}), ...(was?.old ? { old: was.old, look: was.look } : {}) };
    if (f.cups && size > 1) { const l = old?.cups?.length === f.cups ? old.cups : consolation(ids.length - size, size, f.cups); if (l.length) q.cups = l; }
    // Los cruces propios de un torneo de época se pierden si se cambió cuántos pasan o cuántas zonas hay.
    if (old) { const { keys, pass, wild, again, names } = old, fits = !!keys && keysFit(keys, { ...q, pass, wild }, ids.length) && (table || sizeOf(keys) === ids.length); Object.assign(q, JSON.parse(JSON.stringify({ pass, wild, again, ...(fits ? { keys } : {}), ...(fits || !keys ? { names } : {}) }))); }
    if (q.cups && !cupsFit(q, ids.length, q.keys ? sizeOf(q.keys) : size)) { q.cups = consolation(ids.length - size, size, f.cups); if (!q.cups.length) delete q.cups; }
    return { legs: f.legs, playoff: table ? f.playoff : 0, ...(Object.keys(q).length ? { shape: q } : {}) };
}
/** Las zonas con los equipos de ahora: el que se fue deja el lugar y el que llega va a la más chica. */
function fitZones(was: Area[] | undefined, ids: string[], n: number, level: (id: string) => number): Area[] {
    if (!was) return splitZones(ids, n, level);
    const out = was.map((z) => ({ ...z, ids: z.ids.filter((id) => ids.includes(id)) }));
    for (const id of ids) if (!out.some((z) => z.ids.includes(id))) out.reduce((a, b) => (b.ids.length < a.ids.length ? b : a)).ids.push(id);
    return out;
}
/** Cuántos llegan a los playoffs. */
export const FORM_CUTS: [Cut, string][] = [[0, 'Sin playoffs'], [2, 'Final'], [4, 'Semifinales'], [6, 'Seis equipos'], [8, 'Cuartos'], [16, 'Octavos']];
/** Si hay lugar para un partido por el tercer puesto. */
export const thirdFits = (f: Form, size: number) => size > 2 || (!!f.own && !f.playoff && f.zones > 1);
