'use client';

import { useState } from 'react';
import { leagueById } from '@/features/primera/data/leagues';
import { findClub } from '@/features/primera/data/model';
import { cuts, maxCut, PAST } from '@/features/primera/data/past';
import { Sheet, Stepper } from './menu';
import { Crest } from './ui';
import s from './game.module.css';
import m from './modes.module.css';

/** Cómo se juega el torneo: los equipos de antes que vuelven y cuántos clasifican. */
export interface Format { past: string[]; cut: number }
/** El de hoy: en el Super Rugby Américas clasifican seis; en la MLR, cuatro. */
export const usual = (league: string): Format => ({ past: [], cut: league === 'sra' ? 6 : 4 });
/** Cuántos equipos juegan. `extra`, si se suma una franquicia nueva. */
export const teamsIn = (league: string, f: Format, extra: boolean) => leagueById('rugby', league)!.clubs.length + f.past.length + (extra ? 1 : 0);
/** Los que clasifican de verdad: si hay menos equipos, el tope baja. */
export const cutOf = (f: Format, teams: number) => Math.min(f.cut, maxCut(teams));

/** El botón con el formato elegido y la hoja para cambiarlo. */
export function FormatButton({ league, extra, value, onChange }: { league: string; extra: boolean; value: Format; onChange: (f: Format) => void }) {
    const [open, setOpen] = useState(false), n = teamsIn(league, value, extra), cut = cutOf(value, n);
    const flip = (id: string) => onChange({ ...value, past: value.past.includes(id) ? value.past.filter((q) => q !== id) : [...value.past, id] });
    return <>
        <button type="button" className={`${s.alt} ${m.format}`} onClick={() => setOpen(true)}><strong>Formato</strong> <small>{n} equipos, {cut} a playoffs</small></button>
        {open && <Sheet wide title="Formato del torneo" onClose={() => setOpen(false)}>
            <Stepper label="Clasifican a playoffs" value={String(cut)} onChange={(v) => onChange({ ...value, cut: Number(v) })} options={cuts(n).map((q) => ({ id: String(q), label: `${q} de ${n}` }))} />
            <p className={s.note}>{cut === 8 ? 'Cuartos de final, semifinal y final.' : cut === 6 ? 'Los dos primeros van directo a la semifinal. Del tercero al sexto juegan cuartos de final.' : cut === 4 ? 'Semifinal y final.' : 'Los dos primeros juegan la final.'} Con {n} equipos pueden clasificar hasta {maxCut(n)}.</p>
            <h3 className={m.pastTitle}>Sumar equipos de antes</h3>
            <ul className={m.past}>{Object.entries(PAST[league]).map(([id, q]) => { const c = findClub('rugby', id)!; return <li key={id}><button type="button" aria-pressed={value.past.includes(id)} onClick={() => flip(id)}><Crest id={id} name={c.name} kit={c.kit} size={36} /><span>{c.name}<small>{q.years}</small></span></button></li>; })}</ul>
        </Sheet>}
    </>;
}
