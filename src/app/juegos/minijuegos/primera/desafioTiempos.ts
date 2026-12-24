/* Los mejores intentos del desafío en este navegador, y su envío a la tabla mundial. */
import type { Intento } from '@/features/primera/daily/desafio';

export interface Fila { pos: number; nick: string; points: number; ms: number; days: number; me: boolean; /** La diferencia final. Solo en la tabla de un día. */ margin?: number | null }
export interface Tabla { hoy: Fila[]; total: Fila[]; apodo: string | null }
/** `sin` marca los que todavía no llegaron a la tabla mundial. */
export interface Mejor extends Intento { pts: number; sin?: boolean }
export type Tiempos = Record<string, Mejor>;
const KEY = 'g22-primera-desafio', API = '/api/juegos/desafio';

export function tiempos(): Tiempos {
    try { const t = JSON.parse(localStorage.getItem(KEY) ?? '{}'); return t && typeof t === 'object' && !Array.isArray(t) ? Object.fromEntries(Object.entries(t as Tiempos).filter(([, q]) => typeof q?.pts === 'number')) : {}; } catch { return {}; }
}
function guardar(t: Tiempos) { try { localStorage.setItem(KEY, JSON.stringify(t)); } catch { /* Sin acceso o sin lugar: el tiempo vale para esta visita. */ } }
/** Anota un intento si mejora el que había. `cuenta`: se jugó en su día. */
export function anotar(dia: string, r: Intento, pts: number, cuenta: boolean): Tiempos {
    const t = tiempos(), was = t[dia];
    if (!was || pts > was.pts || (pts === was.pts && r.ms < was.ms)) { t[dia] = { ...r, pts, ...(cuenta ? { sin: true } : {}) }; guardar(t); }
    return t;
}
export async function leer(dia: string): Promise<Tabla | null> {
    try { const r = await fetch(`${API}?dia=${dia}`, { cache: 'no-store' }); return r.ok ? await r.json() as Tabla : null; } catch { return null; }
}
const post = (body: object) => fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
/** Si alguien más ya usa ese nombre, y el que tiene esta cuenta. Null sin señal o sin servicio. */
export async function consultar(nombre: string): Promise<{ libre: boolean; apodo: string | null } | null> {
    try { const r = await fetch(`${API}?nombre=${encodeURIComponent(nombre)}`, { cache: 'no-store' }); return r.ok ? await r.json() as { libre: boolean; apodo: string | null } : null; } catch { return null; }
}
/** Reserva el nombre para la cuenta. `tomado`: es de otro. `despues`: no hubo señal o servicio. */
export async function reservar(nombre: string): Promise<'ok' | 'tomado' | 'despues'> {
    try { const r = await post({ apodo: nombre }); return r.ok ? 'ok' : r.status === 409 ? 'tomado' : 'despues'; } catch { return 'despues'; }
}
/** Devuelve el error para mostrar, o null si quedó. */
export async function ponerApodo(apodo: string): Promise<string | null> {
    try { const r = await post({ apodo }); return r.ok ? null : ((await r.json().catch(() => null)) as { error?: string } | null)?.error ?? 'No se pudo guardar el nombre.'; } catch { return 'Estás sin conexión.'; }
}
/** Manda lo que falta. Lo que se jugó sin señal entra si su día sigue abierto. */
export async function mandar(): Promise<void> {
    for (const [dia, q] of Object.entries(tiempos())) {
        if (!q.sin) continue;
        try {
            const r = await post({ dia, dif: q.dif, ms: q.ms, arriba: q.arriba });
            if (!r.ok && r.status !== 409 && r.status !== 400) return; // sin sesión, sin apodo o sin servicio: queda para después
            const t = tiempos(); if (t[dia]?.ms === q.ms && t[dia].pts === q.pts) { delete t[dia].sin; guardar(t); }
        } catch { return; }
    }
}
