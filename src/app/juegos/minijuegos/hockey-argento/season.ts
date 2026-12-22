/*
 * La temporada: liga (con ascensos, descensos y Promoción), playoff de los cuatro primeros y Copa Nacional
 * de Clubes. Y los torneos de selecciones, que usan la misma estructura con grupos. Estado en JSON puro.
 */
import { koName, nextRound, roundRobin, seedBracket, simScore, simShootout, standings, winnerOf, type Game, type TableRow } from './comp.ts';
import { answerCall, applyWeek, bump, halve, levelOf, MATCH_COST, offersFor, ratingOf, squadNames, type Plan } from './progreso.ts';
import { clubTeam, collect, foundClub, isClub, nextYear, PRIZE, restock, type Club, type Founding } from './club.ts';
import { clamp, hash, seeded, type Rand } from './random.ts';
import { CLUBS, FACETS, LEAGUES, NATIONS, PYRAMID, hasTeam, register, leagueById, teamOf, type Difficulty, type Gender, type Training } from './teams.ts';

export * from './progreso.ts';

export const SCHEMA = 2;

/** 'copa' es la Copa relámpago: cuartos, semis y final contra rivales de tu nivel. */
export type CupId = 'mundial' | 'proleague' | 'copa';
export type Stage = 'liga' | 'playoff' | 'promo' | 'copa' | 'fin';

export interface HistoryRow {
    year: number;
    league: string;
    pos: number;
    note: string;
    titles: string[];
    /** Dónde se cortó cada cuadro. */
    path: string[];
}

export interface Records {
    pj: number;
    g: number;
    e: number;
    p: number;
    gf: number;
    gc: number;
    /** Partidos seguidos sin perder: ahora y la mejor racha. */
    streak: number;
    best: number;
    big: { rival: string; s: [number, number]; year: number } | null;
    clasico: [number, number, number]; // ganados, empatados, perdidos
}

export interface RunState {
    schema: number;
    kind: 'club' | 'seleccion';
    cup: CupId | null;
    /** Carrera internacional: Pro League todos los años y Mundial cada cuatro. */
    world?: boolean;
    /** Mi Club: el plantel, los créditos y lo demás. En los otros modos no está. */
    club?: Club;
    seed: number;
    me: string;
    gender: Gender;
    difficulty: Difficulty;
    minutes: number;
    year: number;
    title: string; // nombre de la competencia en curso
    leagueId: string | null;
    /** Qué clubes tiene cada liga hoy (cambia con los ascensos). */
    members: Record<string, string[]>;
    /** Cuánto se movió el nivel de cada club respecto del de fábrica. */
    drift: Record<string, number>;
    stage: Stage;
    groups: string[][]; // en la liga hay uno solo
    rounds: Game[][]; // fase regular
    round: number;
    ko: Game[][]; // playoff o cuadro en curso
    koTitle: string;
    /** Cómo terminó la tabla de cada liga: de acá salen ascensos y descensos. */
    order: Record<string, string[]>;
    /** Quién fue a la Promoción por tu liga desde abajo. */
    challenger: string | null;
    /** La Promoción, si la jugaste. */
    promo: { up: string; down: string; winner: string } | null;
    scorers: Record<string, number>; // "equipo#puesto" → goles. El 7 es quien entra por la convocada.
    history: HistoryRow[];
    titles: string[]; // de esta temporada
    path: string[];
    note: string;
    /** Lo que dejó la última fecha, para contarlo. */
    news: string[];
    last: Game | null;
    tick: number; // cuántos sorteos se hicieron: la semilla de cada fecha

    plan: Plan;
    weekDone: boolean; // la semana ya se trabajó: el plan no se cambia hasta el próximo partido
    energy: number; // 0-100
    train: Training;
    /** Cuántas veces saliste a jugar este partido sin terminarlo. */
    open: number;
    goal: number; // puesto que pide la dirigencia (0: no pide)
    rival: string | null; // el clásico
    call: { slot: number; left: number; state: 'pendiente' | 'afuera' | 'cerrada' } | null;
    squad: Record<string, string>; // puesto → incorporación
    youth: number; // nivel que llega de inferiores al terminar la temporada
    records: Records;
}

/** Un partido de temporada se puede empezar dos veces (se cortó la luz, se cerró la pestaña). Después, se pierde. */
export const MAX_OPEN = 2;
export const WALKOVER = 3;
export const CLUB_CUP = 'Copa Nacional de Clubes';

/* ---------------- armado ---------------- */

const randFor = (s: RunState, tag: string) => seeded(hash(`${s.seed}|${s.year}|${tag}|${s.tick}`));

/** Dos equipos del mismo club (el B, el Rojo) no juegan un clásico. */
const root = (id: string) => teamOf(id).name.replace(/ (B|C|D|Rojo|Azul|Gris|Blanco|Negro|Celeste)$/, '');
/** El clásico lo arma el juego: el club de tu liga con el nivel más parecido. Se mantiene mientras compartan liga. */
function pickRival(me: string, ids: string[], prev: string | null): string | null {
    if (prev && ids.includes(prev)) return prev;
    const gap = (id: string) => Math.abs(teamOf(id).rating - teamOf(me).rating);
    return ids.filter((id) => id !== me && root(id) !== root(me)).sort((a, b) => gap(a) - gap(b) || a.localeCompare(b))[0] ?? null;
}

/** Lo que pide la dirigencia: un poco más de lo que dice el papel. */
function goalFor(s: RunState, ids: string[]): number {
    const rank = [...ids].sort((a, b) => ratingOf(s, b) - ratingOf(s, a) || a.localeCompare(b)).indexOf(s.me) + 1;
    return Math.min(ids.length - 2, rank <= 1 ? 2 : rank <= 5 ? 4 : rank - 1);
}

const blank = (me: string, difficulty: Difficulty, minutes: number, seed: number): RunState => ({
    schema: SCHEMA, kind: 'club', cup: null, seed, me, gender: teamOf(me).gender, difficulty, minutes, year: 2027, title: '', leagueId: null, members: {}, drift: {},
    stage: 'liga', groups: [], rounds: [], round: 0, ko: [], koTitle: '', order: {}, challenger: null, promo: null, scorers: {}, history: [], titles: [], path: [], note: '',
    news: [], last: null, tick: 0,
    plan: 'descanso', weekDone: false, energy: 100, train: { fisico: 0, tecnica: 0, definicion: 0, marca: 0 }, open: 0, goal: 0, rival: null, call: null, squad: {}, youth: 0,
    records: { pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0, streak: 0, best: 0, big: null, clasico: [0, 0, 0] },
});

function startLeague(s: RunState): RunState {
    const ids = s.members[s.leagueId ?? ''] ?? [];
    const league = leagueById(s.leagueId ?? '');
    return {
        ...s, stage: 'liga', groups: [ids], round: 0, ko: [], koTitle: '', order: {}, challenger: null, promo: null, scorers: {}, titles: [], path: [], note: '', news: [], last: null,
        title: league ? `${league.name} · ${league.region}` : '',
        weekDone: false, energy: 100, open: 0, call: null, goal: goalFor(s, ids), rival: pickRival(s.me, ids, s.rival),
        rounds: roundRobin(ids, ids.length <= 8 ? 2 : 1, randFor(s, 'fixture')),
    };
}

export function createSeason(club: string, difficulty: Difficulty, minutes: number, seed: number): RunState {
    const league = LEAGUES.find((l) => l.clubs.includes(club));
    if (!league) throw new Error(`El club ${club} no tiene liga`);
    return startLeague({
        ...blank(club, difficulty, minutes, seed), leagueId: league.id,
        members: Object.fromEntries(LEAGUES.filter((l) => l.gender === league.gender).map((l) => [l.id, [...l.clubs]])),
    });
}

/** El nivel promedio de una categoría, sin contar a tu club. */
const avgLevel = (s: RunState, league: string | null | undefined) => {
    const ids = (s.members[league ?? ''] ?? []).filter((id) => id !== s.me);
    return ids.reduce((sum, id) => sum + ratingOf(s, id), 0) / Math.max(1, ids.length);
};
export const divisionOf = (s: RunState) => leagueById(s.leagueId ?? '')?.level ?? 1;
/** Hasta dónde puede mejorar una jugadora en esta categoría: un poco más que el mejor equipo. */
export const growthCap = (s: RunState) => Math.min(95, Math.round(Math.max(...(s.members[s.leagueId ?? ''] ?? []).filter((id) => id !== s.me).map((id) => ratingOf(s, id)))) + 4);
/**
 * Pone una partida al día con el catálogo: anota tu club, para que el resto del juego lo encuentre como a cualquier otro,
 * y a las que se empezaron antes les suma las ligas que entraron después.
 */
export const adopt = (s: RunState): RunState => {
    if (s.club) register(clubTeam(s.me, s.gender, s.club));
    else if (s.kind === 'club') {
        for (const l of LEAGUES) {
            if (l.gender !== s.gender || s.members[l.id]) continue;
            s.members[l.id] = [...l.clubs];
            if (Object.keys(s.order).length) s.order[l.id] = [...l.clubs];
        }
    }
    return s;
};
export const withClub = (s: RunState, fn: (c: Club) => Club): RunState => (s.club ? adopt({ ...s, club: fn(s.club) }) : s);
const stock = (s: RunState): RunState => withClub(s, (c) => restock(c, s.gender, avgLevel(s, leagueById(s.leagueId ?? '')?.up ?? s.leagueId), randFor(s, `mercado${s.round}`)));

/** Funda un club y lo anota en la última categoría, en el lugar del más flojo. */
export function createMyClub(f: Founding, difficulty: Difficulty, minutes: number, seed: number): RunState {
    const me = `mc-${seed}`;
    const leagues = PYRAMID.filter((l) => l.gender === f.gender);
    const last = leagues[leagues.length - 1];
    const center = last.clubs.reduce((sum, id) => sum + teamOf(id).rating, 0) / last.clubs.length;
    const club = foundClub(f, center - 1, last.level, seeded(hash(`${seed}|fundacion`)));
    register(clubTeam(me, f.gender, club));
    const members = Object.fromEntries(leagues.map((l) => [l.id, l === last ? [...l.clubs.slice(0, -1), me] : [...l.clubs]]));
    return stock(startLeague({ ...blank(me, difficulty, minutes, seed), club, leagueId: last.id, members }));
}

export const CUPS: { id: CupId; name: string; hint: string }[] = [
    { id: 'mundial', name: 'Mundial', hint: '16 selecciones en cuatro grupos. Las dos primeras de cada uno van a cuartos, semis y final. Un mal día en un cruce te deja afuera.' },
    { id: 'proleague', name: 'Pro League', hint: 'Nueve selecciones, todas contra todas una vez. No hay final: gana la que más puntos suma, así que cada empate pesa.' },
];
const worldCup = (year: number): CupId => (year % 4 === 2 ? 'mundial' : 'proleague');

export const createCup = (cup: CupId | 'carrera', nation: string, difficulty: Difficulty, minutes: number, seed: number): RunState =>
    drawCup({ ...blank(nation, difficulty, minutes, seed), kind: 'seleccion', cup: cup === 'carrera' ? worldCup(2027) : cup, year: cup === 'mundial' ? 2030 : 2027, ...(cup === 'carrera' ? { world: true } : {}) });

function drawCup(base: RunState): RunState {
    const all = NATIONS.filter((n) => n.gender === base.gender).sort((a, b) => b.rating - a.rating || a.id.localeCompare(b.id));
    const rand = randFor(base, 'sorteo');
    if (base.cup === 'copa') {
        const me = teamOf(base.me);
        const near = (me.flag ? NATIONS : CLUBS).filter((t) => t.gender === base.gender && t.id !== me.id).sort((a, b) => Math.abs(a.rating - me.rating) - Math.abs(b.rating - me.rating) || a.id.localeCompare(b.id)).slice(0, 14);
        const ids = [me.id];
        while (ids.length < 8) ids.push(near.splice(Math.floor(rand() * near.length), 1)[0].id);
        ids.sort((a, b) => teamOf(b).rating - teamOf(a).rating || a.localeCompare(b));
        return { ...base, title: 'Copa relámpago', koTitle: 'Copa relámpago', stage: 'playoff', groups: [ids], ko: [seedBracket(ids)] };
    }
    if (base.cup === 'proleague') {
        const ids = all.slice(0, 9).map((n) => n.id);
        if (!ids.includes(base.me)) ids[8] = base.me;
        return { ...base, title: 'Pro League', groups: [ids], rounds: roundRobin(ids, 1, rand) };
    }
    // Cuatro bombos de cuatro: uno de cada uno por grupo.
    const groups: string[][] = [[], [], [], []];
    for (let pot = 0; pot < 4; pot++) {
        const ids = all.slice(pot * 4, pot * 4 + 4).map((n) => n.id);
        for (const g of groups) g.push(ids.splice(Math.floor(rand() * ids.length), 1)[0]);
    }
    const parts = groups.map((g) => roundRobin(g, 1, rand));
    return { ...base, title: 'Mundial', groups, rounds: parts[0].map((_, r) => parts.flatMap((p) => p[r])) };
}

/** Otra edición del mismo torneo: quedan la historia, los récords y la mitad de lo entrenado. */
export const nextEditionOf = (s: RunState): { cup: CupId | null; year: number } => {
    const year = s.year + (s.cup === 'mundial' && !s.world ? 4 : 1);
    return { cup: s.world ? worldCup(year) : s.cup, year };
};
export const nextEdition = (s: RunState): RunState =>
    drawCup({
        ...blank(s.me, s.difficulty, s.minutes, s.seed), kind: 'seleccion', ...nextEditionOf(s), ...(s.world ? { world: true } : {}), tick: s.tick + 1,
        history: s.history, records: s.records, train: halve(s.train),
    });

/* ---------------- lectura ---------------- */

export const tableOf = (s: RunState, group = 0): TableRow[] => standings(s.groups[group] ?? [], s.rounds.flat());
export const myGroup = (s: RunState) => Math.max(0, s.groups.findIndex((g) => g.includes(s.me)));
export const myPos = (s: RunState) => tableOf(s, myGroup(s)).findIndex((r) => r.id === s.me) + 1;
export const goalMet = (s: RunState) => s.goal > 0 && myPos(s) <= s.goal;
export const isKnockout = (s: RunState) => s.stage === 'playoff' || s.stage === 'copa' || s.stage === 'promo';

/** Los partidos de la fecha que viene (liga o cuadro). */
export function currentGames(s: RunState): Game[] {
    if (s.stage === 'liga') return s.rounds[s.round] ?? [];
    return isKnockout(s) ? s.ko[s.ko.length - 1] ?? [] : [];
}
const has = (g: Game, id: string | null) => g.h === id || g.a === id;
export const myGame = (s: RunState): Game | null => currentGames(s).find((g) => !g.s && has(g, s.me)) ?? null;
export const isClasico = (s: RunState, g: Game) => !!s.rival && has(g, s.me) && has(g, s.rival);
const cupLabel = (s: RunState) => (s.stage === 'playoff' && s.kind === 'club' ? 'Playoff' : s.koTitle);
export const roundName = (s: RunState) =>
    s.stage === 'liga' ? `Fecha ${s.round + 1} de ${s.rounds.length}`
        : s.stage === 'fin' ? 'Terminada'
            : s.stage === 'promo' ? 'Promoción a partido único'
            : s.cup === 'copa' ? koName(currentGames(s).length)
                : `${cupLabel(s)} · ${koName(currentGames(s).length)}`;
export const seasonOffers = (s: RunState) => offersFor(s, goalMet(s));

/* ---------------- la fecha ---------------- */

/** Lo que devuelve un partido jugado, visto desde el usuario. */
export interface MyResult {
    us: number;
    them: number;
    pens?: [number, number];
    /** Puesto (0-6) de cada gol nuestro y de cada gol de ellos. */
    ourScorers: number[];
    theirScorers: number[];
}

/** Sale a la cancha: se guarda antes de empezar, así recargar la página no borra un partido que venía mal. */
export const openMatch = (s: RunState): RunState => ({ ...applyWeek(s), open: s.open + 1 });
export const matchSeed = (s: RunState) => hash(`${s.seed}|${s.year}|partido|${s.tick}`);

/** El reparto de goles simulados: casi todo lo hace la delantera. */
const scorerSlot = (r: number) => (r < 0.36 ? 6 : r < 0.68 ? 5 : r < 0.82 ? 4 : r < 0.94 ? 3 : r < 0.97 ? 2 : 1);

/** Lo que deja tu partido: energía, récords, clásico y la convocada que vuelve. `s` es una copia propia. */
function afterMine(s: RunState, g: Game) {
    if (!g.s) return;
    const home = g.h === s.me;
    const [us, them] = home ? g.s : [g.s[1], g.s[0]];
    const rival = home ? g.a : g.h;
    const winner = winnerOf(g);
    const r: Records = { ...s.records, clasico: [...s.records.clasico] };
    r.pj++;
    r.gf += us;
    r.gc += them;
    // En la estadística, lo que se define por penales es empate.
    if (us > them) r.g++;
    else if (us === them) r.e++;
    else r.p++;
    r.streak = us < them ? 0 : r.streak + 1;
    r.best = Math.max(r.best, r.streak);
    const old = r.big ? r.big.s[0] - r.big.s[1] : 0;
    if (us > them && (us - them > old || (us - them === old && us > (r.big?.s[0] ?? 0)))) {
        if (r.pj > 5) s.news.push(`Tu mayor goleada: ${us} a ${them}.`);
        r.big = { rival, s: [us, them], year: s.year };
    }
    s.energy = Math.max(0, s.energy - MATCH_COST);
    if (s.club) {
        const { club, text } = collect(s.club, { us, them, won: winner === s.me, ko: isKnockout(s), home, level: divisionOf(s) });
        s.club = club;
        s.news.push(text);
    }
    if (isClasico(s, g)) {
        r.clasico[winner === s.me ? 0 : winner === rival ? 2 : 1]++;
        s.energy = clamp(s.energy + (winner === s.me ? 10 : winner === rival ? -5 : 0), 0, 100);
        s.news.push(winner === s.me ? 'Te llevaste el clásico y el plantel lo festeja: +10 de energía.' : winner === rival ? 'Perdiste el clásico y pesa en la semana: -5 de energía.' : 'El clásico terminó empatado.');
    }
    s.records = r;
    if (s.call?.state === 'afuera') {
        const left = s.call.left - 1;
        s.call = { ...s.call, left, state: left > 0 ? 'afuera' : 'cerrada' };
        if (left <= 0) {
            s.train = bump(s.train, { tecnica: 2, definicion: 1 });
            s.news.push(`${squadNames(s)[s.call.slot]} volvió de la selección con otro ritmo: +2 de Técnica y +1 de Definición.`);
        }
    }
    s.weekDone = false;
    s.open = 0;
}

/** Cierra la fecha: con tu resultado, o simulándolo si no se pasa. */
export function playRound(prev: RunState, mine: MyResult | null): RunState {
    if (prev.stage === 'fin') return prev;
    const own = myGame(prev);
    // Si quedó una convocatoria sin responder, se la cede.
    const ready = own ? applyWeek(answerCall(prev, true)) : prev;
    const s: RunState = { ...ready, tick: prev.tick + 1, scorers: { ...prev.scorers }, news: [] };
    const rand = randFor(s, 'fecha');
    const ko = isKnockout(s);
    const credit = (team: string, slot: number) => {
        const who = team === s.me && s.club ? s.club.lineup[slot] : team === s.me && s.call?.state === 'afuera' && s.call.slot === slot ? 7 : slot;
        s.scorers[`${team}#${who}`] = (s.scorers[`${team}#${who}`] ?? 0) + 1;
    };
    const games = currentGames(prev).map((g): Game => {
        if (g.s) return g;
        let score: [number, number];
        let pens: [number, number] | undefined;
        if (mine && has(g, s.me)) {
            const home = g.h === s.me;
            score = home ? [mine.us, mine.them] : [mine.them, mine.us];
            if (mine.pens) pens = home ? mine.pens : [mine.pens[1], mine.pens[0]];
            for (const k of mine.ourScorers) credit(s.me, k);
            for (const k of mine.theirScorers) credit(home ? g.a : g.h, k);
        } else {
            score = simScore(levelOf(s, g.h), levelOf(s, g.a), rand, ko || s.kind === 'seleccion');
            for (let i = 0; i < score[0]; i++) credit(g.h, scorerSlot(rand()));
            for (let i = 0; i < score[1]; i++) credit(g.a, scorerSlot(rand()));
        }
        if (ko && score[0] === score[1] && !pens) pens = simShootout(rand);
        return pens ? { ...g, s: score, p: pens } : { ...g, s: score };
    });
    const played = own ? games.find((g) => has(g, s.me)) ?? null : null;
    if (played) {
        s.last = played;
        afterMine(s, played);
    }
    if (s.stage === 'liga') {
        s.rounds = s.rounds.map((r, i) => (i === s.round ? games : r));
        s.round++;
        if (s.club && s.round === Math.ceil(s.rounds.length / 2)) {
            s.news.push('Se renovó el mercado: hay seis para fichar.');
            return stock(s);
        }
        return s.round >= s.rounds.length ? closeLeague(s) : maybeCall(s);
    }
    if (played && winnerOf(played) !== s.me && s.stage !== 'promo') s.path = [...s.path, `${cupLabel(s)}: ${koName(games.length).toLowerCase()}`];
    s.ko = [...s.ko.slice(0, -1), games];
    if (games.length > 1) {
        s.ko = [...s.ko, nextRound(games)];
        return s;
    }
    const champ = winnerOf(games[0]);
    if (s.stage === 'promo') {
        const { h: up, a: down } = games[0];
        s.promo = { up, down, winner: champ ?? up };
        s.news.push(
            champ === s.me ? (up === s.me ? 'Ganaste la Promoción: te quedás en la categoría.' : 'Ganaste la Promoción: hay ascenso.')
                : up === s.me ? 'Perdiste la Promoción: te toca bajar.' : 'Perdiste la Promoción: seguís un año más en la categoría.',
        );
        return finish(s);
    }
    if (champ === s.me) {
        s.titles = [...s.titles, `${s.koTitle} ${s.year}`];
        s.news.push(`${s.gender === 'damas' ? 'Campeonas' : 'Campeones'}: ${s.koTitle} ${s.year}.`);
    }
    return s.stage === 'playoff' && s.kind === 'club' ? startPromo(s, games[0], champ) : finish(s);
}

/** Si ya no te queda partido, avanza hasta el próximo que jugás o hasta el cierre. */
export function skipAhead(s: RunState): RunState {
    let out = s;
    for (let i = 0; i < 60 && out.stage !== 'fin' && !myGame(out); i++) out = playRound(out, null);
    return out;
}

/** Irse de un partido lo pierde 0 a 3, como cuando un equipo no se presenta. */
export const forfeit = (s: RunState): RunState => playRound(s, { us: 0, them: WALKOVER, ourScorers: [], theirScorers: [] });

/** De mitad de torneo en adelante, si estás arriba, a tu goleadora la mira la selección. Una vez por año. */
function maybeCall(s: RunState): RunState {
    if (s.kind !== 'club' || s.club || s.call || s.round < Math.ceil(s.rounds.length / 2) || s.rounds.length - s.round < 3 || myPos(s) > 3) return s;
    const best = topScorers(s, 1000).find((x) => x.team === s.me && x.slot >= 3 && x.slot <= 6);
    return best && best.goals >= 4 ? { ...s, call: { slot: best.slot, left: 2, state: 'pendiente' } } : s;
}

/* ---------------- cierre ---------------- */

const simOrder = (s: RunState, ids: string[], rand: Rand) =>
    standings(ids, roundRobin(ids, 1, rand).flat().map((g) => ({ ...g, s: simScore(ratingOf(s, g.h), ratingOf(s, g.a), rand) }))).map((r) => r.id);

/** La primera ronda del cuadro según la tabla de hoy. Con la liga en juego sirve de anticipo. */
export function firstKnockout(s: RunState): Game[] {
    const t = s.groups.map((_, i) => tableOf(s, i).map((r) => r.id));
    if (s.kind === 'club') return seedBracket(t[0].slice(0, 4));
    if (t.length < 4) return [];
    // 1.º contra 2.º cruzados; los dos de un mismo grupo recién se pueden ver en la final.
    const pairs: [string, string][] = [[t[0][0], t[1][1]], [t[2][0], t[3][1]], [t[1][0], t[0][1]], [t[3][0], t[2][1]]];
    return pairs.map(([h, a]) => ({ h, a, s: null }));
}

function closeLeague(s: RunState): RunState {
    if (s.kind === 'seleccion') {
        if (s.groups.length === 1) {
            if (tableOf(s)[0].id === s.me) s.titles = [...s.titles, `${s.title} ${s.year}`];
            return finish(s);
        }
        const first = firstKnockout(s);
        if (!first.some((g) => has(g, s.me))) s.path = ['Mundial: fase de grupos'];
        return { ...s, stage: 'playoff', ko: [first], koTitle: s.title };
    }
    const rand = randFor(s, 'otras');
    const order: Record<string, string[]> = {};
    for (const id of Object.keys(s.members).sort()) order[id] = id === s.leagueId ? tableOf(s).map((r) => r.id) : simOrder(s, s.members[id], rand);
    const table = order[s.leagueId ?? ''];
    s.news.push(`Cerraste la fase regular en el puesto ${table.indexOf(s.me) + 1}.`);
    return { ...s, order, stage: 'playoff', koTitle: leagueById(s.leagueId ?? '')?.name ?? 'Liga', ko: [firstKnockout(s)] };
}

/**
 * Terminado el playoff, la Promoción: el anteúltimo de la categoría de arriba contra quien ganó el playoff de
 * abajo (o el otro finalista, si el campeón ya había ascendido por la tabla). Si no te toca, se resuelve en el receso.
 */
function startPromo(s: RunState, final: Game, champ: string | null): RunState {
    const l = leagueById(s.leagueId ?? '');
    const table = s.order[s.leagueId ?? ''];
    s.challenger = champ !== table[0] ? champ : final.h === champ ? final.a : final.h;
    let game: Game | null = null;
    if (l?.up && s.challenger === s.me) game = { h: s.order[l.up][s.order[l.up].length - 2], a: s.me, s: null };
    else if (l?.down && table[table.length - 2] === s.me) game = { h: s.me, a: s.order[l.down][1], s: null };
    return game ? { ...s, stage: 'promo', koTitle: 'Promoción', ko: [[game]] } : startCup(s, champ);
}

/** Copa Nacional de Clubes, 16 equipos: el campeón y los mejores de tu liga, y los mejores de las otras primeras. */
function startCup(s: RunState, champ: string | null): RunState {
    if (s.club) {
        // Los cuatro primeros de tu categoría y los doce mejores del país.
        const own = [champ, ...tableOf(s).map((r) => r.id)].filter((id, i, arr): id is string => !!id && arr.indexOf(id) === i).slice(0, 4);
        const best = Object.values(s.members).flat().filter((id) => !own.includes(id) && id !== s.me).sort((a, b) => ratingOf(s, b) - ratingOf(s, a) || a.localeCompare(b)).slice(0, 12);
        const all = [...own, ...best].sort((a, b) => ratingOf(s, b) - ratingOf(s, a) || a.localeCompare(b));
        return { ...s, stage: 'copa', koTitle: CLUB_CUP, ko: [seedBracket(all)] };
    }
    const top = LEAGUES.filter((l) => l.gender === s.gender && l.level === 1);
    if (!top.some((l) => l.id === s.leagueId)) return finish(s);
    const mine = [champ, ...tableOf(s).map((r) => r.id)].filter((id, i, arr): id is string => !!id && arr.indexOf(id) === i).slice(0, 4);
    const rand = randFor(s, 'copa');
    const others = top
        .filter((l) => l.id !== s.leagueId)
        .map((l) => (s.members[l.id] ?? []).map((id) => ({ id, v: ratingOf(s, id) + rand() * 12 })).sort((a, b) => b.v - a.v || a.id.localeCompare(b.id)))
        .filter((o) => o.length)
        .sort((a, b) => b[0].v - a[0].v || a[0].id.localeCompare(b[0].id))
        .map((o) => o.map((x) => x.id));
    const field = [...mine];
    // Un club puede jugar su liga y el regional: entra una sola vez.
    const inside = (id: string) => field.some((f) => teamOf(f).name === teamOf(id).name);
    for (let i = 0; field.length < 16 && i < 14; i++) for (const o of others) if (o[i] && field.length < 16 && !inside(o[i])) field.push(o[i]);
    field.sort((a, b) => ratingOf(s, b) - ratingOf(s, a) || a.localeCompare(b));
    return { ...s, stage: 'copa', koTitle: CLUB_CUP, ko: [seedBracket(field)] };
}

function finish(s: RunState): RunState {
    const pos = myPos(s);
    const league = leagueById(s.leagueId ?? '');
    const p = s.promo;
    let note = '';
    if (league?.up && (pos === 1 || (p?.down === s.me && p.winner === s.me))) note = `Ascenso a ${leagueById(league.up)?.name}`;
    else if (league?.down && (pos === s.groups[0].length || (p?.up === s.me && p.winner !== s.me))) note = `Descenso a ${leagueById(league.down)?.name}`;
    if (s.club) {
        const prizes: [number, string][] = s.titles.map((t) => (t.startsWith(CLUB_CUP) ? [PRIZE.copa, 'por la Copa'] : [PRIZE.titulo, 'por el título']));
        if (note.startsWith('Ascenso')) prizes.push([PRIZE.ascenso, 'por el ascenso']);
        if (goalMet(s)) prizes.push([PRIZE.objetivo, 'por cumplir el objetivo']);
        const total = prizes.reduce((sum, [n]) => sum + n, 0);
        if (total) {
            s.club = { ...s.club, credits: s.club.credits + total };
            s.news = [...s.news, `Premios de la temporada, +${total} créditos: ${prizes.map(([n, why]) => `${n} ${why}`).join(', ')}.`];
        }
    }
    return { ...s, stage: 'fin', note, history: [...s.history, { year: s.year, league: s.title, pos, note, titles: s.titles, path: s.path }] };
}

/** Año nuevo: suben y bajan los que se lo ganaron, y el nivel de cada club se mueve un poco. */
export function nextSeason(prev: RunState, offerId?: string): RunState {
    const s: RunState = { ...prev, tick: prev.tick + 1, members: { ...prev.members }, drift: { ...prev.drift }, squad: { ...prev.squad } };
    const rand = randFor(s, 'receso');
    for (const id of Object.keys(prev.order).sort()) {
        const down = leagueById(id)?.down;
        if (!down || !prev.order[down]) continue;
        const top = prev.order[id];
        const low = prev.order[down];
        const swaps: [string, string][] = [[top[top.length - 1], low[0]]];
        const holder = top[top.length - 2];
        if (prev.promo?.up === holder) {
            if (prev.promo.winner !== holder) swaps.push([holder, prev.promo.down]);
        } else {
            const c = (down === prev.leagueId && prev.challenger) || low[1];
            const g = simScore(ratingOf(s, holder), ratingOf(s, c), rand, true);
            if (g[1] > g[0] || (g[0] === g[1] && rand() < 0.5)) swaps.push([holder, c]);
        }
        for (const [loser, winner] of swaps) {
            s.members[id] = s.members[id].map((x) => (x === loser ? winner : x));
            s.members[down] = s.members[down].map((x) => (x === winner ? loser : x));
        }
    }
    const mine = prev.order[s.leagueId ?? ''] ?? [];
    const offer = seasonOffers(prev).find((o) => o.id === offerId);
    // Al que gana lo salen a buscar: los de su liga se refuerzan y, si ganó la Copa, también el resto.
    const cupWon = prev.titles.some((x) => x.startsWith(CLUB_CUP)) ? 0.8 : 0;
    const chase = (id: string) => cupWon + (prev.groups[0].includes(id) ? (prev.titles.length - (cupWon ? 1 : 0)) * 0.9 : 0);
    for (const id of Object.values(s.members).flat().sort()) {
        // Cada club vuelve de a poco hacia su nivel histórico. El tuyo premia lo que hiciste, y cuanto más arriba está, menos crece.
        const own = id === s.me && mine.length > 0;
        const up = own ? 2.4 - (mine.indexOf(id) / mine.length) * 3 + prev.titles.length + prev.youth : 0;
        const merit = up > 0 ? up * clamp((98 - ratingOf(prev, id)) / 28, 0.1, 1.4) : up;
        s.drift[id] = clamp((s.drift[id] ?? 0) * (own ? 0.95 : 0.85) + (rand() - 0.5) * 4 + merit + (own ? offer?.now ?? 0 : chase(id)), -14, 40);
    }
    s.train = bump(halve(prev.train), offer?.add ?? {});
    s.youth = offer?.later ?? 0;
    if (offer && offer.slot !== null) s.squad[offer.slot] = offer.name;
    s.year++;
    s.leagueId = Object.keys(s.members).sort().find((k) => s.members[k].includes(s.me)) ?? s.leagueId;
    if (s.club) {
        const { club, news } = nextYear(s.club, s.gender, divisionOf(s), growthCap(s), prev.titles.length > 0 || prev.note.startsWith('Ascenso'), randFor(s, 'plantel'));
        return { ...stock(startLeague({ ...s, club })), news };
    }
    return startLeague(s);
}

export function topScorers(s: RunState, n = 10): { team: string; slot: number; goals: number }[] {
    return Object.entries(s.scorers)
        .map(([k, goals]) => ({ team: k.split('#')[0], slot: Number(k.split('#')[1]), goals }))
        .sort((a, b) => b.goals - a.goals || a.team.localeCompare(b.team) || b.slot - a.slot)
        .slice(0, n);
}

const isNum = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
const isTexts = (v: unknown) => Array.isArray(v) && v.every((x) => typeof x === 'string');
const isGame = (g: Game | null) => !!g && hasTeam(g.h) && hasTeam(g.a) && (g.s === null || (Array.isArray(g.s) && g.s.length === 2));

/** ¿El guardado sirve? Un esquema viejo o un club que ya no está no revientan: se avisa y se empieza de nuevo. */
export function isRunState(v: unknown): v is RunState {
    const s = v as RunState;
    return (
        !!s && s.schema === SCHEMA && typeof s.me === 'string' && (s.club === undefined || (isClub(s.club) && !!adopt(s))) && hasTeam(s.me) && Array.isArray(s.rounds) && Array.isArray(s.groups) && Array.isArray(s.ko) &&
        s.groups.flat().every(hasTeam) && Object.values(s.members ?? {}).flat().every(hasTeam) && (s.rival === null || hasTeam(s.rival)) &&
        isNum(s.energy) && !!s.train && FACETS.every((f) => isNum(s.train[f])) && !!s.squad && !!s.order &&
        (s.gender === 'damas' || s.gender === 'caballeros') && ['liga', 'playoff', 'promo', 'copa', 'fin'].includes(s.stage) && s.groups.length > 0 && s.groups.every(Array.isArray) &&
        [s.round, s.year, s.seed, s.tick, s.open, s.goal, s.minutes].every(isNum) && [s.title, s.note, s.koTitle].every((x) => typeof x === 'string') &&
        [...s.rounds, ...s.ko].every((r) => Array.isArray(r) && r.every(isGame)) && (s.last === null || isGame(s.last)) &&
        [s.news, s.titles, s.path].every(isTexts) && !!s.members && !!s.drift && Object.values(s.drift).every(isNum) &&
        !!s.scorers && Object.entries(s.scorers).every(([k, n]) => isNum(n) && hasTeam(k.split('#')[0])) &&
        Array.isArray(s.history) && s.history.every((h) => !!h && isNum(h.year) && isTexts(h.titles) && isTexts(h.path)) &&
        !!s.records && [s.records.pj, s.records.g, s.records.e, s.records.p, s.records.gf, s.records.gc, s.records.best].every(isNum) && Array.isArray(s.records.clasico) &&
        (!s.records.big || (hasTeam(s.records.big.rival) && Array.isArray(s.records.big.s))) && (s.call === null || isNum(s.call?.slot)) && !!adopt(s)
    );
}
