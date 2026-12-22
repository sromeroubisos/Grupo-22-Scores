/*
 * Mi Club: el plantel propio, los créditos, el mercado y las instalaciones. Puro: lee y devuelve estado.
 * Los créditos solo se ganan jugando. Perder también suma; ganar, subir y salir campeón suman más.
 */
import { clamp, hash, seeded, type Rand } from './random.ts';
import { inventLook, inventName, makeTeam, ovrOf, skillsAt, type Gender, type Skills, type Team } from './teams.ts';
import type { Kit } from '../rugby-seven/sprites.ts';

/** 0 arco, 1 defensa, 2 volante, 3 delantera. */
export type Pos = 0 | 1 | 2 | 3;
export const SLOT_POS: Pos[] = [0, 1, 1, 2, 2, 3, 3];
/** Un puesto de la cancha que corresponde a cada posición: con ese se mide la valoración. */
export const HOME_SLOT = [0, 1, 3, 5] as const;

export interface Member {
    id: number;
    name: string;
    pos: Pos;
    age: number;
    sk: Skills;
}
export type Facility = 'cancha' | 'entreno' | 'inferiores';

export interface Club {
    name: string;
    short: string;
    kit: Kit;
    credits: number;
    squad: Member[];
    lineup: number[]; // ids de los siete, por puesto
    market: Member[];
    built: Record<Facility, number>;
    /** Cuántas veces mejoró cada una en esta temporada. */
    done: Record<string, number>;
    /** Las que ya no están: hace falta su nombre para la tabla de goleo. */
    gone: Record<string, string>;
    nextId: number;
    sponsor: { name: string; pay: number };
}
export interface Founding {
    name: string;
    kit: Kit;
    gender: Gender;
}

export const SQUAD_MAX = 15;
export const SQUAD_MIN = 9;
export const BUILD_MAX = 5;
export const IMPROVE_MAX = 3;
export const PAY = { win: 10, draw: 4, goal: 1, round: 6, cancha: 3 };
export const PRIZE = { ascenso: 60, titulo: 80, copa: 150, objetivo: 30 };
/** Lo que deja jugar un partido, de Primera para abajo. */
const PAY_DIV = [26, 22, 18, 14, 10];

export const BUILDINGS: { id: Facility; name: string; hint: (lvl: number) => string; costs: number[] }[] = [
    { id: 'cancha', name: 'Cancha', hint: (l) => (l > 1 ? `De local en la liga, ${(l - 1) * PAY.cancha} créditos más por partido.` : 'De local todavía no deja nada extra.'), costs: [40, 90, 180, 300] },
    { id: 'entreno', name: 'Entrenamiento', hint: (l) => `Cada mejora sube ${stepAt(l).toString().replace('.', ',')} de valoración.`, costs: [50, 120, 220, 360] },
    { id: 'inferiores', name: 'Inferiores', hint: (l) => (l > 1 ? `Los juveniles de cada año llegan con ${(l - 1) * 2} más de valoración.` : 'Cada año sube un juvenil, bastante verde.'), costs: [40, 100, 190, 320] },
];
const stepAt = (lvl: number) => 2 + (lvl - 1) * 0.5;
export const buildCost = (c: Club, f: Facility): number | null => BUILDINGS.find((b) => b.id === f)?.costs[c.built[f] - 1] ?? null;

/* ---------------- valoraciones ---------------- */

export const memberOvr = (m: Member) => ovrOf(m.sk, HOME_SLOT[m.pos]);
/** El arco no se improvisa: quien no es del puesto pierde reflejos ahí, y una arquera pierde todo afuera. */
const lost = (m: Member, slot: number) => (m.pos === 0) !== (slot === 0);
export const ovrAt = (m: Member, slot: number) => Math.max(30, ovrOf(m.sk, slot) - (lost(m, slot) ? 25 : 0));
const byId = (c: Club, id: number) => c.squad.find((m) => m.id === id);
export const lineupOf = (c: Club): Member[] => c.lineup.map((id) => byId(c, id)).filter((m): m is Member => !!m);
/** Nivel del equipo: el promedio de las siete, cada una en el puesto donde juega. */
export const clubLevel = (c: Club) => lineupOf(c).reduce((sum, m, i) => sum + ovrAt(m, i), 0) / 7;
export const memberName = (c: Club, id: number) => byId(c, id)?.name ?? c.gone[id] ?? '';

/** El equipo para la cancha: `plus` es lo que suma o resta el entrenamiento y el cansancio a cada skill. */
export function clubTeam(id: string, gender: Gender, c: Club, plus: Skills = { spd: 0, drb: 0, sht: 0, tkl: 0 }): Team {
    const xi = lineupOf(c);
    const add = (v: number, p: number) => Math.round(clamp(v + p, 1, 10) * 10) / 10;
    const base = makeTeam(id, c.name, c.short, c.kit, Math.round(clubLevel(c)), gender);
    return {
        ...base,
        names: xi.map((m) => m.name),
        looks: xi.map((m) => inventLook(gender, seeded(hash(`${m.id}${m.name}`)))),
        own: xi.map((m, i) => {
            const off = lost(m, i) ? 3 : 0;
            return { spd: add(m.sk.spd, plus.spd - off), drb: add(m.sk.drb, plus.drb - off), sht: add(m.sk.sht, plus.sht - off), tkl: add(m.sk.tkl, plus.tkl - off) };
        }),
    };
}

/** La mejor formación posible, puesto por puesto. Sacar a alguien del suyo tiene que valer la pena. */
export function bestLineup(squad: Member[]): number[] {
    const left = [...squad].sort((a, b) => a.id - b.id);
    const worth = (m: Member, slot: number) => ovrAt(m, slot) - (m.pos === SLOT_POS[slot] ? 0 : 6);
    return SLOT_POS.map((_, slot) => {
        const top = left.reduce((a, b) => (worth(b, slot) > worth(a, slot) ? b : a));
        left.splice(left.indexOf(top), 1);
        return top.id;
    });
}

/* ---------------- armado ---------------- */

function create(id: number, pos: Pos, ovr: number, age: number, gender: Gender, taken: string[], r: Rand): Member {
    let name = inventName(gender, r);
    while (taken.includes(name)) name = inventName(gender, r);
    taken.push(name);
    return { id, name, pos, age, sk: skillsAt(HOME_SLOT[pos], clamp(ovr, 36, 95), r) };
}

const SHOPS = ['Panadería', 'Ferretería', 'Heladería', 'Farmacia', 'Corralón', 'Librería', 'Vivero', 'Óptica'];
const SHOP_NAMES = ['El Tero', 'La Espiga', 'San Jorge', 'La Esquina', 'El Molino', 'Del Centro', 'El Ombú', 'Los Pinos'];
const sponsorFor = (level: number, good: boolean, r: Rand) => ({
    name: `${SHOPS[Math.floor(r() * SHOPS.length)]} ${SHOP_NAMES[Math.floor(r() * SHOP_NAMES.length)]}`,
    pay: Math.max(1, Math.round((PAY_DIV[level - 1] ?? 10) * (good ? 0.2 : 0.1))),
});

/** Seis para fichar: cuatro de tu nivel y dos de la categoría de arriba, más caras. */
export function restock(c: Club, gender: Gender, above: number, r: Rand): Club {
    const taken = c.squad.map((m) => m.name);
    const now = clubLevel(c);
    const market = Array.from({ length: 6 }, (_, i) => {
        const target = i < 2 ? Math.max(now, above) + 1 : now + 1;
        return create(c.nextId + i, i < 4 ? (i as Pos) : ((1 + Math.floor(r() * 3)) as Pos), target + (r() - 0.5) * 7, 18 + Math.floor(r() * 13), gender, taken, r);
    });
    // Las dos de arriba no son siempre el arco y la defensa.
    const spin = Math.floor(r() * 4);
    for (const m of market.slice(0, 4)) {
        const pos = ((m.pos + spin) % 4) as Pos;
        m.sk = skillsAt(HOME_SLOT[pos], memberOvr(m), r);
        m.pos = pos;
    }
    return { ...c, nextId: c.nextId + 6, market: market.sort((a, b) => memberOvr(b) - memberOvr(a) || a.id - b.id) };
}

export function foundClub(f: Founding, center: number, level: number, r: Rand): Club {
    const taken: string[] = [];
    const squad = ([0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3] as Pos[]).map((pos, i) => create(100 + i, pos, center + (r() - 0.5) * 8, 18 + Math.floor(r() * 12), f.gender, taken, r));
    const name = f.name.trim().slice(0, 22);
    const short = name.normalize('NFD').replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase().padEnd(3, 'C');
    return {
        name, short, kit: f.kit, credits: 60, squad, lineup: bestLineup(squad), market: [], built: { cancha: 1, entreno: 1, inferiores: 1 }, done: {}, gone: {}, nextId: 111,
        sponsor: sponsorFor(level, false, r),
    };
}

/* ---------------- la plata ---------------- */

/** Escala de precios: crece con el cuadrado de la valoración y baja con la edad. */
export function priceOf(m: Member) {
    const o = Math.max(1, 1 + (memberOvr(m) - 40) / 6);
    return Math.max(8, Math.round(o * o * 6 * (m.age <= 23 ? 1.15 : m.age <= 28 ? 1 : m.age <= 31 ? 0.8 : 0.6)));
}
export const saleOf = (m: Member) => Math.round(priceOf(m) * 0.4);
export const improveCost = (c: Club, m: Member) => Math.max(6, Math.round(priceOf(m) * 0.15)) * (1 + (c.done[m.id] ?? 0));

const short = (c: Club, cost: number) => (c.credits < cost ? `Te faltan ${cost - c.credits} créditos.` : null);

/** Cobra un partido. Devuelve el club con lo ganado y la cuenta, para contarla. */
export function collect(c: Club, m: { us: number; them: number; won: boolean; ko: boolean; home: boolean; level: number }): { club: Club; text: string } {
    const parts: [number, string][] = [
        [PAY_DIV[m.level - 1] ?? 10, 'por jugar'], [m.won ? PAY.win : m.us === m.them ? PAY.draw : 0, m.won ? 'por ganar' : 'por empatar'],
        [m.us * PAY.goal, m.us === 1 ? 'por el gol' : 'por los goles'], [m.ko && m.won ? PAY.round : 0, 'por pasar de ronda'],
        [m.home && !m.ko ? (c.built.cancha - 1) * PAY.cancha : 0, 'de la cancha'], [c.sponsor.pay, `de ${c.sponsor.name}`],
    ];
    const paid = parts.filter(([n]) => n > 0);
    const total = paid.reduce((sum, [n]) => sum + n, 0);
    return { club: { ...c, credits: c.credits + total }, text: `+${total} créditos: ${paid.map(([n, why]) => `${n} ${why}`).join(', ')}.` };
}

/* ---------------- decisiones ---------------- */

export const signBlock = (c: Club, m: Member) => (c.squad.length >= SQUAD_MAX ? `El plantel está completo (${SQUAD_MAX}). Vendé a alguien para hacer lugar.` : short(c, priceOf(m)));
export function sign(c: Club, id: number): Club {
    const m = c.market.find((x) => x.id === id);
    if (!m || signBlock(c, m)) return c;
    return { ...c, credits: c.credits - priceOf(m), squad: [...c.squad, m], market: c.market.filter((x) => x !== m) };
}

export function sellBlock(c: Club, m: Member) {
    if (c.squad.length <= SQUAD_MIN) return `Hacen falta al menos ${SQUAD_MIN} en el plantel.`;
    return m.pos === 0 && c.squad.filter((x) => x.pos === 0).length < 2 ? 'Es tu único arco.' : null;
}
export function sell(c: Club, id: number): Club {
    const m = byId(c, id);
    if (!m || sellBlock(c, m)) return c;
    const squad = c.squad.filter((x) => x !== m);
    return { ...c, credits: c.credits + saleOf(m), squad, gone: { ...c.gone, [id]: m.name }, lineup: c.lineup.includes(id) ? bestLineup(squad) : c.lineup };
}

/** `cap` es hasta dónde se puede crecer en la categoría: más arriba se crece subiendo. */
export function improveBlock(c: Club, m: Member, cap: number) {
    if (memberOvr(m) >= cap) return `Llegó al techo de la categoría (${cap}). Sigue creciendo si subís.`;
    if ((c.done[m.id] ?? 0) >= IMPROVE_MAX) return `Ya mejoró ${IMPROVE_MAX} veces esta temporada.`;
    return short(c, improveCost(c, m));
}
const grow = (m: Member, pts: number): Member => {
    const v = (x: number) => Math.round(clamp(x + pts * 0.12, 1, 10) * 100) / 100;
    return { ...m, sk: { spd: v(m.sk.spd), drb: v(m.sk.drb), sht: v(m.sk.sht), tkl: v(m.sk.tkl) } };
};
export function improve(c: Club, id: number, cap: number): Club {
    const m = byId(c, id);
    if (!m || improveBlock(c, m, cap)) return c;
    const up = grow(m, stepAt(c.built.entreno));
    return { ...c, credits: c.credits - improveCost(c, m), done: { ...c.done, [id]: (c.done[id] ?? 0) + 1 }, squad: c.squad.map((x) => (x === m ? up : x)) };
}

export const buildBlock = (c: Club, f: Facility) => {
    const cost = buildCost(c, f);
    return cost === null ? 'Ya está al máximo.' : short(c, cost);
};
export function build(c: Club, f: Facility): Club {
    const cost = buildCost(c, f);
    return cost === null || buildBlock(c, f) ? c : { ...c, credits: c.credits - cost, built: { ...c.built, [f]: c.built[f] + 1 } };
}

/** Cambia dos de lugar: entre titulares, o una que entra por otra. */
export function swap(c: Club, a: number, b: number): Club {
    if (a === b || (!c.lineup.includes(a) && !c.lineup.includes(b))) return c;
    return { ...c, lineup: c.lineup.map((id) => (id === a ? b : id === b ? a : id)) };
}
export const autoLineup = (c: Club): Club => ({ ...c, lineup: bestLineup(c.squad) });

/** El receso: un año más para todas, retiros, el juvenil que sube y sponsor nuevo. */
export function nextYear(c: Club, gender: Gender, level: number, cap: number, good: boolean, r: Rand): { club: Club; news: string[] } {
    const news: string[] = [];
    let squad = c.squad.map((m) => {
        const age = m.age + 1;
        const pts = age <= 23 ? 1 + r() * 2 : age <= 29 ? r() * 2 - 0.7 : -0.5 - r() * (age - 28) * 0.5;
        return { ...(pts > 0 && memberOvr(m) >= cap ? m : grow(m, pts)), age };
    });
    const leaving = squad.filter((m) => m.age >= 36);
    squad = squad.filter((m) => m.age < 36);
    if (leaving.length) news.push(`${leaving.length > 1 ? 'Se retiran' : 'Se retira'} ${leaving.map((m) => m.name).join(' y ')}.`);
    const now = clubLevel(c);
    let nextId = c.nextId;
    const taken = squad.map((m) => m.name);
    const need: Pos[] = squad.some((m) => m.pos === 0) ? [] : [0];
    while (squad.length + need.length < SQUAD_MIN) need.push(((need.length % 3) + 1) as Pos);
    if (!need.length && squad.length < SQUAD_MAX) need.push(Math.floor(r() * 4) as Pos);
    for (const pos of need) {
        const kid = create(nextId++, pos, now - 6 + (c.built.inferiores - 1) * 2 + (r() - 0.5) * 4, 17 + Math.floor(r() * 2), gender, taken, r);
        squad.push(kid);
        news.push(`Sube de inferiores ${kid.name}, ${memberOvr(kid)} de valoración.`);
    }
    const lineup = c.lineup.every((id) => squad.some((m) => m.id === id)) ? c.lineup : bestLineup(squad);
    return { club: { ...c, squad, lineup, nextId, done: {}, gone: {}, sponsor: sponsorFor(level, good, r) }, news };
}

const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
const isMember = (m: Member) => !!m && num(m.id) && num(m.age) && typeof m.name === 'string' && [0, 1, 2, 3].includes(m.pos) && !!m.sk && [m.sk.spd, m.sk.drb, m.sk.sht, m.sk.tkl].every(num);
export function isClub(v: unknown): v is Club {
    const c = v as Club;
    return !!c && typeof c.name === 'string' && typeof c.short === 'string' && !!c.kit && num(c.credits) && num(c.nextId) && Array.isArray(c.squad) && c.squad.every(isMember) &&
        Array.isArray(c.market) && c.market.every(isMember) && Array.isArray(c.lineup) && c.lineup.length === 7 && new Set(c.lineup).size === 7 && c.lineup.every((id) => c.squad.some((m) => m.id === id)) &&
        !!c.built && [c.built.cancha, c.built.entreno, c.built.inferiores].every(num) && !!c.done && !!c.gone && !!c.sponsor && num(c.sponsor.pay);
}
