/* Los grupos de amigos, del lado del navegador: qué se manda y qué quedó por mandar. */
import { puntosRival, type Resultado } from '@/features/primera/daily/grupos';
import type { Sport } from '@/features/primera/data/model';
import { tr } from './idioma/tr';

export interface Miembro { nick: string; me: boolean; /** Los de la semana que se mira, si jugó. */ pts: number | null; dif: number | null; total: number; semanas: number }
export interface Grupo { id: string; code: string; name: string; gente: Miembro[] }
export interface Mios { apodo: string | null; grupos: Grupo[] }
const KEY = 'g22-primera-grupos', API = '/api/juegos/grupos';

type Cola = Partial<Record<Sport, Resultado & { /** Todavía no llegó. */ sin?: boolean }>>;
function cola(): Cola { try { const q = JSON.parse(localStorage.getItem(KEY) ?? '{}'); return q && typeof q === 'object' && !Array.isArray(q) ? q : {}; } catch { return {}; } }
function guardar(q: Cola) { try { localStorage.setItem(KEY, JSON.stringify(q)); } catch { /* vale por esta visita */ } }
/** Anota el partido si es el mejor de la semana. Devuelve los puntos que dejó. */
export function anotarRival(r: Resultado): number {
    const q = cola(), was = q[r.sport], pts = puntosRival(r);
    if (!was || was.week !== r.week || pts > puntosRival(was)) { q[r.sport] = { ...r, sin: true }; guardar(q); }
    return pts;
}
const post = (body: object) => fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
/** Manda lo que falta. Sin señal, sin cuenta o sin apodo queda para la próxima. */
export async function mandarRival(sport: Sport): Promise<void> {
    const r = cola()[sport]; if (!r?.sin) return;
    try {
        const { sin: _, ...body } = r, x = await post({ accion: 'anotar', ...body }); if (!x.ok && x.status !== 400 && x.status !== 409) return;
        const q = cola(); if (q[sport]?.week === r.week && puntosRival(q[sport]!) === puntosRival(r)) { delete q[sport]!.sin; guardar(q); }
    } catch { /* sin señal */ }
}
/** Mis grupos con sus tablas. `sesion`: hace falta entrar. */
export async function misGrupos(sport: Sport, week: number): Promise<Mios | 'sesion' | null> {
    try { const r = await fetch(`${API}?deporte=${sport}&semana=${week}`, { cache: 'no-store' }); return r.ok ? await r.json() as Mios : r.status === 401 ? 'sesion' : null; } catch { return null; }
}
/** Arma, entra o sale. Devuelve el error para mostrar, o null si quedó. */
export async function mover(body: { accion: 'crear'; deporte: Sport; nombre: string } | { accion: 'entrar'; deporte: Sport; codigo: string } | { accion: 'salir'; grupo: string }): Promise<string | null> {
    try { const r = await post(body); return r.ok ? null : ((await r.json().catch(() => null)) as { error?: string } | null)?.error ?? 'No se pudo. Probá de nuevo.'; } catch { return 'Estás sin conexión.'; }
}
/** Lo manda por donde la persona elija; si el dispositivo no puede, lo copia. */
export async function invitar(sport: Sport, g: Grupo): Promise<'enviado' | 'copiado' | 'cancelado' | 'no'> {
    const url = `${window.location.origin}/juegos/minijuegos/primera-${sport}`, juego = sport === 'rugby' ? 'Primera Rugby' : 'Primera Hockey', text = tr(`Sumate a mi grupo de ${juego} con el código ${g.code}. Está en Mi Club, en el Rival de la semana.`);
    if (typeof navigator.share === 'function') try { await navigator.share({ text, url }); return 'enviado'; } catch (e) { if ((e as Error).name === 'AbortError') return 'cancelado'; }
    try { await navigator.clipboard.writeText(`${text} ${url}`); return 'copiado'; } catch { return 'no'; }
}
