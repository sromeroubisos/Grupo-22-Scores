/*
 * La figura del club. Una vez por temporada, en Mi Club, se elige a uno del plantel; si cumple tres objetivos en la cancha
 * se gana su carta: sube de valoración y de techo, y queda celeste y amarilla. Una sola vez por jugador. Puro.
 *
 * Cuentan solo los partidos jugados a mano, como en el desafío de la semana: si contaran los simulados, alcanzaría con
 * pasar la temporada entera sin jugar. El avance es del elegido: si el año termina y se lo vuelve a elegir, sigue donde
 * quedó; con otro se empieza de cero. Si se va o se retira, el lugar queda libre.
 */
import { nameOf, ovr, SKILL_KEYS, STARTERS, type Player, type Pos, type Sport } from '../data/model.ts';
import { REST, topOf } from '../data/top.ts';
import { copy, ME, roof, shownIn, type Career, type Played } from './club.ts';

/** `n`: la temporada en que se lo eligió. `id`: quién es. `a`: cómo va cada objetivo. `got`: ya tiene su carta. */
export interface Fig { n: number; id?: string; a?: [number, number, number]; got?: 1 }
/** Los que juegan a mano una parte de las fechas también llegan: la liga más corta tiene catorce. */
export const FIG_GAMES = 6, FIG_WINS = 4;
/** El tercero va con el puesto: anotar, que anote el club, o que el rival no lo haga. */
type Kind = 'anotar' | 'crear' | 'aguantar';
const KIND: Record<Pos, Kind> = { PI: 'aguantar', HO: 'aguantar', SL: 'aguantar', TL: 'aguantar', MS: 'crear', AP: 'crear', CE: 'anotar', WI: 'anotar', FB: 'anotar', AR: 'aguantar', DF: 'aguantar', VO: 'crear', DL: 'anotar' };
/** Cuántos hace falta hacer: la delantera de hockey anota más seguido que un wing, y el fullback, menos. */
const own = (pos: Pos) => (pos === 'DL' ? 5 : pos === 'FB' ? 2 : 3);
/** En cuántos partidos, cuántos tiene que hacer el club y cuántos puede hacer el rival, como mucho. */
const TIMES = 3, MAKE = 3, ALLOW = 2;

export interface FigGoal { text: string; at: number; n: number; done: boolean }
const targets = (sport: Sport, pos: Pos): [string, number][] => {
    const word = sport === 'rugby' ? 'tries' : 'goles', kind = KIND[pos];
    return [[`Jugar ${FIG_GAMES} partidos`, FIG_GAMES], [`Ganar ${FIG_WINS} partidos de titular`, FIG_WINS],
        kind === 'anotar' ? [`Hacer ${own(pos)} ${word}`, own(pos)] : kind === 'crear' ? [`Que tu club haga ${MAKE} ${word} o más en ${TIMES} partidos`, TIMES] : [`Que el rival haga ${ALLOW} ${word} o menos en ${TIMES} partidos`, TIMES]];
};
/** Los tres objetivos de un puesto y cómo van. */
export const figuraGoals = (sport: Sport, pos: Pos, a: readonly number[] = []): FigGoal[] => targets(sport, pos).map(([text, n], i) => ({ text, n, at: Math.min(n, a[i] ?? 0), done: (a[i] ?? 0) >= n }));
const complete = (c: Career, p: Player, f: Fig) => figuraGoals(c.sport, p.pos, f.a).every((g) => g.done);

/** El elegido, si sigue en el club y todavía no tiene su carta. El que cumplió no pierde el premio porque termine el año. */
export function figuraOf(c: Career): Player | null {
    const f = c.fig, p = c.ut && f && !f.got ? c.squad.find((q) => q.id === f.id && !q.esp) : undefined;
    return p && (f!.n === c.season || complete(c, p, f!)) ? p : null;
}
/** Cumplió los tres y falta darle la carta. */
export const figuraReady = (c: Career): boolean => { const p = figuraOf(c); return !!p && complete(c, p, c.fig!); };
/** La de esta temporada ya se ganó. */
export const figuraDone = (c: Career): boolean => !!c.ut && !!c.fig?.got && c.fig.n === c.season;
/** Lo que lleva hecho uno, si es el último que se eligió. */
export const figuraGoalsOf = (c: Career, p: Player): FigGoal[] => figuraGoals(c.sport, p.pos, c.fig?.id === p.id && !c.fig.got ? c.fig.a : undefined);

/** Hasta dónde llega. La lista de los cien es del rugby: en hockey no hay, y el tope es el de todo el juego. */
const topFor = (c: Career, p: Player) => (c.sport === 'hockey' || topOf(p.club ?? '', ...(p.aka ?? [p.first, p.last])) ? 97 : REST);
/** Cuántos puntos sube, de los que se ven. */
export function figuraGain(c: Career, p: Player): number {
    const v = shownIn(c)(ovr(p));
    return Math.max(0, Math.min(v <= 75 ? 3 : v <= 83 ? 2 : 1, topFor(c, p) - v));
}
/** Cómo queda con su carta. En una liga amateur se guarda en otra escala: se sube de a uno hasta que se vea justo lo prometido. */
export function figuraCard(c: Career, p: Player): Player {
    const see = shownIn(c), top = roof(c), by = figuraGain(c, p), lift = (v: number, to: number) => { let t = v; while (t < top && see(t) < to) t++; return t; };
    const want = lift(ovr(p), see(ovr(p)) + by), sk = { ...p.sk };
    for (let n = 0; n < 99 && ovr({ ...p, sk }) < want; n++) for (const k of SKILL_KEYS) sk[k] = Math.min(top, sk[k] + 1);
    // El techo sube lo mismo, sin pasar el tope. El que ya tenía uno más alto lo conserva.
    const pot = lift(p.pot, Math.max(see(p.pot), Math.min(see(p.pot) + by, topFor(c, p))));
    return { ...p, sk, pot: Math.max(pot, ovr({ ...p, sk })), esp: 'figura' };
}

/** Por qué no se puede elegir a uno, o null. */
export function figuraBlock(c: Career, id: string): string | null {
    const p = c.squad.find((q) => q.id === id);
    if (!c.ut) return 'La figura es de Mi Club';
    if (!p) return 'Ya no está en el club';
    if (figuraReady(c)) return 'Primero dale su carta';
    if (figuraDone(c)) return 'Ya tenés la figura de esta temporada';
    if (c.closed) return 'Se elige cuando empiece la temporada';
    if (p.leg || p.esp) return 'Ya tiene una carta especial';
    if (figuraOf(c)?.id === id) return 'Ya es el elegido';
    return figuraGain(c, p) ? null : 'Ya llegó a su tope';
}
/** Los que se pueden elegir, del mejor al último. */
export const figuraPicks = (c: Career): Player[] => c.squad.filter((p) => !figuraBlock(c, p.id)).sort((a, b) => ovr(b) - ovr(a) || a.id.localeCompare(b.id));
/** Elige a uno. Cambiar de elegido borra el avance del anterior. */
export function pickFigura(prev: Career, id: string): Career {
    if (figuraBlock(prev, id)) return prev;
    const c = copy(prev); c.fig = { n: c.season, id, a: c.fig?.id === id && !c.fig.got && c.fig.a ? c.fig.a : [0, 0, 0] };
    return c;
}
/** Le da su carta al que cumplió. */
export function giveFigura(prev: Career): Career {
    if (!figuraReady(prev)) return prev;
    const c = copy(prev), i = c.squad.findIndex((p) => p.id === c.fig!.id), was = shownIn(c)(ovr(c.squad[i]));
    c.squad[i] = figuraCard(c, c.squad[i]); c.fig!.got = 1;
    // Ya no se vende: si había una oferta por él, se cae.
    if (c.bid?.pid === c.squad[i].id) c.bid = null;
    c.news = [`${nameOf(c.squad[i])} ya tiene su carta de figura: pasó de ${was} a ${shownIn(c)(ovr(c.squad[i]))}.`];
    return c;
}
/** Suma un partido propio, sobre la copia de `advance`. */
export function stepFigura(c: Career, played: Played, won: boolean): void {
    const p = figuraOf(c), f = c.fig, i = c.squad.findIndex((q) => q.id === p?.id);
    if (!p || !f || !played.difficulty || played.cut || played.forfeit || !played.ids.includes(p.id) || complete(c, p, f)) return;
    const r = played.result, home = r.h === ME, rugby = c.sport === 'rugby', my = rugby ? (home ? r.ht : r.at) : home ? r.hs : r.as, his = rugby ? (home ? r.at : r.ht) : home ? r.as : r.hs, kind = KIND[p.pos], a = f.a ?? [0, 0, 0];
    f.a = [a[0] + 1, a[1] + Number(won && i < STARTERS[c.sport]), a[2] + (kind === 'anotar' ? played.goals[p.id] ?? 0 : Number(kind === 'crear' ? my >= MAKE : his <= ALLOW))];
    if (complete(c, p, f)) c.news.push(`${nameOf(p)} cumplió los tres objetivos: dale su carta de figura.`);
}
/** Para una línea de Inicio. `hot`: hay una carta para dar. Null si no va. */
export function figuraLabel(c: Career): { title: string; sub: string; hot: boolean } | null {
    if (!c.ut) return null;
    const title = 'La figura del club', p = figuraOf(c), star = figuraDone(c) ? c.squad.find((q) => q.id === c.fig!.id) : undefined;
    if (p) return figuraReady(c) ? { title, sub: `${nameOf(p)} cumplió: dale su carta`, hot: true } : { title, sub: `${nameOf(p)}: ${figuraGoalsOf(c, p).filter((g) => g.done).length} de 3 objetivos`, hot: false };
    if (figuraDone(c)) return { title, sub: star ? `${nameOf(star)} es la de esta temporada` : 'Ya la elegiste esta temporada', hot: false };
    return c.closed || !figuraPicks(c).length ? null : { title, sub: 'Elegí a uno de tu plantel', hot: false };
}
/** Si lo guardado sirve: para revisar una copia importada. */
export const soundFig = (f: unknown): boolean => { const q = f as Fig | null | undefined, num = (v: unknown) => typeof v === 'number' && Number.isFinite(v); return q === undefined || (!!q && typeof q === 'object' && num(q.n) && (q.id === undefined || typeof q.id === 'string') && (q.a === undefined || (Array.isArray(q.a) && q.a.length === 3 && q.a.every(num)))); };
