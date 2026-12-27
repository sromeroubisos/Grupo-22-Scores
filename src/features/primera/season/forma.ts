/*
 * El formato de una liga propia o de un torneo vintage, como lo elige el editor: con flechas. De la elección sale el
 * formato, y del formato vuelve la elección. Lo que no se toca queda como estaba. Puro.
 */
import type { Sport } from '../data/model.ts';
import type { Cut, Laps, League, LeagueFormat } from './custom.ts';
import { autoKeys, consolation, plate, cupsFit, keysFit, keysOf, lastPhase, sizeOf, splitZones, thenFits, type Area, type Shape } from './formato.ts';

/** Lo que se elige con las flechas. De acá sale el formato, y del formato vuelve esto. */
export interface Form { legs: Laps; zones: number; cross: number; playoff: Cut; third: boolean; cups: number; rule: string; tryPts: 3 | 4 | 5; seven: boolean; /** La segunda fase: 0, no hay; 1, campeonato y permanencia; 2, dos zonas con los mejores cruzados; -1, la que trae ese torneo. */ next?: number; /** Media rueda: algunos partidos de una rueda, los que trae ese torneo. */ part?: boolean; /** Los playoffs tienen cruces propios, de los que no salen con las flechas. */ own?: boolean }
/** Cómo se suman los puntos. */
export const FORM_RULES: Record<Sport, [string, string, Pick<Shape, 'pts' | 'plain' | 'bonus'>][]> = {
    rugby: [['hoy', '4, 2 y bonus', {}], ['tres', '4, 2 y bonus por tres tries de más', { bonus: 'tres' }], ['def', '4, 2 y bonus defensivo', { bonus: 'defensivo' }], ['seco', '4 y 2, sin bonus', { plain: true }], ['321', '3, 2 y 1', { pts: [3, 2, 1], plain: true }], ['21', '2 y 1', { pts: [2, 1, 0], plain: true }]],
    hockey: [['hoy', '3 y 1', {}], ['21', '2 y 1', { pts: [2, 1, 0] }]],
};
/** Las segundas fases que se eligen con las flechas, con cuántos equipos tiene cada zona de la primera. */
function nextOf(kind: number, sizes: number[]): Shape['then'] | undefined {
    const at = (i: number, n: number) => 'abcdefghijknopqt'[i] + n, all = (from: (z: number) => number, to: (z: number) => number) => Array.from({ length: Math.max(...sizes) }, (_, n) => n + 1).flatMap((n) => sizes.flatMap((z, i) => (n > from(z) && n <= to(z) ? [at(i, n)] : [])));
    if (kind === 1) return { legs: 1, zones: [{ name: 'Zona Campeonato', from: all(() => 0, (z) => Math.ceil(z / 2)) }, { name: 'Zona Permanencia', from: all((z) => Math.ceil(z / 2), (z) => z) }] };
    return kind === 2 ? { legs: 1, zones: [{ name: 'Zona A', from: ['a1', 'd1', 'b2', 'c2'] }, { name: 'Zona B', from: ['b1', 'c1', 'a2', 'd2'] }] } : undefined;
}
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
export const formOf = (sport: Sport, l: Pick<League, 'legs' | 'playoff' | 'shape' | 'teams'>): Form => {
    const q = l.shape ?? {}, sizes = q.zones?.map((z) => z.ids.length) ?? [l.teams.length]; return { ...(q.then ? { next: [1, 2].find((k) => same(nextOf(k, sizes), q.then)) ?? -1 } : {}), ...(!l.legs && q.again ? { part: true } : {}), legs: l.legs, playoff: l.playoff, zones: q.zones?.length ?? 1, cross: typeof q.cross === 'object' ? -1 : q.cross ?? 0, third: !!q.third, cups: q.cups?.length ?? 0, ...((l.legs > 0 || q.again || (q.zones?.length ?? 0) > 1) && !l.playoff && q.keys ? { own: true } : {}), tryPts: q.tryPts ?? 5, seven: !!q.seven, rule: FORM_RULES[sport].find(([, , r]) => same([r.pts, !!r.plain, r.bonus], [q.pts, !!q.plain, q.bonus]))?.[0] ?? 'hoy' };
};
/** Si hay fechas antes de los cruces. Con zonas y sin ruedas, se juega solo contra las otras zonas. */
export const tabled = (f: Pick<Form, 'legs' | 'zones' | 'cross' | 'part'>) => f.legs > 0 || !!f.part || (f.zones > 1 && f.cross !== 0);
/** Cuántos pelean el título en la segunda fase: de ahí salen los playoffs. */
export const titleSize = (next: number | undefined, teams: number, zones: number) => (next === 1 ? Array.from({ length: zones }, (_, i) => Math.floor((teams + i) / zones)).reduce((n, z) => n + Math.ceil(z / 2), 0) : next === 2 ? 8 : teams);
/** Las segundas fases que entran con esa cantidad de equipos y de zonas. */
export const nexts = (teams: number, zones: number): number[] => [0, ...(teams >= 4 && teams - titleSize(1, teams, zones) >= 2 ? [1] : []), ...(zones === 4 && teams >= 8 ? [2] : [])];
/** Con menos equipos que lugares, los playoffs bajan solos a los que entren. */
export const cutFor = (cut: Cut, teams: number): Cut => (cut <= teams ? cut : FORM_CUTS.map(([v]) => v).filter((v) => v <= teams).at(-1) ?? 0);
/** El formato que corresponde a esas elecciones. `was` y `from`: el que había, para no perder lo que no se tocó. */
export function shapeFrom(sport: Sport, form: Form, ids: string[], level: (id: string) => number, was?: Shape, zones?: Area[], from?: Pick<LeagueFormat, 'legs' | 'playoff' | 'teams'>): Pick<LeagueFormat, 'legs' | 'playoff' | 'shape'> {
    const part = !!form.part && !!was?.again && (was.zones?.length ?? 1) === form.zones, f: Form = { ...form, part, legs: form.part && !part ? 1 : form.legs, playoff: cutFor(form.playoff, ids.length) }, table = tabled(f), n = table ? f.zones : 1, size = table ? f.playoff : ids.length, had = was && from ? formOf(sport, { ...from, shape: { ...was, zones: was.zones } }) : undefined, old = was && from && had && tabled(had) === table && from.playoff === f.playoff && had.cross === f.cross && (had.next ?? 0) === (f.next ?? 0) && (was.zones?.length ?? 1) === n ? was : undefined;
    const extra = () => { const p = table ? null : plate(ids.length); return table ? consolation(ids.length - size, size, f.cups) : p ? [p] : []; };
    const areas = n > 1 ? zones ?? fitZones(was?.zones?.length === n ? was.zones : undefined, ids, n, level) : undefined;
    const q: Shape = { ...(areas ? { zones: areas } : {}), ...(areas && f.cross > 0 ? { cross: Math.min(f.cross, Math.min(...areas.map((z) => z.ids.length))) } : areas && f.cross < 0 ? (typeof was?.cross === 'object' && was.cross.length === areas.length ? { cross: was.cross } : f.legs ? {} : { cross: 1 }) : {}), ...(f.third && thirdFits(f, size) ? { third: true } : {}), ...FORM_RULES[sport].find(([id]) => id === f.rule)![2], ...(sport === 'rugby' && f.tryPts !== 5 ? { tryPts: f.tryPts } : {}), ...(f.seven ? { seven: true } : {}), ...(was?.lv ? { lv: was.lv } : {}), ...(was?.old ? { old: was.old, look: was.look } : {}) };
    if (f.cups && size > 1) { const l = old?.cups?.length === f.cups ? old.cups : extra(); if (l.length) q.cups = l; }
    // Los cruces propios de un torneo de época se pierden si se cambió cuántos pasan o cuántas zonas hay.
    if (old) { const { keys, pass, wild, again, names, then } = old; if (then && table && thenFits({ ...q, then }, ids.length)) q.then = then; const fits = !!keys && !then === !q.then && keysFit(keys, lastPhase({ ...q, pass, wild }), ids.length) && (table || sizeOf(keys) === ids.length); Object.assign(q, JSON.parse(JSON.stringify({ pass, wild, again, ...(fits ? { keys } : {}), ...(fits || !keys ? { names } : {}) }))); }
    // La segunda fase elegida con las flechas: los que pelean el título y el resto, con los cruces de costumbre.
    if (!q.then && table && (f.next ?? 0) > 0) { const then = nextOf(f.next!, q.zones?.map((z) => z.ids.length) ?? [ids.length])!; if (thenFits({ ...q, then }, ids.length) && size <= (f.next === 1 ? then.zones[0].from.length : 8)) { q.then = then; delete q.keys; delete q.cups; delete q.names; } }
    if (q.then && size && !q.keys) q.keys = f.next === 2 ? keysOf({ zones: q.then.zones.map((z) => ({ name: z.name, ids: z.from })) }, size) : autoKeys(size, (i) => `A${i + 1}`);
    if (q.cups && !cupsFit(lastPhase(q), ids.length, q.keys ? sizeOf(q.keys) : size)) { q.cups = extra(); if (!q.cups.length) delete q.cups; }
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
