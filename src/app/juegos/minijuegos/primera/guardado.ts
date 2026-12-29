'use client';

/*
 * El partido que se está jugando, en este dispositivo. Si el teléfono cierra la página, o se recarga, al volver se sigue
 * desde ahí. Va en IndexedDB y no con las partidas: se escribe cada pocos segundos y no puede trabar el juego.
 */
import { useEffect, useRef } from 'react';
import type { Kit } from '@/features/primera/data/model';
import type { Copia } from '@/features/primera/match/guarda';

/** `clave`: de qué fecha es. Sin `copia`, se cortó antes de que arrancara: se juega desde el principio. */
export interface Guardado { clave: string; modo: 'juega' | 'dirige'; kits?: [Kit, Kit]; copia?: Copia; /** Ya se había simulado lo que faltaba. */ cut?: boolean }
/** Dónde se guarda y qué se guarda: uno por modo, el último. */
export interface Lugar { modo: string; clave: string; como: Guardado['modo'] }

const abrir = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('g22-primera-partido', 1); r.onupgradeneeded = () => r.result.createObjectStore('partido'); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error ?? new Error('partido')); });
async function con<T>(mode: IDBTransactionMode, f: (o: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
    const db = await abrir();
    try { return await new Promise<T>((ok, no) => { const t = db.transaction('partido', mode), r = f(t.objectStore('partido')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error ?? new Error('partido')); }); } finally { db.close(); }
}
// En fila: borrar nunca le gana a un guardado que ya había salido.
let cola: Promise<unknown> = Promise.resolve();
const enFila = <T,>(f: () => Promise<T>): Promise<T | undefined> => { const p = cola.then(f).catch(() => undefined); cola = p; return p; };
export const guardar = (l: Lugar, q: Omit<Guardado, 'clave' | 'modo'>) => enFila(() => con('readwrite', (o) => o.put({ ...q, clave: l.clave, modo: l.como } satisfies Guardado, l.modo)));
export const borrar = (modo: string) => enFila(() => con('readwrite', (o) => o.delete(modo)));
const leer = (modo: string) => enFila(() => con<Guardado | undefined>('readonly', (o) => o.get(modo) as IDBRequest<Guardado | undefined>));

/**
 * Hay un partido empezado y no se está jugando. Solo se pierde si se lo abandonó con el botón. Si la página se cerró sola se
 * sigue desde lo guardado; y si no quedó nada guardado, porque se cortó enseguida o el teléfono no dejó, se juega de nuevo:
 * un corte nunca es una derrota. `live`: la partida dice que hay uno empezado. Devuelve con qué avisar que se lo abandonó.
 */
export function useSinTerminar(live: boolean, playing: boolean, modo: string, clave: string, seguir: (q: Guardado) => void, perder: () => void): () => void {
    const dejo = useRef(false), hace = useRef({ seguir, perder });
    useEffect(() => { hace.current = { seguir, perder }; });
    useEffect(() => {
        if (!live || playing) return;
        if (dejo.current) { dejo.current = false; void borrar(modo); hace.current.perder(); return; }
        let on = true; void (async () => {
            // Recién abierta la página, el teléfono a veces todavía no deja leer: se prueba de nuevo antes de darlo por no guardado.
            let q = await leer(modo); if (q?.clave !== clave) { await new Promise((r) => setTimeout(r, 400)); q = await leer(modo); }
            if (on) hace.current.seguir(q?.clave === clave ? q : { clave, modo: 'juega' });
        })();
        return () => { on = false; };
    }, [live, playing, modo, clave]);
    return () => { dejo.current = true; };
}
