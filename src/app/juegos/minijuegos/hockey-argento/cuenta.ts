/*
 * Las partidas en la cuenta, para seguirlas en otro dispositivo.
 *
 * El navegador sigue siendo el guardado principal. Esto copia cada ranura a la cuenta (/api/juegos/saves) unos
 * segundos después de cambiar, y al abrir el juego, al volver a él o al recuperar la señal junta las dos partes.
 *
 * Por ranura se anota cuándo cambió acá (`stamps`) y qué versión de la cuenta ya se tiene (`synced`): con eso se
 * sabe cuál de los dos lados cambió. Dos carreras distintas en la misma ranura no se pisan nunca: la de acá se
 * muda a una libre y, si no hay, queda sin copiar hasta que se borre una.
 */
import { isRunState, type RunState } from './season.ts';
import { SLOTS } from './storage.ts';

const GAME = 'hockey-argento';
const API = '/api/juegos/saves';
export const META_KEY = 'g22-hockey-argento-cuenta';
const FLUSH_MS = 4000;
const RETRY_MS = 30_000;

export type CuentaStatus = 'off' | 'syncing' | 'saved' | 'error';
type Runs = (RunState | null)[];
export interface Meta {
    /** De quién son las marcas de `synced`. */
    owner: string | null;
    stamps: number[];
    synced: number[];
}
/** Una ranura de la cuenta. Sin `run`: es de una versión que este juego no sabe abrir, y no se toca. */
export interface Row {
    slot: number;
    savedAt: number;
    run: RunState | null;
}
export interface Merged {
    runs: Runs;
    meta: Meta;
    /** Ranuras para subir (o borrar) en la cuenta. */
    push: number[];
    /** Ranuras que no se pueden copiar sin pisar algo. */
    blocked: number[];
}

const zeros = (): number[] => Array(SLOTS).fill(0);

/** Junta lo de acá con lo de la cuenta. `busy` es la ranura que se está jugando: no se toca. */
export function merge(local: Runs, before: Meta, rows: Row[], user: string, busy: number | null, now: number): Merged {
    const runs = [...local];
    const meta: Meta = { owner: user, stamps: [...before.stamps], synced: [...before.synced] };
    const push: number[] = [];
    const blocked: number[] = [];
    if (before.owner !== user) {
        // Entró otra persona: lo que ya está a salvo en la cuenta anterior no se mezcla con la suya.
        for (let i = 0; i < SLOTS; i++) {
            if (before.owner && i !== busy && meta.synced[i] && meta.synced[i] === meta.stamps[i]) {
                runs[i] = null;
                meta.stamps[i] = 0;
            }
            meta.synced[i] = 0;
        }
    }
    const rowAt = (i: number) => rows.find((r) => r.slot === i);
    const take = (i: number, row: Row | undefined) => {
        runs[i] = row?.run ?? null;
        meta.stamps[i] = meta.synced[i] = row?.savedAt ?? 0;
    };
    const homeless: number[] = [];
    for (let i = 0; i < SLOTS; i++) {
        const row = rowAt(i);
        const mine = runs[i];
        const here = meta.synced[i] ? meta.stamps[i] !== meta.synced[i] : !!mine;
        const there = (row?.savedAt ?? 0) !== meta.synced[i];
        if (row && !row.run) {
            blocked.push(i);
        } else if (i === busy) {
            // Se resuelve al terminar de jugar. Si en la cuenta hay otra carrera, mientras tanto no se sube.
            if (row && there && row.run?.seed !== mine?.seed) blocked.push(i);
            else if (here && !there) push.push(i);
        } else if (!there) {
            if (here) push.push(i);
        } else if (!here || !mine) take(i, row);
        else if (!row) push.push(i);
        else if (row.run?.seed === mine.seed) {
            if (row.savedAt > meta.stamps[i]) take(i, row);
            else push.push(i);
        } else homeless.push(i);
    }
    for (const i of homeless) {
        const free = runs.findIndex((r, k) => !r && !rowAt(k) && k !== busy);
        if (free < 0) {
            blocked.push(i);
            continue;
        }
        runs[free] = runs[i];
        meta.stamps[free] = meta.stamps[i] || now;
        meta.synced[free] = 0;
        if (!push.includes(free)) push.push(free);
        take(i, rowAt(i));
    }
    return { runs, meta, push, blocked };
}

/* ---------------- compresión ---------------- */

export async function pack(text: string): Promise<string> {
    const buf = new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
    let bin = '';
    for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return btoa(bin);
}

async function unpack(data: string): Promise<RunState | null> {
    try {
        const buf = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
        const v: unknown = JSON.parse(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
        return isRunState(v) ? v : null;
    } catch {
        return null;
    }
}

/* ---------------- sincronizador ---------------- */

export class Cuenta {
    private runs: Runs = Array(SLOTS).fill(null);
    private memory: Meta = { owner: null, stamps: zeros(), synced: zeros() };
    private user: string | null = null;
    private pending = new Set<number>();
    private blocked: number[] = [];
    private timer: ReturnType<typeof setTimeout> | null = null;
    private working = false;
    /** La ranura que se está jugando. */
    busy: number | null = null;
    private onStatus: (s: CuentaStatus, blocked: number[]) => void;
    private onRuns: (runs: Runs) => void;

    constructor(onStatus: (s: CuentaStatus, blocked: number[]) => void, onRuns: (runs: Runs) => void) {
        this.onStatus = onStatus;
        this.onRuns = onRuns;
    }

    private get meta(): Meta {
        try {
            const m = JSON.parse(localStorage.getItem(META_KEY) ?? 'null') as Meta | null;
            const nums = (v: unknown) => Array.from({ length: SLOTS }, (_, i) => (Array.isArray(v) && typeof v[i] === 'number' ? v[i] as number : 0));
            if (m) this.memory = { owner: typeof m.owner === 'string' ? m.owner : null, stamps: nums(m.stamps), synced: nums(m.synced) };
        } catch {
            // Sin localStorage: las marcas quedan en memoria.
        }
        return { owner: this.memory.owner, stamps: [...this.memory.stamps], synced: [...this.memory.synced] };
    }

    private set meta(m: Meta) {
        this.memory = m;
        try {
            localStorage.setItem(META_KEY, JSON.stringify(m));
        } catch {
            // Sin localStorage: las marcas quedan en memoria.
        }
    }

    private status(s: CuentaStatus) {
        this.onStatus(s, this.blocked);
    }

    /** Lo que hay en el navegador, sin marcarlo como un cambio: al abrir, o si guardó otra pestaña. */
    seen(runs: Runs) {
        this.runs = runs;
    }

    /** El juego guardó una ranura. */
    changed(slot: number, runs: Runs) {
        this.runs = runs;
        const m = this.meta;
        m.stamps[slot] = Math.max(Date.now(), m.stamps[slot] + 1);
        this.meta = m;
        if (!this.user) return;
        if (!this.blocked.includes(slot)) this.pending.add(slot);
        // Con una ranura trabada puede haberse hecho lugar: se vuelve a juntar todo.
        this.later(FLUSH_MS, this.blocked.length > 0);
    }

    private later(ms: number, all = false) {
        if (this.timer) clearTimeout(this.timer);
        this.timer = setTimeout(() => void (all ? this.sync() : this.flush()), ms);
    }

    /** Con sesión se conecta; sin sesión deja de subir. */
    async open(user: string | null) {
        this.user = user && typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined' ? user : null;
        if (this.timer) clearTimeout(this.timer);
        this.pending.clear();
        this.blocked = [];
        if (this.user && this.working) this.later(500, true);
        else if (this.user) await this.sync();
        else this.status('off');
    }

    /** Trae lo de la cuenta, lo junta con lo de acá y sube lo que falte. */
    async sync() {
        const user = this.user;
        if (!user || this.working) return;
        this.working = true;
        this.status('syncing');
        try {
            const res = await fetch(`${API}?game=${GAME}`, { credentials: 'same-origin', cache: 'no-store' });
            if (res.status === 401) return this.stop();
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const slots = ((await res.json()) as { slots?: { slot: number; data: string; savedAt: number }[] }).slots ?? [];
            const rows = await Promise.all(slots.filter((s) => s.slot < SLOTS).map(async (s) => ({ slot: s.slot, savedAt: s.savedAt, run: await unpack(s.data) })));
            if (this.user !== user) return;
            const m = merge(this.runs, this.meta, rows, user, this.busy, Date.now());
            this.meta = m.meta;
            this.blocked = m.blocked;
            this.pending = new Set(m.push);
            if (m.runs.some((r, i) => r !== this.runs[i])) {
                this.runs = m.runs;
                this.onRuns(m.runs);
            }
        } catch {
            this.fail(true);
            return;
        } finally {
            this.working = false;
        }
        await this.flush();
    }

    private stop() {
        this.user = null;
        this.status('off');
    }

    private fail(all: boolean) {
        this.status('error');
        this.later(RETRY_MS, all);
    }

    /** Sube lo pendiente. `closing`: la pestaña se está yendo. */
    async flush(closing = false) {
        const user = this.user;
        if (!user || this.working) return;
        this.working = true;
        if (this.timer) clearTimeout(this.timer);
        try {
            if (this.pending.size) this.status('syncing');
            for (const slot of [...this.pending]) {
                this.pending.delete(slot);
                try {
                    const run = this.runs[slot];
                    const stamp = this.meta.stamps[slot] || Date.now();
                    const res = run
                        ? await fetch(API, {
                            method: 'PUT', credentials: 'same-origin', keepalive: closing, headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ game: GAME, slot, data: await pack(JSON.stringify(run)), savedAt: stamp }),
                        })
                        : await fetch(`${API}?game=${GAME}&slot=${slot}`, { method: 'DELETE', credentials: 'same-origin', keepalive: closing });
                    if (res.status === 401) return this.stop();
                    if (!res.ok) throw new Error(`HTTP ${res.status}`);
                    // La hora que vale es la que anotó la cuenta: corrige un reloj adelantado.
                    const saved = run ? ((await res.json()) as { savedAt?: number }).savedAt ?? stamp : 0;
                    const m = this.meta;
                    if (m.owner !== user) return;
                    m.synced[slot] = saved;
                    if (this.runs[slot] === run) m.stamps[slot] = saved;
                    this.meta = m;
                } catch (e) {
                    this.pending.add(slot);
                    throw e;
                }
            }
            this.status('saved');
        } catch {
            this.fail(false);
            return;
        } finally {
            this.working = false;
        }
        // Lo que se guardó mientras se subía.
        if (this.pending.size) this.later(FLUSH_MS);
    }

    close() {
        void this.flush(true);
        if (this.timer) clearTimeout(this.timer);
    }
}
