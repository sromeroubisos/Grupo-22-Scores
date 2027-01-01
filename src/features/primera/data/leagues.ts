/*
 * Las ligas reales: qué clubes juegan en cada una y a cuál se asciende. Los renglones los genera
 * scripts/gen-primera-clubs.ts; acá se leen y se arman las pirámides. Puro.
 */
import { HOCKEY_LEAGUES, RUGBY_LEAGUES } from './leagues.generated.ts';
import type { Conf } from './eras.ts';
import type { Gender, Sport } from './model.ts';
import type { Region } from './regions.ts';
import { zonesOf } from './within.ts';
import { FORMATOS } from './formatos.ts';

export interface RealLeague {
    id: string; name: string; zone: string; gender: Gender;
    /** A cuál asciende, o null si es la más alta. */ up: string | null; /** Cuántos suben. */ swap: number;
    /** El orden de fuerza de los clubes es aproximado: esa liga no publica tablas completas. */ est: boolean;
    /** Lugares en el Torneo del Interior A y B. */ a: number; b: number;
    /** Del más fuerte al más flojo. */ clubs: string[];
    /** Armada a mano, y con quiénes comparte una copa. */ own?: true; cup?: SharedCup; inter?: SharedCup; cup3?: SharedCup; cup4?: SharedCup; /** Cómo se juega, si no es lo de siempre. */ fmt?: Fmt;
    /** Cuántos juegan un partido de acceso con los de arriba, además de los que suben directo, y si es en la cancha del de abajo. */ ac?: number; abajo?: true; /** El torneo de franquicias del que sale, si es uno a medida. */ fran?: string;
}
/** Una copa que juegan juntos los clubes de varias ligas. */
/** Cómo se juega una copa: los grupos (cero, mata-mata), cuántos pasan de cada uno y las vueltas. */
export interface CupForm { groups?: number; pass?: number; laps?: 1 | 2 }
export interface SharedCup extends CupForm { name: string; /** Las otras ligas. */ with: string[]; /** Cuántos entran de cada liga. Si falta, todos. */ top?: number; /** Y cuántos de una en particular, si no es lo de todas. Cero, todos. */ por?: Record<string, number>; /** El campeón juega la Libertadores. */ lib?: true }
/** Las opciones de cada cosa. Cero: sin grupos, o todos los de cada liga. */
export const GROUP_OPTIONS = [0, 2, 4, 8], PASS_OPTIONS = [1, 2, 4], TOP_OPTIONS = [0, 1, 2, 3, 4, 6, 8, 10, 12, 16];
/** Las copas que puede tener una división: hasta cuatro. */
export const COPAS = ['cup', 'inter', 'cup3', 'cup4'] as const;
export type ClaveCopa = (typeof COPAS)[number];
/** Las copas que trae una liga, para pasarlas a otra parte. */
export const susCopas = (q: Partial<Record<ClaveCopa, SharedCup>>, con: (c: SharedCup) => SharedCup = (c) => c): Partial<Record<ClaveCopa, SharedCup>> => Object.fromEntries(COPAS.flatMap((k) => (q[k] ? [[k, con(q[k]!)]] : [])));
/** Una copa vista desde otras ligas: las que no están se sacan. */
export const copaCon = (q: SharedCup, esta: (id: string) => boolean): SharedCup => ({ ...q, with: q.with.filter(esta), ...(q.por ? { por: Object.fromEntries(Object.entries(q.por).filter(([id]) => esta(id))) } : {}) });
/** Cuántos entran de una liga. Cero, todos. */
export const entran = (q: Pick<SharedCup, 'top' | 'por'>, league: string) => q.por?.[league] ?? q.top ?? 0;
/**
 * Una copa de todo el país: entra entera la primera de la lista y, de las demás, los mejores hasta completar 16, 32 o 64.
 * Cada una manda la mitad de los lugares que dejó la anterior. La división que la organiza tiene cuatro lugares asegurados.
 */
export function copaDeTodos(name: string, duena: string, ligas: { id: string; n: number }[]): SharedCup {
    const [a, ...l] = ligas, fijo = (q: { id: string; n: number }) => (q.id === duena ? Math.min(4, q.n) : 0), R = l.reduce((v, q) => v + fijo(q), 0), total = ligas.reduce((v, q) => v + q.n, 0), size = [64, 32, 16, 8].find((v) => v <= total && v > a.n + R), por: Record<string, number> = { [a.id]: 0 };
    let left = size ? size - a.n - R : Infinity;
    for (const [i, q] of l.entries()) {
        const cap = q.n - fijo(q), resto = l.slice(i + 1).reduce((v, x) => v + x.n - fijo(x), 0), va = left === Infinity ? cap : Math.min(cap, left, Math.max(left - resto, Math.ceil(left / 2))), n = va + fijo(q);
        if (n > 0) { por[q.id] = n === q.n ? 0 : n; left -= va; }
    }
    return { name, with: Object.keys(por).filter((id) => id !== duena), por };
}
/** Las copas que se le dan a una división: la que comparte con otras de cerca y la internacional. */
export type Copas = Partial<Record<ClaveCopa, SharedCup | null>>;
/** Una división armada a mano. Se cuelga de una liga del catálogo o arranca sola; `down`: la que antes subía a `up` y ahora sube a esta. */
/** Una liga de afuera de la pirámide con la que se cruzan los playoffs, como estaba al empezar la carrera. */
export interface Far { name: string; zone: string; clubs: string[]; laps?: 1 | 2; mas?: number; conf?: Conf | null }
/** Los playoffs cruzados: con qué liga y cuántos entran de cada una. */
export interface Cruce { with: string; n: number; far?: Far }
/** El formato de una liga cuando se lo cambia: veces que se enfrentan y cuántos juegan los playoffs (cero, gana la tabla). */
export interface Fmt { /** Los puntos que se le descuentan a cada club en la tabla. Vale una temporada. */ menos?: Record<string, number>; /** El punto bonus ofensivo: por cuatro tries, gane o pierda, o por ganar con tres más que el rival. Si falta, por cuatro. */ bonus?: 'cuatro' | 'tres'; laps?: 1 | 2; cut?: number; /** Apertura y Clausura: el año se parte en dos torneos, cada uno con su tabla, sus playoffs y su campeón. La tabla anual, con todo, es la de los ascensos y los descensos. */ dos?: boolean; /** Partidos de más o de menos, los que siguen en otra rueda y cómo se sube: ver `Regla`. */ mas?: number; top?: number; sube?: 'tabla' | 'directo' | 'espera' | null; /** Las conferencias. Null, si se las sacó. */ conf?: Conf | null; /** Los playoffs se juegan con los de otra liga. Null, si se lo sacó. */ cruce?: Cruce | null; /** Cómo se arma el cuadro: por sorteo, cruzando las conferencias o con la final entre las conferencias. Si falta, el mejor contra el peor. */ ko?: KoForm | null; /** Las copas cambiadas dentro de una carrera. Null, si se la sacó. */ cups?: Copas }
export type KoForm = 'sorteo' | 'cruce' | 'conf';
/** Hasta cuántos entran de cada liga en los playoffs cruzados. */
export const MAX_CRUCE = 4;
export interface OwnDivision { id: string; name: string; zone: string; gender: Gender; up: string | null; swap: number; /** Cuántos más se juegan el lugar en un play-out con los de arriba. Si falta, como venía. */ ac?: number; down: string | null; clubs: string[]; cup?: SharedCup; inter?: SharedCup; cup3?: SharedCup; cup4?: SharedCup; fmt?: Fmt; /** El torneo de franquicias del que sale, si es uno a medida. */ fran?: string }
/** Hasta cuántos clubes entran en una división: con una sola tabla y con grupos. */
export const MAX_TABLA = 30, MAX_GRUPOS = 40;
export const caben = (f?: Fmt | null) => (f?.conf ? MAX_GRUPOS : MAX_TABLA);
/** En cuántos grupos se puede partir una división. */
export const GRUPOS = [2, 3, 4, 5, 6, 8];
const parse = (rows: string[]): RealLeague[] => rows.map((r) => {
    const [id, name, zone, gender, up, swap, est, a, b, clubs] = r.split('|');
    return { id, name: name.replace('Rugby Americas', 'Rugby Américas'), zone, gender: gender as Gender, up: up || null, swap: Number(swap), est: est === '1', a: Number(a), b: Number(b), clubs: clubs.split(',') };
});
/** Las copas de un país, a eliminación: qué ligas las juegan. En la carrera van entre las fechas de la liga. */
const NATIONAL_CUPS: Record<string, SharedCup> = {
    'es-dh': { name: 'Copa del Rey', with: ['es-elite'] }, prem: { name: 'Copa de la Premiership', with: [] }, 'it-serie-a-elite': { name: 'Copa Italia', with: [] },
    'wa-premier': { name: 'Copa de Gales', with: ['wa-campeonato'] }, 'sc-premier': { name: 'Copa de Escocia', with: ['sc-nacional'] }, 'pt-honra': { name: 'Copa de Portugal', with: ['pt-primeira'] },
};
/** Le pone a una liga del catálogo su formato de verdad. */
function conRegla(l: RealLeague): RealLeague {
    const q = FORMATOS[l.id]; if (!q) return l;
    const { swap, ac, abajo, ...fmt } = q;
    return { ...l, ...(swap !== undefined ? { swap } : {}), ...(ac ? { ac } : {}), ...(abajo ? { abajo } : {}), ...(Object.keys(fmt).length ? { fmt: structuredClone(fmt) } : {}) };
}
export const LEAGUES: Record<Sport, RealLeague[]> = { rugby: parse(RUGBY_LEAGUES).map((l) => (NATIONAL_CUPS[l.id] ? { ...l, cup: NATIONAL_CUPS[l.id] } : l)).map(conRegla), hockey: parse(HOCKEY_LEAGUES).map(conRegla) };
export const leagueById = (sport: Sport, id: string) => LEAGUES[sport].find((l) => l.id === id);
const copyOf = (l: RealLeague[]) => l.map((q) => ({ ...q, clubs: q.clubs.slice() }));
const BASE: Record<Sport, RealLeague[]> = { rugby: copyOf(LEAGUES.rugby), hockey: copyOf(LEAGUES.hockey) };
const ZONE: Record<string, string> = Object.fromEntries(Object.values(LEAGUES).flat().flatMap((l) => l.clubs.map((c) => [c, l.zone])));
/** De qué zona es un club, o vacío si no juega ninguna liga del catálogo. */
export const zoneOf = (id: string) => ZONE[id] ?? '';
export const OWN_DIVISION = 'mia-';
/** Los torneos de franquicias que se pueden rehacer a medida. */
export const DE_FRANQUICIAS: readonly string[] = ['sra', 'super-rugby', 'currie-premier', 'supercopa', 'urc', 'us-mlr'];
/** De qué torneo sale uno a medida, o el mismo si es del juego. */
export const torneoDe = (id: string) => leagueById('rugby', id)?.fran ?? id;
/** Si se armó a mano. Si no, es una liga del juego cambiada: lleva su mismo id y manda sobre ella. */
export const isOwn = (id: string) => id.startsWith(OWN_DIVISION);
/** Una liga como viene en el juego. */
export const originalLeague = (sport: Sport, id: string) => BASE[sport].find((l) => l.id === id);
/** Cuántos suben directo y cuántos por play-out. En las de `PLAYOUT`, el único que sube lo juega. */
const directos = (l: RealLeague) => (l.ac === undefined && l.swap === 1 && PLAYOUT.includes(l.id) ? { swap: 0, ac: 1 } : { swap: l.swap, ac: l.ac ?? 0 });
/** Una liga del juego, lista para cambiarla. El lugar en la pirámide no se toca. */
export const editOf = (l: RealLeague): OwnDivision => ({ id: l.id, name: l.name, zone: l.zone, gender: l.gender, up: l.up, ...(l.up ? directos(l) : { swap: l.swap }), down: null, clubs: l.clubs.slice(), ...susCopas(l), ...(l.fmt ? { fmt: l.fmt } : {}) });
/** Las menos clubes con los que se puede jugar una división. */
export const LEAST = 4;
/** El catálogo con las ligas cambiadas y las divisiones armadas a mano. Lo que no está en la lista vuelve a ser como era. */
export function applyDivisions(sport: Sport, list: OwnDivision[]) {
    const l = copyOf(BASE[sport]), at = (id: string | null) => l.find((q) => q.id === id);
    // Las cambiadas, en el orden en que se guardaron: si dos quieren al mismo club, se queda con la última.
    for (const d of list) {
        const q = isOwn(d.id) ? undefined : at(d.id); if (!q || q.gender !== d.gender) continue;
        // El club que llega deja la que tenía en esa pirámide, salvo que la deje sin torneo.
        const rest = pyramid(l, d.id).filter((x) => x !== q).map((x) => ({ x, clubs: x.clubs.filter((id) => !d.clubs.includes(id)) })), stay = new Set(rest.filter((r) => r.clubs.length < LEAST).flatMap((r) => r.x.clubs)), clubs = d.clubs.filter((id) => !stay.has(id));
        q.name = d.name; if (q.up && d.ac !== undefined) { q.swap = d.swap; q.ac = d.ac; } else if (q.up && q.swap !== d.swap) { q.swap = d.swap; delete q.ac; } for (const k of COPAS) { if (d[k]) q[k] = d[k]; else delete q[k]; } if (d.fmt) q.fmt = d.fmt;
        if (clubs.length >= LEAST) { q.clubs = clubs; for (const r of rest) if (r.clubs.length >= LEAST) r.x.clubs = r.clubs; }
    }
    let left = list.filter((d) => isOwn(d.id));
    const add = (d: OwnDivision, up: RealLeague | undefined) => {
        l.push({ id: d.id, name: d.name, zone: up?.zone ?? d.zone, gender: d.gender, up: up?.id ?? null, swap: up ? d.swap : 0, ...(up && d.ac ? { ac: d.ac } : {}), est: false, a: 0, b: 0, clubs: d.clubs.slice(), own: true, ...susCopas(d), ...(d.fmt ? { fmt: d.fmt } : {}), ...(d.fran ? { fran: d.fran } : {}) });
        const kid = at(d.down); if (up && kid && kid.up === up.id) kid.up = d.id;
    };
    // Primero las que cuelgan de una que ya está. Si se borró la de arriba, queda como una liga aparte.
    while (left.length) {
        const ready = left.filter((d) => !d.up || at(d.up)), now = ready.length ? ready : left;
        for (const d of now) { const up = at(d.up); add(d, up?.gender === d.gender ? up : undefined); }
        left = left.filter((d) => !now.includes(d));
    }
    LEAGUES[sport].splice(0, LEAGUES[sport].length, ...l);
    // El club que se pasó a una división nueva deja la que tenía en esa misma pirámide.
    for (const d of LEAGUES[sport].filter((q) => q.own)) for (const q of systemOf(sport, d.id)) if (q !== d && !q.own) { const rest = q.clubs.filter((id) => !d.clubs.includes(id)); if (rest.length >= LEAST) q.clubs = rest; else d.clubs = d.clubs.filter((id) => !q.clubs.includes(id)); }
    for (const id of Object.keys(ZONE)) if (id.startsWith('propio-')) delete ZONE[id];
    for (const d of LEAGUES[sport]) for (const id of d.clubs) ZONE[id] ??= d.zone;
}
/** El Regional del Noroeste se arma cada año con dos etapas: su formato no se toca. */
export const fixedForm = (sport: Sport, id: string) => systemOf(sport, id)[0]?.id === 'ar-noa-a';
/** Con quién cruza los playoffs cada liga del catálogo, vista desde los dos lados. Cada una se cruza con una sola: manda la primera. */
export function crosses(sport: Sport): Map<string, Cruce> {
    const out = new Map<string, Cruce>();
    for (const l of LEAGUES[sport]) { const q = l.fmt?.cruce, to = q && leagueById(sport, q.with); if (!q || !to || to === l || to.gender !== l.gender || fixedForm(sport, l.id) || fixedForm(sport, to.id) || out.has(l.id) || out.has(to.id)) continue; out.set(l.id, { with: to.id, n: q.n }); out.set(to.id, { with: l.id, n: q.n }); }
    return out;
}
/** Esa liga, para guardarla en una carrera que no la tiene en su pirámide. */
export function farOf(sport: Sport, id: string): Far | undefined { const l = leagueById(sport, id); return l && { name: l.name, zone: l.zone, clubs: l.clubs.slice(), ...(l.fmt?.laps ? { laps: l.fmt.laps } : {}), ...(l.fmt?.mas ? { mas: l.fmt.mas } : {}), ...(l.fmt?.conf ? { conf: structuredClone(l.fmt.conf) } : {}) }; }
/** En qué escalón de su pirámide está: cero, la más alta. */
export function stepOf(sport: Sport, id: string | null): number { let n = 0; for (let l = id ? leagueById(sport, id) : undefined; l?.up && n < 20; l = leagueById(sport, l.up)) n++; return n; }
/** Dónde se puede meter una división nueva en esa pirámide: debajo de una liga, o entre dos. */
export const spotsIn = (sport: Sport, id: string): { up: RealLeague; down: RealLeague | null }[] => systemOf(sport, id).flatMap((up, _, all) => [...all.filter((q) => q.up === up.id).map((down) => ({ up, down })), { up, down: null }]);
/** Las más altas de cada zona, en el orden del catálogo. */
export const tops = (sport: Sport, gender: Gender) => LEAGUES[sport].filter((l) => !l.up && l.gender === gender);
/** En qué parte del mundo se juega, para no buscar entre cuarenta ligas juntas. */
export const PARTS = ['Argentina', 'Sudamérica', 'Norteamérica', 'Europa', 'Oceanía', 'África', 'Asia'] as const;
export type Part = (typeof PARTS)[number];
/** Los países de cada región, con las mismas que Mi Club. Lo que no está es de la Argentina. */
const AREAS: [Region, Part, string[]][] = [
    ['sa', 'Sudamérica', ['Sudamérica', 'Uruguay', 'Chile', 'Brasil', 'Paraguay', 'Colombia', 'Perú', 'Bolivia', 'Ecuador', 'Venezuela']],
    ['na', 'Norteamérica', ['Norteamérica', 'Estados Unidos', 'Canadá', 'México', 'Costa Rica', 'Guatemala', 'Trinidad y Tobago', 'Islas Caimán']],
    ['eu', 'Europa', ['Europa', 'Europa y Sudáfrica', 'Francia', 'Inglaterra', 'España', 'Portugal', 'Italia', 'Irlanda', 'Gales', 'Escocia', 'Alemania', 'Polonia', 'Georgia', 'Rusia', 'Rumania', 'Bélgica', 'Países Bajos', 'Chequia', 'Suiza', 'Suecia', 'Dinamarca', 'Noruega', 'Austria y Hungría', 'Ucrania', 'Croacia', 'Serbia', 'Lituania', 'Israel', 'Finlandia', 'Bulgaria']],
    ['oc', 'Oceanía', ['Oceanía', 'Australia', 'Nueva Zelanda', 'Fiyi', 'Samoa', 'Papúa Nueva Guinea']],
    ['af', 'África', ['África', 'Sudáfrica', 'Kenia', 'Uganda', 'Namibia', 'Zambia', 'Madagascar', 'Botsuana', 'Nigeria']],
    ['as', 'Asia', ['Asia', 'Japón', 'Corea del Sur', 'Hong Kong', 'Sri Lanka', 'Golfo', 'Mongolia']],
];
const AREA = new Map(AREAS.flatMap(([id, part, l]) => l.flatMap(zonesOf).map((z): [string, { id: Region; part: Part }] => [z, { id, part }])));
export const partOf = (zone: string): Part => AREA.get(zone)?.part ?? 'Argentina';
/** La región de una liga. */
export const areaOf = (zone: string): Region => AREA.get(zone)?.id ?? 'ar';
/** La pirámide entera de una liga: primero la más alta y después las que cuelgan de ella, por escalón. */
export const systemOf = (sport: Sport, id: string): RealLeague[] => pyramid(LEAGUES[sport], id);
function pyramid(all: RealLeague[], id: string): RealLeague[] {
    const at = (k: string) => all.find((l) => l.id === k); let top = at(id);
    while (top?.up) top = at(top.up);
    if (!top) return [];
    const out = [top];
    for (let i = 0; i < out.length; i++) out.push(...all.filter((l) => l.up === out[i].id));
    return out;
}
/** A qué liga vuelve cada club si desciende, donde de una misma cuelgan varias. */
export const HOME_LEAGUE: Record<string, string> = Object.fromEntries(([
    ['ar-patagonia-austral', 'ar-trelew-r-c ar-bigornia-r-c ar-chenque-r-c ar-deportivo-portugues'],
    ['ar-patagonia-cordillerano', 'ar-neuquen-r-c ar-roca-r-c ar-marabunta-r-c'],
    ['ar-patagonia-tdf', 'ar-club-las-aguilas'],
    ['ar-centro-super8c', 'ar-jockey-club-cordoba ar-tala-rugby-club ar-cordoba-athletic-club ar-club-la-tablada ar-club-universitario-de-cordoba ar-club-palermo-bajo ar-uru-cure-rugby-club ar-jockey-club-villa-maria ar-san-martin-de-villa-maria ar-carlos-paz-rugby-club ar-baguales-r-c ar-cordoba-rugby-club ar-alta-gracia-r-c ar-los-cuervos-r-c'],
    ['ar-noa-andina', 'ar-los-teros-r-c ar-los-hurones ar-catamarca-rugby-club'],
    ['ar-centro-desarrollo-1', 'ar-san-francisco-r-c ar-santa-rosa-de-cordoba ar-cba-taborin ar-cba-hurones-de-arroyito ar-cba-universidad-nacional'],
    ['ar-centro-desarrollo-2', 'ar-aero-club-rio-iv ar-rio-tercero-r-c ar-c-s-la-carlota ar-cba-jockey-club-rio-cuarto ar-cba-ranqueles'],
    ['ar-litoral-entre-rios', 'ar-club-tilcara'],
    ['ar-litoral-santa-fe', 'ar-crar ar-alma-juniors ar-universitario-de-santa-fe ar-la-salle-jobson'],
    ['ar-litoral-rosario', 'ar-logaritmo-rugby-club ar-los-caranchos ar-c-a-provincial ar-cha-roga-r-c ar-regatas-belgrano-san-nicolas ar-gimnasia-y-esgrima-de-pergamino ar-pampas-de-rufino'],
    ['ar-pampeana-uroba-sur', 'ar-universitario-de-bahia-blanca ar-estudiantes-de-olavarria ar-los-miuras'],
    ['ar-pampeana-mar-del-plata', 'ar-club-los-50 ar-bigua ar-union-del-sur ar-pueyrredon-de-mar-del-plata ar-uncas'],
    ['ar-pampeana-uroba', 'ar-pico-rugby-club ar-kamikazes-de-colon ar-los-indios-de-bolivar'],
    ['ar-pampeana-sur', 'ar-club-el-nacional ar-santa-rosa-r-c ar-punta-alta-rugby-club'],
] as const).flatMap(([l, ids]) => ids.split(' ').map((q) => [q, l])));
/** De estas ligas no se sube directo: el campeón le juega un partido al último de la de arriba, y el que gana se queda con el lugar. */
export const PLAYOUT = ['ar-centro-super9b'];
/** Tienen lugares propios en la de arriba: suben los mejores y vuelven los suyos peor ubicados, en la misma cantidad. */
export const PROPIOS = ['ar-noa-andina'];
/** Ligas largas que en la realidad se juegan a una sola rueda: así arranca la temporada, y se puede cambiar. */
export const ONE_ROUND = ['nz-npc', 'ar-litoral-entre-rios'];
