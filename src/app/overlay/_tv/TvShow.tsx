'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { manualToOverlayMatch, resolveLinkedScore, type ManualScoreState } from '@/lib/overlay/manualOverlay';
import { clockText, overlayClock, plateFor, teamCards, toOverlayMatch, type OverlayEvent, type OverlayMatch, type OverlaySide } from '@/lib/overlay/matchOverlayModel';
import { lineupFromRoster, overlayStats } from '@/lib/overlay/matchStats';
import { shotFromFreshEvents, shotView, type ShotClock } from '@/lib/overlay/shotClock';
import { teamLabels } from '@/lib/overlay/teamAcronym';
import { planRules } from '@/lib/overlay/overlayPlan';
import {
  autoScene, defaultTvState, distinctAway, liveScene, mergeLinkedEvents, playerTally, sceneDef, scoreChanges, splitPlayer,
  type OtherScore, type TvFamily, type TvMoment, type TvSceneId, type TvState,
} from '@/lib/overlay/tvShow';
import { burstsFor, stingerFor } from '@/lib/overlay/tvMotion';
import { eventFacts, noticeSeconds } from '@/lib/overlay/tvNotice';
import { pitchSpots } from '@/lib/overlay/tvPlayers';
import { sequenceScene } from '@/lib/overlay/tvSequence';
import { tvWord } from '@/lib/overlay/tvWords';
import type { OverlayConfig } from '../_lib/config';
import { fontVars } from '../_lib/fonts';
import { SetupHint } from '../_components/G22Card';
import TvBoard, { type BoardFx } from './TvBoard';
import { Backdrop, Burst, Stinger } from './TvMotion';
import { Notice, NoticeAnchor } from './TvNotice';
import players from './tvPlayers.module.css';
import { LiveResult, Lower, SceneView, isZero, standingOf, type SceneData } from './TvScenes';
import { Crest, TvLangContext, teamVars, type TvTeam } from './parts';
import { demoLeaders, demoRound, demoScene, demoTable, demoTvState, playReel } from './tvDemo';
import { useG22Match, useG22Rosters, useManualState, useMatchExtras, useNow, usePresence, useTournamentFeed } from './useTvData';
import styles from './tv.module.css';

/** Cuánto dura cada anuncio, y cuánto tarda en salir una pieza (coincide con el CSS). */
const PLATE_MS = 6_500;
const EXIT_MS = 480;
const OTHER_MS = 7_000;
const FX_MS = 2_600;
/** Lo que dura una transición; la pantalla cambia a los EXIT_MS, con todo tapado. */
const STINGER_MS = 1_200;
const BURST_MS = 2_600;

/** Las posiciones de la URL que no dicen sus dos ejes, escritas completas para el CSS. */
const BOARD_PLACE: Record<string, string> = { arriba: 'arriba-centro', abajo: 'abajo-centro', izq: 'medio-izq', der: 'medio-der' };

type Plate = { key: string; event: OverlayEvent; /** No sale antes: espera a que pase el tanto a pantalla completa. */ from: number };
type Other = { key: string; id: string; side: OverlaySide; points: number };

/**
 * TRANSMISIÓN COMPLETA: todas las gráficas de un partido en una sola fuente de
 * OBS o vMix. Con `manual`, la dirige el panel (y puede seguir a un partido de
 * G22); sin eso, corre sola con el partido de G22. Ver `lib/overlay/tvShow.ts`.
 */
export default function TvShow({ id, config, family, manual, demoSceneId = null }: {
  id: string;
  config: OverlayConfig;
  family: TvFamily;
  manual: boolean;
  /** `?prueba=1&escena=tabla`: la muestra fija en una escena. */
  demoSceneId?: TvSceneId | null;
}) {
  const demo = config.demo;
  const now = useNow();

  /* ─── los datos ─── */
  const [demoState, setDemoState] = useState<ManualScoreState | null>(null);
  useEffect(() => {
    if (!demo) return undefined;
    if (demoSceneId) {
      const at = Date.now();
      const state = demoTvState(at);
      setDemoState({ ...state, tv: { ...state.tv, scene: demoScene(demoSceneId, at) } });
      return undefined;
    }
    return playReel((update) => setDemoState((state) => (state ? update(state) : state)), () => setDemoState(demoTvState(Date.now())));
  }, [demo, demoSceneId]);

  const remote = useManualState(id, manual && !demo);
  const state = demo ? demoState : remote?.state ?? null;
  const offset = demo ? 0 : remote?.offset ?? 0;
  const usesPanel = manual || demo;

  const g22Id = demo ? null : manual ? state?.link?.matchId ?? null : /^demo/.test(id) ? null : id;
  const { match: g22, missing, waiting } = useG22Match(g22Id);
  const uuid = g22Id && /^[0-9a-f-]{36}$/i.test(g22Id) ? g22Id : null;
  const extras = useMatchExtras(uuid);
  const g22Rosters = useG22Rosters(usesPanel ? null : g22Id);
  const [localShot, setLocalShot] = useState<ShotClock | null>(null);

  /** El partido como lo dibujan todas las piezas, venga del panel o de G22. */
  const current: OverlayMatch | null = useMemo(() => {
    if (!usesPanel) return g22;
    if (!state) return null;
    const base = manualToOverlayMatch(id, state, offset);
    if (!state.link) return base;
    const shown = resolveLinkedScore(state, g22 ? { home: g22.home.score ?? 0, away: g22.away.score ?? 0 } : null);
    return {
      ...base,
      manual: { ...base.manual!, quiet: shown.source !== 'g22' },
      dateTime: g22?.dateTime ?? null,
      home: { ...base.home, score: shown.home },
      away: { ...base.away, score: shown.away },
      events: g22 ? mergeLinkedEvents(base.events, g22.events) : base.events,
    };
  }, [usesPanel, g22, state, id, offset]);

  // Sigue a un partido de G22 y todavía no llegó su resultado: queda lo que había
  // (o nada, al abrir). Si no, salía 0-0 un instante y después saltaba.
  const pending = usesPanel && waiting;
  const [last, setLast] = useState<OverlayMatch | null>(null);
  useEffect(() => { if (!pending) setLast(current); }, [pending, current]);
  const match = pending ? last : current;

  const tv: TvState = useMemo(() => {
    const base = state?.tv ?? defaultTvState();
    // Sin panel no hay dónde apagar los anuncios: manda la URL.
    return usesPanel ? base : { ...base, auto: { ...base.auto, anuncios: config.showPlates } };
  }, [state, usesPanel, config.showPlates]);
  const serverNow = now + offset;

  /* ─── en qué momento del partido estamos ─── */
  const clock = match ? overlayClock(match, now) : null;
  const half = match?.phase === 'live' && (match.manual ? match.manual.period.toUpperCase() === 'HT' : clock?.label === 'ENTRETIEMPO');
  const moment: TvMoment = !match || match.phase === 'other' ? 'juego' : match.phase === 'scheduled' ? 'previa' : match.phase === 'final' ? 'final' : half ? 'entretiempo' : 'juego';
  // El programa cuenta desde que empezó el momento: así siempre abre por el principio.
  const gameId = match?.manual?.gameId ?? match?.id ?? null;
  const [since, setSince] = useState(() => Date.now());
  useEffect(() => { setSince(Date.now()); }, [moment, gameId]);

  /* ─── tabla, goleadores y otros partidos: solo cuando hacen falta ─── */
  const order = liveScene(tv.scene, serverNow);
  // Una secuencia pide todos sus datos desde el principio: cuando le toca a la tabla, ya está.
  const wants = (...ids: TvSceneId[]) => ids.some((id) => order?.id === id || order?.steps?.some((step) => step.id === id));
  const tournamentId = tv.tournament?.id ?? extras?.tournament?.id ?? null;
  const resting = moment === 'juego' ? config.backdrop !== null : tv.auto[moment];
  const liveTable = useTournamentFeed('tabla', tournamentId, resting || wants('tabla', 'torreTabla', 'datosLocal', 'datosVisita', 'duelo'), 60_000);
  const liveLeaders = useTournamentFeed('goleadores', tournamentId, resting || wants('goleadores', 'datosLocal', 'datosVisita'), 300_000);
  const liveRound = useTournamentFeed('fecha', tournamentId, resting || wants('fecha', 'torreFecha') || (tv.auto.otros && moment === 'juego'), 20_000);
  const [demoBonus, setDemoBonus] = useState(0);
  useEffect(() => {
    if (!demo || demoSceneId) return undefined;
    const timer = window.setTimeout(() => setDemoBonus(5), 7_000);
    return () => window.clearTimeout(timer);
  }, [demo, demoSceneId]);
  const samples = useMemo(() => (demo ? { table: demoTable(), leaders: demoLeaders(), round: demoRound(demoBonus) } : null), [demo, demoBonus]);
  const table = samples?.table ?? liveTable;
  const leaders = samples?.leaders ?? liveLeaders;
  const roundRaw = samples?.round ?? liveRound;
  // «Otros»: sin el que se está transmitiendo.
  const round = useMemo(() => (roundRaw ? { ...roundRaw, matches: roundRaw.matches?.filter((item) => String(item.id) !== g22Id) } : null), [roundRaw, g22Id]);

  /* ─── equipos, planteles y estadísticas ─── */
  const position = config.positionSet ? BOARD_PLACE[config.position] ?? config.position : 'arriba-izq';
  const chroma = config.background === '#00b140';
  const teams = useMemo(() => {
    if (!match) return null;
    const build = (side: OverlaySide): TvTeam => {
      const raw = match[side];
      const full = (side === 'home' ? config.homeFull : config.awayFull) ?? raw.name;
      const labels = teamLabels(config.nameMode, side === 'home' ? config.homeName : config.awayName, full, raw.short);
      const own = side === 'home' ? config.homeColor : config.awayColor;
      return {
        name: full,
        // Automático = nombre completo; un nombre larguísimo va con la sigla.
        label: config.nameMode === 'siglas' || (config.nameMode === 'auto' && full.length > 24) ? labels.short : full,
        short: labels.short,
        logo: raw.logo,
        color: own ?? raw.color ?? (side === 'home' ? (chroma ? '#38bdf8' : '#00a365') : '#f2f2f2'),
        score: raw.score,
      };
    };
    const home = build('home');
    const away = build('away');
    // Un color elegido a mano se respeta aunque se parezca.
    return { home, away: config.awayColor ? away : { ...away, color: distinctAway(home.color, away.color) } };
  }, [match, config, chroma]);

  const homeRoster = usesPanel ? state?.home.players : g22Rosters?.home;
  const awayRoster = usesPanel ? state?.away.players : g22Rosters?.away;
  const sport = usesPanel ? state?.sport ?? 'rugby' : g22Rosters?.sport ?? 'rugby';
  const lineups = useMemo(() => ({ home: lineupFromRoster(homeRoster ?? [], sport), away: lineupFromRoster(awayRoster ?? [], sport) }), [homeRoster, awayRoster, sport]);
  const events = match?.events;
  const stats = useMemo(() => overlayStats(events ?? [], sport, usesPanel ? state?.stats ?? [] : [], usesPanel ? state?.statsAuto ?? true : true), [events, sport, usesPanel, state?.stats, state?.statsAuto]);

  /* ─── qué escena va ─── */
  const available: Partial<Record<TvSceneId, boolean>> = {
    presentacion: true, entretiempo: true, final: true, cuenta: true, tmo: true, cambio: true, jugador: true, rotulo: true, cortina: true, placa: true, festejo: true, aviso: true,
    comparar: true, titulares: true, ficha: true, marco: true, etiqueta: true,
    canchaLocal: pitchSpots(sport, lineups.home.filter((player) => player.starter)).length > 0,
    canchaVisita: pitchSpots(sport, lineups.away.filter((player) => player.starter)).length > 0,
    torreTabla: Boolean(table?.table?.rows.length),
    torreFecha: Boolean(round?.matches?.length),
    local: lineups.home.length > 0,
    visita: lineups.away.length > 0,
    estadisticas: stats.some((row) => !isZero(row.home) || !isZero(row.away)),
    tabla: Boolean(table?.table?.rows.length),
    goleadores: Boolean(leaders?.leaders?.rows.length),
    fecha: Boolean(round?.matches?.length),
    datosLocal: Boolean(teams && standingOf(table, teams.home.name)),
    datosVisita: Boolean(teams && standingOf(table, teams.away.name)),
  };
  available.duelo = available.datosLocal && available.datosVisita;
  const sent = order?.id === 'secuencia' ? sequenceScene(order, available, serverNow) : order;
  const visible = Boolean(match && teams) && (usesPanel ? state?.visible ?? true : true);
  const asked: TvSceneId | null = !visible ? null : sent ? (available[sent.id] ? sent.id : null) : autoScene(moment, tv.auto, available, since, now, config.backdrop !== null);
  // El TMO cambia de «revisando» a la decisión sin salir y volver a entrar.
  const askedKey = asked === null ? null : sent ? (sent.id === 'tmo' ? 'tmo' : `${sent.id}@${sent.at}`) : `auto-${asked}`;

  const title = [match?.tournament?.name ?? extras?.tournament?.name ?? tv.tournament?.name, usesPanel ? null : extras?.context].filter(Boolean).join(' · ');
  const rules = planRules(config.plan);
  const logo = rules.tournamentLogo ? config.logo ?? extras?.tournament?.logo ?? null : null;
  const data: SceneData | null = match && teams ? {
    family, ...teams, title: config.title ?? title, context: usesPanel ? extras?.context ?? null : null, kickoff: match.dateTime, logo,
    events: match.events, lineups, stats, table, leaders, round, scene: sent, serverNow, sport, stinger: stingerFor(config.transition, family) ?? 'barrido',
  } : null;
  /* ─── la transición: entre una pantalla plena y lo que venga ─── */
  const stinger = stingerFor(config.transition, family);
  const fullKey = asked && sceneDef(asked).layout === 'plena' ? askedKey : null;
  const lastFull = useRef<string | null>(null);
  const [cut, setCut] = useState<string | null>(null);
  useEffect(() => {
    if (lastFull.current === fullKey) return undefined;
    lastFull.current = fullKey;
    if (!stinger) return undefined;
    setCut(`${Date.now()}`);
    const timer = window.setTimeout(() => setCut(null), STINGER_MS);
    return () => window.clearTimeout(timer);
  }, [fullKey, stinger]);

  const onAir = usePresence(askedKey, asked && data ? { id: asked, data } : null, EXIT_MS, stinger && fullKey ? EXIT_MS : 0);
  const layout = onAir ? sceneDef(onAir.value.id).layout : null;
  const full = layout === 'plena';

  /* ─── anuncios: un tanto o una tarjeta nueva ─── */
  const [plate, setPlate] = useState<Plate | null>(null);
  const [fx, setFx] = useState<BoardFx | null>(null);
  const [burst, setBurst] = useState<{ key: string; side: OverlaySide; word: string } | null>(null);
  const queue = useRef<Plate[]>([]);
  const seen = useRef<{ game: string | null; ids: Set<string>; score: [number | null, number | null] } | null>(null);
  const busyBoard = full || layout === 'zocalo' || layout === 'fila' || layout === 'colgado';
  const hung = config.notices === 'marcador';
  const boardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!match) return;
    const before = seen.current;
    const score: [number | null, number | null] = [match.home.score, match.away.score];
    seen.current = { game: gameId, ids: new Set([...(before?.game === gameId ? before.ids : []), ...match.events.map((event) => event.id)]), score };
    // Lo que se borró en el panel sale de la pantalla y de la fila.
    const alive = new Set(match.events.map((event) => event.id));
    queue.current = queue.current.filter((item) => alive.has(item.key));
    setPlate((shown) => (shown && !alive.has(shown.key) ? null : shown));
    if (before && score.some((value, index) => (value ?? 0) < (before.score[index] ?? 0))) { setFx(null); setBurst(null); }
    // La primera lectura, o un partido nuevo, no recita lo que ya pasó.
    if (!before || before.game !== gameId) { queue.current = []; return; }
    const fresh = match.events.filter((event) => !before.ids.has(event.id)).sort((a, b) => a.order - b.order);
    if (!usesPanel && fresh.length && config.conversion > 0) setLocalShot((shot) => shotFromFreshEvents(shot, fresh, Date.now(), config.conversion));
    if (!tv.auto.anuncios) return;
    const plates = fresh.filter((event) => plateFor(event, { substitutions: config.substitutions })).map((event) => ({ key: event.id, event, from: hung && !full && burstsFor(config.bursts, event.type) ? Date.now() + BURST_MS - 300 : 0 }));
    // Una cola larga al aire es peor que perder un anuncio.
    if (plates.length) queue.current = [...queue.current, ...plates].slice(-3);
    const gained = (['home', 'away'] as const).map((side, index) => ({ side, points: (score[index] ?? 0) - (before.score[index] ?? 0) })).find((item) => item.points > 0);
    // Un punto sumado a mano sin su tanto es una corrección: el número cambia y nada más.
    if (gained && (plates.some((item) => item.event.team === gained.side) || !match.manual?.quiet)) {
      // Sin cámara, un tanto trae el resultado de vuelta a la pantalla.
      if (moment === 'juego') setSince(Date.now());
      const scored = [...plates].reverse().find((item) => item.event.team === gained.side);
      if (scored && !full && burstsFor(config.bursts, scored.event.type)) setBurst({ key: scored.key, side: gained.side, word: plateFor(scored.event, { substitutions: false })?.title ?? '' });
      setFx({ key: `${Date.now()}`, side: gained.side, points: gained.points, title: scored ? plateFor(scored.event, { substitutions: false })?.title ?? 'PUNTOS' : 'PUNTOS' });
    }
  }, [match, gameId, moment, usesPanel, tv.auto.anuncios, config.conversion, config.substitutions, config.bursts, full, hung]);

  useEffect(() => {
    if (!burst) return undefined;
    const timer = window.setTimeout(() => setBurst(null), BURST_MS);
    return () => window.clearTimeout(timer);
  }, [burst]);

  useEffect(() => {
    if (!fx) return undefined;
    const timer = window.setTimeout(() => setFx(null), FX_MS);
    return () => window.clearTimeout(timer);
  }, [fx]);

  // Una por vez, y nunca encima de otra escena: espera a que se libere la pantalla.
  useEffect(() => {
    if (plate || busyBoard || !visible) return;
    if (!queue.current.length || queue.current[0].from > Date.now()) return;
    setPlate(queue.current.shift()!);
  }, [plate, busyBoard, visible, now]);
  const factsOf = (event: OverlayEvent) => (teams ? eventFacts({ event, events: match?.events ?? [], teams, leaders, t: (text) => tvWord(config.lang, text) }) : []);
  const plateFacts = hung && plate ? factsOf(plate.event).length : 0;
  const clearPlate = useCallback(() => setPlate(null), []);
  useEffect(() => {
    if (!plate) return undefined;
    const timer = window.setTimeout(clearPlate, plateFacts ? noticeSeconds(plateFacts) * 1000 : PLATE_MS);
    return () => window.clearTimeout(timer);
  }, [plate, clearPlate, plateFacts]);
  const platePiece = usePresence(plate && !busyBoard && visible ? plate.key : null, plate, EXIT_MS);

  /* ─── otros partidos: cuando uno suma ─── */
  const [other, setOther] = useState<Other | null>(null);
  const others = useRef<{ key: string; scores: Map<string, OtherScore> } | null>(null);
  useEffect(() => {
    if (!round?.matches) return;
    const list = round.matches.map(toOverlayMatch).filter((item) => item !== null)
      .map((item) => ({ id: item.id, home: item.home.score, away: item.away.score }));
    const key = tournamentId ?? 'demo';
    const before = others.current?.key === key ? others.current.scores : null;
    others.current = { key, scores: new Map(list.map((item) => [item.id, item])) };
    const change = scoreChanges(before, list)[0];
    if (change && tv.auto.otros) setOther({ key: `${change.id}-${Date.now()}`, ...change });
  }, [round, tournamentId, tv.auto.otros]);
  useEffect(() => {
    if (!other) return undefined;
    const timer = window.setTimeout(() => setOther(null), OTHER_MS);
    return () => window.clearTimeout(timer);
  }, [other]);
  const otherPiece = usePresence(other && !full && visible && layout !== 'costado' && !(position.endsWith('der') && (layout === 'colgado' || (hung && plate))) ? other.key : null, other, EXIT_MS);

  /* ─── el marcador se esconde detrás de una escena plena ─── */
  const boardPiece = usePresence(visible && !full && askedKey !== null && sceneDef(asked!).layout === 'plena' ? null : visible && !full ? 'board' : null, true, EXIT_MS);

  if (!match || !teams || !clock) {
    if (missing && !usesPanel) return <SetupHint>G22 · No se encontró el partido o no es público.</SetupHint>;
    if (!usesPanel && !g22Id) return <SetupHint>G22 · Elegí el partido en el generador de overlays: esta URL lo muestra sola.</SetupHint>;
    return null;
  }

  const stage = {
    '--home': teams.home.color,
    '--away': teams.away.color,
    '--board-scale': config.scale,
    '--margin': `${config.margin}px`,
    ...fontVars(config.fonts),
  } as CSSProperties;
  const countTries = (side: OverlaySide) => match.events.filter((event) => event.team === side && (event.type === 'try' || event.type === 'penalty_try')).length;
  const spec = platePiece ? plateFor(platePiece.value.event, { substitutions: true }) : null;
  const plateEvent = platePiece?.value.event ?? null;
  const player = plateEvent?.player ? splitPlayer(plateEvent.player) : null;
  const plateTeam = plateEvent?.team ? teams[plateEvent.team] : null;
  const otherMatch = otherPiece ? toOverlayMatch(round?.matches?.find((item) => String(item.id) === otherPiece.value.id)) : null;

  return (
    <TvLangContext.Provider value={config.lang}>
    <div className={styles.stage} data-family={family} data-low={position.startsWith('abajo') ? '' : undefined} data-live={config.backdrop && !full ? '' : undefined} data-cut={cut ? '' : undefined} style={stage}>
      {config.backdrop ? <Backdrop kind={config.backdrop} home={teams.home} away={teams.away} logo={logo} fx={fx} /> : null}
      {config.backdrop && boardPiece && data ? (
        <div className={styles.fullAnchor} data-leaving={boardPiece.leaving ? '' : undefined}>
          <LiveResult data={data} label={half ? 'ENTRETIEMPO' : clock.label} time={half || !config.showClock ? null : clockText(clock, config.clockMode)} />
        </div>
      ) : boardPiece ? (
        <div ref={boardRef} className={styles.boardAnchor} data-pos={position} data-leaving={boardPiece.leaving ? '' : undefined}>
          <TvBoard
            family={family}
            home={teams.home}
            away={teams.away}
            time={half ? null : clockText(clock, config.clockMode)}
            label={half ? 'ENTRETIEMPO' : clock.label}
            expired={Boolean(clock.expired)}
            showClock={config.showClock}
            logo={logo}
            cards={config.showCards ? teamCards(match, now) : null}
            tries={config.showTries ? { home: countTries('home'), away: countTries('away') } : null}
            shot={shotView(match.manual ? match.manual.shot ?? null : localShot, serverNow)}
            fx={fx}
          />
        </div>
      ) : null}

      {platePiece && spec && plateEvent && hung ? (
        <NoticeAnchor key={`aviso-${platePiece.key}`} board={boardRef} position={position} leaving={platePiece.leaving}>
          <Notice
            header={tvWord(config.lang, spec.title)}
            team={plateTeam}
            number={player?.number}
            name={player?.name ?? plateTeam?.name ?? ''}
            facts={factsOf(plateEvent)}
            tone={spec.tone === 'yellow' ? 'amarilla' : spec.tone === 'red' ? 'roja' : undefined}
            logo={logo}
            sport={sport}
          />
        </NoticeAnchor>
      ) : platePiece && spec && plateEvent ? (
        // Claves con prefijo: la placa y el festejo del mismo tanto son hermanos; con la misma clave quedaban placas pegadas.
        <div className={styles.lowerAnchor} key={`placa-${platePiece.key}`} data-leaving={platePiece.leaving ? '' : undefined}>
          <Lower
            team={plateTeam}
            number={player?.number}
            name={player?.name ?? plateTeam?.name ?? ''}
            kicker={tvWord(config.lang, spec.title)}
            detail={[plateEvent.minute !== null ? `${plateEvent.minute}'` : null, tvWord(config.lang, playerTally(match.events, plateEvent) ?? '')].filter(Boolean).join(' · ')}
            tone={spec.tone === 'yellow' ? 'amarilla' : spec.tone === 'red' ? 'roja' : undefined}
          />
        </div>
      ) : null}

      {otherPiece && otherMatch ? (
        <div className={styles.otherAnchor} key={`otro-${otherPiece.key}`} data-leaving={otherPiece.leaving ? '' : undefined}>
          <OtherCard match={otherMatch} change={otherPiece.value} />
        </div>
      ) : null}

      {onAir && layout === 'colgado' ? (
        <NoticeAnchor key={`escena-${onAir.key}`} board={boardRef} position={position} leaving={onAir.leaving}>
          <SceneView id={onAir.value.id} data={onAir.value.data} />
        </NoticeAnchor>
      ) : onAir ? (
        <div
          key={`escena-${onAir.key}`}
          className={layout === 'fila' ? players.rowAnchor : layout === 'costado' ? players.towerAnchor : layout === 'zocalo' ? styles.lowerAnchor : layout === 'cortina' ? styles.wipeAnchor : styles.fullAnchor}
          data-side={layout === 'costado' ? (position.endsWith('izq') ? 'der' : 'izq') : undefined}
          data-leaving={onAir.leaving ? '' : undefined}
        >
          <SceneView id={onAir.value.id} data={onAir.value.data} />
        </div>
      ) : null}

      {cut && stinger && visible ? <Stinger key={`corte-${cut}`} kind={stinger} home={teams.home} away={teams.away} logo={logo} sport={sport} /> : null}
      {burst && burst.word && visible ? <Burst key={`festejo-${burst.key}`} word={tvWord(config.lang, burst.word)} team={teams[burst.side]} sport={sport} /> : null}
    </div>
    </TvLangContext.Provider>
  );
}

function OtherCard({ match, change }: { match: OverlayMatch; change: Other }) {
  const scorer = match[change.side];
  return (
    <div className={styles.other} style={teamVars(scorer.color ?? '#00a365')}>
      <span className={styles.otherHead}><b>{scorer.name}</b><em>+{change.points}</em></span>
      <span className={styles.otherScore}>
        <Crest src={match.home.logo} name={match.home.name} />
        <b data-on={change.side === 'home' ? '' : undefined}>{match.home.score ?? 0}</b>
        <b data-on={change.side === 'away' ? '' : undefined}>{match.away.score ?? 0}</b>
        <Crest src={match.away.logo} name={match.away.name} />
        <small>{match.home.short} - {match.away.short}</small>
      </span>
    </div>
  );
}

