/**
 * Las gráficas de jugadores: la formación ubicada en la cancha, la comparación
 * de dos jugadores y la fila de titulares con foto. Acá va lo que no se dibuja:
 * el saneo de lo que llega del panel, dónde va cada puesto y las cuentas.
 */
import type { OverlaySide } from './matchOverlayModel.ts';
import { safeImageUrl } from './safeImage.ts';

export interface TvPlayer {
  team: OverlaySide | null;
  /** «10 Simón Herrera»: el dorsal va adelante, como en los planteles. */
  name: string;
  photo: string | null;
  detail: string;
}

/** Un renglón de la comparación: lo mismo medido en los dos. */
export interface TvCompareRow {
  label: string;
  home: string;
  away: string;
}

export const MAX_ROW_PLAYERS = 5;
export const MAX_COMPARE_ROWS = 6;
export const MAX_CARD_FACTS = 4;

const clip = (value: unknown, max: number) => (typeof value === 'string' ? value.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max) : '');
const rec = (value: unknown) => (value && typeof value === 'object' ? (value as Record<string, unknown>) : {});

export function readPlayers(raw: unknown, max: number): TvPlayer[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, max).flatMap((item) => {
    const source = rec(item);
    const name = clip(source.name, 60);
    return name ? [{ team: source.team === 'home' || source.team === 'away' ? source.team : null, name, photo: safeImageUrl(source.photo), detail: clip(source.detail, 30) }] : [];
  });
}

export function readCompareRows(raw: unknown): TvCompareRow[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, MAX_COMPARE_ROWS).flatMap((item) => {
    const source = rec(item);
    const row = { label: clip(source.label, 20), home: clip(source.home, 8), away: clip(source.away, 8) };
    return row.label && (row.home || row.away) ? [row] : [];
  });
}

/* ─── la comparación ─── */

/** «78%», «1,85 m»: el número, para la barra y el radar. */
export function measure(text: string): number | null {
  const found = text.replace(',', '.').match(/\d+(\.\d+)?/);
  return found ? Number(found[0]) : null;
}

/** Cada valor como parte del más alto de los dos (0 a 1); null si no son números. */
export function compareShare(row: TvCompareRow): { home: number; away: number } | null {
  const home = measure(row.home);
  const away = measure(row.away);
  if (home === null || away === null) return null;
  const top = Math.max(home, away);
  return top > 0 ? { home: home / top, away: away / top } : { home: 0, away: 0 };
}

/** Un punto del radar. El primero va arriba y siguen como las agujas del reloj. */
export function radarPoint(index: number, total: number, size: number): [number, number] {
  const angle = (index / total) * Math.PI * 2 - Math.PI / 2;
  return [Math.round(Math.cos(angle) * size * 10) / 10, Math.round(Math.sin(angle) * size * 10) / 10];
}

/* ─── la cancha ─── */

/** x de izquierda a derecha, y de lejos a cerca, los dos de 0 a 100. */
type Spot = readonly [number, number];

const RUGBY: readonly Spot[] = [
  [26, 8], [50, 8], [74, 8], [40, 22], [60, 22], [17, 35], [83, 35], [50, 36],
  [34, 50], [57, 54], [9, 74], [31, 67], [69, 67], [91, 74], [50, 84],
];
const SEVEN: readonly Spot[] = [[27, 16], [50, 16], [73, 16], [38, 38], [56, 52], [76, 66], [24, 74]];
/** Sin el puesto de cada uno, 4-3-3 en el orden de la lista: el arquero, los cuatro del fondo y así. */
const ELEVEN: readonly Spot[] = [[50, 86], [85, 64], [62, 68], [38, 68], [15, 64], [26, 42], [50, 45], [74, 42], [18, 16], [50, 12], [82, 16]];
const FIVE: readonly Spot[] = [[50, 80], [15, 56], [85, 56], [34, 24], [66, 24]];

/** Dónde va cada titular. Vacío si de ese deporte no se sabe armar la cancha. */
export function pitchSpots(sport: string, starters: ReadonlyArray<{ number: number | null }>): Spot[] {
  if (!starters.length) return [];
  if (sport === 'rugby') {
    const numbers = starters.map((player) => player.number);
    // En rugby el dorsal es el puesto; con un número repetido o sin números, manda el orden de la lista.
    const byNumber = starters.length > 7 && numbers.every((n) => n !== null && n >= 1 && n <= 15) && new Set(numbers).size === numbers.length;
    const spots = starters.length > 7 ? RUGBY : SEVEN;
    return starters.map((player, index) => spots[byNumber ? player.number! - 1 : index]).filter(Boolean);
  }
  const spots = sport === 'futbol' || sport === 'hockey' ? ELEVEN : sport === 'basquet' ? FIVE : [];
  return starters.slice(0, spots.length).map((_, index) => spots[index]);
}

const FAR = 0.72;
/** De la cancha plana a la cancha vista desde la tribuna: lo de lejos, más angosto y más junto. */
export function project([x, y]: Spot, width: number, height: number): [number, number] {
  const t = y / 100;
  const down = t * (0.84 + 0.16 * t);
  const wide = FAR + (1 - FAR) * down;
  return [Math.round((width / 2 + ((x - 50) / 100) * width * wide) * 10) / 10, Math.round(down * height * 10) / 10];
}

export interface PitchLine { points: Spot[]; dashed?: boolean }

const across = (y: number, dashed = false): PitchLine => ({ points: [[0, y], [100, y]], dashed });
const box = (x: number, from: number, to: number): PitchLine => ({ points: [[x, from], [x, to], [100 - x, to], [100 - x, from]] });
/** Un arco en grados: 0 a la derecha, 90 hacia abajo. */
const arc = (cx: number, cy: number, rx: number, ry: number, from = 0, to = 360): PitchLine => ({
  points: Array.from({ length: 33 }, (_, i) => {
    const angle = ((from + ((to - from) * i) / 32) * Math.PI) / 180;
    return [cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry] as const;
  }),
});

export function pitchLines(sport: string): PitchLine[] {
  if (sport === 'futbol') return [across(50), arc(50, 50, 13, 9), box(20, 0, 16), box(36, 0, 6), box(20, 100, 84), box(36, 100, 94)];
  if (sport === 'hockey') return [across(25), across(50), across(75), arc(50, 0, 27, 16, 0, 180), arc(50, 100, 27, 16, 180, 360)];
  if (sport === 'basquet') return [box(34, 0, 40), arc(50, 40, 16, 12, 0, 180), arc(50, 11, 44, 54, 0, 180), arc(50, 11, 5, 4)];
  return [across(6), across(26), across(41, true), across(50), across(59, true), across(74), across(94)];
}

/* ─── la torre ─── */

/** Una ventana de la tabla: los primeros, o más abajo si ahí está el que juega. */
export function rowsAround<T>(rows: readonly T[], isPlaying: (row: T) => boolean, size: number): T[] {
  const last = rows.reduce((max, row, index) => (isPlaying(row) ? index : max), 0);
  const start = Math.max(0, Math.min(rows.length - size, last - size + 1));
  return rows.slice(start, start + size);
}
