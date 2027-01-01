/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import type { Career } from '@/features/primera/season/club';
import { mioNow, setMio, YO } from '@/features/primera/season/campeonatos';
import { fate, nextGame, type League } from '@/features/primera/season/custom';
import LeagueView from './LeagueView';
import s from './game.module.css';

/** El botón que lleva a un campeonato propio, según cómo viene. */
export const mioLabel = (c: Career, l: League): string => { const q = mioNow(c, l.id); return !q ? `Jugar: ${l.name}` : nextGame(q.l) ? `Seguir: ${l.name}` : `Ver: ${l.name}`; };
/** Un campeonato que armó el usuario, jugado con el club de la carrera al cerrar el año. */
export default function Campeonato({ c, id, onChange, onBack }: { c: Career; id: string; onChange: (c: Career) => void; onBack: () => void }) {
    const l = mioNow(c, id)?.l; if (!l) return null;
    const end = l.champion ? fate(l, YO) : null;
    return <LeagueView key={l.id} l={l} own={[]} onBack={onBack} onChange={(q) => onChange(setMio(c, id, q))}
        about={{ title: 'Cómo se juega', body: l.shape?.seven && !c.closed ? <p>Se juega durante el año, antes de cada fecha del quince. El partido que no jugás se simula. Entran entradas y patrocinadores, y se van viajes y sueldos.</p> : <p>Lo armaste vos y se juega todas las temporadas. Es opcional: si no lo jugás, se simula. Suma un título, no da premio.</p> }}
        end={<>{end && <p className={s.note}>{end === 'Campeón' ? 'Saliste campeón.' : `Terminaste: ${end}.`}</p>}<button type="button" className={s.go} onClick={onBack}>Volver al club</button></>} />;
}
