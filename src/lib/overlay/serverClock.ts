/**
 * La hora del servidor vista desde este navegador (el panel, OBS, vMix).
 *
 * Cada lectura trae la hora del servidor, pero no dice cuánto tardó cada mitad
 * del viaje. Tomar siempre el punto medio movía la diferencia en cada lectura:
 * con una demora distinta por segundo, el reloj al aire repetía un segundo o
 * volvía uno atrás. Lo que SÍ se sabe es un rango: el servidor contestó entre
 * que salió el pedido y que llegó la respuesta. Mientras la diferencia en uso
 * siga adentro de ese rango, no se toca: el reloj no se corrige porque sí.
 *
 * Puro: sin React ni red.
 */

export interface ServerSync {
  /** Hora del servidor − hora local, en ms. */
  offset: number;
  /** Entre qué valores tiene que estar, por todo lo leído hasta ahora. */
  lo: number;
  hi: number;
}

/** Dos servidores, o la deriva del reloj de la máquina: hasta acá no vale la pena mover nada. */
const SLACK_MS = 400;

export function syncServerClock(prev: ServerSync | null, requestedAt: number, receivedAt: number, serverNow: unknown): ServerSync | null {
  const server = typeof serverNow === 'string' ? Date.parse(serverNow) : Number.NaN;
  // Sin hora, o el reloj de la máquina cambió con el pedido en vuelo.
  if (!Number.isFinite(server) || receivedAt < requestedAt) return prev;
  const lo = server - receivedAt;
  const hi = server - requestedAt;
  const fresh = { offset: (lo + hi) / 2, lo, hi };
  if (!prev) return fresh;
  const from = Math.max(prev.lo, lo);
  const to = Math.min(prev.hi, hi);
  if (from <= to) {
    const offset = Math.min(to, Math.max(from, prev.offset));
    return offset === prev.offset && from === prev.lo && to === prev.hi ? prev : { offset, lo: from, hi: to };
  }
  const gap = Math.max(lo - prev.offset, prev.offset - hi, 0);
  return gap <= SLACK_MS ? prev : fresh;
}

/** Un toque viejo (sin red un rato) todavía vale hasta acá; más atrás, cuenta desde que llegó. */
const OLDEST_TAP_MS = 60_000;
const AHEAD_MS = 1_500;

/**
 * El momento en que se tocó el botón, dicho por el panel con la hora del
 * servidor. Con eso, el reloj arranca, para y anota en el instante del toque y
 * no en el que llegó el pedido: lo que quedó guardado es lo mismo que el panel
 * ya mostraba, y nada se le corrige al que lo maneja.
 */
export function tapTime(at: unknown, nowMs: number): number {
  return typeof at === 'number' && Number.isFinite(at) && at >= nowMs - OLDEST_TAP_MS && at <= nowMs + AHEAD_MS ? Math.trunc(at) : nowMs;
}

export interface AirClock {
  running: boolean;
  base: number;
  startedAt: string | null;
  /** Lo último que se vio al aire: el reloj no muestra menos que esto. */
  floor?: number;
}

/** Hasta cuántos segundos se disimula; una diferencia mayor es una corrección y se muestra. */
const PAUSE_GAP = 4;

export function airElapsed(clock: AirClock, serverNowMs: number): number {
  const started = clock.running && clock.startedAt ? Date.parse(clock.startedAt) : Number.NaN;
  const elapsed = Number.isFinite(started) ? clock.base + Math.max(0, Math.floor((serverNowMs - started) / 1000)) : clock.base;
  return Math.max(elapsed, clock.floor ?? 0);
}

/**
 * La pausa llega al aire uno o dos segundos después del toque, y el reloj ya
 * había seguido: volver atrás se nota. Se queda en el número que se veía, y al
 * reanudar espera ahí hasta que el tiempo real lo alcanza. Cualquier otra
 * corrección (fijar, sumar, restar, reiniciar) se muestra tal cual.
 */
export function smoothPause<T extends AirClock>(prev: AirClock | null, next: T, serverNowMs: number): T {
  if (!prev) return next;
  const same = prev.running === next.running && prev.base === next.base && prev.startedAt === next.startedAt;
  const resumed = !prev.running && next.running && prev.base === next.base;
  if (same || resumed) return prev.floor === undefined ? next : { ...next, floor: prev.floor };
  if (!prev.running || next.running || next.base === 0) return next;
  const shown = airElapsed(prev, serverNowMs);
  return shown > next.base && shown - next.base <= PAUSE_GAP ? { ...next, floor: shown } : next;
}
