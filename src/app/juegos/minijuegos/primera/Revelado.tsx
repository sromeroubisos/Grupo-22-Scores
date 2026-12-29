/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { teamFlag } from '@/features/primera/data/flags';
import { findClub, leido, ovr, POS_LABEL, SKILL_KEYS, skillLabel, type Player } from '@/features/primera/data/model';
import { contrast } from '@/features/primera/render/figure';
import { useEscala } from './escala';
import Face from './Face';
import { landTeam, type CardOf } from './PackOpening';
import { Shield } from './Shield';
import v from './revelado.module.css';

/** En ms: cuándo empieza y termina de subir la valoración, y cuánto tarda la pantalla en cerrarse sobre la carta. */
const R = { numero: 1650, tope: 3200, cierra: 340 };

/** El mejor del sobre, a pantalla entera y con los colores de su club: primero el escudo y la silueta, después el puesto, los números, la valoración y el apellido. Se queda hasta que se toca, y ahí se cierra en la carta. */
export default function Revelado({ c, p, onClose }: { c: CardOf; p: Player; onClose: () => void }) {
    const see = useEscala(), top = see(ovr(p)), num = useRef<HTMLElement>(null), boton = useRef<HTMLButtonElement>(null), fin = useRef(onClose), [cierra, setCierra] = useState(false);
    const suyo = p.club && !p.leg ? findClub(c.sport, p.club) : undefined, land = suyo ? undefined : p.leg || p.esp === 'mejor' ? landTeam(p) : undefined, club = suyo ?? land, flag = land && teamFlag(land.id), kit = club?.kit ?? c.you.kit, ink = contrast(kit.a), apellido = leido(p)[1];
    const tres = SKILL_KEYS.slice().sort((a, b) => p.sk[b] - p.sk[a]).slice(0, 3);
    useEffect(() => { fin.current = onClose; });
    useEffect(() => { boton.current?.focus({ preventScroll: true }); }, []);
    useEffect(() => { if (!cierra) return; const t = setTimeout(() => fin.current(), R.cierra); return () => clearTimeout(t); }, [cierra]);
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
    return <div className={v.todo} data-cierra={cierra || undefined} style={{ '--a': kit.a, '--b': kit.b, '--ink': ink } as CSSProperties} onClick={(e) => { e.stopPropagation(); setCierra(true); }}>
        <i className={v.franja} aria-hidden="true" />
        <div className={v.club} aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element -- SVG local estático */}
            <span className={v.escudo}>{flag ? <img src={flag} alt="" width={96} height={69} decoding="async" /> : <Shield name={club?.name ?? c.you.name ?? ''} kit={kit} size={150} big />}</span>
            <strong translate="no">{club?.name ?? c.you.name}</strong>
            <ul>{tres.map((k) => <li key={k}><b>{see(p.sk[k])}</b><span>{skillLabel(c.sport, p.pos, k)}</span></li>)}</ul>
        </div>
        <div className={v.jugador} aria-hidden="true"><Face shot="busto" grande sport={c.sport} female={c.gender === 'f'} kit={kit} p={p} /></div>
        <div className={v.datos} aria-hidden="true">
            <strong>{POS_LABEL[p.pos]}</strong>
            <span>{p.age} años</span>
            <b ref={num} translate="no">0</b>
        </div>
        <div className={v.pie}><strong className={v.apellido} aria-hidden="true" data-long={apellido.length > 9 || undefined} translate="no">{apellido}</strong><button ref={boton} type="button">Ver la carta</button></div>
    </div>;
}
/** El brillo que cruza la carta cuando aparece, y el destello de atrás. `rayos`: también los rayos, donde la pantalla no los pone. Va adentro de lo que envuelve a la carta. */
export const Brillo = ({ rayos }: { rayos?: boolean }) => <>{rayos && <i className={v.rayos} aria-hidden="true" />}<i className={v.destello} aria-hidden="true" /><i className={v.brillo} aria-hidden="true" /></>;
