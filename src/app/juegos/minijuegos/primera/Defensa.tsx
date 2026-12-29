/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import type { Defensa as Cual, Tactics } from '@/features/primera/data/model';
import { DEFENSAS, defensaDe } from '@/features/primera/match/defensas';
import { Radio } from './ui';
import s from './game.module.css';

/** Cómo se para la defensa del quince, con lo que cuida y lo que deja. */
export default function Defensa({ t, onChange }: { t: Tactics; onChange: (t: Tactics) => void }) {
    // En el partido la táctica vive en el motor, no en React: lo elegido se guarda acá para que se vea.
    const [id, setId] = useState<Cual>(() => defensaDe(t));
    return <div><Radio label="Cómo defiende" value={id} options={DEFENSAS} onChange={(v) => { setId(v as Cual); onChange({ ...t, defensa: v as Cual }); }} /><p className={s.note} aria-live="polite">{DEFENSAS.find((q) => q.id === id)!.hint}</p></div>;
}
