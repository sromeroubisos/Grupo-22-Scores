'use client';

import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { defaultManualState, manualToOverlayMatch, readManualState, type ManualScoreState } from '@/lib/overlay/manualOverlay';
import { toOverlayMatch, type OverlayEvent } from '@/lib/overlay/matchOverlayModel';
import { lineupFromRoster, overlayStats, statShare } from '@/lib/overlay/matchStats';
import { fetchLive } from '../../_lib/fetchLive';
import type { OverlayConfig } from '../../_lib/config';
import OverlayStage from '../../_components/OverlayStage';
import { Crest, G22Card } from '../../_components/G22Card';
import { FormationCard } from '../../formacion/[id]/FormationOverlay';
import stats from './stats.module.css';

/**
 * Las otras dos vistas de un PARTIDO MANUAL (el del marcador manual):
 * la formación (`?vista=formacion`) y las estadísticas (`?vista=estadisticas`).
 * Todo sale del panel; si el partido sigue a uno de G22, las estadísticas
 * contadas (tries, penales, tarjetas) salen de G22.
 */

const DEMO_ROSTER = ['1 J. Gómez', '2 P. Pérez', '3 L. Díaz', '4 T. Romero', '5 F. Ruiz', '6 M. Sosa', '7 N. Acosta (C)', '8 B. Benítez', '9 G. Medina', '10 S. Herrera',
  '11 J. Suárez', '12 A. Aguirre', '13 R. Giménez', '14 E. Molina', '15 I. Castro', '16 D. Rojas', '17 C. Ortiz', '18 H. Silva'];

function demoState(): ManualScoreState {
  const state = defaultManualState('marcador');
  return {
    ...state,
    title: 'Torneo de prueba',
    status: 'vivo',
    home: { ...state.home, name: 'Club Local', short: 'LOC', score: 24, players: DEMO_ROSTER },
    away: { ...state.away, name: 'Club Visitante', short: 'VIS', color: '#2563eb', score: 17, players: DEMO_ROSTER.map((line) => line.replace(' (C)', '')) },
    events: [
      { id: 'd1', type: 'try', team: 'home', player: null, at: 300, points: 5 },
      { id: 'd2', type: 'conversion', team: 'home', player: null, at: 320, points: 2 },
      { id: 'd3', type: 'try', team: 'away', player: null, at: 900, points: 5 },
      { id: 'd4', type: 'try', team: 'home', player: null, at: 1500, points: 5 },
      { id: 'd5', type: 'penalty_goal', team: 'away', player: null, at: 1800, points: 3 },
      { id: 'd6', type: 'yellow_card', team: 'away', player: null, at: 2000, points: 0 },
    ],
    stats: [
      { id: 's1', label: 'Posesión', home: '56%', away: '44%' },
      { id: 's2', label: 'Territorio', home: '61%', away: '39%' },
      { id: 's3', label: 'Tackles', home: '84', away: '97' },
    ],
  };
}

/** El estado del partido manual, releído cada dos segundos (se maneja desde el panel). */
function useManualScore(id: string, demo: boolean) {
  const [state, setState] = useState<ManualScoreState | null>(null);
  useEffect(() => {
    if (demo) { setState(demoState()); return undefined; }
    let cancelled = false;
    let timer: number | undefined;
    const tick = async () => {
      try {
        const response = await fetchLive(`/api/overlay/control/${encodeURIComponent(id)}`);
        if (response.ok) {
          const body = await response.json();
          if (!cancelled) setState(readManualState('marcador', body.state));
        }
      } catch {
        // Una falla suelta no borra lo que está al aire: se reintenta.
      }
      if (!cancelled) timer = window.setTimeout(tick, 2_000);
    };
    void tick();
    return () => { cancelled = true; if (timer) window.clearTimeout(timer); };
  }, [id, demo]);
  return state;
}

/** Los eventos de G22 del partido que sigue el marcador (para contar sus estadísticas). */
function useG22Events(matchId: string | null) {
  const [events, setEvents] = useState<OverlayEvent[] | null>(null);
  useEffect(() => {
    if (!matchId) { setEvents(null); return undefined; }
    let cancelled = false;
    let timer: number | undefined;
    const tick = async () => {
      try {
        const response = await fetchLive(`/api/matches/${encodeURIComponent(matchId)}?overlay=${Date.now()}`);
        if (response.ok) {
          const match = toOverlayMatch(await response.json());
          if (!cancelled && match) setEvents(match.events);
        }
      } catch {
        // Sin G22 quedan los últimos que se leyeron.
      }
      if (!cancelled) timer = window.setTimeout(tick, 5_000);
    };
    void tick();
    return () => { cancelled = true; if (timer) window.clearTimeout(timer); };
  }, [matchId]);
  return events;
}

export function ManualFormation({ id, config, demo, side, view }: {
  id: string;
  config: OverlayConfig;
  demo: boolean;
  side: 'ambos' | 'local' | 'visita';
  view: 'auto' | 'cancha' | 'lista';
}) {
  const state = useManualScore(id, demo);
  const match = useMemo(() => (state ? manualToOverlayMatch(id, state, 0) : null), [id, state]);
  const lineups = useMemo(() => (state ? { home: lineupFromRoster(state.home.players, state.sport), away: lineupFromRoster(state.away.players, state.sport) } : null), [state]);
  const empty = Boolean(lineups && !lineups.home.length && !lineups.away.length);
  return (
    <OverlayStage config={config} ready={Boolean(match && lineups)} visible={state?.showLineups ?? true}>
      {match && lineups ? <FormationCard match={match} lineups={lineups} side={side} view={view} config={config} empty={empty} /> : null}
    </OverlayStage>
  );
}

export function ManualStats({ id, config, demo }: { id: string; config: OverlayConfig; demo: boolean }) {
  const state = useManualScore(id, demo);
  const linked = state?.statsAuto && state.link ? state.link.matchId : null;
  const g22Events = useG22Events(linked);
  if (!state) return null;
  const match = manualToOverlayMatch(id, state, 0);
  const events = linked && g22Events ? g22Events : match.events;
  const rows = overlayStats(events, state.sport, state.stats, state.statsAuto);
  const team = (side: 'home' | 'away') => state[side];

  return (
    <OverlayStage config={config} ready visible={state.showStats}>
      <G22Card
        title={config.title ?? (state.title || 'Estadísticas')}
        subtitle="Estadísticas del partido"
        width={760}
        footer={<><span>{linked ? 'Datos de G22' : 'Estadísticas'}</span><span>g22scores.com</span></>}
      >
        <div className={stats.head}>
          {(['home', 'away'] as const).map((side) => (
            <div key={side} className={stats.team} data-side={side}>
              <Crest src={team(side).logo} name={team(side).name} className={stats.crest} />
              <span className={stats.name}>{team(side).name}</span>
              <b>{team(side).score}</b>
            </div>
          ))}
        </div>
        {rows.length ? (
          <ol className={stats.rows}>
            {rows.map((row, index) => {
              const share = statShare(row);
              return (
                <li key={row.id} style={{ '--ov-i': index } as CSSProperties}>
                  <b>{row.home || '–'}</b>
                  <span>{row.label}</span>
                  <b>{row.away || '–'}</b>
                  <i className={stats.bar} aria-hidden="true">
                    <i style={{ width: `${share.home * 100}%`, background: team('home').color ?? '#00a365' }} />
                    <i style={{ width: `${share.away * 100}%`, background: team('away').color ?? '#f2f2f2' }} />
                  </i>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className={stats.empty}>Todavía no hay estadísticas cargadas.</p>
        )}
      </G22Card>
    </OverlayStage>
  );
}
