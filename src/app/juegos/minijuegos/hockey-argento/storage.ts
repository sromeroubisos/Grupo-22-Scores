import { isRunState, type RunState } from './season.ts';

export const KEY = 'g22-hockey-argento';
export const SLOTS = 4;

export interface Saved {
    runs: (RunState | null)[];
    /** Había partidas de una versión anterior que ya no se pueden abrir. */
    outdated: boolean;
}

export function loadSaved(): Saved {
    const empty: Saved = { runs: Array(SLOTS).fill(null), outdated: false };
    let raw: string | null = null;
    try {
        raw = localStorage.getItem(KEY);
    } catch {
        // Sin acceso a localStorage: se juega sin guardar.
    }
    if (!raw) return empty;
    try {
        const list = (JSON.parse(raw) as { runs?: unknown[] }).runs;
        if (!Array.isArray(list)) return { ...empty, outdated: true };
        const runs = Array.from({ length: SLOTS }, (_, i) => (isRunState(list[i]) ? (list[i] as RunState) : null));
        return { runs, outdated: runs.some((r, i) => !r && !!list[i]) };
    } catch {
        // Un guardado cortado no se puede abrir: se avisa, no se calla.
        return { ...empty, outdated: true };
    }
}

/** Devuelve si quedó guardado: cuando no, el juego lo avisa en vez de callarlo. */
export function saveRuns(runs: (RunState | null)[]): boolean {
    try {
        localStorage.setItem(KEY, JSON.stringify({ runs }));
        return true;
    } catch {
        // Sin acceso a localStorage (modo privado, cuota): la partida sigue en memoria.
        return false;
    }
}
