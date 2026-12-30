'use client';

import { useEffect, useRef, useState } from 'react';
import { readManualState, type ManualScoreState, type ManualSport } from '@/lib/overlay/manualOverlay';
import { toOverlayMatch, type OverlayMatch } from '@/lib/overlay/matchOverlayModel';
import { smoothPause, syncServerClock, type ServerSync } from '@/lib/overlay/serverClock';
import { fetchLive } from '../_lib/fetchLive';
import type { OverlayFeed } from '@/lib/overlay/overlayFeedTypes';
import { teamsFromMatch } from '../_builder/matchTeams';

/**
 * Las lecturas de la transmisión completa. Todas siguen la misma regla: una
 * falla suelta no borra lo que está al aire, se reintenta.
 */

/** Repite `read` hasta que se desmonta; `read` devuelve cuánto esperar. */
function usePoll(enabled: boolean, key: string, read: (signal: AbortSignal) => Promise<number>, retryMs: number) {
  const readRef = useRef(read);
  useEffect(() => { readRef.current = read; });
  useEffect(() => {
    if (!enabled) return undefined;
    const controller = new AbortController();
    let timer = 0;
    const tick = async () => {
      let wait = retryMs;
      try {
        wait = await readRef.current(controller.signal);
      } catch {
        // Sin red o respuesta rota: queda lo último bueno.
      }
      if (!controller.signal.aborted) timer = window.setTimeout(() => void tick(), wait);
    };
    void tick();
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [enabled, key, retryMs]);
}

/** El reloj que se veía, para que la pausa no lo haga volver. Con otro partido al aire, no. */
function smoothState(prev: ManualScoreState | null, next: ManualScoreState, serverNowMs: number): ManualScoreState {
  return { ...next, clock: smoothPause(prev?.gameId === next.gameId ? prev.clock : null, next.clock, serverNowMs) };
}

/** El partido manual: el estado del panel y la diferencia con la hora del servidor. */
export function useManualState(id: string, enabled: boolean) {
  const [value, setValue] = useState<{ state: ManualScoreState; offset: number; stamp: string } | null>(null);
  const sync = useRef<ServerSync | null>(null);
  usePoll(enabled, id, async (signal) => {
    const requestedAt = Date.now();
    const response = await fetchLive(`/api/overlay/control/${encodeURIComponent(id)}`, signal);
    if (!response.ok) return 3_000;
    const body = await response.json();
    sync.current = syncServerClock(sync.current, requestedAt, Date.now(), body.serverNow);
    const offset = sync.current?.offset ?? 0;
    const stamp = `${id}@${body.updatedAt}`;
    // Sin cambios guardados y con la misma hora, no se vuelve a dibujar nada.
    setValue((now) => (now && now.stamp === stamp && now.offset === offset ? now : { state: smoothState(now?.state ?? null, readManualState('marcador', body.state), Date.now() + offset), offset, stamp }));
    return 1_000;
  }, 3_000);
  return value;
}

/** Un partido de G22: resultado, reloj y eventos. */
export function useG22Match(id: string | null) {
  const [value, setValue] = useState<OverlayMatch | null>(null);
  const [missing, setMissing] = useState(false);
  // De qué partido es lo leído: al pasar a otro, no se muestra el resultado del anterior.
  const [readId, setReadId] = useState<string | null>(null);
  const [triedId, setTriedId] = useState<string | null>(null);
  usePoll(Boolean(id), id ?? '', async (signal) => {
    const response = await fetchLive(`/api/matches/${encodeURIComponent(id!)}?overlay=${Date.now()}`, signal)
      .finally(() => { if (!signal.aborted) setTriedId(id); });
    if (response.status === 404) { setMissing(true); return 5_000; }
    if (!response.ok) return 5_000;
    const match = toOverlayMatch(await response.json());
    if (!match) return 5_000;
    setValue(match);
    setReadId(id);
    setMissing(false);
    return match.phase === 'live' ? 3_000 : match.phase === 'final' ? 30_000 : 5_000;
  }, 5_000);
  const match = id && readId === id ? value : null;
  return { match, missing: missing && !match, waiting: Boolean(id) && !match && triedId !== id };
}

export interface MatchExtras {
  tournament: { id: string; name: string; logo: string | null } | null;
  context: string | null;
}

/** De qué torneo es el partido y en qué fase va: el GET del partido no trae todo. Una vez alcanza. */
export function useMatchExtras(id: string | null): MatchExtras | null {
  const [value, setValue] = useState<MatchExtras | null>(null);
  usePoll(Boolean(id) && !value, id ?? '', async (signal) => {
    const response = await fetchLive(`/api/overlay?tipo=partidos&ids=${encodeURIComponent(id!)}`, signal);
    if (!response.ok) return 10_000;
    const match = (await response.json())?.matches?.[0];
    const tournament = match?.tournament;
    setValue({
      tournament: tournament?.id ? { id: String(tournament.id), name: String(tournament.name ?? ''), logo: tournament.logo_url ?? null } : null,
      context: typeof match?.context_label === 'string' ? match.context_label : null,
    });
    return 60_000;
  }, 10_000);
  return value;
}

/** Los planteles de un partido de G22 (se publican cerca de la hora: se reintenta hasta que están). */
export function useG22Rosters(id: string | null) {
  const [value, setValue] = useState<{ home: string[]; away: string[]; sport: ManualSport } | null>(null);
  const done = Boolean(value && (value.home.length || value.away.length));
  usePoll(Boolean(id) && !done, id ?? '', async () => {
    const teams = await teamsFromMatch(id!, null);
    setValue({ home: teams.home?.players ?? [], away: teams.away?.players ?? [], sport: teams.sport });
    return 60_000;
  }, 30_000);
  return value;
}

/** Tabla, goleadores u otros partidos de un torneo. Solo se pide lo que hace falta en ese momento. */
export function useTournamentFeed(kind: 'tabla' | 'goleadores' | 'fecha', tournamentId: string | null, enabled: boolean, everyMs: number): OverlayFeed | null {
  const [value, setValue] = useState<{ key: string; feed: OverlayFeed } | null>(null);
  const key = `${kind}:${tournamentId}`;
  usePoll(Boolean(tournamentId) && enabled, key, async (signal) => {
    const extra = kind === 'goleadores' ? '&cantidad=6' : '';
    const response = await fetchLive(`/api/overlay?tipo=${kind}&torneo=${tournamentId}${extra}`, signal, 20_000);
    const body = await response.json();
    if (response.ok && body && !body.error) setValue({ key, feed: body as OverlayFeed });
    return everyMs;
  }, Math.max(15_000, everyMs));
  return value?.key === key ? value.feed : null;
}

export function useNow(everyMs = 250) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), everyMs);
    return () => window.clearInterval(interval);
  }, [everyMs]);
  return now;
}

/**
 * Entrar y salir animado: cuando cambia `key`, lo que está se queda `exitMs` más
 * marcado como `leaving` y recién después entra lo nuevo. Con la misma `key`, los
 * datos nuevos pasan de largo (una tabla al aire se actualiza sin volver a entrar).
 */
export function usePresence<T>(key: string | null, value: T | null, exitMs: number, enterMs = 0): { key: string; value: T; leaving: boolean } | null {
  const [shown, setShown] = useState<{ key: string; value: T } | null>(null);
  const [leaving, setLeaving] = useState(false);
  const latest = useRef({ key, value });
  useEffect(() => { latest.current = { key, value }; });
  const shownKey = shown?.key ?? null;
  useEffect(() => {
    if (shownKey === key) { setLeaving(false); return undefined; }
    const enter = () => {
      const next = latest.current;
      setLeaving(false);
      setShown(next.key !== null && next.value !== null ? { key: next.key, value: next.value } : null);
    };
    if (shownKey === null && (key === null || enterMs === 0)) { enter(); return undefined; }
    if (shownKey !== null) setLeaving(true);
    const timer = window.setTimeout(enter, shownKey === null ? enterMs : exitMs);
    return () => window.clearTimeout(timer);
  }, [key, shownKey, exitMs, enterMs]);
  if (!shown) return null;
  return { key: shown.key, value: shown.key === key && value !== null ? value : shown.value, leaving };
}
