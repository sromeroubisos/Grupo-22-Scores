/*
 * La memoria de los rivales: qué pasó las últimas veces contra tu club. De ahí sale quién quiere revancha y qué te
 * estudiaron. No le cambia el nivel a nadie: cambia cómo te juegan, lo que se dice antes y lo que vale ganarles. Puro.
 */
import { clamp, type Sport, type Tactics } from '../data/model.ts';

/** Por club, de a siete, lo más viejo primero: temporada, diferencia a favor de tu club, quién ganó (1, 0 o -1), qué se jugaba (1 mata-mata, 2 final) y tu ancho, tu ritmo y tu pie, de 0 a 100. */
export type Memoria = Record<string, number[]>;
const LARGO = 7;
/** De cuántos partidos se acuerdan, y cuántas temporadas dura una cuenta pendiente. */
export const KEEP_PICA = 4, OLVIDO = 3;
/** Desde qué diferencia duele un resultado, y desde cuántos seguidos pesa una racha. */
const PALIZA: Record<Sport, number> = { rugby: 25, hockey: 4 }, RACHA = 3;

export interface Cruce { n: number; dif: number; gano: number; ko: number; ancho: number; ritmo: number; pie: number }
export const crucesDe = (m: Memoria | undefined, id: string): Cruce[] => { const l = m?.[id] ?? [], out: Cruce[] = []; for (let i = 0; i + LARGO <= l.length; i += LARGO) out.push({ n: l[i], dif: l[i + 1], gano: l[i + 2], ko: l[i + 3], ancho: l[i + 4], ritmo: l[i + 5], pie: l[i + 6] }); return out; };
export const recordar = (m: Memoria | undefined, id: string, q: { n: number; dif: number; gano: number; ko: number }, t: Tactics): Memoria => ({ ...m, [id]: [...(m?.[id] ?? []), q.n, q.dif, q.gano, q.ko, ...[t.ancho, t.ritmo, t.pie].map((v) => Math.round(v * 100))].slice(-LARGO * KEEP_PICA) });

/** Una cuenta pendiente. `tuya`: la revancha la quiere tu club; si no, la quieren ellos. */
export interface Cuenta { tuya: boolean; por: 'final' | 'afuera' | 'paliza' | 'racha'; n: number; v: number }
/** Lo que más duele de lo que perdió el que viene perdiendo. Se salda apenas gana. */
export function cuentaDe(m: Memoria | undefined, id: string, season: number, sport: Sport): Cuenta | null {
    const l = crucesDe(m, id).reverse().filter((q) => q.gano), quien = l[0]?.gano; if (!quien) return null;
    const corte = l.findIndex((q) => q.gano !== quien), seguidos = (corte < 0 ? l : l.slice(0, corte)).filter((q) => season - q.n < OLVIDO), tuya = quien < 0;
    const de = (por: Cuenta['por'], ok: (q: Cruce) => boolean): Cuenta | null => { const q = seguidos.find(ok); return q ? { tuya, por, n: q.n, v: Math.abs(q.dif) } : null; };
    return de('final', (q) => q.ko === 2) ?? de('afuera', (q) => q.ko === 1) ?? de('paliza', (q) => Math.abs(q.dif) >= PALIZA[sport]) ?? (seguidos.length >= RACHA ? { tuya, por: 'racha', n: seguidos[0].n, v: seguidos.length } : null);
}
export function cuentaTexto(q: Cuenta, r: string): string {
    if (q.tuya) return q.por === 'final' ? `${r} te ganó una final en la temporada ${q.n}.` : q.por === 'afuera' ? `${r} te dejó afuera en la temporada ${q.n}.` : q.por === 'paliza' ? `${r} te ganó por ${q.v} en la temporada ${q.n}.` : `${r} te ganó los últimos ${q.v}.`;
    return q.por === 'final' ? `Quieren revancha: le ganaste una final a ${r} en la temporada ${q.n}.` : q.por === 'afuera' ? `Quieren revancha: dejaste afuera a ${r} en la temporada ${q.n}.` : q.por === 'paliza' ? `Quieren revancha: le ganaste por ${q.v} a ${r} en la temporada ${q.n}.` : `Quieren revancha: le ganaste los últimos ${q.v} a ${r}.`;
}

/** Qué te estudiaron: si perdieron los dos últimos y jugaste parecido, se preparan para eso. */
export type Estudio = 'ancho' | 'pie' | 'ritmo';
export function estudioDe(m: Memoria | undefined, id: string): Estudio | null {
    const l = crucesDe(m, id).slice(-2); if (l.length < 2 || l.some((q) => q.gano <= 0)) return null;
    const v = (k: Estudio) => Math.min(l[0][k], l[1][k]), top = (['ancho', 'pie', 'ritmo'] as const).slice().sort((a, b) => v(b) - v(a))[0];
    return v(top) >= 60 ? top : null;
}
export const ESTUDIO: Record<Estudio, string> = { ancho: 'Te estudiaron: salen a presionarte más arriba.', pie: 'Te estudiaron: esperan más atrás, por tu pie.', ritmo: 'Te estudiaron: juegan más lento para cortarte el ritmo.' };
/** Cómo cambian su táctica por eso. */
export const estudiada = (t: Tactics, e: Estudio | null): Tactics => (!e ? t : e === 'ritmo' ? { ...t, ritmo: clamp(t.ritmo - 0.2, 0, 1) } : { ...t, presion: clamp(t.presion + (e === 'ancho' ? 0.2 : -0.2), 0, 1) });
/** Lo que deja sacarse la espina, y lo que cuesta que se la saquen con tu club. */
export const REVANCHA = { si: { fans: 4, trust: 2 }, no: { fans: -2 } };
/** Si lo guardado se puede usar: lo mira la copia de seguridad. */
export const soundMemoria = (m: unknown): boolean => m === undefined || (!!m && typeof m === 'object' && !Array.isArray(m) && Object.values(m).every((l) => Array.isArray(l) && l.length % LARGO === 0 && l.length <= LARGO * KEEP_PICA && l.every((q) => typeof q === 'number' && Number.isFinite(q))));
