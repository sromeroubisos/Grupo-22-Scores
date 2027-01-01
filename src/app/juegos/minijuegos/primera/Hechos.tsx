/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { emblemOf } from '@/features/primera/data/emblems';
import { fixedForm, leagueById, partOf, PARTS, tops } from '@/features/primera/data/leagues';
import { cadena, rumbo, shapeOfTour, usarFormato, type Career } from '@/features/primera/season/club';
import { pisosDe } from '@/features/primera/season/rearme';
import { EmblemMark } from './emblem';
import { Sheet, Stepper } from './menu';
import { Hojas } from './paginas';
import s from './game.module.css';
import n from './start.module.css';
import e from './miliga.module.css';

const MIOS = 'Mis formatos';
/** La carrera con ese formato puesto, sin guardarla: de acá salen las divisiones que se muestran. */
function previa(c: Career, cual: string | null, solo: number | null, clubes: boolean, later: boolean) {
    const pisos = cual ? pisosDe(c.sport, cual) : [], o = pisos.length ? usarFormato(c, pisos, solo !== null ? { solo, clubes: false } : { clubes }) : null;
    return { pisos, o, q: o && later ? rumbo(o) : null };
}
/** Usar en la carrera un formato que ya existe: los que se bajaron o se armaron, y los de cualquier liga del juego. Antes de guardarlo se ve cómo queda cada división. */
export default function Hechos({ c, i, later, onUse, onClose }: { c: Career; /** La división que se está cambiando. */ i: number; /** La temporada ya empezó: vale el año que viene. */ later: boolean; onUse: (c: Career) => void; onClose: () => void }) {
    const all = tops(c.sport, c.gender).filter((q) => !fixedForm(c.sport, q.id)), mios = all.filter((q) => q.own), de = [MIOS, ...PARTS.filter((p) => all.some((q) => !q.own && partOf(q.zone) === p))];
    const [part, setPart] = useState<string>(mios.length ? MIOS : partOf(c.real!.zone)), [cual, setCual] = useState<string | null>(null), [solo, setSolo] = useState(false), [clubes, setClubes] = useState(true);
    const l = cadena(c), enCadena = l.includes(i), una = solo || l.length < 2 || !enCadena, { pisos, o, q } = previa(c, cual, una ? i : null, clubes, later);
    const divs = o && (q?.divs ?? o.divs), ver = una ? [i] : l.slice(0, Math.max(pisos.length + 1, 1)), liga = cual ? leagueById(c.sport, cual) : null, nombre = (x: string) => x.split(', ')[0];
    const como = (k: number) => { const f = shapeOfTour(o!, k); return [f.conf ? `${f.conf.of.length} grupos` : f.laps > 1 ? 'Ida y vuelta' : 'Una vez', f.cruce ? 'Playoffs cruzados' : f.cut ? `Playoffs: ${f.cut}` : 'Sin playoffs', ...(f.dos ? ['Apertura y Clausura'] : []), ...(f.down ? [`Bajan ${f.down}`] : []), ...(f.acDown ? [`${f.acDown} a play-out`] : [])].join(' · '); };
    if (!liga || !o || !divs) { const aca = part === MIOS ? mios : all.filter((x) => !x.own && partOf(x.zone) === part);
        return <Sheet wide title="Formatos hechos" onClose={onClose}><div className={e.hechos}><Stepper label="De dónde" value={part} onChange={setPart} options={de.map((x) => ({ id: x, label: x }))} />
            {!aca.length ? <p className={s.note}>Todavía no tenés ninguno. Bajalos de la Comunidad, en Formatos, o armá el tuyo en Crear.</p>
                : <Hojas que={part} min={230} alto={54} className={n.spots} label="Formatos" items={aca.map((x) => <li key={x.id}><button type="button" onClick={() => setCual(x.id)}><EmblemMark emblem={emblemOf({ sport: c.sport, name: nombre(x.name), zone: x.zone })} size={36} /><span><strong>{nombre(x.name)}</strong><small>{x.own ? `${pisosDe(c.sport, x.id).length} divisiones` : x.zone}</small></span></button></li>)} />}</div></Sheet>; }
    return <Sheet wide title={nombre(liga.name)} onClose={onClose}><div className={e.hechos}>
        {enCadena && l.length > 1 && <div className={e.pares}><Stepper label="Se usa en" value={solo ? 'solo' : 'toda'} onChange={(v) => setSolo(v === 'solo')} options={[{ id: 'toda', label: 'Toda la liga' }, { id: 'solo', label: c.real!.tiers[i].name }]} />
            {!una && <Stepper label="Cantidad de clubes" value={clubes ? 'formato' : 'hoy'} onChange={(v) => setClubes(v === 'formato')} options={[{ id: 'formato', label: 'La del formato' }, { id: 'hoy', label: 'La de ahora' }]} />}</div>}
        <Hojas que={`ver-${cual}`} min={300} alto={54} className={n.rows} label="Cómo queda cada división" items={ver.map((k) => { const was = c.divs[k].length, now = divs[k].length; return <li key={k}><span><strong>{c.real!.tiers[k].name}</strong><small>{como(k)}</small></span><b>{was === now ? `${now} clubes` : `${was} → ${now}`}</b></li>; })} />
        <div className={e.usar}><p className={s.note}>{later ? `Vale desde la temporada ${c.season + 1}. Este año cambia solo quiénes suben y bajan.` : 'La temporada no empezó: vale enseguida.'}</p>
        <div className={s.actions}><button type="button" className={s.alt} onClick={() => setCual(null)}>Ver otros</button><button type="button" className={s.go} onClick={() => onUse(o)}>Usar este formato</button></div></div></div></Sheet>;
}
