/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { applyEdits, clubTactics, findClub, originalClub, toMatchTeam, type Club, type Gender, type Sport } from '@/features/primera/data/model';
import type { League } from '@/features/primera/season/custom';
import { TeamPicker } from './QuickMatch';
import TeamEditor from './TeamEditor';
import { Stepper } from './menu';
import { Crest } from './ui';
import s from './game.module.css';

const NONE: Club[] = [], FREE: League[] = [];

/** Retocar equipos del catálogo: el cambio vale para todos los modos y se puede deshacer. */
export default function ClubEdits({ sport, own, edits, onChange, onBack }: { sport: Sport; /** Los equipos armados a mano. */ own: Club[]; edits: Club[]; onChange: (e: Club[]) => void; onBack: () => void }) {
    const [gender, setGender] = useState<Gender>(sport === 'hockey' ? 'f' : 'm'), [on, setOn] = useState<Club | null>(null);
    const open = (c: Club) => { const tactics = clubTactics(sport, c); setOn({ ...c, tactics, squad: c.squad ?? toMatchTeam(sport, c).players }); };
    const real = on && originalClub(sport, on.id);
    if (on) return <TeamEditor sport={sport} start={on} real={real ? { ...real, squad: toMatchTeam(sport, real).players } : undefined} teams={edits} leagues={FREE} onChange={(e) => { applyEdits(sport, e, own); onChange(e); }} onBack={() => setOn(null)} />;
    return <section className={s.quick}>
        <header className={s.bar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>Editar clubes</h2></header>
        <div className={s.setup}>
            <Stepper label="Rama" value={gender} onChange={(g) => setGender(g as Gender)} options={[{ id: 'f', label: 'Femenino' }, { id: 'm', label: 'Masculino' }]} />
            <p className={s.note}>El cambio vale para todos los modos. Podés volver a la valoración real cuando quieras. Una carrera ya empezada sigue con su plantel, y en Mi Club no se edita: se entrena.</p>
            {edits.length > 0 && <div><h3>Retocados</h3><ul className={s.saves}>{edits.map((q) => <li key={q.id}><button type="button" onClick={() => open(findClub(sport, q.id)!)}><Crest id={q.id} name={q.name} kit={q.kit} size={40} /><strong>{q.name}</strong><small>Valoración {q.level}</small></button></li>)}</ul></div>}
        </div>
        <TeamPicker key={gender} sport={sport} gender={gender} own={NONE} onPick={open} tall />
    </section>;
}
