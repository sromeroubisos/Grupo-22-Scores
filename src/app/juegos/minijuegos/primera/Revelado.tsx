/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useEffect, useRef } from 'react';
import { teamFlag } from '@/features/primera/data/flags';
import { findClub, ovr, POS_LABEL, type Player } from '@/features/primera/data/model';
import { useEscala } from './escala';
import { landTeam, type CardOf } from './PackOpening';
import { Shield } from './Shield';
import v from './revelado.module.css';

/** En ms: cuándo entra cada cosa, cuándo empieza y termina de subir el número, y cuándo aparece la carta. */
export const R = { puesto: 850, numero: 1650, tope: 3350, fin: 3850 };

/** Lo que se va sabiendo del mejor del sobre: primero el escudo, después el puesto y al final la valoración, que sube desde cero. */
export default function Revelado({ c, p }: { c: CardOf; p: Player }) {
    const see = useEscala(), top = see(ovr(p)), num = useRef<HTMLElement>(null), club = p.club && !p.leg ? findClub(c.sport, p.club) : undefined, land = club ? undefined : landTeam(p), flag = land && teamFlag(land.id);
    useEffect(() => {
        const start = performance.now(); let raf = 0;
        const tick = () => {
            const k = Math.min(1, Math.max(0, (performance.now() - start - R.numero) / (R.tope - R.numero))), el = num.current; if (!el) return;
            // Arranca rápido y los últimos puntos se hacen esperar.
            el.textContent = String(Math.round(top * (1 - (1 - k) ** 2.6))); if (k === 1) { el.dataset.tope = '1'; return; }
            raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
    }, [top]);
    return <div className={v.todo} aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element -- SVG local estático */}
        <span className={v.escudo}>{flag ? <img src={flag} alt="" width={96} height={69} decoding="async" /> : <Shield name={club?.name ?? c.you.name ?? ''} kit={club?.kit ?? c.you.kit} size={150} big />}</span>
        <strong className={v.puesto}>{POS_LABEL[p.pos]}</strong>
        <b ref={num} className={v.numero} translate="no">0</b>
    </div>;
}
/** El brillo que cruza la carta cuando aparece, y el destello de atrás. `rayos`: también los rayos, donde la pantalla no los pone. Va adentro de lo que envuelve a la carta. */
export const Brillo = ({ rayos }: { rayos?: boolean }) => <>{rayos && <i className={v.rayos} aria-hidden="true" />}<i className={v.destello} aria-hidden="true" /><i className={v.brillo} aria-hidden="true" /></>;
