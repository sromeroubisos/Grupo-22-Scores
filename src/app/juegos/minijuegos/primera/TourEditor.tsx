/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { caben, COPAS, isOwn, leagueById, torneoDe, type OwnDivision, type SharedCup } from '@/features/primera/data/leagues';
import { emblemOf } from '@/features/primera/data/emblems';
import { findClub, type Club, type Player } from '@/features/primera/data/model';
import { eraName, ERAS, hasPast, oldOf } from '@/features/primera/data/eras';
import { cuts } from '@/features/primera/data/past';
import { canDestino, canDraft, canEdit, canMove, canPath, clubOf, cuposOf, editTour, escalera, hasTier, ME, moveClubs, olvidar, paisCopas, placesOf, planDivision, plansOf, rosterOf, setDraft, setFijos, setPath, shapeOfTour, siEsAhora, under, type Career } from '@/features/primera/season/club';
import { DRAFT_ROUNDS } from '@/features/primera/season/draft';
import CruceField from './Cruce';
import { hasta, LAND_NAME, SIDE_NAME } from '@/features/primera/season/cupos';
import CopasDe from './Copas';
import { ConfMode, copaWhy, KoField } from './Formatos';
import DivisionEditor, { type Taller } from './DivisionEditor';
import { EmblemMark } from './emblem';
import { Hojas } from './paginas';
import { Bonus, Cambian, ComoSube, Descuento, Grupos, Solapas, Torneos } from './Medida';
import { Confirm, Sheet, Stepper } from './menu';
import { pasar } from './paso';
import { zonasDe } from '@/features/primera/season/plantel';
import PickSquad from './PickSquad';
import { TeamPicker } from './QuickMatch';
import Reparto from './Reparto';
import { drawConf, fitConf } from '@/features/primera/season/real';
import { at, confText, cutText, Plans } from './StartPlan';
import { Crest } from './ui';
import { UnionesSheet } from './Uniones';
import Nombre from './Nombre';
import Hechos from './Hechos';
import RumboDe from './Rumbo';
import s from './game.module.css';
import n from './start.module.css';
import e from './miliga.module.css';

const MIN = 4;
const erasDe = (league: string) => ERAS[league] ?? [];
type Hoja = 'formato' | 'rumbo' | 'copas' | 'america' | 'clubes' | 'divisiones';
/** El editor de la liga de esta carrera. Se toca cualquier división, de a una. */
export default function TourEditor({ c, taller, start = 'formato', onChange }: { c: Career; taller: Taller; /** Por dónde se abre. */ start?: Hoja; onChange: (c: Career) => void }) {
    const [hoja, setHoja] = useState<Hoja>(start), [cual, setCual] = useState(c.real!.tiers[c.div].id), l = escalera(c), on = l.find((q) => q.id === cual) ?? l.find((q) => q.i === c.div)!;
    return <Division key={on.id} c={c} i={on.i} hoja={hoja} onHoja={setHoja} onCual={setCual} taller={taller} onChange={onChange} />;
}
/** Cuántos lugares da la liga en cada copa de América: los que gana en la cancha o los que se elijan. */
function Lugares({ c, onChange }: { c: Career; onChange: (c: Career) => void }) {
    const q = cuposOf(c), land = paisCopas(c); if (!q || !land || c.real!.path === 'pais' || c.real!.path === 'liga') return null;
    const p = placesOf(c).cupos!, lib = p.now.lib[land], sud = p.now.sud[land], fijo = !!c.real!.fijos, top = hasta(q, land), l = (v: number, otra: number) => Array.from({ length: top + 1 }, (_, x) => x).filter((x) => x === v || setFijos(c, otra < 0 ? { lib: x, sud: 0 } : { lib: otra, sud: x }).real!.fijos![otra < 0 ? 'lib' : 'sud'] === x).map((x) => ({ id: String(x), label: String(x) }));
    return <div className={n.form}><h3>Lugares en América</h3><Stepper label="Los lugares" value={fijo ? 'fijos' : ''} onChange={(v) => onChange(setFijos(c, v ? { lib, sud } : null))} options={[{ id: '', label: 'Se ganan en la cancha' }, { id: 'fijos', label: 'Los elijo yo' }]} />
        {fijo ? <><Stepper label={SIDE_NAME.lib} value={String(lib)} onChange={(v) => onChange(setFijos(c, { lib: Number(v), sud }))} options={l(lib, -1)} /><Stepper label={SIDE_NAME.sud} value={String(sud)} onChange={(v) => onChange(setFijos(c, { lib, sud: Number(v) }))} options={l(sud, lib)} /></> : null}
        <p className={s.note}>{fijo ? `Van siempre esos, desde la temporada ${c.season + 1}. Lo que falta o sobra se reparte entre los otros países.` : `Este año da ${lib} a la ${SIDE_NAME.lib} y ${sud} a la ${SIDE_NAME.sud}. Suben o bajan según cómo les va a los clubes.`}</p></div>;
}
function Division({ c, i, hoja, onHoja, onCual, taller, onChange }: { c: Career; /** Cuál de la pirámide. */ i: number; hoja: Hoja; onHoja: (h: Hoja) => void; onCual: (id: string) => void; taller: Taller; onChange: (c: Career) => void }) {
    const mia = i === c.div, own = taller.teams, [ya, setYa] = useState(false), [sure, setSure] = useState(false), [making, setMaking] = useState(false), [nombra, setNombra] = useState(false), [hecho, setHecho] = useState(false);
    const was = shapeOfTour(c, i), [q, setQ] = useState(was), [adding, setAdding] = useState(false), [unis, setUnis] = useState(false), [era, setEra] = useState(''), [zoning, setZoning] = useState(false), [moving, setMoving] = useState<string[][] | null>(null), [said, setSaid] = useState(''), [ask, setAsk] = useState<Club | null>(null), [picking, setPicking] = useState<Club | null>(null), [squads, setSquads] = useState<Record<string, Player[]>>({}), open = canEdit(c), later = c.day > 0 || c.results.length > 0 || c.live;
    const name = (erasDe(was.league).find((x) => x.id === era)?.title ?? c.real!.tiers.find((t) => t.id === was.league)?.name) ?? c.real!.tiers[i].name, top = c.real!.tiers[i].up < 0, here = c.divs[i], low = under(c, i), size = here.length - q.out.length + q.add.length + q.extra, ids = [...here.filter((id) => !q.out.includes(id)), ...q.add], conf = q.conf ? fitConf(q.conf, ids) : null, options = [0, ...cuts(size)].filter((x) => !x || !conf || conf.mode === 'general' || x >= conf.of.length), cut = options.filter((x) => x <= q.cut).at(-1) ?? 0;
    const tope = caben({ conf }), dirty = JSON.stringify({ ...q, cut }) !== JSON.stringify(was), past = c.sport === 'rugby' && c.gender === 'm' && hasPast(was.league) ? oldOf(was.league) : {}, old = Object.keys(past).filter((id) => !here.includes(id) && !q.add.includes(id)), can = c.real!.path ?? undefined;
    const put = (patch: Partial<typeof was>) => { setQ({ ...q, ...patch }); setSaid(''); };
    const drop = (id: string) => put(q.add.includes(id) ? { add: q.add.filter((x) => x !== id) } : { out: q.out.includes(id) ? q.out.filter((x) => x !== id) : [...q.out, id] });
    const add = (id: string) => { if (q.add.includes(id)) put({ add: q.add.filter((x) => x !== id) }); else if (size < tope && !here.includes(id)) put({ add: [...q.add, id] }); };
    const espera = c.real!.edit?.league === was.league ? c.real!.edit : c.real!.otras?.[was.league], igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b), armado = () => {
        // El descuento de este año no pasa solo al que viene.
        const menos = later && !ya && !espera && igual(q.menos, was.menos) ? {} : Object.fromEntries(Object.entries(q.menos).filter(([id]) => ids.includes(id)));
        return { league: was.league, ...(era ? { title: eras.find((x) => x.id === era)?.title ?? leagueById(c.sport, was.league)?.name } : {}), ...(espera?.nuevo ? { nuevo: true as const } : {}), fmt: { ...(espera?.nuevo && espera.fmt.laps === q.laps ? { ...(espera.fmt.mas ? { mas: espera.fmt.mas } : {}), ...(espera.fmt.top ? { top: espera.fmt.top } : {}) } : {}), menos, laps: q.laps as 1 | 2, cut, ...(q.sube || was.sube || espera?.nuevo ? { sube: q.dos || q.cruce ? null : q.sube } : {}), ...(q.bonus !== was.bonus || q.bonus === 'tres' ? { bonus: q.bonus } : {}), ...(q.dos || was.dos ? { dos: q.dos && cut > 1 && !q.cruce } : {}), ...(conf || was.conf ? { conf } : {}), ...(q.cruce || was.cruce ? { cruce: q.cruce } : {}), ko: q.cruce ? null : q.ko, ...(COPAS.some((k) => q[k] || was[k]) ? { cups: Object.fromEntries(COPAS.map((k) => [k, q[k] && { ...q[k], name: q[k].name.trim() }])) } : {}) }, ...(q.up !== null && (q.up !== was.up || q.acUp !== was.acUp || espera?.up !== undefined) ? { up: q.up, ...(q.acUp ? { acUp: q.acUp } : {}) } : {}), ...(q.down !== null && (q.down !== was.down || q.acDown !== was.acDown || espera?.down !== undefined) ? { down: q.down, ...(q.acDown ? { acDown: q.acDown } : {}) } : {}), add: q.add, out: q.out, ...(low && (q.extra || q.add.length || q.out.length) ? { size } : {}), ...(q.add.some((id) => squads[id]) ? { squads: Object.fromEntries(q.add.filter((id) => squads[id]).map((id) => [id, rosterOf(c.sport, squads[id], findClub(c.sport, id)?.tactics?.formation ?? 'xv')])) } : {}) };
    };
    const cambia = dirty || (ya && !!espera), pasa = mia && later && ya && cambia && open ? siEsAhora(c, armado()) : null, year = c.season + 1;
    const save = () => { const o = editTour(c, armado(), ya); setSure(false); onChange(o); setQ(shapeOfTour(o, i)); setSaid(later && !ya ? `Guardado. Cambia en la temporada ${c.season + 1}.` : pasa === 'empieza' ? 'Guardado. La liga arranca de nuevo.' : 'Guardado. Ya se juega así.'); };
    // Copiar un formato de antes: quiénes jugaban, las conferencias y los playoffs.
    const eras = top && Object.keys(past).length ? ERAS[was.league] ?? [] : [], copyEra = (id: string) => {
        setEra(id); const e = eras.find((x) => x.id === id); if (!e) { setQ(was); return; }
        const me = (x: string) => (findClub(c.sport, x)?.name === c.you.name ? ME : x), teams = e.teams.map(me);
        put({ laps: e.laps, cut: e.cut, conf: e.conf ? { ...e.conf, of: e.conf.of.map((z) => z.map(me)) } : null, add: teams.filter((x) => x !== ME && !here.includes(x)), out: here.filter((x) => x !== ME && !teams.includes(x)) });
    };
    const split = (v: number) => put({ conf: v ? { ...drawConf(c.sport, ids, v, conf?.cross ?? (v > 4 ? 0 : 1)), ...(!conf ? { mode: 'grupos' as const } : conf.mode ? { mode: conf.mode } : {}) } : null, laps: v ? 2 : q.laps }), most = conf ? Math.min(...conf.of.map((z) => z.length)) : 0;
    const few = size < MIN, bad = COPAS.reduce<string | null>((w, k) => w ?? copaWhy(q[k]), null), team = (id: string) => (here.includes(id) ? clubOf(c, id) : findClub(c.sport, id)), club = (id: string, i: number, fresh: boolean) => { const t = team(id), gone = q.out.includes(id); return t && <li key={id} style={at(i)}><button type="button" disabled={id === ME} data-out={gone || undefined} data-new={fresh || undefined} aria-pressed={undefined} aria-label={id === ME ? t.name : gone ? `Dejar a ${t.name}` : `Sacar a ${t.name}`} onClick={() => drop(id)}><Crest id={id} name={t.name} kit={t.kit} size={32} /><span>{t.name}<small>{id === ME ? 'Tu club' : fresh ? (low?.ids.includes(id) ? 'Asciende' : 'Se suma') : gone ? 'Se va' : ''}</small></span><b aria-hidden="true">{id === ME ? '' : gone ? '+' : '×'}</b></button></li>; };
    // Un equipo propio que entra al Super Rugby Américas puede armarse con gente de su región, como cualquier franquicia.
    const join = (t: Club) => { if (t.group === 'propio' && was.league === 'sra' && t.gender === 'm' && !here.includes(t.id) && !q.add.includes(t.id) && size < tope) { setAdding(false); setAsk(t); } else add(t.id); };
    // Las divisiones propias que cuelgan de esta pirámide: las que ya se juegan y las que se pueden sumar.
    const plan = c.real!.plan, tierIds = [...c.real!.tiers.filter((_, i) => c.divs[i].length).map((t) => t.id), ...(plan?.add ?? []).map((d) => d.id)], mine = taller.divisions.filter((d) => isOwn(d.id) && d.gender === c.gender && (hasTier(c, d.id) || (d.up && tierIds.includes(d.up))));
    const boton = (d: OwnDivision) => { const there = hasTier(c, d.id), coming = !!plan?.add.some((q) => q.id === d.id), going = !!plan?.out.includes(d.id); return <button type="button" className={s.alt} onClick={() => onChange(planDivision(c, d, (there && !going) || coming))}>{coming || going ? 'Dejarlo sin efecto' : there ? 'Sacar' : 'Sumar'}</button>; };
    const row = (d: OwnDivision, i: number) => {
        const there = hasTier(c, d.id), coming = !!plan?.add.some((q) => q.id === d.id), going = !!plan?.out.includes(d.id);
        return <li key={d.id} style={at(i)}><EmblemMark emblem={emblemOf({ sport: c.sport, name: d.name, zone: d.zone })} size={36} /><span><strong>{d.name}</strong><small>{coming ? `Entra en la temporada ${c.season + 1}` : going ? `Sale al terminar la temporada ${c.season}` : there ? 'Se juega' : 'No se juega'}</small></span>{boton(d)}</li>;
    };
    const tiers = c.real!.tiers.flatMap((_, i) => (c.divs[i].length ? [i] : []));
    if (making) return <div className={n.over}><DivisionEditor sport={c.sport} taller={taller} near={{ zone: c.real!.zone, gender: c.gender, only: tierIds }} onMade={(d) => onChange(planDivision(c, d))} onBack={() => pasar(() => setMaking(false), true)} /></div>;
    if (picking) return <div className={n.over}><PickSquad name={picking.name} kit={picking.kit} cambia zone={picking.zona ?? zonasDe(picking.land ?? 'ARG')[0]?.id ?? 'ar-bsas'} rivals={[...here, ...q.add]} go="Sumarlo al torneo" onDone={(l) => pasar(() => { setSquads({ ...squads, [picking.id]: l }); add(picking.id); setPicking(null); })} onBack={() => pasar(() => setPicking(null), true)} /></div>;
    const l = escalera(c), america = canPath(c) || !!cuposOf(c)?.own, cuando = open && later && <><div className={e.cuando}>{mia ? <Stepper label="Los cambios valen" value={ya ? 'ya' : 'viene'} onChange={(v) => { setYa(v === 'ya'); setSaid(''); }} options={[{ id: 'viene', label: 'La temporada que viene' }, { id: 'ya', label: 'Desde ahora' }]} /> : null}
        <p className={s.note} role="status">{!mia || !ya ? `Este año sigue como está. Cambia en la temporada ${year}.` : !cambia ? 'Los ascensos, los playoffs, los descuentos y las copas que no empezaron no tocan la tabla. Si cambiás los clubes, los grupos o las vueltas, la liga arranca de cero.' : pasa === 'empieza' ? 'Con estos cambios la liga arranca de cero este año.' : pasa === 'sigue' ? (q.bonus !== was.bonus ? 'Los resultados quedan como están. Los puntos de la tabla se cuentan con el bonus nuevo.' : 'La tabla y los resultados quedan como están.') : 'Hay un partido a medias: terminalo para cambiarla ahora.'}</p></div>
        {espera && <div className={s.actions}><button type="button" className={s.alt} onClick={() => { const o = olvidar(c, was.league); onChange(o); setQ(shapeOfTour(o, i)); setEra(''); setSaid('Listo. Sigue como estaba.'); }}>{`Dejar sin efecto lo guardado para la ${year}`}</button></div>}</>;
    // Achicar o agrandar la liga: se dice quiénes quedan y qué pasa con las divisiones de abajo.
    const cantidad = low && <><Stepper label="Cantidad de clubes" value={String(size)} onChange={(v) => put({ extra: q.extra + Number(v) - size })} options={Array.from({ length: tope - MIN + 1 }, (_, x) => MIN + x).filter((x) => x === size || (x - size + q.extra <= low.up && size - q.extra - x <= low.down)).map((x) => ({ id: String(x), label: String(x) }))} />
        {q.extra !== 0 && <p className={s.note}>{later && !ya ? (q.extra < 0 ? `${q.dos || was.dos ? `Quedan los primeros ${size} de la tabla anual.` : `Quedan los primeros ${size} de la tabla.`} ${`Los demás bajan a ${low.name}, también el tuyo si termina más abajo.`}` : `Suben los mejores ${q.extra} de ${low.name}, además de los que ascienden.`) : q.extra < 0 ? `Bajan a ${low.name} los de menor valoración. El tuyo se queda.` : `Suben los mejores de ${low.name} por valoración.`}{l.filter((x) => x.i !== i && c.real!.tiers[x.i].up >= 0).length > 1 ? ' Las divisiones de abajo se acomodan en cadena y la diferencia queda en la última.' : ''}</p>}</>;
    const bautiza = <div className={s.actions}><button type="button" className={s.alt} onClick={() => setNombra(true)}>Nombre y logo</button>{open && !cambia && <button type="button" className={s.alt} onClick={() => setHecho(true)}>Formatos hechos</button>}</div>;
    const fijo = <p className={s.note}>{c.closed ? `Terminó la temporada. Cuando empieces la ${year} vas a poder cambiar el formato antes de la primera fecha.` : 'Este torneo se juega en dos etapas, según los reglamentos de la región. El formato es fijo.'}</p>;
    return <><div className={e.editor}>
        <div className={e.barra}><Solapas label="Qué cambiar" value={hoja} onChange={(v) => onHoja(v as Hoja)} options={[{ id: 'formato', label: 'Formato' }, ...(canDestino(c) ? [{ id: 'rumbo', label: 'Suben y bajan' }] : []), { id: 'copas', label: 'Copas' }, ...(america ? [{ id: 'america', label: 'América' }] : []), { id: 'clubes', label: 'Clubes' }, { id: 'divisiones', label: 'Las divisiones' }]} />
            {l.length > 1 && hoja !== 'divisiones' && hoja !== 'america' && (cambia ? <p className={s.note}>{name}</p> : <Stepper label="División" value={was.league} onChange={onCual} options={l.map((x) => ({ id: x.id, label: x.i === c.div ? `${x.name} (la tuya)` : x.name }))} />)}</div>
        {hoja === 'formato' && (open ? <div className={s.cols}>
            <div className={n.form}>{!later && <p className={s.note}>La temporada no empezó: lo que cambies vale enseguida.</p>}{cuando}
                {eras.length > 0 && <Stepper label="Formato de qué año" value={era} onChange={copyEra} options={[{ id: '', label: 'El de ahora' }, ...eras.map((x) => ({ id: x.id, label: eraName(x) }))]} />}
                {bautiza}{cantidad}
                {size >= 6 && <Grupos size={size} value={conf?.of.length ?? 0} onChange={split} />}
                {conf && <><ConfMode conf={conf} onChange={(x) => put({ conf: x })} /><Stepper label="Contra cada una de las otras" value={String(Math.min(conf.cross, most))} onChange={(v) => put({ conf: { ...conf, cross: Number(v) } })} options={Array.from({ length: most + 1 }, (_, x) => ({ id: String(x), label: x ? `${x} ${x === 1 ? 'partido' : 'partidos'}` : 'Ninguno' }))} /><p className={s.note}>{confText(conf, q.laps)}</p><button type="button" className={s.alt} onClick={() => setZoning(true)}>Repartir los equipos</button></>}
                <Stepper label={conf ? 'Dentro de la conferencia' : 'Todos contra todos'} value={String(q.laps)} onChange={(v) => put({ laps: Number(v) as 1 | 2 })} options={[{ id: '1', label: 'Una vez' }, { id: '2', label: 'Ida y vuelta' }]} />
                {q.up !== null && <Cambian label="Ascienden" swap={q.up} ac={q.acUp} onChange={(x) => put({ up: x.swap, acUp: q.acUp === null ? null : x.ac })} />}
                {q.down !== null && <Cambian label="Descienden" swap={q.down} ac={q.acDown} onChange={(x) => put({ down: x.swap, acDown: q.acDown === null ? null : x.ac })} />}
                {later && !ya && (q.up !== was.up || q.down !== was.down || q.acUp !== was.acUp || q.acDown !== was.acDown) && <p className={s.note}>{`Cuenta para la tabla de la temporada ${year}.`}{mia ? ' Para que valga en la de este año, elegí «Desde ahora».' : ''}</p>}
            </div>
            <div className={n.form}>
                {!q.cruce && <><Stepper label="Clasifican a playoffs" value={String(cut)} onChange={(v) => put({ cut: Number(v) })} options={options.map((x) => ({ id: String(x), label: x ? `${x} de ${size}` : 'Sin playoffs' }))} /><p className={s.note}>{!top && !cut ? 'Sin playoffs: asciende el primero de la tabla.' : cutText(cut)}</p>{!top && cut > 1 && !q.dos && q.up !== null && <ComoSube value={q.sube} cut={cut} size={size} onChange={(sube) => put({ sube, ...(sube === 'espera' || sube === 'directo' ? { up: Math.max(2, q.up ?? 0) } : {}) })} />}{cut > 1 && <Torneos value={q.dos} onChange={(dos) => put({ dos })} />}<KoField cut={cut} conf={conf} value={q.ko} onChange={(ko) => put({ ko: ko ?? null })} /></>}
                <CruceField sport={c.sport} league={was.league} zone={c.real!.zone} gender={c.gender} up={top ? null : c.real!.tiers[c.real!.tiers[i].up].id} size={size} value={q.cruce} onChange={(cruce) => put({ cruce })} names={Object.fromEntries(c.real!.tiers.map((t) => [t.id, t.name]))} />
                {c.sport === 'rugby' && <Bonus value={q.bonus} onChange={(bonus) => put({ bonus })} />}
                <Descuento ids={ids} club={(id) => team(id) ?? undefined} value={q.menos} onChange={(menos) => put({ menos })} />
                {canDraft(c) && mia && <><Stepper label="Draft al final del año" value={c.draft?.on ? 'si' : 'no'} onChange={(v) => onChange(setDraft(c, v === 'si'))} options={[{ id: 'no', label: 'No' }, { id: 'si', label: 'Sí' }]} /><p className={s.note}>Al terminar la temporada, los equipos eligen por turno a los mejores jóvenes, en {DRAFT_ROUNDS} vueltas. Arranca el que salió último.</p></>}
            </div></div> : <div className={s.stack}>{fijo}{bautiza}</div>)}
        {hoja === 'rumbo' && <RumboDe c={c} i={i} onChange={onChange} />}
        {hoja === 'copas' && <div className={s.stack}>{open ? <>{cuando}<CopasDe sport={c.sport} league={{ id: was.league, zone: c.real!.zone, gender: c.gender, clubs: ids }} name={name} tiers={l.map((x) => ({ id: x.id, n: x.id === was.league ? ids.length : x.n }))} pais={LAND_NAME[paisCopas(c) ?? c.real!.land] ?? 'Nacional'} premio={!!paisCopas(c) && c.real!.path !== 'pais' && c.real!.path !== 'liga'} from={was.from} value={q} onChange={(k, x: SharedCup | null) => put({ [k]: x })} /></> : fijo}</div>}
        {hoja === 'america' && america && <div className={s.cols}>
            <Lugares c={c} onChange={(o) => { onChange(o); setSaid(''); }} />
            {canPath(c) && <div className={n.form}><h3>Copas internacionales</h3><Plans sport={c.sport} plans={plansOf(c)} value={can} onChange={(p) => { onChange(setPath(c, p)); setSaid(`Guardado. Cambia en la temporada ${year}.`); }} /><p className={s.note}>Estas se cambian de un año para el otro.</p></div>}</div>}
        {hoja === 'clubes' && (open ? <div className={s.stack}>{cuando}
            <div className={e.fila}><h3>Clubes: {size}</h3><button type="button" className={s.alt} disabled={size >= tope} onClick={() => setAdding(true)}>{size >= tope ? `Hasta ${tope} clubes` : 'Sumar un club'}</button>{torneoDe(was.league) === 'sra' && <button type="button" className={s.alt} onClick={() => setUnis(true)}>Sumar uniones</button>}</div>{cantidad}
            {q.extra === 0 && <p className={s.note}>Tocá uno para sacarlo del torneo. {c.real!.tiers.length > 1 ? 'El que sacás deja de jugar en la pirámide.' : ''}</p>}
            <ul className={n.teams}>{q.add.map((id, k) => club(id, k, true))}{here.map((id, k) => club(id, q.add.length + k, false))}</ul>
            {low && <><h3>Hacer ascender de {low.name}</h3><p className={s.note}>{later && !ya ? 'El que toques sube la temporada que viene, termine donde termine.' : 'El que toques sube ahora.'}</p><ul className={n.teams}>{low.ids.filter((id) => id !== ME && !q.add.includes(id)).map((id, k) => { const t = clubOf(c, id); return <li key={id} style={at(k)}><button type="button" disabled={size >= tope} aria-label={`Hacer ascender a ${t.name}`} onClick={() => add(id)}><Crest id={id} name={t.name} kit={t.kit} size={32} /><span>{t.name}</span><b aria-hidden="true">+</b></button></li>; })}</ul></>}
            {old.length > 0 && <><h3>Clubes históricos</h3><ul className={n.teams}>{old.map((id, k) => { const t = findClub(c.sport, id)!; return <li key={id} style={at(k)}><button type="button" disabled={size >= tope} aria-label={`Sumar a ${t.name}`} onClick={() => add(id)}><Crest id={id} name={t.name} kit={t.kit} size={32} /><span>{t.name}<small>{past[id].years}</small></span><b aria-hidden="true">+</b></button></li>; })}</ul></>}</div> : fijo)}
        {hoja === 'divisiones' && (open ? <div className={s.stack}>
            <div className={s.actions}><button type="button" className={s.alt} onClick={() => pasar(() => setMaking(true))}>Crear una división</button>{c.real!.tiers.length > 1 && <button type="button" className={s.alt} disabled={!canMove(c)} onClick={() => setMoving(c.divs)}>{canMove(c) ? 'Mover clubes de división' : 'Mover clubes: antes de la primera fecha'}</button>}</div>
            <Hojas que="divisiones" min={300} alto={60} alta={l.length > 6} className={n.rows} head={<h3>Todas las divisiones</h3>} label="Divisiones" items={[...l.map((x, k) => { const d = x.i === c.div ? undefined : mine.find((q) => q.id === x.id); return <li key={x.id} style={at(k)}><EmblemMark emblem={emblemOf({ sport: c.sport, name: x.name, zone: c.real!.zone })} size={36} /><span><strong>{x.name}</strong><small>{x.i === c.div ? `${x.n} clubes. Jugás acá` : d && plan?.out.includes(d.id) ? `Sale al terminar la temporada ${c.season}` : `${x.n} clubes`}</small></span>{d && boton(d)}<button type="button" className={s.alt} onClick={() => { onCual(x.id); onHoja('formato'); }}>Cambiar</button></li>; }), ...mine.filter((d) => !l.some((x) => x.id === d.id)).map(row)]} /></div> : fijo)}
        {adding && <Sheet wide title="Sumar un club" onClose={() => setAdding(false)}><div className={n.sumar}><p className={s.note}>Puede ser de cualquier país, o uno tuyo. Va con el nivel que tiene en su liga.</p><TeamPicker sport={c.sport} gender={c.gender} own={own} skip="sel" value={[...here, ...q.add]} onPick={join} /></div></Sheet>}
        {unis && <UnionesSheet value={ids} tope={tope} onPick={(id) => (here.includes(id) ? drop(id) : add(id))} onClose={() => setUnis(false)} />}
        {zoning && conf && <Sheet wide title="Repartir los equipos" onClose={() => setZoning(false)}><Reparto min={2} groups={conf.of.map((z, i) => ({ name: conf.names[i], ids: z }))} club={(id) => team(id) ?? undefined} hint="Tocá un equipo y después la conferencia a la que va." onChange={(g) => put({ conf: { ...conf, of: g.map((z) => z.ids) } })} /></Sheet>}
        {moving && <Sheet wide title="Mover clubes de división" onClose={() => setMoving(null)}><Reparto min={MIN} max={Math.max(...tiers.map((i) => caben(c.real!.fmt?.[c.real!.tiers[i].id])))} fixed={[ME]} groups={tiers.map((i) => ({ name: c.real!.tiers[i].name, ids: moving[i] }))} club={(id) => clubOf(c, id)} hint="Tocá un club y después la división a la que va. El tuyo no se mueve." onChange={(g) => setMoving(moving.map((d, i) => (tiers.includes(i) ? g[tiers.indexOf(i)].ids : d)))} />
            <div className={s.actions}><button type="button" className={s.go} disabled={JSON.stringify(moving) === JSON.stringify(c.divs)} onClick={() => { const o = moveClubs(c, moving); onChange(o); setQ(shapeOfTour(o, i)); setMoving(null); setSaid('Guardado. Ya se juega así.'); }}>Guardar las divisiones</button></div></Sheet>}
        {ask && <Confirm title={`El plantel de ${ask.name}`} text="En el Super Rugby Américas, las franquicias se arman con jugadores de los clubes de su región. También puede entrar con los que ya tiene, que son inventados." yes="Elegir por región" no="Con los que tiene" onYes={() => pasar(() => { setPicking(ask); setAsk(null); })} onNo={() => { add(ask.id); setAsk(null); }} onClose={() => setAsk(null)} />}
    </div>
        {/* Siempre a la vista: el formulario es largo y el botón de guardar quedaba abajo de todo. */}
        {open && (cambia || said) && <div className={n.guardar}>{said && <p role="status">{said}</p>}{cambia && <><button type="button" className={s.alt} onClick={() => { setYa(false); setQ(was); setEra(''); setSaid(''); }}>Deshacer</button><button type="button" className={s.go} disabled={few || !!bad || size > tope || (later && ya && !pasa)} onClick={() => (pasa === 'empieza' ? setSure(true) : save())}>{bad ?? (few ? `Hacen falta ${MIN} clubes` : size > tope ? `Sin grupos entran hasta ${tope} clubes` : 'Guardar los cambios')}</button></>}</div>}
        {hecho && <Hechos c={c} i={i} later={later} onClose={() => setHecho(false)} onUse={(o) => { setHecho(false); onChange(o); setQ(shapeOfTour(o, i)); setSaid(later ? `Guardado. Cambia en la temporada ${year}.` : 'Guardado. Ya se juega así.'); }} />}
        {nombra && <Nombre c={c} name={c.real!.tiers[i].name} division={was.league} zone={leagueById(c.sport, was.league)?.zone ?? c.real!.zone} tier={i} onChange={onChange} onClose={() => setNombra(false)} />}
        {sure && <Confirm danger title="La liga arranca de cero" text="Se borran la tabla y los resultados de este año. El plantel, la plata y el historial quedan. No se puede deshacer." yes="Empezar la liga de nuevo" onYes={save} onClose={() => setSure(false)} />}
    </>;
}
