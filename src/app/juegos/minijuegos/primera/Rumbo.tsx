/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useMemo, useState } from 'react';
import { clubOf, destinar, escalera, ME, rumbo, vaA, type Career } from '@/features/primera/season/club';
import { Sheet } from './menu';
import { Hojas } from './paginas';
import { Crest } from './ui';
import s from './game.module.css';
import n from './start.module.css';
import e from './miliga.module.css';

/** A qué división va cada club el año que viene, con lo que ya se guardó, y mandar a uno a otra. */
export default function RumboDe({ c, i, onChange }: { c: Career; /** La división que se mira. */ i: number; onChange: (c: Career) => void }) {
    const q = useMemo(() => rumbo(c), [c]), [de, setDe] = useState<string | null>(null), l = escalera(c), mano = c.real!.destinos ?? {}, puestos = Object.keys(mano).length; if (!q) return null;
    const name = (id: string) => (id === ME ? 'Tu club' : clubOf(c, id).name), donde = (to: number) => q.tiers[to].name;
    return <div className={s.stack}>
        <Hojas alta que={`rumbo-${i}`} min={290} alto={48} className={e.rumbo} label="Dónde juega cada club" head={<><p className={s.note} style={{ margin: 0, flex: '1 1 300px' }}>{c.closed ? `Así quedan para la temporada ${c.season + 1}. Tocá un club para mandarlo a otra división.` : `Así quedarían para la temporada ${c.season + 1} si terminara hoy. Tocá un club para mandarlo a otra división.`}</p>{puestos > 0 && <button type="button" className={s.alt} onClick={() => onChange(destinar(c, null))}>Que decida la tabla</button>}</>}
            items={q.orders[i].map((id, k) => { const t = clubOf(c, id), v = vaA(q, i, id); return <li key={id}><button type="button" data-va={!v || v.baja > 0 ? 'baja' : v.baja < 0 ? 'sube' : undefined} onClick={() => setDe(id)}><b>{k + 1}</b><Crest id={id} name={t.name} kit={t.kit} size={28} /><span><strong translate={id === ME ? undefined : 'no'}>{name(id)}</strong><small>{!v ? 'Deja el torneo' : v.baja > 0 ? `Baja a ${donde(v.to)}` : v.baja < 0 ? `Sube a ${donde(v.to)}` : 'Se queda'}{mano[id] ? ' · ' : ''}{mano[id] ? 'Elegido por vos' : ''}</small></span></button></li>; })} />
        {de && <Sheet title={name(de)} onClose={() => setDe(null)}><p className={s.note}>{`Dónde juega en la temporada ${c.season + 1}, termine donde termine. Cada división conserva su cantidad: si uno se queda, baja el que seguía.`}</p>
            <ul className={`${n.rows} ${e.donde}`}>{[{ id: '', name: 'Lo que diga la tabla' }, ...l].map((x) => <li key={x.id} data-on={(mano[de] ?? '') === x.id || undefined}><span><strong>{x.name}</strong></span><button type="button" className={s.alt} aria-pressed={(mano[de] ?? '') === x.id} onClick={() => { onChange(destinar(c, de, x.id || null)); setDe(null); }}>{(mano[de] ?? '') === x.id ? 'Elegido' : 'Elegir'}</button></li>)}</ul></Sheet>}
    </div>;
}
