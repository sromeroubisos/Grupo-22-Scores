/*
 * Los puntajes de un partido simulado. Lo que hizo cada uno es lo mismo que cuentan las tablas de estadísticas
 * (`scorers.ts`), y el puntaje sale de la misma cuenta que en la cancha (`notas.ts`), contra lo que se reparte a cada
 * puesto al simular. No cambia ningún resultado: usa sus propios sorteos, siempre iguales para el mismo partido. Puro.
 */
import { createRng, hashSeed } from '../../career/engine/random.ts';
import { nameOf, slotsOf, type MatchTeam, type Pos, type Sport } from '../data/model.ts';
import type { Planilla, Side } from '../match/core.ts';
import { DATOS } from './cuenta.ts';
import type { Result } from './league.ts';
import { notaEn, type Hizo, type Medida } from './notas.ts';
import type { Fila } from './puntuaciones.ts';
import { DOES, PASA, SCORES, scorers, works } from './scorers.ts';

/** Quién entró por quién: el titular y su relevo. */
export type Relevo = [sale: string, entra: string];
/** Qué parte del partido juega el que entra. */
export const ENTRA = 0.3;
/** Cuánto se separa del resto uno de cada puesto al simular: da la misma dispersión de puntajes en todos, medido en miles de partidos simulados. */
const VARIA: Record<Pos, number> = { PI: 2.4, HO: 2.4, SL: 2.4, TL: 2.4, MS: 2.4, AP: 2.4, CE: 2.4, WI: 2.4, FB: 2.4, AR: 2.4, DF: 2.4, VO: 2.4, DL: 2.4 };
/** Lo que le toca a cada puesto, en el orden en que lo mira `notas.ts`: tackles, errados, metros, quiebres, pases, robos, perdidas, penales, asistencias y tantos. */
const MEDIDA: Medida = { varia: VARIA, toca: Object.fromEntries(Object.keys(DOES).map((k) => { const [t, m, q, r, p, e, x, f] = DOES[k]; return [k, [t, e, m, q, p, r, x, f, PASA[k] ?? 1, SCORES[k] ?? 0.8]]; })) as unknown as Medida['toca'] };

/** Los dos equipos, jugador por jugador. `relevos`, los cambios de cada lado, si se sabe quién entró. */
export function puntosDe(sport: Sport, r: Result, teams: readonly [MatchTeam, MatchTeam], seed: number, relevos: readonly [readonly Relevo[], readonly Relevo[]] = [[], []]): [Fila[], Fila[]] {
    // Sin los números guardados: si son de esta misma cuenta, ya vienen repartidos.
    const { nu: _nu, nr: _nr, ...solo } = r; void _nu; void _nr;
    const de = (id: string) => (id === r.h ? teams[0] : teams[1]), hizo = works(sport, [solo], de, seed), marco = scorers(sport, [solo], de, seed), dura = sport === 'rugby' ? 80 : 60;
    const filas = ([0, 1] as const).map((side): (Fila & { mins: number; pie: number })[] => {
        const t = teams[side], id = side ? r.a : r.h, slots = slotsOf(sport, t.tactics.formation), rng = createRng(hashSeed(`${seed}:relevos:${r.h}:${r.a}:${r.hs}-${r.as}:${side}`));
        return slots.flatMap((slot, i) => {
            const p = t.players[i]; if (!p) return [];
            const w = hizo.find((x) => x.team === id && x.id === p.id), g = marco.find((x) => x.team === id && x.id === p.id), q = Object.fromEntries(DATOS.map((k) => [k, w?.[k] ?? 0])) as unknown as Required<Planilla>, n = g?.n ?? 0, pie = sport === 'rugby' ? (g?.pts ?? 0) - n * 5 : 0;
            const k = relevos[side].find(([sale]) => sale === p.id)?.[1], j = k ? t.players.findIndex((x) => x.id === k) : -1, uno = { id: p.id, side: side as Side, num: i + 1, name: nameOf(p), pos: slot.pos, nota: null, n, q, pie };
            if (j < 0) return [{ ...uno, min: dura, mins: 1 }];
            // Los tries, las asistencias y las patadas quedan para el que empezó: así están en la planilla.
            const suplente = Object.fromEntries(DATOS.map((d) => [d, 0])) as unknown as Required<Planilla>;
            for (const d of ['tackles', 'quiebres', 'robos', 'pases', 'errados', 'perdidas', 'penales'] as const) for (let v = q[d]; v > 0; v--) if (rng.chance(ENTRA)) { suplente[d]++; q[d]--; }
            suplente.metros = Math.round(q.metros * ENTRA * (0.5 + rng.next())); q.metros -= suplente.metros;
            const e = t.players[j]; return [{ ...uno, min: Math.round(dura * (1 - ENTRA)), mins: 1 - ENTRA }, { id: e.id, side: side as Side, num: j + 1, name: nameOf(e), pos: slot.pos, nota: null, n: 0, q: suplente, pie: 0, min: Math.round(dura * ENTRA), mins: ENTRA }];
        });
    });
    const l: Hizo[] = filas.flat().map(({ id, side, pos, mins, q, n, pie }) => ({ id, side, pos, mins, q, n, pie })), mas = new Map(l.map((h) => [`${h.side}${h.id}`, notaEn(sport, h, l, [r.hs, r.as], 360, MEDIDA)]));
    return filas.map((f) => f.map(({ mins: _m, pie: _p, ...x }) => { void _m; void _p; return { ...x, nota: mas.get(`${x.side}${x.id}`) ?? null }; }).sort((a, b) => a.num - b.num || a.id.localeCompare(b.id))) as [Fila[], Fila[]];
}
