/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { inventClub } from '@/features/primera/data/invent';
import { editOf, isOwn, leagueById, LEAGUES, LEAST, originalLeague, OWN_DIVISION, partOf, PARTS, spotsIn, systemOf, tops, zoneOf, type OwnDivision, type RealLeague } from '@/features/primera/data/leagues';
import { emblemOf } from '@/features/primera/data/emblems';
import { clamp, findClub, type Club, type Gender, type Sport } from '@/features/primera/data/model';
import { countryOf } from '@/features/primera/data/names';
import { MAX_DIVISION } from '@/features/primera/season/club';
import { EmblemMark } from './emblem';
import { Confirm, Cross, Sheet, Stepper } from './menu';
import { pasar } from './paso';
import { norm, TeamPicker } from './QuickMatch';
import { at } from './StartPlan';
import TeamEditor, { withSquad } from './TeamEditor';
import { Crest, useBack } from './ui';
import s from './game.module.css';
import m from './modes.module.css';
import n from './start.module.css';

/** Los equipos y las divisiones armados a mano, y cómo se guardan. `busy`: en qué carrera se usa uno; mientras tanto no se borra. */
export interface Taller { teams: Club[]; divisions: OwnDivision[]; put: (q: { teams?: Club[]; divisions?: OwnDivision[] }) => void; busy: (id: string) => string | undefined }
/** Cuántas divisiones se guardan. */
const MAX_OWN = 12, MAX_EDITS = 20, FREE: never[] = [];
const code = () => Math.floor(Math.random() * 2 ** 31).toString(36);
/** El Regional del Noroeste se arma cada año con dos etapas: no se le cuelga nada. */
const isFixed = (sport: Sport, id: string) => systemOf(sport, id)[0]?.id === 'ar-noa-a';
const mark = (sport: Sport, d: { name: string; zone: string }, size = 46) => <EmblemMark emblem={emblemOf({ sport, name: d.name, zone: d.zone })} size={size} />;
const mean = (sport: Sport, id: string | null) => { const l = (id && leagueById(sport, id)?.clubs) || []; return l.length ? l.reduce((v, q) => v + (findClub(sport, q)?.level ?? 45), 0) / l.length : null; };
/** El nivel de los clubes inventados: algo menos que los de la liga de arriba, o en el medio de las dos. */
function levelAt(sport: Sport, d: OwnDivision): number { const up = mean(sport, d.up), down = mean(sport, d.down); return Math.round(clamp(up !== null && down !== null ? (up + down) / 2 : up !== null ? up - 5 : sport === 'rugby' ? 40 : 50, sport === 'rugby' ? 12 : 32, 90)); }
/** De qué país es la gente de esa zona. */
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

/** Elegir ligas, para la copa en común. Primero las de la misma zona. */
function Leagues({ sport, d, value, onFlip }: { sport: Sport; d: OwnDivision; value: string[]; onFlip: (id: string) => void }) {
    const [q, setQ] = useState(''), all = LEAGUES[sport].filter((l) => l.gender === d.gender && l.id !== d.id), found = all.filter((l) => (q ? norm(`${l.name} ${l.zone}`).includes(norm(q)) : l.zone === d.zone || value.includes(l.id) || !l.up)).sort((a, b) => Number(b.zone === d.zone) - Number(a.zone === d.zone)).slice(0, 40);
    return <div className={n.sumar}><input type="search" className={n.search} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar una liga o una zona" aria-label="Buscar una liga o una zona" />
        <ul className={n.teams}>{found.map((l, i) => <li key={l.id} style={at(i)}><button type="button" aria-pressed={value.includes(l.id)} onClick={() => onFlip(l.id)}>{mark(sport, l, 34)}<span>{l.name}<small>{l.zone}, {l.clubs.length} clubes</small></span></button></li>)}</ul>{!found.length && <p className={s.empty}>No hay ligas con ese nombre.</p>}</div>;
}

/** Cada club nuevo entra según su nivel: las ligas van del más fuerte al más flojo. */
const ordered = (was: string[], ids: string[], level: (id: string) => number) => ids.filter((id) => !was.includes(id)).reduce((l, id) => { const i = l.findIndex((q) => level(q) < level(id)); return i < 0 ? [...l, id] : [...l.slice(0, i), id, ...l.slice(i)]; }, ids.filter((id) => was.includes(id)).sort((a, b) => was.indexOf(a) - was.indexOf(b)));

/** Armar una división o cambiar una liga del juego: el lugar, los clubes y la copa que comparte. */
function Form({ sport, start, taller, onSave, onReset, onBack }: { sport: Sport; start: OwnDivision; taller: Taller; onSave: (d: OwnDivision) => void; /** Deja la liga del juego como venía. */ onReset?: () => void; onBack: () => void }) {
    const [d, setD] = useState(start), [moving, setMoving] = useState(false), [club, setClub] = useState<Club | null>(null), [sheet, setSheet] = useState<'clubes' | 'copa' | 'salir' | 'original' | null>(null), real = originalLeague(sport, start.id), kids = real ? LEAGUES[sport].filter((q) => q.up === real.id) : [];
    const dirty = JSON.stringify(d) !== JSON.stringify(start), leave = () => (dirty ? setSheet('salir') : onBack()); useBack(moving || club || sheet ? null : leave);
    const put = (p: Partial<OwnDivision>) => setD((q) => ({ ...q, ...p })), up = d.up ? leagueById(sport, d.up) : undefined, down = d.down ? leagueById(sport, d.down) : undefined, find = (id: string) => taller.teams.find((q) => q.id === id) ?? findClub(sport, id);
    const flip = (id: string) => setD((q) => ({ ...q, clubs: q.clubs.includes(id) ? q.clubs.filter((x) => x !== id) : q.clubs.length < MAX_DIVISION ? [...q.clubs, id] : q.clubs }));
    const fresh = (taken: Club[]) => inventClub(sport, d.gender, landAt(sport, d.zone), levelAt(sport, d) + Math.round(Math.random() * 6 - 3), code(), [...taller.teams, ...taken].map((q) => q.name));
    const fill = () => { const made: Club[] = []; while (d.clubs.length + made.length < 8) made.push(fresh(made)); taller.put({ teams: [...taller.teams, ...made] }); put({ clubs: [...d.clubs, ...made.map((q) => q.id)] }); };
    const cup = d.cup, near = up ?? down, playing = taller.busy(d.id), corta = real && systemOf(sport, d.id).find((q) => q.id !== d.id && q.clubs.some((id) => d.clubs.includes(id)) && q.clubs.filter((id) => !d.clubs.includes(id)).length < LEAST), why = !d.name.trim() ? 'Falta el nombre' : LEAGUES[sport].some((l) => l.id !== d.id && l.zone === d.zone && norm(l.name) === norm(d.name.trim())) ? 'Ya hay una liga con ese nombre' : d.clubs.length < LEAST ? `Hacen falta ${LEAST} clubes` : corta ? `${corta.name} se queda con menos de ${LEAST} clubes` : cup && !cup.with.length ? 'Elegí con quién es la copa' : cup && !cup.name.trim() ? 'Falta el nombre de la copa' : null;
    const save = () => onSave({ ...d, name: d.name.trim(), ...(real ? { clubs: ordered(real.clubs, d.clubs, (id) => find(id)?.level ?? 0) } : {}), ...(cup ? { cup: { ...cup, name: cup.name.trim() } } : {}) });
    if (moving) return <Where sport={sport} gender={d.gender} zone={null} onBack={() => pasar(() => setMoving(false), true)} onPick={(q) => pasar(() => { put(q); setMoving(false); })} />;
    if (club) return <TeamEditor sport={sport} start={club} teams={taller.teams} leagues={FREE} onChange={(teams) => { taller.put({ teams }); if (!d.clubs.includes(club.id)) flip(club.id); }} onBack={() => pasar(() => setClub(null), true)} />;
    return <section className={`${s.form} ${n.wide}`}>
        <header className={s.bar}><button type="button" className={s.back} onClick={leave}>Volver</button>{mark(sport, { name: d.name || 'Liga', zone: d.zone }, 40)}<h2>{d.name.trim() || (real ? real.name : 'División nueva')}</h2><button type="button" className={`${s.go} ${n.save}`} disabled={!!why} onClick={save}>{why ?? 'Guardar'}</button></header>
        <div className={s.cols}>
            <div className={s.stack}>
                <div className={n.form}><label className={n.field}>{real ? 'Nombre de la liga' : 'Nombre de la división'}<input value={d.name} maxLength={32} onChange={(e) => put({ name: e.target.value })} /></label></div>
                {playing && <p className={s.note}>Se juega en {playing}. Los clubes que cambies acá valen para las carreras nuevas. En esa se cambian desde Editar.</p>}
                <div className={n.form}><h3>Ascensos y descensos</h3>
                    <p className={s.note}>{d.zone}. {up ? `Asciende a ${up.name}.` : 'Es una liga aparte: no sube ni baja nadie.'}{down ? ` ${down.name} asciende a esta.` : ''}{kids.length > 0 && ` Ascienden a esta: ${kids.map((q) => q.name).join(', ')}.`}</p>
                    {up && <Stepper label="Suben y bajan" value={String(d.swap)} onChange={(v) => put({ swap: Number(v) })} options={[...(start.swap ? [] : [0]), 1, 2, 3].map((x) => ({ id: String(x), label: String(x) }))} />}
                    {!real && <div className={s.actions}><button type="button" className={s.alt} onClick={() => pasar(() => setMoving(true))}>Cambiar el lugar</button></div>}</div>
                <div className={n.form}><h3>Copa en común</h3>
                    <Stepper label="Copa con otras ligas" value={cup ? 'si' : 'no'} onChange={(v) => { if (v === 'no') setD((q) => { const { cup: _c, ...rest } = q; void _c; return rest; }); else put({ cup: { name: `Copa de ${d.zone.split(',')[0]}`, with: near ? [near.id] : [] } }); }} options={[{ id: 'no', label: 'No' }, { id: 'si', label: 'Sí' }]} />
                    {cup ? <><label className={n.field}>Nombre de la copa<input value={cup.name} maxLength={32} onChange={(e) => put({ cup: { ...cup, name: e.target.value } })} /></label>
                        <p className={s.note}>{cup.with.length ? `La juegan los clubes de esta división y los de: ${cup.with.map((id) => leagueById(sport, id)?.name).filter(Boolean).join(', ')}. Es a un solo partido.` : 'Elegí con qué ligas la comparte.'}</p>
                        <div className={s.actions}><button type="button" className={s.alt} onClick={() => setSheet('copa')}>Elegir ligas</button></div></> : <p className={s.note}>Un torneo que juegan juntos los clubes de esta división y los de otra liga, durante el año.</p>}</div>
                {onReset && <div className={s.actions}><button type="button" className={s.alt} onClick={() => setSheet('original')}>Volver a la original</button></div>}
            </div>
            <div><h3>Clubes: {d.clubs.length}</h3>
                <div className={s.actions}><button type="button" className={s.alt} disabled={d.clubs.length >= MAX_DIVISION} onClick={() => pasar(() => setClub(withSquad(sport, fresh([]))))}>Crear un club</button><button type="button" className={s.alt} disabled={d.clubs.length >= MAX_DIVISION} onClick={() => setSheet('clubes')}>Elegir clubes</button>{d.clubs.length < 8 && <button type="button" className={s.alt} onClick={fill}>Completar con inventados</button>}</div>
                {d.clubs.length > 0 ? <ul className={`${n.teams} ${n.pairs} ${n.gap}`}>{d.clubs.map((id, i) => { const t = find(id), own = t?.group === 'propio'; return <li key={id} style={at(i)}><button type="button" disabled={!own} onClick={() => pasar(() => setClub(withSquad(sport, t!)))}>{t && <Crest id={id} name={t.name} kit={t.kit} size={32} />}<span>{t?.name ?? 'Equipo borrado'}<small>{own ? 'Tuyo: tocalo para editarlo' : zoneOf(id)}</small></span><b>{t?.level}</b></button><button type="button" aria-label={`Sacar a ${t?.name ?? 'equipo borrado'}`} onClick={() => flip(id)}><Cross /></button></li>; })}</ul>
                    : <p className={`${s.note} ${n.gap}`}>Podés crear los clubes uno por uno, elegir los que ya existen o completar con clubes inventados y después cambiarles el nombre, el escudo y la camiseta. Los jugadores son inventados, con apellidos del lugar.</p>}
            </div>
        </div>
        {sheet === 'clubes' && <Sheet wide title="Elegir clubes" onClose={() => setSheet(null)}><div className={n.sumar}><p className={s.note}>{real ? 'Un club que ya juega en otra división de esa pirámide se pasa a esta.' : 'Un club que ya juega en esa pirámide se pasa a la división nueva.'}</p><TeamPicker sport={sport} gender={d.gender} own={taller.teams} skip="sel" value={d.clubs} onPick={(t) => flip(t.id)} /></div></Sheet>}
        {sheet === 'copa' && cup && <Sheet wide title="Copa en común" onClose={() => setSheet(null)}><Leagues sport={sport} d={d} value={cup.with} onFlip={(id) => put({ cup: { ...cup, with: cup.with.includes(id) ? cup.with.filter((x) => x !== id) : [...cup.with, id] } })} /></Sheet>}
        {sheet === 'original' && onReset && <Confirm danger title={`Volver a la original: ${real!.name}`} text="Vuelven su nombre, sus clubes, sus ascensos y su copa. Los clubes que creaste quedan en Mis equipos." yes="Volver a la original" onYes={onReset} onClose={() => setSheet(null)} />}
        {sheet === 'salir' && <Confirm title="Hay cambios sin guardar" yes={why ?? 'Guardar'} off={!!why} no="Descartar los cambios" onYes={save} onNo={onBack} onClose={() => setSheet(null)} />}
    </section>;
}

/** Cambiar las ligas del juego y crear divisiones: cuelgan de una liga real o van aparte, y se juegan en el Modo carrera. */
export default function DivisionEditor({ sport, taller, near, onMade, onBack }: { sport: Sport; taller: Taller; /** Abierto desde una carrera: arranca en su zona, y al guardar vuelve. */ near?: { zone: string; gender: Gender; only: string[] }; onMade?: (d: OwnDivision) => void; onBack: () => void }) {
    const [gender, setGender] = useState<Gender>(near?.gender ?? (sport === 'hockey' ? 'f' : 'm')), [step, setStep] = useState<'lista' | 'lugar' | 'liga'>(near ? 'lugar' : 'lista'), [on, setOn] = useState<OwnDivision | null>(null), [gone, setGone] = useState<OwnDivision | null>(null), l = taller.divisions;
    const close = () => pasar(() => { setOn(null); setStep('lista'); if (near) onBack(); }, true); useBack(on || step !== 'lista' || gone ? null : onBack);
    /** Una liga del juego se guarda última, que es la que manda; si quedó igual que la original, no se guarda nada. */
    const same = (d: OwnDivision) => { const q = originalLeague(sport, d.id), key = (x: OwnDivision) => JSON.stringify([x.name, x.swap, x.clubs, x.cup]); return !!q && key(editOf(q)) === key(d); }, reset = (id: string) => taller.put({ divisions: l.filter((q) => q.id !== id) });
    const save = (d: OwnDivision) => { const was = l.some((q) => q.id === d.id); taller.put({ divisions: !isOwn(d.id) ? [...l.filter((q) => q.id !== d.id), ...(same(d) ? [] : [d])] : was ? l.map((q) => (q.id === d.id ? d : q)) : [...l, d] }); onMade?.(d); close(); };
    if (on) return <Form key={on.id} sport={sport} start={on} taller={taller} onSave={save} onReset={!isOwn(on.id) && l.some((q) => q.id === on.id) ? () => { reset(on.id); close(); } : undefined} onBack={close} />;
    if (step === 'liga') return <Where sport={sport} gender={gender} zone={null} onBack={() => pasar(() => setStep('lista'), true)} onPick={() => {}} onLeague={(q) => pasar(() => setOn(editOf(q)))} />;
    if (step === 'lugar') return <Where sport={sport} gender={gender} only={near?.only} zone={near?.zone ?? null} onBack={() => (near ? onBack() : pasar(() => setStep('lista'), true))} onPick={(q) => pasar(() => setOn({ id: `${OWN_DIVISION}${code()}`, name: '', gender, swap: 1, clubs: [], ...q }))} />;
    const full = l.filter((q) => isOwn(q.id)).length >= MAX_OWN, lots = l.filter((q) => !isOwn(q.id)).length >= MAX_EDITS, hangs = gone && l.some((q) => q.up === gone.id || q.down === gone.id), used = gone && taller.busy(gone.id);
    return <section className={s.form}>
        <header className={s.bar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>Ligas y divisiones</h2></header>
        {l.length > 0 ? <ul className={s.saves}>{l.map((d, i) => <li key={d.id} style={at(i)}><button type="button" onClick={() => pasar(() => setOn(isOwn(d.id) ? d : editOf(leagueById(sport, d.id)!)))}>{mark(sport, d, 42)}<strong>{d.name}</strong><small>{d.zone}, {d.clubs.length} clubes{d.up && leagueById(sport, d.up) ? `. Asciende a ${leagueById(sport, d.up)!.name}` : ''}</small></button>{isOwn(d.id) ? <button type="button" className={s.erase} aria-label={`Borrar ${d.name}`} onClick={() => setGone(d)}>Borrar</button> : <button type="button" className={s.erase} aria-label={`Volver a la original: ${d.name}`} onClick={() => setGone(d)}>Volver a la original</button>}</li>)}</ul>
            : <p className={s.lead}>Cambiale el nombre, los clubes y los ascensos a cualquier liga del juego. Sumá una división a una liga real, en Córdoba, en Uruguay o donde quieras, o armá una liga nueva. Creás los clubes, elegís a cuál se asciende y quién baja, y podés darles una copa en común con otra liga. Después la jugás en el Modo carrera.</p>}
        <Stepper label="Rama" value={gender} onChange={(g) => setGender(g as Gender)} options={[{ id: 'f', label: 'Femenino' }, { id: 'm', label: 'Masculino' }]} />
        <div className={s.actions}><button type="button" className={s.go} disabled={lots} onClick={() => pasar(() => setStep('liga'))}>{lots ? `Hasta ${MAX_EDITS} ligas cambiadas` : 'Editar una liga del juego'}</button>
        <button type="button" className={s.alt} disabled={full} onClick={() => pasar(() => setStep('lugar'))}>{full ? `Hasta ${MAX_OWN} divisiones` : 'Crear una división'}</button></div>
        {gone && !isOwn(gone.id) ? <Confirm danger title={`Volver a la original: ${gone.name}`} text="Vuelven su nombre, sus clubes, sus ascensos y su copa. Los clubes que creaste quedan en Mis equipos." yes="Volver a la original" onYes={() => { reset(gone.id); setGone(null); }} onClose={() => setGone(null)} /> : gone && (hangs || used ? <Sheet title="No se puede borrar" onClose={() => setGone(null)}><p>{used ? `Se juega en ${used}.` : 'Hay otra división tuya enganchada a esta. Mudala o borrala primero.'}</p></Sheet>
            : <Confirm danger title={`Borrar ${gone.name}`} text="Los clubes quedan en Mis equipos. La división no se puede recuperar." yes="Borrar para siempre" onYes={() => { taller.put({ divisions: l.filter((q) => q.id !== gone.id) }); setGone(null); }} onClose={() => setGone(null)} />)}
    </section>;
}
