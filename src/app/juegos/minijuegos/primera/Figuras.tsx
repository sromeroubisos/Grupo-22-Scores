/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useSyncExternalStore } from 'react';
import { ovr, STARTERS, type Kit, type Player, type Sport } from '@/features/primera/data/model';
import Face from './Face';
import q from './figuras.module.css';

const GRANDE = '(min-width: 1000px) and (min-height: 600px)';
const oir = (f: () => void) => { const m = matchMedia(GRANDE); m.addEventListener('change', f); return () => m.removeEventListener('change', f); };
/** Si hay pantalla de compu: en el teléfono estas escenas no se arman. */
export const useCompu = () => useSyncExternalStore(oir, () => matchMedia(GRANDE).matches, () => false);
/** Los tres mejores del equipo, parados: el mejor va adelante. */
export function Figuras({ sport, female, kit, players }: { sport: Sport; female: boolean; kit: Kit; players: Player[] }) {
    const l = players.slice(0, STARTERS[sport]).map((p, i) => ({ p, i })).filter(({ p }) => p.pos !== 'AR').sort((a, b) => ovr(b.p) - ovr(a.p) || a.i - b.i).slice(0, 3);
    return <span className={q.figuras} aria-hidden="true">{l.map(({ p, i }) => <Face key={p.id} shot="cuerpo" sport={sport} female={female} kit={kit} p={p} num={i} />)}</span>;
}
