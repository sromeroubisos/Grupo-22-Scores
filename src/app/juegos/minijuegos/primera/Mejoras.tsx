/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { ovr, SKILL_KEYS, skillLabel, type Player, type SkillKey, type Sport } from '@/features/primera/data/model';
import { mejorar, mejorarBlock, shownIn, type Career } from '@/features/primera/season/club';
import { cuantas, opciones, type Mejora } from '@/features/primera/season/mejoras';
import { tr } from './idioma/tr';
import s from './game.module.css';
import k from './menu.module.css';

/** Para qué sirve una mejora, contado. */
export function paraQue(sport: Sport, m: Mejora): string {
    const l = opciones(m); return l.length === SKILL_KEYS.length ? tr('Sirve para la habilidad que quieras.') : `${tr('Sirve para:')} ${l.map((q) => tr(skillLabel(sport, 'CE', q)).toLowerCase()).join(', ')}.`;
}
/** Las habilidades de uno de Mi Club. Acá nadie crece solo: se le pone una de las mejoras que traen los sobres. */
export default function Mejoras({ c, p, fuerte, onChange }: { c: Career; p: Player; /** Lo mejor y lo más flojo, para pintarlo distinto. */ fuerte: (q: SkillKey) => string | undefined; onChange: (c: Career) => void }) {
    const [on, setOn] = useState<SkillKey | null>(null), see = shownIn(c), n = c.ut?.mej?.length ?? 0, why = on ? mejorarBlock(c, p, on) : null, q = on && !why ? on : null;
    const luego = q ? { ...p, sk: { ...p.sk, [q]: p.sk[q] + 1 } } : null, tope = SKILL_KEYS.map((x) => mejorarBlock(c, p, x)).find((x) => x && x !== 'No tenés mejoras para eso');
    return <><ul className={k.skills}>{SKILL_KEYS.map((x) => { const no = mejorarBlock(c, p, x), hay = cuantas(c.ut?.mej, x), label = skillLabel(c.sport, p.pos, x); return <li key={x} data-v={fuerte(x)}><span>{label}</span><b>{see(p.sk[x])}</b><i><u style={{ width: `${see(p.sk[x])}%` }} /></i>
        <button type="button" disabled={!!no} aria-pressed={q === x} onClick={() => setOn(q === x ? null : x)} aria-label={`Mejorar ${label}: tenés ${hay}`}>+1<small>{hay || '–'}</small></button></li>; })}</ul>
        {q && luego ? <div className={k.poner}><p role="status"><b>{`${skillLabel(c.sport, p.pos, q)}: ${see(p.sk[q])} → ${see(p.sk[q] + 1)}`}</b>{ovr(luego) > ovr(p) && <span>{`Pasa a valer ${see(ovr(luego))}`}</span>}</p><button type="button" className={s.go} onClick={() => { onChange(mejorar(c, p.id, q)); setOn(null); }}>Ponerle la mejora</button></div>
            : <p className={s.note}>{n ? tope ?? (n === 1 ? 'Tenés 1 mejora. Elegí qué habilidad subirle.' : `Tenés ${n} mejoras. Elegí qué habilidad subirle.`) : 'No tenés mejoras. Viene una en cada sobre.'}</p>}</>;
}
