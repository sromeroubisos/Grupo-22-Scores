/*
 * Los sevens de fin de temporada: con el año cerrado, el club puede jugar uno de su región. Son doce, en cuatro zonas de
 * tres, con invitados si la región es más floja, y todos siguen: por el Oro, la Plata o el Bronce. El que termina entre los cuatro mejores se va al Seven de la
 * República con el seleccionado de una unión. No cambian ascensos ni descensos: dan créditos y un título más. Puro.
 */
import { createRng, hashSeed } from '../../career/engine/random.ts';
import { clamp, findClub, makeSquad, nameOf, ovr, worldly, type Club, type Player } from '../data/model.ts';
import { vintageById } from '../data/vintage.ts';
import { amateurs, clubOf, copy, crownless, gift, levelOf, ME, purse, shownIn, type Career } from './club.ts';
import { fate, newLeague, type League } from './custom.ts';
import { loserOf, type Shape } from './formato.ts';
import { winnerOf } from './league.ts';
import { scoreOf, type CupRec } from './memory.ts';
import { clubsOfZone, zoneById, zonesIn } from './plantel.ts';

export interface SevenTour { zone: string; name: string; /** Dónde se juega. */ where: string; /** Los seleccionados de la región, por si te llaman. */ unions: string[] }
/** Donde la región no tiene uno conocido de clubes, el torneo es del juego. */
export const SEVENS: SevenTour[] = [
    { zone: 'ar-bsas', name: 'Seven de la URBA', where: 'Buenos Aires', unions: ['vint-buenos-aires'] },
    { zone: 'ar-cordoba', name: 'Seven de Córdoba', where: 'Córdoba', unions: ['vint-cordoba'] },
    { zone: 'ar-litoral', name: 'Seven de Rafaela', where: 'Litoral', unions: ['vint-rosario', 'vint-santa-fe', 'vint-entre-rios'] },
    { zone: 'ar-cuyo', name: 'Seven de Cuyo', where: 'Mendoza y San Juan', unions: ['vint-cuyo', 'vint-san-juan'] },
    { zone: 'ar-noa', name: 'Seven de Tafí del Valle', where: 'Noroeste', unions: ['vint-tucuman', 'vint-salta', 'vint-santiago'] },
    { zone: 'ar-nea', name: 'Seven del Nordeste', where: 'Nordeste', unions: ['vint-noreste', 'vint-misiones'] },
    { zone: 'ar-pampeana', name: 'Seven Pampeano', where: 'Mar del Plata y el oeste', unions: ['vint-mar-del-plata', 'vint-oeste'] },
    { zone: 'ar-patagonia', name: 'Seven del Reencuentro', where: 'General Roca', unions: ['vint-alto-valle'] },
];
/** El de este año: `n` es la temporada. */
export interface Sev { n: number; zone: string; step: 'regional' | 'republica'; l: League; /** El de la región, cuando ya se pasó al otro. */ was?: string; /** Ya se cobró. */ paid?: boolean; /** Los que llevó a la unión. */ called?: string[] }
export const REPUBLICA = 'Seven de la República';
/** El club, como entra al seven: la zona amateur manda. */
export const YOU = 'ar-yo';

/** Hay sevens para jugar: un club argentino, con la temporada terminada. */
export const sevensOn = (c: Career): boolean => c.sport === 'rugby' && c.gender === 'm' && !!c.closed && (amateurs(c) || !!c.even) && (c.real ? c.real.land === 'ARG' : (c.region ?? 'ar') === 'ar');
export const sevenNow = (c: Career): Sev | null => (sevensOn(c) && c.sev?.n === c.closed!.n ? c.sev : null);
/** La región del club, si juega en una liga de verdad. */
export function homeZone(c: Career): string | null {
    if (!c.real) return null;
    const ids = new Set(c.divs.flat()), l = zonesIn('ARG').map((z) => ({ id: z.id, n: clubsOfZone(z).filter((id) => ids.has(id)).length })).sort((a, b) => b.n - a.n);
    return l[0].n ? l[0].id : null;
}
/** Los sevens del año, con el de la región propia adelante. */
export const sevensFor = (c: Career): SevenTour[] => { const z = homeZone(c); return SEVENS.slice().sort((a, b) => Number(b.zone === z) - Number(a.zone === z)); };

const seedOf = (c: Career, what: string) => hashSeed(`${c.open?.seed ?? c.season}:${c.closed!.n}:seven:${what}`);
const SHAPE: Shape = { pass: 1, seven: true, pts: [2, 1, 0], plain: true, keys: [['A1-D1', 'B1-C1']], cups: [{ name: 'Copa de Plata', keys: [['A2-D2', 'B2-C2']] }, { name: 'Copa de Bronce', keys: [['A3-D3', 'B3-C3']] }] };
const fresh = (p: Player): Player => { const q = { ...p, energy: 100, inj: 0 }; delete q.ban; delete q.sel; return q; };
/** El plantel propio con los titulares adelante, en la escala mundial. */
const mine = (c: Career): Club => ({ ...c.you, id: YOU, level: shownIn(c)(levelOf(c, ME)), tactics: c.tactics, squad: c.squad.slice(0, 26).map((p) => fresh(c.even ? p : worldly(p))) });

/** Abre el seven de una región: once clubes de ahí, los más parejos con el propio, y cuatro zonas. */
export function openSeven(prev: Career, zone: string, prefs: Pick<League, 'difficulty' | 'seconds'>): Career {
    const t = SEVENS.find((q) => q.zone === zone); if (!sevensOn(prev) || sevenNow(prev) || !t) return prev;
    const c = copy(prev), seed = seedOf(c, zone), rng = createRng(seed), you = mine(c), inn = new Set(c.divs.flat()), see = shownIn(c);
    const clubs = (ids: string[]) => ids.slice().sort().flatMap((id) => { const q = findClub('rugby', id); return q && q.name !== c.you.name ? [{ id, lv: Math.round(clamp(inn.has(id) || c.even ? see(levelOf(c, id)) : q.level, 8, 95)) }] : []; });
    const closest = (l: { id: string; lv: number }[], n: number) => l.map((q) => ({ ...q, far: Math.abs(q.lv - you.level - 2) + rng.float(0, 8) })).sort((a, b) => a.far - b.far || a.id.localeCompare(b.id)).slice(0, n);
    const near = closest(clubs(clubsOfZone(zoneById(zone)!)), 11).sort((a, b) => b.lv - a.lv || a.id.localeCompare(b.id));
    // Si en la región no hay con quién, llegan cuatro invitados de las otras.
    if (near.reduce((v, q) => v + q.lv, 0) / near.length < you.level - 8) { const has = new Set(near.map((q) => q.id)); near.splice(7, 4, ...closest(clubs(zonesIn('ARG').filter((z) => z.id !== zone).flatMap(clubsOfZone).filter((id, i, l) => !has.has(id) && l.indexOf(id) === i)), 4)); }
    // Cuatro bombos de tres: el mejor de cada bombo va a una zona distinta.
    const all = [{ id: YOU, lv: you.level }, ...near].sort((a, b) => b.lv - a.lv || a.id.localeCompare(b.id)), zones = [0, 1, 2, 3].map((i) => ({ name: `Zona ${'ABCD'[i]}`, ids: [] as string[] }));
    for (let p = 0; p < 3; p++) { const pot = all.slice(p * 4, p * 4 + 4), free = [0, 1, 2, 3]; for (const q of pot) zones[free.splice(rng.int(0, free.length - 1), 1)[0]].ids.push(q.id); }
    const l = newLeague({ id: `seven-${c.closed!.n}-${zone}`, name: t.name, sport: 'rugby', gender: 'm', teams: zones.flatMap((z) => z.ids), humans: [YOU], legs: 1, playoff: 4, ...prefs, guests: [you], shape: { ...SHAPE, zones, lv: Object.fromEntries(all.map((q) => [q.id, q.lv])) } }, seed);
    c.sev = { n: c.closed!.n, zone, step: 'regional', l };
    return c;
}
/** Quedó entre los cuatro mejores de su región: lo llaman de la unión. */
export const invited = (c: Career): boolean => { const q = sevenNow(c); return !!q && q.step === 'regional' && !!q.l.champion && q.l.ko[0].pairs.some((p) => p.includes(YOU)); };
/** Los propios que dan el nivel de ese seleccionado: hasta cinco, uno por puesto si se puede. */
function calledUp(c: Career, lv: number): Player[] {
    const out: Player[] = [];
    for (const p of c.squad.map(fresh).sort((a, b) => ovr(b) - ovr(a) || a.id.localeCompare(b.id))) if (out.length < 5 && ovr(p) >= lv - 9 && out.filter((q) => q.pos === p.pos).length < 2) out.push(p);
    return out;
}
/** El Seven de la República, con el seleccionado de esa unión y los propios que den el nivel. */
export function openRepublica(prev: Career, union: string, prefs: Pick<League, 'difficulty' | 'seconds'>): Career {
    if (!invited(prev) || !SEVENS.find((q) => q.zone === prev.sev!.zone)!.unions.includes(union)) return prev;
    const c = copy(prev), v = vintageById('rep-2025')!, { old, ...shape } = v.shape, seed = seedOf(c, union), base = findClub('rugby', union)!, lv = shape.lv![union]; void old;
    const squad = makeSquad('rugby', `${seed}:${union}`, lv, 'm', 'xv', 0, 'ARG'), up = calledUp(c, lv), taken = new Set<number>();
    for (const p of up) { const i = squad.findIndex((q, k) => q.pos === p.pos && !taken.has(k)); if (i >= 0) { squad[i] = p; taken.add(i); } }
    const l = newLeague({ id: `republica-${c.closed!.n}`, name: REPUBLICA, sport: 'rugby', gender: 'm', teams: v.teams, humans: [union], legs: v.legs, playoff: v.playoff, ...prefs, guests: [{ ...base, squad }], shape }, seed);
    c.sev = { ...c.sev!, step: 'republica', l, was: fate(prev.sev!.l, YOU) ?? undefined, paid: false, called: up.map(nameOf) };
    return c;
}
const PAY: Record<string, number> = { Campeón: 10, Subcampeón: 6, Semifinal: 4, 'Ganaste la Copa de Plata': 3, 'Ganaste la Copa de Bronce': 2 };
/** Lo que paga cómo terminó. */
export const sevenPay = (c: Career, l: League): number => { const end = fate(l, l.humans[0]); return end ? (PAY[end] ?? 1) * purse(c) : 0; };
/** Guarda cómo va el torneo. Cuando termina, paga, suma el título y queda entre los campeones del año. */
export function setSeven(prev: Career, l: League): Career {
    const q = sevenNow(prev); if (!q) return prev;
    const c = copy(prev), s = c.sev!; s.l = l;
    if (!l.champion || s.paid) return c;
    s.paid = true;
    const me = l.humans[0], won = l.champion === me, f = l.ko.at(-1)!.results[0], who = (id: string): [string, string] => (id === YOU ? [ME, c.you.name] : [id, clubOf(c, id).name]), pay = sevenPay(c, l), end = fate(l, me)!;
    const rec: CupRec = { t: l.name, w: who(l.champion), r: who(loserOf(f)), s: scoreOf(f, winnerOf(f)), ...(won && me === YOU ? { won: 1 } : {}) };
    c.credits += pay; c.done = [...(c.done ?? []), rec]; if (c.closed!.rec) c.closed!.rec.copas.push(rec);
    c.news = [`${l.name}: ${won ? 'campeón' : end.toLowerCase()}. Cobraste ${pay} créditos.`];
    if (won) { crownless(c, s.step === 'regional' ? l.name : `Seven de la República con ${clubOf(c, me).name}`); gift(c, 'plata', 'por el seven'); }
    return c;
}
