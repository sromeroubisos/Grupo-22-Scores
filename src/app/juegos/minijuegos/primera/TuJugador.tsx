/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useMemo, useState } from 'react';
import { conComa } from '@/features/primera/season/clima';
import { emblemOf } from '@/features/primera/data/emblems';
import { countryOf } from '@/features/primera/data/names';
import { findClub, faceOff, nameOf, ovr, porAprender, POS_LABEL, POSITIONS, susPuestos, SKILL_KEYS, skillLabel, type Club, type Player, type Pos, type SkillKey } from '@/features/primera/data/model';
import { AYUDAS, cadaCuanto, cambiaPuesto, cerrar, energia, entrenar, sirve, type Ayuda, clubDe, conPais, CORTE, divisiones, elegibles, eligePais, enFranquicia, equipos, franquicia, ganoVeco, hace, ligaDe, libre, lista, LISTA, llave, marca, metas, nacer, ofertas, otroAnio, peleaCon, proxima, puedeRetirarse, RETIRO, seleccion, soundYo, SUBE, termino, total, vuelve, type Cita, type Citado, type Hecho, type Yo } from '@/features/primera/season/yo';
import { VECO } from '@/features/primera/season/veco';
import Face from './Face';
import { LigaYo, PlantelYo, TorneosYo } from './MundoYo';
import Nota from './Nota';
import { pideMeta } from './metas';
import { Escala } from './escala';
import type { Guardado } from './guardado';
import { useSinTerminar } from './guardado';
import MatchScreen, { type MatchResult } from './MatchScreen';
import { Arrow, Confirm, Rail, Sheet, Stepper, type IconName } from './menu';
import { PlayerCard } from './PackOpening';
import { usePaginas } from './paginas';
import { pasar } from './paso';
import { TeamPicker } from './QuickMatch';
import type { Prefs } from './storage';
import { Crest, Flag, MatchPrefs, useBack } from './ui';
import s from './game.module.css';
import k from './menu.module.css';
import c from './crear.module.css';
import t from './tujugador.module.css';

type Part = 'inicio' | 'entreno' | 'plantel' | 'liga' | 'torneos' | 'm20' | 'carrera';
const PARTS: { id: Part; label: string; icon: IconName }[] = [{ id: 'inicio', label: 'Inicio', icon: 'inicio' }, { id: 'entreno', label: 'Entrenar', icon: 'tactica' }, { id: 'plantel', label: 'Plantel', icon: 'plantel' }, { id: 'liga', label: 'Liga', icon: 'tabla' }, { id: 'torneos', label: 'Torneos', icon: 'mundo' }, { id: 'm20', label: 'Lista M20', icon: 'ranking' }, { id: 'carrera', label: 'Carrera', icon: 'historia' }];
const ROL = { titular: 'Arrancás de titular', suplente: 'Entrás en el segundo tiempo', afuera: 'No jugás: te estás recuperando' };
const azar = () => Math.floor(Math.random() * 2 ** 31);
const deQuien = (id: string) => findClub('rugby', id)!, prom = (q: { nota: number; pj: number }) => (q.pj ? conComa(q.nota / q.pj) : '–');
/** Qué se juega. */
const que = (q: Cita) => (q.etapa === 'semi' ? 'Semifinal' : q.etapa === 'final' ? 'Final' : q.etapa === 'veco' ? (q.ko ? `Final del ${VECO}` : `${VECO}, partido ${q.n} de ${q.de}`) : q.etapa === 'juvenil' ? `Mundial M20, partido ${q.n} de ${q.de}` : q.etapa === 'seleccion' ? `Selección, partido ${q.n} de ${q.de}` : `Fecha ${q.n} de ${q.de}`);
/** Con qué equipo juega: la división de su club o, en una franquicia, el torneo. */
const enQue = (id: string, div: number) => (enFranquicia(id) ? ligaDe(id)?.name ?? '' : divisiones(deQuien(id))[div]);
/** Dónde está, en un renglón. */
export const dondeVa = (y: Yo) => (y.fin ? `${clubDe(y).name} · Se retiró a los ${y.p.age}` : `${clubDe(y).name} · ${enQue(y.club, y.div)} · ${y.p.age} años`);

/** El país por el que juega, y el botón para elegirlo. */
function Pais({ from, gender, onPick }: { from: string; gender: Club['gender']; onPick: (from: string) => void }) {
    const [abre, setAbre] = useState(false), nation = findClub('rugby', `${gender === 'f' ? 'natf' : 'nat'}-${from.toLowerCase()}`);
    return <><div className={c.elige}><span>País</span><button type="button" onClick={() => setAbre(true)}>{nation && <Flag id={nation.id} h={20} />}<span>{nation?.name ?? 'Elegir país'}</span><Arrow /></button></div>
        {abre && <Sheet wide title="¿De qué país es?" onClose={() => setAbre(false)}><TeamPicker sport="rugby" gender={gender} own={[]} only="sel" value={nation?.id} onPick={(x) => { onPick(countryOf(x.id, 'sel')); setAbre(false); }} /></Sheet>}</>;
}

/** «Tu jugador»: una carrera manejando a uno solo, desde la M19 de su club. */
export default function TuJugador({ yo, fav, nombre, prefs, onPrefs, onChange, onBack }: { yo: Yo | null; /** El club que se propone. */ fav?: Club; nombre: string; prefs: Prefs; onPrefs: (p: Prefs) => void; onChange: (y: Yo | null) => void; onBack: () => void }) {
    if (!yo || !soundYo(yo)) return <Alta fav={fav} nombre={nombre} roto={!!yo} onNew={onChange} onBack={onBack} />;
    return <Seguir y={yo} prefs={prefs} onPrefs={onPrefs} onChange={onChange} onBack={onBack} />;
}

/* ---------- empezar ---------- */
function Alta({ fav, nombre, roto, onNew, onBack }: { fav?: Club; nombre: string; roto: boolean; onNew: (y: Yo) => void; onBack: () => void }) {
    const [just] = useState(elegibles), partes = nombre.trim().split(/\s+/);
    const [first, setFirst] = useState(partes[0] ?? ''), [last, setLast] = useState(partes.slice(1).join(' ')), [pos, setPos] = useState<Pos>('AP'), [club, setClub] = useState<Club>(() => (fav && just.includes(fav.id) ? fav : deQuien(just[0]))), [seed, setSeed] = useState(azar), [pick, setPick] = useState(false), [suPais, setSuPais] = useState<string | null>(null), from = suPais ?? countryOf(club.id, club.group);
    useBack(pick ? null : onBack);
    const y = useMemo(() => nacer(club, { first: first.trim(), last: last.trim(), pos, from }, seed), [club, first, last, pos, seed, from]), why = !last.trim() ? 'Falta el apellido' : null;
    return <section className={k.hub}>
        <header className={k.hubBar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>Tu jugador<small>Manejás a uno solo. Arranca a los 18 en la M19.</small></h2>
            <button type="button" className={`${s.go} ${k.save}`} disabled={!!why} onClick={() => pasar(() => onNew(y))}>{why ?? 'Empezar'}</button></header>
        <div className={`${k.pane} ${t.ancho}`}><div className={c.ficha} data-parte="juego">
            <div className={t.foto}><Face shot="busto" sport="rugby" female={club.gender === 'f'} kit={club.kit} p={y.p} num={8} /><button type="button" className={s.alt} onClick={() => setSeed(azar())}>Otra cara</button></div>
            <div className={c.campos}>
                {roto && <p role="alert" className={s.note}>El jugador guardado es de un club que ya no está. Hay que empezar otro.</p>}
                <label>Nombre de pila<input value={first} maxLength={18} autoComplete="off" onChange={(e) => setFirst(e.target.value)} /></label>
                <label>Apellido<input value={last} maxLength={18} autoComplete="off" onChange={(e) => setLast(e.target.value)} /></label>
                <Stepper label="Posición" value={pos} onChange={(x) => setPos(x as Pos)} options={POSITIONS.rugby.map((x) => ({ id: x, label: POS_LABEL[x] }))} />
                <Pais from={from} gender={club.gender} onPick={setSuPais} />
                <div className={c.elige}><span>Club</span><button type="button" onClick={() => setPick(true)}><Crest id={club.id} name={club.name} kit={club.kit} size={30} /><span>{club.name}</span><Arrow /></button></div>
            </div></div></div>
        {pick && <Sheet wide title="¿En qué club empieza?" onClose={() => setPick(false)}><TeamPicker sport="rugby" gender={club.gender} own={[]} just={just} value={club.id} skip="sel" onPick={(q) => { setClub(q); setPick(false); }} /></Sheet>}
    </section>;
}

/* ---------- el año ---------- */
function Seguir({ y, prefs, onPrefs, onChange, onBack }: { y: Yo; prefs: Prefs; onPrefs: (p: Prefs) => void; onChange: (y: Yo | null) => void; onBack: () => void }) {
    const [part, setPart] = useState<Part>('inicio'), [juega, setJuega] = useState(false), [retoma, setRetoma] = useState<Guardado>(), [ask, setAsk] = useState<'otro' | 'retiro' | null>(null), [ajusta, setAjusta] = useState(false);
    const q = useMemo(() => proxima(y), [y]), club = clubDe(y), divs = divisiones(club), clave = `${y.seed}:${y.year}${y.casa ? 's' : ''}:${q?.clave ?? ''}`, m20 = useMemo(() => lista(y), [y]), pide = useMemo(() => metas(y, prefs.seconds), [y, prefs.seconds]);
    const cierra = (r?: Hecho) => onChange(cerrar(y, r));
    const deja = useSinTerminar(!!y.vivo, juega, 'yo', clave, (g) => { setRetoma(g); setJuega(true); }, () => cierra());
    useBack(juega || ask || ajusta ? null : onBack);
    const cancha = useMemo(() => { if (!juega || !q) return null; const e = equipos(y, q); return { ...faceOff('rugby', e.home, e.away), lado: e.lado }; }, [juega, q, y]);
    if (juega && q && cancha) {
        const liga = ligaDe(y.club), sel = q.etapa === 'juvenil' || q.etapa === 'seleccion', name = q.etapa === 'veco' ? VECO : q.etapa === 'juvenil' ? 'Mundial M20' : sel ? 'Selecciones' : liga?.name ?? '';
        const end = (r: MatchResult) => {
            const id = y.p.id, tries = (team: number) => r.scores.filter((g) => g.team === team && g.kind.startsWith('Try')).length, mios = r.scores.filter((g) => g.pid === id && g.team === cancha.lado);
            setRetoma(undefined); setJuega(false); setPart('inicio');
            cierra({ score: r.score, ht: tries(0), at: tries(1), ...(q.ko && r.winner >= 0 ? { w: r.winner as 0 | 1 } : {}), q: r.planilla?.[id], mins: r.mins?.[id] ?? 0, tries: mios.filter((g) => g.kind.startsWith('Try')).length, pts: mios.reduce((v, g) => v + g.points, 0), enseguida: r.enseguida?.[id] ?? 0, seg: prefs.seconds, lesion: r.injured.includes(id), fechas: r.bans[id] ?? 0 });
        };
        return <Escala local={cancha.local}><MatchScreen lugar={{ modo: 'yo', clave, como: 'juega' }} retoma={retoma} mio={{ id: y.p.id, metas: pide, ...(q.rol === 'suplente' ? { entra: 50 } : {}) }} sport="rugby" home={cancha.home} away={cancha.away} human={cancha.lado} difficulty={prefs.difficulty} seconds={prefs.seconds} seed={(y.seed ^ (y.casa ? 65537 : 0) ^ (y.year * 104729) ^ (y.k * 7919) ^ ((y.sel?.k ?? 0) * 31)) >>> 0} knockout={q.ko} female={club.gender === 'f'} title={que(q)} torneo={sel ? 'copa' : 'liga'} emblem={emblemOf({ sport: 'rugby', name, zone: sel ? undefined : liga?.zone })} quitNote="Si te vas, la fecha se simula y no cuenta lo que hiciste." onEnd={(r) => pasar(() => end(r), true)} onQuit={() => pasar(() => { deja(); setRetoma(undefined); setJuega(false); }, true)} /></Escala>;
    }
    // Al lado del nombre va lo del último partido; al empezar el año, lo que viene promediando.
    const jugado = y.ult?.nota ?? (y.t.pj ? y.t.nota / y.t.pj : null), notaAhora = jugado === null ? null : Math.round(jugado * 10) / 10;
    const jugar = () => pasar(() => { onChange({ ...y, vivo: true }); setJuega(true); }), u = y.ult;
    return <section className={k.hub}>
        <header className={k.hubBar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2><span className={t.conNota}>{nameOf(y.p)}{notaAhora !== null && <Nota v={notaAhora} />}</span><small>{dondeVa(y)}</small></h2></header>
        <Rail<Part> label="Tu jugador" value={part} onChange={setPart} items={PARTS.filter((x) => (x.id !== 'm20' || m20) && (x.id !== 'entreno' || !y.fin))} />
        <div key={part} className={k.pane} data-fix={part === 'inicio' || part === 'm20' ? '' : undefined} data-board={part === 'plantel' || part === 'liga' ? '' : undefined} data-alto={part === 'torneos' ? '' : undefined}>
            {part === 'inicio' && <div className={t.inicio}>
                <div className={t.carta}><PlayerCard c={{ sport: 'rugby', gender: club.gender, you: club }} p={{ ...y.p, club: club.id }} /></div>
                <div className={t.lado}>
                    {y.fin ? <Retirado y={y} onNew={() => setAsk('otro')} /> : termino(y) ? <Cierre y={y} divs={divs} onGo={(id) => pasar(() => onChange(otroAnio(y, id)))} onEnd={() => setAsk('retiro')} /> : <>
                        {u && <Ultimo y={y} divs={divs} />}
                        {q ? <div className={t.cita}><p className={t.cuando}><span>{que(q)}</span><span>{ROL[q.rol]}</span></p><div className={t.cruce}>{[q.h, q.a].map((id, i) => <span key={id} data-i={i}><Crest id={id} name={deQuien(id).name} kit={deQuien(id).kit} size={44} /><strong>{deQuien(id).name}</strong></span>)}</div>{pide.length > 0 && <ul className={t.metas} aria-label="Objetivos del partido">{pide.map((m) => <li key={m.id}>{pideMeta(m)}</li>)}</ul>}
                            <div className={t.botones}>{q.rol !== 'afuera' && <button type="button" className={s.go} onClick={jugar}>Jugar</button>}<button type="button" className={q.rol === 'afuera' ? s.go : s.alt} onClick={() => cierra()}>Simular</button><button type="button" className={s.alt} onClick={() => setAjusta(true)}>Ajustes</button></div></div>
                            : libre(y) && <div className={t.cita}><p>Tu club queda libre esta fecha.</p><div className={t.botones}><button type="button" className={s.go} onClick={() => cierra()}>Seguir</button></div></div>}
                        <Confianza y={y} divs={divs} />
                        {m20 && !termino(y) && y.ult?.corte === undefined && !y.sel && <button type="button" className={t.m20} data-on={(m20.puesto > 0 && m20.puesto <= CORTE) || undefined} onClick={() => setPart('m20')}><strong>{m20.puesto ? `Mundial M20: vas ${m20.puesto} de ${LISTA}` : 'Mundial M20: todavía no estás en la lista'}</strong><span>{`Entran ${CORTE}`}</span></button>}
                    </>}
                </div></div>}
            {part === 'entreno' && !y.fin && <Entreno y={y} onChange={onChange} />}
            {part === 'plantel' && <PlantelYo y={y} />}
            {part === 'liga' && <LigaYo y={y} />}
            {part === 'torneos' && <TorneosYo y={y} onLiga={() => setPart('liga')} />}
            {part === 'm20' && m20 && <Lista l={m20.l} puesto={m20.puesto} />}
            {part === 'carrera' && <Carrera y={y} />}
        </div>
        {ajusta && <Sheet title="Ajustes del partido" onClose={() => setAjusta(false)}><MatchPrefs sport="rugby" prefs={prefs} onChange={onPrefs} />{eligePais(y) && <Pais from={y.p.from ?? countryOf(club.id, club.group)} gender={club.gender} onPick={(x) => onChange(conPais(y, x))} />}<button type="button" className={s.alt} onClick={() => { setAjusta(false); setAsk('otro'); }}>Borrarlo y empezar con otro</button></Sheet>}
        {ask === 'retiro' && <Confirm title="Retirarte" text="Se termina la carrera de tu jugador. No se puede deshacer." yes="Retirarme" onYes={() => { setAsk(null); onChange(otroAnio(y, y.club, true)); }} onClose={() => setAsk(null)} />}
        {ask === 'otro' && <Confirm danger title="Empezar con otro" text="Se borra este jugador y todo lo que hizo. No se puede deshacer." yes="Borrar y empezar" onYes={() => { setAsk(null); onChange(null); }} onClose={() => setAsk(null)} />}
    </section>;
}
/** Los cincuenta que mira el entrenador del Mundial M20, con la línea por donde se corta. */
function Lista({ l, puesto }: { l: Citado[]; puesto: number }) {
    const filas = l.map((x, i) => ({ ...x, n: i + 1 })), [ref, style, ver, pager] = usePaginas(filas, 'm20', 210, 34);
    return <div className={t.lista}><p role="status">{puesto ? (puesto <= CORTE ? `Vas ${puesto} de ${LISTA}. Hoy entrás.` : `Vas ${puesto} de ${LISTA}. Hoy quedás afuera.`) : 'Todavía no estás en la lista.'} {`Al terminar el torneo quedan ${CORTE}. Subís jugando bien y con la confianza de tu entrenador.`}</p>
        <ul ref={ref} style={style}>{ver.map((x) => <li key={x.id} data-yo={x.yo} data-fuera={x.n > CORTE || undefined} data-corte={x.n === CORTE || undefined}><i>{x.n}</i><span translate="no">{x.name}</span><small>{POS_LABEL[x.pos]}</small></li>)}</ul>{pager}</div>;
}
/** Cuánto confía el entrenador, con las dos marcas que importan. */
function Confianza({ y, divs }: { y: Yo; divs: string[] }) {
    const arriba = y.div < 3 && !y.casa ? divs[y.div + 1] : null, linea = marca(y), otro = useMemo(() => (y.sel ? null : peleaCon(y)), [y]), otroVale = otro ? `${nameOf(otro.p)} (${ovr(otro.p)})` : '';
    return <div className={t.confia}><div className={t.juntos}>{otro && <p className={t.pelea}>{y.conf >= linea ? `Te pelea el puesto ${otroVale}` : `Peleás el puesto con ${otroVale}`}{otro.prom !== null && <Nota v={Math.round(otro.prom * 10) / 10} />}</p>}<p id="confianza">{arriba && y.conf >= SUBE && ovr(y.p) < hace(y) ? `Para subir te falta valer ${hace(y)}` : otro ? `Confianza: ${y.conf}` : `Confianza del entrenador: ${y.conf}`}</p></div><div role="meter" aria-labelledby="confianza" aria-valuenow={y.conf} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${y.conf}%` }} /><em style={{ left: `${linea}%` }} />{arriba && <em style={{ left: `${SUBE}%` }} />}</div>
        <p aria-hidden="true"><span style={{ left: `${linea}%` }}>Titular</span>{arriba && <span style={{ left: `${SUBE}%` }}>{arriba}</span>}</p></div>;
}
function Ultimo({ y, divs }: { y: Yo; divs: string[] }) {
    const u = y.ult!, cosas = [u.paso === 1 ? `Subís a ${divs[y.div]}` : u.paso === -1 ? `Bajás a ${divs[y.div]}` : null, u.campeon ? 'Salieron campeones' : null, u.puesto && u.el ? (u.puesto > 0 ? `Le ganaste el puesto a ${u.el.name}` : `${u.el.name} te sacó el puesto`) : null, u.corte === undefined ? null : u.corte > 0 && u.corte <= CORTE ? `Quedaste entre los ${CORTE} del Mundial M20` : u.corte ? `Quedaste afuera del Mundial M20: puesto ${u.corte}` : 'No estuviste en la lista del Mundial M20', u.entreno ? `Sumaste un punto en ${skillLabel('rugby', y.p.pos, u.entreno).toLowerCase()} entrenando` : u.aprendio ? `Ya podés jugar de ${POS_LABEL[u.aprendio].toLowerCase()}` : null, u.ovr ? `Tu valoración sube a ${u.ovr}` : u.baja ? `Tu valoración baja a ${u.baja}` : null, u.fuera ? (u.fuera === 1 ? 'Te perdés la próxima fecha' : `Te perdés ${u.fuera} fechas`) : null].filter((x): x is string => !!x);
    return <div className={t.ultimo} role="status" data-w={u.mio > u.suyo ? 'G' : u.mio < u.suyo ? 'P' : 'E'}><b>{u.mio}-{u.suyo}</b><span className={t.contra}>contra {deQuien(u.rival).name}</span>{u.nota !== null && <span>Tu puntaje: <Nota v={u.nota} /></span>}{!!u.el?.nota && <span><b translate="no" className={t.el}>{u.el.name}</b> <Nota v={u.el.nota} /></span>}{u.metas && <span>{`Objetivos: ${u.metas.filter((m) => m.ok).length} de ${u.metas.length}`}</span>}{cosas.map((x) => <strong key={x}>{x}</strong>)}</div>;
}
/** Se terminó el torneo: cómo salió, quién lo quiere y seguir. */
function Cierre({ y, divs, onGo, onEnd }: { y: Yo; divs: string[]; onGo: (id?: string) => void; onEnd: () => void }) {
    const l = useMemo(() => ofertas(y), [y]), fr = useMemo(() => franquicia(y), [y]), campeon = llave(y)?.campeon, sel = seleccion(y), corte = y.ult?.corte, sra = fr ? ligaDe(fr)?.name : '';
    return <div className={t.cierre}><h3>{campeon === y.club ? `Campeones con ${y.casa ? clubDe(y).name : divs[y.div]}` : campeon ? `Salió campeón ${deQuien(campeon).name}` : 'Terminó la temporada'}</h3>
        <p>{`${y.t.pj} partidos, ${y.t.tries} tries, puntaje ${prom(y.t)}`}</p>{y.veco && <p>{ganoVeco(y) ? `Y campeones del ${VECO}, contra los mejores M19 del país.` : `Jugaron el ${VECO}, con los campeones M19 de cada región.`}</p>}{y.sel && sel && <p>{y.sel.mayor ? `Jugaste con la selección: ${sel.name}` : `Jugaste el Mundial M20 con ${sel.name}`}</p>}{!y.sel && corte !== undefined && <p>{corte ? `Quedaste afuera del Mundial M20: puesto ${corte} de ${LISTA}, y entraban ${CORTE}.` : 'No estuviste en la lista del Mundial M20.'}</p>}
        {fr && <><p>{`Te llaman para el ${sra}. Lo jugás primero y después volvés a tu club. Es la mejor puerta para irte afuera.`}</p><div className={t.ofertas}><button type="button" className={s.go} onClick={() => onGo(fr)}><Crest id={fr} name={deQuien(fr).name} kit={deQuien(fr).kit} size={30} />{`Jugar en ${deQuien(fr).name}`}</button></div></>}
        {l.length > 0 && <><p>Te quieren estos clubes. Ahí hay que ganarse el lugar de nuevo.</p><div className={t.ofertas}>{l.map((id) => <button key={id} type="button" className={s.alt} onClick={() => onGo(id)}><Crest id={id} name={deQuien(id).name} kit={deQuien(id).kit} size={30} />{`Pasar a ${deQuien(id).name}`}</button>)}</div></>}
        <div className={t.botones}><button type="button" className={fr ? s.alt : s.go} onClick={() => onGo()}>{vuelve(y) ? `Volver a ${deQuien(y.casa!.club).name}` : y.p.age + 1 >= RETIRO ? 'Terminar la carrera' : l.length || fr ? 'Quedarme en mi club' : 'Otra temporada'}</button>{puedeRetirarse(y) && <button type="button" className={s.alt} onClick={onEnd}>Retirarme</button>}</div></div>;
}
function Retirado({ y, onNew }: { y: Yo; onNew: () => void }) {
    const q = total(y), copas = y.hist.reduce((v, x) => v + Number(!!x.campeon) + Number(!!x.veco), 0);
    return <div className={t.cierre}><h3>{`Colgó los botines a los ${y.p.age}`}</h3><Numeros l={[['Partidos', q.pj], ['Tries', q.tries], ['Partidos con la selección', y.caps], ['Campeonatos', copas]]} /><div className={t.botones}><button type="button" className={s.go} onClick={onNew}>Empezar con otro</button></div></div>;
}
const Numeros = ({ l }: { l: [string, string | number][] }) => <dl className={t.numeros}>{l.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>;
/** Quién se suma a ayudarlo y qué cambia. */
const AYUDA: Record<Ayuda, [string, string]> = { preparador: ['Preparador físico', 'Con doble turno llega más entero al partido.'], kinesiologo: ['Kinesiólogo', 'Las lesiones duran una fecha menos.'], mentor: ['Un referente del club', 'Lo que entrena le rinde antes.'] };
/** Qué entrena entre partido y partido. Además de esto, crece jugando. */
function Entreno({ y, onChange }: { y: Yo; onChange: (y: Yo) => void }) {
    const p: Player = y.p, l = porAprender(p), ya = susPuestos(p), falta = cadaCuanto(y) - (y.av ?? 0), pj = total(y).pj, skill = (x: SkillKey) => skillLabel('rugby', p.pos, x);
    const va = y.apr ? (falta === 1 ? `Le falta 1 fecha para jugar de ${POS_LABEL[y.apr].toLowerCase()}.` : `Le faltan ${falta} fechas para jugar de ${POS_LABEL[y.apr].toLowerCase()}.`) : !y.foco ? 'Mejora jugando. Si además entrena algo, suma ahí.' : !sirve(p, y.foco) ? 'Ya llegó a su techo en eso. Elegí otra cosa.' : falta === 1 ? `Le falta 1 fecha para sumar un punto en ${skill(y.foco).toLowerCase()}.` : `Le faltan ${falta} fechas para sumar un punto en ${skill(y.foco).toLowerCase()}.`;
    return <div className={t.entreno}>
        <div><Stepper label="Qué entrena" value={y.apr ? `p:${y.apr}` : y.foco ?? ''} onChange={(v) => onChange(entrenar(y, v.startsWith('p:') ? { apr: v.slice(2) as Pos } : { foco: (v || null) as SkillKey | null }))} options={[{ id: '', label: 'Nada en especial' }, ...SKILL_KEYS.map((x) => ({ id: x, label: skill(x) })), ...l.map((x) => ({ id: `p:${x}`, label: `Jugar de ${POS_LABEL[x].toLowerCase()}` }))]} />
            <Stepper label="Cuánto entrena" value={y.doble ? 'doble' : ''} onChange={(v) => onChange(entrenar(y, { doble: v === 'doble' }))} options={[{ id: '', label: 'Normal' }, { id: 'doble', label: 'Doble turno' }]} />
            {ya.length > 1 && <Stepper label="Juega de" value={p.pos} onChange={(v) => onChange(cambiaPuesto(y, v as Pos))} options={ya.slice().sort().map((x) => ({ id: x, label: POS_LABEL[x] }))} />}
            <p role="status"><b>{va}</b></p><p>{y.doble ? `Con doble turno aprende antes, pero llega con ${energia({ ...y, foco: y.foco ?? 'res' })} de energía al partido.` : 'Con doble turno aprende antes, pero llega más cansado al partido.'}</p></div>
        <div><h3>Quién lo ayuda</h3><ul>{AYUDAS.map((q) => { const si = pj >= q.pj; return <li key={q.id} data-si={si || undefined}><strong>{AYUDA[q.id][0]}</strong><span>{AYUDA[q.id][1]}</span>{!si && <small>{`Se suma a los ${q.pj} partidos. Llevás ${pj}.`}</small>}</li>; })}</ul></div>
    </div>;
}
function Carrera({ y }: { y: Yo }) {
    const q = total(y);
    return <div className={t.carrera}>
        <Numeros l={[['Partidos', q.pj], ['Tries', q.tries], ['Puntos', q.pts], ['Tackles', q.tackles], ['Metros', q.metros], ['Puntaje', prom(q)], ['Selección', y.caps], ['Selección juvenil', y.juv]]} />
        {y.hist.length > 0 && <table className={t.anios}><thead><tr><th scope="col">Año</th><th scope="col">Club</th><th scope="col">División</th><th scope="col">Partidos</th><th scope="col">Tries</th><th scope="col">Puntaje</th></tr></thead><tbody>{y.hist.slice().reverse().map((h) => { const q = findClub('rugby', h.club) ?? clubDe(y); return <tr key={`${h.year}-${h.club}`}><td>{h.year + 1}</td><th scope="row">{q.name}</th><td>{enQue(q.id, h.div)}{h.campeon && <b> Campeón</b>}</td><td>{h.pj}</td><td>{h.tries}</td><td>{prom(h)}</td></tr>; })}</tbody></table>}
    </div>;
}
