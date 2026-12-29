/*
 * La cara de cada jugador. Sale entera de un número que se le pone al crearlo, así que no cambia nunca:
 * es la misma en la cancha, en la ficha y en la presentación. Puro y determinista.
 */
import { createRng, hashSeed } from '../../career/engine/random.ts';
import { lum, type Look } from './model.ts';

export interface Face {
    /** De -1 a 1, sobre la cara base: ancho, largo, mandíbula, mentón, nariz, cejas, ojos y boca. */
    wide: number; long: number; jaw: number; chin: number; nose: number; brow: number; eyes: number; lips: number;
    /** 0 a 2, los peinados del modelo (en el varón: con flequillo, peinado para atrás y enrulado); 3, rapado; 4, pelado. */ hair: 0 | 1 | 2 | 3 | 4;
    /** 0 nada, 1 de unos días, 2 completa, 3 bigote, 4 chivita. */ beard: 0 | 1 | 2 | 3 | 4;
}
/** El número de la cara. A los guardados viejos les falta: sale de quién es. */
export const faceSeed = (p: { id: string; look: Look }) => p.look.f ?? hashSeed(`cara:${p.id}`);
/** El aspecto con el número puesto: lo que necesita el dibujo. */
export function lookOf(p: { id: string; look: Look }): Look {
    const f = faceSeed(p), dark = lum(p.look.skin) < 0.45 && lum(p.look.hair) > 0.2;
    return p.look.f === f && !dark ? p.look : { ...p.look, f, ...(dark ? { hair: '#1b1512' } : {}) };
}

/** Una cara lo más parecida posible a esta, con ese peinado y esa barba. Null si con ese pelo no se puede. */
export function caraCon(look: Look, female: boolean, quiere: Partial<Pick<Face, 'hair' | 'beard'>>): number | null {
    const de = faceOf(look, female), pide = { hair: de.hair, beard: de.beard, ...quiere }, RASGOS = ['wide', 'long', 'jaw', 'chin', 'nose', 'brow', 'eyes', 'lips'] as const;
    let mejor: number | null = null, min = Infinity;
    for (let i = 0; i < 2600; i++) { const f = hashSeed(`parecida:${i}`), c = faceOf({ ...look, f }, female); if (c.hair !== pide.hair || c.beard !== pide.beard) continue; const d = RASGOS.reduce((a, k) => a + (c[k] - de[k]) ** 2, 0); if (d < min) { min = d; mejor = f; } }
    return mejor;
}

const had = new Map<string, Face>();
export function faceOf(look: Look, female: boolean): Face {
    const key = `${look.f ?? 0}${look.hair}${look.skin}${female ? 'f' : 'm'}`, was = had.get(key); if (was) return was;
    const r = createRng(hashSeed(`rasgos:${look.f ?? 0}`)), n = () => r.normal(0, 0.5, -1, 1);
    const light = lum(look.hair) > 0.3, tan = lum(look.skin);
    const f: Face = {
        wide: n(), long: n(), jaw: n(), chin: n(), nose: n(), brow: n(), eyes: n(), lips: n(),
        hair: r.weighted([0, 1, 2, 3, 4] as const, (h) => (female ? [2, 1, 9, 0, 0] : [5, 3, light ? 0 : tan < 0.45 ? 6 : 1.5, 3, 0.5])[h]),
        beard: r.weighted([0, 1, 2, 3, 4] as const, (b) => (female ? [1, 0, 0, 0, 0] : [6, 4, 3, 0.6, 0.8])[b]),
    };
    // El 1 de las mujeres les tapa media cara: el recogido.
    if (female && f.hair === 1) f.hair = 2;
    if (had.size > 3000) had.clear();
    had.set(key, f); return f;
}
