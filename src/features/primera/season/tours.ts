/*
 * Los torneos de selecciones para mirar: el propio, los que se juegan mientras tanto y los que ya pasaron, todos con la
 * misma forma. Puro: sale de la partida, no guarda nada.
 */
import type { Stage } from './bracket.ts';
import { cupOf, cupRounds, cupTables, FRIENDLY, logHint, logOf, logPlaces, type Cup, type Log } from './cups.ts';
import { roundName, winnerOf, type Result } from './league.ts';

export interface CupTour {
    id: string; year: number; title: string; /** Es el tuyo. */ mine: boolean; /** Todavía se juega. */ live: boolean;
    /** El torneo como una copa. Null si son partidos sueltos. */ q: Cup | null;
    /** Los partidos sueltos. */ loose: Result[];
    /** Por dónde va: "Fecha 2 de 5", "Semifinal", "Terminó". */ stage: string;
    champion: string | null; /** Qué reparte. */ hint: string; places: Map<string, 'mundial' | 'repechaje'>;
}
/** Con varios grupos y sin cuadro no hay un campeón: pasan varios. */
const champOf = (q: Cup) => (q.groups.length > 1 && !q.advance ? null : q.champion);
export function stageOf(q: Cup): string {
    if (q.champion) return 'Terminó';
    if (q.ko.length) return q.groups.length || q.ko[0].pairs.length > 1 ? roundName(q.ko.at(-1)!.pairs.length * 2) : 'Partido único';
    const R = cupRounds(q); let n = q.results.length, r = 0; while (r < R.length && n >= R[r].length) n -= R[r++].length;
    return `Fecha ${Math.min(r + 1, R.length)} de ${R.length}`;
}
const view = (c: Cup, l: Log, id: string, live: boolean): CupTour => {
    const q = cupOf(c, l);
    return { id, year: l.y, title: l.t, mine: !!l.me, live, q, loose: q ? [] : logOf(c, l), stage: q ? (live && !q.results.length && !q.ko.some((k) => k.results.length) ? 'Por empezar' : stageOf(q)) : '', champion: q && champOf(q), hint: logHint(l), places: logPlaces(c, l) };
};
/** Todos, del más nuevo al más viejo: primero el tuyo, después los que están en juego y los que terminaron. Los amistosos de un año van juntos. */
export function toursOf(c: Cup): CupTour[] {
    const log = c.log ?? [], out: CupTour[] = [];
    out.push({ id: 'hoy', year: c.year, title: c.title, mine: true, live: !c.champion, q: c, loose: [], stage: stageOf(c), champion: champOf(c), hint: '', places: new Map() });
    (c.world?.around ?? []).forEach((l, i) => out.push(view(c, l, `a${i}`, true)));
    const ends: CupTour[] = [], free = new Map<number, CupTour>();
    // El número cuenta desde el más viejo: no cambia cuando entra uno nuevo adelante.
    log.forEach((l, i) => {
        const t = view(c, l, `${l.y}-${log.length - i}`, false), was = !t.q && l.t === FRIENDLY ? free.get(l.y) : undefined;
        if (was) { was.loose.push(...t.loose); return; }
        if (!t.q && l.t === FRIENDLY) { free.set(l.y, t); return; }
        ends.push(t);
    });
    out.push(...ends.sort((a, b) => b.year - a.year || Number(b.mine) - Number(a.mine) || Number(b.title.startsWith('Mundial')) - Number(a.title.startsWith('Mundial'))), ...free.values());
    return out.sort((a, b) => b.year - a.year);
}
const ROUND: Record<number, string> = { 1: 'Final', 2: 'Semifinales', 4: 'Cuartos de final', 8: 'Octavos de final' };
const FROM: Record<number, string> = { 2: 'semifinal', 4: 'cuartos', 8: 'octavos' };
/** El cuadro entero: lo jugado, lo que viene y, en blanco, lo que falta definir. */
export function cupStages(q: Cup): Stage[] {
    const out: Stage[] = [], name = (n: number) => ROUND[n] ?? roundName(n * 2);
    if (!q.ko.length) {
        for (let n = q.advance ? (q.advance * q.groups.length + q.thirds) / 2 : 0; n >= 1; n /= 2) out.push({ name: name(n), day: out.length + 1, games: Array.from({ length: n }, () => ({ h: null, a: null, from: ['Por definir', 'Por definir'], r: null })) });
        return out;
    }
    for (const k of q.ko) out.push({ name: q.groups.length || q.ko[0].pairs.length > 1 ? name(k.pairs.length) : 'Partido único', day: out.length + 1, games: k.pairs.map(([h, a], i) => ({ h, a, from: ['', ''], r: k.results[i] ?? null })) });
    for (let last = out.at(-1)!.games; last.length > 1; last = out.at(-1)!.games) {
        const n = last.length, from = (i: number) => `Ganador de ${FROM[n] ?? 'la llave'} ${i + 1}`, won = last.map((g) => (g.r ? winnerOf(g.r) : null));
        out.push({ name: name(n / 2), day: out.length + 1, games: Array.from({ length: n / 2 }, (_, i) => ({ h: won[i * 2], a: won[i * 2 + 1], from: [from(i * 2), from(i * 2 + 1)], r: null })) });
    }
    return out;
}
/** El primero de la tabla, si es una sola. */
export const leader = (q: Cup) => (q.groups.length === 1 && q.results.length ? cupTables(q)[0][0] : null);
