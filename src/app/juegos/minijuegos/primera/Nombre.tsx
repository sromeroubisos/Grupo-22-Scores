/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { emblemOf, split, type Emblem } from '@/features/primera/data/emblems';
import { apodar, llamar, type Career } from '@/features/primera/season/club';
import { EmblemMark } from './emblem';
import { Sheet } from './menu';
import s from './game.module.css';
import n from './start.module.css';
import e from './miliga.module.css';

const LARGO = 40;
/** El mismo dibujo, con otro nombre escrito. */
const con = (b: Emblem, name: string): Emblem => ({ ...b, name, lines: split(name), key: `${b.key}|${name}` });
const Campo = ({ label, value, max = LARGO, onChange }: { label: string; value: string; max?: number; onChange: (v: string) => void }) => <label className={n.field}>{label}<input value={value} maxLength={max} autoComplete="off" onChange={(x) => onChange(x.target.value)} /></label>;

/** Cambiar el nombre de un torneo, con su logo a la vista. De una división propia también se cambia la parte que comparte con las otras ("Liga Norte, Primera"). */
export default function Nombre({ c, name, division, zone, tier, onChange, onClose }: { c: Career; /** El que trae el juego. */ name: string; /** Si es una de la pirámide propia, cuál. */ division?: string; zone?: string; tier?: number; onChange: (c: Career) => void; onClose: () => void }) {
    const tiers = c.real?.tiers ?? [], [de, ...resto] = name.split(', '), cola = resto.join(', '), familia = division && cola ? tiers.filter((t) => t.name.startsWith(`${de}, `)) : [], dos = familia.length > 1, hoy = division ? name : c.nombres?.[name] ?? name;
    const [liga, setLiga] = useState(de), [v, setV] = useState(dos ? cola : hoy), to = (dos ? `${liga.trim()}, ${v.trim()}` : v.trim()), base = emblemOf({ sport: c.sport, name, zone, tier });
    const why = !v.trim() || (dos && !liga.trim()) ? 'Falta el nombre' : to.length > LARGO ? 'Es muy largo' : division && tiers.some((t) => t.id !== division && (dos && t.name.startsWith(`${de}, `) ? `${liga.trim()}${t.name.slice(de.length)}` : t.name) === to) ? 'Ya hay una liga con ese nombre' : to === hoy ? 'Sin cambios' : null;
    const save = () => {
        let o = c;
        if (!division) o = apodar(c, name, to);
        // Primero las demás: así ninguna choca con el nombre nuevo de esta.
        else { if (dos && liga.trim() !== de) for (const t of familia) if (t.id !== division) o = llamar(o, t.id, `${liga.trim()}${t.name.slice(de.length)}`); o = llamar(o, division, to); }
        onChange(o); onClose();
    };
    return <Sheet title="Nombre y logo" onClose={onClose}><div className={e.nombre}>
        <EmblemMark emblem={con(base, to || name)} size={108} />
        <div className={n.form}>{dos && <Campo label="Nombre de la liga" value={liga} max={28} onChange={setLiga} />}<Campo label={dos ? 'Nombre de la división' : 'Nombre del torneo'} value={v} onChange={setV} />
            <p className={s.note}>{dos ? 'El nombre de la liga cambia en todas sus divisiones. No se pierde nada de lo jugado.' : 'Cambia en esta carrera. No se pierde nada de lo jugado.'}</p></div></div>
        <div className={s.actions}>{!division && hoy !== name && <button type="button" className={s.alt} onClick={() => { onChange(apodar(c, name, name)); onClose(); }}>Volver al original</button>}<button type="button" className={s.go} disabled={!!why} onClick={save}>{why ?? 'Guardar'}</button></div>
    </Sheet>;
}
