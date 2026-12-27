/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState, type ReactNode } from 'react';
import { Confirm } from './menu';
import s from './game.module.css';

/** Borrar algo guardado desde la lista, sin abrirlo. Da el botón de cada renglón y la pregunta, que va después de la lista. */
export function useBorrar(text = 'Se pierden la tabla y los resultados. No se puede deshacer.'): [(name: string, onYes: () => void) => ReactNode, ReactNode] {
    const [ask, setAsk] = useState<{ name: string; onYes: () => void } | null>(null);
    return [(name, onYes) => <button type="button" className={s.erase} aria-label={`Borrar ${name}`} onClick={() => setAsk({ name, onYes })}>Borrar</button>,
        ask && <Confirm danger title={`Borrar ${ask.name}`} text={text} yes="Borrar para siempre" onYes={() => { ask.onYes(); setAsk(null); }} onClose={() => setAsk(null)} />];
}
