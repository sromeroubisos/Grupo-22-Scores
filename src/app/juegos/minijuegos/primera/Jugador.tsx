/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import type { Armado } from '@/features/primera/data/base';
import { conEdad, conHabilidad, conValoracion, creados, enPuesto, MAX, MIN, nuevoJugador, paisDe, ponerJugador, sacarJugador, TOPE } from '@/features/primera/data/creado';
import { CLUBS, HAIR, lum, nameOf, otroPuesto, ovr, POS_LABEL, POSITIONS, SKILL_KEYS, skillLabel, SKIN, type Club, type Gender, type Player, type Pos, type Sport } from '@/features/primera/data/model';
import { caraCon, faceOf, lookOf, type Face as Rasgos } from '@/features/primera/data/faces';
import { countryOf } from '@/features/primera/data/names';
import Face from './Face';
import { Arrow, Confirm, Rail, Sheet, Stepper, type IconName } from './menu';
import { PlayerCard } from './PackOpening';
import { TeamPicker } from './QuickMatch';
import { Crest, Dial, Flag, useBack } from './ui';
import s from './game.module.css';
import k from './menu.module.css';
import c from './crear.module.css';

type Listas = Pick<Armado, 'edits' | 'teams'>;
type Part = 'datos' | 'juego' | 'cara';
const PARTS: { id: Part; label: string; icon: IconName }[] = [{ id: 'datos', label: 'Datos', icon: 'ajustes' }, { id: 'juego', label: 'Juego', icon: 'ranking' }, { id: 'cara', label: 'Cara', icon: 'camiseta' }];
const azar = () => Math.floor(Math.random() * 2 ** 31);

/** Crear un jugador y ponerlo en un club: juega en todos los modos que usen a ese club. */
export default function Jugador({ sport, q, fav, onChange, onBack }: { sport: Sport; /** Lo armado a mano: ahí viven los creados. */ q: Listas; /** El club que se propone. */ fav?: Club; onChange: (q: Listas) => void; onBack: () => void }) {
    const gender: Gender = sport === 'hockey' ? 'f' : 'm', first = () => fav ?? CLUBS[sport].filter((x) => x.gender === gender && x.group !== 'sel').sort((a, b) => b.level - a.level)[0];
    const nuevo = () => { const club = first(); return { club, p: nuevoJugador(sport, club, sport === 'rugby' ? 'AP' : 'DL', azar()), was: null as string | null }; };
    // Si todavía no hay ninguno, se entra derecho a crearlo.
    const all = creados(q), [on, setOn] = useState<{ club: Club; p: Player; was: string | null } | null>(() => (all.length ? null : nuevo())), [said, setSaid] = useState('');
    if (on) return <Ficha key={on.p.id} sport={sport} start={on} own={q.teams} onSave={(club, p) => { const n = ponerJugador(sport, q, club, p); if (!n) return false; onChange(n); setSaid(`${nameOf(p)} ya juega en ${club.name}.`); setOn(null); return true; }} onRemove={on.was ? () => { onChange(sacarJugador(sport, q, on.p.id)); setSaid(`${on.was} salió de ${on.club.name}.`); setOn(null); } : undefined} onBack={() => { if (all.length) setOn(null); else onBack(); }} />;
    return <section className={s.form}>
        <header className={s.bar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>Crear un jugador</h2></header>
        {said && <p className={s.done} role="status">{said}</p>}
        {all.length > 0 && <ul className={s.saves}>{all.map(({ club, p }) => <li key={p.id}><button type="button" onClick={() => { setSaid(''); setOn({ club, p, was: nameOf(p) }); }}><Crest id={club.id} name={club.name} kit={club.kit} size={40} /><strong>{nameOf(p)}</strong><small>{POS_LABEL[p.pos]} · {club.name} · {ovr(p)}</small></button></li>)}</ul>}
        <p className={s.note}>Es titular en los partidos, las copas, las ligas y las carreras nuevas con su club. Una carrera ya empezada sigue con el plantel que tenía.</p>
        <button type="button" className={s.go} onClick={() => { setSaid(''); setOn(nuevo()); }}>Crear un jugador</button>
    </section>;
}

/** La ficha: la carta a la vista y, al lado, lo que se cambia. */
function Ficha({ sport, start, own, onSave, onRemove, onBack }: { sport: Sport; start: { club: Club; p: Player; /** Cómo se llama, si ya existía. */ was: string | null }; own: Club[]; /** Falso si en ese plantel no entra nadie más. */ onSave: (club: Club, p: Player) => boolean; onRemove?: () => void; onBack: () => void }) {
    const [p, setP] = useState(start.p), [club, setClub] = useState(start.club), [part, setPart] = useState<Part>('datos'), [pick, setPick] = useState<'club' | 'pais' | null>(null), [ask, setAsk] = useState<'salir' | 'borrar' | null>(null), [full, setFull] = useState(false), [giro, setGiro] = useState(0);
    const female = club.gender === 'f', rasgos = faceOf(lookOf(p), female), peinar = (q: Partial<Pick<Rasgos, 'hair' | 'beard'>>) => { const look = lookOf(p), f = caraCon(look, female, q); if (f !== null) setP({ ...p, look: { ...look, f } }); };
    /** Los peinados que ese pelo admite: el enrulado no sale en un rubio. */
    const peinados = (female ? [[0, 'Suelto'], [2, 'Recogido']] : [[0, 'Con flequillo'], [1, 'Para atrás'], ...(lum(p.look.hair) > 0.3 ? [] : [[2, 'Enrulado']]), [3, 'Rapado'], [4, 'Pelado']]).map(([id, label]) => ({ id: String(id), label: String(label) }));
    const land = p.from ?? paisDe(start.club), dirty = JSON.stringify([p, club.id]) !== JSON.stringify([start.p, start.club.id]), leave = () => (dirty ? setAsk('salir') : onBack());
    useBack(ask || pick ? null : leave);
    const nation = CLUBS[sport].find((x) => x.group === 'sel' && x.gender === club.gender && countryOf(x.id, 'sel') === land), v = ovr(p), name = { ...p, last: p.last || '—' };
    // En las mujeres el peinado es otro: al pasar de una rama a la otra cambia la cara.
    const join = (to: Club) => { setFull(false); setPick(null); setClub(to); setP((x) => ({ ...x, from: land, ...(to.gender !== club.gender ? { look: { ...x.look, style: to.gender === 'f' ? 3 : 1 } } : {}) })); };
    const why = !p.last.trim() ? 'Falta el apellido' : full ? 'Ese plantel está completo' : null, save = () => { if (!onSave(club, { ...p, first: p.first.trim(), last: p.last.trim(), from: land })) { setAsk(null); setFull(true); } };
    const tones = (label: string, list: string[], at: string, put: (x: string) => void) => <div data-todo><p className={c.rotulo} aria-hidden="true">{label}</p><div className={c.tonos} role="radiogroup" aria-label={label}>{[...new Set(list)].map((x, i) => <button key={x} type="button" role="radio" aria-checked={x === at} aria-label={`${label} ${i + 1}`} style={{ background: x }} onClick={() => put(x)} />)}</div></div>;
    return <section className={k.hub}>
        <header className={k.hubBar}><button type="button" className={s.back} onClick={leave}>Volver</button><h2>{start.was ?? 'Jugador nuevo'}<small>{POS_LABEL[p.pos]} · {club.name}</small></h2>
            <button type="button" className={`${s.go} ${k.save}`} disabled={!!why} onClick={save}>{why ?? 'Guardar'}</button></header>
        <Rail<Part> label="Partes del jugador" value={part} onChange={setPart} items={PARTS} />
        <div key={part} className={k.pane}><div className={c.ficha} data-parte={part}>
            {part === 'juego' ? <div className={c.carta} aria-hidden="true"><PlayerCard c={{ sport, gender: club.gender, you: club }} p={{ ...name, club: club.id }} /></div>
                : <div className={c.parado}><button type="button" aria-label="Girar a la izquierda" onClick={() => setGiro(giro - 1)}><Arrow back /></button><Face shot={part === 'cara' ? 'busto' : 'cuerpo'} grande={part === 'cara'} sport={sport} female={female} kit={club.kit} p={p} num={8} giro={(giro * Math.PI) / 4} /><button type="button" aria-label="Girar a la derecha" onClick={() => setGiro(giro + 1)}><Arrow /></button></div>}
            <div className={c.campos}>
                {part === 'datos' && <>
                    <label>Nombre de pila<input value={p.first} maxLength={18} autoComplete="off" onChange={(e) => setP({ ...p, first: e.target.value })} /></label>
                    <label>Apellido<input value={p.last} maxLength={18} autoComplete="off" onChange={(e) => setP({ ...p, last: e.target.value })} /></label>
                    <Stepper label="Posición" value={p.pos} onChange={(x) => setP({ ...enPuesto(p, x as Pos), pos2: null })} options={POSITIONS[sport].map((x) => ({ id: x, label: POS_LABEL[x] }))} />
                    {p.pos !== 'AR' && <Stepper label="También juega de" value={otroPuesto(p) ?? ''} onChange={(x) => setP({ ...p, pos2: (x || null) as Pos | null })} options={[{ id: '', label: 'Ningún otro puesto' }, ...POSITIONS[sport].filter((x) => x !== p.pos && x !== 'AR').map((x) => ({ id: x, label: POS_LABEL[x] }))]} />}
                    <div className={c.elige}><span>Club</span><button type="button" onClick={() => setPick('club')}><Crest id={club.id} name={club.name} kit={club.kit} size={30} /><span>{club.name}</span><Arrow /></button></div>
                    <Dial label={`Edad: ${p.age}`} min={17} max={40} step={1} value={p.age} lo="17" hi="40" onChange={(x) => setP(conEdad(p, x))} />
                    <div className={c.elige}><span>País</span><button type="button" onClick={() => setPick('pais')}>{nation && <Flag id={nation.id} h={20} />}<span>{nation?.name ?? 'Argentina'}</span><Arrow /></button></div>
                    {full && <p className={s.note} role="alert">En ese plantel ya hay {TOPE} jugadores. Elegí otro club.</p>}
                    {onRemove && <p data-todo><button type="button" className={s.alt} onClick={() => setAsk('borrar')}>Sacarlo del club</button></p>}
                </>}
                {part === 'juego' && <>
                    <div data-todo><Dial label={`Valoración: ${v}`} min={20} max={99} step={1} value={v} lo="Barrio" hi="Clase mundial" onChange={(x) => setP(conValoracion(p, x))} /></div>
                    <ul className={k.six}>{SKILL_KEYS.map((x) => <li key={x}><span>{skillLabel(sport, p.pos, x)}</span><button type="button" aria-label={`Bajar ${skillLabel(sport, p.pos, x)}`} disabled={p.sk[x] <= MIN} onClick={() => setP(conHabilidad(p, x, p.sk[x] - 1))}>−</button><b aria-live="polite">{p.sk[x]}</b><button type="button" aria-label={`Subir ${skillLabel(sport, p.pos, x)}`} disabled={p.sk[x] >= MAX} onClick={() => setP(conHabilidad(p, x, p.sk[x] + 1))}>+</button></li>)}</ul>
                </>}
                {part === 'cara' && <>
                    {tones('Piel', SKIN, p.look.skin, (skin) => setP({ ...p, look: { ...p.look, skin } }))}
                    {tones('Pelo', HAIR, p.look.hair, (hair) => setP({ ...p, look: { ...p.look, hair } }))}
                    <Stepper label="Peinado" value={String(rasgos.hair)} onChange={(x) => peinar({ hair: Number(x) as Rasgos['hair'] })} options={peinados} />
                    {!female && <Stepper label="Barba" value={String(rasgos.beard)} onChange={(x) => peinar({ beard: Number(x) as Rasgos['beard'] })} options={['Sin barba', 'De unos días', 'Completa', 'Bigote', 'Chivita'].map((label, i) => ({ id: String(i), label }))} />}
                    <p data-todo><button type="button" className={s.alt} onClick={() => setP({ ...p, look: { ...p.look, f: azar() } })}>Otra cara y otro peinado</button></p>
                </>}
            </div></div></div>
        {pick === 'club' && <Sheet wide title="¿En qué club juega?" onClose={() => setPick(null)}><TeamPicker sport={sport} gender={club.gender} own={own} value={club.id} skip="sel" onPick={join} /></Sheet>}
        {pick === 'pais' && <Sheet wide title="¿De qué país es?" onClose={() => setPick(null)}><TeamPicker sport={sport} gender={club.gender} own={[]} only="sel" value={nation?.id} onPick={(x) => { setP({ ...p, from: countryOf(x.id, 'sel') }); setPick(null); }} /></Sheet>}
        {ask === 'salir' && <Confirm title="Hay cambios sin guardar" yes={why ?? 'Guardar'} off={!!why} no="Descartar los cambios" onYes={save} onNo={onBack} onClose={() => setAsk(null)} />}
        {ask === 'borrar' && <Confirm danger title={`Sacar a ${start.was}`} text="Se borra el jugador. No se puede deshacer." yes="Borrar para siempre" onYes={onRemove!} onClose={() => setAsk(null)} />}
    </section>;
}
