/**
 * Hockey India League (masculina y femenina) desde el sitio oficial.
 *
 *   POST https://www.hockeyindialeague.com/api/fixtures   {"season_year":"2026-27"}
 *
 * Es el pedido que hace la propia página de fixture: responde sin credencial y
 * `robots.txt` solo cierra /portal y /admin. Trae las dos ramas juntas; cada
 * una es un torneo (`tournament_id`).
 *
 * Medido con la 2025-26 completa (46 partidos): `statusTag` es "VS" antes de
 * jugar y "FT" al final. El valor DURANTE un partido no se vio nunca: cualquier
 * otro, con goles y dentro de las horas de juego, se toma como en vivo.
 *
 * Puntos (comprobados contra la tabla oficial 2025-26): 3 por ganar, 2 por
 * ganar en penales, 1 por perder en penales, 0 por perder.
 *
 * Puro salvo `fetchFixtures`.
 */
import { horaLocalAIso } from '../craa/fuentes.ts';

export const HIL_PROVIDER = 'hil';
export const HIL_WEB = 'https://www.hockeyindialeague.com';
export const HIL_ZONA = 'Asia/Kolkata';
export const HIL_TEMPORADA = '2026-27';
/** El "equipo" que el sitio pone mientras un cruce no está definido. */
export const EQUIPO_A_DEFINIR = 9;
/** Un partido dura hora y media, más los penales. */
const HORAS_DE_JUEGO = 4;

export const buildTournamentExternalId = (tournamentId: number) => `hil:${tournamentId}`;
export const buildMatchExternalId = (fixtureId: number) => `hil:match:${fixtureId}`;

export interface PartidoHil {
  id: number;
  date: string;
  time: string;
  venue: string | null;
  t1_name: string;
  t2_name: string;
  st_name: string | null;
  match_no: string | null;
  team1_score: number | null;
  team2_score: number | null;
  team1_penalty_score: number | null;
  team2_penalty_score: number | null;
  /** true = se definió por penales */
  penalty: boolean;
  team1_id: number;
  team2_id: number;
  tournament_id: number;
  tournament_name: string;
  statusTag: string;
  /** rótulo del cruce ("Rank 1"); queda aunque el equipo ya se conozca */
  team1_tbc: string | null;
  team2_tbc: string | null;
}

export async function fetchFixtures(temporada = HIL_TEMPORADA): Promise<{ ok: boolean; status: number; fixtures: PartidoHil[] }> {
  try {
    const res = await fetch(`${HIL_WEB}/api/fixtures`, {
      method: 'POST',
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; G22Scores)', accept: 'application/json', 'content-type': 'application/json' },
      body: JSON.stringify({ season_year: temporada }),
      cache: 'no-store',
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) return { ok: false, status: res.status, fixtures: [] };
    const json = await res.json();
    if (!Array.isArray(json?.fixtures)) return { ok: false, status: -1, fixtures: [] };
    return { ok: true, status: res.status, fixtures: json.fixtures };
  } catch {
    return { ok: false, status: 0, fixtures: [] };
  }
}

// ── Lectura ──────────────────────────────────────────────────────────────────

export const esLlave = (p: PartidoHil) => p.st_name === 'Knockout' || Boolean(p.team1_tbc || p.team2_tbc);

/** "Loser Q1" → "Perdedor Clasificatorio 1"; lo que no se conoce queda como vino. */
export function traducirRotulo(rotulo: string): string {
  const s = rotulo.trim();
  const puesto = /^(?:Team\s+)?Rank\s+(\d+)$/i.exec(s) ?? /^(\d+)(?:st|nd|rd|th)\s+(?:Place|Ranked)/i.exec(s);
  if (puesto) return `${puesto[1]}º`;
  const cruce = /^(Winner|Loser)\s+(?:(?:Q|Qualifier\s*)(\d)|(Eliminator))$/i.exec(s);
  if (!cruce) return s;
  return `${/^winner/i.test(cruce[1]) ? 'Ganador' : 'Perdedor'} ${cruce[3] ? 'Eliminatorio' : `Clasificatorio ${cruce[2]}`}`;
}

/** El nombre del cruce: por `match_no` si lo dice, si no por quiénes lo juegan. */
export function nombreDeLlave(p: PartidoHil): string {
  const n = p.match_no ?? '';
  if (/3rd/i.test(n)) return '3er puesto';
  if (/final/i.test(n)) return 'Final';
  const q = /qualifier\s*(\d)/i.exec(n);
  if (q) return `Clasificatorio ${q[1]}`;
  if (/eliminator/i.test(n)) return 'Eliminatorio';

  const cruce = [p.team1_tbc, p.team2_tbc].map((r) => (r ? traducirRotulo(r) : '')).join(' v ');
  const conocidos: Record<string, string> = {
    '1º v 2º': 'Clasificatorio 1',
    '3º v 4º': 'Eliminatorio',
    'Perdedor Clasificatorio 1 v Ganador Eliminatorio': 'Clasificatorio 2',
    'Perdedor Clasificatorio 2 v Perdedor Eliminatorio': '3er puesto',
    'Ganador Clasificatorio 1 v Ganador Clasificatorio 2': 'Final',
  };
  return conocidos[cruce] ?? 'Playoffs';
}

/**
 * Las columnas del cuadro, en orden. El sitio las toma de `tournament_rounds`:
 * sin ellas inventa cuartos y semifinales que esta liga no juega. El dibujo es
 * un árbol de a pares, así que van por quién alimenta a quién y no por día: el
 * Eliminatorio y el Clasificatorio 1 se juegan juntos, pero el primero manda su
 * ganador al Clasificatorio 2 y los dos Clasificatorios a la Final.
 */
export const RONDAS_LLAVES = ['Eliminatorio', 'Clasificatorios', '3er puesto', 'Final'] as const;
export const rondaDeLlave = (llave: string) =>
  RONDAS_LLAVES.find((r) => r === llave.replace(/^Clasificatorio \d$/, 'Clasificatorios')) ?? null;

// ── Plan de escritura ────────────────────────────────────────────────────────

export type EstadoHil = 'scheduled' | 'live' | 'final' | 'postponed' | 'suspended';
export interface ScoreHil {
  home: number;
  away: number;
  winner?: 'home' | 'away';
  penalties?: { home: number; away: number };
}

export interface FilaPartidoHil {
  external_id: string;
  phase_id: string;
  home_club_id: string | null;
  away_club_id: string | null;
  home_source_label: string | null;
  away_source_label: string | null;
  date_time: string;
  status: EstadoHil;
  score: ScoreHil | null;
  round_label: string;
  round_uuid: string | null;
  venue: string | null;
  points_autocalculated: false;
  home_base_points: number;
  away_base_points: number;
  home_bonus_points: number;
  away_bonus_points: number;
}
export type ExistenteHil = Omit<FilaPartidoHil, 'points_autocalculated'> & { id: string };

export interface PlanHil {
  crear: FilaPartidoHil[];
  actualizar: { id: string; patch: Partial<FilaPartidoHil>; cambios: string[] }[];
  equiposSinAlias: string[];
  /** estados que no son VS ni FT: así se aprende cómo llama el sitio a un partido en juego */
  estadosNuevos: string[];
  /** finales cuyo marcador cambió en la fuente */
  correcciones: string[];
  /** partidos guardados que la fuente ya no trae: se avisa, no se tocan */
  huerfanos: string[];
  sinCambios: number;
}

/** [base, bonus] del local y del visitante. El punto extra de los penales va como bonus. */
export function puntosDe(s: ScoreHil | null): [number, number, number, number] {
  if (!s) return [0, 0, 0, 0];
  if (s.home > s.away) return [3, 0, 0, 0];
  if (s.home < s.away) return [0, 3, 0, 0];
  return [1, 1, s.winner === 'home' ? 1 : 0, s.winner === 'away' ? 1 : 0];
}

function scoreDe(p: PartidoHil): ScoreHil | null {
  if (p.team1_score === null || p.team2_score === null) return null;
  const score: ScoreHil = { home: Number(p.team1_score), away: Number(p.team2_score) };
  const [a, b] = [Number(p.team1_penalty_score ?? 0), Number(p.team2_penalty_score ?? 0)];
  // Sin penales el sitio manda 0-0: no es una definición.
  if (p.penalty && score.home === score.away && a !== b) {
    score.winner = a > b ? 'home' : 'away';
    score.penalties = { home: a, away: b };
  }
  return score;
}

function estadoDe(p: PartidoHil, inicio: string, ahora: Date): EstadoHil {
  const tag = p.statusTag ?? '';
  if (/postpon/i.test(tag)) return 'postponed';
  if (/cancel|abandon/i.test(tag)) return 'suspended';
  const conGoles = p.team1_score !== null && p.team2_score !== null;
  if (!conGoles) return 'scheduled';
  if (tag === 'FT') return 'final';
  const horas = (ahora.getTime() - Date.parse(inicio)) / 3_600_000;
  return tag !== 'VS' && horas >= 0 && horas <= HORAS_DE_JUEGO ? 'live' : 'scheduled';
}

const DIA = 86_400_000;
const CAMPOS_SIMPLES = ['phase_id', 'home_club_id', 'away_club_id', 'home_source_label', 'away_source_label', 'status', 'round_label', 'round_uuid', 'venue'] as const;
const CAMPOS_PUNTOS = ['home_base_points', 'away_base_points', 'home_bonus_points', 'away_bonus_points'] as const;
const huella = (s: ScoreHil | null) => (s ? [s.home, s.away, s.winner ?? '', s.penalties?.home ?? '', s.penalties?.away ?? ''].join('|') : '');
const texto = (s: ScoreHil) => `${s.home}-${s.away}${s.penalties ? ` (${s.penalties.home}-${s.penalties.away})` : ''}`;

export function planHil(input: {
  /** los partidos de UN torneo */
  fixtures: PartidoHil[];
  clubDe: (teamId: number) => string | null;
  faseLiga: string;
  faseLlaves: string;
  /** nombre de la ronda del cuadro (`RONDAS_LLAVES`) → su id */
  rondas: Map<string, string>;
  existentes: ExistenteHil[];
  ahora: Date;
}): PlanHil {
  const { fixtures, clubDe, faseLiga, faseLlaves, rondas, existentes, ahora } = input;
  const plan: PlanHil = { crear: [], actualizar: [], equiposSinAlias: [], estadosNuevos: [], correcciones: [], huerfanos: [], sinCambios: 0 };
  const porExternal = new Map(existentes.map((e) => [e.external_id, e]));
  const vistos = new Set<string>();
  const sinAlias = new Set<string>();
  const estados = new Set<string>();
  const primerDia = fixtures.filter((p) => !esLlave(p)).map((p) => p.date).sort()[0];

  for (const p of fixtures) {
    const externalId = buildMatchExternalId(p.id);
    vistos.add(externalId);
    if (p.statusTag !== 'VS' && p.statusTag !== 'FT') estados.add(p.statusTag);

    const llave = esLlave(p);
    const club = (id: number, nombre: string) => {
      if (id === EQUIPO_A_DEFINIR) return null;
      const c = clubDe(id);
      if (!c) sinAlias.add(`${id} ${nombre}`);
      return c;
    };
    const home = club(p.team1_id, p.t1_name);
    const away = club(p.team2_id, p.t2_name);
    const falta = (p.team1_id !== EQUIPO_A_DEFINIR && !home) || (p.team2_id !== EQUIPO_A_DEFINIR && !away);
    // Un equipo sin club, o una fecha regular sin equipos, no se escribe a medias.
    if (falta || (!llave && (!home || !away))) continue;

    const dateTime = horaLocalAIso(p.date, p.time.slice(0, 5), HIL_ZONA);
    if (!dateTime) continue;
    const e = porExternal.get(externalId);
    const status = estadoDe(p, dateTime, ahora);
    const score = status === 'final' || status === 'live' ? scoreDe(p) : null;
    const [hb, ab, hx, ax] = llave || status !== 'final' ? [0, 0, 0, 0] : puntosDe(score);
    const deseado: FilaPartidoHil = {
      external_id: externalId,
      phase_id: llave ? faseLlaves : faseLiga,
      // Un cruce ya resuelto no vuelve a "a definir" porque la fuente titubee.
      home_club_id: home ?? e?.home_club_id ?? null,
      away_club_id: away ?? e?.away_club_id ?? null,
      home_source_label: p.team1_tbc ? traducirRotulo(p.team1_tbc) : null,
      away_source_label: p.team2_tbc ? traducirRotulo(p.team2_tbc) : null,
      date_time: dateTime,
      status,
      score,
      round_label: llave ? nombreDeLlave(p) : `Fecha ${Math.floor((Date.parse(p.date) - Date.parse(primerDia)) / (7 * DIA)) + 1}`,
      round_uuid: llave ? rondas.get(rondaDeLlave(nombreDeLlave(p)) ?? '') ?? null : null,
      venue: p.venue || null,
      points_autocalculated: false,
      home_base_points: hb, away_base_points: ab, home_bonus_points: hx, away_bonus_points: ax,
    };
    if (!e) { plan.crear.push(deseado); continue; }

    // La fuente se vació después de publicar el final: no se borra un resultado.
    if (e.status === 'final' && status === 'scheduled') { plan.correcciones.push(`${p.t1_name} v ${p.t2_name}: la fuente ya no trae el resultado; se deja el guardado`); continue; }

    const patch: Partial<FilaPartidoHil> = {};
    const cambios: string[] = [];
    for (const k of CAMPOS_SIMPLES) {
      if ((e[k] ?? null) === deseado[k]) continue;
      (patch as Record<string, unknown>)[k] = deseado[k];
      cambios.push(`${k}: ${e[k] ?? '—'} → ${deseado[k] ?? '—'}`);
    }
    if (Date.parse(e.date_time) !== Date.parse(dateTime)) { patch.date_time = dateTime; cambios.push(`date_time: ${e.date_time} → ${dateTime}`); }
    if (huella(e.score) !== huella(score)) {
      patch.score = score;
      cambios.push(`marcador: ${e.score ? texto(e.score) : '—'} → ${score ? texto(score) : '—'}`);
      if (e.status === 'final' && e.score && score) plan.correcciones.push(`${p.t1_name} v ${p.t2_name}: estaba ${texto(e.score)}, la liga publica ${texto(score)}`);
    }
    if (CAMPOS_PUNTOS.some((k) => Number(e[k] ?? 0) !== deseado[k])) {
      for (const k of CAMPOS_PUNTOS) patch[k] = deseado[k];
      patch.points_autocalculated = false;
      cambios.push('puntos');
    }
    if (cambios.length) plan.actualizar.push({ id: e.id, patch, cambios });
    else plan.sinCambios++;
  }
  plan.equiposSinAlias = [...sinAlias].sort();
  plan.estadosNuevos = [...estados].sort();
  for (const e of existentes) if (!vistos.has(e.external_id)) plan.huerfanos.push(e.external_id);
  return plan;
}
