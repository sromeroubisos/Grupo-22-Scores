'use client';

/*
 * Qué estaba pasando cuando el juego se cerró solo. Mientras está abierto deja una marca en este dispositivo y la renueva
 * cada tanto; si se sale bien, la marca queda cerrada. Al volver, una marca abierta es un cierre. No sale del teléfono.
 */
const VIVO = 'g22-primera-vivo', CORTES = 'g22-primera-cortes', MAX = 8, CADA = 5000;

export interface Marca {
    /** Cuándo se abrió y cuándo se renovó por última vez. */ abrio: number; hora: number; /** En qué pantalla. */ donde: string; deporte: string;
    /** Del partido: el minuto, la calidad y los cuadros por segundo. */ partido?: { min: number; calidad: string; fps: number };
    /** En qué paso estaba, si no era jugando ni mirando un menú. */ fase?: string; /** Estaba tapado por otra aplicación. */ oculto?: 1; /** Cuántas veces se perdió el dibujo en 3D. */ cortes3d?: number; /** El último error. */ error?: string; /** Memoria usada, en MB, si el navegador la dice. */ mb?: number;
    /** Cómo se fue: la página avisó que se cerraba, o la recargó el propio sitio por una versión nueva. */ salio?: 'bien' | 'version';
}
let marca: Marca | null = null;
const escribe = () => { if (marca) try { localStorage.setItem(VIVO, JSON.stringify(marca)); } catch { /* sin lugar: el juego sigue igual */ } };
const lee = <T,>(k: string): T | null => { try { return JSON.parse(localStorage.getItem(k) ?? 'null') as T | null; } catch { return null; } };
export const cortes = (): Marca[] => { const l = lee<Marca[]>(CORTES); return Array.isArray(l) ? l.filter((q) => q && typeof q.hora === 'number' && typeof q.donde === 'string') : []; };
export const olvidar = () => { try { localStorage.removeItem(CORTES); } catch { /* nada que borrar */ } };
/** Cambia lo que se sabe del momento. */
export function anotar(q: Partial<Marca>) {
    if (!marca) return; marca = { ...marca, ...q, hora: Date.now() };
    const m = (performance as { memory?: { usedJSHeapSize: number } }).memory; if (m) marca.mb = Math.round(m.usedJSHeapSize / 1048576);
    escribe();
}
export const perdio3d = () => anotar({ cortes3d: (marca?.cortes3d ?? 0) + 1 });
/** Empieza a mirar. Devuelve cómo dejar de hacerlo. */
export function vigilar(donde: string, deporte: string): () => void {
    const was = lee<Marca>(VIVO), abierta = !!was && typeof was.hora === 'number' && !was.salio;
    // Escondido un rato largo, el teléfono lo cierra para liberar memoria: eso no es una falla.
    if (was && ((abierta && !was.oculto) || was.salio === 'version')) try { localStorage.setItem(CORTES, JSON.stringify([was, ...cortes()].slice(0, MAX))); } catch { /* sin lugar */ }
    marca = { abrio: Date.now(), hora: Date.now(), donde, deporte }; escribe();
    const late = () => { if (!document.hidden) anotar({}); }, ve = () => { if (!marca) return; if (document.hidden) anotar({ oculto: 1 }); else { delete marca.oculto; anotar({}); } };
    const sale = () => { const v = (() => { try { return Date.now() - Number(sessionStorage.getItem('g22-chunk-recovery-attempted-at') ?? 0) < 15000; } catch { return false; } })(); anotar({ salio: v ? 'version' : 'bien' }); };
    const vuelve = () => { if (marca) { delete marca.salio; delete marca.oculto; anotar({}); } };
    const mal = (e: ErrorEvent | PromiseRejectionEvent) => { const t = 'reason' in e ? e.reason : e.error ?? e.message; anotar({ error: String(t instanceof Error ? `${t.name}: ${t.message}` : t).slice(0, 160) }); };
    const id = setInterval(late, CADA);
    document.addEventListener('visibilitychange', ve); addEventListener('pagehide', sale); addEventListener('pageshow', vuelve); addEventListener('error', mal); addEventListener('unhandledrejection', mal);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', ve); removeEventListener('pagehide', sale); removeEventListener('pageshow', vuelve); removeEventListener('error', mal); removeEventListener('unhandledrejection', mal); anotar({ salio: 'bien' }); marca = null; };
}
