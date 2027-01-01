/**
 * TRANSMISIÓN COMPLETA: un solo overlay con todas las gráficas de un partido,
 * dibujadas en la misma familia (marcador, anuncios, formaciones, tabla, TMO…).
 *
 * Qué está en pantalla lo decide, en este orden:
 *   1. lo que el productor manda desde el panel (`TvState.scene`);
 *   2. si no mandó nada, el programa automático de ese momento del partido
 *      (previa, entretiempo, final), que rota solo por lo que haya cargado;
 *   3. si no, el marcador y los anuncios de cada tanto o tarjeta.
 *
 * Puro: sin React ni Supabase. Lo usan el servidor (saneo y hora), el panel y
 * el overlay.
 */
import type { OverlayEvent, OverlaySide } from './matchOverlayModel.ts';
import { safeImageUrl } from './safeImage.ts';
import { MAX_FACTS, noticeSeconds, readFacts, type NoticeFact } from './tvNotice.ts';
import { MAX_CARD_FACTS, MAX_ROW_PLAYERS, readCompareRows, readPlayers, type TvCompareRow, type TvPlayer } from './tvPlayers.ts';
import { readSteps, stepsSeconds, type TvStep } from './tvSequence.ts';
import { isGoalKickAttemptEvent, isGoalKickMade } from '../matchEventStats.ts';

/* ─── familias ─── */

export const TV_FAMILIES = ['poster', 'escudos', 'linea', 'apilado', 'capsula', 'cristal', 'neon', 'retro', 'claro', 'bloques', 'diamante', 'cinta',
  'bruma', 'fichas', 'medallon', 'alas', 'rayas', 'suelto'] as const;
export type TvFamily = (typeof TV_FAMILIES)[number];

export const TV_FAMILY_LABELS: Record<TvFamily, { label: string; hint: string }> = {
  poster: { label: 'Póster', hint: 'Mitades inclinadas en el color de cada club, con el escudo gigante de fondo.' },
  escudos: { label: 'Escudos', hint: 'Los escudos enteros, saliendo de la barra.' },
  linea: { label: 'Línea', hint: 'Fina y oscura: el color del club es un filete.' },
  apilado: { label: 'Apilado', hint: 'Un club arriba del otro, en la esquina. Es el que menos cancha tapa.' },
  capsula: { label: 'Cápsula', hint: 'Redondeada, con los escudos en círculos blancos.' },
  cristal: { label: 'Cristal', hint: 'Oscura y translúcida: la jugada se ve por detrás.' },
  neon: { label: 'Neón', hint: 'Negra, con el contorno encendido en el color de cada club.' },
  retro: { label: 'Retro', hint: 'Papel crema y números de tablero viejo.' },
  claro: { label: 'Claro', hint: 'Blanca y limpia. Se lee bien a pleno sol.' },
  bloques: { label: 'Bloques', hint: 'Siglas y números enormes. Se lee en un celular chico.' },
  diamante: { label: 'Diamante', hint: 'Barra angosta con el resultado en un hexágono que sobresale.' },
  cinta: { label: 'Cinta', hint: 'De punta a punta de la pantalla. Queda mejor abajo.' },
  bruma: { label: 'Bruma', hint: 'Luces difusas y grano de cine en el color de cada club. En las pantallas grandes, la palabra pasa enorme por detrás.' },
  fichas: { label: 'Fichas', hint: 'Dos fichas con sigla, escudo y número, y el reloj en su propia ficha.' },
  medallon: { label: 'Medallón', hint: 'El logo del torneo en un círculo, con los números más grandes que la barra.' },
  alas: { label: 'Alas', hint: 'Curva hacia las puntas, con el reloj en una pestaña arriba.' },
  rayas: { label: 'Rayas', hint: 'Negra y veloz, con rayas inclinadas en el color de cada club.' },
  suelto: { label: 'Suelto', hint: 'Sin barra: escudos y números directamente sobre la cancha.' },
};

/**
 * Cómo se arma el marcador: `mitades` lleva cada resultado al lado de su club,
 * `centro` los dos juntos en el medio, `barra` todo corrido con el logo adelante.
 */
export type TvLayout = 'mitades' | 'centro' | 'barra';
export const TV_FAMILY_LAYOUT: Record<TvFamily, TvLayout> = {
  poster: 'mitades', escudos: 'centro', linea: 'barra', apilado: 'mitades', capsula: 'centro', cristal: 'centro',
  neon: 'mitades', retro: 'centro', claro: 'centro', bloques: 'mitades', diamante: 'centro', cinta: 'barra',
  bruma: 'centro', fichas: 'mitades', medallon: 'centro', alas: 'centro', rayas: 'mitades', suelto: 'centro',
};

/** Las que llevan siempre la sigla: con el nombre entero perderían la forma. */
export const TV_SHORT_NAMES: ReadonlySet<TvFamily> = new Set<TvFamily>(['bloques', 'fichas', 'suelto']);

export function readFamily(raw: unknown): TvFamily {
  return TV_FAMILIES.includes(raw as TvFamily) ? (raw as TvFamily) : 'poster';
}

/* ─── escenas ─── */

export type TvSceneId =
  | 'presentacion' | 'local' | 'visita' | 'cuenta'
  | 'tmo' | 'cambio' | 'jugador' | 'rotulo' | 'cortina'
  | 'estadisticas' | 'tabla' | 'goleadores' | 'fecha' | 'entretiempo' | 'final'
  | 'datosLocal' | 'datosVisita' | 'duelo' | 'placa' | 'festejo' | 'secuencia' | 'aviso'
  | 'canchaLocal' | 'canchaVisita' | 'comparar' | 'titulares' | 'ficha' | 'torreTabla' | 'torreFecha' | 'marco' | 'etiqueta';

export interface TvSceneDef {
  id: TvSceneId;
  label: string;
  /** Segundos al aire si no se elige otra cosa (0 = queda hasta que la saquen). */
  seconds: number;
  /**
   * `plena` tapa la jugada y esconde el marcador. El resto convive con él: `zocalo` y `fila` van
   * abajo, `colgado` sale del marcador y `costado` ocupa el lado que el marcador deja libre.
   */
  layout: 'plena' | 'zocalo' | 'fila' | 'cortina' | 'colgado' | 'costado';
  needs?: 'torneo' | 'local' | 'visita';
}

export const TV_SCENES: readonly TvSceneDef[] = [
  { id: 'presentacion', label: 'Presentación', seconds: 12, layout: 'plena' },
  { id: 'local', label: 'Formación local', seconds: 15, layout: 'plena', needs: 'local' },
  { id: 'visita', label: 'Formación visitante', seconds: 15, layout: 'plena', needs: 'visita' },
  { id: 'cuenta', label: 'Cuenta regresiva', seconds: 0, layout: 'plena' },
  { id: 'tmo', label: 'TMO', seconds: 0, layout: 'zocalo' },
  { id: 'cambio', label: 'Cambio', seconds: 8, layout: 'zocalo' },
  { id: 'jugador', label: 'Figura', seconds: 10, layout: 'zocalo' },
  { id: 'rotulo', label: 'Rótulo', seconds: 8, layout: 'zocalo' },
  { id: 'cortina', label: 'Cortina', seconds: 2, layout: 'cortina' },
  { id: 'estadisticas', label: 'Estadísticas', seconds: 15, layout: 'plena' },
  { id: 'tabla', label: 'Tabla', seconds: 15, layout: 'plena', needs: 'torneo' },
  { id: 'goleadores', label: 'Goleadores', seconds: 12, layout: 'plena', needs: 'torneo' },
  { id: 'fecha', label: 'Otros partidos', seconds: 15, layout: 'plena', needs: 'torneo' },
  { id: 'entretiempo', label: 'Entretiempo', seconds: 0, layout: 'plena' },
  { id: 'final', label: 'Final', seconds: 0, layout: 'plena' },
  { id: 'datosLocal', label: 'Datos del local', seconds: 10, layout: 'plena', needs: 'torneo' },
  { id: 'datosVisita', label: 'Datos del visitante', seconds: 10, layout: 'plena', needs: 'torneo' },
  { id: 'duelo', label: 'Mano a mano', seconds: 12, layout: 'plena', needs: 'torneo' },
  { id: 'placa', label: 'Placa', seconds: 6, layout: 'plena' },
  { id: 'festejo', label: 'Tanto', seconds: 3, layout: 'cortina' },
  { id: 'secuencia', label: 'Secuencia', seconds: 0, layout: 'plena' },
  { id: 'aviso', label: 'Aviso', seconds: 7, layout: 'colgado' },
  { id: 'canchaLocal', label: 'Local en la cancha', seconds: 15, layout: 'plena', needs: 'local' },
  { id: 'canchaVisita', label: 'Visitante en la cancha', seconds: 15, layout: 'plena', needs: 'visita' },
  { id: 'comparar', label: 'Comparar jugadores', seconds: 14, layout: 'plena' },
  { id: 'titulares', label: 'Jugadores en fila', seconds: 12, layout: 'fila' },
  { id: 'ficha', label: 'Ficha del jugador', seconds: 10, layout: 'plena' },
  { id: 'torreTabla', label: 'Tabla al costado', seconds: 20, layout: 'costado', needs: 'torneo' },
  { id: 'torreFecha', label: 'Partidos al costado', seconds: 20, layout: 'costado', needs: 'torneo' },
  { id: 'marco', label: 'Marco', seconds: 0, layout: 'plena' },
  { id: 'etiqueta', label: 'Etiqueta', seconds: 6, layout: 'colgado' },
];

const SCENE_BY_ID = new Map(TV_SCENES.map((scene) => [scene.id, scene]));
export const sceneDef = (id: TvSceneId): TvSceneDef => SCENE_BY_ID.get(id)!;

export type TvTone = 'espera' | 'si' | 'no';

/** Lo que el productor mandó al aire. */
export interface TvScene {
  id: TvSceneId;
  /** Hora del SERVIDOR en que salió: el panel y el overlay cuentan desde acá. */
  at: string;
  /** Segundos al aire; 0 = hasta que la saquen. En `cuenta`, lo que dura la cuenta. */
  seconds: number;
  team: OverlaySide | null;
  kicker: string;
  title: string;
  subtitle: string;
  /** TMO: revisando, a favor o en contra. */
  tone: TvTone;
  /** Solo en `secuencia`: las pantallas que van una atrás de la otra. */
  steps?: TvStep[];
  /** En `aviso` y `ficha`: la foto del jugador y sus datos. */
  photo?: string | null;
  facts?: NoticeFact[];
  /** En `comparar` (dos, uno de cada lado) y `titulares`. */
  players?: TvPlayer[];
  /** Solo en `comparar`. */
  rows?: TvCompareRow[];
}

export interface TvAuto {
  /** La placa de cada tanto y cada tarjeta. */
  anuncios: boolean;
  previa: boolean;
  entretiempo: boolean;
  final: boolean;
  /** Avisar cuando cambia el resultado de otro partido de la fecha. */
  otros: boolean;
}

export interface TvState {
  scene: TvScene | null;
  auto: TvAuto;
  /** De qué torneo salen tabla, goleadores y otros partidos (null = el del partido de G22). */
  tournament: { id: string; name: string } | null;
}

const DEFAULT_AUTO: TvAuto = { anuncios: true, previa: true, entretiempo: true, final: true, otros: true };

export function defaultTvState(): TvState {
  return { scene: null, auto: { ...DEFAULT_AUTO }, tournament: null };
}

/* ─── saneo ─── */

type Rec = Record<string, unknown>;
const rec = (value: unknown): Rec => (value && typeof value === 'object' && !Array.isArray(value) ? (value as Rec) : {});
const clip = (value: unknown, max: number) => (typeof value === 'string' ? value.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max) : '');
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function readSeconds(value: unknown, fallback: number): number {
  const parsed = Number(value);
  return value !== undefined && value !== null && Number.isFinite(parsed) ? Math.min(3600, Math.max(0, Math.trunc(parsed))) : fallback;
}

function readScene(raw: unknown, at: string | null): TvScene | null {
  const source = rec(raw);
  const def = SCENE_BY_ID.get(source.id as TvSceneId);
  const stamp = at ?? (typeof source.at === 'string' && Number.isFinite(Date.parse(source.at)) ? source.at : null);
  if (!def || !stamp) return null;
  const facts = def.id === 'aviso' || def.id === 'ficha' ? readFacts(source.facts, def.id === 'ficha' ? MAX_CARD_FACTS : MAX_FACTS) : null;
  const players = def.id === 'comparar' || def.id === 'titulares' ? readPlayers(source.players, def.id === 'comparar' ? 2 : MAX_ROW_PLAYERS) : null;
  const rows = def.id === 'comparar' ? readCompareRows(source.rows) : null;
  // Sin lo mínimo saldría una gráfica vacía.
  if (players && players.length < (def.id === 'comparar' ? 2 : 1)) return null;
  if (rows && !rows.length) return null;
  if ((def.id === 'ficha' || def.id === 'etiqueta') && !clip(source.title, 60)) return null;
  const seconds = readSeconds(source.seconds, facts && def.id === 'aviso' ? noticeSeconds(facts.length) : def.seconds);
  const steps = def.id === 'secuencia' ? readSteps(source.steps) : [];
  if (def.id === 'secuencia' && !steps.length) return null;
  return {
    id: def.id,
    at: stamp,
    // Una cuenta sin tiempo no cuenta nada: 5 minutos. La cortina dura siempre lo mismo.
    seconds: def.id === 'cortina' || def.id === 'festejo' ? def.seconds : steps.length ? stepsSeconds(steps) : def.id === 'cuenta' ? seconds || 300 : seconds,
    team: source.team === 'home' || source.team === 'away' ? source.team : null,
    kicker: clip(source.kicker, 40),
    title: clip(source.title, 60),
    subtitle: clip(source.subtitle, 80),
    tone: source.tone === 'si' || source.tone === 'no' ? source.tone : 'espera',
    ...(steps.length ? { steps } : null),
    ...(facts ? { facts, photo: safeImageUrl(source.photo) } : null),
    ...(players ? { players } : null),
    ...(rows ? { rows } : null),
  };
}

function readAuto(saved: unknown, patch: unknown): TvAuto {
  const before = rec(saved);
  const next = rec(patch);
  const pick = (key: keyof TvAuto) => {
    const value = next[key] ?? before[key];
    return value === undefined ? DEFAULT_AUTO[key] : Boolean(value);
  };
  return { anuncios: pick('anuncios'), previa: pick('previa'), entretiempo: pick('entretiempo'), final: pick('final'), otros: pick('otros') };
}

function readTournament(raw: unknown): TvState['tournament'] {
  const source = rec(raw);
  const id = clip(source.id, 40);
  return UUID_RE.test(id) ? { id, name: clip(source.name, 80) || 'Torneo' } : null;
}

/** El estado guardado más lo que manda el panel. La escena solo se mueve con `applyTvAction`. */
export function mergeTvState(saved: unknown, patch?: unknown): TvState {
  const before = rec(saved);
  const next = rec(patch);
  return {
    scene: readScene(before.scene, null),
    auto: readAuto(before.auto, next.auto),
    tournament: next.tournament === undefined ? readTournament(before.tournament) : readTournament(next.tournament),
  };
}

export type TvAction = { air: Rec } | 'stop';

export function parseTvAction(raw: unknown): TvAction | null {
  if (raw === 'stop') return 'stop';
  const air = rec(raw).air;
  return air !== undefined && SCENE_BY_ID.has(rec(air).id as TvSceneId) ? { air: rec(air) } : null;
}

export function applyTvAction(state: TvState, action: TvAction, nowMs: number): TvState {
  if (action === 'stop') return { ...state, scene: null };
  return { ...state, scene: readScene(action.air, new Date(nowMs).toISOString()) };
}

/* ─── qué está al aire ─── */

/** La cuenta regresiva se queda un momento en 0:00 antes de irse. */
const COUNTDOWN_LINGER_MS = 3_000;

/** La escena mandada a mano, si todavía no se cumplió su tiempo. */
export function liveScene(scene: TvScene | null, serverNowMs: number): TvScene | null {
  if (!scene) return null;
  if (scene.seconds === 0) return scene;
  const linger = scene.id === 'cuenta' ? COUNTDOWN_LINGER_MS : 0;
  return serverNowMs < Date.parse(scene.at) + scene.seconds * 1000 + linger ? scene : null;
}

/** Lo que falta de una cuenta regresiva: texto y parte que queda (1 → 0). */
export function countdownView(scene: TvScene, serverNowMs: number): { text: string; progress: number } {
  const left = Math.max(0, Date.parse(scene.at) + scene.seconds * 1000 - serverNowMs);
  const seconds = Math.ceil(left / 1000);
  return {
    text: `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`,
    progress: scene.seconds > 0 ? Math.min(1, left / (scene.seconds * 1000)) : 0,
  };
}

export type TvMoment = 'previa' | 'juego' | 'entretiempo' | 'final';

export type TvAvailable = Partial<Record<TvSceneId, boolean>>;

/** Los programas: qué rota en cada momento y cuántos segundos. `null` = solo el marcador. */
const PROGRAMS: Record<Exclude<TvMoment, 'juego'>, Array<[TvSceneId | null, number]>> = {
  previa: [['presentacion', 14], ['datosLocal', 10], ['datosVisita', 10], ['duelo', 12], ['local', 15], ['visita', 15], ['tabla', 14], ['goleadores', 12], [null, 12]],
  entretiempo: [['entretiempo', 16], ['estadisticas', 15], ['fecha', 14], ['tabla', 14], ['goleadores', 12], [null, 10]],
  final: [['final', 20], ['estadisticas', 15], ['tabla', 14], ['fecha', 14], [null, 10]],
};

/** Con fondo vivo no hay jugada que mostrar: durante el juego el resultado (`null`) alterna con el resto. */
const STANDALONE_GAME: Array<[TvSceneId | null, number]> = [[null, 40], ['estadisticas', 12], [null, 40], ['tabla', 12], [null, 40], ['fecha', 12]];

/**
 * Qué toca del programa automático. Cuenta desde `sinceMs` (cuando empezó ese
 * momento), así el entretiempo siempre abre con el resultado. Lo que no tiene
 * datos se saltea: nunca sale una tabla vacía.
 */
export function autoScene(moment: TvMoment, auto: TvAuto, available: TvAvailable, sinceMs: number, nowMs: number, standalone = false): TvSceneId | null {
  if (moment === 'juego' ? !standalone : !auto[moment]) return null;
  const source = moment === 'juego' ? STANDALONE_GAME : PROGRAMS[moment];
  // En la previa con fondo vivo no hay nada que dejar ver: el 0 a 0 no se muestra.
  const program = source.filter(([id]) => (id === null ? !(standalone && moment === 'previa') : available[id]));
  if (!program.some(([id]) => id !== null)) return null;
  const total = program.reduce((sum, [, seconds]) => sum + seconds, 0);
  let cursor = (Math.max(0, nowMs - sinceMs) / 1000) % total;
  for (const [id, seconds] of program) {
    if (cursor < seconds) return id;
    cursor -= seconds;
  }
  return null;
}

/* ─── eventos ─── */

/**
 * Un partido manual que sigue a uno de G22 tiene dos listas de eventos: la del
 * panel y la de G22. El mismo try puede estar en las dos (el productor lo cargó
 * antes que el planillero). Se cuenta UNA vez, con el id del panel —así no se
 * anuncia dos veces— y con el jugador de G22 si en el panel no se eligió.
 */
export function mergeLinkedEvents(manual: readonly OverlayEvent[], g22: readonly OverlayEvent[]): OverlayEvent[] {
  const pending = [...manual];
  const merged = g22.map((event) => {
    const index = pending.findIndex((own) => own.team === event.team && own.type === event.type);
    if (index < 0) return event;
    const [own] = pending.splice(index, 1);
    return { ...event, id: own.id, player: own.player ?? event.player };
  });
  return [...merged, ...pending].map((event, order) => ({ ...event, order }));
}

const samePlayer = (a: string | null, b: string | null) => Boolean(a && b && a.trim().toLowerCase() === b.trim().toLowerCase());

const TALLY: Record<string, string> = { try: 'try', goal: 'gol', penalty_goal: 'penal', drop_goal: 'drop', conversion: 'conversión', touchdown: 'touchdown' };
const FEMININE = new Set(['conversion']);

/** "2.º try en el partido", si ese jugador ya había hecho otro igual. Solo con datos cargados. */
export function playerTally(events: readonly OverlayEvent[], event: OverlayEvent): string | null {
  const noun = TALLY[event.type];
  if (!noun || !event.player) return null;
  const count = events.filter((other) =>
    other.type === event.type && other.team === event.team && samePlayer(other.player, event.player) && other.order <= event.order).length;
  return count > 1 ? `${count}.${FEMININE.has(event.type) ? 'ª' : 'º'} ${noun} en el partido` : null;
}

export interface ScorerLine {
  label: string;
  text: string;
}

const SCORER_GROUPS: Array<[string, string[]]> = [
  ['Tries', ['try', 'penalty_try']],
  ['Goles', ['goal']],
  ['Conversiones', ['conversion']],
  ['Penales', ['penalty_goal', 'penalty']],
  ['Drops', ['drop_goal']],
];

/** Quién anotó, por lado: "Tries · Pérez 8', 58' · Romero 39'". Sin nombre, el minuto solo. */
export function scorerLines(events: readonly OverlayEvent[], side: OverlaySide): ScorerLine[] {
  return SCORER_GROUPS.flatMap(([label, types]) => {
    const byPlayer = new Map<string, { name: string; minutes: number[]; count: number }>();
    for (const event of [...events].sort((a, b) => a.order - b.order)) {
      if (event.team !== side || !types.includes(event.type)) continue;
      if (event.type === 'penalty' && !isGoalKickAttemptEvent({ type: event.type, detail: event.detail })) continue;
      if (!isGoalKickMade(event.type, event.detail)) continue;
      const name = event.type === 'penalty_try' ? 'Try penal' : event.player ?? '';
      const row = byPlayer.get(name.toLowerCase()) ?? { name, minutes: [], count: 0 };
      row.count += 1;
      if (event.minute !== null) row.minutes.push(event.minute);
      byPlayer.set(name.toLowerCase(), row);
    }
    if (!byPlayer.size) return [];
    const text = [...byPlayer.values()].map(({ name, minutes, count }) => {
      const when = minutes.length ? minutes.map((minute) => `${minute}'`).join(', ') : count > 1 ? `(${count})` : '';
      return [cleanPlayer(name), when].filter(Boolean).join(' ');
    }).filter(Boolean).join(' · ');
    return [{ label, text: text || String([...byPlayer.values()].reduce((sum, row) => sum + row.count, 0)) }];
  });
}

/** El plantel se escribe "10 Juan Pérez": en una placa, el dorsal va aparte. */
export function splitPlayer(raw: string): { number: string | null; name: string } {
  const match = raw.trim().match(/^#?(\d{1,3})[\s.)–-]+(.+)$/);
  return match ? { number: match[1], name: stripCaptain(match[2]) } : { number: null, name: stripCaptain(raw) };
}
const stripCaptain = (name: string) => name.replace(/\s*\((c|cap|capitán|capitan)\)\s*$/i, '').trim();
const cleanPlayer = (raw: string) => splitPlayer(raw).name;

/* ─── otros partidos ─── */

export interface OtherScore {
  id: string;
  home: number | null;
  away: number | null;
}

/** Qué partidos de la fecha sumaron desde la lectura anterior (la primera lectura no avisa nada). */
export function scoreChanges(before: ReadonlyMap<string, OtherScore> | null, now: readonly OtherScore[]): Array<{ id: string; side: OverlaySide; points: number }> {
  if (!before) return [];
  return now.flatMap((match) => {
    const prev = before.get(match.id);
    if (!prev) return [];
    const home = (match.home ?? 0) - (prev.home ?? 0);
    const away = (match.away ?? 0) - (prev.away ?? 0);
    if (home <= 0 && away <= 0) return [];
    return [home >= away ? { id: match.id, side: 'home' as const, points: home } : { id: match.id, side: 'away' as const, points: away }];
  });
}

/* ─── color ─── */

function rgb(hex: string): [number, number, number] | null {
  const raw = hex.replace('#', '');
  return /^[0-9a-f]{6}$/i.test(raw) ? [0, 2, 4].map((i) => parseInt(raw.slice(i, i + 2), 16)) as [number, number, number] : null;
}

const luminance = ([r, g, b]: [number, number, number]) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

/** Texto oscuro sobre colores claros y blanco sobre oscuros: el nombre siempre se lee. */
export function inkOn(hex: string): string {
  const color = rgb(hex);
  return color && luminance(color) > 0.6 ? '#04110b' : '#ffffff';
}

/** El color del club aclarado hasta que se lea como luz o como letra sobre negro (Neón, Cristal). */
export function litOn(hex: string): string {
  const color = rgb(hex);
  if (!color) return '#ffffff';
  let lit = color;
  for (let i = 0; i < 12 && luminance(lit) < 0.5; i += 1) lit = lit.map((c) => Math.round(c + (255 - c) * 0.12)) as [number, number, number];
  return `#${lit.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

/**
 * Dos clubes del mismo color no se distinguen en un marcador partido al medio:
 * el visitante pasa a claro u oscuro, como cuando sale con la suplente.
 */
export function distinctAway(home: string, away: string): string {
  const a = rgb(home);
  const b = rgb(away);
  if (!a || !b) return away;
  const distance = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  if (distance >= 90) return away;
  return luminance(a) > 0.45 ? '#1c2733' : '#eef1f0';
}

/** ¿Es el mismo club? La tabla y el marcador lo escriben distinto (tildes, "RC", mayúsculas). */
export function sameClub(a: string | null | undefined, b: string | null | undefined): boolean {
  const key = (value: string | null | undefined) => (value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const left = key(a);
  return left !== '' && left === key(b);
}
