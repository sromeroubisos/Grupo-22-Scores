/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { MAX_MENOS } from '@/features/primera/data/base';
import { GRUPOS, MAX_TABLA } from '@/features/primera/data/leagues';
import type { Club } from '@/features/primera/data/model';
import { Sheet, Stepper } from './menu';
import { Crest, Radio } from './ui';
import s from './game.module.css';
import n from './start.module.css';
import e from './miliga.module.css';

/** Lo que se elige de una liga en todos los editores: los grupos, quiénes bajan y los puntos que se descuentan. */

/** En cuántos grupos se parte una división. Con más clubes que los de una sola tabla, los grupos no se pueden sacar. */
export const Grupos = ({ size, value, onChange }: { size: number; value: number; onChange: (n: number) => void }) => <><Stepper label="Grupos o conferencias" value={String(value)} onChange={(v) => onChange(Number(v))} options={[0, ...GRUPOS].filter((x) => (x ? x * 3 <= size : size <= MAX_TABLA) || x === value).map((x) => ({ id: String(x), label: x ? String(x) : 'Una sola tabla' }))} />{size > MAX_TABLA && <p className={s.note}>{`Con una sola tabla entran hasta ${MAX_TABLA} clubes.`}</p>}</>;

/** Cuántos cambian de división: directo y por un play-out, que es un partido entre uno de arriba y uno de abajo. `ac` null: ahí no puede haber. */
export function Cambian({ label, swap, ac, max = 3, onChange }: { label: string; swap: number; ac: number | null; max?: number; onChange: (q: { swap: number; ac: number }) => void }) {
    const l = (top: number) => Array.from({ length: top + 1 }, (_, x) => ({ id: String(x), label: x ? String(x) : 'Nadie' })), k = ac ?? 0;
    return <><Stepper label={label} value={String(swap)} onChange={(v) => onChange({ swap: Number(v), ac: Math.min(k, max - Number(v)) })} options={l(Math.max(max, swap))} />
        {ac !== null && <><Stepper label="Por play-out" value={String(k)} onChange={(v) => onChange({ swap: Math.min(swap, max - Number(v)), ac: Number(v) })} options={l(Math.min(max, 2))} />
            {k > 0 && <p className={s.note}>{k === 1 ? 'Uno de arriba juega un partido contra uno de abajo: el que gana se queda con el lugar.' : 'Dos de arriba juegan contra dos de abajo: los que ganan se quedan con el lugar.'}</p>}</>}</>;
}

/** Cómo se sube donde hay playoffs. Null, el que los gana. `cut`: cuántos los juegan, de `size`. */
export type Sube = 'tabla' | 'directo' | 'espera' | null;
export const ComoSube = ({ value, cut, size, onChange }: { value: Sube; cut: number; size: number; onChange: (v: Sube) => void }) => <><Stepper label="Cómo se asciende" value={value ?? ''} onChange={(v) => onChange((v || null) as Sube)} options={[{ id: '', label: 'Por los playoffs' }, ...(cut < size ? [{ id: 'espera', label: 'Campeón directo y playoff' }] : []), { id: 'directo', label: 'El primero y el playoff' }, { id: 'tabla', label: 'Por la tabla' }]} />
    <p className={s.note}>{value === 'espera' ? `El primero es campeón y sube directo. Del segundo al ${cut + 1}.º juegan un playoff por el otro ascenso.` : value === 'directo' ? 'El primero sube directo y también juega los playoffs. El otro ascenso es para el mejor de los demás.' : value === 'tabla' ? 'Suben los mejores de la tabla. Los playoffs son solo por el título.' : 'Asciende el que gana los playoffs.'}</p></>;

/** Las partes de una pantalla larga: se ve una por vez. */
export const Solapas = ({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: { id: string; label: string }[] }) => <div className={e.solapas} role="group" aria-label={label}>{options.map((o) => <button key={o.id} type="button" aria-pressed={o.id === value} onClick={() => onChange(o.id)}>{o.label}</button>)}</div>;
/** La tabla con su selector arriba, bien juntos. */
export const TABLAS = e.tablas;
export type Cual = 'Apertura' | 'Clausura' | 'Anual';
/** Con «Torneo» adelante: «Apertura» a secas también es un puesto, y en los otros idiomas se traducía como el puesto. */
export const NOMBRE_CUAL: Record<Cual, string> = { Apertura: 'Torneo Apertura', Clausura: 'Torneo Clausura', Anual: 'Anual' };
/** Qué torneo se mira donde hay Apertura y Clausura: cualquiera de los dos, aunque ya haya terminado, y en las tablas también la anual. */
export const CualTorneo = ({ cual, tabla, onChange }: { cual: Cual; /** Se eligen tablas, no cuadros. */ tabla?: boolean; onChange: (v: Cual) => void }) => <div className={e.cual}><Radio label={tabla ? 'Tabla' : 'Torneo'} value={cual} onChange={(v) => onChange(v as Cual)} options={(['Apertura', 'Clausura', ...(tabla ? ['Anual' as const] : [])] as Cual[]).map((q) => ({ id: q, label: NOMBRE_CUAL[q] }))} />{cual === 'Anual' && <p className={s.note}>Suma los dos torneos. Decide quién sube y quién baja.</p>}</div>;
/** Cómo se gana el punto bonus ofensivo. */
export const Bonus = ({ value, onChange }: { value: 'cuatro' | 'tres'; onChange: (v: 'cuatro' | 'tres') => void }) => <><Stepper label="Punto bonus" value={value} onChange={(v) => onChange(v as 'cuatro' | 'tres')} options={[{ id: 'cuatro', label: 'Por cuatro tries' }, { id: 'tres', label: 'Por tres tries más' }]} /><p className={s.note}>{value === 'tres' ? 'Suma uno solo el que gana, si hace tres tries más que el rival.' : 'Suma uno el que hace cuatro tries o más, gane o pierda.'} El que pierde por siete o menos también suma uno.</p></>;
/** Un torneo por año o dos. */
export const Torneos = ({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) => <><Stepper label="Torneos por año" value={value ? 'dos' : 'uno'} onChange={(v) => onChange(v === 'dos')} options={[{ id: 'uno', label: 'Uno' }, { id: 'dos', label: 'Apertura y Clausura' }]} />{value && <p className={s.note}>Las fechas se parten en dos. Cada torneo tiene su tabla, sus playoffs y su campeón. Se sube y se baja por la tabla anual.</p>}</>;

/** A quiénes se les descuentan puntos en la tabla, y cuántos. */
export function Descuento({ ids, club, value = {}, onChange }: { ids: string[]; club: (id: string) => Club | undefined; value?: Record<string, number>; onChange: (q: Record<string, number>) => void }) {
    const [open, setOpen] = useState(false), l = ids.filter((id) => value[id]), name = (id: string) => club(id)?.name ?? 'Equipo borrado';
    const put = (id: string, by: number) => { const q = { ...value }, v = Math.max(0, Math.min(MAX_MENOS, (q[id] ?? 0) + by)); if (v) q[id] = v; else delete q[id]; onChange(q); };
    return <><div className={e.menos}><span><strong>Descuento de puntos</strong><small>{l.length ? l.map((id) => <b key={id} translate="no">{name(id)} −{value[id]}</b>) : 'A nadie'}</small></span><button type="button" className={s.alt} disabled={!ids.length} onClick={() => setOpen(true)}>{l.length ? 'Cambiar' : 'Descontar'}</button></div>
        {open && <Sheet wide title="Descuento de puntos" onClose={() => setOpen(false)}><p className={s.note}>Se restan en la tabla. Vale por una temporada.</p><ul className={`${n.rows} ${e.puntos}`}>{ids.map((id) => { const t = club(id), v = value[id] ?? 0; return <li key={id} data-on={v > 0 || undefined}>{t && <Crest id={id} name={t.name} kit={t.kit} size={30} />}<span translate="no">{name(id)}</span><button type="button" aria-label={`Un punto menos de descuento a ${name(id)}`} disabled={!v} onClick={() => put(id, -1)}>−</button><b aria-live="polite">{v ? `−${v}` : '0'}</b><button type="button" aria-label={`Un punto más de descuento a ${name(id)}`} disabled={v >= MAX_MENOS} onClick={() => put(id, 1)}>+</button></li>; })}</ul></Sheet>}</>;
}
