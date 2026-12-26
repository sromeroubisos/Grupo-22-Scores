/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { armarBase, contar, leerBase, loMio, MAX_BASE, type Armado, type Base, type Cuenta, type Puesta } from '@/features/primera/data/base';
import { PESO, titulo as limpio, type Publicacion, type Tipo } from '@/features/primera/data/comunidad';
import { conLogo, type Sport } from '@/features/primera/data/model';
import { norm } from '@/features/primera/data/paises';
import { yaNoJuega } from '@/features/primera/data/past';
import { Tabla } from './Crear';
import { leerPack } from '@/features/primera/data/pack';
import { avisar, bajar, borrar, listar, mias, publicar, puntuar, type Vuelta } from './comunidadRed';
import { Confirm, Icon, Sheet } from './menu';
import { instalarLogos, packInstalado } from './packLogos';
import Partes from './Partes';
import { protect } from './storage';
import { Shield } from './Shield';
import { useBack } from './ui';
import s from './game.module.css';
import k from './menu.module.css';
import m from './modes.module.css';
import c from './comunidad.module.css';
import t from './crear.module.css';

type Parte = Tipo | 'tuyo';
const PARTES: [Parte, string][] = [['logos', 'Logos'], ['base', 'Bases de datos'], ['tuyo', 'Lo tuyo']];
const esEquipo = () => { const all = new Set((['rugby', 'hockey'] as const).flatMap((q) => conLogo(q).map((x) => x.id))); return (id: string) => all.has(id); };
const miles = (n: number) => n.toLocaleString('es-AR'), mega = (n: number) => (n < 1e5 ? 'menos de 0,1 MB' : `${(n / 1e6).toLocaleString('es-AR', { maximumFractionDigits: 1 })} MB`);
/** Qué trae, en pocas palabras. */
const trae = (q: Cuenta) => ([[q.logos, 'logo', 'logos'], [q.clubes, 'club cambiado', 'clubes cambiados'], [q.nuevos, 'club nuevo', 'clubes nuevos'], [q.divisiones, 'división', 'divisiones']] as [number | undefined, string, string][]).filter(([n]) => n).map(([n, one, many]) => `${miles(n!)} ${n === 1 ? one : many}`);
const guardarArchivo = (b: Blob, name: string) => { const url = URL.createObjectURL(b), a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000); };
const archivo = (t: string, tipo: Tipo) => `${t.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '-').toLowerCase()}.${tipo === 'base' ? 'json' : 'zip'}`;
const Lista = ({ de }: { de: string[] }) => <>{de.map((q, i) => <span key={q}>{i > 0 && ' · '}<span className={c.cosa}>{q}</span></span>)}</>;

/** Los ocho más fuertes, para el dibujo de la carta de los logos. */
const fuertes = (sport: Sport) => conLogo(sport).filter((x) => x.gender === (sport === 'hockey' ? 'f' : 'm') && !yaNoJuega(x.id)).sort((a, b) => b.level - a.level).filter((x, i, l) => l.findIndex((y) => y.name === x.name) === i).slice(0, 8);

/** Lo que comparten otros, para bajar e instalar, y lo propio, para publicar. Al entrar se elige: logos o bases de datos. Lo que se instala queda en el dispositivo. */
export default function Comunidad({ sport, uid, q, base, onBase, onParte, onQuitar, onBack }: { sport: Sport; /** La cuenta abierta. */ uid: string | null; /** Lo armado a mano, con lo de la base que esté puesta. */ q: Armado; base: Puesta | null; /** Falso si no entró en el dispositivo. */ onBase: (b: Base, autor: string) => boolean; /** Suma una parte de una base: un club, una formación o un jugador. */ onParte: (q: Pick<Armado, 'edits' | 'teams'>) => boolean; onQuitar: () => void; onBack: () => void }) {
    const [parte, setParte] = useState<Parte | null>(null), [nuevas, setNuevas] = useState(false), [lista, setLista] = useState<Publicacion[] | null>(null), [mal, setMal] = useState(''), [ver, setVer] = useState<Publicacion | null>(null), [said, setSaid] = useState(''), [n, setN] = useState(0);
    const [ask, setAsk] = useState<{ title: string; text: string; yes: string; run: () => void; danger?: boolean } | null>(null), [nueva, setNueva] = useState<Tipo | null>(null), file = useRef<HTMLInputElement>(null), [abierta, setAbierta] = useState<Base | null>(null), [word, setWord] = useState('');
    const otra = useCallback(() => { setLista(null); setMal(''); setN((x) => x + 1); }, []);
    useEffect(() => {
        if (!parte || (parte === 'tuyo' && !uid)) return;
        let on = true;
        void (parte === 'tuyo' ? mias() : listar(parte, sport, nuevas)).then((r: Vuelta<{ lista: Publicacion[] }>) => { if (!on) return; if (r.ok === false) setMal(r.why); else setLista(r.d.lista); });
        return () => { on = false; };
    }, [parte, sport, nuevas, uid, n]);
    const go = (p: Parte | null) => { if (p === parte) return; setParte(p); setLista(null); setMal(''); setSaid(''); setWord(''); };
    useBack(parte ? () => go(null) : null);
    const mio = loMio(q, base), hayMio = mio.edits.length + mio.teams.length + mio.divisions.length > 0;
    /** Instala, y antes pregunta si algo de lo que hay se va a reemplazar. Devuelve qué salió mal. */
    const poner = async (b: Blob, tipo: Tipo, autor: string): Promise<string | null> => {
        if (tipo === 'logos') {
            const r = await leerPack(b, esEquipo()); if (r.ok === false) return r.why;
            const run = () => { setAsk(null); void instalarLogos(r.pack, sport).then((ok) => { if (ok) { void protect(); setVer(null); setSaid('Los logos ya están puestos.'); } else setMal('No queda lugar en este dispositivo para guardar el pack.'); }); };
            if (packInstalado()) setAsk({ title: 'Cambiar el pack', text: 'El que tenés puesto se borra y queda el nuevo.', yes: 'Cambiarlo', run, danger: true }); else run();
            return null;
        }
        if (b.size > MAX_BASE) return 'Esa base de datos es demasiado grande.';
        const r = leerBase(await b.text()); if (r.ok === false) return r.why; if (r.base.sport !== sport) return 'Esa base de datos es del otro deporte.';
        const run = () => { setAsk(null); if (onBase(r.base, autor)) { void protect(); setVer(null); setSaid('La base de datos ya está puesta. Vale para todos los modos.'); } else setMal('No queda lugar en este dispositivo para guardar la base de datos.'); };
        const pisa = r.base.edits.filter((x) => mio.edits.some((y) => y.id === x.id)).length;
        if (base || pisa) setAsk({ title: 'Poner esta base de datos', text: base ? 'La que tenés puesta se quita. Lo que armaste vos se guarda.' : 'Trae clubes que vos también retocaste. Se ven como vienen en ella y, si la quitás, vuelven los tuyos.', yes: 'Ponerla', run }); else run();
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
    if (!parte) return <section className={c.pagina}>
        <header className={s.bar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>Comunidad</h2><button type="button" className={`${s.alt} ${c.propio}`} onClick={() => go('tuyo')}>Publicar lo tuyo</button></header>
        <div className={c.puertas}>
            <button type="button" data-main className={t.tile} onClick={() => go('logos')}><span className={t.art} aria-hidden="true"><span className={t.logos}>{fuertes(sport).map((x) => <Shield key={x.id} big name={x.name} kit={x.kit} size={110} />)}</span></span><strong>Descargar logos</strong><span>Los escudos de los equipos</span></button>
            <button type="button" className={t.tile} onClick={() => go('base')}><span className={t.art} aria-hidden="true"><Tabla /></span><strong>Descargar bases de datos</strong><span>Enteras, un club o un jugador</span></button>
        </div>
    </section>;
    return <section className={c.pagina}>
        <header className={s.bar}><button type="button" className={s.back} onClick={() => go(null)}>Volver</button><h2>Comunidad</h2>
            <nav className={k.two} aria-label="Partes de la Comunidad">{PARTES.map(([id, label]) => <button key={id} type="button" aria-current={parte === id ? 'page' : undefined} onClick={() => go(id)}>{label}</button>)}</nav></header>
        <div className={c.cuerpo}>
            {said && <p className={s.done} role="status">{said}</p>}
            {base && parte !== 'logos' && <div className={c.puesta}><p>Tenés puesta <b translate="no">{base.nombre || 'una base de datos'}</b>{base.autor && <> · <>Subido por</> <b translate="no">{base.autor}</b></>}</p><button type="button" className={s.alt} onClick={() => setAsk({ title: 'Quitar la base de datos', text: 'Los clubes vuelven a como los tenías. Lo que usa una carrera se queda.', yes: 'Quitarla', danger: true, run: () => { setAsk(null); onQuitar(); setSaid('Se quitó la base de datos.'); } })}>Quitarla</button></div>}
            {parte === 'tuyo' ? <div className={c.hacer}>
                <div><h3>Tu base de datos</h3>{hayMio ? <><p><Lista de={trae(contar(mio))} /></p><div className={s.actions}>{uid && <button type="button" className={s.go} onClick={() => setNueva('base')}>Publicarla</button>}<button type="button" className={s.alt} onClick={() => guardarArchivo(new Blob([armarBase(sport, '', mio)], { type: 'application/json' }), `base-de-datos-${sport}.json`)}>Guardar en un archivo</button></div></> : <p>Se arma sola con lo que hacés en Crear: clubes retocados, equipos nuevos, jugadores y divisiones.</p>}</div>
                <div><h3>Tus logos</h3><p>Un .zip de hasta {PESO.logos / 1e6} MB con un PNG de 500 × 500 por equipo.</p><div className={s.actions}>{uid ? <button type="button" className={s.alt} onClick={() => setNueva('logos')}>Publicar un pack</button> : null}<button type="button" className={s.alt} onClick={() => file.current?.click()}>Traer un archivo</button><input ref={file} type="file" accept=".json,.zip,application/json,application/zip" hidden onChange={(e) => { void traer(e.target.files?.[0]); e.target.value = ''; }} /></div></div>
            </div> : <div className={c.orden}><div role="radiogroup" aria-label="Orden" className={c.pildoras}>{([[false, 'Lo más bajado'], [true, 'Lo más nuevo']] as const).map(([v, label]) => <button key={label} type="button" role="radio" aria-checked={nuevas === v} onClick={() => { if (nuevas !== v) { setNuevas(v); setLista(null); setMal(''); } }}>{label}</button>)}</div>{parte === 'base' && !!lista?.length && <input type="search" className={c.busca} value={word} placeholder="Buscar un club" aria-label="Buscar un club" autoComplete="off" onChange={(e) => setWord(e.target.value)} />}<button type="button" className={s.alt} onClick={() => go('tuyo')}>Publicar lo tuyo</button></div>}
            {mal && <div className={c.vacio}><p role="alert">{mal}</p><button type="button" className={s.alt} onClick={otra}>Probar de nuevo</button></div>}
            {parte === 'tuyo' && !uid ? <div className={c.vacio}><p>Para publicar hace falta una cuenta. Para bajar, no.</p>{entrar}</div>
                : !lista ? !mal && <p className={c.vacio} role="status">Buscando</p>
                    : lista.length ? <>{parte === 'tuyo' && <h3>Publicado</h3>}{!vistas.length && <p className={c.vacio}>Ninguna base de datos trae ese club.</p>}<ul className={c.lista}>{vistas.map((x) => <li key={x.id}><Tarjeta x={x} onClick={() => setVer(x)} /></li>)}</ul></>
                        : !mal && <div className={c.vacio}><p>{parte === 'tuyo' ? 'Todavía no publicaste nada.' : 'Todavía no hay nada publicado. Lo primero puede ser tuyo.'}</p></div>}
        </div>
        {ver && <Detalle key={ver.id} x={ver} sport={sport} mia={parte === 'tuyo'} firmado={!!uid} onPoner={(b) => poner(b, ver.tipo, ver.autor)} onElegir={abrirla} onBorrar={() => setAsk({ title: 'Borrar la publicación', text: 'Deja de estar en la Comunidad. Los que ya la bajaron la siguen teniendo.', yes: 'Borrarla', danger: true, run: () => { setAsk(null); void borrar(ver.id).then((r) => { setVer(null); if (r.ok === false) setMal(r.why); else otra(); }); } })} onVoto={(d) => { setVer((v) => v && { ...v, ...d }); setLista((l) => l && l.map((y) => (y.id === ver.id ? { ...y, ...d } : y))); }} onClose={() => setVer(null)} />}
        {abierta && <Partes sport={sport} base={abierta} q={q} onPoner={(n) => { const ok = onParte(n); if (ok) void protect(); return ok; }} onClose={() => setAbierta(null)} />}
        {nueva && <Publicar tipo={nueva} sport={sport} mio={mio} onListo={(estado) => { setNueva(null); setSaid(estado === 'publicado' ? 'Ya está en la Comunidad.' : 'Se subió. La revisamos y después la ven todos.'); otra(); }} onClose={() => setNueva(null)} />}
        {ask && <Confirm title={ask.title} text={ask.text} yes={ask.yes} danger={ask.danger} onYes={ask.run} onClose={() => setAsk(null)} />}
    </section>;
}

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
const Tarjeta = ({ x, onClick }: { x: Publicacion; onClick: () => void }) => <button type="button" className={c.tarjeta} onClick={onClick}><Caras x={x} /><strong translate="no">{x.titulo}</strong>{x.estado ? <em data-e={x.estado}>{ESTADO[x.estado]}</em> : <span className={c.quien}><Autor x={x} /></span>}<span><Lista de={trae(x.cuenta)} /></span>{alAire(x) && <Numeros x={x} />}</button>;

/** Una publicación por dentro: qué trae y qué hacer con ella. */
function Detalle({ x, sport, mia, firmado, onPoner, onElegir, onBorrar, onVoto, onClose }: { x: Publicacion; sport: Sport; mia: boolean; firmado: boolean; onPoner: (b: Blob) => Promise<string | null>; /** Abrirla para llevarse una parte. */ onElegir: (b: Blob) => Promise<string | null>; onBorrar: () => void; onVoto: (d: { votos: number; estrellas: number; mio: number }) => void; onClose: () => void }) {
    const [vota, setVota] = useState(0);
    const votar = async (n: number) => { if (vota || n === x.mio) return; setWhy(''); setVota(n); const r = await puntuar(x.id, n); setVota(0); if (r.ok === false) setWhy(r.why); else onVoto({ ...r.d, mio: n }); };
    const [va, setVa] = useState<number | null>(null), [why, setWhy] = useState(''), [ok, setOk] = useState(''), got = useRef<Blob | null>(null);
    const con = async (f: (b: Blob) => Promise<string | null>) => {
        if (va !== null) return; setWhy(''); setOk(''); setVa(0);
        const r: Vuelta<Blob> = got.current ? { ok: true, d: got.current } : await bajar(x, setVa); if (r.ok) got.current = r.d;
        const bad = r.ok === false ? r.why : await f(r.d); setVa(null); if (bad) setWhy(bad);
    };
    const muestra = x.cuenta.muestra.slice(0, 12), total = (x.cuenta.logos ?? 0) || (x.cuenta.clubes ?? 0) + (x.cuenta.nuevos ?? 0) + (x.cuenta.divisiones ?? 0), libre = alAire(x), otro = !!x.sport && x.sport !== sport;
    return <Sheet title={x.tipo === 'base' ? 'Base de datos' : 'Pack de logos'} onClose={onClose}>
        <div className={c.detalle}><Caras x={x} /><div><strong translate="no">{x.titulo}</strong><span><Autor x={x} /></span>{libre && <Numeros x={x} />}</div></div>
        <p><Lista de={[...trae(x.cuenta), mega(x.peso)]} /></p>
        {muestra.length > 0 && <p className={s.note}><span translate="no">{muestra.join(', ')}</span>{total > muestra.length && <> <>y {miles(total - muestra.length)} más</></>}</p>}
        {x.estado === 'revision' && <p className={s.note}>La estamos revisando. Cuando esté aprobada la ven todos.</p>}
        {x.estado === 'rechazado' && <p className={m.bad}>No se publicó: <span translate="no">{x.porque}</span></p>}
        <p role="alert" className={m.bad}>{why}</p><p role="status" className={s.done}>{ok}</p>
        {libre && <div className={`${s.actions} ${c.pie}`}><button type="button" className={s.go} disabled={va !== null || otro} onClick={() => void con(onPoner)}>{otro ? 'Es del otro deporte' : va === null ? 'Descargar e instalar' : `Descargando ${Math.round(va * 100)}%`}</button>{x.tipo === 'base' && !otro && <button type="button" className={s.alt} disabled={va !== null} onClick={() => void con(onElegir)}>Elegir un club o un jugador</button>}<button type="button" className={s.alt} disabled={va !== null} onClick={() => void con(async (b) => { guardarArchivo(b, archivo(x.titulo, x.tipo)); return null; })}>Guardar el archivo</button></div>}
        {libre && !mia && <div className={c.votar}><strong>Tu puntaje</strong>{firmado ? <div role="radiogroup" aria-label="Tu puntaje">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={x.mio === n} aria-label={n === 1 ? '1 estrella' : `${n} estrellas`} data-on={n <= (vota || (x.mio ?? 0)) || undefined} disabled={!!vota} onClick={() => void votar(n)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.2 6.8.8-5 4.6 1.3 6.7-6-3.4-6 3.4 1.3-6.7-5-4.6 6.8-.8z" /></svg></button>)}</div> : <Link href={`/login?returnTo=/juegos/minijuegos/primera-${sport}`}><>Entrá con tu cuenta para puntuar</></Link>}</div>}
        {mia ? <button type="button" className={`${s.alt} ${c.pie}`} onClick={onBorrar}>Borrar la publicación</button> : firmado && <button type="button" className={`${s.alt} ${c.pie}`} disabled={!!ok} onClick={() => void avisar(x.id).then((r) => { if (r.ok === false) setWhy(r.why); else setOk('Gracias. Lo vamos a mirar.'); })}>Avisar que hay algo mal</button>}
    </Sheet>;
}

/** Ponerle nombre y subirla. Antes de subir se abre acá, con la misma revisión que va a hacer el servidor. */
function Publicar({ tipo, sport, mio, onListo, onClose }: { tipo: Tipo; sport: Sport; mio: Armado; onListo: (estado: 'revision' | 'publicado') => void; onClose: () => void }) {
    const [name, setName] = useState(''), [va, setVa] = useState<number | null>(null), [why, setWhy] = useState(''), [zip, setZip] = useState<{ file: File; n: number } | null>(null), [mira, setMira] = useState(false), file = useRef<HTMLInputElement>(null);
    const pick = async (f: File | undefined) => {
        if (!f) return; setWhy(''); setZip(null); if (f.size > PESO.logos) { setWhy(`El archivo pesa demasiado: hasta ${PESO.logos / 1e6} MB.`); return; }
        setMira(true); const r = await leerPack(f, esEquipo()); setMira(false); if (r.ok === false) setWhy(r.why); else { setZip({ file: f, n: Object.keys(r.pack.equipos).length }); if (!name && limpio(r.pack.nombre)) setName(limpio(r.pack.nombre)!); }
    };
    const t = limpio(name), falta = tipo === 'logos' && !zip ? 'Elegí el archivo' : !t ? 'Poné un nombre de 3 a 40 letras' : null;
    const send = async () => {
        let what: Blob; setWhy('');
        if (tipo === 'base') { const text = armarBase(sport, t!, mio), r = leerBase(text); if (r.ok === false) { setWhy(r.why); return; } what = new Blob([text], { type: 'application/json' }); } else what = zip!.file;
        setVa(0); const r = await publicar(tipo, sport, t!, what, setVa); setVa(null); if (r.ok === false) setWhy(r.why); else onListo(r.d.estado);
    };
    return <Sheet title={tipo === 'base' ? 'Publicar tu base de datos' : 'Publicar un pack de logos'} onClose={() => { if (va === null) onClose(); }}>
        {tipo === 'base' ? <p><Lista de={trae(contar(mio))} /></p> : <div className={s.actions}><button type="button" className={s.alt} disabled={mira || va !== null} onClick={() => file.current?.click()}>{mira ? 'Abriendo el pack' : zip ? `${miles(zip.n)} logos. Cambiar el archivo` : 'Elegir el archivo'}</button><input ref={file} type="file" accept=".zip,application/zip" hidden onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ''; }} /></div>}
        <label className={c.nombre}>Nombre<input value={name} maxLength={40} autoComplete="off" onChange={(e) => setName(e.target.value)} /></label>
        <p className={s.note}>{tipo === 'base' ? 'Sale con tu nombre de usuario. La revisamos antes de que la vean los demás. Los escudos que subiste como imagen no viajan.' : 'Sale con tu nombre de usuario. Lo revisamos antes de que lo vean los demás. Subí solo logos que puedas compartir.'}</p>
        <p role="alert" className={m.bad}>{why}</p>
        <div className={`${s.actions} ${c.pie}`}><button type="button" className={s.go} disabled={!!falta || va !== null || mira} onClick={() => void send()}>{va === null ? falta ?? 'Publicar' : va < 1 ? `Subiendo ${Math.round(va * 100)}%` : 'Revisando el archivo'}</button></div>
    </Sheet>;
}
