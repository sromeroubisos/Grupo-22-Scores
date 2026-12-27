/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useEffect, useRef } from 'react';
import type { Kit } from '@/features/primera/data/model';
import type { Metal } from '@/features/primera/season/custom';
import type { Party } from '@/features/primera/season/legacy';
import { BigCrest, useBack } from './ui';
import s from './game.module.css';
import m from './modes.module.css';

const NTH = ['', 'Es la primera', 'Es la segunda', 'Es la tercera', 'Es la cuarta', 'Es la quinta'];

/** El trofeo, con los colores del club en las cintas. */
const METAL: Record<Metal, [string, string]> = { oro: ['#ffd84a', '#d9a514'], plata: ['#dfe6ea', '#98a6ae'], bronce: ['#dd9258', '#a55f2b'], rojo: ['#e5484d', '#a3242c'], azul: ['#4d8df0', '#2358ad'], verde: ['#3fbf74', '#1f7d47'] };
export function Trophy({ kit, size, metal = 'oro' }: { kit: Kit; size: number; metal?: Metal }) {
    const [luz, sombra] = METAL[metal];
    return <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
        <path d="M30 26H12c0 24 10 34 26 36M90 26h18c0 24-10 34-26 36" fill="none" stroke={sombra} strokeWidth="7" />
        <path d="M28 12h64v26c0 24-14 38-32 38S28 62 28 38Z" fill={luz} /><path d="M76 12h16v26c0 20-10 33-24 37 6-10 8-22 8-37Z" fill={sombra} />
        <path d="M54 74h12v16H54z" fill={sombra} /><path d="M36 90h48v16H36z" fill="#2b2f2d" /><path d="M36 90h48v5H36z" fill="#4a514d" />
        <path d="M46 70 38 104l9-6 4 9 6-34Z" fill={kit.a} stroke="#fff" strokeWidth="1.5" /><path d="m74 70 8 34-9-6-4 9-6-34Z" fill={kit.b} stroke="#14201b" strokeWidth="1.5" />
    </svg>;
}

/** Un título de la carrera o de Mi Club. */
export const PartyWon = ({ party: p, ...q }: { party: Party; id: string; kit: Kit; club: string; female: boolean; onClose: () => void }) => <CupWon {...q} where={`Temporada ${p.n} · ${q.club}`} title={p.title} score={p.score} rival={p.rival} names={p.names} note={`${NTH[p.nth] ?? `Ya son ${p.nth}`} en la vitrina. Entraron ${p.prize} créditos de premio.`} />;
/** Salir campeón tiene su pantalla. Queda hasta que se cierra, aunque se recargue la página. */
export default function CupWon({ id, kit, club, female, where, title: cup, score, rival, names = [], note, metal, onClose }: { metal?: Metal; id: string; kit: Kit; club: string; female: boolean; /** El primer renglón. */ where: string; title: string; score?: string; rival?: string; names?: string[]; note?: string; onClose: () => void }) {
    const title = useRef<HTMLHeadingElement>(null);
    useBack(onClose);
    useEffect(() => { title.current?.focus(); }, [cup]);
    return <section className={m.won} aria-labelledby="campeon">
        <div className={m.paper} aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <i key={i} style={{ left: `${(i * 41) % 100}%`, background: [kit.a, kit.b, '#ffd84a'][i % 3], animationDelay: `${(i * 0.37) % 3}s`, animationDuration: `${3.4 + (i % 5) * 0.5}s` }} />)}</div>
        <div className={m.wonArt}><Trophy kit={kit} metal={metal} size={260} /><BigCrest id={id} name={club} kit={kit} /></div>
        <div className={m.wonText}>
            <p>{where}</p>
            <h2 id="campeon" ref={title} tabIndex={-1}>{female ? 'Campeonas' : 'Campeones'}</h2>
            <p className={m.wonCup}>{cup}</p>
            {score && <p className={m.wonScore}>{score}<span>en la final contra {rival}</span></p>}
            {names.length > 0 && <ul>{names.map((q) => <li key={q}>{q}</li>)}</ul>}
            {note && <p>{note}</p>}
            <button type="button" className={s.go} onClick={onClose}>Seguir</button>
        </div>
    </section>;
}
