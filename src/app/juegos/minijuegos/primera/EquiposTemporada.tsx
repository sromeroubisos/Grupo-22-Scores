/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useEffect, useMemo, useState } from 'react';
import { ovr, POS_LABEL, STARTERS, type Player } from '@/features/primera/data/model';
import { TORNEOS, TOTS, type TorneoId } from '@/features/primera/data/tots';
import { TOTW } from '@/features/primera/data/totw';
import { totwCards, type Career } from '@/features/primera/season/club';
import { marcarTots } from './cartel';
import { Escala } from './escala';
import Mosaico from './Mosaico';
import { type CardOf } from './PackOpening';
import { Radio, useBack } from './ui';
import s from './game.module.css';
import e from './equipos.module.css';

/** Dónde se vota al jugador de la temporada de un torneo: los Awards, en su lugar. */
export const votar = (id?: TorneoId) => `/awards/salida-22${id ? `#slot-jugador-${TORNEOS.find((q) => q.id === id)!.vota}` : ''}`;
/** El evento de los equipos de la temporada: los quince de cada torneo con su carta, el sobre y la votación. */
export default function EquiposTemporada({ c, onSobre, onBack }: { c: CardOf; /** Lleva al sobre, si el club lo puede abrir. */ onSobre?: () => void; onBack: () => void }) {
    const [id, setId] = useState<TorneoId>('top14'), team = TOTS.filter((q) => q.t === id).map((q) => q.p), at = TORNEOS.find((q) => q.id === id)!;
    useBack(onBack); useEffect(() => marcarTots('visto'), []);
    return <section className={e.page}>
        <header className={s.bar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>Equipos de la temporada</h2></header>
        <Radio label="Torneo" value={id} onChange={(v) => setId(v as TorneoId)} options={TORNEOS.map((q) => ({ id: q.id, label: q.label }))} />
        <Escala><Mosaico key={id} c={c} label={at.label} l={team.slice(0, STARTERS.rugby)} pie={(p: Player) => <small>{POS_LABEL[p.pos]}</small>} say={(p) => `${ovr(p)}`} /></Escala>
        <div className={e.foot}><p>Salen en los sobres, muy pocas veces</p>
            {onSobre && <button type="button" className={s.alt} onClick={onSobre}>Ver el sobre TOTS</button>}
            <a className={`${s.go} ${e.vota}`} href={votar(id)} target="_blank" rel="noopener"><span>Votar al mejor</span></a></div>
    </section>;
}
const SEMANAS = [...new Set(TOTW.map((q) => q.n))].sort((a, b) => b - a);
/** Los equipos de la semana: los quince con su carta. Con más de una semana, se elige cuál. */
export function EquiposSemana({ c, onSobre, onBack }: { c: Career; onSobre: () => void; onBack: () => void }) {
    const [n, setN] = useState(SEMANAS[0]), team = useMemo(() => totwCards(c, TOTW.filter((q) => q.n === n)), [c, n]), title = `Equipo de la semana ${n}`;
    useBack(onBack);
    return <section className={e.page} data-una={SEMANAS.length < 2 || undefined}>
        <header className={s.bar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>{title}</h2></header>
        {SEMANAS.length > 1 && <Radio label="Semana" value={String(n)} onChange={(v) => setN(Number(v))} options={SEMANAS.map((q) => ({ id: String(q), label: `TOTW ${q}` }))} />}
        <Escala><Mosaico key={n} c={c} label={title} l={team} pie={(p: Player) => <small>{POS_LABEL[p.pos]}</small>} say={(p) => `${ovr(p)}`} /></Escala>
        <div className={e.foot}><p>Salen en los sobres de su nivel, con un punto más</p><button type="button" className={s.alt} onClick={onSobre}>Ver los sobres</button></div>
    </section>;
}
