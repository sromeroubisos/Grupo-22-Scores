/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { conAnios, pasoDe, rango, type Trato } from '@/features/primera/season/trato';
import { Sheet } from './menu';
import g from './game.module.css';
import s from './negociar.module.css';

/** La mesa: el precio de hoy, lo que proponés y, si es para tu club, por cuántas temporadas firma. */
export default function Negociar({ title, lado, t, info, anios = 1, creditos, traba, onProponer, onCerrar, onClose }: { title: string; lado: 'compra' | 'venta'; t: Trato; info?: React.ReactNode; /** Las temporadas que puede firmar. */ anios?: number; /** Lo que hay en la caja. */ creditos: number; /** Por qué no se puede fichar, aparte del precio. */ traba?: string | null; onProponer: (monto: number) => void; onCerrar: (anios: number) => void; onClose: () => void }) {
    const compra = lado === 'compra', paso = pasoDe(t.base), [min, max] = rango(t, lado), [va, setVa] = useState<number | null>(null), [y, setY] = useState(1);
    const propone = Math.min(max, Math.max(min, va ?? t.pide + (compra ? -2 : 2) * paso)), cost = compra ? conAnios(t.pide, y) : t.pide, why = !compra ? null : traba ?? (cost > creditos ? `Faltan ${cost - creditos} créditos` : null), cerca = min <= max && !t.fin;
    return <Sheet title={title} onClose={onClose}>
        <p className={s.dice} role="status">{t.si ? 'Trato hecho:' : t.fin ? 'Es su última palabra:' : compra ? (t.n ? 'Bajaron a:' : 'Piden:') : t.n ? 'Subieron a:' : 'Ofrecen:'} <b>{t.pide} créditos</b></p>
        {info && <p className={s.info}>{info}</p>}
        {cerca && <div className={s.mesa}>
            <button type="button" aria-label="Menos" disabled={propone <= min} onClick={() => setVa(Math.max(min, propone - paso))}>−</button>
            <strong aria-live="polite">{`${propone} créditos`}</strong>
            <button type="button" aria-label="Más" disabled={propone >= max} onClick={() => setVa(Math.min(max, propone + paso))}>+</button>
            <button type="button" className={g.alt} onClick={() => { onProponer(propone); setVa(null); }}>{compra ? 'Ofrecer esto' : 'Pedir esto'}</button>
        </div>}
        {compra && anios > 1 && <div className={s.anios} role="radiogroup" aria-label="Temporadas de contrato">{Array.from({ length: anios }, (_, i) => i + 1).map((n) => <button key={n} type="button" role="radio" aria-checked={y === n} onClick={() => setY(n)}>{n === 1 ? '1 temporada' : `${n} temporadas`}</button>)}</div>}
        <div className={s.fin}><button type="button" className={g.go} disabled={!!why} onClick={() => onCerrar(y)}>{why ?? (compra ? `Fichar por ${cost} créditos` : `Vender por ${cost} créditos`)}</button><button type="button" className={g.alt} onClick={onClose}>Ahora no</button></div>
        {cerca && <p className={s.nota}>{compra ? 'Si ofrecés muy poco, pueden cortar la charla.' : 'Si pedís demasiado, se levantan de la mesa.'}</p>}
    </Sheet>;
}
