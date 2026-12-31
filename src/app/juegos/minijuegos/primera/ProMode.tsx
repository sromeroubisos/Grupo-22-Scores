/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { type Sport } from '@/features/primera/data/model';
import { divisionName, nextMatch, type Career } from '@/features/primera/season/club';
import ClubMode, { DeleteClub } from './ClubMode';
import type { Taller } from './DivisionEditor';
import { MAX_PROS, type Prefs } from './storage';
import { Shield } from './Shield';
import { pasar } from './paso';
import { Crest, useBack } from './ui';
import s from './game.module.css';

/** Una ranura: las carreras van por número y la última es la de Mi Club. */
type Slot = number | 'club';
const at = (c: Career) => `${divisionName(c.div, c)} · Temporada ${c.season} · ${c.closed ? 'terminada' : nextMatch(c)?.label ?? 'en juego'}`;

/** Modo carrera: las ranuras guardadas, con Mi Club al final, el alta de otra y la que está abierta. */
export default function ProMode({ onComunidad, sport, taller, pros, club, prefs, onPrefs, onChange, onClub, onBack }: { /** Abre los formatos de la Comunidad. */ onComunidad?: () => void; sport: Sport; taller: Taller; pros: Career[]; /** El que fundaste. */ club: Career | null; prefs: Prefs; onPrefs: (p: Prefs) => void; /** Cambia la ranura `i`: con null se borra, y una más allá del final se agrega. */ onChange: (i: number, c: Career | null) => void; onClub: (c: Career | null) => void; onBack: () => void }) {
    const some = pros.length > 0 || !!club, [open, setOpen] = useState<Slot | null>(some ? null : 0), [erase, setErase] = useState<Slot | null>(null);
    const list = some || open === 'club', close = list ? () => pasar(() => setOpen(null), true) : onBack;
    useBack(open !== null && list ? close : null);
    const put = (i: Slot, c: Career | null) => {
        if (i === 'club') onClub(c); else onChange(i as number, c);
        // Sin nada guardado no hay lista que mostrar: queda el alta de una carrera.
        if (!c) setOpen(pros.length + (club ? 1 : 0) > 1 ? null : 0);
    };
    if (open !== null) return <ClubMode key={open} onComunidad={onComunidad} taller={taller} real={open !== 'club'} sport={sport} career={open === 'club' ? club : pros[open] ?? null} prefs={prefs} onPrefs={onPrefs} onBack={close} onChange={(c) => put(open, c)} />;
    const full = pros.length >= MAX_PROS, gone = erase === 'club' ? club : typeof erase === 'number' ? pros[erase] : null;
    const bin = (i: Slot, c: Career) => <button type="button" className={s.erase} aria-label={`Borrar a ${c.you.name}`} onClick={() => setErase(i)}>Borrar</button>;
    return <section className={s.form}>
        <header className={s.bar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>Modo carrera</h2></header>
        <ul className={s.saves} aria-label="Ranuras guardadas">
            {pros.map((c, i) => <li key={i}><button type="button" onClick={() => pasar(() => setOpen(i))}><Crest id={c.you.id} name={c.you.name} kit={c.you.kit} size={40} /><strong>{c.you.name}</strong><small>{at(c)}</small></button>{bin(i, c)}</li>)}
            <li><button type="button" onClick={() => pasar(() => setOpen('club'))}>{club && <Shield name={club.you.name} kit={club.you.kit} size={40} />}<strong>{club?.you.name ?? 'Mi Club'}</strong><small>{club ? `Mi Club · ${at(club)}` : 'Fundalo y llevalo a Primera'}</small></button>{club && bin('club', club)}</li>
        </ul>
        <button type="button" className={s.go} disabled={full} onClick={() => pasar(() => setOpen(pros.length))}>{full ? `Tenés ${MAX_PROS} carreras guardadas. Borrá una para empezar otra` : pros.length ? 'Empezar otra carrera' : 'Dirigir un club'}</button>
        <p className={s.note}>{pros.length + (club ? 1 : 0)} de {MAX_PROS + 1} ranuras usadas: {MAX_PROS} para carreras y una para Mi Club.</p>
        {gone && <DeleteClub c={gone} onClose={() => setErase(null)} onYes={() => { put(erase!, null); setErase(null); }} />}
    </section>;
}
