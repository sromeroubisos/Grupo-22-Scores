/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { createPortal } from 'react-dom';
import { juegaDe, nameOf, ovr, SKILL_KEYS, skillLabel, type Player } from '@/features/primera/data/model';
import type { Career } from '@/features/primera/season/club';
import { useEscala } from './escala';
import { Sheet, Stepper } from './menu';
import Puesto from './Puesto';
import s from './game.module.css';
import q from './comparar.module.css';

/** El botón para ver a uno al lado de otro del plantel. La ventana se abre encima de la que lo tiene. */
export default function Comparar({ c, p }: { c: Career; p: Player }) {
    const [en, setEn] = useState<Element | null>(null);
    if (!c.squad.some((x) => x.id !== p.id)) return null;
    return <><button type="button" className={s.alt} onClick={(e) => setEn((e.currentTarget.closest('[data-velo]') ?? e.currentTarget).parentElement)}>Comparar</button>
        {en && createPortal(<Lado c={c} p={p} onClose={() => setEn(null)} />, en)}</>;
}
/** Los dos lado a lado. Se empieza por el mejor del plantel en ese puesto. */
function Lado({ c, p, onClose }: { c: Career; p: Player; onClose: () => void }) {
    const see = useEscala(), orden = c.squad.filter((x) => x.id !== p.id).sort((a, b) => Number(juegaDe(b, p.pos)) - Number(juegaDe(a, p.pos)) || ovr(b) - ovr(a) || a.id.localeCompare(b.id));
    const [id, setId] = useState(orden[0].id), o = orden.find((x) => x.id === id) ?? orden[0];
    const filas: { id: string; label: string; a: number; b: number; igual?: boolean }[] = [
        { id: 'val', label: 'Valoración', a: see(ovr(p)), b: see(ovr(o)) }, ...SKILL_KEYS.map((x) => ({ id: x, label: skillLabel(c.sport, p.pos, x), a: see(p.sk[x]), b: see(o.sk[x]) })),
        ...(c.ut ? [] : [{ id: 'pot', label: 'Puede llegar a', a: see(p.pot), b: see(o.pot) }]), { id: 'edad', label: 'Edad', a: p.age, b: o.age, igual: true }];
    return <Sheet wide title="Comparar" onClose={onClose}>
        <div className={q.quienes}><p><strong>{nameOf(p)}</strong><small><Puesto p={p} /></small></p>
            <div><Stepper label="Con quién" value={o.id} onChange={setId} options={orden.map((x) => ({ id: x.id, label: nameOf(x) }))} /><small><Puesto p={o} /></small></div></div>
        <ul className={q.filas}>{filas.map((f) => <li key={f.id}><b data-gana={(!f.igual && f.a > f.b) || undefined}>{f.a}</b><span>{f.label}</span><b data-gana={(!f.igual && f.b > f.a) || undefined}>{f.b}</b></li>)}</ul>
    </Sheet>;
}
