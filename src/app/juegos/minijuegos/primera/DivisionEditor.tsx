/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { inventClub } from '@/features/primera/data/invent';
import { caben, COPAS, crosses, editOf, fixedForm as isFixed, isOwn, leagueById, LEAGUES, LEAST, originalLeague, OWN_DIVISION, partOf, PARTS, spotsIn, susCopas, systemOf, tops, zoneOf, type Fmt, type OwnDivision, type RealLeague } from '@/features/primera/data/leagues';
import { emblemOf } from '@/features/primera/data/emblems';
import { clamp, findClub, type Club, type Gender, type Sport } from '@/features/primera/data/model';
import { countryOf } from '@/features/primera/data/names';
import { cuts } from '@/features/primera/data/past';
import { calzar, MAX_PROPIAS } from '@/features/primera/season/mi-liga';
import { drawConf, fitConf } from '@/features/primera/season/real';
import CruceField from './Cruce';
import { LAND_NAME } from '@/features/primera/season/cupos';
import CopasDe from './Copas';
import { ConfMode, copaWhy, KoField } from './Formatos';
import { EmblemMark } from './emblem';
import { Cambian, Bonus, ComoSube, Descuento, Grupos, Torneos, Solapas } from './Medida';
import { Confirm, Cross, Sheet, Stepper } from './menu';
import { Hojas } from './paginas';
import { pasar } from './paso';
import { norm, TeamPicker } from './QuickMatch';
import Reparto from './Reparto';
import { at, confText, cutText } from './StartPlan';
import TeamEditor, { withSquad } from './TeamEditor';
import { Crest, useBack } from './ui';
import s from './game.module.css';
import m from './modes.module.css';
import n from './start.module.css';
import e from './miliga.module.css';

/** Los equipos y las divisiones armados a mano, y cómo se guardan. `busy`: en qué carrera se usa uno; mientras tanto no se borra. */
export interface Taller { teams: Club[]; divisions: OwnDivision[]; put: (q: { teams?: Club[]; divisions?: OwnDivision[] }) => void; busy: (id: string) => string | undefined }
/** Cuántas divisiones se guardan. */
const MAX_OWN = MAX_PROPIAS, MAX_EDITS = 20, FREE: never[] = [];
const code = () => Math.floor(Math.random() * 2 ** 31).toString(36);
const mark = (sport: Sport, d: { name: string; zone: string }, size = 46) => <EmblemMark emblem={emblemOf({ sport, name: d.name, zone: d.zone })} size={size} />;
const mean = (sport: Sport, id: string | null) => { const l = (id && leagueById(sport, id)?.clubs) || []; return l.length ? l.reduce((v, q) => v + (findClub(sport, q)?.level ?? 45), 0) / l.length : null; };
/** El nivel de los clubes inventados: algo menos que los de la liga de arriba, o en el medio de las dos. */
function levelAt(sport: Sport, d: OwnDivision): number { const up = mean(sport, d.up), down = mean(sport, d.down); return Math.round(clamp(up !== null && down !== null ? (up + down) / 2 : up !== null ? up - 5 : sport === 'rugby' ? 40 : 50, sport === 'rugby' ? 12 : 32, 90)); }
/** De qué país es la gente de esa zona. */
/** Las divisiones de su liga, de arriba para abajo. */
const deArriba = (sport: Sport, d: OwnDivision) => { const l = systemOf(sport, d.up ?? d.id).map((q) => ({ id: q.id, n: q.id === d.id ? d.clubs.length : q.clubs.length })); return l.some((q) => q.id === d.id) ? l : [...l, { id: d.id, n: d.clubs.length }]; };
function landAt(sport: Sport, zone: string): string { const l = LEAGUES[sport].find((q) => q.zone === zone && !q.own), id = l?.clubs[0]; return id ? countryOf(id, findClub(sport, id)?.group ?? 'club') : 'ARG'; }

/** Dónde va: primero la zona y después el lugar en la pirámide. */
function Where({ sport, gender, zone: first, only, onPick, onLeague, onBack }: { sport: Sport; gender: Gender; zone: string | null; /** Las ligas de las que puede colgar: las de una carrera. */ only?: string[]; onPick: (q: { zone: string; up: string | null; down: string | null }) => void; /** Para elegir una liga del juego y cambiarla, en vez de un lugar. */ onLeague?: (l: RealLeague) => void; onBack: () => void }) {
    const [zone, setZone] = useState(first), all = tops(sport, gender), parts = PARTS.filter((p) => all.some((q) => partOf(q.zone) === p)), [asked, setAsked] = useState<string>(first ? partOf(first) : 'Argentina'), part = parts.find((p) => p === asked) ?? parts[0];
    const back = () => (zone && !first ? setZone(null) : onBack()); useBack(back);
    const zones = [...new Set(all.filter((q) => partOf(q.zone) === part).map((q) => q.zone))], here = zone ? all.filter((q) => q.zone === zone) : [];
    return <section className={s.form}>
        <header className={s.bar}><button type="button" className={s.back} onClick={back}>Volver</button><h2>{onLeague ? '¿Qué liga querés editar?' : '¿Dónde va la división?'}</h2></header>
        {!zone ? <><Stepper label="Región" value={part} onChange={setAsked} options={parts.map((p) => ({ id: p, label: p }))} />
            <ul className={m.zones} aria-label="Zonas">{zones.map((z, i) => <li key={z} style={at(i)}><button type="button" onClick={() => pasar(() => setZone(z))}>{mark(sport, { name: all.find((q) => q.zone === z)!.name, zone: z })}<span><strong>{z}</strong><small>{all.filter((q) => q.zone === z).map((q) => q.name).join(', ')}</small></span></button></li>)}</ul></>
            : onLeague ? <><p className={s.lead}>{zone}</p>
                <ul className={n.spots}>{here.filter((q) => !isFixed(sport, q.id)).flatMap((q) => systemOf(sport, q.id)).filter((q) => !q.own).map((q, i) => <li key={q.id} style={at(i)}><button type="button" onClick={() => onLeague(q)}>{mark(sport, q, 40)}<span><strong>{q.name}</strong><small>{q.clubs.length} clubes{q.up && leagueById(sport, q.up) ? `. Asciende a ${leagueById(sport, q.up)!.name}` : ''}</small></span></button></li>)}</ul>
                {here.some((q) => isFixed(sport, q.id)) && <p className={s.note}>El Regional del Noroeste se juega en dos etapas y su formato es fijo: no se puede editar.</p>}</>
            : <><p className={s.lead}>{zone}. Elegí a qué liga asciende la tuya.</p>
                <ul className={n.spots}>{here.filter((q) => !isFixed(sport, q.id)).flatMap((q) => spotsIn(sport, q.id)).filter((q) => !only || only.includes(q.up.id)).map(({ up, down }, i) => <li key={`${up.id}-${down?.id ?? ''}`} style={at(i)}><button type="button" onClick={() => onPick({ zone, up: up.id, down: down?.id ?? null })}>{mark(sport, up, 40)}<span><strong>{down ? `Entre ${up.name} y ${down.name}` : `Debajo de ${up.name}`}</strong><small>{down ? `Asciende a ${up.name}. ${down.name} pasa a subir a la tuya.` : `Asciende a ${up.name}.`}</small></span></button></li>)}
                    {!only && <li style={at(8)}><button type="button" onClick={() => onPick({ zone, up: null, down: null })}>{mark(sport, { name: 'Liga', zone }, 40)}<span><strong>Una liga aparte</strong><small>No sube ni baja nadie. Después podés colgarle otras.</small></span></button></li>}</ul>
                {here.some((q) => isFixed(sport, q.id)) && <p className={s.note}>El Regional del Noroeste se juega en dos etapas y su formato es fijo: ahí no se pueden colgar divisiones.</p>}</>}
    </section>;
}

/** Cada club nuevo entra según su nivel: las ligas van del más fuerte al más flojo. */
const ordered = (was: string[], ids: string[], level: (id: string) => number) => ids.filter((id) => !was.includes(id)).reduce((l, id) => { const i = l.findIndex((q) => level(q) < level(id)); return i < 0 ? [...l, id] : [...l.slice(0, i), id, ...l.slice(i)]; }, ids.filter((id) => was.includes(id)).sort((a, b) => was.indexOf(a) - was.indexOf(b)));

/** Cómo se juega una liga: las conferencias, las vueltas y los playoffs, propios o cruzados con otra. Lo que no se toca queda automático. */
export function Formato({ sport, d, club, solo, ver, onChange }: { /** Qué mitad se ve: cómo es la tabla o cómo son los playoffs. */ ver: string; /** Una división de una liga que se está armando: sin cruces con otras. */ solo?: boolean; sport: Sport; d: OwnDivision; club: (id: string) => Club | undefined; onChange: (f: Fmt | undefined) => void }) {
    const [zoning, setZoning] = useState(false), f = d.fmt ?? {}, size = d.clubs.length, conf = f.conf ? fitConf(f.conf, d.clubs) : null, most = conf ? Math.min(...conf.of.map((z) => z.length)) : 0, options = [0, ...cuts(size)].filter((x) => !x || !conf || conf.mode === 'general' || x >= conf.of.length), cut = f.cut === undefined ? undefined : options.filter((x) => x <= f.cut!).at(-1) ?? 0;
    const put = (p: Partial<Fmt>) => { const q = Object.fromEntries(Object.entries({ ...f, ...p }).filter(([, v]) => v !== undefined && v !== null)) as Fmt; onChange(Object.keys(q).length ? q : undefined); };
    // Otra liga ya eligió cruzarse con esta: se cambia desde aquella.
    const back = f.cruce ? undefined : crosses(sport).get(d.id), from = back && leagueById(sport, back.with)?.fmt?.cruce?.with === d.id ? leagueById(sport, back.with) : undefined;
    return <div className={n.form}><h3>Cómo se juega</h3>
        {ver === 'tabla' && <>{(size >= 6 || conf) && <Grupos size={size} value={conf?.of.length ?? 0} onChange={(v) => put({ conf: v ? { ...drawConf(sport, d.clubs, v, conf?.cross ?? (v > 4 ? 0 : 1)), ...(!conf ? { mode: 'grupos' as const } : conf.mode ? { mode: conf.mode } : {}) } : undefined })} />}
        {conf && <><ConfMode conf={conf} onChange={(q) => put({ conf: q })} /><Stepper label="Contra cada una de las otras" value={String(Math.min(conf.cross, most))} onChange={(v) => put({ conf: { ...conf, cross: Number(v) } })} options={Array.from({ length: most + 1 }, (_, x) => ({ id: String(x), label: x ? `${x} ${x === 1 ? 'partido' : 'partidos'}` : 'Ninguno' }))} /><p className={s.note}>{confText(conf, f.laps ?? 2)}</p><div className={s.actions}><button type="button" className={s.alt} onClick={() => setZoning(true)}>Repartir los equipos</button></div></>}
        <Stepper label={conf ? 'Dentro de la conferencia' : 'Todos contra todos'} value={String(f.laps ?? '')} onChange={(v) => put({ laps: v ? (Number(v) as 1 | 2) : undefined, mas: undefined, top: undefined })} options={[{ id: '', label: 'Automático' }, { id: '1', label: 'Una vez' }, { id: '2', label: 'Ida y vuelta' }]} />
        {sport === 'rugby' && <Bonus value={f.bonus ?? 'cuatro'} onChange={(v) => put({ bonus: v === 'tres' ? v : undefined })} />}
        <Descuento ids={d.clubs} club={club} value={f.menos} onChange={(menos) => put({ menos: Object.keys(menos).length ? menos : undefined })} /></>}
        {ver === 'playoffs' && <>{!f.cruce && !from && <><Stepper label="Clasifican a playoffs" value={cut === undefined ? '' : String(cut)} onChange={(v) => put({ cut: v ? Number(v) : undefined })} options={[{ id: '', label: 'Automático' }, ...options.map((x) => ({ id: String(x), label: x ? `${x} de ${size}` : 'Sin playoffs' }))]} />
            <p className={s.note}>{cut === undefined ? (d.up ? 'Sin playoffs: asciende el primero de la tabla.' : 'Los primeros juegan los playoffs por el título.') : d.up && !cut ? 'Sin playoffs: asciende el primero de la tabla.' : cutText(cut)}{d.up && cut && !f.dos ? ' Asciende el que los gana.' : ''}</p>
            {d.up && !!cut && cut > 1 && !f.dos && <ComoSube value={f.sube ?? null} cut={cut} size={size} onChange={(v) => put({ sube: v ?? undefined })} />}
            {(cut ?? (d.up || size < 6 ? 0 : 4)) > 1 && !f.top && <Torneos value={!!f.dos} onChange={(v) => put({ dos: v || undefined, ...(v ? { sube: undefined } : {}) })} />}
            <KoField cut={cut ?? (d.up || size < 6 ? 0 : 4)} conf={conf} value={f.ko} onChange={(ko) => put({ ko })} /></>}
        {from ? <p className={s.note}>{`Cruza los playoffs con ${from.name}. Se cambia desde esa liga.`}</p> : !solo && !isFixed(sport, d.id) && size >= 2 && <CruceField sport={sport} league={d.id} zone={d.zone} gender={d.gender} up={d.up} size={size} value={f.cruce ?? null} onChange={(q) => put({ cruce: q })} />}</>}
        {zoning && conf && <Sheet wide title="Repartir los equipos" onClose={() => setZoning(false)}><Reparto min={2} groups={conf.of.map((z, i) => ({ name: conf.names[i], ids: z }))} club={club} hint="Tocá un equipo y después la conferencia a la que va." onChange={(g) => put({ conf: { ...conf, of: g.map((z) => z.ids) } })} /></Sheet>}
    </div>;
}

/** Armar una división o cambiar una liga del juego: el lugar, los clubes y la copa que comparte. */
function Form({ sport, start, taller, onSave, onReset, onBack }: { sport: Sport; start: OwnDivision; taller: Taller; onSave: (d: OwnDivision) => void; /** Deja la liga del juego como venía. */ onReset?: () => void; onBack: () => void }) {
    const [d, setD] = useState(start), [hoja, setHoja] = useState(start.name ? 'clubes' : 'forma'), [moving, setMoving] = useState(false), [club, setClub] = useState<Club | null>(null), [sheet, setSheet] = useState<'clubes' | 'salir' | 'original' | null>(null), real = originalLeague(sport, start.id), kids = real ? LEAGUES[sport].filter((q) => q.up === real.id) : [];
    const hermanas = d.up ? LEAGUES[sport].filter((q) => q.up === d.up && q.id !== d.id && q.id !== d.down).length : 0, lleno = d.clubs.length >= caben(d.fmt);
    const dirty = JSON.stringify(d) !== JSON.stringify(start), leave = () => (dirty ? setSheet('salir') : onBack()); useBack(moving || club || sheet ? null : leave);
    const put = (p: Partial<OwnDivision>) => setD((q) => ({ ...q, ...p })), up = d.up ? leagueById(sport, d.up) : undefined, down = d.down ? leagueById(sport, d.down) : undefined, find = (id: string) => taller.teams.find((q) => q.id === id) ?? findClub(sport, id);
    const flip = (id: string) => setD((q) => ({ ...q, clubs: q.clubs.includes(id) ? q.clubs.filter((x) => x !== id) : q.clubs.length < caben(q.fmt) ? [...q.clubs, id] : q.clubs }));
    const fresh = (taken: Club[]) => inventClub(sport, d.gender, landAt(sport, d.zone), levelAt(sport, d) + Math.round(Math.random() * 6 - 3), code(), [...taller.teams, ...taken].map((q) => q.name));
    const fill = () => { const made: Club[] = []; while (d.clubs.length + made.length < 8) made.push(fresh(made)); taller.put({ teams: [...taller.teams, ...made] }); put({ clubs: [...d.clubs, ...made.map((q) => q.id)] }); };
    const playing = taller.busy(d.id), corta = real && systemOf(sport, d.id).find((q) => q.id !== d.id && q.clubs.some((id) => d.clubs.includes(id)) && q.clubs.filter((id) => !d.clubs.includes(id)).length < LEAST), why = !d.name.trim() ? 'Falta el nombre' : LEAGUES[sport].some((l) => l.id !== d.id && l.zone === d.zone && norm(l.name) === norm(d.name.trim())) ? 'Ya hay una liga con ese nombre' : d.clubs.length < LEAST ? `Hacen falta ${LEAST} clubes` : d.clubs.length > caben(d.fmt) ? `Sin grupos entran hasta ${caben()} clubes` : corta ? `${corta.name} se queda con menos de ${LEAST} clubes` : COPAS.reduce<string | null>((w, k) => w ?? copaWhy(d[k]), null);
    const save = () => onSave({ ...d, name: d.name.trim(), ...(real ? { clubs: ordered(real.clubs, d.clubs, (id) => find(id)?.level ?? 0) } : {}), ...susCopas(d, (q) => ({ ...q, name: q.name.trim() })), fmt: calzar(d.fmt, d.clubs) });
    if (moving) return <Where sport={sport} gender={d.gender} zone={null} onBack={() => pasar(() => setMoving(false), true)} onPick={(q) => pasar(() => { put(q); setMoving(false); })} />;
    if (club) return <TeamEditor sport={sport} start={club} teams={taller.teams} leagues={FREE} onChange={(teams) => { taller.put({ teams }); if (!d.clubs.includes(club.id)) flip(club.id); }} onBack={() => pasar(() => setClub(null), true)} />;
    return <section className={`${s.form} ${n.wide}`}>
        <header className={s.bar}><button type="button" className={s.back} onClick={leave}>Volver</button>{mark(sport, { name: d.name || 'Liga', zone: d.zone }, 40)}<h2>{d.name.trim() || (real ? real.name : 'División nueva')}</h2><Solapas label="Qué ver" value={hoja} onChange={setHoja} options={[{ id: 'clubes', label: 'Clubes' }, { id: 'forma', label: 'La liga' }, { id: 'tabla', label: 'Tabla' }, { id: 'playoffs', label: 'Playoffs' }, { id: 'copas', label: 'Copas' }]} /><button type="button" className={`${s.go} ${n.save}`} disabled={!!why} onClick={save}>{why ?? 'Guardar'}</button></header>
        {hoja === 'forma' ? <div className={s.cols}>
                <div className={n.form}><label className={n.field}>{real ? 'Nombre de la liga' : 'Nombre de la división'}<input value={d.name} maxLength={32} onChange={(e) => put({ name: e.target.value })} /></label>
                {playing && <p className={s.note}>Se juega en {playing}. Los clubes que cambies acá valen para las carreras nuevas. En esa se cambian desde Editar.</p>}
                {onReset && <div className={s.actions}><button type="button" className={s.alt} onClick={() => setSheet('original')}>Volver a la original</button></div>}</div>
                <div className={n.form}><h3>Ascensos y descensos</h3>
                    <p className={s.note}>{d.zone}. {up ? `Asciende a ${up.name}.` : 'Es una liga aparte: no sube ni baja nadie.'}{down ? ` ${down.name} asciende a esta.` : ''}{kids.length > 0 && ` Ascienden a esta: ${kids.map((q) => q.name).join(', ')}.`}</p>
                    {up && (hermanas ? <p className={s.note}>{`Varias ligas ascienden a ${up.name}: de cada una sube el campeón.`}</p> : <Cambian label="Suben y bajan" swap={d.swap} ac={d.ac ?? 0} onChange={put} />)}
                    {!real && <div className={s.actions}><button type="button" className={s.alt} onClick={() => pasar(() => setMoving(true))}>Cambiar el lugar</button></div>}</div></div>
            : hoja === 'copas' ? <CopasDe sport={sport} league={{ id: d.id, zone: d.zone, gender: d.gender, clubs: d.clubs }} name={d.name.trim() || undefined} tiers={deArriba(sport, d)} pais={LAND_NAME[landAt(sport, d.zone)] ?? 'Nacional'} premio={!d.up && sport === 'rugby' && d.gender === 'm'} value={d} onChange={(k, q) => setD((x) => { const y = { ...x }; if (q) y[k] = q; else delete y[k]; return y; })} />
            : hoja === 'tabla' || hoja === 'playoffs' ? <div className={e.dos}>
                <Formato ver={hoja} sport={sport} d={d} club={(id) => find(id) ?? undefined} onChange={(fmt) => setD((q) => { const { fmt: _f, ...rest } = q; void _f; return fmt ? { ...rest, fmt } : rest; })} />
            </div>
            : <Hojas alta que="clubes" min={290} alto={50} className={`${n.teams} ${n.pairs}`} label="Clubes" head={<><h3>Clubes: {d.clubs.length}</h3><button type="button" className={s.alt} disabled={lleno} onClick={() => pasar(() => setClub(withSquad(sport, fresh([]))))}>Crear un club</button><button type="button" className={s.alt} disabled={lleno} onClick={() => setSheet('clubes')}>Elegir clubes</button>{d.clubs.length < 8 && <button type="button" className={s.alt} onClick={fill}>Completar con inventados</button>}</>}
                items={d.clubs.length > 0 ? d.clubs.map((id, i) => { const t = find(id), own = t?.group === 'propio'; return <li key={id} style={at(i)}><button type="button" disabled={!own} onClick={() => pasar(() => setClub(withSquad(sport, t!)))}>{t && <Crest id={id} name={t.name} kit={t.kit} size={32} />}<span>{t?.name ?? 'Equipo borrado'}<small>{own ? 'Tuyo: tocalo para editarlo' : zoneOf(id)}</small></span><b>{t?.level}</b></button><button type="button" aria-label={`Sacar a ${t?.name ?? 'equipo borrado'}`} onClick={() => flip(id)}><Cross /></button></li>; })
                    : [<li key="nada"><p className={s.note}>Podés crear los clubes uno por uno, elegir los que ya existen o completar con clubes inventados y después cambiarles el nombre, el escudo y la camiseta. Los jugadores son inventados, con apellidos del lugar.</p></li>]} />}
        {sheet === 'clubes' && <Sheet wide title="Elegir clubes" onClose={() => setSheet(null)}><div className={n.sumar}><p className={s.note}>{real ? 'Un club que ya juega en otra división de esa pirámide se pasa a esta.' : 'Un club que ya juega en esa pirámide se pasa a la división nueva.'}</p><TeamPicker sport={sport} gender={d.gender} own={taller.teams} skip="sel" value={d.clubs} onPick={(t) => flip(t.id)} /></div></Sheet>}
        {sheet === 'original' && onReset && <Confirm danger title={`Volver a la original: ${real!.name}`} text="Vuelven su nombre, sus clubes, sus ascensos, su formato y sus copas. Los clubes que creaste quedan en Mis equipos." yes="Volver a la original" onYes={onReset} onClose={() => setSheet(null)} />}
        {sheet === 'salir' && <Confirm title="Hay cambios sin guardar" yes={why ?? 'Guardar'} off={!!why} no="Descartar los cambios" onYes={save} onNo={onBack} onClose={() => setSheet(null)} />}
    </section>;
}

/** Cambiar las ligas del juego y crear divisiones: cuelgan de una liga real o van aparte, y se juegan en el Modo carrera. */
export default function DivisionEditor({ sport, taller, near, open, onMade, onBack }: { sport: Sport; taller: Taller; /** La liga que se cambia, para ir derecho a ella: al guardar o volver, se sale. */ open?: string; /** Abierto desde una carrera: arranca en su zona, y al guardar vuelve. */ near?: { zone: string; gender: Gender; only: string[] }; onMade?: (d: OwnDivision) => void; onBack: () => void }) {
    const [gender, setGender] = useState<Gender>(near?.gender ?? (sport === 'hockey' ? 'f' : 'm')), [step, setStep] = useState<'lista' | 'lugar' | 'liga'>(near ? 'lugar' : 'lista'), [on, setOn] = useState<OwnDivision | null>(() => { const q = open ? leagueById(sport, open) : undefined; return !q ? null : isOwn(q.id) ? taller.divisions.find((d) => d.id === q.id) ?? null : editOf(q); }), [gone, setGone] = useState<OwnDivision | null>(null), l = taller.divisions;
    const close = () => pasar(() => { setOn(null); setStep('lista'); if (near || open) onBack(); }, true); useBack(on || step !== 'lista' || gone ? null : onBack);
    /** Un club que se suma a una división deja la otra de esa misma liga armada a mano. */
    const sinRepetir = (all: OwnDivision[], d: OwnDivision) => { const same = new Set(systemOf(sport, d.id).filter((q) => q.own && q.id !== d.id).map((q) => q.id)); return all.map((q) => { const rest = same.has(q.id) ? q.clubs.filter((id) => !d.clubs.includes(id)) : q.clubs; return rest.length < q.clubs.length && rest.length >= LEAST ? { ...q, clubs: rest } : q; }); };
    /** Una liga del juego se guarda última, que es la que manda; si quedó igual que la original, no se guarda nada. */
    const same = (d: OwnDivision) => { const q = originalLeague(sport, d.id), key = (x: OwnDivision) => JSON.stringify([x.name, x.swap, x.ac, x.clubs, x.cup, x.inter, x.fmt]); return !!q && key(editOf(q)) === key(d); }, reset = (id: string) => taller.put({ divisions: l.filter((q) => q.id !== id) });
    const save = (d: OwnDivision) => { const was = l.some((q) => q.id === d.id); taller.put({ divisions: !isOwn(d.id) ? [...l.filter((q) => q.id !== d.id), ...(same(d) ? [] : [d])] : was ? sinRepetir(l.map((q) => (q.id === d.id ? d : q)), d) : [...l, d] }); onMade?.(d); close(); };
    if (on) return <Form key={on.id} sport={sport} start={on} taller={taller} onSave={save} onReset={!isOwn(on.id) && l.some((q) => q.id === on.id) ? () => { reset(on.id); close(); } : undefined} onBack={close} />;
    if (step === 'liga') return <Where sport={sport} gender={gender} zone={null} onBack={() => pasar(() => setStep('lista'), true)} onPick={() => {}} onLeague={(q) => pasar(() => setOn(editOf(q)))} />;
    if (step === 'lugar') return <Where sport={sport} gender={gender} only={near?.only} zone={near?.zone ?? null} onBack={() => (near ? onBack() : pasar(() => setStep('lista'), true))} onPick={(q) => pasar(() => setOn({ id: `${OWN_DIVISION}${code()}`, name: '', gender, swap: 1, clubs: [], ...q }))} />;
    const full = l.filter((q) => isOwn(q.id)).length >= MAX_OWN, lots = l.filter((q) => !isOwn(q.id)).length >= MAX_EDITS, hangs = gone && l.some((q) => q.up === gone.id || q.down === gone.id), used = gone && taller.busy(gone.id);
    return <section className={s.form}>
        <header className={s.bar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>Ligas y divisiones</h2></header>
        {l.length > 0 ? <ul className={s.saves}>{l.map((d, i) => <li key={d.id} style={at(i)}><button type="button" onClick={() => pasar(() => setOn(isOwn(d.id) ? d : editOf(leagueById(sport, d.id)!)))}>{mark(sport, d, 42)}<strong>{d.name}</strong><small>{d.zone}, {d.clubs.length} clubes{d.up && leagueById(sport, d.up) ? `. Asciende a ${leagueById(sport, d.up)!.name}` : ''}</small></button>{isOwn(d.id) ? <button type="button" className={s.erase} aria-label={`Borrar ${d.name}`} onClick={() => setGone(d)}>Borrar</button> : <button type="button" className={s.erase} aria-label={`Volver a la original: ${d.name}`} onClick={() => setGone(d)}>Volver a la original</button>}</li>)}</ul>
            : <p className={s.lead}>Cambiale el nombre, los clubes y los ascensos a cualquier liga del juego. Sumá una división a una liga real, en Córdoba, en Uruguay o donde quieras, o armá una liga nueva. Creás los clubes, elegís a cuál se asciende y quién baja, y podés armarle conferencias, playoffs cruzados con otra liga, una copa en común o una copa internacional. Después la jugás en el Modo carrera.</p>}
        <Stepper label="Rama" value={gender} onChange={(g) => setGender(g as Gender)} options={[{ id: 'f', label: 'Femenino' }, { id: 'm', label: 'Masculino' }]} />
        <div className={s.actions}><button type="button" className={s.go} disabled={lots} onClick={() => pasar(() => setStep('liga'))}>{lots ? `Hasta ${MAX_EDITS} ligas cambiadas` : 'Editar una liga del juego'}</button>
        <button type="button" className={s.alt} disabled={full} onClick={() => pasar(() => setStep('lugar'))}>{full ? `Hasta ${MAX_OWN} divisiones` : 'Crear una división'}</button></div>
        {gone && !isOwn(gone.id) ? <Confirm danger title={`Volver a la original: ${gone.name}`} text="Vuelven su nombre, sus clubes, sus ascensos, su formato y sus copas. Los clubes que creaste quedan en Mis equipos." yes="Volver a la original" onYes={() => { reset(gone.id); setGone(null); }} onClose={() => setGone(null)} /> : gone && (hangs || used ? <Sheet title="No se puede borrar" onClose={() => setGone(null)}><p>{used ? `Se juega en ${used}.` : 'Hay otra división tuya enganchada a esta. Mudala o borrala primero.'}</p></Sheet>
            : <Confirm danger title={`Borrar ${gone.name}`} text="Los clubes quedan en Mis equipos. La división no se puede recuperar." yes="Borrar para siempre" onYes={() => { taller.put({ divisions: l.filter((q) => q.id !== gone.id) }); setGone(null); }} onClose={() => setGone(null)} />)}
    </section>;
}
