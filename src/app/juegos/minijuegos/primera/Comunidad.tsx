/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { armarBase, claseDe, contar, leerBase, loMio, MAX_BASE, type Armado, type Base, type Clase, type Cuenta, type Puesta } from '@/features/primera/data/base';
import { CLASES, PESO, titulo as limpio, type Publicacion, type Tipo } from '@/features/primera/data/comunidad';
import { nuevoJugador } from '@/features/primera/data/creado';
import { conLogo, POS_LABEL, type Player, type Sport } from '@/features/primera/data/model';
import type { Molde } from '@/features/primera/data/molde';
import { sueltos, traerClub, traerTodo, tuyo, type Suelto } from '@/features/primera/data/partes';
import { norm } from '@/features/primera/data/paises';
import { yaNoJuega } from '@/features/primera/data/past';
import type { League } from '@/features/primera/season/custom';
import { Escalera, Fondo, Tabla } from './Crear';
import Face from './Face';
import { Shirt } from './Shirt';
import { imagenesZip, leerPack } from '@/features/primera/data/pack';
import { avisar, bajar, borrar, hayVersionNueva, listar, mias, publicar, puntuar, type Vuelta } from './comunidadRed';
import { Confirm, Icon, Sheet } from './menu';
import type { Lista as Nombrados } from './nombres';
import { comoEsta, instalarLogos, packInstalado } from './packLogos';
import Partes from './Partes';
import { protect } from './storage';
import { Shield } from './Shield';
import { Crest, useBack } from './ui';
import s from './game.module.css';
import m from './modes.module.css';
import c from './comunidad.module.css';
import t from './crear.module.css';

type Parte = Tipo | Clase | 'tuyo';
const PARTES: Record<Parte, string> = { logos: 'Nombres y logos', club: 'Clubes', jugador: 'Jugadores', torneo: 'Torneos', formato: 'Formatos', division: 'Divisiones', nombres: 'Nombres de los clubes', base: 'Bases de datos', tuyo: 'Lo tuyo' };
/** Cómo se habla de cada cosa que se comparte de a una. */
const DE: Record<Clase, { uno: string; publicar: string; nada: string; como: string }> = {
    club: { uno: 'Club', publicar: 'Publicar un club', nada: 'Todavía nadie publicó un club. El primero puede ser tuyo.', como: 'Acá van los clubes que retocaste y los que armaste en Crear.' },
    jugador: { uno: 'Jugador', publicar: 'Publicar un jugador', nada: 'Todavía nadie publicó un jugador. El primero puede ser tuyo.', como: 'Acá van los jugadores que creaste en Crear.' },
    torneo: { uno: 'Torneo', publicar: 'Publicar un torneo', nada: 'Todavía nadie publicó un torneo. El primero puede ser tuyo.', como: 'Acá van las ligas propias que armaste en Crear. Viajan sin los resultados.' },
    formato: { uno: 'Formato', publicar: 'Publicar un formato', nada: 'Todavía nadie publicó un formato. El primero puede ser tuyo.', como: 'Acá van las ligas con varias divisiones que armaste en Armá tu liga.' },
    division: { uno: 'División', publicar: 'Publicar una división', nada: 'Todavía nadie publicó una división. La primera puede ser tuya.', como: 'Acá van las divisiones que armaste en Crear.' },
    nombres: { uno: 'Nombres de los clubes', publicar: 'Publicar tus nombres', nada: 'Todavía nadie publicó nombres. Los primeros pueden ser tuyos.', como: 'Acá van los nombres que cambiaste en Editar clubes y los que trajiste de un archivo.' },
};
/** Los nombres y los logos se buscan juntos: primero los nombres. Si una de las dos no llega, va la otra. */
const nombresYLogos = async (sport: Sport, nuevas: boolean): Promise<Vuelta<{ lista: Publicacion[] }>> => {
    const [n, l] = await Promise.all([listar('base', sport, nuevas, 'nombres'), listar('logos', sport, nuevas)]);
    return n.ok === false ? l : l.ok === false ? n : { ok: true, d: { lista: [...n.d.lista, ...l.d.lista] } };
};
const claseEn = (p: Parte | null) => CLASES.find((x) => x === p);
const esEquipo = () => { const all = new Set((['rugby', 'hockey'] as const).flatMap((q) => conLogo(q).map((x) => x.id))); return (id: string) => all.has(id); };
const miles = (n: number) => n.toLocaleString('es-AR'), mega = (n: number) => (n < 1e5 ? 'menos de 0,1 MB' : `${(n / 1e6).toLocaleString('es-AR', { maximumFractionDigits: 1 })} MB`);
/** Qué trae, en pocas palabras. */
const todas = (q: Cuenta) => ([[q.logos, 'logo', 'logos'], [q.clubes, 'club cambiado', 'clubes cambiados'], [q.nuevos, 'club nuevo', 'clubes nuevos'], [q.divisiones, 'división', 'divisiones']] as [number | undefined, string, string][]).filter(([n]) => n).map(([n, one, many]) => `${miles(n!)} ${n === 1 ? one : many}`);
const equipos = (n: number) => `${n} ${n === 1 ? 'equipo' : 'equipos'}`;
const trae = (q: Cuenta): string[] => q.clase === 'jugador' && q.jugador ? [POS_LABEL[q.jugador.pos], `${q.jugador.v} de valoración`] : q.clase === 'club' ? [q.nuevos ? 'Club nuevo' : 'Club retocado', ...(q.jugadores ? [`${q.jugadores} jugadores`] : [])] : q.nombres ? [`${miles(q.nombres)} nombres`] : q.clase === 'formato' ? [`${q.divisiones} divisiones`, `${q.equipos} clubes`] : q.equipos ? [equipos(q.equipos)] : todas(q);
const guardarArchivo = (b: Blob, name: string) => { const url = URL.createObjectURL(b), a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000); };
const archivo = (t: string, tipo: Tipo) => `${t.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '-').toLowerCase()}.${tipo === 'base' ? 'json' : 'zip'}`;
const Lista = ({ de }: { de: string[] }) => <>{de.map((q, i) => <span key={q}>{i > 0 && ' · '}<span className={c.cosa}>{q}</span></span>)}</>;

/** Los ocho más fuertes, para el dibujo de la carta de los logos. */
const fuertes = (sport: Sport) => conLogo(sport).filter((x) => x.gender === (sport === 'hockey' ? 'f' : 'm') && !yaNoJuega(x.id)).sort((a, b) => b.level - a.level).filter((x, i, l) => l.findIndex((y) => y.name === x.name) === i).slice(0, 8);

/** Lo que comparten otros, para bajar e instalar, y lo propio, para publicar. Al entrar se elige qué: cada cosa tiene su lugar. Lo que se instala queda en el dispositivo. */
export default function Comunidad({ inicio, onLogos, sport, uid, q, base, onBase, onParte, onQuitar, onBack, leagues, nombres, onNombres }: { /** Entra derecho a esa sección, y al volver sale. */ inicio?: Parte; /** Abre la pantalla para ponerles logo. */ onLogos: () => void; /** El complemento de nombres que está puesto. */ nombres: Nombrados | null; /** Lo cambia o lo quita. Falso si no entró en el dispositivo. */ onNombres: (n: Nombrados | null) => boolean; sport: Sport; /** Los torneos armados a mano. */ leagues: League[]; /** La cuenta abierta. */ uid: string | null; /** Lo armado a mano, con lo de la base que esté puesta. */ q: Armado; base: Puesta | null; /** Falso si no entró en el dispositivo. */ onBase: (b: Base, autor: string) => boolean; /** Suma una parte de una base: un club, una formación, un jugador, una división o un torneo. */ onParte: (q: Pick<Armado, 'edits' | 'teams'> & Partial<Armado>, torneo?: Molde) => boolean; onQuitar: () => void; onBack: () => void }) {
    const [parte, setParte] = useState<Parte | null>(inicio ?? null), [nuevas, setNuevas] = useState(false), [lista, setLista] = useState<Publicacion[] | null>(null), [mal, setMal] = useState(''), [ver, setVer] = useState<Publicacion | null>(null), [said, setSaid] = useState(''), [n, setN] = useState(0);
    const [ask, setAsk] = useState<{ title: string; text: string; yes: string; run: () => void; danger?: boolean } | null>(null), [nueva, setNueva] = useState<Tipo | Suelto | null>(null), /** Qué se vino a publicar: solo eso se muestra. */ [solo, setSolo] = useState<Clase | null>(null), file = useRef<HTMLInputElement>(null), [abierta, setAbierta] = useState<Base | null>(null), [word, setWord] = useState('');
    const otra = useCallback(() => { setLista(null); setMal(''); setN((x) => x + 1); }, []);
    useEffect(() => {
        if (!parte || (parte === 'tuyo' && !uid)) return;
        let on = true;
        void (parte === 'tuyo' ? mias() : claseEn(parte) ? listar('base', sport, nuevas, claseEn(parte)) : parte === 'logos' ? nombresYLogos(sport, nuevas) : listar(parte as Tipo, sport, nuevas)).then((r: Vuelta<{ lista: Publicacion[] }>) => { if (!on) return; if (r.ok === false) setMal(r.why); else setLista(r.d.lista); });
        return () => { on = false; };
    }, [parte, sport, nuevas, uid, n]);
    // En la portada, si el pack de logos tiene una versión nueva, la puerta lo dice.
    const [hayNuevo, setHayNuevo] = useState(false);
    useEffect(() => { if (parte || !packInstalado()) return; let on = true; void hayVersionNueva(sport, nombres).then((v) => { if (on) setHayNuevo(v); }); return () => { on = false; }; }, [parte, sport, nombres]);
    const go = (p: Parte | null, que: Clase | null = null) => { if (p === parte) return; setParte(p); setSolo(que); setLista(null); setMal(''); setSaid(''); setWord(''); };
    const atras = () => (inicio && parte === inicio ? onBack() : go(solo)); useBack(parte ? atras : null);
    const mio = loMio(q, base), hayMio = mio.edits.length + mio.teams.length + mio.divisions.length > 0, unos = parte === 'tuyo' && uid ? sueltos(sport, mio, leagues, q, nombres && !nombres.autor ? nombres.nombres : undefined).filter((x) => !solo || x.clase === solo) : [];
    /** Un club, un jugador, una división o un torneo sueltos: entran como propios y reemplazan al que había. */
    const ponerUno = (b: Base, clase: Clase, autor: string): string | null => {
        if (clase === 'nombres') {
            const run = () => { setAsk(null); if (onNombres({ nombre: b.nombre, autor, nombres: b.nombres!, ...(b.jugadores ? { jugadores: b.jugadores } : {}) })) { void protect(); setVer(null); setMal(''); setSaid('Los clubes ya tienen esos nombres. Se ven solo en este dispositivo.'); } else setMal('No queda lugar en este dispositivo para guardarlo.'); };
            if (nombres) setAsk({ title: 'Cambiar los nombres', text: 'Los que tenés puestos se quitan y quedan los nuevos.', yes: 'Cambiarlos', run }); else run();
            return null;
        }
        const all = [...b.edits, ...b.teams], x = all[0]; if (clase === 'jugador') { setVer(null); setAbierta(b); return null; }
        const nombre = clase === 'club' ? x.name : clase === 'formato' ? b.divisions.find((d) => !d.up)!.name.split(', ')[0] : clase === 'division' ? b.divisions[0].name : b.torneo!.name;
        const run = () => {
            setAsk(null); const ok = clase === 'club' ? onParte(traerClub(q, x)) : onParte(traerTodo(q, clase === 'formato' ? { ...b, edits: [] } : b), b.torneo);
            if (ok) { void protect(); setVer(null); setMal(''); setSaid(clase === 'torneo' ? `${nombre} ya está en Ligas propias. En Editar elegís con cuál jugás.` : clase === 'formato' ? `${nombre} ya está en Mis formatos. Lo elegís al empezar una carrera.` : `${nombre} ya está en tu juego.`); } else setMal('No queda lugar en este dispositivo para guardarlo.');
        };
        const pisa = (clase === 'formato' ? b.teams : all).filter((y) => tuyo(q, y.id)).map((y) => y.name), otra = b.divisions.some((d) => q.divisions.some((y) => y.id === d.id));
        if (clase === 'club' && pisa.length) setAsk({ title: 'Ese club ya lo cambiaste', text: 'El tuyo se borra y queda el que descargás.', yes: 'Reemplazarlo', run, danger: true });
        else if (otra && clase === 'formato') setAsk({ title: 'Ese formato ya lo tenés', text: 'El tuyo se borra y queda el que descargás. Las carreras empezadas siguen con el suyo.', yes: 'Reemplazarlo', run, danger: true });
        else if (otra) setAsk({ title: 'Esa división ya la tenés', text: 'La tuya se borra y queda la que descargás, con sus clubes.', yes: 'Reemplazarla', run, danger: true });
        else if (pisa.length) setAsk({ title: 'Trae clubes que ya cambiaste', text: `Los tuyos se borran y quedan los que descargás: ${pisa.slice(0, 6).join(', ')}.`, yes: 'Reemplazarlos', run, danger: true });
        else run();
        return null;
    };
    /** Instala, y antes pregunta si algo de lo que hay se va a reemplazar. Devuelve qué salió mal. */
    const poner = async (b: Blob, tipo: Tipo, autor: string, de?: Publicacion): Promise<string | null> => {
        if (tipo === 'logos') {
            const r = await leerPack(b, esEquipo()); if (r.ok === false) return r.why;
            // Al lado de los logos puede traer los nombres de clubes y jugadores: entran juntos.
            const z = await imagenesZip(b), textos = z.ok ? await Promise.all(z.textos.map((f) => f())) : [], b2 = textos.flatMap((t) => { const q = t ? leerBase(t) : null; return q?.ok && q.base.nombres && q.base.sport === sport ? [q.base] : []; })[0];
            const otro = !!de && comoEsta(de, nombres) !== null, run = () => { setAsk(null); void instalarLogos(r.pack, sport, de?.fecha ? { id: de.id, fecha: de.fecha } : undefined, otro).then((ok) => { if (ok) { void protect(); setVer(null); if (b2 && !onNombres({ nombre: r.pack.nombre || b2.nombre, autor, nombres: b2.nombres!, ...(de?.fecha ? { fecha: de.fecha } : {}), ...(b2.jugadores ? { jugadores: b2.jugadores } : {}) })) { setMal('Los logos ya están puestos, pero no quedó lugar para los nombres.'); return; } setSaid(otro ? 'Ya tenés la última versión.' : b2 ? 'Los logos y los nombres ya están puestos.' : 'Los logos ya están puestos.'); } else setMal('No queda lugar en este dispositivo para guardar el pack.'); }); };
            if (!otro && (packInstalado() || (b2 && nombres))) setAsk({ title: 'Cambiar el pack', text: b2 ? 'Los logos y los nombres que tenés puestos se borran y quedan los nuevos.' : 'El que tenés puesto se borra y queda el nuevo.', yes: 'Cambiarlo', run, danger: true }); else run();
            return null;
        }
        if (b.size > MAX_BASE) return 'Esa base de datos es demasiado grande.';
        const r = leerBase(await b.text()); if (r.ok === false) return r.why; if (r.base.sport !== sport) return 'Esa base de datos es del otro deporte.';
        const clase = claseDe(r.base); if (clase) return ponerUno(r.base, clase, autor);
        const run = () => { setAsk(null); if (onBase(r.base, autor)) { void protect(); setVer(null); setSaid('La base de datos ya está puesta. Vale para todos los modos.'); } else setMal('No queda lugar en este dispositivo para guardar la base de datos.'); };
        const pisa = r.base.edits.filter((x) => mio.edits.some((y) => y.id === x.id)).length + r.base.divisions.filter((x) => mio.divisions.some((y) => y.id === x.id)).length;
        if (base || pisa) setAsk({ title: 'Poner esta base de datos', text: base ? 'La que tenés puesta se quita. Lo que armaste vos se guarda.' : 'Trae clubes o ligas que vos también cambiaste. Se ven como vienen en ella y, si la quitás, vuelven los tuyos.', yes: 'Ponerla', run }); else run();
        return null;
    };
    /** La abre para elegir qué parte llevarse. Devuelve qué salió mal. */
    const abrirla = async (b: Blob): Promise<string | null> => {
        if (b.size > MAX_BASE) return 'Esa base de datos es demasiado grande.';
        const r = leerBase(await b.text()); if (r.ok === false) return r.why; if (r.base.sport !== sport) return 'Esa base de datos es del otro deporte.';
        if (!r.base.edits.length && !r.base.teams.length) return 'Esa base de datos trae solo divisiones. Se descarga entera.';
        setVer(null); setAbierta(r.base); return null;
    };
    const traer = async (f: File | undefined) => { if (!f) return; setMal(''); setSaid(''); const why = await poner(f, /\.zip$/i.test(f.name) ? 'logos' : 'base', ''); if (why) setMal(why); };
    const entrar = <Link className={`${s.go} ${c.entrar}`} href={`/login?returnTo=/juegos/minijuegos/primera-${sport}`}><>Entrar a tu cuenta</></Link>;
    const busca = norm(word.trim()), vistas = (lista ?? []).filter((x) => !busca || [x.titulo, ...x.cuenta.muestra].some((n) => norm(n).includes(busca)));
    const top = fuertes(sport), puerta = (id: Parte, sub: string, art: ReactNode) => <button type="button" className={t.tile} onClick={() => go(id)}><span className={t.art} aria-hidden="true">{art}</span><strong>{PARTES[id]}</strong><span>{sub}</span></button>, clase = claseEn(parte);
    if (!parte) return <section className={c.pagina}>
        <header className={s.bar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>Comunidad</h2><button type="button" className={`${s.alt} ${c.propio}`} onClick={() => go('tuyo')}>Publicar lo tuyo</button></header>
        <div className={c.puertas}>
            {puerta('logos', hayNuevo ? 'Hay una versión nueva para actualizar' : 'Los escudos y los nombres de los equipos', <span className={t.logos}>{top.map((x) => <Shield key={x.id} big name={x.name} kit={x.kit} size={110} />)}</span>)}
            {puerta('club', 'Con su camiseta y su plantel', <span className={t.ropa}><Shirt sport={sport} kit={top[0].kit} female={top[0].gender === 'f'} name={top[0].name} size={150} /></span>)}
            {puerta('jugador', 'Para el club que quieras', <><Fondo>{[-60, 10, 80, 150].map((y) => <path key={y} d={`M-20 ${y + 110} 200 ${y} 420 ${y + 110} V${y + 146} L200 ${y + 36} -20 ${y + 146}Z`} opacity=".06" />)}</Fondo><span className={t.cara}><Face shot="busto" sport={sport} female={top[1].gender === 'f'} kit={top[1].kit} p={nuevoJugador(sport, top[1], sport === 'rugby' ? 'AP' : 'DL', 22)} /></span></>)}
            {puerta('torneo', 'Armados y listos para jugar', <Tabla />)}
            {puerta('formato', 'Ligas enteras para tu carrera', <Escalera />)}
            {puerta('division', 'Con sus clubes y sus ascensos', <Escalera />)}
            {puerta('base', 'Todo junto, de una vez', <span className={t.mazo}>{[[-15, -26], [13, 26], [-2, 0]].map(([r, x], i) => <span key={i} style={{ '--r': `${r}deg`, '--x': `${x}%` } as CSSProperties}><Shield big name={top[i + 3].name} kit={top[i + 3].kit} size={120} /></span>)}</span>)}
        </div>
    </section>;
    return <section className={c.pagina}>
        <header className={s.bar}><button type="button" className={s.back} onClick={atras}>Volver</button><h2>{solo ? DE[solo].publicar : PARTES[parte]}</h2>{parte !== 'tuyo' && <button type="button" className={`${s.alt} ${c.propio}`} onClick={() => go('tuyo', clase ?? null)}>{clase ? DE[clase].publicar : 'Publicar lo tuyo'}</button>}</header>
        <div className={c.cuerpo}>
            {said && <p className={s.done} role="status">{said}</p>}
            {base && (parte === 'base' || (parte === 'tuyo' && !solo)) && <div className={c.puesta}><p>Tenés puesta <b translate="no">{base.nombre || 'una base de datos'}</b>{base.autor && <> · <>Subido por</> <b translate="no">{base.autor}</b></>}</p><button type="button" className={s.alt} onClick={() => setAsk({ title: 'Quitar la base de datos', text: 'Los clubes vuelven a como los tenías. Lo que usa una carrera se queda.', yes: 'Quitarla', danger: true, run: () => { setAsk(null); onQuitar(); setSaid('Se quitó la base de datos.'); } })}>Quitarla</button></div>}
            {(parte === 'logos' || parte === 'base' || parte === 'nombres') && (nombres ? <div className={c.puesta}><p>Tenés puestos los nombres <b translate="no">{nombres.nombre || 'de un archivo'}</b>{nombres.autor && <> · <>Subido por</> <b translate="no">{nombres.autor}</b></>}</p>{parte === 'base' && <button type="button" className={s.alt} onClick={() => go('logos')}>Ver otros</button>}<button type="button" className={s.alt} onClick={() => setAsk({ title: 'Quitar los nombres', text: 'Los clubes vuelven a llamarse como en el juego. Tus partidas siguen igual.', yes: 'Quitarlos', danger: true, run: () => { setAsk(null); if (onNombres(null)) setSaid('Los clubes volvieron a sus nombres del juego.'); } })}>Quitarlos</button></div>
                : <div className={c.puesta}><p><b>Nombres de los clubes</b><br /><>El juego los llama por su ciudad y sus colores. Con un complemento les ponés otros nombres, solo en este dispositivo.</></p>{parte === 'base' && <button type="button" className={s.go} onClick={() => go('logos')}>Ver los nombres</button>}</div>)}
            {parte === 'logos' && nombres && !packInstalado() && <div className={c.puesta}><p><b>Ahora, los logos</b><br /><>Elegí muchas imágenes juntas de tu dispositivo y cada club se queda con la suya.</></p><button type="button" className={s.go} onClick={onLogos}>Poner los logos</button></div>}
            {parte === 'tuyo' ? !solo && <div className={c.hacer}>
                <div><h3>Tu base de datos</h3>{hayMio ? <><p><Lista de={todas(contar(mio, sport))} /></p><div className={s.actions}>{uid && <button type="button" className={s.go} onClick={() => setNueva('base')}>Publicarla</button>}<button type="button" className={s.alt} onClick={() => guardarArchivo(new Blob([armarBase(sport, '', mio)], { type: 'application/json' }), `base-de-datos-${sport}.json`)}>Guardar en un archivo</button></div></> : <p>Se arma sola con lo que hacés en Crear: clubes retocados, equipos nuevos, jugadores y divisiones.</p>}</div>
                <div><h3>Tus logos</h3><p>Un .zip de hasta {PESO.logos / 1e6} MB con un PNG de 500 × 500 por equipo.</p><div className={s.actions}>{uid ? <button type="button" className={s.alt} onClick={() => setNueva('logos')}>Publicar un pack</button> : null}<button type="button" className={s.alt} onClick={() => file.current?.click()}>Traer un archivo</button><input ref={file} type="file" accept=".json,.zip,application/json,application/zip" hidden onChange={(e) => { void traer(e.target.files?.[0]); e.target.value = ''; }} /></div></div>
            </div> : <div className={c.orden}><div role="radiogroup" aria-label="Orden" className={c.pildoras}>{([[false, 'Lo más bajado'], [true, 'Lo más nuevo']] as const).map(([v, label]) => <button key={label} type="button" role="radio" aria-checked={nuevas === v} onClick={() => { if (nuevas !== v) { setNuevas(v); setLista(null); setMal(''); } }}>{label}</button>)}</div>{parte !== 'logos' && !!lista?.length && <input type="search" className={c.busca} value={word} placeholder={parte === 'base' ? 'Buscar un club' : 'Buscar por nombre'} aria-label={parte === 'base' ? 'Buscar un club' : 'Buscar por nombre'} autoComplete="off" onChange={(e) => setWord(e.target.value)} />}</div>}
            {parte === 'tuyo' && uid && CLASES.filter((x) => (solo ? x === solo : unos.some((y) => y.clase === x))).map((x) => { const l = unos.filter((y) => y.clase === x); return <div key={x}><h3>{solo ? 'Elegí cuál' : DE[x].publicar}</h3>{l.length ? <ul className={c.gente}>{l.map((y) => <li key={y.id}><button type="button" onClick={() => { setSaid(''); setNueva(y); }}><Crest id={y.de.id} name={y.de.name} kit={y.de.kit} size={34} />{y.nombre ? <strong translate="no">{y.nombre}</strong> : <strong>Los nombres que pusiste</strong>}</button></li>)}</ul> : <p>{DE[x].como}</p>}</div>; })}
            {mal && <div className={c.vacio}><p role="alert">{mal}</p><button type="button" className={s.alt} onClick={otra}>Probar de nuevo</button></div>}
            {parte === 'tuyo' && !uid ? <div className={c.vacio}><p>Para publicar hace falta una cuenta. Para bajar, no.</p>{entrar}</div>
                : !lista ? !mal && <p className={c.vacio} role="status">Buscando</p>
                    : lista.length ? <>{parte === 'tuyo' && <h3>Publicado</h3>}{!vistas.length && <p className={c.vacio}>{parte === 'base' ? 'Ninguna base de datos trae ese club.' : 'No hay nada con ese nombre.'}</p>}<ul className={c.lista}>{vistas.map((x) => <li key={x.id}><Tarjeta x={x} esta={comoEsta(x, nombres)} onClick={() => setVer(x)} /></li>)}</ul></>
                        : !mal && <div className={c.vacio}><p>{parte === 'tuyo' ? 'Todavía no publicaste nada.' : clase ? DE[clase].nada : 'Todavía no hay nada publicado. Lo primero puede ser tuyo.'}</p>{clase && <button type="button" className={s.go} onClick={() => go('tuyo', clase)}>{DE[clase].publicar}</button>}</div>}
            {(clase === 'club' || clase === 'jugador') && lista && <p className={c.tambien}><>Las bases de datos también traen clubes y jugadores.</> <button type="button" onClick={() => go('base')}>Ver las bases de datos</button></p>}
        </div>
        {ver && <Detalle key={ver.id} x={ver} sport={sport} mia={parte === 'tuyo'} firmado={!!uid} esta={comoEsta(ver, nombres)} onPoner={(b) => poner(b, ver.tipo, ver.autor, ver)} onElegir={abrirla} onBorrar={() => setAsk({ title: 'Borrar la publicación', text: 'Deja de estar en la Comunidad. Los que ya la bajaron la siguen teniendo.', yes: 'Borrarla', danger: true, run: () => { setAsk(null); void borrar(ver.id).then((r) => { setVer(null); if (r.ok === false) setMal(r.why); else otra(); }); } })} onVoto={(d) => { setVer((v) => v && { ...v, ...d }); setLista((l) => l && l.map((y) => (y.id === ver.id ? { ...y, ...d } : y))); }} onClose={() => setVer(null)} />}
        {abierta && <Partes sport={sport} base={abierta} foco={focoDe(abierta)} q={q} onPoner={(n) => { const ok = onParte(n); if (ok) void protect(); return ok; }} onClose={() => setAbierta(null)} />}
        {nueva && <Publicar tipo={typeof nueva === 'string' ? nueva : 'base'} uno={typeof nueva === 'string' ? undefined : nueva} sport={sport} mio={mio} onListo={(estado) => { setNueva(null); setSaid(estado === 'publicado' ? 'Ya está en la Comunidad.' : 'Se subió. La revisamos y después la ven todos.'); otra(); }} onClose={() => setNueva(null)} />}
        {ask && <Confirm title={ask.title} text={ask.text} yes={ask.yes} danger={ask.danger} onYes={ask.run} onClose={() => setAsk(null)} />}
    </section>;
}

/** El jugador que se comparte solo. */
const focoDe = (b: Base): Player | undefined => (b.foco ? [...b.edits, ...b.teams][0].squad?.find((p) => p.id === b.foco) : undefined);
const ESTADO = { subiendo: 'Subiendo', revision: 'En revisión', publicado: 'Publicada', rechazado: 'No se publicó' };
/** Quién la hizo. El nombre de usuario es de cada uno: no se traduce. */
const Autor = ({ x }: { x: Publicacion }) => <><>Subido por</> <span translate="no">{x.autor}</span></>;
const Caras = ({ x }: { x: Publicacion }): ReactNode => (x.cuenta.caras?.length ? <span className={c.caras} aria-hidden="true">{x.cuenta.caras.slice(0, 3).map((q, i) => <Shield key={i} name={q.name} kit={q.kit} size={36} />)}</span> : <span className={c.caras} data-ico aria-hidden="true"><Icon name={x.tipo === 'logos' ? 'escudo' : 'tabla'} size={32} /></span>);
/** Cinco estrellas en fila, pintadas hasta el promedio. */
const CINCO = Array.from({ length: 5 }, (_, i) => `M${i * 24 + 12} 2.5l2.9 6.2 6.8.8-5 4.6 1.3 6.7-6-3.4-6 3.4 1.3-6.7-5-4.6 6.8-.8z`).join('');
const Estrellas = ({ v }: { v: number }) => <span className={c.estrellas} aria-hidden="true"><svg viewBox="0 0 120 24"><path d={CINCO} /></svg><span style={{ width: `${v * 20}%` }}><svg viewBox="0 0 120 24"><path d={CINCO} /></svg></span></span>;
/** El puntaje de la gente y cuántas veces se bajó. */
const Numeros = ({ x }: { x: Publicacion }) => <span className={c.numeros}><span><Estrellas v={x.estrellas} />{x.votos ? <><b>{x.estrellas.toLocaleString('es-AR', { minimumFractionDigits: 1 })}</b> <small>{miles(x.votos)} {x.votos === 1 ? 'voto' : 'votos'}</small></> : <small>Sin votos</small>}</span><span><b>{miles(x.bajadas)}</b> <small>{x.bajadas === 1 ? 'descarga' : 'descargas'}</small></span></span>;
/** Se ve para todos lo que ya está publicado. */
const alAire = (x: Publicacion) => !x.estado || x.estado === 'publicado';
const Tarjeta = ({ x, esta, onClick }: { x: Publicacion; esta: 'viejo' | 'puesto' | null; onClick: () => void }) => <button type="button" className={c.tarjeta} onClick={onClick}><Caras x={x} /><strong translate="no">{x.titulo}</strong>{x.estado ? <em data-e={x.estado}>{ESTADO[x.estado]}</em> : esta ? <em data-e={esta}>{esta === 'viejo' ? 'Actualizar' : 'Instalado'}</em> : <span className={c.quien}><Autor x={x} /></span>}<span><Lista de={trae(x.cuenta)} /></span>{alAire(x) && <Numeros x={x} />}</button>;

/** Una publicación por dentro: qué trae y qué hacer con ella. */
function Detalle({ x, esta, sport, mia, firmado, onPoner, onElegir, onBorrar, onVoto, onClose }: { x: Publicacion; /** Si ya está en el dispositivo, y si salió una más nueva. */ esta: 'viejo' | 'puesto' | null; sport: Sport; mia: boolean; firmado: boolean; onPoner: (b: Blob) => Promise<string | null>; /** Abrirla para llevarse una parte. */ onElegir: (b: Blob) => Promise<string | null>; onBorrar: () => void; onVoto: (d: { votos: number; estrellas: number; mio: number }) => void; onClose: () => void }) {
    const [vota, setVota] = useState(0);
    const votar = async (n: number) => { if (vota || n === x.mio) return; setWhy(''); setVota(n); const r = await puntuar(x.id, n); setVota(0); if (r.ok === false) setWhy(r.why); else onVoto({ ...r.d, mio: n }); };
    const [va, setVa] = useState<number | null>(null), [why, setWhy] = useState(''), [ok, setOk] = useState(''), got = useRef<Blob | null>(null);
    const con = async (f: (b: Blob) => Promise<string | null>) => {
        if (va !== null) return; setWhy(''); setOk(''); setVa(0);
        const r: Vuelta<Blob> = got.current ? { ok: true, d: got.current } : await bajar(x, setVa); if (r.ok) got.current = r.d;
        const bad = r.ok === false ? r.why : await f(r.d); setVa(null); if (bad) setWhy(bad);
    };
    const clase = x.cuenta.clase, muestra = x.cuenta.muestra.slice(clase && clase !== 'nombres' ? 1 : 0, 13), total = clase === 'nombres' ? x.cuenta.nombres ?? 0 : clase ? Math.max(0, x.cuenta.muestra.length - 1) : (x.cuenta.logos ?? 0) || (x.cuenta.clubes ?? 0) + (x.cuenta.nuevos ?? 0) + (x.cuenta.divisiones ?? 0), libre = alAire(x), otro = !!x.sport && x.sport !== sport;
    return <Sheet title={clase ? DE[clase].uno : x.tipo === 'base' ? 'Base de datos' : 'Pack de logos'} onClose={onClose}>
        <div className={c.detalle}><Caras x={x} /><div><strong translate="no">{x.titulo}</strong><span><Autor x={x} /></span>{libre && <Numeros x={x} />}</div></div>
        <p><Lista de={[...trae(x.cuenta), mega(x.peso)]} /></p>
        {muestra.length > 0 && <p className={s.note}><span translate="no">{muestra.join(', ')}</span>{total > muestra.length && <> <>y {miles(total - muestra.length)} más</></>}</p>}
        {clase === 'formato' && <p className={s.note}>Se suma a Mis formatos y lo elegís al empezar una carrera. Las ligas del juego, Mi Club y tus otras partidas quedan igual.</p>}
        {esta && <p className={s.note}>{esta === 'viejo' ? 'Ya lo tenés, y salió una versión nueva. Los logos que pusiste a mano se quedan.' : 'Ya tenés la última versión.'}</p>}
        {x.estado === 'revision' && <p className={s.note}>La estamos revisando. Cuando esté aprobada la ven todos.</p>}
        {x.estado === 'rechazado' && <p className={m.bad}>No se publicó: <span translate="no">{x.porque}</span></p>}
        <p role="alert" className={m.bad}>{why}</p><p role="status" className={s.done}>{ok}</p>
        {libre && <div className={`${s.actions} ${c.pie}`}><button type="button" className={s.go} disabled={va !== null || otro} onClick={() => void con(onPoner)}>{otro ? 'Es del otro deporte' : va === null ? (clase === 'jugador' ? 'Descargar y elegir el club' : esta === 'viejo' ? 'Actualizar' : esta ? 'Volver a instalar' : 'Descargar e instalar') : `Descargando ${Math.round(va * 100)}%`}</button>{x.tipo === 'base' && (!clase || clase === 'club') && !otro && <button type="button" className={s.alt} disabled={va !== null} onClick={() => void con(onElegir)}>{clase ? 'Solo la formación o un jugador' : 'Elegir un club o un jugador'}</button>}<button type="button" className={s.alt} disabled={va !== null} onClick={() => void con(async (b) => { guardarArchivo(b, archivo(x.titulo, x.tipo)); return null; })}>Guardar el archivo</button></div>}
        {libre && !mia && <div className={c.votar}><strong>Tu puntaje</strong>{firmado ? <div role="radiogroup" aria-label="Tu puntaje">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={x.mio === n} aria-label={n === 1 ? '1 estrella' : `${n} estrellas`} data-on={n <= (vota || (x.mio ?? 0)) || undefined} disabled={!!vota} onClick={() => void votar(n)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.2 6.8.8-5 4.6 1.3 6.7-6-3.4-6 3.4 1.3-6.7-5-4.6 6.8-.8z" /></svg></button>)}</div> : <Link href={`/login?returnTo=/juegos/minijuegos/primera-${sport}`}><>Entrá con tu cuenta para puntuar</></Link>}</div>}
        {mia ? <button type="button" className={`${s.alt} ${c.pie}`} onClick={onBorrar}>Borrar la publicación</button> : firmado && <button type="button" className={`${s.alt} ${c.pie}`} disabled={!!ok} onClick={() => void avisar(x.id).then((r) => { if (r.ok === false) setWhy(r.why); else setOk('Gracias. Lo vamos a mirar.'); })}>Denunciar esta publicación</button>}
    </Sheet>;
}

/** Ponerle nombre y subirla. Antes de subir se abre acá, con la misma revisión que va a hacer el servidor. */
function Publicar({ tipo, uno, sport, mio, onListo, onClose }: { tipo: Tipo; /** Una cosa sola. Sin esto va todo. */ uno?: Suelto; sport: Sport; mio: Armado; onListo: (estado: 'revision' | 'publicado') => void; onClose: () => void }) {
    const que = uno?.pieza ?? mio, [name, setName] = useState(() => limpio(uno?.nombre ?? '') ?? ''), [va, setVa] = useState<number | null>(null), [why, setWhy] = useState(''), [zip, setZip] = useState<{ file: File; n: number } | null>(null), [mira, setMira] = useState(false), file = useRef<HTMLInputElement>(null);
    const pick = async (f: File | undefined) => {
        if (!f) return; setWhy(''); setZip(null); if (f.size > PESO.logos) { setWhy(`El archivo pesa demasiado: hasta ${PESO.logos / 1e6} MB.`); return; }
        setMira(true); const r = await leerPack(f, esEquipo()); setMira(false); if (r.ok === false) setWhy(r.why); else { setZip({ file: f, n: Object.keys(r.pack.equipos).length }); if (!name && limpio(r.pack.nombre)) setName(limpio(r.pack.nombre)!); }
    };
    const t = limpio(name), falta = tipo === 'logos' && !zip ? 'Elegí el archivo' : !t ? 'Poné un nombre de 3 a 40 letras' : null;
    const send = async () => {
        let what: Blob; setWhy('');
        if (tipo === 'base') { const text = armarBase(sport, t!, que), r = leerBase(text); if (r.ok === false) { setWhy(r.why); return; } what = new Blob([text], { type: 'application/json' }); } else what = zip!.file;
        setVa(0); const r = await publicar(tipo, sport, t!, what, setVa); setVa(null); if (r.ok === false) setWhy(r.why); else onListo(r.d.estado);
    };
    return <Sheet title={uno ? DE[uno.clase].publicar : tipo === 'base' ? 'Publicar tu base de datos' : 'Publicar un pack de logos'} onClose={() => { if (va === null) onClose(); }}>
        {tipo === 'base' ? <p><Lista de={trae(contar(que, sport))} /></p> : <div className={s.actions}><button type="button" className={s.alt} disabled={mira || va !== null} onClick={() => file.current?.click()}>{mira ? 'Abriendo el pack' : zip ? `${miles(zip.n)} logos. Cambiar el archivo` : 'Elegir el archivo'}</button><input ref={file} type="file" accept=".zip,application/zip" hidden onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ''; }} /></div>}
        <label className={c.nombre}>Nombre<input value={name} maxLength={40} autoComplete="off" onChange={(e) => setName(e.target.value)} /></label>
        <p className={s.note}>{uno?.clase === 'nombres' ? 'Sale con tu nombre de usuario y lo ven todos enseguida. Si trae insultos o links, queda en revisión. Subí solo nombres que puedas compartir.' : tipo === 'base' ? 'Sale con tu nombre de usuario y la ven todos enseguida. Si trae insultos o links, queda en revisión. Los escudos que subiste como imagen no viajan.' : 'Sale con tu nombre de usuario. Lo revisamos antes de que lo vean los demás. Subí solo logos que puedas compartir.'}</p>
        <p role="alert" className={m.bad}>{why}</p>
        <div className={`${s.actions} ${c.pie}`}><button type="button" className={s.go} disabled={!!falta || va !== null || mira} onClick={() => void send()}>{va === null ? falta ?? 'Publicar' : va < 1 ? `Subiendo ${Math.round(va * 100)}%` : 'Revisando el archivo'}</button></div>
    </Sheet>;
}
