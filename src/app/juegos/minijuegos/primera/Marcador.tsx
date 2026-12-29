/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useEffect, useRef, type CSSProperties, type RefObject } from 'react';
import type { Emblem } from '@/features/primera/data/emblems';
import type { Marcador as Estilo } from '@/features/primera/data/marcador';
import type { MatchTeam } from '@/features/primera/data/model';
import { MARKS } from '@/features/primera/render/emblem';
import s from './marcador.module.css';
import { Crest } from './ui';

/** El símbolo de la competencia, sin el nombre: a este tamaño no se leería. */
function Simbolo({ e, tinta, fondo }: { e: Emblem; tinta: string; fondo: string }) {
    const ref = useRef<HTMLCanvasElement>(null);
    useEffect(() => {
        const cv = ref.current!, g = cv.getContext('2d')!; g.clearRect(0, 0, 96, 96); g.save(); g.translate(48, 48); g.scale(2.7, 2.7); g.lineJoin = 'round'; g.fillStyle = g.strokeStyle = tinta;
        MARKS[e.mark](g, tinta, fondo, e.sport === 'rugby'); g.restore();
    }, [e.mark, e.sport, tinta, fondo]);
    return <canvas ref={ref} width={96} height={96} className={s.simbolo} aria-hidden="true" />;
}
const Trofeo = () => <svg viewBox="0 0 24 24" className={s.simbolo} aria-hidden="true" fill="currentColor"><path d="M6 2h12v2h4v3c0 3-2 5-4.6 5.3A6 6 0 0 1 13.2 15.8V18H17v4H7v-4h3.8v-2.2A6 6 0 0 1 6.6 12.3C4 12 2 10 2 7V4h4zM4 6v1c0 1.6.8 2.7 2.1 3.1A9 9 0 0 1 6 9V6zm14 0v3c0 .4 0 .8-.1 1.1C19.2 9.7 20 8.6 20 7V6z" /></svg>;

/** El orden en el código es siempre local, resultado, visitante y reloj: la forma la da la hoja de estilos. */
export default function Marcador({ home, away, score, period, clock, estilo, emblem, label }: { home: MatchTeam; away: MatchTeam; score: [number, number]; period: string; clock?: RefObject<HTMLSpanElement | null>; estilo: Estilo; emblem: Emblem; label: string }) {
    const { forma, final, color, tinta } = estilo, oro = forma === 'copa' && final;
    return <div className={s.marcador} data-forma={forma} data-final={oro || undefined} style={{ '--liga': color, '--ligaTinta': tinta } as CSSProperties} role="group" aria-label={label}>
        <span className={s.a}><i><Crest id={home.id} name={home.name} kit={home.kit} size={25} /></i><em>{home.short}</em></span>
        <b key={`a-${score[0]}`} className={s.na} data-n={score[0] || undefined}>{score[0]}</b>
        {forma !== 'barra' && <span className={s.liga}>{forma === 'copa' ? <Trofeo /> : <Simbolo e={emblem} tinta={tinta} fondo={color} />}</span>}
        <b key={`b-${score[1]}`} className={s.nb} data-n={score[1] || undefined}>{score[1]}</b>
        <span className={s.b}><em>{away.short}</em><i><Crest id={away.id} name={away.name} kit={away.kit} size={25} /></i></span>
        <span className={s.reloj}><small>{period}</small><span ref={clock} /></span>
    </div>;
}
