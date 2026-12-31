/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { inventClub } from '@/features/primera/data/invent';
import { regionInfo, type Region } from '@/features/primera/data/regions';
import type { Club, Gender, Sport } from '@/features/primera/data/model';
import { clubOf, devClubs, devLevel, divisionName, MAX_DIVISION, MAX_FRANQUICIAS, plainLevel, planDev, type Career } from '@/features/primera/season/club';
import type { Taller } from './DivisionEditor';
import { Stepper } from './menu';
import { pasar } from './paso';
import { at } from './StartPlan';
import TeamEditor, { withSquad } from './TeamEditor';
import { Crest } from './ui';
import s from './game.module.css';
import n from './start.module.css';

export interface Dev { clubs: string[]; /** El club propio arranca ahí. */ here: boolean }
/** Un club nuevo, con gente de esa región y del nivel de la división de Desarrollo. */
export const newTeam = (sport: Sport, gender: Gender, region: Region, taller: Taller, level = devLevel(sport, gender, region)): Club => withSquad(sport, inventClub(sport, gender, regionInfo(region).folk[0], level, Math.floor(Math.random() * 2 ** 31).toString(36), taller.teams.map((q) => q.name)));
/** El editor de un club recién creado: al guardar, entra a la lista. */
export function NewTeam({ sport, club, taller, onDone }: { sport: Sport; club: Club; taller: Taller; onDone: (id?: string) => void }) {
    const [saved, setSaved] = useState(false);
    return <TeamEditor sport={sport} start={club} teams={taller.teams} leagues={[]} onChange={(teams) => { taller.put({ teams }); setSaved(true); onDone(club.id); }} onBack={() => { if (!saved) onDone(); }} />;
}
/** Qué clubes propios entran a la división. */
export function DevPick({ clubs, none = 'Todavía no creaste clubes de esa región. Podés crear uno ahora o jugar con los inventados.', value, level, onChange, onNew }: { clubs: Club[]; /** Con qué nivel juega ahí. */ level: (q: Club) => number; /** Qué decir si no hay para elegir. */ none?: string; value: string[]; onChange: (l: string[]) => void; onNew: () => void }) {
    return <><h3>Tus clubes</h3>{clubs.length > 0 ? <ul className={n.teams}>{clubs.map((t, i) => { const on = value.includes(t.id); return <li key={t.id} style={at(i)}><button type="button" aria-pressed={on} disabled={!on && value.length >= MAX_DIVISION - 1} onClick={() => onChange(on ? value.filter((q) => q !== t.id) : [...value, t.id])}><Crest id={t.id} name={t.name} kit={t.kit} size={32} /><span>{t.name}<small>{on ? 'Entra' : 'No entra'}</small></span><b>{level(t)}</b></button></li>; })}</ul> : <p className={s.note}>{none}</p>}
        <p className={s.note}>Juegan con jugadores genéricos de nivel bajo, no con los que les pusiste en el editor.</p>
        <div className={s.actions}><button type="button" className={s.alt} onClick={onNew}>Crear un club</button></div></>;
}
/** Las otras franquicias propias que entran al torneo. Las dirige el juego. */
export function Franquicias({ clubs, value, onChange, onNew }: { clubs: Club[]; value: string[]; onChange: (l: string[]) => void; onNew: () => void }) {
    const lleno = value.length >= MAX_FRANQUICIAS;
    return <><p className={s.note}>{`Entran al torneo con la tuya, hasta ${MAX_FRANQUICIAS}. Vos dirigís una y las demás juegan solas, con el plantel que les armes.`}</p>
        {clubs.length > 0 && <ul className={n.teams}>{clubs.map((t, i) => { const on = value.includes(t.id); return <li key={t.id} style={at(i)}><button type="button" aria-pressed={on} disabled={!on && lleno} onClick={() => onChange(on ? value.filter((q) => q !== t.id) : [...value, t.id])}><Crest id={t.id} name={t.name} kit={t.kit} size={32} /><span>{t.name}<small>{on ? 'Entra' : 'No entra'}</small></span><b>{t.level}</b></button></li>; })}</ul>}
        <div className={s.actions} style={{ marginTop: 12 }}><button type="button" className={s.alt} disabled={lleno} onClick={onNew}>{lleno ? 'Ya entran todas las que se puede' : 'Crear otra franquicia'}</button></div></>;
}
/** La opción al fundar Mi Club: sumar la división y elegir desde dónde se arranca. */
export function DevStart({ sport, gender, region, last, taller, value, onChange, onNew }: { sport: Sport; gender: Gender; region: Region; /** Cómo se llama la última de siempre. */ last: string; taller: Taller; value: Dev | null; onChange: (d: Dev | null) => void; onNew: () => void }) {
    const clubs = devClubs({ sport, gender, region: region === 'ar' ? undefined : region, divs: [] }, taller.teams);
    return <div className={n.form}><p className={s.note}>Una división más, debajo de {last}. Funciona igual que las otras: liga, copa de la división, ascensos y descensos. Entran los clubes que creaste y el resto son inventados.</p>
        <Stepper label="División de Desarrollo" value={value ? 'si' : 'no'} onChange={(v) => onChange(v === 'si' ? { clubs: clubs.map((q) => q.id).slice(0, MAX_DIVISION - 1), here: true } : null)} options={[{ id: 'no', label: 'No' }, { id: 'si', label: 'Sí' }]} />
        {value && <><Stepper label="Tu club arranca en" value={value.here ? 'des' : 'fin'} onChange={(v) => onChange({ ...value, here: v === 'des' })} options={[{ id: 'des', label: 'Desarrollo' }, { id: 'fin', label: last }]} /><DevPick level={(q) => plainLevel({ sport, gender, region }, q)} clubs={clubs} value={value.clubs} onChange={(l) => onChange({ ...value, clubs: l })} onNew={onNew} /></>}
    </div>;
}
/** Lo mismo, con Mi Club empezado: la división se suma, o recibe clubes nuevos, de una temporada para la otra. */
export default function DevEditor({ c, taller, onChange }: { c: Career; taller: Taller; onChange: (c: Career) => void }) {
    const region = c.region ?? 'ar', free = devClubs(c, taller.teams), wait = c.devIn, [pick, setPick] = useState<string[]>(() => free.map((q) => q.id)), [club, setClub] = useState<Club | null>(null), later = c.day > 0 || c.results.length > 0 || c.live, has = c.dev !== undefined, last = divisionName(c.divs.length - 1, c), chosen = pick.filter((id) => free.some((q) => q.id === id));
    if (club) return <div className={n.over}><NewTeam sport={c.sport} club={club} taller={taller} onDone={(id) => pasar(() => { if (id) setPick([...pick, id]); setClub(null); }, true)} /></div>;
    return <div className={s.cols}><div className={s.stack}><div className={n.form}><h3>División de Desarrollo</h3>
        <p className={s.note}>{has ? 'Es la última de tu liga. Los clubes que sumes ocupan el lugar de los inventados.' : `Una división más, debajo de ${last}. Funciona igual que las otras: liga, copa de la división, ascensos y descensos. Tu club sigue donde está.`}</p>
        {c.closed ? <p className={s.note}>Terminó la temporada. Cuando empieces la {c.season + 1} vas a poder cambiarla.</p> : wait ? <><p className={s.note} role="status">{has ? `Los clubes nuevos entran en la temporada ${c.season + 1}.` : `La división se suma en la temporada ${c.season + 1}.`}</p><div className={s.actions}><button type="button" className={s.alt} onClick={() => onChange(planDev(c, null))}>Dejarlo sin efecto</button></div></>
            : <><DevPick level={(q) => plainLevel(c, q)} clubs={free} none={has && c.divs[c.dev!].some((id) => taller.teams.some((q) => q.id === id)) ? 'Tus clubes de esa región ya juegan ahí. Podés crear otro.' : undefined} value={chosen} onChange={setPick} onNew={() => pasar(() => setClub(newTeam(c.sport, c.gender, region, taller)))} /><div className={n.guardar}><button type="button" className={s.go} disabled={has && !chosen.length} onClick={() => onChange(planDev(c, chosen))}>{has ? (chosen.length ? `Sumar ${chosen.length === 1 ? 'un club' : `${chosen.length} clubes`}` : 'Elegí qué clubes entran') : 'Sumar la división'}</button></div><p className={s.note}>{later ? `La temporada ya empezó: vale desde la ${c.season + 1}.` : 'La temporada no empezó: vale enseguida.'}</p></>}
    </div></div>{has && <div><h3>Los que juegan ahí: {c.divs[c.dev!].length}</h3><ul className={n.teams}>{c.divs[c.dev!].map((id, i) => { const t = clubOf(c, id); return <li key={id} style={at(i)}><button type="button" disabled><Crest id={id} name={t.name} kit={t.kit} size={32} /><span>{t.name}<small>{taller.teams.some((q) => q.id === id) ? 'Tuyo' : ''}</small></span></button></li>; })}</ul></div>}</div>;
}
