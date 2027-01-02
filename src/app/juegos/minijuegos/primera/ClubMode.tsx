/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { Fragment, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { MODALIDADES, findClub, conDibujo, dibujo, nameOf, FORMATIONS, ovr, PATTERNS, type Pattern, POS_LABEL, SKILL_KEYS, skillLabel, type Club, type Gender, type Kit, type Player, type Sport } from '@/features/primera/data/model';
import { suggest } from '@/features/primera/data/badges';
import { regionsFor, shapeOf, type Region } from '@/features/primera/data/regions';
import type { Side } from '@/features/primera/match/core';
import { once, setModalidad, cuna, canAjeno, bajar, bajarBlock, deCasa, invented, sortearNombres, alinear, advance, commonWith, conContrato, cupName, devClubs, homeName, askText, autoLineup, begin, buy, canChoose, cheer, clubOf, derbyOf, dropZone, expiring, divisionName, FACILITIES, hasMarket, staffIn, FORFEIT, forfeit, levelOf, ligaMia, vieneDe, esLibre, localName, MAX_LEVEL, MAX_SIGN, ME, moves, hasPlayoffs, hayRanking, titleCut, renamePlayer, HOW_MANY, extraName, newCareer, nextMatch, others, price, rounds, stamina, SPONSOR_DAYS, saleValue, sell, leaveBlock, letGo, founder, sellBlock, squadMax, setTactics, setPago, decide, hire, purse, sign, simulateMine, cuenta, estudio, standings, conferences, startWork, swap, teamFor, dayTeam, lent, train, trainStep, upgrade, upgradeBlock, upgradeCost, lentOut, seatsAsked, seatsOf, seatsShort, yearOf, bills, nextStep, packable, cobra, fijoSponsor, porCredito, takings, workBlock, type Career, type Played, contiName, porMundial, zonasMundial, cuposOf, groundOf, placesOf, WORLD_CUP, amateurs, facing, handicapped, hasPar, onPitch, parBlock, setPar, shownIn, canEven, toEven, closedYear, heard, reopenTurn, seeTurn, titleBracket, turnOf, ascCut, groupZones, isReg, leagueName, setZona, spared, mixOf, mixName, bajanHoy, lados, subeDe, siguenEn, ORDINAL, upByKo, whoEnters, guardarCarta, leagueOf, maxYears, ofrecer, tratoDe, aperturaDe, partidosLiga, bonusDe, torneoVer, torneoHoy, torneoRows, sharedName, canDestino, canEdit, mueveClubes, rumbo, vaA, zonaCon, type Rumbo } from '@/features/primera/season/club';
import { chances, DILEMMAS, effectText, fansWord, MAX_STAFF, SCOUTED, sponsorText, STAFF, staffPay, VOICE, type Role } from '@/features/primera/season/office';
import { PARTNER } from '@/features/primera/season/continental';
import { REGLA_NOMBRE, REGLA_ORDEN, reglaDe, UNIONES, type Regla } from '@/features/primera/data/reglas';
import { haySiete } from '@/features/primera/season/siete';
import { cambiarCodigo, codigoBlock, setRegla } from '@/features/primera/season/club';
import { abreSiete, sieteEn, sieteHoy, miosOn, mioNow, openMio, propiosDe, sealMios } from '@/features/primera/season/campeonatos';
import { copasDe, lugarDe, lugarDeLiga, type Copa } from '@/features/primera/season/copas';
import { claveDe, palmaresDe, pasarDeAnio } from '@/features/primera/season/palmares';
import Campeones, { Historial } from './Campeones';
import Jefatura, { Aviso, Despedido, Ofertas, Presentacion, veredicto } from './Jefatura';
import { EXIGENCIAS } from '@/features/primera/season/jefatura';
import { ofertasDe } from '@/features/primera/season/ofertas';
import { mails } from '@/features/primera/season/ojeo';
import type { Result } from '@/features/primera/season/league';
import { scorers, works } from '@/features/primera/season/scorers';
import Ojeados, { OjeoCard } from './Ojeo';
import Prestamos, { PrestamoBtn } from './Prestamos';
import { vaPrestamo, vencen } from '@/features/primera/season/prestamos';
import Acercan from './Acercan';
import { draftOver } from '@/features/primera/season/draft';
import { plantelDe } from '@/features/primera/season/franquicias';
import { rivalsIn, zonasDe } from '@/features/primera/season/plantel';
import { weekOf } from '@/features/primera/season/weekly';
import { noaNote, noaZones } from '@/features/primera/season/noa';
import { firstGroup, GRUPOS, ZONAS } from '@/features/primera/season/grupos';
import { below, laps } from '@/features/primera/season/real';
import { buildDays, MAX_STAGE, PLACE, workCost, workDays, WORKS } from '@/features/primera/season/works';
import { packCareer } from '@/features/primera/season/backup';
import ClubBackup from './ClubBackup';
import Afiche from './Afiche';
import { ClasicoBtn, ClasicoSheet } from './Clasico';
import { elegido } from '@/features/primera/data/clasicos';
import { LEAGUES, leagueById, systemOf, torneoDe as deQueTorneo } from '@/features/primera/data/leagues';
import type { Around } from '@/features/primera/season/around';
import { leagueZone, titleZone, type Zone } from '@/features/primera/season/zones';
import { divisionEmblem, EmblemMark, nextEmblem, torneoDe } from './emblem';
import ClubContracts, { BidCard, Farewell, RenewAll, WeekCard } from './ClubContracts';
import { enAlbum, MAX_ALBUM } from '@/features/primera/season/album';
import ClubHistory, { tenure } from './ClubHistory';
import { PartyWon, Trophy } from './CupWon';
import Bracket from './Bracket';
import DevEditor, { DevStart, NewTeam, newTeam, type Dev } from './Desarrollo';
import type { Taller } from './DivisionEditor';
import IconFin from './IconFin';
import Regalo, { RegaloAnio } from './Regalo';
import { CualTorneo, TABLAS, type Cual, NOMBRE_CUAL } from './Medida';
import ConfTable from './ConfTable';
import Calendario, { resumen } from './Calendario';
import { DIALS } from './diales';
import { fondo } from './fondo';
import FiguraClub from './FiguraClub';
import { figuraLabel } from '@/features/primera/season/figura';
import RivalSemana from './RivalSemana';
import { anioReady } from '@/features/primera/season/anio';
import { giftReady } from '@/features/primera/season/navidad';
import { rivalLabel, rivalOn } from '@/features/primera/season/rival';
import { leerPerfil } from './perfil';
import SevenFin, { sevenLabel } from './SevenFin';
import Simulado from './Simulado';
import { deClub, dePaso, type Simulado as Simulada } from './simulados';
import { iconsLabel, iconsOn } from '@/features/primera/season/iconos';
import { sevensOn } from '@/features/primera/season/sevens';
import { circuitIn, nationalNow, nationalOn, openNational, qualified, sealNational } from '@/features/primera/season/nacional';
import Nacional, { nationalLabel } from './Nacional';
import { canDraw } from './video';
import { LIGA_MUNDIAL, REPECHAJE } from '@/features/primera/season/mundial';
import SeasonEnd, { ChampionNote, moveText, SeasonStart, type Extra } from './SeasonEnd';
import Fixture from './Fixture';
import MatchScreen, { type MatchResult } from './MatchScreen';
import { useSinTerminar, type Guardado } from './guardado';
import { Desplegable, Arrow, Confirm, Icon, Pane, Rail, Sheet, Stepper, type IconName } from './menu';
import ClubPacks from './ClubPacks';
import EquiposTemporada, { EquiposSemana } from './EquiposTemporada';
import { equiposEnPie, totsVisto } from './cartel';
import Traspasos from './Traspasos';
import { useMercado } from './traspasosRed';
import DraftRoom from './DraftRoom';
import { people, SIZES } from '@/features/primera/data/ground';
import { torneos, tourOf } from './franquicias';
import { enJuego } from './MiLiga';
import Ajenos from './Ajenos';
import Nombre from './Nombre';
import { clubCups } from '@/features/primera/season/clubcups';
import { renombrar } from './idioma/tr';
import TorneoFranquicias from './TorneoFranquicias';
import Estadio, { type Part as Built, type Rule } from './Estadio';
import Mosaico from './Mosaico';
import { Carta } from './PackOpening';
import LugarSheet, { LugarBtn } from './Lugar';
import PickSquad from './PickSquad';
import { Escala } from './escala';
import RealStart from './RealStart';
import { sumarBlock } from '@/features/primera/season/acercan';
import StartPlan, { confText, PAGO, type Setup } from './StartPlan';
import TourEditor from './TourEditor';
import { ramaDe } from '@/features/primera/season/ranking-selecciones';
import Ranking, { RANKINGS, type Ver } from './Ranking';
import { conocido, hayVelo, valeDe } from '@/features/primera/season/velo';
import Recomendados from './Recomendados';
import Joker from './Joker';
import { deAbajo, sinJoker } from '@/features/primera/season/joker';
import { hayVentanas, pasesBlock, pasesTexto, ventana } from '@/features/primera/season/ventanas';
import { BadgeEditor, Shield } from './Shield';
import { Divisions, OtrasInferiores, Prospects } from './Inferiores';
import { cuentaTexto, ESTUDIO } from '@/features/primera/season/pica';
import HistoriaClub from './HistoriaClub';
import Jornada, { avisoDia } from './Jornada';
import { climaEn, ClimaPlantel } from './Clima';
import { Energy, PlayerName, TeamBoard } from './squad';
import { keepOld, protect, today, type Prefs } from './storage';
import { ShirtTurn } from './Shirt';
import { difficultiesOf, type Difficulty } from '@/features/primera/match/core';
import { BigCrest, Dial, KitColors, LENGTHS, Radio, rivalIn, Table, TeamName, toResult, useBack } from './ui';
import { useCamisetas } from './Vestuario';
import { AroundList, AroundView, inPlayoffs, VIEW_NAME, viewsOf, type View } from './Around';
import { Ficha, Ganadores } from './OtraRama';
import { campeonesRama, deLaRama, otroGenero, plantelRama, type Rama } from '@/features/primera/season/rama';
import { pasar } from './paso';
import { TacticView } from './Star';
import Scorers from './Scorers';
import Defensa from './Defensa';
import Jugadas from './Jugadas';
import Comparar from './Comparar';
import { enDolares } from './idioma/moneda';
import Firma from './Firma';
import Acuerdo from './Acuerdo';
import { abajo, campeonesAbajo } from '@/features/primera/season/inferiores-mundo';
import { hayFirma, type Terminos } from '@/features/primera/season/firma';
import { conAnios } from '@/features/primera/season/trato';
import { FECHAS } from '@/features/primera/data/sueldos';
import Negociar from './Negociar';
import Mejoras from './Mejoras';
import { Numeros, Solapas } from './Numeros';
import Puesto from './Puesto';
import { AprendePuesto } from './Puestos';
import Campeonato, { mioLabel } from './Campeonato';
import Cups, { cupsOf, extraState } from './Cups';
import TeamSheet from './TeamSheet';
import s from './game.module.css';
import k from './menu.module.css';
import m from './modes.module.css';
import { esTurno, TURNOS } from '@/features/primera/season/comun';

/** La liga termina en un cuadro: los playoffs por el título, o por el ascenso en los grupos regionales. */
const toBracket = (c: Career) => hasPlayoffs(c) || isReg(c, c.div);
/** Para arrancar sin escribir: en el celular el teclado sale parado. */
const NAMES = ['Los Zorzales', 'Deportivo Ribera', 'La Loma', 'Club del Puerto', 'Los Jacarandás', 'Defensores del Norte', 'Barrio Jardín', 'El Molino', 'Los Horneros', 'San Telmo del Sur'];
type Tab = 'goleo' | 'inicio' | 'plantel' | 'inferiores' | 'prospectos' | 'tactica' | 'liga' | 'calendario' | 'objetivos' | 'partidos' | 'torneo' | 'otros' | 'copas' | 'editar' | 'sumar' | 'mercado' | 'recomendados' | 'ojeados' | 'prestamos' | 'traspasos' | 'sobres' | 'contratos' | 'club' | 'estadio' | 'tecnicos' | 'historia';
type Aparte = 'regalo' | 'anio' | 'rival' | 'figura' | 'tots' | 'totw';
type Part = 'inicio' | 'plantel' | 'tactica' | 'fichajes' | 'liga' | 'club';
const PARTS: { id: Part; label: string; icon: IconName; tabs: Tab[] }[] = [
    { id: 'inicio', label: 'Inicio', icon: 'inicio', tabs: ['inicio'] }, { id: 'plantel', label: 'Plantel', icon: 'plantel', tabs: ['plantel', 'contratos', 'inferiores', 'prospectos'] }, { id: 'tactica', label: 'Táctica', icon: 'tactica', tabs: ['tactica'] },
    { id: 'fichajes', label: 'Fichajes', icon: 'fichajes', tabs: ['sumar', 'mercado', 'recomendados', 'ojeados', 'prestamos', 'traspasos', 'sobres'] }, { id: 'liga', label: 'Liga', icon: 'tabla', tabs: ['liga', 'calendario', 'partidos', 'goleo', 'copas', 'otros', 'torneo', 'editar'] }, { id: 'club', label: 'Club', icon: 'club', tabs: ['club', 'objetivos', 'estadio', 'tecnicos', 'historia'] },
];
const VIEWS: View[] = ['tabla', 'playoffs', 'partidos', 'goleo', 'campeones'];
const SUB: Partial<Record<Tab, string>> = { plantel: 'Primera', inferiores: 'Inferiores', prospectos: 'Prospectos', sumar: 'Sumar', mercado: 'Mercado', recomendados: 'Recomendados', ojeados: 'Ojeados', prestamos: 'Préstamos', traspasos: 'Traspasos', sobres: 'Sobres', contratos: 'Contratos', liga: 'Tabla', calendario: 'Calendario', objetivos: 'Jefatura', partidos: 'Partidos', goleo: 'Estadísticas', torneo: 'Formato', copas: 'Copas', otros: 'Torneos', editar: 'Editar', estadio: 'Estadio', club: 'Instalaciones', tecnicos: 'Técnicos', historia: 'Historia' };

type Props = { /** El club de la otra rama, si hay. */ otro?: Career | null; /** Pasa al club de la otra rama. Si no hay, a fundarlo. */ onRama?: () => void; /** Abre los formatos de la Comunidad. */ onComunidad?: () => void; /** La sección con la que abre. */ abre?: Tab; /** Entra derecho a un regalo de las fiestas sin abrir. */ regalo?: 'regalo' | 'anio'; /** Con un club del catálogo en lugar de uno fundado. */ real?: boolean; /** Lo armado a mano: equipos y divisiones. */ taller: Taller; sport: Sport; career: Career | null; prefs: Prefs; onChange: (c: Career | null) => void; onPrefs: (p: Prefs) => void; onBack: () => void };
/** Mi Club y el Modo carrera. En una liga amateur con handicap, las valoraciones se muestran en la escala mundial. */
/** Los nombres de todos los torneos del juego. */
const TORNEOS = () => (['rugby', 'hockey'] as const).flatMap((q) => [...LEAGUES[q].map((l) => l.name), ...(['m', 'f'] as const).flatMap((g) => clubCups(q, g).map((x) => x.name))]);
export default function ClubMode(p: Props) {
    enDolares(!!p.career && !p.career.ut, p.career ? porCredito(p.career) : undefined); renombrar(p.career?.nombres, TORNEOS); useEffect(() => () => renombrar(), []);
    return <Escala local={!!p.career && amateurs(p.career)}><Hub {...p} /></Escala>; }
function Hub({ otro, onRama, onComunidad, abre, real = false, taller, sport, career, prefs, onChange, onPrefs, onBack, regalo }: Props) {
    const [tab, setTab] = useState<Tab>(abre ?? 'inicio'), [parteEd, setParteEd] = useState<'formato' | 'copas'>('formato'), [playing, setPlaying] = useState<'juega' | 'dirige' | null>(null), [setup, setSetup] = useState(false), [said, setSaid] = useState<string | null>(null), [draft, setDraft] = useState(false), [seven, setSeven] = useState(false), [icons, setIcons] = useState(false), [mio, setMioAt] = useState<string | null>(null), [aparte, setAparte] = useState<Aparte | null>(regalo ?? null), [hoy] = useState(today);
    /** Lo que pasó al simular desde el calendario, y cuándo fue: un segundo toque apurado no juega otra fecha. */
    const [paso, setPaso] = useState<string | null>(null), toque = useRef(0);
    /** El resultado de lo que se acaba de simular, a pantalla completa. La partida ya está guardada. */
    const [simulada, setSimulada] = useState<Simulada | null>(null);
    /** El equipo que se está mirando, el otro torneo abierto y qué parte. */
    const [team, setTeamAt] = useState<string | null>(null), [pid, setPid] = useState<string | undefined>(), setTeam = (id: string | null, p?: string) => { setPid(p); setTeamAt(id); }, [lugar, setLugar] = useState<string | null>(null), [copa, setCopa] = useState<string | null>(null), [tour, setTour] = useState<string | null>(null), [view, setView] = useState<View>('tabla'), [past, setPast] = useState(false), [rank, setRank] = useState<Ver | null>(null), [libre, setLibre] = useState<string | null>(null), [ajeno, setAjeno] = useState<{ id: string; name: string } | null>(null), [nombrar, setNombrar] = useState<Around | null>(null);
    const [otra, setOtra] = useState(false);
    useBack(career && tab === 'otros' && (tour || lugar || otra) && !team ? () => (tour ? setTour(null) : lugar ? setLugar(null) : setOtra(false)) : null);
    /** El partido que se cortó porque se cerró la página: se sigue desde ahí. */
    const [retoma, setRetoma] = useState<Guardado | undefined>(), modo = `${real ? 'carrera' : 'club'}:${sport}`, clave = career ? `${career.season}:${career.day}:${career.rng}` : '';
    const deja = useSinTerminar(!!career?.live, !!playing, modo, clave, (q) => { if (!career) return; if (!q.copia) { onChange({ ...career, live: false }); setSaid('El partido se cortó. Lo podés jugar de nuevo.'); return; } setRetoma(q); setPlaying(q.modo); }, () => { if (career) onChange(forfeit(career)); });
    const mueve = useMemo(() => (career && tab === 'otros' && mueveClubes(career) ? rumbo(career) : null), [career, tab]);
    const around = useMemo(() => (career && (tab === 'otros' || team) ? [...others(career), ...abajo(career), ...copasDe(yearOf(career), (q) => !!career.champs && q === extraName(career)), ...propiosDe(career)] : []), [career, tab, team]);
    /** La otra rama, mientras se la mira. */
    const { rama, suyos } = useMemo(() => { const r = otra && tab === 'otros' ? ramaDe(career) : null; return { rama: r, suyos: r ? deLaRama(r) : [] }; }, [career, otra, tab]);
    const enRama = rama ? suyos.find((q) => q.id === tour) : undefined, delEquipo = useMemo(() => (id: string) => plantelRama(rama!, enRama!, id), [rama, enRama]), suClub = (id: string) => findClub(sport, id)!;
    // Lo que se vendió mientras no estabas se cobra al entrar.
    const red = useMercado(career, onChange, setSaid), { alDia } = red, waiting = !!career?.ut && !!career.tr && (!!career.tr.buy || !!career.tr.pujas?.length || career.tr.list.some((q) => q.net)), quieto = !playing;
    // Lo vendido se cobra aunque no entres a Traspasos: al abrir, al volver a la pestaña y cada minuto. En el partido no, para no tocarle la partida.
    useEffect(() => { if (!waiting || !quieto) return; const ver = () => { if (document.visibilityState === 'visible') void alDia(); }, id = setInterval(ver, 60_000); ver(); document.addEventListener('visibilitychange', ver); return () => { clearInterval(id); document.removeEventListener('visibilitychange', ver); }; }, [waiting, quieto, alDia]);
    const born = (q: Career) => { setTab('inicio'); setAparte(anioReady(q, hoy) ? 'anio' : giftReady(q, hoy) ? 'regalo' : null); setSetup(false); setSaid(null); onChange(q); if (!prefs.met && prefs.difficulty === 'normal') onPrefs({ ...prefs, difficulty: 'facil', seconds: 240 }); };
    if (!career) return real ? <RealStart onComunidad={onComunidad} taller={taller} sport={sport} onCreate={(q) => pasar(() => born(q))} onBack={onBack} /> : <NewClub taller={taller} sport={sport} otro={otro} onCreate={(q) => pasar(() => born(q))} onBack={otro && onRama ? onRama : onBack} />;
    const c = career, next = nextMatch(c);

    /** Cierra la fecha y cuenta cómo salió. Las fechas de copa sin tu club pasan solas, salvo que haya algo para resolver. */
    const after = (played: Played, from: Career): Career => {
        let n = advance(from, played);
        const w = played.result, home = w.h === ME, my = home ? w.hs : w.as, his = home ? w.as : w.hs, gain = n.credits - from.credits;
        while (!n.closed && !n.dt?.fuera && !n.dt?.aviso && !nextMatch(n) && !n.party.length && !n.ask && !n.bid && !n.offers.length) { const q = advance(n, null); if (q === n) break; n = { ...q, news: [...n.news, ...q.news] }; }
        // El resultado ya se vio en su pantalla: si pasó algo en el club amateur, se cuenta eso.
        setSaid(n.am?.aviso ?? `${my > his ? 'Ganaste' : my < his ? 'Perdiste' : 'Empataste'} ${my}-${his} con ${clubOf(from, home ? w.a : w.h).name}. ${gain < 0 ? '−' : '+'}${Math.abs(gain)} créditos.${n.news.filter((q) => /^(Ahora empieza|Jugás la reclas|Abrió el mercado|Cerró el mercado|Última fecha con el mercado)|el joker médico, volvió/.test(q)).map((q) => ` ${q}`).join('')}`);
        onChange(n); return n;
    };
    if (playing && next) {
        const side: Side = next.h === ME ? 0 : 1, starters = c.squad.slice(0, once(c)).map((p) => p.id);
        const end = (r: MatchResult) => {
            const goals: Record<string, number> = {};
            for (const g of r.scores) if (g.team === side && (sport === 'hockey' || g.kind.startsWith('Try'))) goals[g.pid] = (goals[g.pid] ?? 0) + 1;
            const ids = [...new Set([...starters, ...Object.keys(r.mins ?? {}).filter((id) => c.squad.some((p) => p.id === id)), ...r.players[side].slice(0, once(c)).map((p) => p.id)])];
            const played: Played = { result: toResult(sport, next.h, next.a, r, next.knockout), ids, goals, injured: r.injured, bans: r.bans, mins: r.mins, planilla: r.planilla, notas: r.notas, seg: prefs.seconds, /* Dirigir paga como un partido normal y no suma al desafío de la semana. */ ...(playing === 'dirige' ? { difficulty: 'normal' as const } : { difficulty: prefs.difficulty, week: weekOf(today()) ?? undefined }), ...(r.cut ? { cut: true } : {}) };
            setPlaying(null); setTab('inicio'); after(played, c);
        };
        const { home, away, see } = onPitch(c, next.h, next.a), banco = playing === 'dirige';
        // Dirigir se juega siempre igual: ahí la dificultad no cambia nada. Lo del handicap se avisa solo cuando se nota.
        const F = FORMATIONS[sport], vale = !banco && handicapped(c) ? shownIn(c)(facing(c, next.rival)) : 0, ajustes = <>
            {!banco && <Stepper label="Dificultad" value={prefs.difficulty} options={difficultiesOf(sport)} onChange={(v) => onPrefs({ ...prefs, difficulty: v as Difficulty })} />}
            <Stepper label="Duración" value={String(prefs.seconds)} options={LENGTHS} onChange={(v) => onPrefs({ ...prefs, seconds: Number(v) })} />
            {F.length > 1 && <Stepper label="Formación" value={c.tactics.formation} options={F} onChange={(formation) => onChange(setTactics(c, { ...c.tactics, formation }))} />}
            {vale > 0 && Math.abs(vale - shownIn(c)(levelOf(c, next.rival))) >= 2 && <p>{`Con el handicap, ${clubOf(c, next.rival).name} te juega como si valiera ${vale}.`}</p>}</>;
        return <Escala see={see}><MatchScreen lugar={{ modo, clave, como: playing }} retoma={retoma} ajustes={ajustes} carrera clasico={derbyOf(c) === next.rival} sport={sport} home={home} away={away} human={banco ? -1 : side} dirige={banco ? side : undefined} difficulty={banco ? 'normal' : prefs.difficulty} seconds={prefs.seconds} seed={(c.rng ^ (c.day * 7919)) >>> 0} knockout={next.knockout} bonus={next.kind === 'liga' && bonusDe(c) === 'tres' ? 'tres' : undefined} female={c.gender === 'f'} title={next.label} torneo={torneoDe(next)} emblem={nextEmblem(c, next)} quitNote={`Si te vas, el partido se da por perdido 0-${FORFEIT[sport]}, como si no te hubieras presentado, y no cobrás la fecha. Si no lo querés seguir jugando, desde la pausa podés simular lo que falta.`} onTeam={(q) => onChange(alinear(c, q))} onStart={() => { if (canDraw()) onChange(begin(c)); }} onEnd={(r) => pasar(() => { setRetoma(undefined); end(r); }, true)} onQuit={() => pasar(() => { deja(); setRetoma(undefined); setTab('inicio'); setPlaying(null); }, true)} /></Escala>;
    }
    // Lo que deja el partido (un título, algo para decidir, el fin del año) espera a que se cierre.
    if (simulada) return <Simulado q={simulada} onClose={() => setSimulada(null)} />;
    if (c.party.length) return <PartyWon id={ME} key={`${c.party[0].kind}-${c.party.length}`} party={c.party[0]} kit={c.you.kit} club={c.you.name} female={c.gender === 'f'} onClose={() => onChange(cheer(c))} />;
    const lugarHoy = standings(c).findIndex((r) => r.id === ME) + 1;
    if (c.dt?.fuera && !c.closed) return <Despedido c={c} pos={lugarHoy} onChange={(q) => { setSaid(null); setTab('inicio'); onChange(q); }} />;
    if (draft && c.closed && c.draft?.now) return <DraftRoom c={c} onChange={onChange} onBack={() => pasar(() => { setDraft(false); setTab('inicio'); }, true)} />;
    if (seven && sevensOn(c)) return <SevenFin c={c} prefs={prefs} onChange={onChange} onBack={() => pasar(() => { setSeven(false); setTab('inicio'); }, true)} />;
    if (seven && nationalNow(c)) return <Nacional c={c} onChange={onChange} onBack={() => pasar(() => { setSeven(false); setTab('inicio'); }, true)} />;
    if (mio && mioNow(c, mio)) return <Campeonato c={c} id={mio} onChange={onChange} onBack={() => pasar(() => { setMioAt(null); setTab('inicio'); }, true)} />;
    // El partido empezado también se abre solo: ahí se resuelve que se lo abandonó.
    if ((icons || c.ico?.live && !c.ico.r) && iconsOn(c)) return <IconFin c={c} prefs={prefs} onChange={onChange} onBack={() => pasar(() => { setIcons(false); setTab('inicio'); }, true)} />;
    const inicio = () => pasar(() => { setAparte(null); setTab('inicio'); }, true), week = weekOf(hoy);
    if (aparte === 'regalo' && giftReady(c, hoy)) return <Regalo c={c} fecha={hoy} fav={leerPerfil().club[sport]} onChange={onChange} onBack={inicio} />;
    if (aparte === 'anio' && anioReady(c, hoy)) return <RegaloAnio c={c} fecha={hoy} fav={leerPerfil().club[sport]} onChange={onChange} onBack={inicio} />;
    if (aparte === 'rival' && rivalOn(c) && week !== null) return <RivalSemana c={c} week={week} prefs={prefs} onChange={onChange} onBack={inicio} />;
    // Se abren desde el inicio o desde Fichajes: al volver, se queda donde estaba.
    const aSobres = () => pasar(() => { setAparte(null); setTab('sobres'); }), cierra = () => pasar(() => setAparte(null), true);
    if (aparte === 'tots') return <EquiposTemporada c={c} onSobre={packable(c) ? aSobres : undefined} onBack={cierra} />;
    if (aparte === 'totw' && packable(c)) return <EquiposSemana c={c} onSobre={aSobres} onBack={cierra} />;
    if (aparte === 'figura' && c.ut) return <FiguraClub c={c} onChange={onChange} onBack={inicio} />;
    const open = (set: (v: boolean) => void) => () => pasar(() => { if (turnOf(c)) onChange(seeTurn(c)); setSaid(null); set(true); });
    const torneo: Extra | undefined = nationalOn(c) ? { label: nationalLabel(c, circuitIn(c)!.name), main: qualified(c) && !nationalNow(c)?.l.champion, onOpen: () => pasar(() => { onChange(openNational(turnOf(c) ? seeTurn(c) : c, prefs)); setSaid(null); setSeven(true); }) } : sevensOn(c) ? { label: sevenLabel(c), onOpen: open(setSeven) } : undefined;
    /** Lo que se puede jugar con la temporada cerrada: las Leyendas, si ganaste el Mundial de Clubes, y el nacional o los sevens. */
    const extras: Extra[] = [...(iconsOn(c) ? [{ label: iconsLabel(c), onOpen: open(setIcons) }] : []), ...(torneo ? [torneo] : []), ...miosOn(c).map((l) => ({ label: mioLabel(c, l), onOpen: () => pasar(() => { onChange(openMio(turnOf(c) ? seeTurn(c) : c, l.id, prefs)); setSaid(null); setMioAt(l.id); }) }))];
    const toDraft = c.closed && !c.dt?.fuera && c.draft?.now && !draftOver(c.draft.now) ? () => pasar(() => { if (turnOf(c)) onChange(seeTurn(c)); setSaid(null); setDraft(true); }) : undefined;
    const turn = turnOf(c), seen = () => { setSaid(null); setTab('inicio'); onChange(seeTurn(c)); };
    if (turn === 'fin') return <SeasonEnd c={c} extras={extras} onDraft={toDraft} due={c.dt?.fuera ? 0 : expiring(c).length} onChange={(q) => { if (q.season !== c.season) { setSaid(null); setTab('inicio'); } onChange(q); }} onClose={seen} onNext={() => { setSaid(null); setTab('inicio'); onChange(pasarDeAnio(sealMios(sealNational(c)))); }} />;
    // Donde hay playoffs, el cuadro va al lado de la tabla.
    const tabs = (l: Tab[]) => { const q = l.filter((t) => t === tab || t !== 'editar' || canEdit(c) || canDestino(c)).filter((t) => (t === 'sumar' ? !!c.am : t === 'recomendados' ? hasMarket(c) && !c.am && !!ligaMia(c) : t === 'mercado' || t === 'ojeados' ? hasMarket(c) && !c.am : t === 'prestamos' ? vaPrestamo(c) : t === 'contratos' ? conContrato(c) : (t !== 'sobres' && t !== 'traspasos') || c.ut)); return toBracket(c) && q.includes('torneo') ? [...q.slice(0, 2), 'torneo' as const, ...q.slice(2).filter((t) => t !== 'torneo')] : q; };
    // Lo que espera una respuesta antes de la próxima fecha.
    const wait = c.closed ? 0 : Number(!!c.bid && c.squad.some((p) => p.id === c.bid?.pid)) + Number(DILEMMAS.some((q) => q.id === c.ask?.id)) + Number(c.offers.length > 0);
    const part = PARTS.find((q) => q.tabs.includes(tab))!, packs = c.ut ? Object.values(c.ut.own).reduce((a, b) => a + b, 0) + Number(!!c.ut.open) : 0;
    const nombreSub = (q: Tab) => (q === 'objetivos' && c.ut ? 'Objetivos' : q === 'torneo' && toBracket(c) ? 'Playoffs' : SUB[q]!);
    // Lo de la liga propia va junto en un desplegable. Los playoffs, antes de los partidos; si no hay, el formato va al final.
    const suyas = part.id === 'liga' ? tabs(part.tabs) : [], deLiga4 = (['liga', 'calendario', ...(toBracket(c) ? ['torneo'] : []), 'partidos', 'goleo', ...(toBracket(c) ? [] : ['torneo'])] as Tab[]).filter((q) => suyas.includes(q));
    const inTour = tab === 'otros' ? (rama ? enRama : around.find((q) => q.id === tour)) : undefined;
    const verTorneo = (l: (Around | Copa)[], id: string) => { const q = l.find((t) => t.id === id); setTour(id); setView(!q || q.knockout ? 'partidos' : inPlayoffs(q) || (q.cut > 1 && q.champion) ? 'playoffs' : 'tabla'); };
    if (ajeno) return <Ajenos c={c} {...ajeno} taller={taller} onChange={onChange} onBack={() => pasar(() => setAjeno(null), true)} />;
    return <section className={k.hub}>
        <header className={k.hubBar}>
            <button type="button" className={s.back} onClick={onBack}>Volver</button>
            <Shield name={c.you.name} kit={c.you.kit} size={42} /><h2>{c.you.name}<small>{leagueName(c)} · Temporada {c.season}</small></h2>
            <dl className={s.purse}><div><dt>Valoración</dt><dd>{shownIn(c)(levelOf(c, ME))}</dd></div><div><dt>{c.ut ? 'Créditos' : 'Caja'}</dt><dd>{c.ut ? c.credits : `${c.credits} créditos`}</dd></div></dl>
            {!real && onRama && <button type="button" className={k.gear} data-texto="" aria-label={c.gender === 'f' ? 'Ir a Mi Club masculino' : 'Ir a Mi Club femenino'} onClick={onRama}><Icon name="plantel" />{c.gender === 'f' ? 'Masculino' : 'Femenino'}</button>}{part.id !== 'liga' && hayRanking(c) && <button type="button" className={k.gear} data-texto="" onClick={() => setRank('ligas')}><Icon name="ranking" />Ranking</button>}
            <button type="button" className={k.gear} aria-label="Ajustes del club" onClick={() => setSetup(true)}><Icon name="ajustes" /></button>
        </header>
        <Rail label="Secciones del club" value={part.id} onChange={(id) => setTab(tabs(PARTS.find((q) => q.id === id)!.tabs)[0])} items={PARTS.map((q) => ({ id: q.id, label: q.id === 'fichajes' && c.am ? 'Sumar' : q.label, icon: q.icon, badge: q.id === 'inicio' ? wait : q.id === 'plantel' ? (c.closed ? expiring(c).length : 0) : q.id === 'fichajes' ? packs + vencen(c).length : 0 }))} />
        <Pane key={part.id} at={part.tabs.indexOf(tab) * 10 + (inTour ? 1 + VIEWS.indexOf(view) : 0)} data-fix={tab === 'inicio' || tab === 'plantel' || undefined} data-board={tab === 'liga' || tab === 'calendario' || tab === 'estadio' || tab === 'traspasos' || part.id === 'plantel' || (inTour && !inTour.knockout && view === 'tabla') || undefined} data-alto={part.id === 'liga' || tab === 'sumar' || undefined} data-tab={tab}>
            {inTour ? <nav className={k.sub} aria-label={inTour.name} data-many><button type="button" onClick={() => setTour(null)}><span>Otros torneos</span></button><strong className={m.tourBar}>{inTour.name}</strong>{!rama && !('mia' in inTour && inTour.mia) && !inTour.sub && <button type="button" onClick={() => setNombrar(inTour)}><span>Cambiar nombre</span></button>}{viewsOf(inTour).map((q) => <button key={q} type="button" aria-current={view === q ? 'page' : undefined} onClick={() => setView(q)}><span>{VIEW_NAME[q]}</span></button>)}{!rama && canAjeno(c, inTour) && <button type="button" onClick={() => pasar(() => setAjeno({ id: inTour.id, name: inTour.name }))}><span>Cambiar equipos</span></button>}</nav> : part.id === 'liga' ? <nav className={k.sub} aria-label={part.label}>
                <Desplegable label="Liga" value={tab} items={deLiga4.map((id) => ({ id, label: nombreSub(id) }))} onPick={(id) => setTab(id as Tab)} />
                {suyas.includes('copas') && <button type="button" aria-current={tab === 'copas' ? 'page' : undefined} onClick={() => { setCopa(null); setTab('copas'); }}><span>{SUB.copas}</span></button>}
                <Desplegable label="Mundo" value={tab === 'otros' ? tab : ''} items={[{ id: 'otros', label: 'Torneos' }, ...(hayRanking(c) ? RANKINGS : []), ...(c.history.length || c.closed ? [{ id: 'past', label: 'Campeones' }] : [])]} onPick={(id) => { if (id === 'past') setPast(true); else if (id === 'otros') { setLugar(null); setTour(null); setOtra(false); setTab('otros'); } else setRank(id as Ver); }} />
                {suyas.includes('editar') && <button type="button" aria-current={tab === 'editar' ? 'page' : undefined} onClick={() => setTab('editar')}><span>{SUB.editar}</span></button>}
            </nav> : tabs(part.tabs).length > 1 && <nav className={k.sub} aria-label={part.label} data-many={part.tabs.length > 5 || undefined}>{tabs(part.tabs).map((q) => <button key={q} type="button" aria-current={tab === q ? 'page' : undefined} onClick={() => setTab(q)}><span>{nombreSub(q)}</span></button>)}{part.id === 'fichajes' && packable(c) && <div className={k.ver}>{([['totw', 'Ver TOTW'], ['tots', 'Ver TOTS']] as const).map(([id, t]) => <button key={id} type="button" data-de={id} onClick={() => pasar(() => { setSaid(null); setAparte(id); })}><span>{t}</span></button>)}</div>}</nav>}
            {tab === 'inicio' && <Home onSiete={() => pasar(() => { const q = sieteHoy(c); if (q) { onChange(abreSiete(c)); setSaid(null); setMioAt(q.id); } })} hoy={hoy} onAparte={(q) => pasar(() => { setSaid(null); setAparte(q); })} onDraft={toDraft} extras={extras} onTeam={setTeam} c={c} said={said ?? c.news.find((q) => /^(Dejaste el partido|Tu liga ahora|Desde esta temporada|Están? en el Super Rugby Américas|Terminó el Super Rugby Américas)/.test(q)) ?? null} onSay={setSaid} onSim={() => pasar(() => { const q = simulateMine(c), n = after(q.played, { ...c, rng: q.rng }); if (next) setSimulada(deClub(c, n, q.played.result, next.label, next.kind === 'liga', { c, played: q.played })); })} onChange={onChange} onPlay={(como) => { if (canDraw()) pasar(() => { setPlaying(como); }); else setPlaying(como); void protect(); }} onTab={setTab} />}
            {tab === 'plantel' && <Squad c={c} onChange={onChange} />}
            {tab === 'inferiores' && <Divisions c={c} onChange={onChange} />}
            {tab === 'prospectos' && <Prospects c={c} onChange={onChange} />}
            {tab === 'tactica' && <TacticsTab c={c} onChange={onChange} />}
            {(tab === 'liga' || tab === 'objetivos' || tab === 'partidos' || tab === 'torneo') && <League c={c} part={tab} onTeam={setTeam} onChange={onChange} />}
            {tab === 'calendario' && <Calendario key={c.season} c={c} aviso={paso === said ? paso : null} onTeam={setTeam} onPasar={(p) => {
                if (performance.now() - toque.current < 700) return;
                toque.current = performance.now(); const t = resumen(p), ver = dePaso(c, p, t), fin = () => { setPaso(p.freno ? null : t); setSaid(t); onChange(p.c); if (p.freno) setTab('inicio'); setSimulada(ver); };
                if (ver) pasar(fin); else fin();
            }} />}
            {tab === 'goleo' && <ClubScorers c={c} onPlayer={setTeam} />}
            {nombrar && <Nombre c={c} name={nombrar.name} zone={nombrar.zone || undefined} tier={Math.max(0, nombrar.tier)} {...(c.real?.tiers.some((t) => t.id === nombrar.id) ? { division: nombrar.id } : {})} onChange={onChange} onClose={() => setNombrar(null)} />}
            {tab === 'copas' && <Cups c={c} abre={copa} onTeam={setTeam} onChange={onChange} onEdit={c.real ? () => { setParteEd('copas'); setTab('editar'); } : undefined} />}
            {tab === 'editar' && c.real && <TourEditor key={`${c.season}-${c.div}`} start={parteEd} c={c} taller={taller} onChange={onChange} />}
            {tab === 'editar' && !c.real && <DevEditor key={`${c.season}-${c.dev ?? ''}`} c={c} taller={taller} onChange={onChange} />}
            {rank && <Ranking inicio={rank} c={c} onClose={() => setRank(null)} onTeam={(id, p) => { setRank(null); setTeam(id, p); }} onFichajes={!c.am && hasMarket(c) && ligaMia(c) ? () => { setRank(null); setTab('recomendados'); } : undefined} />}
            {past && <Sheet wide title="Campeones de cada temporada" onClose={() => setPast(false)}><Campeones c={c} /></Sheet>}
            {tab === 'otros' && rama && <Escala>{(enRama ? view === 'campeones' ? <Ganadores sport={sport} l={campeonesRama(rama, enRama)} /> : <AroundView sport={sport} t={enRama} part={view} female={rama.gender === 'f'} seed={c.open?.seed ?? 0} squad={delEquipo} name={(id) => suClub(id).name} kit={(id) => suClub(id).kit} onTeam={setTeam} /> : <>
                {!lugar && <div className={k.rama}><button type="button" className={s.back} onClick={() => setOtra(false)}>Volver</button><h3>{rama.gender === 'f' ? 'Torneos femeninos' : 'Torneos masculinos'}</h3></div>}
                <AroundList key={rama.gender} sport={sport} gender={rama.gender} season={c.season} list={suyos} own={[]} at={lugar} onAt={setLugar} crest={{ id: ME, name: c.you.name, kit: c.you.kit }} name={(id) => suClub(id).name} onPick={(id) => verTorneo(suyos, id)} /></>)}</Escala>}
            {tab === 'otros' && !rama && (inTour ? view === 'campeones' ? (() => { const l = campeonesAbajo(c, inTour); return l ? <Ganadores sport={sport} l={l} /> : <Historial c={c} t={palmaresDe(c)[claveDe(inTour)]} />; })() : <AroundView places={placesOf(c)} ajusta={mueve && inTour.group === 'tuya' && inTour.tier !== undefined ? (id, z) => zonaCon(mueve, inTour.tier!, id, z, !!c.real?.destinos?.[id]) : undefined} sport={sport} t={inTour} part={view} female={c.gender === 'f'} seed={c.open?.seed ?? 0} squad={(id) => teamFor(c, id)} name={(id) => clubOf(c, id).name} kit={(id) => clubOf(c, id).kit} onTeam={setTeam} /> : <AroundList sport={sport} gender={c.gender} season={c.season} list={around} at={lugar} onAt={setLugar} crest={{ id: ME, name: c.you.name, kit: c.you.kit }} name={(id) => clubOf(c, id).name}
                own={[{ id: 'liga', name: leagueName(c), detail: 'Tu liga', ...(c.real && c.div >= 0 ? { en: lugarDeLiga(c.real.tiers[c.div].id, leagueOf(c).filter((id) => id !== ME).concat(c.from ?? [])) } : {}), onOpen: () => setTab('liga') }, ...cupsOf(c).map((q) => ({ id: q.id, name: q.title, detail: q.state, onOpen: () => { setCopa(q.id); setTab('copas'); } })), ...(c.champs ? [{ id: 'extra', name: extraName(c), detail: extraState(c), en: lugarDe(sport, c.gender, extraName(c)), onOpen: () => { setCopa('extra'); setTab('copas'); } }] : [])]}
                otra={c.real ? { name: c.gender === 'm' ? 'Femenino' : 'Masculino', detail: 'Ligas, copas y selecciones', onOpen: () => { setLugar(null); setOtra(true); } } : undefined} onPick={(id) => verTorneo(around, id)} />)}
            {tab === 'sumar' && c.am && <Acercan key={c.season} c={c} onChange={onChange} />}
            {tab === 'mercado' && !c.am && hasMarket(c) && <Market abre={libre} onCierra={() => setLibre(null)} c={c} onChange={onChange} />}
            {tab === 'prestamos' && vaPrestamo(c) && <Prestamos c={c} onChange={onChange} />}
            {tab === 'recomendados' && !c.am && hasMarket(c) && <Recomendados c={c} onChange={onChange} onTeam={setTeam} onLibre={(id) => { setLibre(id); setTab('mercado'); }} onOjeados={() => setTab('ojeados')} />}
            {tab === 'ojeados' && !c.am && hasMarket(c) && <Ojeados c={c} onChange={onChange} onTeam={setTeam} />}
            {tab === 'traspasos' && c.ut && <Traspasos c={c} onChange={onChange} red={red} />}
            {tab === 'sobres' && <ClubPacks c={c} red={red} onChange={onChange} />}
            {tab === 'contratos' && <ClubContracts c={c} onChange={onChange} />}
            {(tab === 'club' || tab === 'tecnicos') && <Facilities c={c} part={tab} onChange={onChange} />}
            {tab === 'estadio' && <Estadio sport={sport} name={c.you.name} kit={c.you.kit} level={c.you.level} ground={c.you.ground} fixed={groundOf(c)} parts={partsOf(c, onChange)} credits={c.credits} rule={ruleOf(c)} onChange={(ground) => onChange({ ...c, you: { ...c.you, ground } })} />}
            {tab === 'historia' && <ClubHistory c={c} onChange={onChange} />}
        </Pane>
        {team && enRama && <Escala><Ficha sport={sport} seed={c.open?.seed ?? 0} q={enRama} squad={delEquipo} id={team} pid={pid} onClose={() => setTeam(null)} /></Escala>}
        {team && !enRama && <ClubSheet key={`${team}-${pid}`} c={c} id={team} pid={pid} around={around} onChange={onChange} onClose={() => setTeam(null)} />}
        {setup && <Settings c={c} taller={taller} onChange={onChange} onLiga={() => { setSetup(false); setParteEd('formato'); setTab('editar'); }} onClose={() => setSetup(false)} />}
        {turn === 'inicio' ? <SeasonStart c={c} onClose={seen} /> : !c.closed && c.dt?.aviso ? <Aviso c={c} pos={lugarHoy} onChange={onChange} /> : !c.closed && !!c.tell?.length && <ChampionNote c={c} onClose={() => onChange(heard(c))} />}
    </section>;
}
/** Las estadísticas de la liga y de cada copa que se está jugando. */
function ClubScorers({ c, onPlayer }: { c: Career; onPlayer: (team: string, id: string) => void }) {
    const [asked, setAsked] = useState('liga'), l = useMemo(() => {
        const comun = (q: Career['local']): Result[] => (q ? [...(q.grp?.results ?? []), ...q.ko.flat()] : []), of: Record<string, Result[]> = { conti: c.conti ? [...c.conti.results, ...c.conti.ko.flat()] : [], ...Object.fromEntries(TURNOS.map((k) => [k, comun(c[k])])), copa: c.cup.ko?.flat() ?? c.cup.results };
        // Los playoffs son parte de la liga. Lo que se separa es el Apertura del Clausura, no la fase regular de la final.
        const fases = aperturaDe(c) ? (['Apertura', 'Clausura'] as const).map((q) => ({ id: q as string, label: NOMBRE_CUAL[q], games: partidosLiga(c, q) })) : [];
        return [{ id: 'liga', label: leagueName(c), games: partidosLiga(c) }, ...fases, ...cupsOf(c).filter((q) => !c.real || q.id !== 'copa').map((q) => ({ id: q.id, label: q.title, games: of[q.id] ?? [] })).filter((q) => q.games.length)];
    }, [c]), at = l.find((q) => q.id === asked) ?? l[0];
    return <Scorers key={at.id} sport={c.sport} female={c.gender === 'f'} results={at.games} squad={(id) => teamFor(c, id)} seed={c.open?.seed ?? 0} name={(id) => clubOf(c, id).name} kit={(id) => clubOf(c, id).kit} mine={[ME]} orden={at.id === 'liga' ? standings(c).map((r) => r.id) : at.id === 'Apertura' || at.id === 'Clausura' ? torneoRows(c, at.id).map((r) => r.id) : undefined} onPlayer={onPlayer}>{l.length > 1 && <Stepper label="Torneo" value={at.id} onChange={setAsked} options={l.map(({ id, label }) => ({ id, label }))} />}</Scorers>;
}

/* ---------- alta ---------- */
const semilla = () => Math.floor(Math.random() * 2 ** 31);
export function NewClub({ otro, sport, taller, franchise, onCreate, onBack }: { /** El que ya está en la otra rama: el nuevo es de la que falta. */ otro?: Career | null; taller: Taller; /** El torneo al que entra una franquicia nueva, en el Modo carrera. */ franchise?: string; sport: Sport; onCreate: (c: Career) => void; onBack: () => void }) {
    const [gender, setGender] = useState<Gender>(otro ? otroGenero(otro.gender) : sport === 'hockey' ? 'f' : 'm');
    const [parte, setParte] = useState<'club' | 'ropa'>('club');
    const [name, setName] = useState((tourOf(franchise)?.names ?? NAMES)[0]), [short, setShort] = useState(''), [importing, setImporting] = useState(false), [land, setLand] = useState(tourOf(franchise)?.lands[0].id ?? 'ARG'), [crest, setCrest] = useState(false);
    // Dónde juega el club: cada región tiene su liga. Si esa rama no la tiene, vuelve a la Argentina.
    const [asked, setAsked] = useState<Region>('ar'), regions = franchise ? [] : regionsFor(sport, gender), region = regions.some((q) => q.id === asked) ? asked : 'ar';
    const [tour, setTour] = useState(franchise ?? 'sra'), [zonaF, setZonaF] = useState(''), [step, setStep] = useState<'club' | 'plan' | 'plantel'>('club'), [plan, setPlan] = useState<Setup | null>(null), own = franchise ? tourOf(tour)! : null, names = own?.names ?? NAMES;
    // Al cambiar de torneo, el nombre y el país sugeridos acompañan si no los tocaste.
    const move = (id: string) => { const to = tourOf(id)!; setZonaF(''); if (names.includes(name)) setName(to.names[0]); if (land === own!.lands[0].id || !to.lands.some((q) => q.id === land)) setLand(to.lands[0].id); setTour(id); };
    const [kit, setKit] = useState<Kit>(franchise ? { a: '#0f4c5c', b: '#f2a541', shorts: '#0b2f3a', pattern: 'banda' } : { a: '#14203a', b: '#ffd23f', shorts: '#14203a', pattern: 'aros' });
    const tag = (short || name.replace(/[^\p{L}]/gu, '').slice(0, 3)).toUpperCase();
    // El escudo lleva la sigla del club.
    const ropa = useCamisetas(kit, setKit);
    const full: Kit = { ...kit, badge: { ...(kit.badge ?? suggest(name.trim(), kit)), text: tag } };
    // El clásico es de la misma rama: si la cambiás, hay que elegirlo de nuevo.
    const [contra, setContra] = useState<string>(), [vs, setVs] = useState(false), clasico = elegido(sport, { id: ME, gender, clasico: contra });
    const miss = !name.trim() ? 'Ponele un nombre al club' : tag.length < 2 ? 'La sigla lleva al menos dos letras' : null;
    // El plantel se elige por región solo en el Super Rugby Américas. En cualquier otro lado son jugadores inventados.
    // La división de Desarrollo es de Mi Club: se elige al fundarlo y también se puede sumar después. Donde hay grupos regionales no se ofrece: todos entran en la División 6.
    const shape = franchise ? undefined : shapeOf(sport, gender, region), [zona, setZone] = useState('0');
    const [quiere, setDev] = useState<Dev | null>(null), dev = shape?.grupos ? null : quiere, [desa, setDesa] = useState(false), [otras, setOtras] = useState(false), [abajo, setAbajo] = useState(''), [lugar, setLugar] = useState(false), [team, setTeam] = useState<Club | null>(null), last = shape ? divisionName(shape.at.length - 1) : '';
    // Un torneo a medida puede tener varias divisiones: se arranca en la que se elija.
    const pisos = franchise ? systemOf('rugby', tour) : [], donde = pisos.some((q) => q.id === abajo) ? abajo : tour, zonas = franchise ? zonasDe(land) : [], region1 = zonas.some((z) => z.id === zonaF) ? zonaF : zonas[0]?.id;
    const picks = !!own?.picks, create = (elegidos?: Player[], setup = plan) => {
        const seed = semilla(); void protect();
        // Donde no se elige de a uno, el plantel sale igual de los clubes de la región.
        const squad = elegidos ?? (franchise && region1 ? plantelDe({ seed: String(seed), zona: region1, torneo: deQueTorneo(tour), ocupados: rivalsIn(tour, setup?.past) }) : undefined);
        onCreate(newCareer({ sport, gender, seed, club: { id: ME, name: name.trim(), short: tag, kit: full, level: 50, gender, group: 'propio', ...(clasico ? { clasico: clasico.id } : {}), ...(squad ? { squad } : {}) }, ...(franchise ? { league: donde, land, ...setup } : { region, ...(shape?.grupos ? { zona: Number(zona) } : {}), ...(dev ? { dev: { here: dev.here, clubs: devClubs({ sport, gender, region: region === 'ar' ? undefined : region, divs: [] }, taller.teams).map((q) => q.id).filter((id) => dev.clubs.includes(id)) } } : {}) }) }));
    };
    // Una franquicia se arma en tres pasos: el club, cómo se juega y el plantel.
    if (step === 'plan') return <StartPlan sport={sport} gender={gender} league={donde} club={{ id: ME, name: name.trim(), kit: full }} extra go={picks ? 'Seguir: el plantel' : 'Empezar la temporada'} onStart={(q) => { if (picks) pasar(() => { setPlan(q); setStep('plantel'); }); else create(undefined, q); }} onBack={() => pasar(() => setStep('club'), true)} />;
    if (step === 'plantel') return <PickSquad name={name.trim()} kit={full} zone={region1!} rivals={rivalsIn(tour, plan?.past)} go="Empezar la temporada" onDone={create} onBack={() => pasar(() => setStep('plan'), true)} />;
    if (otras) return <TorneoFranquicias torneo={deQueTorneo(tour)} de={pisos[0]?.fran && !enJuego('rugby', tour, taller) ? tour : undefined} taller={taller} onDone={(id) => pasar(() => { setTour(id); setAbajo(''); setOtras(false); })} onBack={() => pasar(() => setOtras(false), true)} />;
    if (team) return <NewTeam sport={sport} club={team} taller={taller} onDone={(id) => pasar(() => { if (id && dev) setDev({ ...dev, clubs: [...dev.clubs, id] }); setTeam(null); }, true)} />;
    const rama = franchise ? <><Stepper label="Torneo" value={tour} onChange={move} options={torneos()} />{pisos.length > 1 && <Stepper label="División" value={donde} onChange={setAbajo} options={pisos.map((q) => ({ id: q.id, label: q.name.split(', ')[1] ?? q.name }))} />}<LugarBtn land={land} zona={region1!} lands={own!.lands} onOpen={() => setLugar(true)} /><button type="button" className={s.alt} onClick={() => pasar(() => setOtras(true))}>{pisos[0]?.fran ? 'Franquicias y divisiones' : 'Más franquicias y divisiones'}</button></> : <>{!otro && <Stepper label="Rama" value={gender} onChange={(v) => setGender(v as Gender)} options={[{ id: 'f', label: 'Femenino' }, { id: 'm', label: 'Masculino' }]} />}{regions.length > 1 && <Stepper label="Región" value={region} onChange={(v) => setAsked(v as Region)} options={regions.map((q) => ({ id: q.id, label: q.label }))} />}{shape?.grupos && <Stepper label="Grupo" value={zona} onChange={setZone} options={GRUPOS.map((q, i) => ({ id: String(i), label: q.label }))} />}{!shape?.grupos && <button type="button" className={s.alt} onClick={() => setDesa(true)}>División de Desarrollo: {dev ? 'sí' : 'no'}</button>}</>;
    const go = <button type="button" className={s.go} disabled={!!miss} onClick={() => (franchise ? pasar(() => setStep('plan')) : create())}>{miss ?? (franchise ? 'Seguir: cómo se juega' : 'Empezar la temporada')}</button>, bring = <button type="button" className={s.alt} onClick={() => setImporting(true)}>Traer una copia</button>;
    const sheet = importing && <Sheet title="Traer un club guardado" onClose={() => setImporting(false)}><ClubBackup sport={sport} career={null} onImport={onCreate} /></Sheet>;
    return <section className={k.match}>
        <header><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>{franchise ? 'Tu franquicia' : otro ? (gender === 'f' ? 'Mi Club femenino' : 'Mi Club masculino') : 'Mi Club'}</h2><div className={k.partes} role="group" aria-label="Qué editar">{([['club', 'El club'], ['ropa', 'La camiseta']] as const).map(([id, t]) => <button key={id} type="button" aria-pressed={parte === id} onClick={() => setParte(id)}>{t}</button>)}</div><div className={k.end}>{!franchise && bring}</div></header>
        <div className={k.found} data-parte={parte} data-fran={franchise || undefined}><span><Shield big name={name} kit={full} size={190} /><ShirtTurn sport={sport} kit={{ ...ropa.shown, badge: full.badge }} female={gender === 'f'} name={name.trim() || 'Club'} size={120} /></span><div><div className={k.parte}>
            <label>Nombre<input value={name} maxLength={28} onChange={(e) => setName(e.target.value)} /></label>
            <button type="button" className={s.alt} onClick={() => setName(names[(names.indexOf(name) + 1) % names.length])}>Otro nombre</button>
            <label>Sigla<input value={short} maxLength={4} placeholder={tag || 'ABC'} onChange={(e) => setShort(e.target.value.replace(/[^\p{L}\d]/gu, ''))} /></label>
            {rama}
            <ClasicoBtn club={clasico} onOpen={() => setVs(true)} />
            </div><div className={k.parte}>
            {ropa.pick}
            <Stepper label="Diseño" value={dibujo(ropa.shown)} onChange={(v) => ropa.put(conDibujo(ropa.shown, v as Pattern))} options={PATTERNS} />
            <button type="button" className={m.crestBtn} onClick={() => setCrest(true)}><Shield name={name} kit={full} size={40} />Cambiar escudo</button>
            <KitColors kit={ropa.shown} onChange={ropa.put} />{ropa.extra}
        </div></div></div>
        <div className={k.play}>{go}</div>{sheet}{lugar && <LugarSheet lands={own!.lands} casa={own!.casa} onPick={(l, z) => { setLand(l); setZonaF(z); setLugar(false); }} onClose={() => setLugar(false)} />}{vs && <ClasicoSheet sport={sport} gender={gender} own={taller.teams} value={clasico?.id} among={franchise ? leagueById(sport, tour)?.clubs : undefined} onPick={(id) => { setContra(id); setVs(false); }} onClose={() => setVs(false)} />}{desa && <Sheet wide title="División de Desarrollo" onClose={() => setDesa(false)}><DevStart sport={sport} gender={gender} region={region} last={last} taller={taller} value={dev} onChange={setDev} onNew={() => pasar(() => setTeam(newTeam(sport, gender, region, taller)))} /></Sheet>}{crest && <Sheet wide title="Escudo" onClose={() => setCrest(false)}><BadgeEditor name={name} kit={full} onChange={setKit} /></Sheet>}
    </section>;
}

/* ---------- inicio ---------- */
/** Jugar, dirigir y simular en un renglón: el primero es el más ancho. */
const TRES = { gridTemplateColumns: 'minmax(0, 5fr) minmax(0, 4fr) minmax(0, 4fr)' };
/** Los accesos de texto de la fecha. */
const enlace = { minHeight: 44, margin: '-12px 0', padding: '0 0 0 12px', flex: 'none', fontSize: 15, fontWeight: 700, background: 'none', border: 0, textDecoration: 'underline', textUnderlineOffset: 3 } as const;
function Home({ onSiete, hoy, onAparte, onDraft, extras, onTeam, c, said, onSay, onSim, onChange, onPlay, onTab }: { /** Jugar el partido de seven que va antes de la fecha. */ onSiete: () => void; hoy: string; /** Lo que se juega aparte de la temporada. */ onAparte: (q: Aparte) => void; /** Falta elegir en el draft. */ onDraft?: () => void; /** Lo que se puede jugar con la temporada cerrada. */ extras: Extra[]; /** Lo último que pasó, en una línea. */ said: string | null; onSay: (t: string | null) => void; onSim: () => void; onTab: (t: Tab) => void; onTeam: (id: string) => void; c: Career; onChange: (c: Career) => void; onPlay: (como: 'juega' | 'dirige') => void }) {
    // Con Apertura y Clausura, la tabla que importa es la del torneo que se juega.
    const n = nextMatch(c), rows = torneoRows(c, torneoVer(c)), name = (id: string) => clubOf(c, id).name;
    const pica = n && !c.closed ? cuenta(c, n.rival) : null, sabe = n && !c.closed ? estudio(c, n.rival) : null;
    const S = once(c), count = (q: Career) => q.squad.slice(0, S).filter((p) => p.energy < 60).length, tired = count(c), out = c.squad.slice(0, S).find((p) => p.inj), hurt = !!out;
    const f = c.gender === 'f', who = `${out?.sel ? 'convocad' : out?.ban ? 'suspendid' : 'lesionad'}${f ? 'a' : 'o'}`;
    // Si el banco lo resuelve, se arregla desde acá con un toque.
    const best = tired || hurt ? autoLineup(c) : c, fixes = hurt ? !best.squad.slice(0, S).some((p) => p.inj) : count(best) < tired;
    // Un segundo toque apurado no juega otra fecha.
    const last = useRef(0), sim = (e: MouseEvent) => { if (e.timeStamp - last.current < 700) return; last.current = e.timeStamp; onSim(); };
    const [sure, setSure] = useState(false), due = c.closed ? expiring(c).length : 0;
    const [open, setOpen] = useState<'ask' | 'bid' | 'sponsor' | 'bye' | 'par' | 'todo' | 'dia' | 'jefa' | 'llaman' | 'joker' | null>(null), close = () => setOpen(null);
    const rest = c.cal[c.day]?.k, champ = !!closedYear(c)?.liga.won;
    const ask = c.closed ? undefined : DILEMMAS.find((q) => q.id === c.ask?.id), wants = c.closed ? undefined : c.squad.find((p) => p.id === c.bid?.pid);
    /** La foto es de la cancha donde se juega: la tuya, o la prestada, de local y la del rival de visitante. */
    const foto = useMemo(() => { const q = nextMatch(c); return q ? fondo(c.sport, teamFor(c, q.h).stadium) : undefined; }, [c]);
    const conf = conferences(c), ours = conf && conf.mode !== 'general' ? conf.of.find((z) => z.includes(ME)) : undefined, mini = ours ? rows.filter((r) => ours.includes(r.id)) : rows, at = mini.findIndex((r) => r.id === ME), from = Math.max(0, Math.min(at - 2, mini.length - 5)), cerca = Math.max(0, Math.min(at - 1, mini.length - 3));
    const step = c.closed || seatsShort(c) > 0 ? null : nextStep(c);
    const semana = rivalLabel(c, weekOf(hoy)), figura = figuraLabel(c);
    const mail = mails(c), dia = avisoDia(c);
    const llaman = ofertasDe(c).length, fuera = !!c.dt?.fuera;
    const siete = haySiete(c) ? sieteHoy(c) : null;
    const rotos = sinJoker(c), joker = rotos.length > 0 && deAbajo(c).some((l) => l.length) ? rotos : [], pase = ventana(c), recien = !pase.abierta && hayVentanas(c) && ventana({ ...c, day: c.day - 1 }).abierta;
    const todo: { id: 'joker' | 'mercado' | 'siete' | 'jefa' | 'llaman' | 'mail' | 'sumar' | 'dia' | 'ask' | 'bid' | 'sponsor' | 'bye' | 'par' | 'estadio' | 'club' | Exclude<Aparte, 'totw'>; label: string; sub: string; /** Para saber, no para resolver. */ soft?: boolean; /** Va de a dos por línea, al final: se puede jugar siempre y no apura. */ half?: boolean }[] = [
        ...(joker.length ? [{ id: 'joker' as const, label: joker.length === 1 ? `${nameOf(joker[0])} no juega por ${joker[0].inj} ${joker[0].inj === 1 ? 'fecha' : 'fechas'}` : `Hay ${joker.length} lesiones largas`, sub: 'Podés traer un joker médico' }] : []),
        ...(hayVentanas(c) && !c.closed && (pase.abierta || recien) ? [{ id: 'mercado' as const, label: pase.abierta ? 'Mercado de pases abierto' : 'Cerró el mercado de pases', sub: pase.abierta ? (pase.faltan === 1 ? 'Cierra después de esta fecha' : `Cierra en ${pase.faltan} fechas`) : pase.faltan ? `Vuelve a abrir en ${pase.faltan} fechas` : 'Vuelve a abrir al terminar la temporada', soft: pase.abierta && pase.faltan !== 1 && ventana({ ...c, day: c.day - 1 }).abierta }] : []),
        ...(anioReady(c, hoy) ? [{ id: 'anio' as const, label: 'Abrí tu regalo de Año Nuevo', sub: 'Elegí a uno de tu club: sale con carta de oro. Hasta el 10 de enero' }] : []),
        ...(giftReady(c, hoy) ? [{ id: 'regalo' as const, label: 'Abrí tu regalo de Navidad', sub: 'Un jugador de 85 para tu club. Hasta el 7 de enero' }] : []),
        ...(c.sport === 'rugby' && c.gender === 'm' && equiposEnPie(hoy) ? [{ id: 'tots' as const, label: 'Salieron los equipos de la temporada', sub: 'Mirá los ocho y votá al mejor jugador', soft: totsVisto() === 'visto', half: totsVisto() === 'visto' }] : []),
        ...(canEven(c) ? [{ id: 'par' as const, label: 'Todas las regiones a la par', sub: 'Podés pasar tu club hasta que juegues la primera fecha' }] : []),
        ...(llaman && !fuera ? [{ id: 'llaman' as const, label: llaman === 1 ? 'Un club te quiere' : `${llaman} clubes te quieren`, sub: 'Mirá las ofertas antes de empezar otro año' }] : []),
        ...(c.real && !c.dt ? [{ id: 'jefa' as const, label: 'La jefatura quiere conocerte', sub: 'Decile tu nombre y elegí cuánto te exige' }] : []),
        ...(mail.length ? [{ id: 'mail' as const, label: mail.length > 1 ? `Te llegaron ${mail.length} mails` : `Mail de ${name(mail[0].q.club)}`, sub: mail.length > 1 ? 'Contestaron por los que estás ojeando' : mail[0].q.ask ? `Piden ${mail[0].q.ask} créditos por ${nameOf(mail[0].p)}` : `Contestaron por ${nameOf(mail[0].p)}` }] : []),
        ...(ask ? [{ id: 'ask' as const, label: ask.by ? `${VOICE[ask.by]}: ${ask.title}` : ask.title, sub: 'Si jugás sin decidir, la oportunidad pasa' }] : []),
        ...(c.am && !c.closed && c.market.some((p) => !sumarBlock(c, p.id)) ? [{ id: 'sumar' as const, label: 'Se acercaron tres al club', sub: 'Podés sumar a uno' }] : []),
        ...(dia ? [{ id: 'dia' as const, ...dia }] : []),
        ...(wants && c.bid ? [{ id: 'bid' as const, label: `${name(c.bid.club)} quiere a ${nameOf(wants)}`, sub: `Ofrece ${c.bid.pay} créditos` }] : []),
        ...(c.byes.length ? [{ id: 'bye' as const, label: c.byes.length === 1 ? `Se retira ${c.byes[0].name}` : `Se retiran ${c.byes.length} jugadores`, sub: 'La despedida' }] : []),
        ...(!c.closed && c.offers.length > 0 ? [{ id: 'sponsor' as const, label: 'Elegí patrocinador', sub: `Hay ${c.offers.length} ofertas. Esperan ${SPONSOR_DAYS} fechas` }] : []),
        ...(!c.closed && seatsShort(c) > 0 ? [{ id: 'estadio' as const, label: lentOut(c) ? 'Jugás en una cancha prestada' : 'El estadio queda chico', sub: `Tu división pide lugar para ${people(seatsAsked(c))} y entran ${people(seatsOf(c))}` }] : []),
        ...(step ? [{ id: step.at, label: `Próximo paso: ${step.label}`, sub: step.short ? `Te faltan ${step.short} créditos` : `Ya te alcanza: cuesta ${step.cost} créditos`, soft: step.short > 0 }] : []),
        ...(siete ? [{ id: 'siete' as const, label: `Antes, tu seven juega con ${name(siete.rival)}`, sub: 'Si no lo jugás, se simula', soft: true, half: true }] : []),
        ...(semana ? [{ id: 'rival' as const, label: semana.title, sub: semana.sub, soft: semana.soft, half: true }] : []),
        ...(figura ? [{ id: 'figura' as const, label: figura.title, sub: figura.sub, soft: !figura.hot, half: true }] : []),
    ];
    /** En Inicio va una sola cosa: la más urgente. El resto espera en una ventana. */
    const primero = todo.find((q) => !q.soft && !q.half), abrir = (id: (typeof todo)[number]['id']) => { setOpen(null); if (id === 'siete') onSiete(); else if (id === 'mail') onTab('ojeados'); else if (id === 'sumar' || id === 'mercado') onTab(id); else if (id === 'estadio' || id === 'club') onTab(id); else if (id === 'regalo' || id === 'anio' || id === 'rival' || id === 'figura' || id === 'tots') onAparte(id); else setOpen(id); };
    return <div className={k.start}>
        <div data-next>
            {c.closed ? <article className={k.over}>
                <h3>Temporada {c.closed.n} terminada</h3>
                <p className={champ ? k.champ : undefined}>{champ && <Trophy kit={c.you.kit} size={64} />}<strong>{champ ? (c.gender === 'f' ? 'Campeonas' : 'Campeones') : `${c.closed.pos}º`}</strong>{divisionName(c.closed.div, c)}. {moveText(c)}</p>
                <p>{c.closed.conti && `${contiName(c)}: ${c.closed.conti.toLowerCase()}. `}{!c.real ? `${cupName(c)}: ${c.closed.cup.toLowerCase()}.${c.closed.local ? ` ${localName(c, c.closed.div)}: ${c.closed.local.toLowerCase()}.` : ''}${c.closed.asc && c.closed.asc !== 'No jugó' ? ` Playoff por el ascenso: ${c.closed.asc.toLowerCase()}.` : ''}${c.closed.sube ? ` ${REPECHAJE}: ${c.closed.sube.toLowerCase()}.` : ''}` : c.closed.cup !== 'No jugó' && `Por el título: ${c.closed.cup.toLowerCase()}.`}{c.real && c.closed.local && ` ${c.closed.copaN ?? localName(c, c.closed.div)}: ${c.closed.local.toLowerCase()}.`}{[...(c.closed.inter ? [c.closed.inter] : []), ...(c.closed.mas ?? [])].map(([t, out]) => ` ${t}: ${out.toLowerCase()}.`).join('')}{c.closed.cups?.map((t) => ` ${t}: campeón.`).join('')}{c.closed.champs && ` ${c.closed.extra ?? WORLD_CUP}: ${c.closed.champs.toLowerCase()}.`}{c.closed.top && ` ${c.closed.top.name} fue quien más anotó, con ${c.closed.top.g}.`}{c.closed.star && ` La figura del año: ${c.closed.star}.`}</p>
                {c.dt && <p>{veredicto(c)}</p>}
                {onDraft && <button type="button" className={s.go} onClick={onDraft}>Ir al draft</button>}
                {extras.filter((q) => q.main).map((q) => <button key={q.label} type="button" className={onDraft ? s.alt : s.go} onClick={q.onOpen}>{q.label}</button>)}
                {fuera ? <button type="button" className={s.go} onClick={() => setOpen('llaman')}>Ver quién te llama</button> : <button type="button" className={onDraft || extras.some((q) => q.main) ? s.alt : s.go} onClick={() => { if (due > 0) setSure(true); else { onSay(null); onChange(pasarDeAnio(sealMios(sealNational(c)))); } }}>Empezar la temporada {c.season + 1}{onDraft && ' sin elegir'}</button>}
                {extras.filter((q) => !q.main).map((q) => <button key={q.label} type="button" className={s.alt} onClick={q.onOpen}>{q.label}</button>)}
                <button type="button" className={s.alt} onClick={() => onChange(reopenTurn(c))}>Ver el resumen del año</button>
            </article> : n ? <article className={`${k.big} ${k.foto}`} style={foto}>
                <h3 style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>{n.label}{siete && <button type="button" style={{ ...enlace, marginLeft: 'auto' }} onClick={onSiete}>Jugar el seven</button>}<button type="button" style={enlace} onClick={() => onTab('calendario')}>Calendario</button></h3>
                {n.knockout || derbyOf(c) === n.rival ? <Afiche sport={c.sport} female={f} teams={[teamFor(c, n.h), teamFor(c, n.a)]} pie={(t) => <TeamName onClick={() => onTeam(t.id)}>{name(t.id)} · {shownIn(c)(levelOf(c, t.id))}</TeamName>} /> : <div className={k.fixture}>{[n.h, n.a].map((id, i) => <Fragment key={id}>{i === 1 && <b aria-hidden="true">vs</b>}<div data-tap onClick={() => onTeam(id)}><BigCrest id={id} name={clubOf(c, id).name} kit={clubOf(c, id).kit} /><em><TeamName onClick={() => onTeam(id)}>{name(id)} · {shownIn(c)(levelOf(c, id))}</TeamName></em></div></Fragment>)}</div>}
                {(pica || sabe) && <p className={k.pica}>{pica ? cuentaTexto(pica, name(n.rival)) : ESTUDIO[sabe!]}</p>}
                <div className={k.acts} data-both={!hurt || undefined} style={hurt ? undefined : TRES}><button type="button" className={s.go} disabled={hurt && !fixes} onClick={() => { if (hurt) onChange(best); else onPlay('juega'); }}>{!hurt ? 'Jugar' : fixes ? `Reemplazar ${f ? 'a la' : 'al'} ${who}` : `Hay ${f ? 'una' : 'un'} titular ${who}`}</button>{!hurt && <button type="button" className={s.alt} onClick={() => onPlay('dirige')}>Dirigir</button>}<button type="button" className={s.alt} disabled={hurt} onClick={sim}>Simular</button></div>
            </article> : <article className={s.next} data-top>
                <h3>{rest === 'liga' ? 'Fecha libre' : rest === 'ascenso' ? (c.real ? 'Play-out' : porMundial(c) ? REPECHAJE : 'Playoff por el ascenso') : rest === 'campeones' ? extraName(c) : esTurno(rest) ? sharedName(c, rest) : c.real ? 'Playoffs' : cupName(c)}</h3><p className={s.lead}>{rest === 'liga' ? 'Esta fecha no jugás.' : rest === 'ascenso' && c.asc?.byes.includes(ME) ? 'Tu club pasó directo a la ronda siguiente.' : rest === 'ascenso' && c.real ? 'Tu club no lo juega.' : rest === 'ascenso' && c.asc?.out === 'No jugó' ? 'Tu club no entró al playoff.' : c.cup.byes?.includes(ME) && rest === 'copa' ? 'Terminaste entre los dos primeros: esperás en la semifinal.' : esTurno(rest) && c[rest]?.grp && !c[rest]?.ko.length && !c[rest]?.out ? 'Esta fecha no jugás.' : esTurno(rest) && !c[rest]?.out && c[rest]?.byes.includes(ME) ? 'Tu club pasó directo a la ronda siguiente.' : c.real && rest === 'copa' ? 'Tu club no juega por el título.' : 'Tu club ya quedó afuera.'} El plantel descansa.</p>
                <button type="button" className={s.go} onClick={() => { onSay(null); onChange(advance(c, null)); }}>Avanzar la fecha</button>
            </article>}
        </div>
        <div>
            {said && <p className={k.said} role="status">{said}</p>}
            {!fuera && vencen(c).length > 0 && <article className={k.due}><p><strong>{vencen(c).length === 1 ? 'Termina un préstamo' : `Terminan ${vencen(c).length} préstamos`}.</strong> Si empezás así, vuelven a su club.</p><button type="button" className={s.alt} onClick={() => onTab('prestamos')}>Comprar o devolver</button></article>}
            {c.closed && !fuera && due > 0 && <article className={k.due}><p><strong>{due === 1 ? 'Hay un jugador sin contrato' : `Hay ${due} jugadores sin contrato`}.</strong> Si empezás así, se {due === 1 ? 'va' : 'van'} gratis.</p><RenewAll c={c} onChange={onChange} /><button type="button" className={s.alt} onClick={() => onTab('contratos')}>Elegir uno por uno</button></article>}
            {todo.length > 0 && <ul className={k.todo} aria-label="Para resolver">{primero && <li><Pendiente q={primero} onClick={() => abrir(primero.id)} /></li>}{todo.length > (primero ? 1 : 0) && <li><button type="button" data-soft onClick={() => setOpen('todo')}><strong>{primero ? `Ver ${todo.length - 1} más` : `Novedades del club: ${todo.length}`}</strong><Arrow /></button></li>}</ul>}
            <button type="button" className={k.mini} onClick={() => onTab('liga')}><strong>{torneoVer(c) ?? leagueName(c)}<em>Ver todo</em></strong>
                {mini.slice(from, from + 5).map((r, i) => <span key={r.id} data-me={r.id === ME || undefined} data-lejos={(todo.length > 1 && (from + i < cerca || from + i > cerca + 2)) || undefined}><u>{from + i + 1}</u><Shield name={clubOf(c, r.id).name} kit={clubOf(c, r.id).kit} size={22} />{name(r.id)}<b>{r.pts}</b></span>)}</button>
        </div>
        {open === 'par' && <Confirm title="Todas las regiones a la par" text="La Primera de cualquier región pasa a valer lo mismo que la de Europa. Ningún jugador tuyo baja y conservás créditos y sobres. Los sobres tienen otro precio. Antes se guarda una copia de tu club como está hoy." yes="Pasar mi club" no="Seguir como estoy" onClose={close} onYes={() => { if (keepOld(c.sport, packCareer(c))) { const q = toEven(c); onSay(q.news[0]); onChange(q); } else onSay('No hay lugar en este dispositivo para guardar la copia. Tu club sigue como estaba.'); close(); }} />}
        {open === 'todo' && <Sheet title="Novedades del club" onClose={close}><ul className={k.todo}>{todo.filter((q) => q !== primero).map((q) => <li key={q.id}><Pendiente q={q} onClick={() => abrir(q.id)} /></li>)}</ul></Sheet>}
        {open === 'dia' && <Sheet title="La última fecha" onClose={close}><Jornada c={c} onChange={(q, t) => { onSay(t); onChange(q); close(); }} onTeam={() => { close(); onTab('plantel'); }} /></Sheet>}
        {open === 'joker' && <Joker c={c} onChange={(q) => { onSay(q.news[0]); onChange(q); }} onClose={close} />}
        {open === 'jefa' && <Presentacion c={c} onChange={onChange} onClose={close} />}
        {open === 'llaman' && <Ofertas c={c} onChange={(q) => { onSay(null); onChange(q); }} onClose={close} />}
        {open === 'ask' && <Sheet title="Para decidir" onClose={close}><Dilemma c={c} onChange={(q) => { onSay(q.news[0]); onChange(q); close(); }} /></Sheet>}
        {open === 'bid' && <Sheet title="Una oferta" onClose={close}><BidCard c={c} onMesa={onChange} onChange={(q) => { onChange(q); close(); }} /></Sheet>}
        {open === 'sponsor' && <Sheet title="Elegí patrocinador" onClose={close}><ul className={k.offers}>{c.offers.map((o, i) => <li key={o.name}><div><strong>{o.name}</strong><small>{sponsorText(o)}</small></div><button type="button" className={s.alt} aria-label={`Firmar con ${o.name}`} onClick={() => { onChange(sign(c, i)); close(); }}>Firmar</button></li>)}</ul></Sheet>}
        {open === 'bye' && <Sheet title="La despedida" onClose={close}><Farewell c={c} onChange={(q) => { onChange(q); close(); }} /></Sheet>}
        {sure && <Confirm danger title={`Se ${due === 1 ? 'va un jugador' : `van ${due} jugadores`}`} text="No renovaron el contrato. Si empezás la temporada, los perdés gratis." yes={`Dejar ir a ${due} y empezar`} no="Volver a renovar" onClose={() => setSure(false)} onYes={() => { setSure(false); onSay(null); onChange(pasarDeAnio(sealMios(sealNational(c)))); }} />}
    </div>;
}

const Pendiente = ({ q, onClick }: { q: { label: string; sub: string; soft?: boolean }; onClick: () => void }) => <button type="button" data-soft={q.soft || undefined} onClick={onClick}><strong>{q.label}<small>{q.sub}</small></strong><Arrow /></button>;
/** Un club por dentro, con el puesto que ocupa en su torneo. */
function ClubSheet({ c, id, pid, around, onChange, onClose }: { pid?: string; onChange: (c: Career) => void; c: Career; id: string; around: Around[]; onClose: () => void }) {
    const own = torneoRows(c, torneoVer(c)), t = own.some((r) => r.id === id) ? null : around.find((q) => q.ids.includes(id)), rows = t ? (t as Copa).tables?.find((l) => l.some((r) => r.id === id)) ?? t.rows : own, i = rows.findIndex((r) => r.id === id), h = id === ME ? undefined : c.h2h[id], [where, ...zone] = (t ? t.name : leagueName(c)).split(' · '), away = id === ME ? [] : lent(c, id);
    // Lo que lleva cada uno en su torneo: solo los partidos de su equipo.
    const club = teamFor(c, id), games = [...(t ? [...t.results, ...t.ko.flat()] : c.results)].filter((r) => r.h === id || r.a === id), seed = c.open?.seed ?? 0, squad = (q: string) => (q === id ? club : teamFor(c, q)), marks = scorers(c.sport, games, squad, seed).filter((q) => q.team === id), done = works(c.sport, games, squad, seed).filter((q) => q.team === id);
    const extra = (p: Player) => { const a = marks.find((q) => q.id === p.id), b = done.find((q) => q.id === p.id); return <>
        {games.length > 0 && <small>{t ? t.name : divisionName(c.div, c)}: {[...(c.sport === 'rugby' ? [`${a?.n ?? 0} tries`, `${a?.pts ?? 0} puntos`, `${b?.tackles ?? 0} tackles`] : [`${a?.n ?? 0} goles`, `${b?.tackles ?? 0} quites`]), `${b?.metros ?? 0} metros`].join(', ')}</small>}
        {id !== ME && conocido(c, id, p) && <Comparar c={c} p={p} />}
        {id !== ME && hasMarket(c) && <OjeoCard c={c} club={id} p={p} onChange={onChange} />}{id !== ME && vaPrestamo(c) && <PrestamoBtn c={c} club={id} p={p} onChange={onChange} />}</>; };
    return <TeamSheet velo={id === ME || !hayVelo(c) ? undefined : (p) => (conocido(c, id, p) ? null : valeDe(c, id, p, shownIn(c)))} pid={pid} extra={extra} inferiores={id !== ME && leagueOf(c).includes(id) ? <OtrasInferiores c={c} id={id} /> : undefined} historia={c.divs.some((d) => d.includes(id)) || c.vidas?.[id] ? <HistoriaClub c={c} id={id} team={club} /> : undefined} sport={c.sport} female={c.gender === 'f'} team={dayTeam(c, id)} level={levelOf(c, id)} row={rows[i]} place={i < 0 ? undefined : rows[i].pj ? [`${i + 1}.º de ${where}, con ${rows[i].pts} puntos`, ...zone].join(' · ') : [where, ...zone].join(' · ')} note={[away.length === 1 ? `Le falta ${away.length} por el Super Rugby Américas.` : away.length ? `Le faltan ${away.length} por el Super Rugby Américas.` : '', h ? `En el historial, tu club ganó ${h[0]}, empató ${h[1]} y perdió ${h[2]}.` : ''].filter(Boolean).join(' ')} onClose={onClose} />;
}
/* ---------- liga ---------- */
/** Con quién juega cada uno en la próxima fecha de la liga. */
const nextIn = (c: Career) => { const n = c.closed ? undefined : c.cal.slice(c.day).find((q) => q.k === 'liga')?.n, round = n === undefined ? undefined : rounds(c)[n]; return (id: string) => rivalIn(round, id); };
function League({ c, part, onTeam, onChange }: { onTeam: (id: string) => void; onChange: (c: Career) => void; c: Career; part: 'liga' | 'objetivos' | 'partidos' | 'torneo' }) {
    const near = PARTNER[c.region ?? 'ar'], rows = standings(c), name = (id: string) => clubOf(c, id).name, drop = dropZone(c, rows), pos = rows.findIndex((r) => r.id === ME) + 1;
    if ((part === 'liga' || part === 'torneo') && c.real) return <RealLeague c={c} part={part} onTeam={onTeam} />;
    // El año en que se suman las regionales, el club propio no baja: el lugar es del que sigue.
    const falls = c.div >= 0 && c.div < c.divs.length - 1 ? rows.map((r) => r.id).filter((id) => id !== ME || !spared(c)).slice(-2) : [], zonal = isReg(c, c.div) ? groupZones(c, c.div, rows.length) : null;
    if (part === 'liga') return <Table next={nextIn(c)} onTeam={onTeam} sport={c.sport} rows={rows} name={name} kit={(id) => clubOf(c, id).kit} mine={[ME]} zone={(r, i) => (zonal ? zonal[i] : c.mun && c.div < 0 ? zonasMundial(rows.length)[i] : porMundial(c) && !i ? { kind: 'playoff', label: near ? `Va por la ${LIGA_MUNDIAL} y juega la ${contiName(c)}` : `Va por la ${LIGA_MUNDIAL}` } : drop.includes(r.id) || falls.includes(r.id) ? { kind: 'baja', label: 'Descenso' } : c.div > 0 && i < 2 ? { kind: 'ascenso', label: `Ascenso a ${divisionName(c.div - 1)}` } : c.div === 0 && (near ? i < 8 : !i) ? { kind: 'copa', label: near ? contiName(c) : WORLD_CUP } : null)} />;
    if (part === 'torneo' && c.mun) return <Regional c={c} onTeam={onTeam} onChange={onChange} />;
    if (part === 'torneo' && c.reg !== undefined) return <Regional c={c} onTeam={onTeam} onChange={onChange} />;
    if (part === 'torneo') return <div className={k.wide}><p className={s.note}>{rounds(c).length} fechas. {c.div > 0 && `Los dos primeros suben a ${divisionName(c.div - 1)}. `}{c.div === 0 && (near ? `Los ocho primeros juegan la ${contiName(c)} al año siguiente, contra clubes de otros países. ` : `El campeón juega el ${WORLD_CUP} al año siguiente. `)}{c.div < 0 ? `Es internacional: cuatro clubes de ${homeName(c)} y seis de afuera. Vuelven a Primera los dos peores de ${homeName(c)}. Hoy son ${drop.map(name).join(' y ')}.` : c.div < c.divs.length - 1 && 'Bajan los dos últimos.'}</p></div>;
    if (part === 'objetivos') return <div className={s.cols}>
        {c.goals.length > 0 && <Jefatura c={c} pos={pos} />}
        {!c.closed && <WeekCard c={c} />}
    </div>;
    return <div className={s.cols}>
        <Fixture onTeam={onTeam} rounds={rounds(c)} results={c.results} now={c.cal.slice(c.day).find((q) => q.k === 'liga')?.n ?? rounds(c).length} mine={ME} name={(id) => clubOf(c, id).name} kit={(id) => clubOf(c, id).kit} />
        {c.news.length > 0 && <div><h3>De la última fecha</h3><ul className={s.news}>{c.news.map((q, i) => <li key={i}>{q}</li>)}</ul></div>}
    </div>;
}

/** Cómo se sube y se baja donde abajo se juega por grupos: el cuadro del ascenso, las reglas y la pirámide entera. */
function Regional({ c, onTeam, onChange }: { onTeam: (id: string) => void; onChange: (c: Career) => void; c: Career }) {
    const reg = c.reg ?? 99, b = useMemo(() => (isReg(c, c.div) ? titleBracket(c) : null), [c]), days = rounds(c).length, near = PARTNER[c.region ?? 'ar'];
    const how = (i: number) => (i === c.dev ? 'Los dos primeros suben.' : i === reg ? 'Diez grupos por región. Los primeros y los seis mejores segundos juegan el playoff: suben los dos finalistas. El último de cada grupo baja.' : i > reg ? ['Diez grupos por región. Los cuatro primeros de cada uno juegan un playoff: sube el campeón.', ...(c.dev === i + 1 ? ['De tu grupo bajan dos.'] : [])].join(' ') : i === 0 ? [near ? `Los ocho primeros juegan la ${contiName(c)} al año siguiente.` : `El campeón juega el ${WORLD_CUP} al año siguiente.`, ...(c.mun ? ['El campeón va por el ascenso contra los campeones de las otras regiones. Sube uno.'] : []), 'Bajan los dos últimos.'].join(' ') : i === reg - 1 ? 'Los dos primeros suben. Los dos últimos bajan al grupo de su región.' : i === c.divs.length - 1 ? 'Los dos primeros suben.' : 'Los dos primeros suben y los dos últimos bajan.');
    return <div className={k.wide}>
        {b && <div className={m.titleBox}>{!b.on && <p className={m.bracketNote}>{c.results.length ? 'Si la liga terminara hoy, se cruzarían así.' : 'El cuadro se arma con la tabla.'} Entran los {HOW_MANY[ascCut(c, c.div)] ?? ascCut(c, c.div)} mejores.</p>}<Bracket stages={b.stages} last={b.last} me={ME} name={(id) => clubOf(c, id).name} kit={(id) => clubOf(c, id).kit} onTeam={onTeam} /></div>}
        <p className={s.note}>{days} fechas.{spared(c) && ' Las categorías de abajo se sumaron con la temporada empezada: este año tu club no puede bajar.'}</p>
        <ol className={m.ladder} aria-label="Tu pirámide">{c.mun && <li data-me={c.div < 0 || undefined}><EmblemMark emblem={divisionEmblem(c, -1)} size={46} /><span><strong>{LIGA_MUNDIAL}</strong>{c.cont.length} clubes. Los cuatro primeros juegan el {WORLD_CUP} al año siguiente. Baja el último.</span></li>}{c.divs.map((d, i) => <li key={i} data-me={i === c.div || undefined}><EmblemMark emblem={divisionEmblem(c, i)} size={46} /><span><strong>{i === c.div ? leagueName(c) : divisionName(i, c)}</strong>{d.length} clubes. {how(i)}</span></li>)}</ol>
        {c.reg !== undefined && c.div >= 0 && !isReg(c, c.div) && c.div !== c.dev && <div className={s.stack}><h3>Si tu club baja</h3><Stepper label="Región" value={String(GRUPOS[c.zona ?? 0].zona)} onChange={(v) => onChange(setZona(c, firstGroup(Number(v))))} options={ZONAS.map((z, i) => ({ id: String(i), label: z.label }))} /><p className={s.note}>De la {divisionName(reg - 1, c)} se baja a un grupo de esa región.</p></div>}
    </div>;
}
/** Las dos tablas de una liga con Apertura y Clausura. */
function DosTablas({ c, onTeam, zone }: { c: Career; onTeam: (id: string) => void; zone: (i: number, anual: boolean) => Zone | null }) {
    const [visto, setVisto] = useState<Cual | null>(null), cual: Cual = visto ?? torneoVer(c)!, anual = cual === 'Anual', rows = cual === 'Anual' ? standings(c) : torneoRows(c, cual);
    return <div className={TABLAS}><CualTorneo tabla cual={cual} onChange={setVisto} /><ConfTable conf={conferences(c)} next={anual || cual === torneoHoy(c) ? nextIn(c) : undefined} onTeam={onTeam} sport={c.sport} rows={rows} name={(id) => clubOf(c, id).name} kit={(id) => clubOf(c, id).kit} mine={[ME]} zone={(_, i) => zone(i, anual)} /></div>;
}
/** El cuadro por el título. Con Apertura y Clausura se elige cuál: el que terminó queda como fue. */
function CuadroLiga({ c, premios, onTeam }: { c: Career; premios: string; onTeam: (id: string) => void }) {
    const [visto, setVisto] = useState<Cual | null>(null), hoy = torneoVer(c), cual = visto && visto !== 'Anual' ? visto : hoy, b = titleBracket(c, cual ?? undefined); if (!b) return null;
    const jugo = hoy ? cual !== 'Clausura' || !!c.ape ? torneoRows(c, cual ?? undefined).some((r) => r.pj) : false : c.results.length > 0;
    return <div className={m.titleBox}>{cual && <CualTorneo cual={cual} onChange={setVisto} />}{!b.on && <p className={m.bracketNote}>{jugo ? 'Si la liga terminara hoy, se cruzarían así.' : 'El cuadro se arma con la tabla.'} {whoEnters(c)}</p>}<Bracket key={cual ?? ''} stages={b.stages} last={b.last} me={ME} name={(id) => clubOf(c, id).name} kit={(id) => clubOf(c, id).kit} onTeam={onTeam} />{premios && <p className={s.note}>{premios}</p>}</div>;
}
/** La tabla del Modo carrera, con lo que se juega en cada punta y la pirámide entera. */
/** «Si terminara hoy», una sola vez por cada estado de la carrera. */
const vistos = new WeakMap<Career, Rumbo | null>();
function rumboHoy(c: Career) { let q = vistos.get(c); if (q === undefined) { q = mueveClubes(c) ? rumbo(c) : null; vistos.set(c, q); } return q; }
function RealLeague({ c, part, onTeam }: { onTeam: (id: string) => void; c: Career; part: 'liga' | 'torneo' }) {
    const r = c.real!, conf = conferences(c), rows = standings(c), { up, down } = moves(c), top = titleCut(c), mix = mixOf(c), byKo = upByKo(c), po = lados(c), sube = subeDe(c), siguen = siguenEn(c), directos = up - (po?.sube ?? 0), caen = down - (po?.baja ?? 0), baja = bajanHoy(c), to = r.tiers[c.div].up, many = below(r.tiers, c.div).length > 1, dos = aperturaDe(c);
    const mueve = rumboHoy(c), zone = (i: number) => { const z = antes(i); return mueve ? zonaCon(mueve, c.div, rows[i].id, z, !!r.destinos?.[rows[i].id]) : z; };
    const antes = (i: number) => (r.noa ? noaZones(r.noa, c.div, rows.length, cuposOf(c), r.path)[i] ?? null : baja?.includes(rows[i].id) ? { kind: 'baja' as const, label: 'Descenso' } : leagueZone({ sport: c.sport, league: r.tiers[c.div].id, n: rows.length, cut: mix?.n ?? (dos ? 0 : top), ...(mix ? { mix: true } : {}), up, down: baja ? 0 : down, to: up > 0 ? divisionName(to, c) : undefined, ...(po ? { po } : {}), ...(sube ? { sube } : {}), ...placesOf(c) }, i));
    if (part === 'liga' && dos) return <DosTablas c={c} onTeam={onTeam} zone={(i, anual) => (anual ? zone(i) : titleZone(top, i))} />;
    if (part === 'liga') return <ConfTable conf={conf} next={nextIn(c)} onTeam={onTeam} sport={c.sport} rows={rows} name={(id) => clubOf(c, id).name} kit={(id) => clubOf(c, id).kit} mine={[ME]} zone={(_, i) => zone(i)} />;
    const b = titleBracket(c), prizes = b && !mix && !byKo ? zone(0)?.label.split(' · ').slice(1) ?? [] : [];
    const cuadro = b && <CuadroLiga c={c} onTeam={onTeam} premios={prizes.length ? `Para el año que viene. ${prizes.map((q) => (q.includes(':') ? q : `Los ${HOW_MANY[top]}: ${q}`)).join('. ')}.` : ''} />;
    if (r.noa) { const n = r.noa, row = (i: number, q: number, size: number) => <li key={r.tiers[i].id} data-me={i === c.div || undefined}><EmblemMark emblem={divisionEmblem(c, i)} size={46} /><span><strong>{r.tiers[i].name}</strong>{noaNote(n, i)}{n.first?.div === i && ` Terminaste ${n.first.pos}º.`}{q === 0 && !size && ' Se arma cuando terminan los anteriores.'}</span></li>;
        return <div className={k.wide}>{cuadro}<h3>Primero</h3><ol className={m.ladder}>{[4, 5, 6, 7].map((i) => row(i, 1, 1))}</ol><h3>Después</h3><ol className={m.ladder}>{[0, 1, 2, 3].map((i) => row(i, 0, c.divs[i].length))}</ol><p className={s.note}>El formato sale de los reglamentos 2026. El del Desarrollo y el de Jujuy y Santiago no están publicados: son aproximados.</p></div>; }
    return <div className={k.wide}>{cuadro}<p className={s.note}>{rounds(c).length} fechas.{dos > 0 && ` Las primeras ${dos} son del Apertura y las otras, del Clausura. Cada torneo tiene sus playoffs y su campeón.`}{c.sport === 'rugby' && !r.noa && bonusDe(c) === 'tres' && ' El bonus ofensivo es para el que gana por tres tries más.'}{siguen > 0 && ` Después de la primera rueda siguen los ${siguen} primeros, con los puntos que tienen.`}{conf && ` ${confText(conf, laps(r, rows.length, r.tiers[c.div].id))}`}{mix ? ` Los playoffs se cruzan con ${mixName(c)}: entran ${mix.n} de cada liga.` : sube === 'espera' ? ` El primero es el campeón y sube a ${divisionName(to, c)}. Del segundo al ${ORDINAL[top + 1]} juegan los playoffs por el otro lugar.` : sube === 'directo' ? ` El primero sube a ${divisionName(to, c)}. Los ${HOW_MANY[top]} primeros juegan los playoffs por el título.` : byKo ? ` Los ${HOW_MANY[top]} primeros juegan los playoffs por el ascenso.` : top > 0 && ` Los ${HOW_MANY[top]} primeros pelean el título${top === 6 ? ': el primero y el segundo van directo a la semifinal' : ''}.`}{sube === 'espera' || sube === 'directo' ? '' : byKo && directos > 0 ? (directos === 1 ? ` Sube a ${divisionName(to, c)} el que mejor termina en los playoffs.` : ` Suben a ${divisionName(to, c)} los ${directos} que mejor terminan en los playoffs.`) : !byKo && directos > 0 && ` ${directos === 1 ? 'El primero sube' : `Los ${directos} primeros suben`} a ${divisionName(to, c)}.`}{po?.sube ? (directos ? ` El que sigue juega un play-out con uno de ${divisionName(to, c)}. El que gana se queda con el lugar.` : po.sube === 1 ? ` El campeón juega un play-out con el último de ${divisionName(to, c)}. El que gana se queda con el lugar.` : ` Los dos primeros juegan un play-out con los dos últimos de ${divisionName(to, c)}. El que gana se queda con el lugar.`) : ''}{baja ? ' Bajan los dos clubes andinos peor ubicados y el último de los demás.' : caen > 0 && !mueve && ` ${caen === 1 ? 'Baja el último' : `Bajan los ${caen} últimos`}${many ? ', cada uno a la liga de su zona' : ''}.`}{po?.baja ? (caen ? ' El que queda justo arriba juega un play-out con uno de la división de abajo. Si pierde, baja.' : po.baja === 1 ? ' El último juega un play-out con el campeón de la división de abajo. Si pierde, baja.' : ' Los dos últimos juegan un play-out con los dos mejores de la división de abajo. Si pierden, bajan.') : ''}{mueve && ` Con los cambios que guardaste para la temporada ${c.season + 1}, este año cambian de división ${rows.filter((x) => vaA(mueve, c.div, x.id)?.baja !== 0).length}: están marcados en la tabla.`}{r.est && ' El orden de fuerza inicial es aproximado: esta liga no publica tablas completas.'}{TURNOS.filter((t) => (t === 'local' ? commonWith(c).length > 0 : !!c[t])).map((t) => <span key={t}>{c[t]?.grp ? ` La ${sharedName(c, t)} se juega durante el año, en grupos y después a un solo partido.` : ` La ${sharedName(c, t)} se juega durante el año, a un solo partido.`}</span>)}</p>
        {r.tiers.length > 1 && <ol className={m.ladder} aria-label={`La pirámide de ${r.zone}`}>{r.tiers.map((t, i) => c.divs[i].length > 0 && <li key={t.id} data-me={i === c.div || undefined}><EmblemMark emblem={divisionEmblem(c, i)} size={46} /><span><strong>{t.name}</strong>{c.divs[i].length} clubes{t.up >= 0 && ` · asciende a ${r.tiers[t.up].name}`}</span></li>)}</ol>}</div>;
}
/** Lo que hay que resolver entre fechas. Si se juega sin contestar, la oportunidad pasa. */
function Dilemma({ c, onChange }: { c: Career; onChange: (c: Career) => void }) {
    const d = DILEMMAS.find((q) => q.id === c.ask?.id), w = purse(c);
    if (!d || c.closed) return null;
    return <article className={k.offer} data-prensa={d.by === 'prensa' || undefined}>{d.by === 'prensa' && <header className={k.sala}><b>{VOICE.prensa}</b>{Array.from({ length: 14 }, (_, i) => <i key={i} aria-hidden="true"><Shield name={c.you.name} kit={c.you.kit} size={24} /></i>)}</header>}{d.by && d.by !== 'prensa' && <small>{VOICE[d.by]}</small>}<h3>{d.title}</h3><p className={s.lead}>{askText(c, d.text)}</p>
        <div className={s.actions}>{d.options.map((o, i) => <button key={o.label} type="button" className={s.alt} disabled={!canChoose(c, i)} onClick={() => onChange(decide(c, i))}><strong>{askText(c, o.label)}</strong><small>{askText(c, o.hint)}</small>{canChoose(c, i) ? o.out.map((q, k) => <small key={k}><b>{o.out.length > 1 && `${chances(o)[k]}%: `}{effectText(c.ut ? { ...q.fx, trust: undefined } : q.fx, w)}</b></small>) : <small><b>No te alcanza.</b></small>}</button>)}</div>
    </article>;
}
/* ---------- plantel ---------- */
/** Lo mejor y lo más flojo de cada jugador, para pintarlo distinto. */
const strong = (p: Player, q: (typeof SKILL_KEYS)[number]) => { const l = SKILL_KEYS.map((x) => p.sk[x]).sort((a, b) => b - a); return p.sk[q] >= l[1] ? 'si' : p.sk[q] <= l[l.length - 1] ? 'no' : undefined; };
/** Cuánto subió o bajó desde que cerró la temporada anterior. */
const grown = (c: Career, p: Player) => { const see = shownIn(c); return see(ovr(p)) - see(c.files[p.id]?.was ?? ovr(p)); };
/** Cuánto aguanta y cuánto lleva jugado. */
function legs(c: Career, p: Player) { const n = stamina(c, p), y = Math.round((p.min ?? 0) * 10) / 10; return `${n >= 12 ? 'Puede jugar todas las fechas sin bajar del 80%.' : `Descansado, aguanta ${n} ${n === 1 ? 'partido entero' : 'partidos enteros seguidos'} por encima del 80%.`}${y ? ` Este año lleva jugado el equivalente a ${String(y).replace('.', ',')} ${y === 1 ? 'partido entero' : 'partidos enteros'}.` : ''} Si sale antes, se cansa menos.`; }
function Squad({ c, onChange }: { c: Career; onChange: (c: Career) => void }) {
    const [sel, setSel] = useState<string | null>(null), [file, setFile] = useState(false), [selling, setSelling] = useState(false), [evo, setEvo] = useState(false), [mira, setMira] = useState('clima'), [cartas, setCartas] = useState(false), [part, setPart] = useState('juego');
    const S = once(c), see = shownIn(c), i = c.squad.findIndex((p) => p.id === sel), p = c.squad[i], own = !!p && (founder(c, p) || !!c.am || deCasa(p)), baja = p && i >= S ? bajarBlock(c, p.id) : null, few = p && i >= S ? (own ? leaveBlock : sellBlock)(c, p.id)?.replace(c.am ? ': no se vende' : /$^/, '') : null;
    const clear = () => { setSel(null); setFile(false); setSelling(false); };
    useBack(p && !file ? clear : null);
    // Tocar uno y después otro los cambia. Tocar dos veces al mismo abre su ficha.
    const tap = (j: number) => { if (i < 0) setSel(c.squad[j].id); else if (j === i) setFile(true); else { onChange(swap(c, i, j)); clear(); } };
    const blocked = (j: number) => i >= 0 && j !== i && ((i < S && !!c.squad[j].inj) || (j < S && !!p?.inj));
    return <>
        {cartas ? <><div className={k.verCartas}><button type="button" className={s.alt} onClick={() => setCartas(false)}>Volver a la cancha</button><p>{c.squad.length} jugadores</p></div>
            <Mosaico c={c} label="El plantel" l={c.squad.slice().sort((a, b) => ovr(b) - ovr(a) || a.id.localeCompare(b.id))} onOpen={(q) => { setSel(q.id); setFile(true); }} pie={(q) => <Energy p={q} />} /></>
        : <TeamBoard live cielo={(q) => climaEn(c, q)?.cielo} cartas={c} sport={c.sport} formation={c.tactics.formation} squad={c.squad} kit={c.you.kit} female={c.gender === 'f'} sel={i} onTap={tap} onClear={clear} blocked={blocked}>
            {p ? <><button type="button" className={k.look} onClick={() => setFile(true)}>Ficha de {nameOf(p)}</button><p role="status">Tocá a otro para cambiarlos.</p></> : <><button type="button" className={s.alt} onClick={() => onChange(autoLineup(c))}>Armar el mejor</button><div className={k.dos}><button type="button" className={s.alt} onClick={() => setCartas(true)}>Cartas</button><button type="button" className={s.alt} onClick={() => setEvo(true)}>Cómo vienen</button></div></>}
        </TeamBoard>}
        {evo && <Sheet wide title="Cómo viene el plantel" onClose={() => setEvo(false)}>{!c.ut && <Radio label="Qué ver" value={mira} onChange={setMira} options={[{ id: 'clima', label: 'Clima' }, { id: 'evo', label: 'Evolución' }]} />}{c.ut || mira === 'clima' ? <ClimaPlantel c={c} onOpen={(q) => { setEvo(false); setSel(q.id); setPart('numeros'); setFile(true); }} /> : <><p className={s.note}>Cuánto cambió cada uno desde el cierre de la temporada anterior. El que juega seguido crece más.</p><ul className={m.evo}>{c.squad.map((q) => ({ q, by: grown(c, q) })).sort((a, b) => b.by - a.by || ovr(b.q) - ovr(a.q)).map(({ q, by }) => <li key={q.id}><span>{nameOf(q)}<small>{POS_LABEL[q.pos]} · {q.age} años · techo {see(q.pot)}</small></span><b>{see(ovr(q))}</b><em data-up={by > 0 || undefined}>{by > 0 ? `+${by}` : by < 0 ? `−${-by}` : '='}</em></li>)}</ul></>}</Sheet>}
        {p && file && <Sheet wide title={nameOf(p)} onClose={clear}><div className={k.player}>
            <div><div className={k.fichaCarta}><Carta c={c} p={p} w="clamp(108px, min(24cqw, 38cqh), 220px)" /></div><p className={s.note}><Puesto p={p} /> · {p.age} años</p>
                <div className={s.facts}>{!c.ut && <span><b>{see(p.pot)}</b>puede llegar</span>}<span><b>{p.pj}</b>partidos</span><span><b>{p.goals}</b>{c.sport === 'rugby' ? 'tries' : 'goles'}</span></div>
                <Energy p={p} /></div>
            <div><Solapas gestion value={part} onChange={setPart} />
                {part === 'numeros' ? <Numeros c={c} id={p.id} /> : part === 'gestion' ? <div className={k.gestion}>
                <PlayerName key={p.id} p={p} onSave={(a, b) => onChange(renamePlayer(c, p.id, a, b))} />
                {enAlbum(c.album, p.id) ? <p className={s.note}>Su carta está en el álbum del club.</p> : <button type="button" className={s.alt} disabled={(c.album?.length ?? 0) >= MAX_ALBUM} onClick={() => onChange(guardarCarta(c, p.id))}>{(c.album?.length ?? 0) >= MAX_ALBUM ? 'El álbum está completo' : 'Guardar en el álbum'}</button>}
                <Acuerdo c={c} p={p} />
                {haySiete(c) && sieteEn(c) && <PasarAlSiete c={c} p={p} onChange={onChange} />}
                <Comparar c={c} p={p} />
                {i >= S && !c.closed && <button type="button" className={s.alt} disabled={!!baja} onClick={() => { onChange(bajar(c, p.id)); clear(); }}>{baja ? `No puede bajar: ${baja.toLowerCase()}` : 'Bajar a la Intermedia'}</button>}
                {i >= S && <button type="button" className={s.alt} disabled={!!few} onClick={() => setSelling(true)}>{few ?? (c.am ? 'Dar el pase' : own ? 'Dejar libre' : `Vender por ${saleValue(p, c.files[p.id], !!c.ut)} créditos`)}</button>}
                <AprendePuesto key={`${p.id}-ap`} c={c} p={p} onChange={onChange} />
                <p className={s.note}>{tenure(c, p.id)}{p.caps ? ` ${p.caps} ${p.caps === 1 ? 'partido' : 'partidos'} con su selección.` : ''}{!c.ut && grown(c, p) !== 0 && ` Desde el año pasado: ${grown(c, p) > 0 ? '+' : '−'}${Math.abs(grown(c, p))}.`}</p>
                <p className={s.note}>{legs(c, p)}</p></div> : c.ut ? <Mejoras key={p.id} c={c} p={p} fuerte={(q) => strong(p, q)} onChange={onChange} /> : <><ul className={k.skills}>{SKILL_KEYS.map((q) => { const t = trainStep(c, p, q), up = see(p.sk[q] + t.n) - see(p.sk[q]); return <li key={q} data-v={strong(p, q)}><span>{skillLabel(c.sport, p.pos, q)}</span><b>{see(p.sk[q])}</b><i><u style={{ width: `${see(p.sk[q])}%` }} /></i>
                <button type="button" disabled={!t.ok} onClick={() => onChange(train(c, p.id, q))} aria-label={`Entrenar ${skillLabel(c.sport, p.pos, q)}: cuesta ${t.cost}`}>+{up || '½'}<small>{t.cost} pts</small></button></li>; })}</ul>
                <p className={s.note}>{ovr(p) >= p.pot ? `Está en su techo. Quedan ${c.points} puntos, que solo sirven para lo que menos pesa en su puesto.` : `Tenés ${c.points} puntos de entrenamiento.`}</p></>}</div>
        </div></Sheet>}
        {p && selling && c.am && <Confirm danger title={`Dar el pase a ${nameOf(p)}`} text="Se va a jugar a otro club, gratis." yes="Dar el pase" no="Dejarlo en el club" onClose={() => setSelling(false)} onYes={() => { onChange(letGo(c, p.id)); clear(); }} />}
        {p && selling && own && !c.am && <Confirm danger title={`Dejar libre a ${nameOf(p)}`} text={deCasa(p) ? 'Es de la casa: no se vende. Se va gratis y no vuelve.' : 'Está desde que se fundó el club: no se vende. Se va gratis y no vuelve.'} yes="Dejar libre" no="Dejarlo en el club" onClose={() => setSelling(false)} onYes={() => { onChange(letGo(c, p.id)); clear(); }} />}
        {p && selling && !own && <Confirm danger title={`Vender a ${nameOf(p)}`} text={`Entran ${saleValue(p, c.files[p.id], !!c.ut)} créditos y no vuelve.`} yes={`Vender por ${saleValue(p, c.files[p.id], !!c.ut)} créditos`} no="Dejarlo en el club" onClose={() => setSelling(false)} onYes={() => { onChange(sell(c, p.id)); clear(); }} />}
    </>;
}

/* ---------- táctica ---------- */
function TacticsTab({ c, onChange }: { c: Career; onChange: (c: Career) => void }) {
    const t = c.tactics, F = FORMATIONS[c.sport], [plays, setPlays] = useState(false);
    return <div className={k.tactic}>
        {F.length > 1 && <><Radio label="Formación" value={t.formation} onChange={(formation) => onChange(setTactics(c, { ...t, formation }))} options={F} /><p className={s.note}>{F.find((f) => f.id === t.formation)?.hint} Al cambiarla se rearma el equipo.</p></>}
        {c.sport === 'rugby' && <div className={k.manda}><Defensa t={t} onChange={(q) => onChange(setTactics(c, q))} /><button type="button" className={s.alt} onClick={() => setPlays(true)}>Tus jugadas</button></div>}
        <div className={k.plan}><div className={k.dials}>{DIALS.map((d) => <Dial key={d.k} label={d.label[c.sport]} min={0} max={1} step={0.05} value={t[d.k]} lo={d.lo} hi={d.hi} onChange={(v) => onChange(setTactics(c, { ...t, [d.k]: v }))} />)}</div><TacticView sport={c.sport} t={t} kit={c.you.kit} /></div>
        <p className={s.note}>La táctica se nota en la cancha. Al simular solo cuenta el nivel.</p>
        {plays && <Jugadas t={t} onChange={(q) => onChange(setTactics(c, q))} onClose={() => setPlays(false)} />}
    </div>;
}

/* ---------- mercado ---------- */
function Market({ c, onChange, abre, onCierra }: { onCierra: () => void; c: Career; onChange: (c: Career) => void; /** Con quién abre la mesa. */ abre: string | null }) {
    const [firma, setFirma] = useState(0), [on, setOn] = useState<string | null>(abre), [done, setDone] = useState(''), cerrar = () => { setOn(null); setFirma(0); onCierra(); };
    const ficha = (y: number, t?: Terminos) => { const q = c.market.find((x) => x.id === on), n = q ? buy(c, q.id, y, t) : c; if (!q || n === c) return; onChange(n); setFirma(0); cerrar(); setDone(`Fichaste a ${nameOf(q)} por ${c.credits - n.credits} créditos.`); };
    const full = c.squad.length >= squadMax(c), left = MAX_SIGN - c.signed, days = 3 - (c.day % 3), p = c.market.find((q) => q.id === on);
    const see = shownIn(c), best = (q: Player) => Math.max(0, ...c.squad.filter((x) => x.pos === q.pos).map(ovr)), mia = ligaMia(c)?.id, ajena = (id: string) => { const l = vieneDe(c, id); return l && l.id !== mia ? l : null; };
    return <>
        <p className={k.top} role="status">{!done && !c.closed && !pasesBlock(c) && <>{pasesTexto(c)} </>}{done || (pasesBlock(c) ? pasesTexto(c) : full ? 'El plantel está completo.' : left <= 0 ? 'Ya usaste todos los fichajes del año.' : `Te ${left === 1 ? 'queda un fichaje' : `quedan ${left} fichajes`}. Hay nombres nuevos ${days === 1 ? 'en la próxima fecha' : `en ${days} fechas`}.`)}</p>
        <ul className={k.shop}>{c.market.map((q) => { const by = ovr(q) - best(q), more = see(ovr(q)) - see(best(q)), cost = tratoDe(c, q).pide; return <li key={q.id}><button type="button" onClick={() => setOn(q.id)}><b>{see(ovr(q))}</b><span>{nameOf(q)}<small>{POS_LABEL[q.pos]} · {q.age}{ajena(q.id) && <> · {ajena(q.id)!.name}</>}{esLibre(c, q.id) ? ' · ' : ''}{esLibre(c, q.id) ? 'Agente libre' : ''}</small></span><em data-ok={(cost <= c.credits && !pasesBlock(c)) || undefined}>{`${cost} créditos`}<small data-up={by > 0 || undefined}>{by <= 0 ? 'no mejora' : more > 0 ? `mejora ${more}` : 'mejora apenas'}</small></em></button></li>; })}</ul>
        {!c.market.length && <p className={s.empty}>No queda nadie en la lista.</p>}
        {p && (() => { const b = best(p); return <Negociar title={nameOf(p)} lado="compra" t={tratoDe(c, p)} anios={maxYears(p)} creditos={c.credits} traba={pasesBlock(c) ?? (full ? 'Plantel completo' : left <= 0 ? 'Sin fichajes este año' : null)}
            info={<>{POS_LABEL[p.pos]}, {p.age} años. Vale {see(ovr(p))} y puede llegar a {see(p.pot)}.{p.from && SCOUTED[c.sport][p.from] && ` ${SCOUTED[c.sport][p.from]}.`} {ajena(p.id) && `Viene de ${ajena(p.id)!.name}.`} {esLibre(c, p.id) && 'No tiene club: firma directo.'} {b ? `Tu mejor ${POS_LABEL[p.pos].toLowerCase()} vale ${see(b)}.` : 'No tenés a nadie en ese puesto.'} {cobra(c, p)} <Comparar c={c} p={p} /></>}
            onProponer={(v) => { const n = ofrecer(c, p.id, v); onChange(n); if (!n.market.some((q) => q.id === p.id)) { cerrar(); setDone(`Cortaron la charla por ${nameOf(p)}.`); } }} onClose={cerrar}
            onCerrar={(y) => (hayFirma(c) ? setFirma(y) : ficha(y))} />; })()}
        {p && firma > 0 && <Firma c={c} p={p} de={esLibre(c, p.id) ? null : 'mercado'} costo={() => conAnios(tratoDe(c, p).pide, firma)} onClose={() => setFirma(0)} onFirmar={(t) => ficha(firma, t)} />}
    </>;
}

/* ---------- club ---------- */
const Pips = ({ n, of, label }: { n: number; of: number; label: string }) => <span aria-label={`${label} ${n} de ${of}`} role="img">{Array.from({ length: of }, (_, i) => <i key={i} data-on={i < n || undefined} />)}</span>;
/** La capacidad que pide la división, cuánto falta y qué pide la de arriba. Solo en Mi Club. */
function ruleOf(c: Career): Rule | undefined {
    if (c.real) return undefined;
    const need = seatsAsked(c), short = seatsShort(c), up = c.div > 0 ? seatsAsked(c, c.div - 1) : 0, ok = !short;
    return { ok, title: need ? `Tu división pide lugar para ${people(need)}` : 'Tu división no pide capacidad mínima', text: ok ? (need ? 'Tu estadio cumple.' : 'Podés jugar con lo que tenés.') : `Faltan ${people(short)} lugares. ${lentOut(c) ? 'Hasta que llegues, jugás en una cancha prestada y sin recaudación.' : c.due === c.season ? 'Tenés esta temporada para llegar.' : 'Tenés hasta que termine la próxima temporada.'}`,
        ...(up > need && { next: `Si subís a ${divisionName(c.div - 1, c)}: ${people(up)}.` }) };
}
/** Lo que se puede ir mejorando del estadio: el tamaño, que es una instalación, y las obras. */
function partsOf(c: Career, onChange: (c: Career) => void): Built[] {
    const f = FACILITIES.find((q) => q.id === 'estadio')!, lv = c.fac.estadio, cost = upgradeCost(lv, c, 'estadio');
    return [{ id: 'estadio', at: 'estadio', label: f.label, hint: f.hint, n: lv, of: MAX_LEVEL, next: SIZES[lv], days: buildDays('estadio', lv), busy: c.site?.id === 'estadio', cost, why: upgradeBlock(c, 'estadio'), start: () => onChange(upgrade(c, 'estadio')) },
        ...WORKS.map((w): Built => { const n = c.works[w.id]; return { id: w.id, at: PLACE[w.id], label: w.label, hint: (c.ut && w.ut) || w.hint, n, of: MAX_STAGE, next: w.stages[n], days: workDays(w.id, n), cost: workCost(w.id, n, purse(c)), why: workBlock(c, w.id), locked: n < MAX_STAGE && c.fac[w.need.fac] < w.need.lv, busy: c.site?.id === w.id, start: () => onChange(startWork(c, w.id)) }; })];
}
function FacilityCard({ c, f, onChange }: { c: Career; f: (typeof FACILITIES)[number]; onChange: (c: Career) => void }) {
    const lv = c.fac[f.id], cost = upgradeCost(lv, c, f.id), why = upgradeBlock(c, f.id);
    return <li><strong>{f.label}</strong><Pips n={lv} of={MAX_LEVEL} label="Nivel" /><small>{(c.ut && f.ut) || f.hint}</small><button type="button" className={s.alt} disabled={!!why} onClick={() => onChange(upgrade(c, f.id))}>{why ?? `Mejorar por ${cost} créditos`}</button></li>;
}
function Facilities({ c, part, onChange }: { c: Career; part: 'club' | 'tecnicos'; onChange: (c: Career) => void }) {
    const [out, setOut] = useState<Role | null>(null);
    if (part === 'club') return <>
        <ul className={k.cards} data-short>{FACILITIES.map((f) => <FacilityCard key={f.id} c={c} f={f} onChange={onChange} />)}</ul>
        <p className={s.note}>{`Hinchada: ${fansWord(c.fans).toLowerCase()}, ${c.fans} de 100.`} {c.sponsor ? `Patrocina ${c.sponsor.name}: ${sponsorText(c.sponsor)}${fijoSponsor(c) ? ` Además, ${fijoSponsor(c) * FECHAS} créditos fijos por año.` : ''}` : 'Sin patrocinador.'} {`Por partido entran unos ${takings(c)} créditos y se van ${bills(c)} créditos.`}</p>
    </>;
    const bye = STAFF.find((q) => q.id === out);
    return <>
        <p className={k.top}>No se compran: cobran por partido.</p>
        <ul className={k.cards}>{staffIn(c).map((q) => {
            const lv = c.staff[q.id], broke = c.credits < 0;
            return <li key={q.id}><strong>{q.label}</strong><Pips n={lv} of={MAX_STAFF} label="Nivel" /><small>{q.hint}</small><div className={s.actions}><button type="button" className={s.alt} disabled={lv >= MAX_STAFF || broke} onClick={() => onChange(hire(c, q.id, lv + 1))}>{lv >= MAX_STAFF ? 'Es de los mejores' : broke ? 'El club tiene deudas' : `${lv ? 'Traer uno mejor' : 'Contratar'}: ${staffPay(lv + 1, purse(c))} créditos`}</button>{lv > 0 && <button type="button" className={s.alt} aria-label={`Despedir: ${q.label}`} onClick={() => setOut(q.id)}>Despedir</button>}</div></li>;
        })}</ul>
        {bye && <Confirm title="Despedir" text={`${bye.label}: deja de cobrar y se pierde su ayuda.`} yes="Despedir" onClose={() => setOut(null)} onYes={() => { onChange(hire(c, bye.id, 0)); setOut(null); }} />}
    </>;
}

/** Lo que se toca una vez cada tanto: camiseta, copia y borrado. */
function Settings({ c, taller, onChange, onLiga, onClose }: { /** Abre la edición del torneo. */ onLiga: () => void; c: Career; taller: Taller; onChange: (c: Career | null) => void; onClose: () => void }) {
    const [vs, setVs] = useState(false), [otros, setOtros] = useState(false), [jefa, setJefa] = useState(false), [citas, setCitas] = useState(false), clasico = elegido(c.sport, c.you), inventados = invented(c).length;
    const [sure, setSure] = useState(false), [crest, setCrest] = useState(false), kit = c.you.kit, put = (q: Kit) => onChange({ ...c, you: { ...c.you, kit: q } }), ropa = useCamisetas(kit, put);
    return <><Sheet title="Ajustes del club" onClose={onClose}><div className={k.set}>
        <div className={k.shirt}><ShirtTurn className={k.shirtMid} sport={c.sport} kit={ropa.shown} female={c.gender === 'f'} name={c.you.name} size={132} /><div className={k.ropa}>{ropa.pick}<Stepper label="Diseño" value={dibujo(ropa.shown)} onChange={(v) => ropa.put(conDibujo(ropa.shown, v as Pattern))} options={PATTERNS} />{ropa.extra}</div><KitColors kit={ropa.shown} onChange={ropa.put} /></div>
        <button type="button" className={m.crestBtn} onClick={() => setCrest(true)}><Shield name={c.you.name} kit={kit} size={40} />Cambiar escudo</button>
        {!c.from && <ClasicoBtn club={clasico} onOpen={() => setVs(true)} />}
        {inventados > 0 && <><h3>Nombres del plantel</h3><p className={s.note}>Cambian el nombre y el apellido de los jugadores inventados. Lo demás queda igual.</p><button type="button" className={s.alt} onClick={() => setOtros(true)}>Sortear otros nombres</button></>}
        {hasPar(c) && <Handicap c={c} onChange={onChange} />}
        {c.real && <><Stepper label="Tu club es" value={c.pago ?? ''} onChange={(v) => onChange(setPago(c, (v || undefined) as 'am' | 'pro' | undefined))} options={PAGO} /><p className={s.note}>{conContrato(c) ? 'Este año es profesional.' : 'Este año es amateur.'} {'El cambio empieza la temporada que viene.'}</p></>}
        {c.real && c.sport === 'rugby' && <><Stepper label="Jugadores por lado" value={c.tactics.formation} onChange={(v) => onChange(setModalidad(c, v))} options={MODALIDADES} /><p className={s.note}>Vale para todos los partidos, desde el próximo.</p></>}
        {c.dt && <><h3>El manager</h3><p className={s.note}>{c.dt.name}. {EXIGENCIAS.find((q) => q.id === c.dt!.modo)!.hint}</p><button type="button" className={s.alt} onClick={() => setJefa(true)}>Cambiar nombre y exigencia</button></>}
        <h3>Tu liga</h3><p className={s.note}>Cambiá cómo se juega: ruedas, playoffs, ascensos, clubes y divisiones.</p><button type="button" className={s.alt} onClick={onLiga}>Editar la liga</button>
        {c.real && c.sport === 'rugby' && c.gender === 'm' && <><h3>Las selecciones</h3><p className={s.note}>Cada unión decide si cita a los que juegan en otro país.</p><button type="button" className={s.alt} onClick={() => setCitas(true)}>Cambiar las reglas</button></>}
        <h3>Copia de seguridad</h3><ClubBackup real={!c.ut} sport={c.sport} career={c} onImport={onChange} />
        <button type="button" className={s.alt} onClick={() => setSure(true)}>Borrar el club</button>
    </div></Sheet>
        {jefa && <Presentacion c={c} onChange={onChange} onClose={() => setJefa(false)} />}
        {crest && <Sheet wide title="Escudo" onClose={() => setCrest(false)}><BadgeEditor name={c.you.name} kit={kit} onChange={put} /></Sheet>}
        {vs && <ClasicoSheet sport={c.sport} gender={c.gender} own={taller.teams} value={clasico?.id} onPick={(id) => { onChange({ ...c, you: { ...c.you, clasico: id } }); setVs(false); }} onClose={() => setVs(false)} />}
        {citas && <Convocatorias c={c} onChange={onChange} onClose={() => setCitas(false)} />}
        {otros && <Confirm title="Sortear otros nombres" text={`Cambian de nombre ${inventados} jugadores del plantel. Los que tenían antes no vuelven.`} yes="Sortear" onYes={() => { onChange(sortearNombres(c, Math.floor(Math.random() * 2 ** 31))); setOtros(false); }} onClose={() => setOtros(false)} />}
        {sure && <DeleteClub c={c} onClose={() => setSure(false)} onYes={() => onChange(null)} />}</>;
}

/** Qué selección puede citar a los que juegan afuera. Cambian solas de vez en cuando; la que se toca acá queda fija. */
function Convocatorias({ c, onChange, onClose }: { c: Career; onChange: (c: Career) => void; onClose: () => void }) {
    const [land, setLand] = useState(c.real!.land in Object.fromEntries(UNIONES.map((q) => [q.land, 1])) ? c.real!.land : 'ARG'), hoy = reglaDe(c.real!.reglas, land);
    return <Sheet title="A quién citan" onClose={onClose}><div className={k.set}>
        <Stepper label="Selección" value={land} onChange={setLand} options={UNIONES.map((q) => ({ id: q.land, label: q.name }))} />
        <Stepper label="Cita a" value={hoy} onChange={(v) => onChange(setRegla(c, land, v as Regla))} options={REGLA_ORDEN.map((id) => ({ id, label: REGLA_NOMBRE[id] }))} />
        <p className={s.note}>Vale desde la próxima ventana. Un jugador lo piensa dos veces antes de irse a una liga donde su selección no lo cita.</p>
    </div></Sheet>;
}
/** Del quince al seven propio, y de vuelta. */
function PasarAlSiete({ c, p, onChange }: { c: Career; p: Player; onChange: (c: Career) => void }) {
    const why = codigoBlock(c, p), ya = c.files[p.id]?.s7?.k === 'mio';
    return <button type="button" className={s.alt} disabled={!!why} onClick={() => onChange(cambiarCodigo(c, p.id))}>{why ? `${ya ? 'No puede volver al quince' : 'No puede pasar al seven'}: ${why.toLowerCase()}` : ya ? 'Volver al quince' : 'Pasar al seven'}</button>;
}
/** Viene puesto. Al llegar a Primera se puede sacar, y volver a poner cuando se quiera. */
function Handicap({ c, onChange }: { c: Career; onChange: (c: Career) => void }) {
    const why = parBlock(c);
    return <><h3>Handicap</h3><p className={s.note}>{c.par ? 'Está sacado: cada rival te juega con su valoración.' : c.even ? 'Está puesto: en Primera, cada año los clubes que ya pasaste se acercan un poco a tu nivel. En las demás divisiones cada uno juega con lo suyo.' : 'Está puesto: el que vale menos que tu club te juega más cerca de tu valoración. El que vale más juega con la suya.'}</p>
        <button type="button" className={s.alt} disabled={!!why} onClick={() => onChange(setPar(c, !c.par))}>{why ?? (c.par ? 'Volver a poner el handicap' : 'Sacar el handicap')}</button></>;
}

/** Preguntar antes de borrar una partida: desde los ajustes del club o desde la lista de ranuras. */
export function DeleteClub({ c, onYes, onClose }: { c: Career; onYes: () => void; onClose: () => void }) {
    return <Confirm danger title={`Borrar a ${c.you.name}`} text={`Se pierden ${c.season === 1 ? 'la temporada' : `las ${c.season} temporadas`}, el plantel y los títulos. No se puede deshacer.`} yes="Borrar para siempre" onYes={onYes} onClose={onClose} />;
}
