/*
 * El año del NOA, como se juega de verdad: primero el Anual Tucumano y la Liga Norte Grande, y según cómo termina
 * cada uno se arma el Regional. Al final, la reclasificación decide cuántos lugares tiene cada zona el año siguiente.
 * Los formatos salen de los reglamentos 2026. No están publicados el del Desarrollo ni el de los clubes de Jujuy y
 * Santiago, ni quién sube al Anual: eso es una versión razonable, no el reglamento. Puro.
 */
import { clamp, findClub, rawFor } from '../data/model.ts';
import { table, type Result } from './league.ts';
import type { Real, Tier } from './real.ts';
import type { Turno } from './comun.ts';
import type { Path } from './clubcups.ts';
import { placeFor, type Cupos } from './cupos.ts';
import { titlePrizes, type Zone } from './zones.ts';

export interface Noa {
    /** 1: los torneos de clasificación. 2: el Regional. */ stage: 1 | 2;
    /** Cuántos del Anual van al Regional A (los demás lugares son de la Liga Norte Grande) y cuántos del Desarrollo al B. */ q: number; b: number;
    /** Cómo terminó la primera etapa: los cuatro torneos y lo que hizo el club. */
    first?: { divs: string[][]; div: number; pos: number; cup: string; results: Result[]; ko: Result[][]; /** Las fechas de esa etapa, para el calendario. */ cal?: { k: 'liga' | 'copa' | Turno | 'conti' | 'campeones' | 'reclas' | 'ascenso'; n: number }[] };
    /** Los cuatro de la reclasificación y sus partidos. */ re?: { ids: string[]; results: Result[] };
}
/** `cut`: cuántos van a playoffs. `laps`: ruedas. `top`: cuántos siguen jugando después de la primera rueda, con los puntos puestos. */
export const FORMAT: { cut: number; laps: number; top?: number }[] = [
    { cut: 4, laps: 1 }, { cut: 6, laps: 1 }, { cut: 4, laps: 1 }, { cut: 0, laps: 2 },
    { cut: 4, laps: 1 }, { cut: 0, laps: 1, top: 6 }, { cut: 4, laps: 1 }, { cut: 0, laps: 4 },
];
const NAMES = [['ar-noa-a', 'Regional del NOA A'], ['ar-noa-b', 'Regional del NOA B'], ['ar-noa-c', 'Regional del NOA C'], ['ar-noa-desarrollo', 'Desarrollo: Clausura'],
    ['ar-noa-anual', 'Anual Tucumano'], ['ar-noa-lng', 'Liga Norte Grande'], ['ar-noa-apertura', 'Desarrollo de Tucumán'], ['ar-noa-prov', 'Clasificatorio de Jujuy y Santiago']];
/** Quién juega cada torneo de la primera etapa. */
export const FIRST: string[][] = [
    ['ar-natacion-y-gimnasia', 'ar-tucuman-rugby-club', 'ar-huirapuca', 'ar-tucuman-lawn-tennis', 'ar-los-tarcos', 'ar-cardenales-r-c', 'ar-lince-rugby-club', 'ar-universitario-de-tucuman', 'ar-jockey-club-de-tucuman'],
    ['ar-jockey-club-salta', 'ar-universitario-de-salta', 'ar-tigres-r-c', 'ar-gimnasia-y-tiro', 'ar-tiro-federal-salta', 'ar-santiago-lawn-tennis-club', 'ar-old-lions-r-c', 'ar-santiago-rugby-club'],
    ['ar-aguara-guazu', 'ar-la-querencia', 'ar-tuc-tafi-viejo', 'ar-tuc-bajo-hondo', 'ar-tuc-san-martin', 'ar-tuc-corsarios', 'ar-tuc-coipu', 'ar-tuc-san-isidro-de-lules', 'ar-tuc-liceo', 'ar-tuc-monteros', 'ar-tuc-los-alisos', 'ar-tuc-cobras'],
    ['ar-noa-suri', 'ar-noa-gimnasia-de-jujuy', 'ar-noa-anatuya'],
];
export const isNoa = (real: Pick<Real, 'tiers'> | null) => real?.tiers[0]?.id === 'ar-noa-a';
const NONE = (): string[][] => [[], [], [], []];
/** Las divisiones de la carrera en la primera etapa: el Regional todavía está vacío. */
export const opening = (first: string[][]): string[][] => [...NONE(), ...first.map((d) => d.slice())];
export function openNoa(land: string): { real: Real; divs: string[][] } {
    const mean = (d: string[]) => d.reduce((v, id) => { const q = findClub('rugby', id); return v + (q ? rawFor('rugby', q) : 45); }, 0) / d.length, rank = (v: number) => clamp(Math.round((v - 36) / 4) / 2, 1, 6);
    const g = FIRST.map(mean), top = rank(Math.max(g[0], g[1])) + 0.5, by = [top, Math.max(1.5, top - 1), 1.5, 1, top - 0.5, top - 0.5, 1, 1];
    const tiers = NAMES.map(([id, name], i): Tier => ({ id, name, up: -1, swap: 0, rank: by[i] }));
    return { real: { zone: 'Tucumán, Salta, Santiago y Jujuy', tiers, short: false, land, home: {}, est: true, noa: { stage: 1, q: 8, b: 1 } }, divs: opening(FIRST) };
}
/** Una partida de antes, con el NOA en una sola pirámide: el club propio ocupa el lugar que tenía en su torneo. */
export function convertNoa(real: Real, divs: string[][], me: string): { real: Real; divs: string[][] } {
    const here = new Set(divs.flat()), gone = FIRST.flat().find((id) => !here.has(id)), o = openNoa(real.land);
    return { real: o.real, divs: o.divs.map((d) => d.map((id) => (id === gone ? me : id))) };
}
/** El Regional, con el orden final de los cuatro torneos. */
export function regional(n: Noa, o: string[][]): string[][] {
    const [tuc, lng, des, prov] = o, rest = lng.slice(10 - n.q), cut = Math.min(n.b - 1, rest.length);
    return [
        [...tuc.slice(0, n.q), ...lng.slice(0, 10 - n.q)],
        [...tuc.slice(n.q), ...rest.slice(0, rest.length - cut), ...des.slice(0, n.b)],
        [...des.slice(n.b, 6), ...prov, ...rest.slice(rest.length - cut)],
        des.slice(6),
    ];
}
/** Los cuatro de la reclasificación: los dos últimos del A y los dos primeros del B. */
export const reIds = (a: string[], b: string[]) => [...a.slice(-2), ...b.slice(0, 2)];
export const reTable = (n: Noa) => (n.re ? table('rugby', n.re.ids, n.re.results, false, true).map((r) => r.id) : []);
/** Cómo arranca el año siguiente. `o`: el orden final de los cuatro del Regional. `champ`: el campeón del C. */
export function following(n: Noa, o: string[][], champ: string | undefined): { first: string[][]; q: number; b: number } {
    const g = n.first!.divs.map((d) => d.slice()), all = o.flat(), at = (id: string) => all.indexOf(id), by = (l: string[]) => l.slice().sort((a, b) => at(a) - at(b)), home = [...g[0], ...g[2]];
    const next = [...o[0].slice(0, -2), ...reTable(n).slice(0, 2)], last = o[1].at(-1)!;
    const q = clamp(next.filter((id) => home.includes(id)).length, 4, 9), b = clamp(n.b + (champ && g[2].includes(champ) ? 1 : g[2].includes(last) ? -1 : 0), 1, 3);
    const swap = (up: string, a: number, down: string, z: number) => { g[z][g[z].indexOf(down)] = up; g[a][g[a].indexOf(up)] = down; };
    const best = by(g[2])[0], worst = by(g[0]).at(-1)!, low = by(g[1]).at(-1)!;
    if (at(best) < at(worst)) swap(best, 2, worst, 0);
    if (champ && g[3].includes(champ)) swap(champ, 3, low, 1);
    return { first: g, q, b };
}
/** Qué da cada puesto del torneo `i`. */
export function noaZones(n: Pick<Noa, 'q' | 'b'>, i: number, size: number, cupos?: Cupos, path?: Path): (Zone | null)[] {
    const plus = (z: Zone, k: number): Zone | null => {
        const p = cupos && path !== 'pais' ? placeFor(cupos, 'ar-noa-a', k + 1, false) : null, own = path === 'america' ? '' : z.label, label = [own, p].filter(Boolean).join(' · ');
        return label ? { ...z, label } : null;
    };
    const A: Zone = { kind: 'ascenso', label: 'Regional A' }, B: Zone = { kind: 'copa', label: 'Regional B' }, C: Zone = { kind: 'playoff2', label: 'Regional C' };
    // Los cuatro que juegan el título clasifican por cómo terminan: el campeón va al Interior A.
    const prizes = [...(path === 'america' ? [] : ['Campeón: Torneo del Interior A', 'Los otros tres: Torneo del Interior B']), ...titlePrizes(4, (p) => (cupos && path !== 'pais' ? placeFor(cupos, 'ar-noa-a', p, p === 1) : null))];
    const semi = (k: number, z: Zone): Zone => (k < 4 ? { kind: 'playoff', label: `Semifinal · ${z.label}` } : z);
    return Array.from({ length: size }, (_, k): Zone | null => {
        if (i === 0) return k >= size - 2 ? { kind: 'baja', label: 'Reclasificación' } : k < 4 ? { kind: 'playoff', label: ['Semifinal', ...prizes].join(' · ') } : plus({ kind: 'copa', label: k === 4 ? 'Torneo del Interior B' : 'Reválida del Interior B' }, k);
        if (i === 1) return k < 2 ? { kind: 'playoff', label: 'Semifinal y reclasificación' } : k < 6 ? { kind: 'playoff2', label: 'Cuartos de final' } : null;
        if (i === 2) return k < 4 ? { kind: 'playoff', label: 'Semifinal' } : null;
        if (i === 4) return semi(k, k < n.q ? A : B);
        if (i === 5) return k < 10 - n.q ? A : k >= size - (n.b - 1) ? C : B;
        if (i === 6) return semi(k, k < n.b ? B : k < 6 ? C : { kind: 'baja', label: 'Clausura' });
        return i === 7 ? C : null;
    });
}
/** El torneo en una frase, para la pantalla. */
export function noaNote(n: Pick<Noa, 'q' | 'b'>, i: number): string {
    return [
        'Diez clubes a una rueda. Los cuatro primeros juegan semifinales y final. Los dos últimos van a la reclasificación con los dos mejores del B.',
        'Ocho clubes a una rueda. Los dos primeros van directo a la semifinal, y también a la reclasificación con los dos últimos del A. Del tercero al sexto juegan los cuartos.',
        'Una rueda, semifinales y final. Si lo gana un club del Desarrollo, el año que viene el Desarrollo tiene un lugar más en el B.',
        'La juegan los del Desarrollo que no entraron al Regional, ida y vuelta.',
        `Nueve clubes a una rueda, con semifinales y final. Los ${n.q} primeros van al Regional A y el resto al B.`,
        `Ocho clubes. Después de la primera rueda, los seis primeros juegan otra con los puntos puestos. Los ${10 - n.q} primeros van al Regional A.`,
        `Doce clubes a una rueda, con semifinales y final. ${n.b === 1 ? 'El primero va' : `Los ${n.b} primeros van`} al Regional B y los que siguen, hasta el sexto, al C.`,
        'Tres clubes que después juegan el Regional C.',
    ][i];
}
