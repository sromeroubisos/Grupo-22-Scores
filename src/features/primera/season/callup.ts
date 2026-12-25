/*
 * La convocatoria de una selección, en rugby. Antes de cada torneo se elige una lista: 33 para el Mundial y 30 para el
 * resto. De ahí salen los 23 de cada partido. Empezado el torneo la lista queda cerrada: solo se reemplaza a un
 * lesionado, y el que se va no vuelve. Si nadie la toca, la arma el cuerpo técnico.
 * Todo se saca del año y de lo guardado en la copa: si alguien ya no está, entra el que sigue. Puro.
 */
import { createRng, hashSeed } from '../../career/engine/random.ts';
import { nameOf, ovr, ovrAt, POSITIONS, RUGBY_SLOTS, squadIn, type Club, type Player, type Pos } from '../data/model.ts';

export interface Call {
    /** Los convocados, en el orden del equipo: titulares, banco y los que quedan afuera de los 23. */
    list: string[];
    /** Partidos que le quedan afuera a cada uno. */ out: Record<string, { n: number; ban?: true }>;
    /** Los que dejaron el torneo por lesión. */ gone: string[];
    /** La lista ya se revisó para este torneo. */ seen: boolean;
    /** Lo que dejó el último partido. */ news: string[];
}
export const NEW_CALL = (): Call => ({ list: [], out: {}, gone: [], seen: false, news: [] });
export const MATCH_DAY = 23;
export const callSize = (comp: string) => (comp.endsWith('mundial') ? 33 : 30);
/** Lo mínimo por puesto para armar los 23 sin poner a nadie donde no juega. */
export const MIN: Partial<Record<Pos, number>> = { PI: 4, HO: 2, SL: 3, TL: 4, MS: 2, AP: 2, CE: 3, WI: 2, FB: 1 };

export const poolOf = (club: Club, level: number, year: number): Player[] => squadIn('rugby', club, level, 'xv', year, true);
/** Completa o recorta una lista: respeta el orden y agrega a los que siguen en la consideración. */
export function fit(pool: Player[], list: string[], size: number, gone: string[] = []): Player[] {
    const by = new Map(pool.map((p) => [p.id, p])), out: Player[] = [];
    for (const id of list.length ? list : pool.map((p) => p.id)) { const p = by.get(id); if (p && !gone.includes(id) && !out.includes(p) && out.length < size) out.push(p); }
    const rest = pool.filter((p) => !out.includes(p) && !gone.includes(p.id)), many = (pos: Pos) => out.filter((p) => p.pos === pos).length;
    for (const pos of POSITIONS.rugby) while (many(pos) < (MIN[pos] ?? 0)) {
        const k = rest.findIndex((p) => p.pos === pos);
        if (k < 0) break;
        // Con la lista llena sale el último de un puesto donde sobra.
        if (out.length >= size) { let j = out.length - 1; while (j >= 0 && many(out[j].pos) <= (MIN[out[j].pos] ?? 0)) j--; if (j < 0) break; out.splice(j, 1); }
        out.push(rest.splice(k, 1)[0]);
    }
    while (out.length < size && rest.length) out.push(rest.shift()!);
    return out;
}
/** La mejor lista: por puesto, los de más valoración, con el reparto que usa el cuerpo técnico. */
export function bestCall(pool: Player[], size: number, gone: string[] = []): string[] {
    const quota = fit(pool, [], size, gone), out: Player[] = [];
    for (const pos of POSITIONS.rugby) out.push(...pool.filter((p) => p.pos === pos && !gone.includes(p.id)).sort((a, b) => ovr(b) - ovr(a) || a.id.localeCompare(b.id)).slice(0, quota.filter((p) => p.pos === pos).length));
    return lineUp(out).map((p) => p.id);
}
/** Qué le falta a una lista para poder presentarla. Null: está bien. */
export function callBlock(l: Player[], size: number): string | null {
    const names: Partial<Record<Pos, string>> = { PI: 'pilares', HO: 'hookers', SL: 'segundas líneas', TL: 'terceras líneas', MS: 'medio scrums', AP: 'aperturas', CE: 'centros', WI: 'wings', FB: 'fullbacks' };
    if (l.length !== size) return l.length < size ? `Te falta${size - l.length > 1 ? 'n' : ''} ${size - l.length}` : `Te sobra${l.length - size > 1 ? 'n' : ''} ${l.length - size}`;
    for (const pos of POSITIONS.rugby) { const n = l.filter((p) => p.pos === pos).length, q = MIN[pos] ?? 0; if (n < q) return `Hacen falta ${q} ${names[pos]} y llevás ${n}`; }
    return null;
}
const BENCH: Pos[] = ['PI', 'HO', 'PI', 'SL', 'TL', 'MS', 'AP', 'CE'];
/** Titulares y banco con los mejores disponibles; el resto, atrás. */
export function lineUp(l: Player[]): Player[] {
    const pool = l.filter((p) => !p.inj), out: Player[] = [];
    for (const pos of [...RUGBY_SLOTS.map((s) => s.pos), ...BENCH]) {
        if (!pool.length) break;
        // Primero los del puesto: un tercera línea con más valoración no es un pilar.
        const val = (p: Player) => ovrAt(p, pos) + (p.pos === pos ? 100 : 0);
        let k = 0; pool.forEach((p, i) => { if (val(p) > val(pool[k])) k = i; });
        out.push(pool.splice(k, 1)[0]);
    }
    return [...out, ...pool, ...l.filter((p) => p.inj)];
}
/** El plantel de hoy, en el orden guardado. El que no puede jugar le deja el lugar al mejor de su puesto, y lo recupera al volver. */
export function calledUp(call: Call, pool: Player[], size: number): Player[] {
    const l = fit(pool, call.list, size, call.gone).map((p) => { const o = call.out[p.id]; return o ? { ...p, inj: o.n, ...(o.ban ? { ban: true } : {}) } : p; });
    // Si falta alguno de los 23 (se retiró o dejó el torneo), los lugares se corrieron: se arma de nuevo.
    if (call.list.slice(0, MATCH_DAY).some((id, i) => l[i]?.id !== id)) return lineUp(l);
    for (let i = 0; i < Math.min(MATCH_DAY, l.length); i++) if (l[i].inj) {
        const pos = i < 15 ? RUGBY_SLOTS[i].pos : BENCH[i - 15]; let k = -1;
        for (let j = Math.max(15, i + 1); j < l.length; j++) if (!l[j].inj && (k < 0 || ovrAt(l[j], pos) > ovrAt(l[k], pos))) k = j;
        if (k > 0) [l[i], l[k]] = [l[k], l[i]];
    }
    return l;
}
/** Lo que deja un partido: los que estaban afuera están más cerca de volver, y se suman los nuevos. Sin `hurt`, el partido fue simulado y la suerte decide. */
export function afterGame(call: Call, squad: Player[], seed: string, hurt?: { injured: string[]; bans: Record<string, number> }): Call {
    const rng = createRng(hashSeed(`convocados:${seed}`)), out: Call['out'] = {}, news: string[] = [], day = squad.slice(0, MATCH_DAY);
    for (const id of Object.keys(call.out).sort()) if (call.out[id].n > 1) out[id] = { ...call.out[id], n: call.out[id].n - 1 };
    const many = (n: number) => `${n} ${n === 1 ? 'partido' : 'partidos'}`;
    const injured = hurt ? hurt.injured : rng.chance(0.25) ? [rng.pick(day.slice(0, 15)).id] : [];
    for (const p of day) {
        const ban = hurt?.bans[p.id] ?? 0;
        if (injured.includes(p.id)) { const n = rng.int(1, 4); out[p.id] = { n }; news.push(`${nameOf(p)} se lesionó: ${many(n)} afuera.`); }
        if (ban > (out[p.id]?.n ?? 0)) { out[p.id] = { n: ban, ban: true }; news.push(`${nameOf(p)} vio la roja: ${many(ban)} de suspensión.`); }
    }
    // Se guarda el orden elegido, no el del partido: el que faltó recupera su lugar cuando vuelve.
    const same = call.list.length === squad.length && squad.every((p) => call.list.includes(p.id));
    return { ...call, list: same ? call.list : squad.map((p) => p.id), out, news };
}
/** La lista con `into` por `out`, un lesionado: el que entró por él se queda con su puesto y el nuevo va donde estaba ese. Los demás no se mueven. */
export function switched(call: Call, squad: Player[], out: string, into: string): string[] {
    const l = call.list.slice(), i = l.indexOf(out), sub = squad[i]?.id, k = l.indexOf(sub);
    if (l.length !== squad.length || i < 0 || k < 0) return squad.map((q) => (q.id === out ? into : q.id));
    l[i] = sub; l[k] = into; return l;
}
