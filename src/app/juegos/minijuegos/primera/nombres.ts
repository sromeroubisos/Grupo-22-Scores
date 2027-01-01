/* El complemento de nombres que está puesto: vive en este dispositivo, aparte de la partida. */
import type { Apodos } from '@/features/primera/data/apellidos';
import type { Nombres } from '@/features/primera/data/nombres';
import type { Sport } from '@/features/primera/data/model';

export interface Lista { nombre: string; /** La fecha de la publicación de donde salió. */ fecha?: string; /** Quién la subió. Vacío: se trajo de un archivo. */ autor: string; nombres: Nombres; /** Cómo se lee cada jugador. */ jugadores?: Apodos }
const key = (sport: Sport) => `g22-primera-nombres-${sport}`;
export function leerNombres(sport: Sport): Lista | null {
    try {
        const q = JSON.parse(localStorage.getItem(key(sport)) ?? 'null') as Lista | null; if (!q || typeof q.nombres !== 'object' || !q.nombres) return null;
        const nombres = Object.fromEntries(Object.entries(q.nombres).filter(([, v]) => Array.isArray(v) && typeof v[0] === 'string' && !!v[0] && typeof v[1] === 'string'));
        const jugadores = q.jugadores && typeof q.jugadores === 'object' ? Object.fromEntries(Object.entries(q.jugadores).filter(([, v]) => typeof v === 'string' && v.includes('/'))) : undefined;
        return { nombre: String(q.nombre ?? ''), autor: String(q.autor ?? ''), nombres, ...(typeof q.fecha === 'string' ? { fecha: q.fecha } : {}), ...(jugadores ? { jugadores } : {}) };
    } catch { return null; }
}
/** Falso si no entró en el dispositivo. */
export function guardarNombres(sport: Sport, q: Lista | null): boolean {
    try { if (q) localStorage.setItem(key(sport), JSON.stringify(q)); else localStorage.removeItem(key(sport)); return true; } catch { return false; }
}
