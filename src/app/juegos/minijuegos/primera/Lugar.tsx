/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { continentOf, CONTINENTS, type Continent } from '@/features/primera/data/names';
import { zonasDe, zoneById } from '@/features/primera/season/plantel';
import { Solapas } from './Medida';
import { Arrow, Sheet } from './menu';
import { Hojas } from './paginas';
import { Flag } from './ui';
import s from './game.module.css';
import c from './crear.module.css';
import e from './miliga.module.css';

const bandera = (land: string) => `nat-${land.toLowerCase()}`;
/** De dónde sale la gente de una franquicia. `zona` vacía: repartidas por todas las regiones del país. */
export function LugarBtn({ land, zona, lands, label = 'De dónde son', onOpen }: { land: string; zona: string; lands: { id: string; label: string }[]; label?: string; onOpen: () => void }) {
    const z = zona ? zoneById(zona) : undefined, pais = lands.find((q) => q.id === land)?.label ?? land;
    return <div className={c.elige}><span>{label}</span><button type="button" onClick={onOpen}><Flag id={bandera(land)} h={20} /><span>{z?.label ?? pais}</span><Arrow /></button></div>;
}
/** Elegir el país y, si tiene más de una, la región. `varias`: también se puede repartir por todo el país. */
export default function LugarSheet({ lands, casa, varias, solo, onPick, onClose }: { lands: { id: string; label: string }[]; /** Los países de siempre de ese torneo, que van primero. */ casa: string[]; varias?: boolean; /** Con el país ya decidido: se elige solo la región. */ solo?: string; onPick: (land: string, zona: string) => void; onClose: () => void }) {
    const [ver, setVer] = useState<Continent | 'casa'>('casa'), [land, setLand] = useState<string | null>(solo ?? null), [parte, setParte] = useState<string | null>(null), zonas = land ? zonasDe(land) : [];
    const partes = CONTINENTS.filter((k) => lands.some((q) => continentOf(q.id) === k)), lista = ver === 'casa' ? casa.flatMap((id) => lands.find((q) => q.id === id) ?? []) : lands.filter((q) => continentOf(q.id) === ver);
    const elegir = (id: string) => { const l = zonasDe(id); if (l.length > 1) setLand(id); else onPick(id, l[0].id); }, pais = lands.find((q) => q.id === land)?.label ?? 'Región';
    if (land && zonas.length > 1) {
        // Las regiones que se parten se abren: primero la región y después el lugar.
        const grande = parte ? zoneById(parte)! : null, lista = grande ? [grande, ...zonas.filter((z) => z.de === parte)] : zonas.filter((z) => !z.de), abre = (id: string) => !grande && zonas.some((z) => z.de === id);
        return <Sheet wide title={grande ? grande.label : pais} onClose={onClose}>
            <Hojas que={`${land}-${parte}`} min={200} alto={50} className={e.lugares} label="Regiones" head={grande ? <button type="button" className={s.alt} onClick={() => setParte(null)}>Otra región</button> : <>{!solo && <button type="button" className={s.alt} onClick={() => setLand(null)}>Otro país</button>}{varias && <button type="button" className={s.alt} onClick={() => onPick(land, '')}>Repartidas por todo el país</button>}</>}
                items={lista.map((z) => <li key={z.id}><button type="button" onClick={() => (abre(z.id) ? setParte(z.id) : onPick(land, z.id))}><span>{z === grande ? 'Toda la región' : z.label}</span>{abre(z.id) && <Arrow />}</button></li>)} />
        </Sheet>;
    }
    return <Sheet wide title="¿De dónde son?" onClose={onClose}>
        <Hojas que={ver} min={170} alto={50} className={e.lugares} label="Países" head={<Solapas label="Parte del mundo" value={ver} onChange={(v) => setVer(v as Continent | 'casa')} options={[{ id: 'casa', label: 'De este torneo' }, ...partes.map((k) => ({ id: k, label: k }))]} />} items={lista.map((q) => <li key={q.id}><button type="button" onClick={() => elegir(q.id)}><Flag id={bandera(q.id)} h={20} /><span>{q.label}</span></button></li>)} />
    </Sheet>;
}
