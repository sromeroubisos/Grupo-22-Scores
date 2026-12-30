/**
 * Overlays MANUALES: un marcador o un titular que maneja el productor desde un
 * panel, sin cargar el partido en G22. Este módulo es puro (sin React ni
 * Supabase): el servidor sanea con él lo que llega del panel y aplica las
 * acciones (anotar, deshacer, mover el reloj); el overlay lo traduce a lo que
 * dibuja.
 *
 * El reloj corre del lado del SERVIDOR: el panel manda "arrancar" y el servidor
 * anota su propia hora. El overlay recibe esa hora más la hora del servidor al
 * responder, y corrige la diferencia con su reloj local. Así el panel en un
 * celular y OBS en otra PC muestran el mismo segundo aunque sus relojes no
 * coincidan.
 */
import { normalizeHex, type ManualCard, type OverlayEvent, type OverlayMatch } from './matchOverlayModel.ts';
import { defaultSponsorsState, mergeSponsorsState, type ManualSponsorsState } from './sponsorsOverlay.ts';
import { readStatRows, type ManualStatRow } from './matchStats.ts';
import {
  CONVERSION_SECONDS,
  SHOT_LABEL,
  endsShot,
  pauseShot,
  readShotClock,
  resumeShot,
  shotLabel,
  startShot,
  type ShotClock,
} from './shotClock.ts';

import { applyTvAction, defaultTvState, mergeTvState, parseTvAction, type TvState } from './tvShow.ts';

export type { ManualSponsorsState } from './sponsorsOverlay.ts';

export type ManualKind = 'marcador' | 'titular' | 'sponsors';
export type ManualSport = 'rugby' | 'futbol' | 'hockey' | 'basquet' | 'otro';

export interface ManualTeam {
  name: string;
  short: string;
  color: string | null;
  logo: string | null;
  score: number;
  /** Plantel para elegir quién hizo el punto ("10 Juan Pérez"), uno por renglón. */
  players: string[];
}

/** Un tanto o una tarjeta cargada desde el panel. Sale como placa al aire. */
export interface ManualEvent {
  id: string;
  type: string;
  team: 'home' | 'away';
  player: string | null;
  /** Segundo de juego (del reloj manual) en que pasó. */
  at: number;
  points: number;
  /** Amarilla: desde qué segundo corre el sin-bin, si después se corrigió el reloj (ver `keepSinBins`). */
  bin?: number;
}

export interface ManualClock {
  running: boolean;
  /** Segundos acumulados antes del último arranque. */
  base: number;
  /** Hora del SERVIDOR del último arranque (ISO); null si está parado. */
  startedAt: string | null;
  /** Cuenta regresiva desde `limit` (segundos) en vez de para arriba. */
  countdown: boolean;
  /** Segundo en que termina el período: ahí el reloj se pone en rojo. */
  limit: number;
}

export interface ManualScoreState {
  visible: boolean;
  title: string;
  sport: ManualSport;
  status: 'previa' | 'vivo' | 'final';
  period: string;
  home: ManualTeam;
  away: ManualTeam;
  clock: ManualClock;
  /** Duración del sin-bin de una amarilla, en segundos (0 = sin temporizador). */
  sinBin: number;
  /** Segundos de shot clock que arranca solo después de un try (0 = no arranca). */
  autoShot: number;
  /** La cuenta regresiva corta que está al aire (conversión o una propia), o null. */
  shot: ShotClock | null;
  events: ManualEvent[];
  /** Qué partido está al aire (cambia al pasar a otro: el overlay lo anima). */
  gameId: string;
  /** Los OTROS partidos de este marcador, esperando para salir al aire (en orden). */
  queue: ManualGame[];
  /** Partido de G22 del que salen los puntos (null = todo a mano). */
  link: ManualLink | null;
  /** Estadísticas escritas a mano (posesión, tackles…), abajo de las contadas. */
  stats: ManualStatRow[];
  /** Contar solas tries, penales, tarjetas… de los eventos (de G22 si sigue a un partido). */
  statsAuto: boolean;
  /** Los overlays de formación y de estadísticas se prenden y apagan aparte del marcador. */
  showLineups: boolean;
  showStats: boolean;
  /** La transmisión completa (`?vista=tv`): qué escena está al aire y qué sale solo. */
  tv: TvState;
}

/**
 * Puntos de un partido de G22, con corrección a mano.
 *
 * Sin corrección (`seen` null) el marcador muestra lo que tiene G22. Cuando el
 * operador corrige (anota, deshace o toca ±1), se guarda el resultado de G22 de
 * ese momento en `seen`: mientras G22 siga igual manda lo cargado a mano; en
 * cuanto G22 cambia (la carga se puso al día), vuelve a mandar G22.
 */
export interface ManualLink {
  matchId: string;
  seen: { home: number; away: number } | null;
}

/**
 * Un partido guardado en el marcador, fuera del aire. Lo que es de CADA partido
 * (equipos, resultado, reloj, eventos); lo que es del marcador (visible,
 * sin-bin, shot automático) queda en el estado.
 */
export interface ManualGame {
  id: string;
  title: string;
  sport: ManualSport;
  status: ManualScoreState['status'];
  period: string;
  home: ManualTeam;
  away: ManualTeam;
  clock: ManualClock;
  events: ManualEvent[];
  link: ManualLink | null;
  /** Las estadísticas propias viajan con su partido. */
  stats: ManualStatRow[];
}

/** Cuántos partidos entran en un marcador (el al aire + los que esperan). */
export const MAX_GAMES = 10;

export interface HeadlineItem {
  id: string;
  kicker: string;
  title: string;
  subtitle: string;
}

export interface ManualHeadlineState {
  visible: boolean;
  /**
   * `noticiero`: la banda de abajo a todo lo ancho, como un noticiero.
   * `persona`: nombre y rol de quien está hablando.
   * `tarjeta`: la tarjeta G22.
   */
  style: 'noticiero' | 'persona' | 'tarjeta';
  items: HeadlineItem[];
  /** Cuál está al aire (si no rota solo). */
  current: number;
  /** Segundos por título para que roten solos (0 = a mano). */
  rotate: number;
  /** Texto que corre abajo de la banda (opcional). */
  ticker: string;
}

export type ManualState = ManualScoreState | ManualHeadlineState | ManualSponsorsState;

/* ─── tantos por deporte ─── */

export interface ScoringButton {
  type: string;
  label: string;
  points: number;
}

/** Los botones de anotar de cada deporte: el tipo es el mismo que usa G22 (y sus placas). */
export const SCORING: Record<ManualSport, ScoringButton[]> = {
  rugby: [
    { type: 'try', label: 'Try', points: 5 },
    { type: 'conversion', label: 'Conversión', points: 2 },
    { type: 'penalty_goal', label: 'Penal', points: 3 },
    { type: 'drop_goal', label: 'Drop', points: 3 },
    { type: 'penalty_try', label: 'Try penal', points: 7 },
  ],
  futbol: [{ type: 'goal', label: 'Gol', points: 1 }],
  hockey: [{ type: 'goal', label: 'Gol', points: 1 }],
  basquet: [
    { type: 'point_1', label: 'Libre', points: 1 },
    { type: 'point_2', label: 'Doble', points: 2 },
    { type: 'point_3', label: 'Triple', points: 3 },
  ],
  otro: [{ type: 'point', label: 'Punto', points: 1 }],
};

export const CARD_TYPES = ['yellow_card', 'red_card'] as const;

const DEFAULT_HOME: ManualTeam = { name: 'Local', short: 'LOC', color: '#00a365', logo: null, score: 0, players: [] };
const DEFAULT_AWAY: ManualTeam = { name: 'Visitante', short: 'VIS', color: '#f2f2f2', logo: null, score: 0, players: [] };

export function defaultManualState(kind: 'titular'): ManualHeadlineState;
export function defaultManualState(kind: 'sponsors'): ManualSponsorsState;
export function defaultManualState(kind: 'marcador'): ManualScoreState;
export function defaultManualState(kind: ManualKind): ManualState;
export function defaultManualState(kind: ManualKind): ManualState {
  if (kind === 'sponsors') return defaultSponsorsState();
  if (kind === 'titular') {
    return {
      visible: false,
      style: 'noticiero',
      items: [{ id: 'h1', kicker: 'G22 SCORES', title: 'Escribí acá el primer titular', subtitle: '' }],
      current: 0,
      rotate: 0,
      ticker: '',
    };
  }
  return {
    visible: true,
    title: '',
    sport: 'rugby',
    status: 'previa',
    period: '1T',
    home: { ...DEFAULT_HOME, players: [] },
    away: { ...DEFAULT_AWAY, players: [] },
    clock: { running: false, base: 0, startedAt: null, countdown: false, limit: 40 * 60 },
    sinBin: 10 * 60,
    autoShot: CONVERSION_SECONDS,
    shot: null,
    events: [],
    gameId: 'g1',
    queue: [],
    link: null,
    stats: [],
    statsAuto: true,
    showLineups: true,
    showStats: true,
    tv: defaultTvState(),
  };
}

/* ─── saneo de lo que manda el panel ─── */

type Rec = Record<string, unknown>;

function rec(value: unknown): Rec {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Rec) : {};
}

function text(value: unknown, max: number, fallback = ''): string {
  // Sin caracteres de control: al aire no aparece basura.
  return typeof value === 'string' ? value.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max) : fallback;
}

function int(value: unknown, min: number, max: number, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, Math.trunc(parsed))) : fallback;
}

/** Solo imágenes por https o rutas del propio sitio: nada de `javascript:` ni base64. */
export function safeImageUrl(value: unknown): string | null {
  const raw = text(value, 500);
  if (!raw) return null;
  if (raw.startsWith('/') && !raw.startsWith('//')) return raw;
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

function readPlayers(raw: unknown, fallback: string[]): string[] {
  if (raw === undefined) return fallback;
  const list = Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split('\n') : [];
  return list.map((item) => text(item, 40)).filter(Boolean).slice(0, 40);
}

function mergeTeam(prev: ManualTeam, patch: unknown): ManualTeam {
  const source = rec(patch);
  const name = source.name === undefined ? prev.name : (text(source.name, 40) || prev.name);
  return {
    name,
    short: (source.short === undefined ? prev.short : text(source.short, 16) || name.slice(0, 3)).toUpperCase(),
    color: source.color === undefined ? prev.color : normalizeHex(text(source.color, 9)),
    logo: source.logo === undefined ? prev.logo : safeImageUrl(source.logo),
    score: source.score === undefined ? prev.score : int(source.score, 0, 999, prev.score),
    players: readPlayers(source.players, prev.players),
  };
}

function readClock(raw: unknown): ManualClock {
  const clock = rec(raw);
  return {
    running: Boolean(clock.running),
    base: int(clock.base, 0, 24 * 3600, 0),
    startedAt: typeof clock.startedAt === 'string' && Number.isFinite(Date.parse(clock.startedAt)) ? clock.startedAt : null,
    countdown: Boolean(clock.countdown),
    limit: int(clock.limit, 0, 24 * 3600, 40 * 60),
  };
}

function readEvents(raw: unknown): ManualEvent[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => rec(item))
    .filter((item) => (item.team === 'home' || item.team === 'away') && typeof item.type === 'string')
    .slice(-60)
    .map((item, index) => ({
      id: text(item.id, 40) || `e${index}`,
      type: text(item.type, 30),
      team: item.team as 'home' | 'away',
      player: text(item.player, 40) || null,
      at: int(item.at, 0, 24 * 3600, 0),
      points: int(item.points, -99, 99, 0),
      ...(typeof item.bin === 'number' ? { bin: int(item.bin, -24 * 3600, 24 * 3600, 0) } : null),
    }));
}

function readItems(raw: unknown): HeadlineItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 30).map((item, index) => {
    const source = rec(item);
    return {
      id: text(source.id, 40) || `h${index + 1}`,
      kicker: text(source.kicker, 40),
      title: text(source.title, 140),
      subtitle: text(source.subtitle, 200),
    };
  });
}

const SPORTS: ManualSport[] = ['rugby', 'futbol', 'hockey', 'basquet', 'otro'];

const MATCH_ID_RE = /^[A-Za-z0-9_:.-]{1,80}$/;

function readScorePair(raw: unknown): { home: number; away: number } | null {
  const source = rec(raw);
  if (source.home === undefined || source.away === undefined) return null;
  return { home: int(source.home, 0, 999, 0), away: int(source.away, 0, 999, 0) };
}

/** `null` desvincula; un objeto mezcla sobre el vínculo anterior. */
function readLink(prev: ManualLink | null, raw: unknown): ManualLink | null {
  if (raw === undefined) return prev;
  if (raw === null) return null;
  const source = rec(raw);
  const matchId = source.matchId === undefined ? prev?.matchId : text(source.matchId, 80);
  if (!matchId || !MATCH_ID_RE.test(matchId)) return null;
  // Otro partido arranca sin corrección.
  const sameMatch = prev?.matchId === matchId;
  const seen = source.seen === undefined ? (sameMatch ? prev?.seen ?? null : null) : readScorePair(source.seen);
  return { matchId, seen };
}

/**
 * Qué resultado va al aire: el de G22 o el corregido a mano (ver `ManualLink`).
 * Sin vínculo o sin el dato de G22 todavía, el cargado a mano.
 */
export function resolveLinkedScore(
  state: Pick<ManualScoreState, 'home' | 'away' | 'link'>,
  g22: { home: number; away: number } | null,
): { home: number; away: number; source: 'manual' | 'g22' | 'corregido' } {
  const manual = { home: state.home.score, away: state.away.score };
  if (!state.link) return { ...manual, source: 'manual' };
  if (!g22) return { ...manual, source: state.link.seen ? 'corregido' : 'manual' };
  const seen = state.link.seen;
  if (seen && seen.home === g22.home && seen.away === g22.away) return { ...manual, source: 'corregido' };
  return { ...g22, source: 'g22' };
}

/**
 * Antes de corregir: el resultado que se ve pasa a ser el cargado a mano, y se
 * anota cómo estaba G22. Desde ahí, anotar o deshacer suma sobre lo que se ve.
 */
export function rebaseOnG22(state: ManualScoreState, g22: { home: number; away: number } | null): ManualScoreState {
  if (!state.link || !g22) return state;
  const shown = resolveLinkedScore(state, g22);
  return {
    ...state,
    home: { ...state.home, score: shown.home },
    away: { ...state.away, score: shown.away },
    link: { ...state.link, seen: { home: g22.home, away: g22.away } },
  };
}

/** Lo que manda el panel junto a una corrección: cómo ve el resultado de G22. */
export function parseG22Score(raw: unknown): { home: number; away: number } | null {
  return readScorePair(raw);
}

/** El estado guardado, leído con tolerancia (una fila vieja o rota no tumba el overlay). */
export function readManualState(kind: 'titular', raw: unknown): ManualHeadlineState;
export function readManualState(kind: 'sponsors', raw: unknown): ManualSponsorsState;
export function readManualState(kind: 'marcador', raw: unknown): ManualScoreState;
export function readManualState(kind: ManualKind, raw: unknown): ManualState;
export function readManualState(kind: ManualKind, raw: unknown): ManualState {
  return mergeManualState(kind, raw, {});
}

/**
 * Mezcla lo que manda el panel sobre el estado guardado, campo por campo y
 * saneado. El reloj solo acepta `countdown` y `limit` desde acá, y los
 * eventos no se tocan: arrancar, corregir el tiempo, anotar y deshacer pasan
 * por las acciones (`applyClockAction`, `applyScoreAction`), con la hora del
 * servidor.
 */
export function mergeManualState(kind: ManualKind, current: unknown, patch: unknown): ManualState {
  const saved = rec(current);
  const incoming = rec(patch);

  if (kind === 'sponsors') return mergeSponsorsState(current, patch);

  if (kind === 'titular') {
    const defaults = defaultManualState('titular');
    // Las filas de la primera versión tenían un solo título suelto.
    const legacy = !Array.isArray(saved.items) && typeof saved.title === 'string'
      ? [{ id: 'h1', kicker: saved.kicker, title: saved.title, subtitle: saved.subtitle }]
      : null;
    const items = readItems(incoming.items ?? saved.items ?? legacy ?? defaults.items);
    const style = incoming.style ?? saved.style;
    return {
      visible: Boolean(incoming.visible ?? saved.visible ?? defaults.visible),
      style: style === 'persona' || style === 'tarjeta' ? style : 'noticiero',
      items: items.length ? items : defaults.items,
      current: int(incoming.current ?? saved.current, 0, Math.max(0, items.length - 1), 0),
      rotate: int(incoming.rotate ?? saved.rotate, 0, 600, 0),
      ticker: text(incoming.ticker ?? saved.ticker, 400),
    };
  }

  const defaults = defaultManualState('marcador');
  const prevHome = mergeTeam(defaults.home, saved.home);
  const prevAway = mergeTeam(defaults.away, saved.away);
  const clock = readClock(saved.clock ?? defaults.clock);
  const clockPatch = rec(incoming.clock);
  const status = incoming.status ?? saved.status;
  const sport = (incoming.sport ?? saved.sport) as ManualSport;
  return {
    visible: incoming.visible === undefined ? (saved.visible === undefined ? true : Boolean(saved.visible)) : Boolean(incoming.visible),
    title: text(incoming.title ?? saved.title, 60),
    sport: SPORTS.includes(sport) ? sport : 'rugby',
    status: status === 'vivo' || status === 'final' ? status : 'previa',
    period: text(incoming.period ?? saved.period, 12) || '1T',
    home: mergeTeam(prevHome, incoming.home),
    away: mergeTeam(prevAway, incoming.away),
    clock: {
      ...clock,
      countdown: clockPatch.countdown === undefined ? clock.countdown : Boolean(clockPatch.countdown),
      limit: clockPatch.limit === undefined ? clock.limit : int(clockPatch.limit, 0, 24 * 3600, clock.limit),
    },
    sinBin: int(incoming.sinBin ?? saved.sinBin ?? defaults.sinBin, 0, 3600, defaults.sinBin),
    autoShot: int(incoming.autoShot ?? saved.autoShot ?? defaults.autoShot, 0, 600, defaults.autoShot),
    // El shot clock solo se mueve con su acción (`applyShotAction`), con la hora del servidor.
    shot: readShotClock(saved.shot),
    events: readEvents(saved.events),
    // Los partidos en espera solo se mueven con su acción (`applyGameAction`).
    gameId: text(saved.gameId, 40) || 'g1',
    queue: readQueue(saved.queue),
    link: readLink(readLink(null, saved.link), incoming.link),
    stats: readStatRows(incoming.stats ?? saved.stats),
    statsAuto: flag(incoming.statsAuto ?? saved.statsAuto, true),
    showLineups: flag(incoming.showLineups ?? saved.showLineups, true),
    showStats: flag(incoming.showStats ?? saved.showStats, true),
    // La escena al aire solo se mueve con su acción (`applyTvAction`), con la hora del servidor.
    tv: mergeTvState(saved.tv, incoming.tv),
  };
}

/** Un sí/no guardado; sin dato, el valor por defecto (las filas viejas no lo tienen). */
function flag(value: unknown, fallback: boolean): boolean {
  return value === undefined ? fallback : Boolean(value);
}

function readGame(raw: unknown, fallbackId: string): ManualGame {
  const game = rec(raw);
  const defaults = defaultManualState('marcador');
  const sport = game.sport as ManualSport;
  const status = game.status;
  return {
    id: text(game.id, 40) || fallbackId,
    title: text(game.title, 60),
    sport: SPORTS.includes(sport) ? sport : 'rugby',
    status: status === 'vivo' || status === 'final' ? status : 'previa',
    period: text(game.period, 12) || '1T',
    home: mergeTeam(defaults.home, game.home),
    away: mergeTeam(defaults.away, game.away),
    clock: readClock(game.clock ?? defaults.clock),
    events: readEvents(game.events),
    link: readLink(null, game.link),
    stats: readStatRows(game.stats),
  };
}

function readQueue(raw: unknown): ManualGame[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  return raw.slice(0, MAX_GAMES - 1).map((item, index) => readGame(item, `q${index}`)).filter((game) => {
    if (seen.has(game.id)) return false;
    seen.add(game.id);
    return true;
  });
}

/* ─── varios partidos en un marcador ─── */

export type GameFields = { title?: unknown; sport?: unknown; home?: unknown; away?: unknown };

export type GameAction =
  | { add: GameFields }
  | { switch: string }
  | { remove: string }
  | { update: GameFields & { id: string } };

export function parseGameAction(raw: unknown): GameAction | null {
  const action = rec(raw);
  if (typeof action.switch === 'string' && action.switch) return { switch: action.switch.slice(0, 40) };
  if (typeof action.remove === 'string' && action.remove) return { remove: action.remove.slice(0, 40) };
  if (action.add !== undefined) return { add: rec(action.add) };
  const update = rec(action.update);
  if (typeof update.id === 'string' && update.id) return { update: { ...update, id: update.id.slice(0, 40) } };
  return null;
}

/** El partido al aire, como partido guardado. El reloj queda PARADO donde estaba. */
function activeGame(state: ManualScoreState, nowMs: number): ManualGame {
  const elapsed = manualElapsed(state.clock, nowMs);
  return {
    id: state.gameId,
    title: state.title,
    sport: state.sport,
    status: state.status,
    period: state.period,
    home: state.home,
    away: state.away,
    clock: { ...state.clock, running: false, startedAt: null, base: elapsed },
    events: state.events,
    link: state.link,
    stats: state.stats,
  };
}

/** Un equipo nuevo con nombre y sin sigla: la sigla sale del nombre (no queda "LOC"). */
function withShort(raw: unknown): unknown {
  const team = rec(raw);
  return team.name !== undefined && team.short === undefined ? { ...team, short: '' } : raw;
}

function withFields(game: ManualGame, fields: GameFields): ManualGame {
  const sport = fields.sport as ManualSport;
  return {
    ...game,
    title: fields.title === undefined ? game.title : text(fields.title, 60),
    sport: SPORTS.includes(sport) ? sport : game.sport,
    home: mergeTeam(game.home, withShort(fields.home)),
    away: mergeTeam(game.away, withShort(fields.away)),
  };
}

/**
 * Agregar, editar, sacar y PASAR AL AIRE otro partido del marcador. Al pasar,
 * el que estaba al aire vuelve al final de la fila con su reloj parado, y el shot clock se apaga. Los resultados y eventos de cada
 * partido viajan con él: volver a uno lo deja como estaba.
 */
export function applyGameAction(state: ManualScoreState, action: GameAction, nowMs: number): ManualScoreState {
  if ('add' in action) {
    if (state.queue.length >= MAX_GAMES - 1) return state;
    const defaults = defaultManualState('marcador');
    const fresh: ManualGame = withFields({
      id: `g${nowMs.toString(36)}${state.queue.length}`,
      title: state.title,
      sport: state.sport,
      status: 'previa',
      period: '1T',
      home: { ...defaults.home, players: [] },
      away: { ...defaults.away, players: [] },
      clock: { ...defaults.clock, countdown: state.clock.countdown, limit: state.clock.limit },
      events: [],
      link: null,
      stats: [],
    }, action.add);
    return { ...state, queue: [...state.queue, fresh] };
  }
  if ('remove' in action) return { ...state, queue: state.queue.filter((game) => game.id !== action.remove) };
  if ('update' in action) {
    return { ...state, queue: state.queue.map((game) => (game.id === action.update.id ? withFields(game, action.update) : game)) };
  }
  const incoming = state.queue.find((game) => game.id === action.switch);
  if (!incoming) return state;
  const outgoing = activeGame(state, nowMs);
  return {
    ...state,
    title: incoming.title,
    sport: incoming.sport,
    status: incoming.status,
    period: incoming.period,
    home: incoming.home,
    away: incoming.away,
    clock: incoming.clock,
    events: incoming.events,
    link: incoming.link,
    stats: incoming.stats,
    gameId: incoming.id,
    shot: null,
    // Lo que estaba al aire era del partido que sale.
    tv: { ...state.tv, scene: null },
    // El que sale va al FINAL de la fila: el primero de la fila es siempre el que sigue.
    queue: [...state.queue.filter((game) => game.id !== incoming.id), outgoing],
  };
}

/* ─── reloj ─── */

export type ClockAction = 'start' | 'pause' | 'reset' | { set: number } | { adjust: number };

export function parseClockAction(raw: unknown): ClockAction | null {
  if (raw === 'start' || raw === 'pause' || raw === 'reset') return raw;
  const source = rec(raw);
  const set = Number(source.set);
  if (source.set !== undefined && Number.isFinite(set)) return { set };
  const adjust = Number(source.adjust);
  if (source.adjust !== undefined && Number.isFinite(adjust)) return { adjust: Math.max(-3600, Math.min(3600, adjust)) };
  return null;
}

/** Segundos transcurridos del reloj, a la hora del servidor `nowMs`. */
export function manualElapsed(clock: ManualClock, nowMs: number): number {
  if (!clock.running || !clock.startedAt) return clock.base;
  const started = Date.parse(clock.startedAt);
  return Number.isFinite(started) ? clock.base + Math.max(0, Math.floor((nowMs - started) / 1000)) : clock.base;
}

/**
 * Corregir el reloj no cambia lo que lleva cumplido un amonestado: el reloj
 * salta, su cuenta sigue donde estaba. Y una que ya terminó no vuelve a
 * aparecer al poner 40:00 para el segundo tiempo.
 */
function keepSinBins(state: ManualScoreState, before: number, after: number): ManualEvent[] {
  if (before === after || !state.sinBin) return state.events;
  return state.events.map((event) => {
    if (event.type !== 'yellow_card') return event;
    const served = Math.min(state.sinBin, Math.max(0, before - (event.bin ?? event.at)));
    return { ...event, bin: after - served };
  });
}

export function applyClockAction(state: ManualScoreState, action: ClockAction, nowMs: number): ManualScoreState {
  const clock = { ...state.clock };
  const before = manualElapsed(state.clock, nowMs);
  if (action === 'start') {
    if (!clock.running) {
      clock.running = true;
      clock.startedAt = new Date(nowMs).toISOString();
    }
  } else if (action === 'pause') {
    clock.base = manualElapsed(clock, nowMs);
    clock.running = false;
    clock.startedAt = null;
  } else if (action === 'reset') {
    clock.base = 0;
    clock.running = false;
    clock.startedAt = null;
  } else {
    // Fijar o corregir: el tiempo nuevo arranca a correr desde ahora.
    const target = 'set' in action ? action.set : before + action.adjust;
    const base = 'set' in action ? target : clock.base + action.adjust;
    if ('adjust' in action && clock.running && target >= 0 && base >= 0) {
      // Sumar o restar segundos no toca el pulso: el próximo segundo cae cuando iba a caer.
      clock.base = Math.min(24 * 3600, Math.trunc(base));
    } else {
      clock.base = Math.max(0, Math.min(24 * 3600, Math.trunc(target)));
      clock.startedAt = clock.running ? new Date(nowMs).toISOString() : null;
    }
  }
  const moved = action !== 'start' && action !== 'pause';
  return { ...state, clock, events: moved ? keepSinBins(state, before, manualElapsed(clock, nowMs)) : state.events };
}

/* ─── anotar y deshacer ─── */

export type ScoreAction =
  /** `id` lo pone el panel: lo que muestra al tocar ya se puede borrar, y un reintento no suma dos veces. */
  | { event: { team: 'home' | 'away'; type: string; player?: string | null; id?: string } }
  | { undo: string | true };

const EVENT_ID_RE = /^m[a-z0-9]{6,39}$/;

export function parseScoreAction(raw: unknown): ScoreAction | null {
  const source = rec(raw);
  const event = rec(source.event);
  if ((event.team === 'home' || event.team === 'away') && typeof event.type === 'string') {
    const id = text(event.id, 40);
    return { event: { team: event.team, type: text(event.type, 30), player: text(event.player, 40) || null, ...(EVENT_ID_RE.test(id) ? { id } : null) } };
  }
  if (source.undo === true || typeof source.undo === 'string') return { undo: source.undo === true ? true : text(source.undo, 40) };
  return null;
}

/** El id de un tanto o una tarjeta. */
export const newEventId = (nowMs: number) => `m${nowMs.toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function pointsFor(sport: ManualSport, type: string): number {
  return SCORING[sport].find((button) => button.type === type)?.points ?? 0;
}

/**
 * Anotar: suma los puntos del tipo (Try = 5 en rugby), registra quién lo hizo
 * en el segundo de juego actual y deja el evento para que salga la placa.
 * Deshacer: saca el evento (el último, o uno por id) y resta lo que sumó.
 */
export function applyScoreAction(state: ManualScoreState, action: ScoreAction, nowMs: number): ManualScoreState {
  if ('event' in action) {
    const { team, type, player } = action.event;
    if (action.event.id && state.events.some((event) => event.id === action.event.id)) return state;
    const isCard = (CARD_TYPES as readonly string[]).includes(type);
    const points = isCard ? 0 : pointsFor(state.sport, type);
    if (!isCard && points === 0) return state;
    const event: ManualEvent = {
      id: action.event.id ?? newEventId(nowMs),
      type,
      team,
      player: player ?? null,
      at: manualElapsed(state.clock, nowMs),
      points,
    };
    // Try: arranca el shot clock con el tiempo elegido. Cargar la patada (conversión,
    // penal o drop) lo corta; la errada se corta desde el panel con «fallida».
    let shot = state.shot;
    if (type === 'try' && state.sport === 'rugby' && state.autoShot > 0) {
      shot = startShot(nowMs, { label: SHOT_LABEL, seconds: state.autoShot, team, source: event.id });
    } else if (endsShot(type)) {
      shot = null;
    }
    return {
      ...state,
      [team]: { ...state[team], score: Math.min(999, state[team].score + points) },
      shot,
      events: [...state.events, event].slice(-60),
    };
  }
  const index = action.undo === true ? state.events.length - 1 : state.events.findIndex((event) => event.id === action.undo);
  if (index < 0) return state;
  const removed = state.events[index];
  return {
    ...state,
    [removed.team]: { ...state[removed.team], score: Math.max(0, state[removed.team].score - removed.points) },
    // Deshacer el try que la arrancó saca también la cuenta de la conversión.
    shot: state.shot?.source === removed.id ? null : state.shot,
    events: state.events.filter((_, i) => i !== index),
  };
}

/* ─── shot clock ─── */

export type ShotAction =
  | { start: { label: string; seconds: number; team: 'home' | 'away' | null } }
  | 'pause' | 'resume' | 'stop';

export function parseShotAction(raw: unknown): ShotAction | null {
  if (raw === 'pause' || raw === 'resume' || raw === 'stop') return raw;
  const start = rec(rec(raw).start);
  const seconds = Number(start.seconds);
  if (!Number.isFinite(seconds) || seconds < 1) return null;
  return {
    start: {
      label: shotLabel(start.label),
      seconds: Math.min(3600, Math.trunc(seconds)),
      team: start.team === 'home' || start.team === 'away' ? start.team : null,
    },
  };
}

export function applyShotAction(state: ManualScoreState, action: ShotAction, nowMs: number): ManualScoreState {
  if (action === 'stop') return { ...state, shot: null };
  if (action === 'pause') return state.shot ? { ...state, shot: pauseShot(state.shot, nowMs) } : state;
  if (action === 'resume') return state.shot ? { ...state, shot: resumeShot(state.shot, nowMs) } : state;
  return { ...state, shot: startShot(nowMs, action.start) };
}

/* ─── al aire ─── */

/**
 * El marcador manual con la forma de un partido, para dibujarlo con las mismas
 * piezas (marcador de esquina, franja, zócalo, tarjeta) y con las mismas
 * placas: cada tanto cargado con su jugador sale como "TRY · Juan Pérez".
 * `offsetMs` = hora del servidor − hora local.
 */
export function manualToOverlayMatch(id: string, state: ManualScoreState, offsetMs: number): OverlayMatch {
  const phase = state.status === 'vivo' ? 'live' : state.status === 'final' ? 'final' : 'scheduled';
  const events: OverlayEvent[] = state.events.map((event, order) => ({
    id: event.id,
    type: event.type,
    team: event.team,
    player: event.player,
    minute: Math.floor(event.at / 60) + 1,
    detail: '',
    order,
  }));
  const cards = (side: 'home' | 'away'): ManualCard[] => state.events
    .filter((event) => event.team === side && (event.type === 'yellow_card' || event.type === 'red_card'))
    .map((event) => ({ type: event.type === 'yellow_card' ? 'yellow' : 'red', at: event.bin ?? event.at }));
  return {
    id,
    phase,
    rawStatus: state.status,
    sportRef: state.sport === 'futbol' ? 'football' : state.sport === 'hockey' ? 'field-hockey' : state.sport === 'rugby' ? 'rugby' : null,
    clock: null,
    legacyClock: null,
    providerTime: null,
    dateTime: null,
    tournament: state.title ? { name: state.title, logo: null } : null,
    round: null,
    context: null,
    // El marcador manual SIEMPRE muestra los números: en la previa van 0-0.
    home: { name: state.home.name, short: state.home.short, logo: state.home.logo, color: state.home.color, score: state.home.score },
    away: { name: state.away.name, short: state.away.short, logo: state.away.logo, color: state.away.color, score: state.away.score },
    events,
    manual: {
      period: state.period,
      clock: state.clock,
      offsetMs,
      cards: { home: cards('home'), away: cards('away') },
      sinBin: state.sinBin,
      shot: state.shot,
      gameId: state.gameId,
      quiet: !state.link,
    },
  };
}

/* ─── un pedido del panel, entero ─── */

export type ManualPatch = { state?: unknown; clock?: unknown; score?: unknown; shot?: unknown; game?: unknown; g22?: unknown; tv?: unknown; /** Cuándo se tocó, con la hora del servidor (`tapTime`). */ at?: unknown };

/**
 * Lo que hace UN pedido del panel sobre el estado, en el mismo orden en el
 * servidor y en el panel: el servidor lo guarda; el panel lo aplica al tocar,
 * sin esperar la respuesta (un try suma en el mismo cuadro en que se toca), y
 * después se queda con lo que devuelve el servidor.
 */
export function applyManualPatch(kind: ManualKind, current: unknown, patch: ManualPatch, nowMs: number): ManualState {
  let base: unknown = current;
  // Corrección sobre un marcador vinculado a G22: primero, lo que se ve pasa a
  // ser lo cargado a mano (con cómo estaba G22), y recién ahí se aplica el cambio.
  const g22 = kind === 'marcador' ? parseG22Score(patch.g22) : null;
  if (g22) base = rebaseOnG22(readManualState('marcador', current), g22);
  let state = mergeManualState(kind, base, patch.state ?? {});
  if (kind !== 'marcador') return state;
  // Pasar a otro partido va PRIMERO: lo demás del pedido cae sobre el que entra.
  const gameAction = parseGameAction(patch.game);
  if (gameAction) state = applyGameAction(state as ManualScoreState, gameAction, nowMs);
  const clockAction = parseClockAction(patch.clock);
  if (clockAction) state = applyClockAction(state as ManualScoreState, clockAction, nowMs);
  // El tanto se registra DESPUÉS de mover el reloj: queda en el segundo correcto.
  const scoreAction = parseScoreAction(patch.score);
  if (scoreAction) state = applyScoreAction(state as ManualScoreState, scoreAction, nowMs);
  const shotAction = parseShotAction(patch.shot);
  if (shotAction) state = applyShotAction(state as ManualScoreState, shotAction, nowMs);
  const tvAction = parseTvAction(patch.tv);
  if (tvAction) state = { ...(state as ManualScoreState), tv: applyTvAction((state as ManualScoreState).tv, tvAction, nowMs) };
  return state;
}

/** Qué título del noticiero está al aire: el elegido, o el que toca si rotan solos. */
export function currentHeadline(state: ManualHeadlineState, serverNowMs: number): { item: HeadlineItem; index: number } {
  const count = state.items.length;
  const index = state.rotate > 0 && count > 1
    ? Math.floor(serverNowMs / (state.rotate * 1000)) % count
    : Math.min(state.current, count - 1);
  return { item: state.items[index], index };
}
