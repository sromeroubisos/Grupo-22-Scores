/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { crosses, fixedForm, leagueById, LEAGUES, LEAST, MAX_CRUCE, stepOf } from '@/features/primera/data/leagues';
import { emblemOf } from '@/features/primera/data/emblems';
import type { Gender, Sport } from '@/features/primera/data/model';
import { EmblemMark } from './emblem';
import { Sheet, Stepper } from './menu';
import { norm } from './QuickMatch';
import { at, cutText } from './StartPlan';
import s from './game.module.css';
import n from './start.module.css';

export interface CruceValue { with: string; n: number }
/** Qué se juega cuando dos ligas cruzan los playoffs. */
const ways = (q: number) => `${q === 1 ? 'Juegan la final los dos primeros, uno de cada liga.' : `Entran ${q} de cada liga. En la primera ronda, cada uno juega con uno de la otra.`} ${q > 1 ? cutText(q * 2) : ''}`.trim();
/** Playoffs cruzados con otra liga: con cuál y cuántos entran de cada una. `up`: a qué liga asciende esta. */
export default function CruceField({ sport, league, zone, gender, up, size, value, onChange, names = {} }: { sport: Sport; league: string; zone: string; gender: Gender; up: string | null; size: number; value: CruceValue | null; onChange: (q: CruceValue | null) => void; /** Cómo se llaman las ligas de la carrera, si no están en el catálogo. */ names?: Record<string, string> }) {
    const [open, setOpen] = useState(false), [q, setQ] = useState(''), step = up ? stepOf(sport, up) + 1 : 0, other = value && leagueById(sport, value.with), name = value ? names[value.with] ?? other?.name ?? 'otra liga' : '', most = Math.max(1, Math.min(MAX_CRUCE, size - 1, (other?.clubs.length ?? MAX_CRUCE + 1) - 1));
    const all = open ? LEAGUES[sport].filter((l) => l.gender === gender && l.id !== league && l.clubs.length >= LEAST && !fixedForm(sport, l.id)).map((l) => ({ l, same: stepOf(sport, l.id) === step })) : [], taken = open ? crosses(sport) : null;
    // Primero las del mismo nivel y, entre ellas, las de la misma zona.
    const found = all.filter(({ l, same }) => (q ? norm(`${l.name} ${l.zone}`).includes(norm(q)) : same || l.zone === zone || l.id === value?.with)).sort((a, b) => Number(b.same) - Number(a.same) || Number(b.l.zone === zone) - Number(a.l.zone === zone)).slice(0, 40);
    return <>
        <Stepper label="Playoffs cruzados con otra liga" value={value ? 'si' : 'no'} onChange={(v) => (v === 'no' ? onChange(null) : setOpen(true))} options={[{ id: 'no', label: 'No' }, { id: 'si', label: 'Sí' }]} />
        {value && <><p className={s.note}>{`Se cruza con ${name}.`} {ways(Math.min(value.n, most))}</p>
            <Stepper label="Entran de cada liga" value={String(Math.min(value.n, most))} onChange={(v) => onChange({ ...value, n: Number(v) })} options={Array.from({ length: most }, (_, i) => ({ id: String(i + 1), label: String(i + 1) }))} />
            <div className={s.actions}><button type="button" className={s.alt} onClick={() => setOpen(true)}>Cambiar la liga</button></div></>}
        {open && <Sheet wide title="¿Con qué liga se cruza?" onClose={() => setOpen(false)}><div className={n.sumar}><input type="search" className={n.search} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar una liga o una zona" aria-label="Buscar una liga o una zona" />
            <ul className={n.teams}>{found.map(({ l, same }, i) => { const busy = taken!.get(l.id), off = !!busy && busy.with !== league; return <li key={l.id} style={at(i)}><button type="button" disabled={off} aria-pressed={value?.with === l.id} onClick={() => { onChange({ with: l.id, n: value?.n ?? 2 }); setOpen(false); }}><EmblemMark emblem={emblemOf({ sport, name: l.name, zone: l.zone })} size={34} /><span>{l.name}<small>{off ? `Ya se cruza con ${leagueById(sport, busy!.with)?.name}` : same ? `${l.zone}, mismo nivel` : l.zone}</small></span></button></li>; })}</ul>{!found.length && <p className={s.empty}>No hay ligas con ese nombre.</p>}</div></Sheet>}
    </>;
}
