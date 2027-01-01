/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { emblemOf } from '@/features/primera/data/emblems';
import { COPAS, type ClaveCopa, type SharedCup } from '@/features/primera/data/leagues';
import type { Sport } from '@/features/primera/data/model';
import { EmblemMark } from './emblem';
import { CopaField, copaWhy, lugarLibre, medida, moldes, type Liga } from './Formatos';
import { Sheet } from './menu';
import { at } from './StartPlan';
import s from './game.module.css';
import n from './start.module.css';
import e from './miliga.module.css';

type Suyas = Partial<Record<ClaveCopa, SharedCup | null>>;
/** Las copas de una división: crear, cambiar y sacar. Se ve la lista o una sola. */
export default function CopasDe({ sport, league, name, tiers, pais, premio, from, value, onChange }: { sport: Sport; league: Liga; name?: string; /** Todas las divisiones de su liga, de arriba para abajo. */ tiers: { id: string; n: number }[]; /** Cómo se llama la copa de todo el país. */ pais: string; premio?: boolean; /** Las que juega por lo que dice otra liga. */ from?: Partial<Record<ClaveCopa, { name: string; league: string } | null>>; value: Suyas; onChange: (k: ClaveCopa, q: SharedCup | null) => void }) {
    const [on, setOn] = useState<ClaveCopa | null>(null), [nueva, setNueva] = useState(false), q = on && value[on], ajena = (k: ClaveCopa) => (value[k] ? null : from?.[k]), libre = lugarLibre(Object.fromEntries(COPAS.map((k) => [k, value[k] ?? ajena(k)])));
    const crear = (m: ReturnType<typeof moldes>[number]) => { const k = m.world && !value.inter && !ajena('inter') ? 'inter' : libre!; onChange(k, m.q); setNueva(false); setOn(k); };
    const resumen = (x: SharedCup) => { const m = medida(sport, league, x); return m.total < 4 ? 'Faltan clubes' : `${m.total} clubes, ${m.days} fechas`; };
    return <div className={n.form}><ul className={n.rows}>{COPAS.map((k, i) => { const x = value[k], a = ajena(k); return (x || a) && <li key={k} style={at(i)}><EmblemMark emblem={emblemOf({ sport, name: x?.name ?? a!.name })} size={36} /><span><strong>{x?.name || 'Sin nombre'}</strong><small>{x ? resumen(x) : `Se cambia desde ${a!.league}`}</small></span>{x && <button type="button" className={s.alt} onClick={() => setOn(k)}>Cambiar</button>}</li>; })}</ul>
        {!COPAS.some((k) => value[k] || ajena(k)) && <p className={s.note}>Esta división no tiene copas. Creá las que quieras, hasta cuatro.</p>}
        <div className={s.actions}><button type="button" className={s.alt} disabled={!libre} onClick={() => setNueva(true)}>{libre ? 'Crear una copa' : 'Ya tiene cuatro copas'}</button></div>
        {nueva && <Sheet wide title="Crear una copa" onClose={() => setNueva(false)}><ul className={n.spots}>{moldes(league, tiers, pais).map((m, i) => <li key={m.id} style={at(i)}><button type="button" onClick={() => crear(m)}><EmblemMark emblem={emblemOf({ sport, name: m.q.name })} size={38} /><span><strong>{m.label}</strong><small>{m.text}</small></span></button></li>)}</ul></Sheet>}
        {on && q && <Sheet wide title={q.name.trim() || 'Tu copa'} onClose={() => setOn(null)}><div className={e.copa}><CopaField key={on} kind={on} sport={sport} league={league} name={name} premio={premio} value={q} onChange={(x) => onChange(on, x)} />
            <div className={s.actions}><button type="button" className={s.erase} onClick={() => { onChange(on, null); setOn(null); }}>Sacar la copa</button><button type="button" className={s.go} disabled={!!copaWhy(q)} onClick={() => setOn(null)}>{copaWhy(q) ?? 'Listo'}</button></div></div></Sheet>}
    </div>;
}
