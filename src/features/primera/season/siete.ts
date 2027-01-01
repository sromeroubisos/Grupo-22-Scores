/*
 * El seven en el Modo carrera. Un jugador puede pasar del quince al seven y volver, de vez en cuando: lo llama el circuito
 * o los Juegos, se va una temporada a un club de seven, o juega en el seven que armó el usuario. Mientras tanto no está
 * para el quince. Quién pide y cuándo sale de la semilla del año. Puro.
 */
import { createRng, hashSeed } from '../../career/engine/random.ts';
import { clamp, nameOf, ovr, type Player, type Pos } from '../data/model.ts';
import { toWorld } from '../data/scale.ts';
import { amateurs, purse, type Career } from './club.ts';
import { hayJuegos } from './mundo-siete.ts';
import { LEVEL_TEAMS, sevenLevel } from './sietes.ts';

/** La marca del que está en el seven, como la de la selección. */
export const SIETE = '7S';
export type Destino = 'circuito' | 'juegos' | 'club' | 'mio';
/** Dónde está y, si vuelve antes de fin de año, en qué lugar del calendario. */
export interface EnSiete { k: Destino; t?: number }
/** Cuántas fechas falta el que llama el circuito o va a los Juegos, y cada cuántas temporadas puede cambiar uno. */
export const FALTA: Partial<Record<Destino, number>> = { circuito: 4, juegos: 3 }, ESPERA = 2;
const PUESTOS: Pos[] = ['WI', 'CE', 'FB', 'AP', 'MS', 'TL', 'HO'];
export const haySiete = (c: Career): boolean => c.sport === 'rugby' && !!c.real && !c.ut;
const corre = (p: Player) => p.sk.vel * 0.5 + p.sk.man * 0.3 + p.sk.res * 0.2;

/** Por qué uno no puede pasar al seven propio, o null. El que ya está puede volver al quince. */
export function sieteBlock(c: Career, p: Player): string | null {
    const b = c.files[p.id]; if (!b || c.closed) return 'Terminó la temporada';
    if (b.s7?.k === 'mio') return b.s7n === c.season ? 'Cambió este año' : null;
    if (p.sel === SIETE) return 'Está en el seven'; if (p.sel) return 'Está con su selección';
    if (p.inj) return p.ban ? 'Está con suspensión' : 'Se está recuperando';
    if (b.pr) return 'Está a préstamo';
    if (!PUESTOS.includes(p.pos)) return 'Su puesto no juega al seven';
    if (b.s7n !== undefined && c.season - b.s7n < ESPERA) return 'Cambió hace poco';
    return null;
}
/** Pone en el seven al que tiene que estar y trae al que ya terminó. Se llama en cada fecha. */
export function ponerSietes(c: Career): void {
    for (const p of c.squad) {
        const b = c.files[p.id], q = b?.s7; if (!b || !q) continue;
        if (q.t !== undefined && c.day >= q.t) {
            delete b.s7; delete p.sel; p.inj = 0; p.energy = clamp(p.energy, 40, 85); if (q.k !== 'mio') p.caps = (p.caps ?? 0) + (q.k === 'juegos' ? 6 : 8); if (p.age <= 24) p.sk.vel = Math.min(99, p.sk.vel + 1);
            c.news.push(q.k === 'juegos' ? `${nameOf(p)} volvió de los Juegos Olímpicos.` : `${nameOf(p)} volvió del circuito de seven.`); continue;
        }
        p.sel = SIETE; p.inj = Math.max(1, (q.t ?? c.cal.length) - c.day); delete p.ban;
    }
}
/** Empieza otro año: vuelven los que se habían ido. Los del seven propio siguen ahí, si sigue existiendo. */
export function otroAnioSiete(c: Career, sigue: boolean): void {
    for (const p of c.squad) {
        const b = c.files[p.id], q = b?.s7; if (!b || !q || (q.k === 'mio' && sigue)) continue;
        delete b.s7; if (p.sel === SIETE) { delete p.sel; p.inj = 0; }
        if (q.k === 'club') { if (p.age <= 26) p.sk.vel = Math.min(99, p.sk.vel + 2); c.news.push(`${nameOf(p)} terminó en el seven y vuelve al quince.`); }
    }
}
/** Lo que se decidió con el que lo pidió. */
export function alSiete(c: Career, p: Player, k: Destino): void {
    const b = c.files[p.id]; if (!b) return;
    b.s7 = { k, ...(FALTA[k] ? { t: c.day + FALTA[k]! } : {}) }; b.s7n = c.season; ponerSietes(c);
}
/** Uno por año, como mucho: a mitad de temporada en los Juegos y antes si es otra cosa. */
export function pideSiete(c: Career, propio: boolean): { id: string; pid: string } | null {
    if (!haySiete(c) || c.am || c.closed || c.cal[c.day]?.k !== 'liga') return null;
    const L = c.cal.filter((d) => d.k === 'liga').length, rng = createRng(hashSeed(`siete:${c.open?.seed ?? 0}:${c.season}`)), juegos = hayJuegos(c.season), s = rng.next(), k: Destino | null = juegos ? (s < 0.6 ? 'juegos' : null) : propio ? (s < 0.35 ? 'mio' : s < 0.55 ? 'circuito' : null) : s < 0.28 ? 'circuito' : s < 0.45 ? 'club' : null;
    if (!k || L < 8 || c.cal[c.day].n !== Math.round(L * (juegos ? 0.45 : rng.float(0.2, 0.4)))) return null;
    const land = c.real!.land, am = amateurs(c), top = new Set(LEVEL_TEAMS[c.gender].slice(0, 2).flat()), l = c.squad.filter((p) => !sieteBlock(c, p) && p.age >= 19 && p.age <= 29 && !p.leg && !p.esp && c.files[p.id].end > c.season - 1).filter((p) => {
        if (k === 'mio' || k === 'club') return true;
        const de = p.from ?? land; return top.has(de) && (am ? toWorld(ovr(p)) : ovr(p)) >= sevenLevel(c.gender, de, 60) - 18;
    }).sort((a, b) => corre(b) - corre(a) || a.id.localeCompare(b.id)).slice(0, 5);
    return l.length ? { id: `siete-${k}`, pid: rng.pick(l).id } : null;
}
/** Lo que deja una fecha del seven propio: entran entradas y patrocinadores, se van viajes y sueldos. */
export function caja(c: Career, local: boolean, gano: boolean): { entra: number; sale: number } {
    const u = purse(c); return { entra: Math.round(u * (0.34 + (local ? 0.14 : 0) + (gano ? 0.12 : 0) + c.fans * 0.0012)), sale: Math.round(u * 0.36) };
}
export const soundSiete = (b: { s7?: EnSiete; s7n?: number }): boolean => (b.s7 === undefined || (!!b.s7 && ['circuito', 'juegos', 'club', 'mio'].includes(b.s7.k) && (b.s7.t === undefined || Number.isFinite(b.s7.t)))) && (b.s7n === undefined || Number.isFinite(b.s7n));
