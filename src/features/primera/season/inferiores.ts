/*
 * Las divisiones inferiores del club: los torneos que juegan durante el año y los juveniles que se siguen de cerca.
 * Los torneos no se guardan: salen de la semilla de la temporada. No sabe de la carrera: recibe lo que necesita.
 * Los juveniles son siempre inventados, también en los clubes reales. Puro y determinista.
 */
import { createRng, hashSeed, type Rng } from '../../career/engine/random.ts';
import { clamp, footOf, makePlayer, ovr, ovrIn, POSITIONS, SKILL_KEYS, skillLabel, type Gender, type Player, type Pos, type SkillKey, type Sport } from '../data/model.ts';
import { faceOf } from '../data/faces.ts';
import { cutDays, playTour, type Around, type Tour } from './around.ts';
import { rename } from './legacy.ts';
import { soundJornada, type Jugo } from './jornada.ts';
import { soundJuvenil, type Juvenil } from './sub20.ts';
import type { Bio } from './legacy.ts';
import { fixture } from './league.ts';

/** Uno de inferiores. `was`: cuánto valía al empezar la temporada. */
export interface Kid extends Player { was: number }
export interface Youth {
    kids: Kid[];
    /** A quiénes les pusiste una ficha este año, y cuántas se gastaron en subir a alguien. */ bets: string[]; used: number;
    /** Lo que queda fijo al empezar el año: el nivel de Primera, los clubes del torneo y cuánto mejor o peor que la media es cada división. */ base: number; ids: string[]; lv: number[];
    /** El número del próximo que entra. */ n: number;
    /** Con 2, todas las divisiones juegan el mismo torneo que la Primera: rivales, fechas y playoffs. Con 1, un año que empezó antes de eso: solo la Intermedia y la Preintermedia, sin playoffs. Falta en los más viejos. */ junto?: 1 | 2;
    /** Cómo les fue en la última fecha, y cuántos subieron este año por haberla roto. */ dia?: Jugo[]; llamados?: number;
    /** La semilla del club: de acá salen los que completan los planteles. */ sem?: number;
    /** Los del plantel que ya se fueron a Primera, y cuántos subieron este año sin ficha. */ fuera?: string[]; subio?: number;
    /** Los de Primera que están jugando en la Intermedia. */ abajo?: Bajo[];
    /** Suben y bajan solos. */ auto?: 1;
    /** Los llamados a la selección juvenil de este año. */ sel?: Juvenil;
}
/** Uno de Primera que juega en la Intermedia. `f`: cuántas fechas lleva; `sube`: cuánto mejoró ahí. */
export interface Bajo { p: Player; b: Bio; f: number; sube: number }
/** De la más cerca de Primera a la más chica. `to`: hasta qué edad se juega. */
export interface Division { id: string; label: string; to: number }
const RUGBY: Division[] = [{ id: 'int', label: 'Intermedia', to: 99 }, { id: 'pre', label: 'Preintermedia', to: 99 }, { id: 'm22', label: 'M22', to: 22 }, { id: 'm19', label: 'M19', to: 19 }, { id: 'm17', label: 'M17', to: 17 }, { id: 'm16', label: 'M16', to: 16 }];
const HOCKEY: Division[] = [{ id: 'int', label: 'Intermedia', to: 99 }, { id: 'pre', label: 'Preintermedia', to: 99 }, { id: 's19', label: 'Sub 19', to: 19 }, { id: 's16', label: 'Sub 16', to: 16 }];
/** Fuera del Río de la Plata la Intermedia es la reserva. */
const AWAY: Record<string, string> = { int: 'Reserva', pre: 'Segunda reserva' };
export const divisionsOf = (sport: Sport, near = true): Division[] => (sport === 'rugby' ? RUGBY : HOCKEY).map((d) => (near ? d : { ...d, label: AWAY[d.id] ?? d.label }));

/** Cuántas fichas hay por temporada, desde qué edad se sube a Primera y cada cuántas fechas mejora el que tiene una. */
export const BETS = 3, RISE_AGE = 18, BET_EVERY = 4;
/** Cuántos suben por año sin ficha, y cada cuántas fechas mejora el que bajó a sumar minutos y hasta qué edad. */
export const SUBEN = 4, RITMO = 5, RITMO_AGE = 23;
/** A qué edad llega a su techo el que sigue creciendo. */
const GROWN = 26;
const AGES = [15, 16, 16, 17, 17, 18, 18, 19, 19, 20, 21, 22], LAST_AGE = 22;
/** Cuánto le falta a cada edad para el nivel de los 19. */
export const YOUNG: Record<number, number> = { 15: 14, 16: 10.5, 17: 7, 18: 3.5, 19: 1, 20: 0, 21: 0, 22: 0 };
const wantAt = (base: number, fac: number, age: number) => base - 5.5 + fac * 0.5 - (YOUNG[age] ?? 0);
/** En un club amateur hay más chicos: son la base del plantel. */
export const WIDE: Record<Sport, number[]> = { rugby: [15, 15, 16, 16, 16, 17, 17, 17, 18, 18, 18, 19, 19, 19, 20, 20, 21, 22], hockey: [15, 16, 16, 17, 17, 17, 18, 18, 18, 19, 19, 20, 21, 22] };
export const lift = (p: Player, by: number) => { for (const k of SKILL_KEYS) p.sk[k] = Math.round(clamp(p.sk[k] + by * (k === 'pie' ? footOf(p.pos) : 1), 12, 99)); };

export const ovrGrow = (p: Player) => lift(p, 1);
export interface Nursery { sport: Sport; gender: Gender; /** El nivel de las instalaciones de juveniles. */ fac: number; /** De qué país es cada uno que entra. */ born: (rng: Rng) => string | undefined; /** Lo que les suma al techo que la liga haya mejorado. */ mas?: number; }
function newKid(o: Nursery, rng: Rng, n: number, pos: Pos, age: number, base: number, lasts: Set<string>, fulls: Set<string>): Kid {
    const at = o.born(rng), p = makePlayer(rng, `inf-${n}`, pos, wantAt(base, o.fac, age), o.gender, age, at), now = ovr(p);
    if (at && at !== 'ARG') p.from = at;
    // Cara de pibe: sin barba ni pelada.
    for (let i = 0; i < 40; i++) { const q = faceOf(p.look, o.gender === 'f'); if (!q.beard && q.hair !== 4) break; p.look.f = hashSeed(`cara:${p.id}:${n}:${i}`); }
    p.pot = Math.round(clamp(wantAt(base, o.fac, 19) + rng.normal(5, 5, -4, 16) + (o.fac - 1) * 0.5 + (o.mas ?? 0), now + 2, 98)); // la mayoría queda para el plantel; un titular sale cada tanto y una figura, casi nunca
    return { ...rename(rng, p, o.gender, lasts, fulls), was: now };
}
/** Los puestos que más faltan, para que no salgan todos de lo mismo. */
function spot(sport: Sport, kids: Player[], rng: Rng): Pos {
    const n = (q: Pos) => kids.filter((p) => p.pos === q).length, l = POSITIONS[sport], low = Math.min(...l.map(n));
    return rng.pick(l.filter((q) => n(q) === low));
}
/** Los primeros juveniles de un club. */
export function openKids(o: Nursery, seed: number, base: number, ages = AGES): Pick<Youth, 'kids' | 'n'> {
    const rng = createRng(hashSeed(`${seed}:juveniles`)), kids: Kid[] = [], lasts = new Set<string>(), fulls = new Set<string>();
    ages.forEach((age, i) => kids.push(newKid(o, rng, i + 1, spot(o.sport, kids, rng), age, base, lasts, fulls)));
    return { kids, n: ages.length + 1 };
}
/** En qué división juega: por edad, y los más grandes que ya están cerca de Primera, más arriba. */
export function divisionOf(sport: Sport, p: Pick<Player, 'age' | 'sk' | 'pos'>, base: number): string {
    const gap = base - ovrIn(p.sk, p.pos);
    if (p.age >= 19 && gap <= 3) return 'int';
    if (p.age >= 19 && gap <= 7) return 'pre';
    return (sport === 'rugby' ? RUGBY : HOCKEY).filter((d) => d.to < 99 && p.age <= d.to).at(-1)?.id ?? 'pre';
}
/** Cómo le va a ir a cada división este año, contra la media de los rivales. `edge`: cuánto mejor que ellos es Primera. */
export function openLevels(sport: Sport, kids: Kid[], seed: number, base: number, fac: number, edge: number): number[] {
    const rng = createRng(hashSeed(`${seed}:inferiores`));
    return divisionsOf(sport).map((d) => {
        const l = kids.filter((p) => divisionOf(sport, p, base) === d.id), good = l.length ? l.reduce((v, p) => v + ovr(p) - wantAt(base, fac, p.age), 0) / l.length : 0;
        return Math.round(clamp(rng.normal(0, 3, -6, 6) + (fac - 1) * 1.2 + good * 0.3 + (d.to > 90 ? edge * 0.6 : 0), -9, 13) * 10) / 10 + 0; // sin el cero negativo, que no se guarda igual
    });
}
/** El torneo de la Primera, para jugarlo igual. `n`: cuántas fechas van, con las de los playoffs. */
export interface Molde extends Partial<Pick<Tour, 'cut' | 'conf' | 'form' | 'top' | 'gap'>> { rounds: [string, string][][]; ids: string[]; n: number }
/** El torneo de una división, a la altura del año en la que está el club. `level`: el nivel de Primera de cada rival. */
export function youthTour(sport: Sport, y: Pick<Youth, 'ids' | 'lv'>, d: Division, k: number, me: string, seed: number, level: (id: string) => number, done: number, /** El torneo de la Primera, si lo sigue. */ con?: Molde): Around {
    if (con) { y = { ...y, ids: con.ids }; done = Math.min(1, con.n / Math.max(1, con.rounds.length + cutDays(con.cut ?? 0))); }
    const rivals = y.ids.filter((id) => id !== me), mean = rivals.reduce((v, id) => v + level(id), 0) / Math.max(1, rivals.length);
    const t: Tour = { id: `inf-${d.id}`, name: d.label, zone: '', group: 'copa', tier: k, ids: y.ids, rounds: con?.rounds ?? fixture(y.ids, y.ids.length < 9), cut: con?.cut ?? 0, up: 0, down: 0, ...(con?.conf ? { conf: con.conf } : {}), ...(con?.form ? { form: con.form } : {}), ...(con?.top ? { top: con.top } : {}), ...(con?.gap ? { gap: true } : {}) };
    return playTour(sport, t, seed, (id) => (id === me ? mean + (y.lv[k] ?? 0) : mean + (level(id) - mean) * 0.5 + createRng(hashSeed(`${seed}:${d.id}:${id}`)).normal(0, 3, -6, 6)), done);
}

/** Un paso adelante durante el año para los que tienen una ficha. */
export const push = (y: Youth) => { for (const p of y.kids) if (y.bets.includes(p.id) && ovr(p) < p.pot) lift(p, 1); };
/** Cierra el año de las inferiores: todos crecen, suben los que están listos, se van los más grandes y entran nuevos.
    `up`: cuántos suben. `won`: las divisiones que salieron campeonas. */
export function turnKids(o: Nursery, y: Youth, seed: number, base: number, up: number, coach: number, won: string[], names: { lasts: Set<string>; fulls: Set<string> }, /** Un club amateur: cuántos chicos hay de cada edad y quién está para subir. */ am?: { ages: number[]; ok: (k: Kid) => boolean }): { kids: Kid[]; n: number; rise: Player[]; paid: { p: Player; by: number }[] } {
    const rng = createRng(hashSeed(`${seed}:cierre-inferiores`)), club = clamp(base - y.base, 0, 3) * 0.4;
    const l = y.kids.map((q): Kid => {
        const p: Kid = { ...q, sk: { ...q.sk } }, bet = y.bets.includes(p.id), at = divisionOf(o.sport, q, y.base);
        p.pot = Math.round(clamp(p.pot + club + (bet ? rng.int(1, 3) : 0), 0, 98));
        const by = (Math.max(0, p.pot - ovr(p)) / ((GROWN - p.age) * 0.75)) * rng.float(0.6, 1.4) * (1 + coach * 0.12 + (o.fac - 1) * 0.08) + club * 0.7 + (won.includes(at) ? 1 : 0);
        lift(p, Math.min(by, 9, Math.max(0, p.pot - ovr(p)))); p.age++;
        return p;
    });
    const paid = l.filter((p) => y.bets.includes(p.id)).map((p) => ({ p, by: ovr(p) - p.was }));
    const first = (p: Kid) => (y.bets.includes(p.id) ? 100 : 0) + ovr(p) + (p.pot - ovr(p)) * 0.25;
    const rise = l.filter((p) => (am ? am.ok(p) : p.age >= RISE_AGE)).sort((a, b) => first(b) - first(a) || a.id.localeCompare(b.id)).slice(0, up);
    const kids = l.filter((p) => !rise.includes(p) && p.age <= LAST_AGE).map((p) => ({ ...p, was: ovr(p) }));
    // Entran los más chicos, y alguno más grande si una edad quedó vacía.
    let n = y.n; const ages = am?.ages ?? AGES, extra = kids.length > ages.length ? 2 : 0, want = (age: number) => (am ? ages.filter((q) => q === age).length : age <= 16 ? 2 : 1);
    for (const age of ages) { if (kids.length >= ages.length) break; if (kids.filter((p) => p.age === age).length < want(age)) kids.push(newKid(o, rng, n++, spot(o.sport, kids, rng), age, base, names.lasts, names.fulls)); }
    while (kids.length < ages.length) kids.push(newKid(o, rng, n++, spot(o.sport, kids, rng), 15 + (n % 2), base, names.lasts, names.fulls));
    // El que deja de ser amateur tiene chicos de más: siguen entrando dos por año, para que no se corte la camada.
    for (let i = 0; i < extra; i++) kids.push(newKid(o, rng, n++, spot(o.sport, kids, rng), 15, base, names.lasts, names.fulls));
    return { kids, n, rise: rise.map(toPlayer), paid };
}
/** Sale de inferiores: queda un jugador como los demás. */
export function toPlayer(k: Kid): Player { const { was, ...p } = k; void was; return p; }

/* ---------- el informe ---------- */
export interface Report { /** En una palabra: hasta dónde puede llegar. */ grade: 'figura' | 'titular' | 'plantel' | 'duda'; verdict: string; text: string; ready: string }
const VERDICT: Record<Report['grade'], string> = { figura: 'Puede ser figura', titular: 'Para titular', plantel: 'Para el plantel', duda: 'Le va a costar' };
export function reportOf(sport: Sport, p: Player, base: number): Report {
    // Contra el nivel de Primera, con un tope: en los clubes muy fuertes el corte no puede quedar arriba de lo que se puede llegar.
    const cut = (over: number, roof: number, least: number) => p.pot >= Math.max(base + least, Math.min(base + over, roof));
    const grade: Report['grade'] = cut(18, 93, 3) ? 'figura' : cut(9, 90, 0) ? 'titular' : cut(2, 86, -4) ? 'plantel' : 'duda';
    const l = SKILL_KEYS.filter((k) => k !== 'pie' || !['PI', 'HO', 'SL', 'TL', 'AR'].includes(p.pos)).sort((a, b) => p.sk[b] - p.sk[a] || a.localeCompare(b)), say = (k: SkillKey) => skillLabel(sport, p.pos, k).toLowerCase();
    const left = base - 4 - ovr(p), years = Math.max(p.age < RISE_AGE ? RISE_AGE - p.age : 0, left <= 0 ? 0 : Math.ceil(left / 4));
    return { grade, verdict: VERDICT[grade], text: `Lo mejor: ${say(l[0])} y ${say(l[1])}. A mejorar: ${say(l.at(-1)!)}.`, ready: p.pot < base - 5 ? 'Lejos de Primera' : years === 0 ? 'Ya puede jugar en Primera' : years === 1 ? 'Le falta una temporada' : `Le faltan ${years} temporadas` };
}
/** Si el juvenil guardado está entero. */
export const soundYouth = (y: Youth): boolean => {
    const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v), text = (l: unknown, max: number) => Array.isArray(l) && l.length <= max && l.every((q) => typeof q === 'string' && q.length < 200);
    return !!y && [y.used, y.base, y.n].every(num) && Array.isArray(y.kids) && y.kids.length <= 40 && y.kids.every((p) => num(p?.was)) && new Set(y.kids.map((p) => p.id)).size === y.kids.length && text(y.bets, BETS) && text(y.ids, 40) && y.ids.length > 1 && Array.isArray(y.lv) && y.lv.every(num)
        && (y.junto === undefined || y.junto === 1 || y.junto === 2) && (y.dia === undefined || soundJornada(y.dia)) && (y.llamados === undefined || num(y.llamados))
        && [y.sem, y.subio].every((v) => v === undefined || num(v)) && (y.fuera === undefined || text(y.fuera, 400)) && (y.auto === undefined || y.auto === 1) && (y.sel === undefined || soundJuvenil(y.sel))
        && (y.abajo === undefined || (Array.isArray(y.abajo) && y.abajo.length <= 60 && y.abajo.every((q) => !!q?.p && num(q.f) && num(q.sube) && !!q.b && [q.b.end, q.b.yrs, q.b.pj, q.b.g].every(num))));
};
