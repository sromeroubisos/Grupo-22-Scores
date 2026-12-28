/*
 * El manager y la jefatura, en el Modo carrera: qué le piden cada año según lo que vale el club en su liga, cómo cae lo que
 * hizo y cuándo lo despiden. Puro: `club.ts` lo aplica y `ofertas.ts` busca los otros clubes.
 */
import type { Rng } from '../../career/engine/random.ts';
import { clamp, type Kit, type Sport } from '../data/model.ts';
import { goalsFor, type Goal } from './office.ts';

/** Qué tan en serio se toma los objetivos: sin despidos, con paciencia o como en la realidad. */
export type Exigencia = 'libre' | 'normal' | 'real';
export const EXIGENCIAS: { id: Exigencia; label: string; hint: string }[] = [
    { id: 'libre', label: 'Tranquila', hint: 'Pide poco y nunca te despide.' },
    { id: 'normal', label: 'Normal', hint: 'Tiene paciencia: te despide si le fallás varias veces.' },
    { id: 'real', label: 'Realista', hint: 'Pide lo que vale el plantel. Un año muy malo te puede costar el puesto.' },
];
/** Un club que ya dirigió: desde y hasta qué temporada, cuántos títulos y si lo echaron. */
export interface Paso { name: string; kit: Kit; from: number; to: number; won: number; out?: 1 }
export interface Manager {
    name: string; modo: Exigencia;
    /** De 0 a 100: con más fama llaman clubes mejores. */ fama: number;
    /** Desde qué temporada dirige este club. */ since: number;
    clubes: Paso[];
    /** Lo que había al empezar el año, para saber si se hicieron obras. */ ini?: { fac: number; est: number };
    /** Lo despidieron: no puede seguir en el club. */ fuera?: 1;
    /** Cómo le cayó el último año a la jefatura. */ ult?: number;
    /** Durante el año, en un club profesional: cuántas revisiones hubo, cuántas advertencias y si hay una sin leer. */ rev?: number; avisos?: number; aviso?: number;
    /** En qué fecha lo despidieron, si fue con el año empezado, y los títulos que llevaba. */ en?: number; won?: number;
}
/** Si lo guardado está entero. */
export const soundManager = (m: Manager | undefined) => { const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v), hex = (v: unknown) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v); return m === undefined || (!!m && typeof m.name === 'string' && m.name.length <= LARGO && EXIGENCIAS.some((q) => q.id === m.modo) && [m.fama, m.since].every(num) && [m.rev, m.avisos, m.aviso, m.en, m.won, m.fuera].every((v) => v === undefined || num(v)) && (m.ini === undefined || (num(m.ini?.fac) && num(m.ini?.est))) && (m.ult === undefined || num(m.ult)) && Array.isArray(m.clubes) && m.clubes.every((q) => typeof q?.name === 'string' && q.name.length < 200 && [q.from, q.to, q.won].every(num) && hex(q.kit?.a) && hex(q.kit?.b) && hex(q.kit?.shorts))); };
export const SIN_NOMBRE = 'Manager', LARGO = 24;
export const limpio = (t: string | undefined) => (t ?? '').replace(/\s+/g, ' ').trim().slice(0, LARGO) || SIN_NOMBRE;
export const nuevoManager = (name: string | undefined, modo: Exigencia = 'normal', since = 1): Manager => ({ name: limpio(name), modo, fama: 20, since, clubes: [] });

export interface Contexto {
    /** Qué lugar ocupa el plantel entre los de la liga, por nivel, y cuántos son. */ rank: number; teams: number;
    /** Cuánto le saca al que le sigue. */ gap: number;
    up: number; down: number; games: number; purse: number;
    /** Los menores de 23 del plantel. */ young: number;
    /** Si le alcanza para agrandar el estadio y para cualquier otra obra. */ estadio: boolean; obra: boolean;
}
/** Lo que se pide en la tabla. El más flojo de la liga tiene que salvarse; el mejor, pelear arriba. */
export function principal(q: Contexto, modo: Exigencia): Omit<Goal, 'pay'> {
    const at = q.rank + { libre: 2, normal: 1, real: 0 }[modo], N = q.teams;
    if (q.down > 0 && at >= N - q.down) return { kind: 'salvarse', n: N - q.down };
    if (!q.down && at >= N) return { kind: 'ultimo', n: Math.max(1, N - 1) };
    if (modo !== 'libre' && q.up > 0 && q.rank <= (modo === 'real' ? q.up : 1)) return { kind: 'ascenso', n: 1 };
    if (modo !== 'libre' && q.rank === 1 && (modo === 'real' || q.gap >= 3)) return { kind: 'puesto', n: 1 };
    return { kind: 'puesto', n: clamp(at, 2, Math.max(2, N - 1)) };
}
/** Los tres del año: la tabla, los jóvenes y el club. */
export function objetivos(rng: Rng, sport: Sport, q: Contexto, modo: Exigencia): Goal[] {
    const pay = (k: number) => Math.round((q.purse * k) / 10) * 10, crece = q.young >= 4 && rng.chance(0.5);
    const joven: Goal = crece ? { kind: 'crecer', n: clamp(Math.round(q.young / 3), 2, 4), pay: pay(1.4) } : { kind: 'juveniles', n: q.games * (q.young >= 4 && modo !== 'libre' ? 2 : 1), pay: pay(1.4) };
    const club: Goal[] = [...(q.estadio ? [{ kind: 'estadio' as const, n: 1, pay: pay(1.6) }] : []), ...(q.obra ? [{ kind: 'obra' as const, n: 1, pay: pay(1.4) }] : []), ...goalsFor(rng, sport, q.purse, q.rank, q.games, true).filter((g) => g.kind === 'racha' || g.kind === 'anotar').slice(0, 1)];
    return [{ ...principal(q, modo), pay: pay(2.6) }, joven, rng.pick(club)];
}

/** Cuánto cambia la relación al cerrar el año. `cerca`: le faltó un puesto. */
export function balance(modo: Exigencia, q: { main: boolean; cerca: boolean; otros: number; de: number; move: number; champion: boolean; pedia: boolean }): number {
    const falla = { libre: 6, normal: 13, real: 18 }[modo], chico = { libre: 2, normal: 4, real: 5 }[modo];
    return (q.main ? 10 : -Math.round(falla * (q.cerca ? 0.6 : 1))) + q.otros * 4 - (q.de - q.otros) * chico + (q.move < 0 ? 10 : q.move > 0 ? (modo === 'libre' ? -5 : -10) : 0) + (q.champion && !q.pedia ? 8 : 0);
}
/** Con menos que esto, un año sin cumplir lo principal termina en despido. */
export const LIMITE: Record<Exigencia, number> = { libre: -1, normal: 15, real: 30 };
export const despide = (m: Manager, trust: number, main: boolean) => !main && trust < LIMITE[m.modo];
/** En qué parte del año se revisa cómo va un club profesional. En uno amateur la revisión es una sola, al final. */
const REVISIONES = [0.35, 0.55, 0.75], RETO: Record<Exigencia, number> = { libre: 0, normal: 12, real: 14 };
export const revisiones = (jugadas: number, total: number) => REVISIONES.filter((f) => jugadas >= total * f).length;
/** Si va lejos de lo principal. A mitad de año se perdona un puesto o dos: la tabla todavía se mueve. */
export const vaMal = (g: Goal, pos: number, up: number, modo: Exigencia) => pos > (g.kind === 'ascenso' ? up : g.n) + (g.kind === 'salvarse' || g.kind === 'ultimo' ? 0 : modo === 'real' ? 1 : 2);
/** Una revisión con el año empezado: advierte y, si ya advirtió y la relación no da más, despide. */
export function revisar(m: Manager, trust: number, mal: boolean): { trust: number; fuera: boolean } {
    if (!mal) { m.avisos = Math.max(0, (m.avisos ?? 0) - 1); return { trust, fuera: false }; }
    const t = Math.max(0, trust - RETO[m.modo]), fuera = (m.avisos ?? 0) > 0 && t < LIMITE[m.modo];
    if (fuera) delete m.aviso; else { m.avisos = (m.avisos ?? 0) + 1; m.aviso = m.avisos; }
    return { trust: t, fuera };
}
/** Lo que se dice de la relación. */
export function relacion(m: Manager, trust: number): string {
    if (m.fuera) return 'La jefatura decidió no seguir con vos.';
    if (trust >= 75) return 'La jefatura te respalda.';
    if (m.modo !== 'libre' && trust < LIMITE[m.modo] + 13) return 'Tu puesto está en riesgo: si no cumplís lo principal, te despiden.';
    return trust >= 40 ? 'La jefatura está conforme.' : 'La jefatura tiene dudas.';
}
