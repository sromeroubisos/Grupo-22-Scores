/* Quién juega: nombre, club favorito y si ya hizo el partido tutorial. Es del dispositivo; el nombre vale para los dos juegos. */
import type { Sport } from '@/features/primera/data/model';


export interface Perfil { nombre: string; /** La cuenta a la que quedó reservado el nombre. Sin esto, otro todavía lo puede tomar. */ de?: string; club: Partial<Record<Sport, string>>; /** `partido`: le falta jugarlo. */ debut: Partial<Record<Sport, 'partido' | 'listo'>> }
const KEY = 'g22-primera-perfil', modos = (sport: Sport) => `g22-primera-modos-${sport}`;
const VACIO: Perfil = { nombre: '', club: {}, debut: {} };

export function leerPerfil(): Perfil {
    try {
        const p = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Perfil>;
        return { nombre: typeof p.nombre === 'string' ? p.nombre : '', ...(typeof p.de === 'string' ? { de: p.de } : {}), club: p.club && typeof p.club === 'object' ? p.club : {}, debut: p.debut && typeof p.debut === 'object' ? p.debut : {} };
    } catch { return VACIO; }
}
export function guardarPerfil(p: Perfil) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* sin acceso: vale hasta cerrar */ } }

/** Los modos que ya no quiere que le expliquen. */
export function modosCallados(sport: Sport): string[] { try { const l = JSON.parse(localStorage.getItem(modos(sport)) ?? '[]'); return Array.isArray(l) ? l : []; } catch { return []; } }
export function callarModo(sport: Sport, id: string) { try { localStorage.setItem(modos(sport), JSON.stringify([...new Set([...modosCallados(sport), id])])); } catch { /* se vuelve a mostrar */ } }
