/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { nameOf, type Club, type Sport } from '@/features/primera/data/model';
import { divisionName, nextMatch, type Career } from '@/features/primera/season/club';
import ClubMode, { DeleteClub } from './ClubMode';
import type { Taller } from './DivisionEditor';
import TuJugador, { dondeVa } from './TuJugador';
import { soundYo, type Yo } from '@/features/primera/season/yo';
import { MAX_PROS, type Prefs } from './storage';
import { Confirm } from './menu';
import { Shield } from './Shield';
import { pasar } from './paso';
import { Crest, useBack } from './ui';
import s from './game.module.css';

/** Una ranura: las carreras van por número y la última es la de Mi Club. */
type Slot = number | 'club' | 'yo';
const at = (c: Career) => `${divisionName(c.div, c)} · Temporada ${c.season} · ${c.closed ? 'terminada' : nextMatch(c)?.label ?? 'en juego'}`;

/** Modo carrera: las ranuras guardadas, con Mi Club al final, el alta de otra y la que está abierta. */
export default function ProMode({ sport, taller, pros, club, prefs, onPrefs, onChange, onClub, yo, onYo, fav, nombre, onBack }: { /** «Tu jugador», solo en rugby. */ yo?: Yo | null; onYo: (y: Yo | null) => void; fav?: Club; nombre: string; sport: Sport; taller: Taller; pros: Career[]; /** El que fundaste. */ club: Career | null; prefs: Prefs; onPrefs: (p: Prefs) => void; /** Cambia la ranura `i`: con null se borra, y una más allá del final se agrega. */ onChange: (i: number, c: Career | null) => void; onClub: (c: Career | null) => void; onBack: () => void }) {
    const R = sport === 'rugby', some = R || pros.length > 0 || !!club, [open, setOpen] = useState<Slot | null>(some ? null : 0), [erase, setErase] = useState<Slot | null>(null);
    const list = some || open === 'club', close = list ? () => pasar(() => setOpen(null), true) : onBack;
    useBack(open !== null && list ? close : null);
    const put = (i: Slot, c: Career | null) => {
        if (i === 'club') onClub(c); else onChange(i as number, c);
        // Sin nada guardado no hay lista que mostrar: queda el alta de una carrera.
        if (!c) setOpen(R || pros.length + (club ? 1 : 0) > 1 ? null : 0);
    };
    if (open === 'yo') return <TuJugador yo={yo ?? null} fav={fav} nombre={nombre} prefs={prefs} onPrefs={onPrefs} onChange={onYo} onBack={close} />;
    if (open !== null) return <ClubMode key={open} taller={taller} real={open !== 'club'} sport={sport} career={open === 'club' ? club : pros[open] ?? null} prefs={prefs} onPrefs={onPrefs} onBack={close} onChange={(c) => put(open, c)} />;
    const full = pros.length >= MAX_PROS, gone = erase === 'club' ? club : typeof erase === 'number' ? pros[erase] : null, mio = yo && soundYo(yo) ? yo : null;
    const bin = (i: Slot, c: Career) => <button type="button" className={s.erase} aria-label={`Borrar a ${c.you.name}`} onClick={() => setErase(i)}>Borrar</button>;
    return <section className={s.form}>
        <header className={s.bar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>Modo carrera</h2></header>
        <ul className={s.saves} aria-label="Ranuras guardadas">
            {pros.map((c, i) => <li key={i}><button type="button" onClick={() => pasar(() => setOpen(i))}><Crest id={c.you.id} name={c.you.name} kit={c.you.kit} size={40} /><strong>{c.you.name}</strong><small>{at(c)}</small></button>{bin(i, c)}</li>)}
            <li><button type="button" onClick={() => pasar(() => setOpen('club'))}>{club && <Shield name={club.you.name} kit={club.you.kit} size={40} />}<strong>{club?.you.name ?? 'Mi Club'}</strong><small>{club ? `Mi Club · ${at(club)}` : 'Fundalo y llevalo a Primera'}</small></button>{club && bin('club', club)}</li>
            {R && <li><button type="button" onClick={() => pasar(() => setOpen('yo'))}><strong>{mio ? nameOf(mio.p) : 'Tu jugador'}</strong><small>{mio ? dondeVa(mio) : 'Uno solo: de la M19 a la Primera'}</small></button>{mio && <button type="button" className={s.erase} aria-label={`Borrar a ${nameOf(mio.p)}`} onClick={() => setErase('yo')}>Borrar</button>}</li>}
        </ul>
        <button type="button" className={s.go} disabled={full} onClick={() => pasar(() => setOpen(pros.length))}>{full ? `Tenés ${MAX_PROS} carreras guardadas. Borrá una para empezar otra` : pros.length ? 'Empezar otra carrera' : 'Dirigir un club'}</button>
        <p className={s.note}>{pros.length + (club ? 1 : 0)} de {MAX_PROS + 1} ranuras usadas: {MAX_PROS} para carreras y una para Mi Club.</p>
        {erase === 'yo' && <Confirm danger title="Borrar tu jugador" text="Se borra este jugador y todo lo que hizo. No se puede deshacer." yes="Borrar" onYes={() => { onYo(null); setErase(null); }} onClose={() => setErase(null)} />}
        {gone && <DeleteClub c={gone} onClose={() => setErase(null)} onYes={() => { put(erase!, null); setErase(null); }} />}
    </section>;
}
