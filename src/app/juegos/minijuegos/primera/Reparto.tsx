/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import type { Club } from '@/features/primera/data/model';
import type { Area } from '@/features/primera/season/formato';
import { at } from './StartPlan';
import { Crest } from './ui';
import n from './start.module.css';

/**
 * Mover equipos de una zona a otra, o de una división a otra. Se toca el equipo y después adónde va: el nombre de la zona
 * lo suma ahí y otro equipo lo cambia de lugar con él.
 */
export default function Reparto({ groups, club, onChange, min = 2, max = 99, fixed, hint }: { groups: Area[]; club: (id: string) => Club | undefined; onChange: (g: Area[]) => void; /** Con cuántos se queda una zona como mínimo, y cuántos entran. */ min?: number; max?: number; /** Los que no se mueven. */ fixed?: string[]; hint?: string }) {
    const [sel, setSel] = useState<string | null>(null), from = groups.findIndex((g) => g.ids.includes(sel ?? '')), name = (id: string) => club(id)?.name ?? 'Equipo borrado';
    const can = (to: number) => from >= 0 && to !== from && groups[from].ids.length > min && groups[to].ids.length < max;
    const move = (to: number) => { if (!can(to)) return; onChange(groups.map((g, i) => ({ ...g, ids: i === from ? g.ids.filter((id) => id !== sel) : i === to ? [...g.ids, sel!] : g.ids }))); setSel(null); };
    const tap = (id: string) => {
        if (!sel || id === sel) { setSel(id === sel ? null : id); return; }
        if (groups[from].ids.includes(id)) { setSel(id); return; }
        onChange(groups.map((g) => ({ ...g, ids: g.ids.map((x) => (x === sel ? id : x === id ? sel : x)) }))); setSel(null);
    };
    return <div className={n.reparto}>
        <p role="status">{sel ? `${name(sel)}: tocá una zona para moverlo, u otro equipo para cambiarlo.` : hint ?? 'Tocá un equipo para moverlo de zona.'}</p>
        <div>{groups.map((g, i) => <section key={`${g.name}-${i}`} style={at(i)} data-to={can(i) || undefined}>
            <button type="button" disabled={!can(i)} aria-label={sel ? `Mover a ${name(sel)} a ${g.name}` : `${g.name}: ${g.ids.length} equipos`} onClick={() => move(i)}>{g.name}<small>{can(i) ? 'Mover acá' : g.ids.length}</small></button>
            <ul>{g.ids.map((id) => { const t = club(id); return <li key={id}><button type="button" aria-pressed={sel === id} disabled={fixed?.includes(id)} onClick={() => tap(id)}>{t && <Crest id={id} name={t.name} kit={t.kit} size={24} />}<span>{name(id)}</span></button></li>; })}</ul>
        </section>)}</div>
    </div>;
}
