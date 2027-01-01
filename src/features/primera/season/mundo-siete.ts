/*
 * El seven que se juega mientras tanto: el circuito de selecciones con sus tres niveles y el Mundial de seven, los Juegos
 * Olímpicos y las ligas profesionales. Como las otras copas del mundo, no se guarda nada: sale de la semilla del año. Los
 * equipos de las ligas van por su ciudad o su región. Puro.
 */
import { createRng, hashSeed, type Rng } from '../../career/engine/random.ts';
import { clamp, type Gender } from '../data/model.ts';
import { playTour, type Tour } from './around.ts';
import { playCopa, type Ano, type Copa } from './copas.ts';
import { nations } from './cups.ts';
import { fixture, quick7, seeded, table, winnerOf, type Result, type Row } from './league.ts';
import { FINALS, LEVEL_NAME, LEVEL_TEAMS, sevenLevel, shapeFor, STAGES, TO_WORLD, TOUR_POINTS, WORLD_SEVEN, zoneOf } from './sietes.ts';
import { codeOf } from './world.ts';

/** Los equipos de las ligas profesionales y cuánto valen de a siete. */
const PRO: Record<string, number> = {
    'vint-7-hyderabad': 80, 'vint-7-bengaluru': 78, 'vint-7-chennai': 82, 'vint-7-delhi': 80, 'vint-7-kalinga': 77, 'vint-7-mumbai': 78,
    'vint-7-inglaterra': 84, 'vint-7-celtas': 82, 'vint-7-francia': 85, 'vint-7-pacifico': 87, 'vint-7-norteamerica': 83, 'vint-7-iberoamerica': 85,
    'vint-7-minneapolis': 74, 'vint-7-nueva-york': 76, 'vint-7-pittsburgh': 73, 'vint-7-memphis': 75, 'vint-7-austin': 75, 'vint-7-salt-lake': 76, 'vint-7-san-jose': 74, 'vint-7-los-angeles': 75,
};
const ids = (from: number, to: number) => Object.keys(PRO).slice(from, to);
/** La parte del año en la que se juega cada uno, de 0 a 1. */
const tramo = (done: number, a: number, b: number) => (done >= 1 ? 1 : clamp((done - a) / (b - a), 0, 1));
const mezcla = <T,>(l: T[], rng: Rng): T[] => { const o = l.slice(); for (let i = o.length - 1; i > 0; i--) { const j = rng.int(0, i); [o[i], o[j]] = [o[j], o[i]]; } return o; };

/** Una etapa: grupos, cruces y el orden en que terminaron. */
function etapa(l: string[], lv: (id: string) => number, key: string): { grupos: [string, string][]; games: Result[]; orden: string[] } {
    const n = shapeFor(l.length), rng = createRng(hashSeed(key)), by = l.slice().sort((a, b) => lv(b) - lv(a) || a.localeCompare(b)), g: string[][] = Array.from({ length: n.groups }, () => []);
    for (let i = 0; i < by.length; i += n.groups) mezcla(by.slice(i, i + n.groups), rng).forEach((id, k) => g[k].push(id));
    const juega = (h: string, a: string, ko = false) => quick7(h, a, lv(h), lv(a), rng, ko), grupos = g.flatMap((x) => fixture(x, false).flat()), games = grupos.map(([h, a]) => juega(h, a));
    const T = g.map((x) => table('rugby', x, games, false, false, { pts: [3, 2, 1], plain: true })), best = (k: number) => T.flatMap((t) => t[k] ?? []).sort((a, b) => b.pts - a.pts || b.pf - b.pc - (a.pf - a.pc) || a.id.localeCompare(b.id)).map((r) => r.id), todos = Array.from({ length: Math.max(...g.map((x) => x.length)) }, (_, k) => best(k)).flat();
    if (!n.advance) return { grupos, games, orden: todos };
    let left = seeded([...Array.from({ length: n.advance }, (_, k) => best(k)).flat(), ...best(n.advance).slice(0, n.thirds ?? 0)]).flat(); const pasan = new Set(left), atras: string[][] = [todos.filter((id) => !pasan.has(id))];
    while (left.length > 1) { const day: Result[] = []; for (let i = 0; i < left.length; i += 2) day.push(juega(left[i], left[i + 1], true)); games.push(...day); left = day.map(winnerOf); const van = new Set(left); atras.push(day.flatMap((r) => [r.h, r.a]).filter((id) => !van.has(id)).sort((a, b) => todos.indexOf(a) - todos.indexOf(b))); }
    return { grupos, games, orden: [...left, ...atras.reverse().flat()] };
}
/** Un circuito: varias etapas que suman puntos para una tabla. */
function circuito(y: Ano, q: { id: string; name: string; hint: string; teams: string[]; donde: string[]; zone?: string }, lv: (id: string) => number, done: number): Copa {
    const now = done >= 1 ? q.donde.length : Math.min(q.donde.length - 1, Math.floor(q.donde.length * done + 1e-9)), pts = new Map(q.teams.map((id) => [id, 0])), results: Result[] = [], oros = new Map<string, number>();
    const rounds = q.donde.map((d, k) => { const e = etapa(q.teams, lv, `${y.seed}:${q.id}:${k}`); if (k >= now) return e.grupos; results.push(...e.games); e.orden.forEach((id, i) => pts.set(id, pts.get(id)! + (TOUR_POINTS[i] ?? 0))); oros.set(e.orden[0], (oros.get(e.orden[0]) ?? 0) + 1); return e.games.map((r): [string, string] => [r.h, r.a]); });
    const rows = table('rugby', q.teams, results, false, false, { plain: true }).map((r): Row => ({ ...r, pts: pts.get(r.id)! })).sort((a, b) => b.pts - a.pts || (oros.get(b.id) ?? 0) - (oros.get(a.id) ?? 0) || b.pf - b.pc - (a.pf - a.pc) || a.id.localeCompare(b.id));
    return { id: `copa-${q.id}`, name: q.name, zone: q.zone ?? '', group: 'copa', tier: -1, up: 0, down: 0, cut: 0, ids: q.teams, hint: q.hint, siete: true, etapas: q.donde, rounds, now, results, rows, ko: [], champion: done >= 1 ? rows[0].id : null };
}
/** Las sedes de los próximos Juegos. */
const SEDE: Record<number, string> = { 2028: 'USA', 2032: 'AUS' };
export const hayJuegos = (season: number) => (2026 + season) % 4 === 0;
/** Los doce de los Juegos: el que los recibe, los cuatro mejores del circuito, el mejor de cada zona y los que siguen. */
export function olimpicos(gender: Gender, year: number, by: Map<string, string>, lv: (id: string) => number): string[] {
    const code = new Map([...by].map(([c, id]) => [id, c])), all = [...by.values()].sort((a, b) => lv(b) - lv(a) || a.localeCompare(b)), out = new Set<string>([by.get(SEDE[year] ?? '') ?? '', ...all.slice(0, 4)].filter(Boolean)), vistas = new Set<string>();
    for (const id of all) { const z = zoneOf(gender, code.get(id)!)?.id; if (!z || vistas.has(z) || out.has(id)) continue; vistas.add(z); if (out.size < 11) out.add(id); }
    for (const id of all) if (out.size < 12) out.add(id);
    return [...out];
}

/** Todo el seven del año, a la altura en la que va la temporada. */
export function sietesDe(y: Ano): Copa[] {
    if (y.sport !== 'rugby') return [];
    const by = new Map(nations('rugby', y.gender).map((c) => [codeOf(c.id), c.id])), code = new Map([...by].map(([c, id]) => [id, c])), lv = (id: string) => PRO[id] ?? sevenLevel(y.gender, code.get(id) ?? '', y.level(id)), year = 2026 + y.season, out: Copa[] = [];
    const nivel = LEVEL_TEAMS[y.gender].map((l) => l.flatMap((k) => by.get(k) ?? [])), cuando: [number, number][] = [[0, 0.8], [0.25, 0.7], [0.1, 0.3]], HINT = ['Seis etapas que suman puntos. Después, las ocho van al Mundial de seven.', 'Tres etapas. Las cuatro primeras van al Mundial de seven.', 'Una etapa, con el mejor de cada zona.'];
    const niveles = nivel.map((teams, k) => (teams.length < 4 ? null : circuito(y, { id: `siete-${k + 1}`, name: LEVEL_NAME[k], hint: HINT[k], teams, donde: STAGES[k] }, lv, tramo(y.done, ...cuando[k])))), dos = niveles[1];
    for (const q of niveles) if (q) out.push(q);
    const final = tramo(y.done, 0.8, 1);
    if (dos?.champion && final > 0) out.push(circuito(y, { id: 'siete-mundial', name: WORLD_SEVEN, hint: 'Tres etapas con los doce mejores del circuito.', teams: [...nivel[0], ...dos.rows.slice(0, TO_WORLD).map((r) => r.id)], donde: FINALS }, lv, final));
    const copa = (id: string, name: string, hint: string, teams: string[], done: number, zone = ''): Copa => playCopa({ id, name, zone, hint, teams, groups: 3, advance: 2, thirds: 2, siete: true }, { ...y, done, level: lv });
    if (hayJuegos(y.season) && by.size >= 12) { const t = tramo(y.done, 0.48, 0.56); out.push(copa('siete-juegos', 'Juegos Olímpicos', 'Doce selecciones, cada cuatro años. Se juegan en julio.', olimpicos(y.gender, year, by, lv), t)); }
    const liga = (q: Pick<Tour, 'id' | 'name' | 'zone'> & Partial<Tour> & { hint: string }, done: number): Copa => { const { hint, ...t } = q; return { ...playTour('rugby', { group: 'copa', tier: -1, up: 0, down: 0, cut: 0, ids: [], rounds: [], ...t, siete: true }, y.seed, lv, done), hint, siete: true }; };
    if (y.gender === 'm') { const l = ids(0, 6); out.push(liga({ id: 'copa-siete-india', name: 'Rugby Premier League', zone: '', ids: l, rounds: fixture(l, true), cut: 4, hint: 'Seis ciudades de la India, en dos semanas de junio.' }, tramo(y.done, 0.4, 0.48))); }
    out.push(circuito(y, { id: 'siete-ultimate', name: 'Ultimate Sevens', hint: 'Seis equipos y cuatro fines de semana en Europa.', teams: ids(6, 12), donde: ['Madrid', 'Cardiff', 'Biarritz', 'Londres'] }, lv, tramo(y.done, 0.6, 0.75)));
    const usa = ids(12, 20).sort((a, b) => lv(b) - lv(a) || a.localeCompare(b)); out.push(liga({ id: 'copa-siete-eeuu', name: 'Premier Sevens', zone: '', ids: usa, knockout: true, hint: 'Ocho ciudades de los Estados Unidos, a mata-mata.' }, tramo(y.done, 0.5, 0.7)));
    return out;
}
