'use client';

import { useState } from 'react';
import type { Sport } from '@/features/primera/data/model';
import { divisionName, nextMatch, type Career } from '@/features/primera/season/club';
import ClubMode from './ClubMode';
import { MAX_PROS, type Prefs } from './storage';
import { Crest, useBack } from './ui';
import s from './game.module.css';

/** Modo carrera: las ranuras guardadas, el alta de otra y la que está abierta. */
export default function ProMode({ sport, pros, prefs, onPrefs, onChange, onBack }: { sport: Sport; pros: Career[]; prefs: Prefs; onPrefs: (p: Prefs) => void; /** Cambia la ranura `i`: con null se borra, y una más allá del final se agrega. */ onChange: (i: number, c: Career | null) => void; onBack: () => void }) {
    const [open, setOpen] = useState<number | null>(pros.length ? null : 0), close = pros.length ? () => setOpen(null) : onBack;
    useBack(open !== null && pros.length ? () => setOpen(null) : null);
    if (open !== null) return <ClubMode key={open} real sport={sport} career={pros[open] ?? null} prefs={prefs} onPrefs={onPrefs} onBack={close}
        onChange={(c) => { onChange(open, c); if (!c) setOpen(pros.length > 1 ? null : 0); }} />;
    return <section className={s.form}>
        <header className={s.bar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>Modo carrera</h2></header>
        <ul className={s.saves} aria-label="Carreras guardadas">{pros.map((c, i) => <li key={i}><button type="button" onClick={() => setOpen(i)}><Crest id={c.you.id} name={c.you.name} kit={c.you.kit} size={40} /><strong>{c.you.name}</strong><small>{divisionName(c.div, c)} · Temporada {c.season} · {c.closed ? 'terminada' : nextMatch(c)?.label ?? 'en juego'}</small></button></li>)}</ul>
        <button type="button" className={s.go} disabled={pros.length >= MAX_PROS} onClick={() => setOpen(pros.length)}>{pros.length >= MAX_PROS ? `Tenés ${MAX_PROS} carreras guardadas. Borrá una para empezar otra` : 'Empezar otra carrera'}</button>
        <p className={s.note}>{pros.length} de {MAX_PROS} ranuras usadas. Para borrar una, abrila y entrá a los ajustes del club.</p>
    </section>;
}
