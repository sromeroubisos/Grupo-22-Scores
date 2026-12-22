/*
 * Lo que hace crecer a tu equipo entre partidos: la semana de trabajo, la energía, la convocatoria a la
 * selección y los refuerzos del receso. Puro: solo lee y devuelve estado.
 *
 * Entre fechas se decide una sola cosa: qué trabajar. Entrenar suma, pero gasta energía, y por debajo de
 * ENERGY_OK el equipo rinde menos.
 */
import { clamp, hash, seeded } from './random.ts';
import { clubLevel, clubTeam, lineupOf, memberName } from './club.ts';
import { FACETS, inventLook, inventName, leagueById, teamOf, trainedTeam, TRAIN_STEP, type Facet, type Team, type Training } from './teams.ts';
import type { RunState } from './season.ts';

export type Plan = Facet | 'descanso';

export const TRAIN_MAX = 10;
export const ENERGY_OK = 70;
export const MATCH_COST = 10;
export const TRAIN_COST = 6;
export const REST_GAIN = 30;
/** Nivel que se resigna mientras la convocada está afuera. */
export const CALL_COST = 3;
export const REFUSE_COST = 15;

export const FACET_INFO: Record<Facet, { name: string; hint: string }> = {
    fisico: { name: 'Físico', hint: 'Corren más rápido, con y sin bocha.' },
    tecnica: { name: 'Técnica', hint: 'Mejor control y mejor regate.' },
    definicion: { name: 'Definición', hint: 'Tiros más fuertes y más justos.' },
    marca: { name: 'Marca', hint: 'Más quites, y el arco ataja más.' },
};

export const ratingOf = (s: RunState, id: string) => clamp(s.club && id === s.me ? clubLevel(s.club) : teamOf(id).rating + (s.drift[id] ?? 0), 38, 96);
/** Lo que se pierde por jugar con el plantel cansado. */
export const tiredness = (energy: number) => Math.max(0, ENERGY_OK - energy) * 0.12;
/** El entrenamiento, pasado a puntos de nivel (la misma cuenta que hace skillsFor). */
export const trainBonus = (t: Training) => (FACETS.reduce((sum, f) => sum + t[f], 0) * TRAIN_STEP) / 4 / 0.12;
/** Nivel con el que tu equipo entra al motor: sin el entrenamiento, que va en las skills. */
export const baseLevel = (s: RunState) => clamp(ratingOf(s, s.me) - tiredness(s.energy) - (s.call?.state === 'afuera' ? CALL_COST : 0), 38, 96);
/** Nivel de hoy, con todo. */
export const levelOf = (s: RunState, id: string) => (id === s.me ? clamp(baseLevel(s) + trainBonus(s.train), 38, 99) : ratingOf(s, id));

export const halve = (t: Training) => Object.fromEntries(FACETS.map((f) => [f, Math.floor(t[f] / 2)])) as Training;
export const bump = (t: Training, add: Partial<Training>) => Object.fromEntries(FACETS.map((f) => [f, clamp(t[f] + (add[f] ?? 0), 0, TRAIN_MAX)])) as Training;

export const canTrain = (s: RunState, p: Plan) => p === 'descanso' || s.train[p] < TRAIN_MAX;
export const setPlan = (s: RunState, plan: Plan): RunState => (s.weekDone ? s : { ...s, plan });

/** Aplica la semana elegida. Una sola vez por partido. */
export function applyWeek(s: RunState): RunState {
    if (s.weekDone) return s;
    if (s.plan === 'descanso' || !canTrain(s, s.plan)) return { ...s, weekDone: true, energy: Math.min(100, s.energy + REST_GAIN) };
    return { ...s, weekDone: true, energy: Math.max(0, s.energy - TRAIN_COST), train: bump(s.train, { [s.plan]: 1 }) };
}

/* ---------------- plantel ---------------- */

/** Los siete de hoy, con incorporaciones. El octavo nombre es el de quien entra por la convocada. */
export function squadNames(s: RunState): string[] {
    if (s.club) return lineupOf(s.club).map((m) => m.name);
    const names = teamOf(s.me).names.map((n, i) => s.squad[i] ?? n);
    const r = seeded(hash(`${s.seed}|${s.year}|suplente`));
    const { flag } = teamOf(s.me);
    let sub = inventName(s.gender, r, flag);
    while (names.includes(sub)) sub = inventName(s.gender, r, flag);
    return [...names, sub];
}
export const scorerName = (s: RunState, team: string, slot: number) => s.club && team === s.me ? memberName(s.club, slot) : (team === s.me ? squadNames(s) : teamOf(team).names)[slot] ?? '';

/** Tu equipo como sale a la cancha: nombres, caras y entrenamiento de hoy. */
export function myTeam(s: RunState): Team {
    if (s.club) {
        const tired = tiredness(s.energy) * 0.12;
        const [spd, drb, sht, tkl] = FACETS.map((f) => s.train[f] * TRAIN_STEP - tired);
        return clubTeam(s.me, s.gender, s.club, { spd, drb, sht, tkl });
    }
    const t = teamOf(s.me);
    const all = squadNames(s);
    const out = s.call?.state === 'afuera' ? s.call.slot : -1;
    const names = t.names.map((_, i) => all[i === out ? 7 : i]);
    const looks = t.looks.map((l, i) => (names[i] === t.names[i] ? l : inventLook(s.gender, seeded(hash(names[i])))));
    return trainedTeam({ ...t, names, looks }, s.train);
}

/* ---------------- convocatoria ---------------- */

/** En primera llama la selección argentina; más abajo, la de la región. */
export const callerName = (s: RunState) => {
    const l = leagueById(s.leagueId ?? '');
    return !l || l.level === 1 ? 'la selección argentina' : `la selección de ${l.region}`;
};
export function answerCall(s: RunState, yes: boolean): RunState {
    if (s.call?.state !== 'pendiente') return s;
    return yes ? { ...s, call: { ...s.call, state: 'afuera' } } : { ...s, energy: Math.max(0, s.energy - REFUSE_COST), call: { ...s.call, left: 0, state: 'cerrada' } };
}

/* ---------------- refuerzos ---------------- */

export interface Offer {
    id: string;
    /** Puesto que cambia de manos, o null si es apostar a las inferiores. */
    slot: number | null;
    name: string;
    title: string;
    hint: string;
    add: Partial<Training>;
    now: number; // nivel que mueve ya
    later: number; // nivel que llega dentro de un año
}

/** Tres caminos para el receso. Si se cumplió el objetivo (`met`), la dirigencia pone más. */
export function offersFor(s: RunState, met: boolean): Offer[] {
    if (s.kind !== 'club' || s.club || s.stage !== 'fin') return [];
    const r = seeded(hash(`${s.seed}|${s.year}|refuerzos`));
    const n = met ? 5 : 3;
    const taken = squadNames(s);
    const fem = s.gender === 'damas';
    const sign = (id: string, slot: number, title: string, up: Facet, down: Facet): Offer => {
        let name = inventName(s.gender, r);
        while (taken.includes(name)) name = inventName(s.gender, r);
        taken.push(name);
        return { id, slot, name, title, hint: `Suma ${n} de ${FACET_INFO[up].name}. Se va ${taken[slot]} y perdés 1 de ${FACET_INFO[down].name}.`, add: { [up]: n, [down]: -1 }, now: 0, later: 0 };
    };
    const list = [
        sign('delantera', r() < 0.5 ? 5 : 6, fem ? 'Delantera' : 'Delantero', 'definicion', 'marca'),
        sign('defensora', r() < 0.5 ? 1 : 2, fem ? 'Defensora' : 'Defensor', 'marca', 'tecnica'),
        sign('volante', r() < 0.5 ? 3 : 4, 'Volante', 'tecnica', 'fisico'),
    ];
    list.splice(Math.floor(r() * 3), 1);
    const later = met ? 5 : 4;
    return [...list, {
        id: 'inferiores', slot: null, name: 'Apostar a las inferiores', title: 'Sin incorporaciones', add: {}, now: -2, later,
        hint: `Bajás 2 de nivel la temporada que viene y subís ${later} la siguiente.`,
    }];
}
