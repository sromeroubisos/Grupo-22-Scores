/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import Link from 'next/link';
import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { apropiar, ponerBase, sacarBase, type Armado, type Puesta } from '@/features/primera/data/base';
import { esClasico, rivalDe } from '@/features/primera/data/clasicos';
import { applyEdits, CLUBS, findClub, nameOf, originalClub, ponerNombres, type Sport } from '@/features/primera/data/model';
import { ponerApodos } from '@/features/primera/data/apellidos';
import { puestos, type Nombres } from '@/features/primera/data/nombres';
import { torneoDe } from '@/features/primera/data/molde';
import type { League } from '@/features/primera/season/custom';
import { aLaPar, agruparCopa, sumarCopas, clubOf, divisionName, nextMatch, packable, type Career } from '@/features/primera/season/club';
import { applyCampeonatos } from '@/features/primera/season/campeonatos';
import { applyDivisions, LEAGUES } from '@/features/primera/data/leagues';
import { introVista } from './ayudas';
import Bienvenida from './Bienvenida';
import { marcarNovedad, novedades, novedadVista } from './novedades';
import { equiposEnPie, guiaVista, marcarGuia, marcarTots, totsVisto, marcarSaludo, saludado, marcarNavidad, navidadVista, anioVisto, marcarAnio } from './cartel';
import { juegoListo } from './entrada';
import { Intro, PartidoTutorial, Pasos, PerfilForm, Recorrido } from './Debut';
import { MODOS, type ModoId } from './modos';
import { callarModo, guardarPerfil, leerPerfil, modosCallados, type Perfil } from './perfil';
import { useAuth } from '@/context/AuthContext';
import { consultar, reservar } from './desafioTiempos';
import ClubEdits from './ClubEdits';
import ClubMode from './ClubMode';
import EquiposTemporada, { votar } from './EquiposTemporada';
import Comunidad from './Comunidad';
import Crear, { type Taller as Armar } from './Crear';
import CupMode, { kindOf } from './CupMode';
import DesafioMode from './DesafioMode';
import RetoMode from './RetoMode';
import { soltarReto, tomarReto } from './reto';
import PateadorMode from './PateadorMode';
import DivisionEditor, { type Taller } from './DivisionEditor';
import Jugador from './Jugador';
import LeagueMode from './LeagueMode';
import { fondo } from './fondo';
import { OFFLINE_TEXT, useOffline } from './offline';
import { Sheet } from './menu';
import { useMusic } from './music';
import ProMode from './ProMode';
import PracticeMode from './PracticeMode';
import QuickMatch from './QuickMatch';
import { conNombres, emptySave, load, store, today, type Save } from './storage';
import { anioOf, anioReady } from '@/features/primera/season/anio';
import { giftReady, xmasOf } from '@/features/primera/season/navidad';
import { guardarNombres, leerNombres, type Lista } from './nombres';
import { detectar, elegir, sumarPropios, tr, usar, type Idioma } from './idioma/tr';
import { IDIOMAS, LENGUAS } from './idioma/lenguas';
import Logos from './Logos';
import { cargarLogos } from './packLogos';
import { hayVersionNueva } from './comunidadRed';
import TeamEditor from './TeamEditor';
import TuJugador, { dondeVa } from './TuJugador';
import { soundYo } from '@/features/primera/season/yo';
import Vintage from './Vintage';
import { onBand, pasar } from './paso';
import { useJoystick } from './joystick';
import { AvisoJoystick } from './ConfigurarJoystick';
import { BigCrest, Crest, useBack, useBackRoot, useNoPull } from './ui';
import { Shield } from './Shield';
import { anotar, vigilar } from './cierre';
import s from './game.module.css';
import k from './menu.module.css';

/** Una carrera de antes con una liga armada a mano toma sus lugares en las copas de América. La que no se pueda poner al día se abre como está. */
const conCopas = (c: Career): Career => { try { return agruparCopa(sumarCopas(aLaPar(c))); } catch { return c; } };

type Screen = 'hola' | 'tots' | 'home' | 'quick' | 'seven' | 'tour' | 'cup' | 'practice' | 'club' | 'pro' | 'yo' | 'nations' | 'vintage' | 'leagues' | 'teams' | 'edits' | 'divisions' | 'daily' | 'reto' | 'pateador' | 'intro' | 'perfil' | 'debut' | 'recorrido' | 'crear' | Armar;
/** Lo único que se puede abrir sin haber jugado el partido tutorial. */
const LIBRES: Screen[] = ['practice', 'crear', 'jugador', 'teams', 'edits', 'divisions', 'logos', 'comunidad'];
/** Lo que se abre desde Crear, y vuelve ahí. */
const ARMAR: Screen[] = ['jugador', 'teams', 'edits', 'leagues', 'divisions', 'logos', 'comunidad'];
/** El que nunca jugó nada. */
const nuevo = (v: Save) => !v.prefs.met && !v.career && !v.otro && !v.pros.length && !v.cups.length && !v.leagues.length;

const propios = () => (['rugby', 'hockey'] as const).flatMap((q) => [...CLUBS[q].filter((c) => c.group !== 'sel').map((c) => c.name), ...LEAGUES[q].map((l) => l.name)]);
/** Una camiseta de espaldas con el diez: todavía no hay jugador. */
const Dorsal = () => <svg viewBox="0 0 100 100"><path d="M32 8 8 24l11 24 10-5v49h42V43l10 5 11-24L68 8a18 12 0 0 1-36 0Z" fill="#ffe14d" /><text x="50" y="72" textAnchor="middle" fontSize="36" fontWeight="900" fill="#14201b">10</text></svg>;
const Trazo = ({ d }: { d: string }) => <svg viewBox="0 0 100 100" fill="none" stroke="#ffe14d" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
/** El juego en el idioma del que entra. Lo primero que se dibuja es en español, como lo manda el servidor; si va en otro, espera tapado a tener los textos. */
export default function PrimeraGame({ sport }: { sport: Sport }) {
    const [lang, setLang] = useState<Idioma>('es'), [fase, setFase] = useState<'antes' | 'espera' | 'listo'>('antes');
    const [abierto, setAbierto] = useState(false), [falta, setFalta] = useState(false);
    const poner = useCallback(async (l: Idioma) => {
        let ok = true;
        try { usar(l, l === 'es' ? null : await LENGUAS[l].textos(), propios()); setLang(l); } catch { ok = false; /* sin señal y sin los textos: sigue como estaba */ }
        setFase('listo'); return ok;
    }, []);
    useEffect(() => { const l = detectar(); if (l !== 'es') setFase('espera'); void poner(l); return () => usar('es', null); }, [poner]);
    useEffect(() => { const h = document.documentElement, was = h.lang; h.lang = LENGUAS[lang].html; return () => { h.lang = was; }; }, [lang]);
    const cambiar = async (l: Idioma) => { setFalta(false); if (l !== lang && !(await poner(l))) { setFalta(true); return; } elegir(l); setAbierto(false); };
    // El botón dice el idioma en el que está; la lista, cada uno escrito en el suyo.
    const boton = <button type="button" translate="no" aria-haspopup="dialog" aria-label={`${tr('Idioma')}: ${LENGUAS[lang].nombre}`} onClick={() => { setFalta(false); setAbierto(true); }}>{LENGUAS[lang].nombre.split(' ')[0]}</button>;
    const lista = abierto && <Sheet title="Idioma" onClose={() => setAbierto(false)}>
        <div className={k.langs} role="radiogroup" aria-label="Idioma">{IDIOMAS.map((q) => <button key={q} type="button" role="radio" aria-checked={q === lang} lang={LENGUAS[q].html} translate="no" onClick={() => void cambiar(q)}>{LENGUAS[q].nombre}</button>)}</div>
        {falta && <p role="alert">No se pudo bajar ese idioma. Probá de nuevo con señal.</p>}
    </Sheet>;
    return <Juego key={lang} sport={sport} fase={fase} idioma={boton} lista={lista} />;
}
function Juego({ sport, fase, idioma, lista }: { sport: Sport; fase: 'antes' | 'espera' | 'listo'; /** El botón que dice el idioma. */ idioma: ReactNode; /** Los idiomas para elegir, si está abierta. */ lista: ReactNode }) {
    const [screen, put] = useState<Screen>('home'), [wipe, setWipe] = useState<{ n: number; back: boolean } | null>(null);
    /** Pasa de pantalla con el barrido: para adelante al entrar a un modo, para atrás al volver al menú de donde salió. */
    const setScreen = (id: Screen) => { if (id !== screen) pasar(() => put(id), id === 'home' || (id === 'crear' && screen !== 'home')); };
    useEffect(() => { onBand(setWipe); return () => onBand(() => {}); }, []);
    const [save, setSave] = useState<Save | null>(null), [old, setOld] = useState(false), [lost, setLost] = useState(false);
    const [perfil, setPerfil] = useState<Perfil | null>(null), [ask, setAsk] = useState<ModoId | 'debut' | null>(null), [quiso, setQuiso] = useState<Screen>('home');
    /** El desafío que mandó un amigo, si se entró por su enlace. */
    const [reto, setReto] = useState<ReturnType<typeof tomarReto>>(null);
    const uid = useAuth().user?.id ?? null, [taken, setTaken] = useState(false);
    const nombre = perfil?.nombre, de = perfil?.de;
    // El nombre elegido sin cuenta o sin señal se reserva al entrar. Si la cuenta ya tenía uno, vale ese.
    useEffect(() => {
        if (!uid || !nombre || de === uid) return;
        let off = false;
        void (async () => {
            const q = await consultar(nombre); if (off || !q) return;
            const r = q.apodo ? 'ok' : await reservar(nombre); if (off) return;
            if (r === 'tomado') setTaken(true); else if (r === 'ok') setPerfil((p) => { const n = { ...p!, nombre: q.apodo ?? nombre, de: uid }; guardarPerfil(n); return n; });
        })();
        return () => { off = true; };
    }, [uid, nombre, de]);
    const saveYou = (p: Perfil) => { guardarPerfil(p); setPerfil(p); };
    const [nombres, setNombres] = useState<Lista | null>(null);
    useEffect(() => { const lista = leerNombres(sport); ponerNombres(sport, lista?.nombres); ponerApodos(lista?.jugadores); setNombres(lista); const l = load(sport); if (l.kind === 'outdated') setOld(true); const v = l.kind === 'ok' ? l.save : emptySave(sport); applyEdits(sport, v.edits, v.teams); applyDivisions(sport, v.divisions); applyCampeonatos(sport, v.leagues); setSave({ ...v, pros: v.pros.map(conCopas) }); const p = leerPerfil(); setPerfil(p); const r = tomarReto(sport); setReto(r); if (r) put('reto'); else if (!p.nombre || !p.club[sport]) put(sport === 'rugby' && !saludado() ? 'hola' : 'perfil'); else if (nuevo(v) && !p.debut[sport] && !introVista(sport)) put('intro'); }, [sport]);
    /** Fundando el club de la otra rama: el primero no se toca hasta que el nuevo exista. */
    const [funda, setFunda] = useState(false);
    /** Si se borra un club y hay uno de la otra rama, queda ese. */
    const quedan = (career: Save['career']): Partial<Save> => (career || !save?.otro ? { career } : { career: save.otro, otro: null });
    const up = useCallback((patch: Partial<Save>) => { if (patch.leagues) applyCampeonatos(sport, patch.leagues); setSave((p) => { const n = { ...p!, ...patch }; setLost(!store(n)); return n; }); }, [sport]);
    const setPro = useCallback((i: number, c: Career | null) => setSave((p) => { const pros = p!.pros.slice(); if (c) pros[Math.min(i, pros.length)] = c; else pros.splice(i, 1); const n = { ...p!, pros }; setLost(!store(n)); return n; }), []), setCups = useCallback((cups: Save['cups']) => up({ cups }), [up]);
    // El logo va por el nombre y la camiseta: si se retoca un club, se vuelve a buscar.
    const edits = save?.edits, equipos = save?.teams;
    useEffect(() => { if (edits) void cargarLogos(sport); }, [sport, edits, equipos]);
    // El pack de logos puesto tiene una versión nueva: lo dice el inicio. Se mira al entrar y al pasar por la Comunidad.
    const [packNuevo, setPackNuevo] = useState(false), conSave = !!save, enComunidad = screen === 'comunidad';
    useEffect(() => { if (!conSave) return; let on = true; void cargarLogos(sport).then(() => hayVersionNueva(sport, nombres)).then((v) => { if (on) setPackNuevo(v); }); return () => { on = false; }; }, [sport, nombres, conSave, enComunidad]);
    // Con el juego ya abierto, el enlace espera a que se vuelva a la portada.
    useEffect(() => { const f = () => setReto(tomarReto(sport)); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, [sport]);
    useEffect(() => { if (reto && screen === 'home') put('reto'); }, [reto, screen]);
    const page = useRef<HTMLElement>(null), ready = !!save;
    useEffect(() => {
        if (!ready || fase !== 'listo') return;
        juegoListo();
        // Cuando el menú terminó de aparecer, la pantalla de carga que quedó abajo se apaga.
        const h = document.documentElement, t = setTimeout(() => { h.dataset.juegoListo = ''; }, 600);
        return () => { clearTimeout(t); delete h.dataset.juegoListo; };
    }, [ready, fase]);
    // El juego tapa el sitio entero: la cabecera y el pie quedan fuera del Tab y del lector de pantalla.
    useEffect(() => {
        const under = [...document.querySelectorAll<HTMLElement>('header, footer, nav')].filter((e) => !page.current?.contains(e) && !e.inert);
        for (const e of under) e.inert = true;
        return () => { for (const e of under) e.inert = false; };
    }, []);
    // Lo que se abre desde Crear vuelve a Crear.
    const home = () => setScreen('home'), made = () => setScreen('crear'), [suelto, setSuelto] = useState(false), /** Se vino a la Comunidad a buscar un formato para una carrera: vuelve ahí. */ [formatos, setFormatos] = useState(false), /** Se vino a actualizar el pack desde el inicio: vuelve ahí. */ [alPack, setAlPack] = useState(false), sinReto = () => { soltarReto(); setReto(null); setScreen(perfil?.nombre && perfil.club[sport] ? 'home' : sport === 'rugby' && !saludado() ? 'hola' : 'perfil'); }, leave = () => (screen === 'reto' ? sinReto() : screen === 'comunidad' && formatos ? (setFormatos(false), setScreen('pro')) : screen === 'comunidad' && alPack ? (setAlPack(false), home()) : ARMAR.includes(screen) && !(suelto && (screen === 'logos' || screen === 'leagues')) ? made() : home());
    useNoPull(page); useBackRoot(); const raro = useJoystick(); useBack(screen === 'home' || screen === 'hola' || (screen === 'perfil' && !perfil?.club[sport]) ? null : leave);
    useEffect(() => vigilar('home', sport), [sport]); useEffect(() => { anotar({ donde: screen, partido: undefined }); }, [screen]);
    const offline = useOffline(sport), [music, toggleMusic] = useMusic();
    const c = save?.career, best = CLUBS[sport].filter((q) => q.group === 'sel' && q.gender === (sport === 'hockey' ? 'f' : 'm')).sort((a, b) => b.level - a.level).slice(0, 7), clubs = CLUBS[sport].filter((q) => q.group === (sport === 'rugby' ? 'pro' : 'club') && q.gender === best[0].gender).sort((a, b) => b.level - a.level).slice(0, 3);
    const count = (n: number | undefined, one: string, many: string) => (n ? `${n} ${n === 1 ? one : many}` : null), at = (q: NonNullable<Save['career']>) => `${q.you.name}: ${divisionName(q.div, q)}, temporada ${q.season}`;
    const cups = save && save.cups.filter((q) => kindOf(q) === 'relampago').length + save.leagues.filter((q) => q.copa).length, sel = save?.cups.filter((q) => kindOf(q) === 'sel').length, tours = save?.cups.filter((q) => kindOf(q) === 'siete').length;
    const R = sport === 'rugby', live = c && !c.closed ? nextMatch(c) : null;
    // Sin el partido tutorial no se juega nada: el menú manda ahí.
    const fresh = !!save && !!perfil && nuevo(save) && perfil.debut[sport] !== 'listo', fav = perfil?.club[sport] ? findClub(sport, perfil.club[sport]!) : undefined;
    // Una sola vez, al entrar: qué se puede cambiar. Al que recién llega no se le suma otra ventana, lo ve la próxima.
    const [aviso, setAviso] = useState(false), toca = !fresh && !!fav, visto = useRef(false);
    // Los regalos de las fiestas son para todos, también para el que recién llega: mientras no los abra, lo dice Mi Club; y una vez por año, una ventana. Primero el de Año Nuevo.
    const [hoy] = useState(today), navidad = xmasOf(hoy), anio = anioOf(hoy), regalo = !save ? undefined : anio !== null && (!c || anioReady(c, hoy)) ? 'anio' as const : navidad !== null && (!c || giftReady(c, hoy)) ? 'regalo' as const : undefined, nuevoAnio = regalo === 'anio', [contado, setContado] = useState(false), [directo, setDirecto] = useState<typeof regalo>(undefined), cuenta = ready && !!regalo && !contado && !!fav && (nuevoAnio ? anioVisto(sport) < anio! : navidadVista(sport) < navidad!);
    // El anuncio de los equipos de la temporada: una ventana, una vez. Al que recién llega, la próxima.
    const enPie = R && equiposEnPie(hoy), [anuncio, setAnuncio] = useState(false), [nuevas, setNuevas] = useState(false), [abre, setAbre] = useState<'sobres' | undefined>(undefined);
    // Una sola ventana por entrada: si toca el regalo, lo demás espera a la próxima.
    useEffect(() => { if (!ready || visto.current) return; visto.current = true; /* Para el que recién llega, todo es nuevo. */ if (!toca) { marcarNovedad(sport); return; } if (cuenta) return; if (enPie && !totsVisto()) { marcarTots('aviso'); setAnuncio(true); } else if (!novedadVista(sport)) { marcarNovedad(sport); setNuevas(true); } else if (!guiaVista()) setAviso(true); }, [ready, toca, cuenta, enPie, sport]);
    const contar = () => { if (anio !== null) marcarAnio(sport, anio); if (navidad !== null) marcarNavidad(sport, navidad); setContado(true); }, queRegalo = nuevoAnio ? 'Tenés un regalo de Año Nuevo' : 'Tenés un regalo de Navidad', hastaCuando = nuevoAnio ? 'Hasta el 10 de enero' : 'Hasta el 7 de enero';
    const avisado = () => { marcarGuia('aviso'); setAviso(false); };
    // Con quién arranca el partido rápido: el club que dirigís en el Modo carrera; si no dirigís ninguno, tu favorito. Enfrente, su clásico.
    const dirige = save?.pros.length ? findClub(sport, (save.pros.find((q) => q.you.id === fav?.id) ?? save.pros[0]).you.id) ?? fav : fav, clasico = dirige && rivalDe(sport, dirige);
    /** Abre un modo: antes explica cómo es, salvo que ya haya dicho que no hace falta. */
    const enter = (id: Screen) => { if (fresh && id === 'practice') setScreen('debut'); else if (fresh && !LIBRES.includes(id)) { setQuiso(id); setAsk('debut'); } else if (MODOS[sport].some((q) => q.id === id) && !modosCallados(sport).includes(id)) setAsk(id as ModoId); else setScreen(id); };
    /** Dijo que no quiere el tutorial: no se le pide más. Queda en el menú por si cambia de idea. */
    const saltear = (id: Screen) => { if (perfil) saveYou({ ...perfil, debut: { ...perfil.debut, [sport]: 'listo' } }); setAsk(null); setScreen(id); };
    /** Guarda lo que se arma a mano. Lo que se retoca de una base de la Comunidad pasa a ser propio. */
    const armar = (q: Partial<Armado>) => { const n = { ...save!, ...q }; if (q.teams || q.edits) applyEdits(sport, n.edits, n.teams); if (q.divisions) { applyDivisions(sport, n.divisions); sumarPropios(propios()); } up({ ...q, ...(save!.base ? { base: apropiar(save!.base, save!, n) } : {}) }); };
    /** Pone o quita un complemento de nombres. Lo guardado pasa a llamar a cada club como se llama ahora. */
    const nombrar = (lista: Lista | null) => {
        const antes = puestos(sport), poner = (n: Nombres, v: Save) => { ponerNombres(sport, n); applyEdits(sport, v.edits, v.teams); };
        if (!guardarNombres(sport, lista)) { guardarNombres(sport, nombres); return false; }
        poner(lista?.nombres ?? {}, save!); const n = conNombres(save!, antes);
        if (!store(n)) { guardarNombres(sport, nombres); poner(antes, save!); store(save!); return false; }
        ponerApodos(lista?.jugadores); applyEdits(sport, n.edits, n.teams); sumarPropios(propios()); setNombres(lista); setSave(n); void cargarLogos(sport); return true;
    };
    /** Pone o quita una base de la Comunidad. Si no entra en el dispositivo, queda todo como estaba. */
    const cambiar = (q: Armado & { base: Puesta | null; leagues?: League[] }) => { const n = { ...save!, ...q }; if (!store(n)) { store(save!); return false; } applyEdits(sport, n.edits, n.teams); applyDivisions(sport, n.divisions); applyCampeonatos(sport, n.leagues); setSave(n); return true; };
    const usa = (id: string) => [save!.career, save!.otro, ...save!.pros, ...save!.cups, ...save!.leagues].some((q) => q && JSON.stringify(q).includes(`"${id}"`));
    /** Lo armado a mano, a mano de todos los que lo usan. El catálogo se rehace antes de guardar: la pantalla que sigue ya lo ve. */
    const taller: Taller = {
        teams: save?.teams ?? [], divisions: save?.divisions ?? [],
        put: (q) => armar(q),
        busy: (id) => { const c = [save?.career, save?.otro, ...(save?.pros ?? [])].find((q) => q && JSON.stringify(q).includes(`"${id}"`)), d = save?.divisions.find((q) => q.clubs.includes(id)); return c ? `la carrera de ${c.you.name}` : d ? `la división ${d.name}` : undefined; },
    };
    const modo = ask && ask !== 'debut' ? MODOS[sport].find((q) => q.id === ask)! : null;
    const LABEL: Partial<Record<Screen, string>> = { hola: 'Bienvenida', tots: 'Equipos de la temporada', quick: 'Partido rápido', cup: 'Copas', practice: 'Tutorial', seven: 'Seven', tour: 'Circuito de seven', club: 'Mi Club', pro: 'Modo carrera', yo: 'Tu jugador', nations: 'Selecciones', vintage: 'Vintage', leagues: 'Ligas propias', teams: 'Mis equipos', edits: 'Editar clubes', divisions: 'Ligas y divisiones', logos: 'Pack de equipos', crear: 'Crear', jugador: 'Crear un jugador', comunidad: 'Comunidad', daily: 'Desafío del día', reto: 'Desafío de un amigo', pateador: 'Pateador', intro: 'Cómo se juega', perfil: 'Tu perfil', debut: 'Partido tutorial', recorrido: 'Qué tiene el juego' };
    const tile = (id: Screen, sub: string, art?: ReactNode, main?: boolean, antes?: () => void) => <button type="button" className={k.tile} data-main={main || undefined} data-side={art ? true : undefined} disabled={!save} onClick={() => { antes?.(); enter(id); }}>{art && <span className={k.art} aria-hidden="true">{art}</span>}<strong>{LABEL[id]}</strong>{sub && <span>{sub}</span>}</button>;
    /** En el celular la portada se ve de a una parte. */
    const [parte, setParte] = useState<'carrera' | 'partidos'>('carrera');
    const uno = save?.yo && soundYo(save.yo) ? save.yo : null;
    const sevens = (on: Screen) => <nav className={k.two} aria-label="Seven">{([['seven', 'Partido'], ['tour', 'Circuito']] as const).map(([id, label]) => <button key={id} type="button" aria-current={on === id ? 'page' : undefined} onClick={() => setScreen(id)}>{label}</button>)}</nav>;
    return <main ref={page} className={s.page} data-sport={sport} data-toques style={fase === 'espera' || !ready ? { visibility: 'hidden', opacity: 0, transition: 'none' } : undefined}><AvisoJoystick raro={raro} />
        {wipe && <span key={wipe.n} className={s.wipe} data-franja data-back={wipe.back || undefined} aria-hidden="true" onAnimationEnd={() => setWipe(null)} />}
        {lista}
        {screen !== 'home' && <h1 className={s.sr}><span translate="no">Primera {sport === 'rugby' ? 'Rugby' : 'Hockey'}</span>: <span>{LABEL[screen]}</span></h1>}
        {screen === 'home' && !taken && <div className={k.home}>
            <header className={k.homeBar}><h1 translate="no">Primera {R ? 'Rugby' : 'Hockey'}</h1>
                <div><p role="status">{OFFLINE_TEXT[offline.state]}</p>{fav && <button type="button" className={k.you} aria-label={`Tu perfil: ${perfil!.nombre}, ${fav.name}`} onClick={() => setScreen('perfil')}><Crest id={fav.id} name={fav.name} kit={fav.kit} size={26} />{perfil!.nombre}</button>}{offline.install && <button type="button" onClick={offline.install}>Instalar</button>}<button type="button" aria-pressed={music} onClick={toggleMusic}>Música: {music ? 'sí' : 'no'}</button>{idioma}<Link href="/juegos/minijuegos"><span>Salir</span></Link></div></header>
            {old && <p role="alert">Tu partida guardada es de otra versión y no se puede abrir. Si jugás de nuevo, se reemplaza.</p>}
            <div className={k.tiles} data-parte={parte}>
                <div className={k.partes} role="radiogroup" aria-label="Modos de juego">{([['carrera', 'Carrera'], ['partidos', 'Partidos']] as const).map(([id, label]) => <button key={id} type="button" role="radio" aria-checked={parte === id} onClick={() => setParte(id)}>{label}</button>)}</div>
                <section className={k.grupo} data-g="carrera"><h2>Carrera</h2>
                <button type="button" className={`${k.tile} ${k.foto}`} style={save ? fondo(sport, c ? c.fac.estadio : 3) : undefined} data-big disabled={!save} onClick={() => { setAbre(undefined); setDirecto(regalo); enter('club'); }}>{regalo ? <span className={k.regalo} data-de={regalo}>{queRegalo}</span> : enPie && <span className={k.regalo} data-tots>Equipos de la temporada</span>}
                    <span className={k.fixture} aria-hidden="true">{c && live ? [live.h, live.a].map((id, i) => <Fragment key={id}>{i === 1 && <b>vs</b>}<span><BigCrest id={id} name={clubOf(c, id).name} kit={clubOf(c, id).kit} /><em>{clubOf(c, id).name}</em></span></Fragment>) : <><i /><Shield big name={c?.you.name ?? 'Los Zorzales'} kit={c?.you.kit ?? { a: '#14203a', b: '#ffd23f', shorts: '#14203a', pattern: 'aros' }} size={190} /><i /></>}</span>
                    <strong>Mi Club</strong><span>{!c ? (regalo ? `Fundalo y abrí tu regalo. ${hastaCuando}` : 'Fundalo y llevalo a Primera') : live ? `${live.label} · ${divisionName(c.div, c)}, temporada ${c.season}` : at(c)}</span></button>
                <div className={k.modos}>
                    {tile('pro', save?.pros.length === 1 ? at(save.pros[0]) : count(save?.pros.length, 'carrera guardada', 'carreras guardadas') ?? (R ? 'Dirigís un club' : 'Un club real en su liga'), <BigCrest {...(save?.pros[0]?.you ?? CLUBS[sport].filter((q) => q.group === 'club').sort((a, b) => b.level - a.level)[0])} />)}
                    {R && tile('yo', uno ? `${nameOf(uno.p)} · ${dondeVa(uno)}` : 'Manejás a uno solo', uno ? <BigCrest {...(findClub(sport, uno.club) ?? clubs[0])} /> : <Dorsal />)}
                    {tile('nations', count(sel, 'partida guardada', 'partidas guardadas') ?? 'Torneos y Mundial', <BigCrest {...(best.find((q) => q.name === 'Argentina') ?? best[2])} />)}
                </div></section>
                <section className={k.grupo} data-g="partidos"><h2>Partidos</h2><div className={k.modos} data-pocos={R ? undefined : true}>
                    {tile('quick', dirige && clasico && esClasico(sport, dirige.id, clasico.id) ? 'Tu clásico' : 'Un amistoso', <>{(dirige && clasico ? [dirige, clasico] : clubs.slice(0, 2)).map((q) => <BigCrest key={q.id} {...q} />)}</>, !fresh)}
                    {tile('cup', count(cups, 'guardada', 'guardadas') ?? 'Mano a mano', <BigCrest {...clubs[2]} />)}
                    {R && tile('seven', count(tours, 'circuito guardado', 'circuitos guardados') ?? 'Partido y circuito', <BigCrest {...best[3]} />)}
                    {R && tile('daily', 'Uno distinto por día', <Trazo d="M14 24h72v62H14zM14 42h72M32 12v20M68 12v20M34 64l11 11 22-22" />)}{R && tile('pateador', 'A los palos', <Trazo d="M22 6v86M78 6v86M22 56h56M42 24c10-9 22-6 18 5s-18 14-22 6c-1-4 1-8 4-11z" />)}{tile('vintage', 'Torneos de antes', <Trazo d="M28 10h44v26c0 16-9 24-22 24s-22-8-22-24zM28 18H10c0 18 8 26 20 26M72 18h18c0 18-8 26-20 26M50 60v18M30 90h40M36 90c0-8 6-12 14-12s14 4 14 12" />)}
                    {!R && tile('leagues', 'Con los clubes que quieras', undefined, undefined, () => setSuelto(true))}
                </div></section>
                <div className={k.foot}>{tile('practice', fresh ? 'Empezá por acá' : '', undefined, fresh)}<button type="button" className={k.tile} disabled={!save} data-nuevo={packNuevo || undefined} onClick={() => { if (packNuevo) { setAlPack(true); setScreen('comunidad'); } else { setSuelto(true); setScreen('logos'); } }}><strong>{packNuevo ? 'Actualizar el pack' : 'Pack de equipos'}</strong></button><button type="button" className={k.tile} disabled={!save} onClick={() => { setSuelto(false); setScreen('crear'); }}><strong>Crear</strong></button></div>
            </div>
        </div>}
        {screen === 'hola' && fase === 'listo' && <Bienvenida onSeguir={() => { marcarSaludo(); setScreen('perfil'); }} />}
        {lost && <p className={s.lost} role="alert">No se pudo guardar en este navegador. Podés seguir, pero al cerrar se pierde.</p>}
        {save && screen === 'seven' && <QuickMatch key="seven" nombre={nombre} seven extra={sevens('seven')} sport={sport} own={save.teams} prefs={save.prefs} onPrefs={(prefs) => up({ prefs })} onBack={home} />}
        {save && reto && screen === 'reto' && fase === 'listo' && <RetoMode reto={reto} nombre={nombre ?? ''} onBack={sinReto} />}
        {save && screen === 'daily' && <DesafioMode onBack={home} />}
        {save && R && screen === 'pateador' && <PateadorMode club={fav} nombre={nombre || 'Pateador'} avance={save.pateador ?? {}} onAvance={(pateador) => up({ pateador })} onBack={home} />}
        {cuenta && !ask && !taken && screen === 'home' && <Sheet title={queRegalo} onClose={contar}><p>{nuevoAnio ? (c ? 'Elegí a un jugador de tu club favorito: si es de oro, sale mejorado; si no, sale de oro. Podés abrirlo hasta el 10 de enero.' : 'Elegí a un jugador de tu club favorito: si es de oro, sale mejorado; si no, sale de oro. Fundá tu club en Mi Club y abrilo. Tenés hasta el 10 de enero.') : c ? 'Es un jugador de 85 para tu club. Podés abrirlo hasta el 7 de enero.' : 'Es un jugador de 85 para tu club. Fundalo en Mi Club y abrilo. Tenés hasta el 7 de enero.'}</p><div className={k.enter}><button type="button" className={s.alt} onClick={contar}>Después</button><button type="button" className={s.go} onClick={() => { contar(); setDirecto(regalo); if (fresh) enter('club'); else setScreen('club'); }}>{c ? 'Abrir el regalo' : 'Ir a Mi Club'}</button></div></Sheet>}
        {anuncio && !cuenta && !ask && !taken && screen === 'home' && <Sheet title="Salieron los equipos de la temporada" onClose={() => setAnuncio(false)}><p>Los quince mejores de cada uno de los ocho torneos, con su carta especial. Son muy difíciles de conseguir. Y podés votar al jugador de la temporada en los Awards de Salida de 22.</p><div className={k.enter}><a className={s.alt} style={{ display: 'grid', placeItems: 'center', textDecoration: 'none' }} href={votar()} target="_blank" rel="noopener"><span>Votar</span></a><button type="button" className={s.go} onClick={() => { setAnuncio(false); setScreen('tots'); }}>Ver los equipos</button></div></Sheet>}
        {nuevas && !cuenta && !ask && !taken && screen === 'home' && <Sheet title="Qué hay de nuevo" onClose={() => setNuevas(false)}><ul className={k.nuevas}>{novedades(sport).map((q) => <li key={q.titulo}><strong>{q.titulo}</strong> <span>{q.texto}</span></li>)}</ul><div className={k.enter}><button type="button" className={s.go} onClick={() => setNuevas(false)}>Entendido</button></div></Sheet>}
        {screen === 'tots' && <EquiposTemporada c={c ?? { sport, gender: 'm', you: { kit: fav?.kit ?? { a: '#14203a', b: '#ffd23f', shorts: '#14203a', pattern: 'aros' } } }} onSobre={c && packable(c) ? () => { setAbre('sobres'); setScreen('club'); } : undefined} onBack={home} />}
        {aviso && !cuenta && !ask && !taken && screen === 'home' && <Sheet title="Personalizá tu club" onClose={avisado}><p>En Crear podés cambiar nombres, jugadores y logos, armar ligas y sumar lo que hicieron otros. Te mostramos qué hay en cada sección.</p><div className={k.enter}><button type="button" className={s.alt} onClick={avisado}>Ahora no</button><button type="button" className={s.go} onClick={() => { avisado(); setScreen('crear'); }}>Ver cómo</button></div></Sheet>}
        {ask === 'debut' && (screen === 'home' || screen === 'crear') && <Sheet title="¿Jugás el tutorial?" onClose={() => setAsk(null)}><p>Argentina contra Nueva Zelanda. Son unos minutos para aprender los botones y las reglas. Si lo salteás, queda en Tutorial.</p><div className={k.enter}><button type="button" className={s.alt} onClick={() => saltear(quiso)}>No, saltearlo</button><button type="button" className={s.go} onClick={() => { setAsk(null); setScreen(introVista(sport) ? 'debut' : 'intro'); }}>Jugarlo</button></div></Sheet>}
        {modo && (screen === 'home' || screen === 'crear') && <Sheet title={modo.title} onClose={() => setAsk(null)}><p>{modo.what}</p><Pasos modo={modo} /><div className={k.enter}><button type="button" className={s.alt} onClick={() => { callarModo(sport, modo.id); setAsk(null); setScreen(modo.id); }}>No explicarlo más</button><button type="button" className={s.go} onClick={() => { setAsk(null); setScreen(modo.id); }}>Entrar</button></div></Sheet>}
        {save && perfil && (screen === 'perfil' || (taken && screen === 'home')) && <PerfilForm idioma={idioma} nombres={nombres} onNombres={nombrar} key={taken ? 'otro' : 'perfil'} sport={sport} perfil={perfil} uid={uid} tomado={taken} onBack={!taken && perfil.club[sport] && perfil.nombre ? home : undefined} onSave={(nombre, club, cuenta) => { const first = !perfil.club[sport]; setTaken(false); saveYou({ debut: perfil.debut, ...(cuenta ? { de: cuenta } : {}), nombre, club: { ...perfil.club, [sport]: club } }); setScreen(first && fresh ? 'intro' : 'home'); }} />}
        {save && screen === 'intro' && <Intro sport={sport} onDone={() => setScreen('debut')} onSkip={() => saltear('home')} />}
        {save && perfil && screen === 'debut' && <PartidoTutorial sport={sport} lecciones={!perfil.debut[sport]} otra={perfil.debut[sport] === 'listo'} onPartido={() => saveYou({ ...perfil, debut: { ...perfil.debut, [sport]: 'partido' } })} onDone={() => { saveYou({ ...perfil, debut: { ...perfil.debut, [sport]: 'listo' } }); setScreen('recorrido'); }} onSkip={() => saltear('home')} onQuit={home} />}
        {save && screen === 'recorrido' && <Recorrido sport={sport} art={(id) => (id === 'club' ? <Shield big name={c?.you.name ?? 'Los Zorzales'} kit={c?.you.kit ?? { a: '#14203a', b: '#ffd23f', shorts: '#14203a', pattern: 'aros' }} size={110} /> : <BigCrest {...(id === 'nations' ? best.find((q) => q.name === 'Argentina') ?? best[2] : id === 'seven' ? best[3] : id === 'daily' ? best[0] : id === 'cup' ? clubs[2] : fav ?? clubs[0])} />)} onDone={home} />}
        {save && screen === 'quick' && <QuickMatch nombre={nombre} fav={dirige} sport={sport} own={save.teams} prefs={save.prefs} onPrefs={(prefs) => up({ prefs })} onBack={home} />}
        {save && screen === 'club' && <ClubMode key={(funda ? save.career : save.otro)?.gender ?? 'uno'} otro={funda ? save.career : save.otro} onRama={() => pasar(() => { setDirecto(undefined); setAbre(undefined); if (funda) setFunda(false); else if (save.otro) up({ career: save.otro, otro: save.career }); else setFunda(true); })} abre={abre} regalo={directo} taller={taller} sport={sport} career={funda ? null : save.career} prefs={save.prefs} onPrefs={(prefs) => up({ prefs })} onChange={(career) => { if (funda) { setFunda(false); up({ career, otro: save.career }); } else up(quedan(career)); }} onBack={() => { setFunda(false); home(); }} />}
        {save && screen === 'pro' && <ProMode onComunidad={() => { setFormatos(true); setScreen('comunidad'); }} taller={taller} sport={sport} pros={save.pros} club={save.career} onClub={(career) => up(quedan(career))} prefs={save.prefs} onPrefs={(prefs) => up({ prefs })} onChange={setPro} onBack={home} />}
        {save && R && screen === 'yo' && <TuJugador yo={save.yo ?? null} fav={fav} nombre={nombre ?? ''} prefs={save.prefs} onPrefs={(prefs) => up({ prefs })} onChange={(yo) => up({ yo })} onBack={home} />}
        {save && (screen === 'cup' || screen === 'nations' || screen === 'tour') && <CupMode key={screen} mi={save.career} extra={screen === 'tour' ? sevens('tour') : undefined} kind={screen === 'cup' ? 'relampago' : screen === 'tour' ? 'siete' : 'sel'} sport={sport} cups={save.cups} own={save.teams} prefs={save.prefs} onPrefs={(prefs) => up({ prefs })} onChange={setCups} leagues={save.leagues} onLeagues={(leagues) => up({ leagues })} onBack={home} />}
        {save && screen === 'practice' && <PracticeMode sport={sport} onDebut={() => { if (perfil) saveYou({ ...perfil, debut: { ...perfil.debut, [sport]: 'listo' } }); setScreen('debut'); }} onPlay={() => setScreen('quick')} onBack={home} />}
        {save && screen === 'crear' && <Crear sport={sport} save={save} fav={dirige} nombre={(id) => LABEL[id]!} onOpen={enter} onBack={home} />}
        {save && screen === 'jugador' && <Jugador sport={sport} q={save} fav={dirige} onChange={({ edits, teams }) => armar({ edits, teams })} onBack={made} />}
        {save && screen === 'comunidad' && <Comunidad inicio={formatos ? 'formato' : alPack ? 'logos' : undefined} onLogos={() => setScreen('logos')} sport={sport} uid={uid} q={save} base={save.base ?? null} nombres={nombres} onNombres={nombrar} onBase={(b, autor) => cambiar(ponerBase(save, save.base, b, autor, usa))} leagues={save.leagues} onParte={(n, torneo) => { const q = { edits: n.edits, teams: n.teams, divisions: n.divisions ?? save.divisions }, club = (id: string) => [...q.teams, ...q.edits].find((x) => x.id === id) ?? originalClub(sport, id); return cambiar({ ...q, base: apropiar(save.base, save, q), ...(torneo ? { leagues: [torneoDe(sport, torneo, club, { difficulty: save.prefs.difficulty, seconds: torneo.form.seven ? save.prefs.seven ?? 180 : save.prefs.seconds }, Math.floor(Math.random() * 2 ** 31)), ...save.leagues] } : {}) }); }} onQuitar={() => { cambiar(sacarBase(save, save.base, usa)); }} onBack={formatos ? () => { setFormatos(false); setScreen('pro'); } : alPack ? () => { setAlPack(false); home(); } : made} />}
        {save && screen === 'logos' && <Logos sport={sport} nombres={nombres} onNombres={nombrar} onBack={leave} />}
        {save && screen === 'edits' && <ClubEdits sport={sport} own={save.teams} edits={save.edits} onChange={(edits) => armar({ edits })} onBack={made} />}
        {save && screen === 'leagues' && <LeagueMode sport={sport} leagues={save.leagues} own={save.teams} prefs={save.prefs} onChange={(leagues) => up({ leagues })} onBack={leave} />}
        {save && screen === 'vintage' && <Vintage sport={sport} leagues={save.leagues} own={save.teams} prefs={save.prefs} onPrefs={(prefs) => up({ prefs })} onChange={(leagues) => up({ leagues })} onBack={home} />}
        {save && screen === 'teams' && <TeamEditor busy={taller.busy} sport={sport} teams={save.teams} leagues={save.leagues} onChange={(teams) => taller.put({ teams })} onBack={made} />}
        {save && screen === 'divisions' && <DivisionEditor sport={sport} taller={taller} onBack={made} />}
    </main>;
}
