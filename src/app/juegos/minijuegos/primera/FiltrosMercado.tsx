/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useMemo, useState } from 'react';
import type { Sport } from '@/features/primera/data/model';
import { norm } from '@/features/primera/data/paises';
import { filtrar, GRUPOS, nombreDe, opciones, type Filtros, type Grupo, type Puesto } from '@/features/primera/season/filtros';
import { Arrow, Sheet } from './menu';
import s from './game.module.css';
import t from './traspasos.module.css';

export const ROTULO: Record<Grupo, string> = { precio: 'Precio', nivel: 'Nivel', pos: 'Puestos', club: 'Club', pais: 'Nacionalidad', edad: 'Edad', vende: 'Quién vende' };
const TODOS: Record<Grupo, string> = { precio: 'Cualquiera', nivel: 'Todos', pos: 'Todos', club: 'Todos', pais: 'Todas', edad: 'Cualquiera', vende: 'Todos' };
/** Los nombres propios no se traducen. */
const PROPIO: Grupo[] = ['club'];
const num = (n: number) => n.toLocaleString('es-AR');

/** Los filtros de Traspasos: primero qué se filtra y adentro sus opciones, con cuántos jugadores deja cada una. */
export default function FiltrosMercado({ sport, l, f, credits, onChange, onClose }: { sport: Sport; l: Puesto[]; f: Filtros; credits: number; onChange: (f: Filtros) => void; onClose: () => void }) {
    const [g, setG] = useState<Grupo | null>(null), [q, setQ] = useState(''), n = useMemo(() => filtrar(l, f, sport, credits).length, [l, f, sport, credits]);
    const all = useMemo(() => (g ? opciones(l, f, g, sport, credits) : []), [l, f, g, sport, credits]), list = q ? all.filter((o) => norm(o.label).includes(norm(q))) : all;
    const elegir = (id: string) => { const { [g!]: _, ...rest } = f; void _; onChange(id ? { ...rest, [g!]: id } : rest); setG(null); setQ(''); };
    return <Sheet wide title={g ? ROTULO[g] : 'Filtros'} onClose={onClose}>
        {!g ? <>
            <div className={t.grupos}>{GRUPOS.map((x) => <button key={x} type="button" data-on={!!f[x] || undefined} onClick={() => setG(x)}><span>{ROTULO[x]}</span><b translate={f[x] && PROPIO.includes(x) ? 'no' : undefined}>{f[x] ? nombreDe(x, f[x]!, sport) : TODOS[x]}</b><Arrow /></button>)}</div>
            <div className={t.two}><button type="button" className={s.alt} disabled={!Object.keys(f).length} onClick={() => onChange({})}>{Object.keys(f).length ? 'Sacar los filtros' : 'Sin filtros puestos'}</button><button type="button" className={s.go} onClick={onClose}>{n === 1 ? 'Ver 1 jugador' : `Ver ${num(n)} jugadores`}</button></div>
        </> : <>
            <div className={t.busca}><button type="button" className={s.alt} onClick={() => { setG(null); setQ(''); }}>Volver</button>{all.length > 12 && <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar" aria-label={`Buscar en ${ROTULO[g]}`} />}</div>
            <ul className={t.opciones} aria-label={ROTULO[g]}>
                {!q && <li><button type="button" aria-pressed={!f[g]} onClick={() => elegir('')}>{TODOS[g]}</button></li>}
                {list.map((o) => <li key={o.id}><button type="button" aria-pressed={f[g] === o.id} onClick={() => elegir(o.id)}><span translate={PROPIO.includes(g) ? 'no' : undefined}>{o.label}</span><small>{num(o.n)}</small></button></li>)}
            </ul>
            {!list.length && <p>{q ? 'No hay nada con ese nombre.' : 'Con los otros filtros no queda nadie.'}</p>}
        </>}
    </Sheet>;
}
