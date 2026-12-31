/*
 * Las mejoras de Mi Club: cada sobre trae una, además de los cinco jugadores. Suma un punto en una habilidad y el usuario
 * elige a quién. Es la única forma de que alguien crezca: acá nadie mejora ni envejece solo. No vencen. Puro.
 */
import { createRng, hashSeed } from '../../career/engine/random.ts';
import { clamp, ovr, SKILL_KEYS, type Player, type SkillKey } from '../data/model.ts';

/** Una mejora guardada: las habilidades entre las que se puede elegir, unidas con un guion. */
export type Mejora = string;
/** La que sirve para cualquier cosa. */
export const COMODIN: Mejora = SKILL_KEYS.join('-');
/** Cuántos puntos de valoración puede subir una carta por encima de como salió. */
export const SUBE_MAX = 4;
/** La que trae ese sobre. `centro`: el nivel del Centro de entrenamiento, que da para elegir entre más habilidades; en el último, cualquiera. */
export function sortear(seed: string, centro: number): Mejora {
    const rng = createRng(hashSeed(`mejora:${seed}`)), l = SKILL_KEYS.slice(), out: SkillKey[] = [], n = centro >= 5 ? l.length : clamp(centro, 1, l.length);
    while (out.length < n) out.push(l.splice(rng.int(0, l.length - 1), 1)[0]);
    return SKILL_KEYS.filter((k) => out.includes(k)).join('-');
}
export const opciones = (m: Mejora): SkillKey[] => SKILL_KEYS.filter((k) => m.split('-').includes(k));
/** Si es una mejora de las que hay: lo mira la copia de seguridad. */
export const suena = (m: unknown): m is Mejora => typeof m === 'string' && m.length > 0 && m.split('-').every((k) => (SKILL_KEYS as string[]).includes(k));
/** Cuántas de las guardadas sirven para esa habilidad. */
export const cuantas = (l: Mejora[] | undefined, k: SkillKey) => (l ?? []).filter((m) => opciones(m).includes(k)).length;
/** La que se gasta: la que menos elección da, así las otras quedan para otra cosa. -1 si no hay. */
export function cual(l: Mejora[] | undefined, k: SkillKey): number {
    let at = -1; (l ?? []).forEach((m, i) => { if (opciones(m).includes(k) && (at < 0 || opciones(m).length < opciones(l![at]).length)) at = i; });
    return at;
}
/** Saca `n` de las guardadas, primero las que menos elección dan. */
export function gastar(l: Mejora[], n: number): void { for (let i = 0; i < n && l.length; i++) { let at = 0; l.forEach((m, k) => { if (opciones(m).length < opciones(l[at]).length) at = k; }); l.splice(at, 1); } }
/** La carta como salió del sobre. */
export function sinMejoras(p: Player): Player {
    if (!p.mej) return p;
    const q: Player = { ...p, sk: { ...p.sk } }; for (const k of SKILL_KEYS) q.sk[k] -= p.mej[k] ?? 0; delete q.mej; return q;
}
/** Le pasa a una carta las mejoras de otra. Lo que no entra porque ya está en el tope se pierde. */
export function conMejoras(p: Player, mej: Player['mej'], top: number): Player {
    if (!mej) return p;
    const q: Player = { ...p, sk: { ...p.sk } }, got: NonNullable<Player['mej']> = {};
    for (const k of SKILL_KEYS) { const n = Math.min(mej[k] ?? 0, top - q.sk[k]); if (n > 0) { q.sk[k] += n; got[k] = n; } }
    if (Object.keys(got).length) q.mej = got;
    q.pot = Math.max(q.pot, ovr(q)); return q;
}
/** Por qué no se le puede poner un punto más ahí, o null. */
export function mejoraBlock(p: Player, k: SkillKey, l: Mejora[] | undefined, top: number): string | null {
    if (!cuantas(l, k)) return 'No tenés mejoras para eso';
    if (p.sk[k] >= top) return 'Está al máximo';
    return ovr({ ...p, sk: { ...p.sk, [k]: p.sk[k] + 1 } }) - ovr(sinMejoras(p)) > SUBE_MAX ? `Ya subió ${SUBE_MAX} puntos desde su carta` : null;
}
