'use client';

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { DraftInput } from './DraftInput';
import { MAX_STAT_ROWS, type ManualStatRow } from '@/lib/overlay/matchStats';
import {
  applyManualPatch,
  MAX_GAMES,
  SCORING,
  currentHeadline,
  manualElapsed,
  readManualState,
  resolveLinkedScore,
  newEventId,
  type HeadlineItem,
  type ManualHeadlineState,
  type ManualKind,
  type ManualScoreState,
  type ManualSponsorsState,
  type ManualSport,
  type ManualState,
} from '@/lib/overlay/manualOverlay';
import { ClubPicker, MatchPicker } from '../../_builder/Pickers';
import { sevensClockPatch, teamsFromMatch } from '../../_builder/matchTeams';
import TvPanel from './TvPanel';
import SponsorsPanel, { type UploadedLogo } from './SponsorsPanel';
import { g22ScoreOf, type G22Score } from '../../_components/g22Score';
import styles from './control.module.css';
import { linkAirPath, linkStatus } from '@/lib/overlay/overlayLinks';
import { syncServerClock, type ServerSync } from '@/lib/overlay/serverClock';
import { fetchLive } from '../../_lib/fetchLive';
import { CONVERSION_SECONDS, SHOT_LABEL, SHOT_TIMES, shotView } from '@/lib/overlay/shotClock';


type PanelLink = { path: string; token: string; expiresAt: string };

/**
 * Panel de un overlay manual. La clave llega en el fragmento de la URL
 * (`#clave=…`, que no viaja al servidor ni queda en logs) y se recuerda en este
 * navegador para no tener que pegarla de nuevo.
 *
 * Cada botón manda el cambio al instante, con la hora en que se tocó: lo que el
 * panel muestra es lo que queda guardado, y nada se le corrige a quien lo maneja.
 * Las correcciones de a poquito (−10, −1, −1) se juntan y salen al aire de una.
 * Los textos van recién al apretar «Guardar» o Enter (DraftInput). El panel
 * relee el estado cada dos segundos: si dos personas lo manejan, ven lo mismo.
 */

const KEY_STORAGE = (id: string) => `g22-overlay-key:${id}`;

type Patch = Record<string, unknown>;
type Payload = { state?: unknown; clock?: unknown; score?: unknown; shot?: unknown; game?: unknown; tv?: unknown; g22?: { home: number; away: number } };

/** Un cambio esperando su turno. `hold`: se junta con el siguiente del mismo tipo hasta que pasen HOLD_MS sin tocar. */
type Change = { payload: Payload; at: number; hold: string | null; readyAt: number };
const HOLD_MS = 900;
/** Cuánto queda a la vista el aviso de un cambio que no se guardó. */
const WARN_MS = 8_000;
/** Esperas entre reintentos cuando se corta la red. */
const RETRY_MS = [500, 1_500, 3_000, 5_000, 8_000];

/** ¿Se puede mandar de nuevo sin saber si el anterior llegó? (sumar segundos o agregar un partido, no). */
function repeatable({ game, clock }: Payload): boolean {
  return !game && !(clock && typeof clock === 'object' && 'adjust' in clock);
}

function merged(before: Payload, next: Payload): Payload {
  const sum = (payload: Payload) => Number((payload.clock as { adjust?: number } | undefined)?.adjust ?? 0);
  return next.clock ? { ...next, clock: { adjust: sum(before) + sum(next) } } : next;
}

/** El id del tanto nuevo sale del panel, y «deshacer el último» dice cuál: lo guardado es lo que se ve. */
function withIds(payload: Payload, state: ManualState | null, at: number): Payload {
  const score = payload.score as { event?: Record<string, unknown>; undo?: string | true } | undefined;
  if (score?.event) return { ...payload, score: { event: { ...score.event, id: newEventId(at) } } };
  const last = state && 'events' in state ? state.events[state.events.length - 1] : undefined;
  return score?.undo === true && last ? { ...payload, score: { undo: last.id } } : payload;
}

const wait = (ms: number) => new Promise<void>((resolve) => { window.setTimeout(resolve, ms); });

function readKey(id: string): string {
  const fromHash = new URLSearchParams(window.location.hash.slice(1)).get('clave');
  try {
    if (fromHash) {
      window.localStorage.setItem(KEY_STORAGE(id), fromHash);
      return fromHash;
    }
    return window.localStorage.getItem(KEY_STORAGE(id)) ?? '';
  } catch {
    return fromHash ?? '';
  }
}

function mmss(totalSeconds: number) {
  const s = Math.max(0, Math.trunc(totalSeconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function parseMmss(raw: string): number | null {
  const match = raw.trim().match(/^(\d{1,3})(?::(\d{1,2}))?$/);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2] ?? 0);
}

export default function ControlPanel({ id, embedded = false, initialKey = '', tv = false }: {
  id: string;
  /** Suma la mesa de la transmisión completa. En la pestaña del panel se sabe por la ruta guardada. */
  tv?: boolean;
  /** Adentro del editor de overlays: sin cabecera ni URL (están al lado). */
  embedded?: boolean;
  /** La clave recién creada (el editor la tiene; el link del panel la trae en el #). */
  initialKey?: string;
}) {
  const [key, setKey] = useState('');
  const [kind, setKind] = useState<ManualKind | null>(null);
  const [state, setState] = useState<ManualState | null>(null);
  const [offset, setOffset] = useState(0);
  const [link, setLink] = useState<PanelLink | null | undefined>(undefined);
  const [serverClock, setServerClock] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // Sin clave: si la sesión de G22 lo puede manejar (propio o compartido).
  const [canEdit, setCanEdit] = useState<boolean | null>(null);
  const askedSession = useRef(false);
  const [origin, setOrigin] = useState('');
  // Los cambios salen de a uno y en orden. Mientras quede alguno, nada de lo que
  // llega del servidor pisa lo que se ve.
  const changes = useRef<Change[]>([]);
  const sending = useRef(false);
  const holdTimer = useRef(0);
  /** Cuenta los toques: una lectura que salió antes de tocar llega vieja y se descarta. */
  const edits = useRef(0);
  const readNow = useRef<() => void>(() => undefined);
  /** Hasta cuándo se deja a la vista que un cambio no se guardó (las lecturas que andan no lo borran). */
  const warnUntil = useRef(0);
  const kindRef = useRef<ManualKind | null>(null);
  const stateRef = useRef<ManualState | null>(null);
  const syncRef = useRef<ServerSync | null>(null);
  const show = useCallback((next: ManualState) => { stateRef.current = next; setState(next); }, []);

  useEffect(() => {
    setKey(initialKey || readKey(id));
    setOrigin(window.location.origin);
  }, [id, initialKey]);

  const applyServer = useCallback((body: { kind: ManualKind; state: unknown; serverNow?: string; link?: PanelLink | null; canEdit?: boolean }, requestedAt: number) => {
    kindRef.current = body.kind;
    setKind(body.kind);
    if (typeof body.canEdit === 'boolean') setCanEdit(body.canEdit);
    if (body.link !== undefined) setLink(body.link);
    show(readManualState(body.kind, body.state));
    syncRef.current = syncServerClock(syncRef.current, requestedAt, Date.now(), body.serverNow);
    if (syncRef.current) {
      setOffset(syncRef.current.offset);
      setServerClock(Date.now() + syncRef.current.offset);
    }
  }, [show]);

  // Lectura periódica (otra persona puede estar manejando el mismo overlay).
  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;
    let failures = 0;
    // Releer ya corta la vuelta anterior: siempre hay una sola.
    let turn = 0;
    const tick = async () => {
      const mine = ++turn;
      if (!changes.current.length) {
        const requestedAt = Date.now();
        const before = edits.current;
        const current = () => !cancelled && mine === turn && edits.current === before && !changes.current.length;
        try {
          // Con la clave, el servidor también manda el enlace guardado para OBS y su vencimiento.
          // Sin clave, la primera lectura pregunta si la sesión lo puede manejar.
          const headers: Record<string, string> = key ? { 'x-overlay-key': key } : {};
          if (!key && !askedSession.current) {
            headers['x-overlay-session'] = '1';
            askedSession.current = true;
          }
          const response = await fetchLive(`/api/overlay/control/${encodeURIComponent(id)}`, null, 8_000, { headers });
          const body = await response.json().catch(() => null);
          if (current()) {
            if (response.ok && body) {
              failures = 0;
              applyServer(body, requestedAt);
              if (Date.now() > warnUntil.current) setError(null);
            } else {
              setError(body?.error ?? 'No se pudo leer el overlay.');
            }
          }
        } catch {
          // Una lectura suelta que falla no es noticia: recién a la segunda se avisa.
          failures += 1;
          if (current() && failures > 1 && Date.now() > warnUntil.current) setError('Sin conexión con g22scores. Lo que está al aire sigue igual.');
        }
      }
      if (!cancelled && mine === turn) timer = window.setTimeout(tick, 2_000);
    };
    readNow.current = () => { if (timer) window.clearTimeout(timer); void tick(); };
    void tick();
    return () => {
      cancelled = true;
      readNow.current = () => undefined;
      if (timer) window.clearTimeout(timer);
    };
  }, [id, key, applyServer]);

  /** Manda un cambio; si se corta la red, insiste. Devuelve lo guardado, o por qué no se pudo. */
  const deliver = useCallback(async (change: Change): Promise<{ body: Parameters<typeof applyServer>[0]; requestedAt: number } | { problem: string }> => {
    const text = JSON.stringify({ ...change.payload, at: change.at });
    for (let attempt = 0; ; attempt += 1) {
      const requestedAt = Date.now();
      let again = repeatable(change.payload);
      let problem = 'Sin conexión con g22scores. El último cambio no se guardó: probá de nuevo.';
      try {
        const response = await fetchLive(`/api/overlay/control/${encodeURIComponent(id)}`, null, 8_000, {
          method: 'PATCH',
          headers: key ? { 'Content-Type': 'application/json', 'x-overlay-key': key } : { 'Content-Type': 'application/json' },
          body: text,
          // Si se bloquea el celular recién tocado, el cambio llega igual.
          keepalive: text.length < 50_000,
        });
        const body = await response.json().catch(() => null);
        if (response.ok && body) return { body, requestedAt };
        problem = body?.error ?? 'No se pudo guardar.';
        // 409: seguro que no se guardó. Un 4xx no cambia por insistir.
        if (response.status === 409) again = true;
        else if (response.status < 500) again = false;
      } catch {
        // Sin red.
      }
      if (!again || attempt >= RETRY_MS.length) return { problem };
      if (attempt > 0) setError('Sin conexión con g22scores. Reintentando…');
      await wait(RETRY_MS[attempt]);
    }
  }, [id, key]);

  /** Vacía la fila, de a uno. */
  const drain = useCallback(async () => {
    window.clearTimeout(holdTimer.current);
    if (sending.current) return;
    sending.current = true;
    try {
      while (changes.current.length) {
        const [change] = changes.current;
        const left = change.readyAt - Date.now();
        // Se está corrigiendo de a poquito y no hay nada más atrás: se espera a que termine.
        if (left > 0 && changes.current.length === 1) {
          holdTimer.current = window.setTimeout(() => void drainRef.current(), left);
          return;
        }
        change.hold = null;
        const result = await deliver(change);
        changes.current.shift();
        if ('problem' in result) {
          setError(result.problem);
          warnUntil.current = Date.now() + WARN_MS;
          // Lo que se mostró al tocar no quedó: se vuelve a lo guardado.
          if (!changes.current.length) { edits.current += 1; readNow.current(); }
        } else {
          setError(null);
          if (!changes.current.length) applyServer(result.body, result.requestedAt);
        }
      }
      setSaving(false);
    } finally {
      sending.current = false;
    }
  }, [deliver, applyServer]);
  const drainRef = useRef(drain);
  useEffect(() => { drainRef.current = drain; }, [drain]);

  // Al salir o bloquear el celular no se espera: lo que falta sale ya.
  useEffect(() => {
    const flush = () => {
      for (const change of changes.current) change.readyAt = 0;
      void drainRef.current();
    };
    const onHide = () => { if (document.visibilityState === 'hidden') flush(); };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', flush);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, []);

  const send = useCallback(async (raw: Payload, hold: string | null = null) => {
    if (!key && canEdit === false) {
      setError('Para manejarlo entrá con tu cuenta de G22 (la que tiene este overlay en Mis overlays) o abrí el link del panel con su clave.');
      return;
    }
    const at = Math.round(Date.now() + (syncRef.current?.offset ?? 0));
    const payload = withIds(raw, stateRef.current, at);
    edits.current += 1;
    // Se ve al TOCAR: la misma regla que aplica el servidor, con la misma hora.
    if (kindRef.current && stateRef.current) show(applyManualPatch(kindRef.current, stateRef.current, payload, at));
    const readyAt = hold ? Date.now() + HOLD_MS : 0;
    const last = changes.current[changes.current.length - 1];
    if (hold && last?.hold === hold) {
      last.payload = merged(last.payload, payload);
      last.at = at;
      last.readyAt = readyAt;
    } else {
      changes.current.push({ payload, at, hold, readyAt });
    }
    setSaving(true);
    void drain();
  }, [key, canEdit, show, drain]);

  /**
   * Cambio inmediato y optimista. Los textos también pasan por acá, pero recién
   * cuando se aprieta «Guardar» (DraftInput): un pedido por texto, no por tecla.
   */
  const patchNow = useCallback((patch: Patch) => {
    void send({ state: patch });
  }, [send]);

  /** Sube un logo del overlay de sponsors; devuelve su URL y su proporción ya recortada. */
  const uploadLogo = useCallback(async (file: Blob, name: string): Promise<UploadedLogo> => {
    if (!key && canEdit === false) throw new Error('Entrá con tu cuenta de G22 o abrí el link del panel con su clave.');
    const form = new FormData();
    form.append('file', file, name);
    const response = await fetch(`/api/overlay/control/${encodeURIComponent(id)}/logo`, {
      method: 'POST',
      headers: key ? { 'x-overlay-key': key } : undefined,
      body: form,
    });
    const body = await response.json().catch(() => null);
    if (!response.ok || !body?.url) throw new Error(body?.error ?? 'No se pudo subir.');
    return { url: String(body.url), ratio: Number(body.ratio) || 2 };
  }, [id, key, canEdit]);

  const showsTv = tv || /[?&]vista=tv(&|$)/.test(link?.path ?? '');
  const overlayUrl = link ? `${origin}${linkAirPath(link.path, link.token)}` : '';
  const linkInfo = link && serverClock ? linkStatus(link.expiresAt, serverClock) : null;

  return (
    <main className={embedded ? `${styles.page} ${styles.embedded}` : styles.page}>
      {embedded ? null : (
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Panel de control · G22</p>
          <h1 className={styles.h1}>{kind === 'titular' ? 'Titulares' : kind === 'sponsors' ? 'Sponsors' : showsTv ? 'Transmisión completa' : 'Marcador manual'}</h1>
        </div>
        <span className={styles.saving} data-busy={saving ? '' : undefined}>{saving ? 'Guardando…' : error ? '' : 'Al día'}</span>
      </header>
      )}

      {error ? <p className={styles.error} role="alert">{error}</p> : null}

      {embedded ? null : (
      <section className={styles.urlBox}>
        <span>URL para OBS / vMix (1920×1080)</span>
        <div className={styles.urlRow}>
          <input readOnly value={overlayUrl} placeholder={link === null ? 'Guardalo en Mis overlays (g22scores.com/overlay)' : 'Cargando…'} onFocus={(e) => e.currentTarget.select()} aria-label="URL del overlay" />
          <button type="button" disabled={!overlayUrl} onClick={() => void navigator.clipboard?.writeText(overlayUrl)}>Copiar</button>
        </div>
        {linkInfo ? (
          <p className={styles.linkExpiry} data-state={linkInfo.state} role={linkInfo.state === 'vigente' ? undefined : 'status'}>
            {linkInfo.state === 'vencido'
              ? `${linkInfo.label}: ya no sale al aire. Renovalo en g22scores.com/overlay, en Mis overlays; la URL sigue siendo la misma.`
              : linkInfo.state === 'por-vencer'
                ? `${linkInfo.label}. Renovalo en g22scores.com/overlay, en Mis overlays, antes de salir al aire.`
                : `${linkInfo.label}. Se renueva en g22scores.com/overlay, en Mis overlays.`}
          </p>
        ) : null}
        <small>
          {key
            ? 'Guardá este panel en favoritos: el link ya trae la clave. Quien lo tenga puede manejar el overlay.'
            : canEdit
              ? 'Lo manejás con tu cuenta de G22. Para sumar a alguien, compartilo desde Mis overlays.'
              : canEdit === false
                ? 'Solo lectura: entrá con la cuenta que tiene este overlay en Mis overlays, o abrí el link del panel con su clave.'
                : ''}
        </small>
      </section>
      )}

      {!state ? <p className={styles.muted}>Cargando…</p> : kind === 'titular'
        ? <HeadlinePanel state={state as ManualHeadlineState} offset={offset} patchNow={patchNow} />
        : kind === 'sponsors'
          ? <SponsorsPanel state={state as ManualSponsorsState} patchNow={patchNow} uploadLogo={uploadLogo} />
          : <ScorePanel state={state as ManualScoreState} offset={offset} patchNow={patchNow} send={send} uploadLogo={uploadLogo} tv={showsTv} />}
    </main>
  );
}

/* ─── marcador ─── */

const SPORT_LABELS: Record<ManualSport, string> = { rugby: 'Rugby', futbol: 'Fútbol', hockey: 'Hockey', basquet: 'Básquet', otro: 'Otro' };

function ScorePanel({
  state,
  offset,
  patchNow,
  send,
  uploadLogo,
  tv,
}: {
  uploadLogo: (file: Blob, name: string) => Promise<UploadedLogo>;
  tv: boolean;
  state: ManualScoreState;
  offset: number;
  patchNow: (patch: Patch) => void;
  send: (payload: Payload, hold?: string) => Promise<void>;
}) {
  const [now, setNow] = useState(() => Date.now());
  const [setTime, setSetTime] = useState('');
  const [scorer, setScorer] = useState<Record<'home' | 'away', string>>({ home: '', away: '' });
  const [loadingTeams, setLoadingTeams] = useState(false);
  const [shotTime, setShotTime] = useState('1:00');
  const [shotTeam, setShotTeam] = useState<'' | 'home' | 'away'>('');
  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(interval);
  }, []);
  const elapsed = manualElapsed(state.clock, now + offset);
  const shown = state.clock.countdown ? Math.max(0, state.clock.limit - elapsed) : elapsed;
  const expired = state.clock.limit > 0 && (state.clock.countdown ? shown === 0 : elapsed >= state.clock.limit);

  // Puntos de un partido de G22: se lee su resultado y se muestra lo que va al aire.
  const [followMatch, setFollowMatch] = useState(true);
  const [g22, setG22] = useState<G22Score | null>(null);
  const linkedMatch = state.link?.matchId ?? null;
  useEffect(() => {
    if (!linkedMatch) { setG22(null); return undefined; }
    let cancelled = false;
    const read = () => void g22ScoreOf(linkedMatch).then((value) => { if (!cancelled) setG22(value); });
    read();
    const interval = window.setInterval(read, 2_000);
    return () => { cancelled = true; window.clearInterval(interval); };
  }, [linkedMatch]);
  const linked = resolveLinkedScore(state, g22);
  const teamScore = (side: 'home' | 'away') => linked[side];
  // Toda corrección sobre un marcador vinculado lleva cómo se ve G22: el servidor parte de lo que está al aire.
  const withG22 = (payload: Payload): Payload => (state.link && g22 ? { ...payload, g22 } : payload);

  const score = (team: 'home' | 'away', type: string) => {
    // El jugador elegido sale en la placa ("TRY · Juan Pérez"); después se limpia.
    void send(withG22({ score: { event: { team, type, player: scorer[team] || null } } }));
    setScorer((current) => ({ ...current, [team]: '' }));
  };

  /** ±1 punto: sobre lo que se ve al aire. */
  const nudge = (side: 'home' | 'away', delta: number) => {
    const value = Math.max(0, teamScore(side) + delta);
    // Varios toques seguidos salen al aire como un solo cambio.
    void send({ state: { [side]: { score: value } }, ...(state.link && g22 ? { g22 } : null) }, `puntos-${side}`);
  };

  const fixTime = () => {
    const seconds = parseMmss(setTime);
    if (seconds === null) return;
    // En cuenta regresiva se escribe lo que tiene que decir el reloj, no lo jugado.
    void send({ clock: { set: state.clock.countdown ? Math.max(0, state.clock.limit - seconds) : seconds } });
    setSetTime('');
  };

  const recent = [...state.events].reverse().slice(0, 8);
  const shot = shotView(state.shot, now + offset);
  const startOwnShot = () => {
    const seconds = parseMmss(shotTime);
    if (!seconds) return;
    void send({ shot: { start: { label: SHOT_LABEL, seconds, team: shotTeam || null } } });
  };

  return (
    <div className={styles.grid}>
      {tv ? (
        <TvPanel
          state={state}
          serverNow={now + offset}
          uploadImage={uploadLogo}
          onAir={(action) => void send({ tv: action })}
          onAuto={(auto) => patchNow({ tv: { auto } })}
          onTournament={(tournament) => patchNow({ tv: { tournament } })}
        />
      ) : null}
      <GamesCard state={state} send={send} />
      <section className={`${styles.card} ${styles.teamsCard}`}>
        <h2>Equipos</h2>
        <div className={styles.teamForms}>
          {(['home', 'away'] as const).map((side) => (
            <TeamForm key={side} side={side} team={state[side]} onSave={(team) => patchNow({ [side]: team })} />
          ))}
        </div>
        <p className={styles.muted}>O traé los dos juntos de un partido de G22, con colores, escudos y planteles:</p>
        <MatchPicker
          actionLabel="Traer equipos"
          onPick={(id, found) => {
            setLoadingTeams(true);
            teamsFromMatch(id, found)
              .then((teams) => {
                const patch: Patch = { sport: teams.sport, ...(sevensClockPatch(teams) ?? {}) };
                if (teams.home) patch.home = teams.home;
                if (teams.away) patch.away = teams.away;
                if (teams.title) patch.title = teams.title;
                patch.link = followMatch ? { matchId: id } : null;
                patchNow(patch);
              })
              .catch(() => undefined)
              .finally(() => setLoadingTeams(false));
          }}
        />
        <label className={styles.checkRow}>
          <input type="checkbox" checked={followMatch} onChange={(e) => setFollowMatch(e.target.checked)} />
          <span>Tomar también los <b>puntos</b> de ese partido de G22 (los podés corregir a mano acá)</span>
        </label>
        {loadingTeams ? <p className={styles.muted}>Trayendo equipos y planteles…</p> : null}
      </section>

      <section className={styles.card}>
        <h2>En pantalla</h2>
        <button type="button" className={styles.visible} data-on={state.visible ? '' : undefined} onClick={() => patchNow({ visible: !state.visible })}>
          {state.visible ? 'Visible · tocá para ocultar' : 'Oculto · tocá para mostrar'}
        </button>
        <div className={styles.segment} role="radiogroup" aria-label="Estado del partido">
          {(['previa', 'vivo', 'final'] as const).map((status) => (
            <button key={status} type="button" role="radio" aria-checked={state.status === status} onClick={() => patchNow({ status })}>
              {status === 'previa' ? 'Previa' : status === 'vivo' ? 'En vivo' : 'Final'}
            </button>
          ))}
        </div>
        <div className={styles.pair}>
          <label className={styles.field}>
            <span>Deporte (botones de anotar)</span>
            <select value={state.sport} onChange={(e) => patchNow({ sport: e.target.value })}>
              {(Object.keys(SPORT_LABELS) as ManualSport[]).map((sport) => <option key={sport} value={sport}>{SPORT_LABELS[sport]}</option>)}
            </select>
          </label>
          <div className={styles.field}>
            <span>Título (torneo, opcional)</span>
            <DraftInput label="Título del marcador" value={state.title} maxLength={60} placeholder="Ej. Top 12 · Fecha 5" onSave={(title) => patchNow({ title })} />
          </div>
        </div>
      </section>


      <section className={styles.card}>
        <h2>Puntos</h2>
        <div className={styles.segment} role="radiogroup" aria-label="De dónde salen los puntos">
          <button type="button" role="radio" aria-checked={!state.link} onClick={() => { if (state.link) patchNow({ link: null }); }}>
            Los cargo yo
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={Boolean(state.link)}
            disabled={!state.link}
            title={state.link ? undefined : 'Traé los equipos de un partido de G22 con «Tomar también los puntos» tildado.'}
          >
            Del partido de G22
          </button>
        </div>
        {state.link ? (
          <>
            <p className={styles.muted} role="status">
              {linked.source === 'corregido'
                ? `Corregido a mano: va ${linked.home} – ${linked.away}. Cuando G22 cargue algo nuevo vuelve a mandar G22${g22 ? ` (G22 tiene ${g22.home} – ${g22.away})` : ''}.`
                : g22
                  ? `Siguiendo a G22: ${g22.home} – ${g22.away}. Si la carga viene atrasada, anotá abajo y se corrige.`
                  : 'Buscando el resultado en G22…'}
            </p>
            {linked.source === 'corregido' ? (
              <button type="button" onClick={() => patchNow({ link: { seen: null } })}>Volver a G22 ya</button>
            ) : null}
          </>
        ) : (
          <p className={styles.muted}>Los cargás con los botones de cada equipo. Para que salgan solos, traé los equipos de un partido de G22 con «Tomar también los puntos».</p>
        )}
      </section>

      <section className={styles.card}>
        <h2>Reloj</h2>
        <div className={styles.clock} data-expired={expired ? '' : undefined}>{mmss(shown)}</div>
        <div className={styles.buttons}>
          {state.clock.running
            ? <button type="button" className={styles.primary} onClick={() => void send({ clock: 'pause' })}>Pausar</button>
            : <button type="button" className={styles.primary} onClick={() => void send({ clock: 'start', state: state.status === 'previa' ? { status: 'vivo' } : undefined })}>Arrancar</button>}
          <button type="button" onClick={() => void send({ clock: 'reset' })}>Reiniciar</button>
        </div>
        <div className={styles.adjust} aria-label="Corregir el tiempo">
          {[-60, -10, -1, 1, 10, 60].map((delta) => (
            <button key={delta} type="button" onClick={() => void send({ clock: { adjust: state.clock.countdown ? -delta : delta } }, 'reloj')}>
              {delta > 0 ? '+' : '−'}{Math.abs(delta) >= 60 ? `${Math.abs(delta) / 60}′` : `${Math.abs(delta)}″`}
            </button>
          ))}
        </div>
        <div className={styles.inline}>
          <input value={setTime} onChange={(e) => setSetTime(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') fixTime(); }} placeholder="mm:ss" aria-label="Fijar tiempo (mm:ss)" />
          <button type="button" onClick={fixTime} disabled={parseMmss(setTime) === null}>Fijar tiempo</button>
        </div>
        <div className={styles.periods}>
          {['1T', '2T', 'HT', 'ET', 'PEN'].map((period) => (
            <button key={period} type="button" aria-pressed={state.period === period} onClick={() => patchNow({ period })}>{period}</button>
          ))}
          <DraftInput label="Período (texto libre)" value={state.period} maxLength={12} placeholder="Otro" onSave={(period) => patchNow({ period })} />
        </div>
        <div className={styles.pair}>
          <div className={styles.field}>
            <span>El período termina a los (min)</span>
            <DraftInput
              label="Minuto en que termina el período"
              type="number"
              min={0}
              max={180}
              value={String(Math.round(state.clock.limit / 60))}
              onSave={(raw) => patchNow({ clock: { limit: Math.max(0, Number(raw) || 0) * 60 } })}
            />
          </div>
          <div className={styles.field}>
            <span>Sin-bin de la amarilla (min)</span>
            <DraftInput label="Minutos de sin-bin" type="number" min={0} max={20} value={String(Math.round(state.sinBin / 60))} onSave={(raw) => patchNow({ sinBin: Math.max(0, Number(raw) || 0) * 60 })} />
          </div>
        </div>
        <label className={styles.check}>
          <input type="checkbox" checked={state.clock.countdown} onChange={(e) => patchNow({ clock: { countdown: e.target.checked } })} />
          <span>Contar para atrás (hasta 0). Al cumplirse el tiempo, el reloj se pone en rojo.</span>
        </label>
      </section>

      <section className={styles.card}>
        <h2>Shot clock</h2>
        {shot ? (
          <>
            <p className={styles.shotNow}>
              {shot.team ? `${state[shot.team].short} · ` : ''}Corriendo{shot.paused ? ' · en pausa' : shot.done ? ' · terminó' : ''}
            </p>
            <div className={styles.clock} data-expired={shot.urgent ? '' : undefined}>{shot.time}</div>
            <div className={styles.buttons}>
              {shot.paused
                ? <button type="button" className={styles.primary} onClick={() => void send({ shot: 'resume' })}>Seguir</button>
                : <button type="button" className={styles.primary} onClick={() => void send({ shot: 'pause' })} disabled={shot.done}>Pausar</button>}
              <button type="button" onClick={() => void send({ shot: 'stop' })}>Sacar</button>
            </div>
            {state.sport === 'rugby' ? <KickResult state={state} team={shot.team} send={send} /> : null}
          </>
        ) : (
          <p className={styles.muted}>Una cuenta corta debajo del marcador. Se va sola cuando llega a cero.</p>
        )}
        <div className={styles.periods} aria-label="Arrancar el shot clock">
          {SHOT_TIMES.map((seconds) => (
            <button key={seconds} type="button" onClick={() => void send({ shot: { start: { label: SHOT_LABEL, seconds, team: shotTeam || null } } })}>
              {mmss(seconds)}
            </button>
          ))}
        </div>
        <div className={styles.inline}>
          <input value={shotTime} placeholder="1:00" aria-label="Otro tiempo (mm:ss)" onChange={(e) => setShotTime(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') startOwnShot(); }} />
          <button type="button" onClick={startOwnShot} disabled={!parseMmss(shotTime)} title={parseMmss(shotTime) ? undefined : 'Poné el tiempo en mm:ss'}>Arrancar este tiempo</button>
          <select value={shotTeam} onChange={(e) => setShotTeam(e.target.value as '' | 'home' | 'away')} aria-label="De qué equipo es el shot clock">
            <option value="">Sin equipo</option>
            <option value="home">{state.home.short}</option>
            <option value="away">{state.away.short}</option>
          </select>
        </div>
        {!parseMmss(shotTime) ? <p className={styles.muted}>Poné el tiempo en mm:ss para arrancarlo.</p> : null}
        <label className={styles.check}>
          <input
            type="checkbox"
            checked={state.autoShot > 0}
            onChange={(e) => patchNow({ autoShot: e.target.checked ? CONVERSION_SECONDS : 0 })}
          />
          <span>Arranca solo después de cada try. La conversión, hecha o errada, lo saca.</span>
        </label>
        {state.autoShot > 0 ? (
          <label className={styles.field}>
            <span>Tiempo después del try</span>
            <select value={state.autoShot} onChange={(e) => patchNow({ autoShot: Number(e.target.value) })}>
              {[...new Set<number>([...SHOT_TIMES, state.autoShot])].sort((a, b) => a - b).map((seconds) => (
                <option key={seconds} value={seconds}>{mmss(seconds)}{seconds === CONVERSION_SECONDS ? ' (conversión)' : ''}</option>
              ))}
            </select>
          </label>
        ) : null}
      </section>

      {(['home', 'away'] as const).map((side) => {
        const team = state[side];
        return (
          <section className={styles.card} key={side} style={{ borderTopColor: team.color ?? undefined }}>
            <h2>{side === 'home' ? 'Local' : 'Visitante'} · {team.short}</h2>
            <div className={styles.score}>{teamScore(side)}</div>
            <label className={styles.field}>
              <span>Quién (opcional: sale en la placa)</span>
              <select value={scorer[side]} onChange={(e) => setScorer((current) => ({ ...current, [side]: e.target.value }))}>
                <option value="">— Sin jugador —</option>
                {team.players.map((player) => <option key={player} value={player}>{player}</option>)}
              </select>
            </label>
            <div className={styles.scoreButtons}>
              {SCORING[state.sport].map((button) => (
                <button key={button.type} type="button" className={styles.plus} onClick={() => score(side, button.type)}>
                  {button.label} <b>+{button.points}</b>
                </button>
              ))}
            </div>
            <div className={styles.cardButtons}>
              <button type="button" className={styles.yellow} onClick={() => score(side, 'yellow_card')}>Amarilla</button>
              <button type="button" className={styles.red} onClick={() => score(side, 'red_card')}>Roja</button>
              <button type="button" onClick={() => nudge(side, -1)}>−1 punto</button>
              <button type="button" onClick={() => nudge(side, 1)}>+1 punto</button>
            </div>
          </section>
        );
      })}

      <LineupsCard state={state} patchNow={patchNow} />
      <StatsCard state={state} patchNow={patchNow} />

      <section className={styles.card}>
        <h2>Últimos cargados</h2>
        {recent.length ? (
          <ul className={styles.events}>
            {recent.map((event) => (
              <li key={event.id}>
                <span>{Math.floor(event.at / 60) + 1}′ · {state[event.team].short} · {labelOf(state.sport, event.type)}{event.player ? ` · ${event.player}` : ''}</span>
                <button type="button" aria-label="Borrar este evento (resta sus puntos)" onClick={() => void send(withG22({ score: { undo: event.id } }))}>×</button>
              </li>
            ))}
          </ul>
        ) : <p className={styles.muted}>Lo que cargues aparece acá. Con la × lo borrás y se restan sus puntos.</p>}
        <button type="button" onClick={() => void send(withG22({ score: { undo: true } }))} disabled={!state.events.length}>Deshacer el último</button>
      </section>
    </div>
  );
}

/* ─── formaciones ─── */

/**
 * Los planteles que dibuja el overlay de formaciones: escritos a mano (uno por
 * renglón, «10 Juan Pérez», «(C)» para el capitán) o traídos de un partido de
 * G22. Cada lado se guarda con su botón.
 */
function LineupsCard({ state, patchNow }: { state: ManualScoreState; patchNow: (patch: Patch) => void }) {
  const [loading, setLoading] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  return (
    <section className={`${styles.card} ${styles.teamsCard}`}>
      <div className={styles.teamHead}>
        <h2>Formaciones</h2>
        <button type="button" className={styles.visible} data-on={state.showLineups ? '' : undefined} onClick={() => patchNow({ showLineups: !state.showLineups })}>
          {state.showLineups ? 'Visible · tocá para ocultar' : 'Oculta · tocá para mostrar'}
        </button>
      </div>
      <p className={styles.muted}>
        Un jugador por renglón: «10 Juan Pérez». Sumá «(C)» al capitán. {state.sport === 'rugby' ? 'Del 1 al 15 son titulares; del 16 en adelante, suplentes.' : 'Los primeros de la lista son los titulares.'}
      </p>
      <div className={styles.teamForms}>
        {(['home', 'away'] as const).map((side) => (
          <RosterForm key={side} label={`${side === 'home' ? 'Local' : 'Visitante'} · ${state[side].short}`} players={state[side].players} onSave={(players) => patchNow({ [side]: { players } })} />
        ))}
      </div>
      <div className={styles.field}>
        <span>O traé las formaciones de un partido de G22 (reemplaza las de los dos)</span>
        <MatchPicker
          actionLabel="Traer formaciones"
          onPick={(id, found) => {
            setLoading(true);
            setProblem(null);
            teamsFromMatch(id, found)
              .then((teams) => {
                const home = teams.home?.players ?? [];
                const away = teams.away?.players ?? [];
                if (!home.length && !away.length) { setProblem('Ese partido todavía no tiene formaciones cargadas en G22.'); return; }
                patchNow({ home: { players: home }, away: { players: away } });
              })
              .catch(() => setProblem('No se pudo leer el partido de G22.'))
              .finally(() => setLoading(false));
          }}
        />
        {loading ? <p className={styles.muted}>Trayendo formaciones…</p> : null}
        {problem ? <p className={styles.muted} role="alert">{problem}</p> : null}
      </div>
    </section>
  );
}

function RosterForm({ label, players, onSave }: { label: string; players: string[]; onSave: (players: string[]) => void }) {
  const saved = players.join('\n');
  const [draft, setDraft] = useState(saved);
  const [editing, setEditing] = useState(false);
  useEffect(() => { if (!editing) setDraft(saved); }, [saved, editing]);
  const dirty = editing && draft !== saved;
  const count = draft.split('\n').filter((line) => line.trim()).length;
  return (
    <div className={styles.teamForm}>
      <label className={styles.field}>
        <span>{label} · {count} jugadores</span>
        <textarea rows={8} value={draft} placeholder={'1 Juan Gómez\n2 Pedro Pérez\n…'} onChange={(e) => { setEditing(true); setDraft(e.target.value); }} />
      </label>
      {dirty ? (
        <div className={styles.buttons}>
          <button type="button" className={styles.primary} onClick={() => { setEditing(false); onSave(draft.split('\n').map((line) => line.trim()).filter(Boolean)); }}>Guardar formación</button>
          <button type="button" onClick={() => { setEditing(false); setDraft(saved); }}>Descartar</button>
        </div>
      ) : null}
    </div>
  );
}

/* ─── estadísticas ─── */

/**
 * Lo que dibuja el overlay de estadísticas: las contadas de los eventos (tries,
 * penales, tarjetas; de G22 si el marcador sigue a un partido) y filas propias.
 */
function StatsCard({ state, patchNow }: { state: ManualScoreState; patchNow: (patch: Patch) => void }) {
  const setRows = (rows: ManualStatRow[]) => patchNow({ stats: rows });
  const [label, setLabel] = useState('');
  const [home, setHome] = useState('');
  const [away, setAway] = useState('');
  const full = state.stats.length >= MAX_STAT_ROWS;
  const add = () => {
    if (!label.trim() || full) return;
    setRows([...state.stats, { id: `s${Date.now().toString(36)}`, label: label.trim(), home: home.trim(), away: away.trim() }]);
    setLabel(''); setHome(''); setAway('');
  };
  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= state.stats.length) return;
    const rows = [...state.stats];
    [rows[index], rows[target]] = [rows[target], rows[index]];
    setRows(rows);
  };
  const enter = (e: KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); add(); } };

  return (
    <section className={`${styles.card} ${styles.teamsCard}`}>
      <div className={styles.teamHead}>
        <h2>Estadísticas</h2>
        <button type="button" className={styles.visible} data-on={state.showStats ? '' : undefined} onClick={() => patchNow({ showStats: !state.showStats })}>
          {state.showStats ? 'Visible · tocá para ocultar' : 'Oculta · tocá para mostrar'}
        </button>
      </div>
      <label className={styles.check}>
        <input type="checkbox" checked={state.statsAuto} onChange={(e) => patchNow({ statsAuto: e.target.checked })} />
        <span>
          Contar solas {state.sport === 'rugby' ? 'tries, conversiones, penales' : 'los tantos'} y tarjetas
          {state.link ? ' desde el partido de G22 vinculado.' : ' desde lo que cargás en este panel.'}
        </span>
      </label>
      <p className={styles.muted}>Abajo de esas van las tuyas, en este orden. Escribí lo que quieras: «55%», «12/14» o un número.</p>
      {state.stats.length ? (
        <ol className={styles.statRows}>
          {state.stats.map((row, index) => (
            <li key={row.id}>
              <StatRowForm row={row} onSave={(next) => setRows(state.stats.map((other) => (other.id === row.id ? next : other)))} homeShort={state.home.short} awayShort={state.away.short} />
              <span className={styles.statActions}>
                <button type="button" aria-label={`Subir ${row.label}`} disabled={index === 0} onClick={() => move(index, -1)}>↑</button>
                <button type="button" aria-label={`Sacar ${row.label}`} onClick={() => setRows(state.stats.filter((other) => other.id !== row.id))}>×</button>
              </span>
            </li>
          ))}
        </ol>
      ) : null}
      <div className={styles.statNew}>
        <input value={label} maxLength={40} placeholder="Estadística (ej. Posesión)" aria-label="Nombre de la estadística nueva" onChange={(e) => setLabel(e.target.value)} onKeyDown={enter} />
        <input value={home} maxLength={12} placeholder={state.home.short} aria-label={`Valor de ${state.home.short}`} onChange={(e) => setHome(e.target.value)} onKeyDown={enter} />
        <input value={away} maxLength={12} placeholder={state.away.short} aria-label={`Valor de ${state.away.short}`} onChange={(e) => setAway(e.target.value)} onKeyDown={enter} />
        <button type="button" className={styles.primary} onClick={add} disabled={!label.trim() || full}>+ Agregar</button>
      </div>
      {full ? <p className={styles.muted}>Entran hasta {MAX_STAT_ROWS} filas propias.</p> : !label.trim() ? <p className={styles.muted}>Escribí el nombre de la estadística para agregarla.</p> : null}
    </section>
  );
}

function StatRowForm({ row, onSave, homeShort, awayShort }: { row: ManualStatRow; onSave: (row: ManualStatRow) => void; homeShort: string; awayShort: string }) {
  const [draft, setDraft] = useState(row);
  const [editing, setEditing] = useState(false);
  useEffect(() => { if (!editing) setDraft(row); }, [row, editing]);
  const dirty = editing && (draft.label !== row.label || draft.home !== row.home || draft.away !== row.away);
  const change = (patch: Partial<ManualStatRow>) => { setEditing(true); setDraft((current) => ({ ...current, ...patch })); };
  const save = () => { setEditing(false); if (draft.label.trim()) onSave({ ...draft, label: draft.label.trim() }); else setDraft(row); };
  const enter = (e: KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); save(); } if (e.key === 'Escape') { setEditing(false); setDraft(row); } };
  return (
    <span className={styles.statNew} data-dirty={dirty ? '' : undefined}>
      <input value={draft.label} maxLength={40} aria-label="Estadística" onChange={(e) => change({ label: e.target.value })} onKeyDown={enter} />
      <input value={draft.home} maxLength={12} aria-label={`Valor de ${homeShort}`} onChange={(e) => change({ home: e.target.value })} onKeyDown={enter} />
      <input value={draft.away} maxLength={12} aria-label={`Valor de ${awayShort}`} onChange={(e) => change({ away: e.target.value })} onKeyDown={enter} />
      {dirty ? <button type="button" className={styles.primary} onClick={save}>Guardar</button> : null}
    </span>
  );
}

type TeamFields = { name: string; short: string; color: string | null; logo: string | null; players: string[] };

/**
 * Un equipo del marcador, editable en cualquier momento. Elegir un club de G22
 * lo cambia de una; lo escrito a mano se guarda junto con «Guardar equipo».
 */
function TeamForm({ side, team, onSave }: { side: 'home' | 'away'; team: TeamFields; onSave: (team: Partial<TeamFields>) => void }) {
  const label = side === 'home' ? 'Local' : 'Visitante';
  const fromTeam = () => ({ name: team.name, short: team.short, color: team.color ?? (side === 'home' ? '#00a365' : '#f2f2f2'), logo: team.logo ?? '', players: team.players.join('\n') });
  const [draft, setDraft] = useState(fromTeam);
  const [editing, setEditing] = useState(false);
  const saved = fromTeam();
  const dirty = editing && (draft.name !== saved.name || draft.short !== saved.short || draft.color !== saved.color || draft.logo !== saved.logo || draft.players !== saved.players);

  // Lo que llega del servidor se muestra solo si acá no hay nada a medio escribir.
  const savedKey = `${saved.name}|${saved.short}|${saved.color}|${saved.logo}|${saved.players}`;
  useEffect(() => {
    if (!editing) setDraft(fromTeam());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedKey, editing]);

  const change = (patch: Partial<typeof draft>) => { setEditing(true); setDraft((current) => ({ ...current, ...patch })); };
  const save = () => {
    setEditing(false);
    onSave({
      name: draft.name.trim() || saved.name,
      short: draft.short.trim() || saved.short,
      color: draft.color,
      logo: draft.logo.trim() || null,
      players: draft.players.split('\n').map((line) => line.trim()).filter(Boolean),
    });
  };
  const cancel = () => { setEditing(false); setDraft(fromTeam()); };

  return (
    <div className={styles.teamForm} style={{ ['--team-color' as string]: draft.color }}>
      <div className={styles.teamFormHead}>
        {/* eslint-disable-next-line @next/next/no-img-element -- escudo de cualquier dominio, chico */}
        {team.logo ? <img src={team.logo} alt="" loading="lazy" /> : null}
        <div>
          <small>{label}</small>
          <b>{team.name}</b>
        </div>
      </div>
      <div className={styles.field}>
        <span>Cambiar por un club de G22 (nombre, sigla, color y escudo)</span>
        <ClubPicker
          label={`Buscar club ${label.toLowerCase()}`}
          onPick={(club) => { setEditing(false); onSave({ name: club.name, short: club.short, color: club.color ?? team.color, logo: club.logo }); }}
        />
      </div>
      <div className={styles.teamFormRow}>
        <label className={styles.field}>
          <span>Nombre</span>
          <input value={draft.name} maxLength={40} onChange={(e) => change({ name: e.target.value })} />
        </label>
        <label className={styles.field}>
          <span>Sigla</span>
          <input value={draft.short} maxLength={16} onChange={(e) => change({ short: e.target.value.toUpperCase() })} />
        </label>
        <label className={styles.field}>
          <span>Color</span>
          <input type="color" value={draft.color} onChange={(e) => change({ color: e.target.value })} aria-label={`Color del ${label.toLowerCase()}`} />
        </label>
      </div>
      <details className={styles.details}>
        <summary>Escudo</summary>
        <label className={styles.field}>
          <span>Escudo (link https a una imagen, opcional)</span>
          <input value={draft.logo} placeholder="https://…/escudo.png" onChange={(e) => change({ logo: e.target.value })} />
        </label>
      </details>
      {dirty ? (
        <div className={styles.buttons}>
          <button type="button" className={styles.primary} onClick={save}>Guardar {label.toLowerCase()}</button>
          <button type="button" onClick={cancel}>Descartar</button>
        </div>
      ) : null}
    </div>
  );
}

function labelOf(sport: ManualSport, type: string) {
  if (type === 'yellow_card') return 'Amarilla';
  if (type === 'red_card') return 'Roja';
  return SCORING[sport].find((button) => button.type === type)?.label ?? type;
}

/* ─── titulares (noticiero) ─── */

function HeadlinePanel({
  state,
  offset,
  patchNow,
}: {
  state: ManualHeadlineState;
  offset: number;
  patchNow: (patch: Patch) => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);
  const onAir = currentHeadline(state, now + offset).index;

  const setItems = (items: HeadlineItem[]) => patchNow({ items });
  const saveItem = (index: number, fields: Pick<HeadlineItem, 'kicker' | 'title' | 'subtitle'>) =>
    setItems(state.items.map((item, i) => (i === index ? { ...item, ...fields } : item)));
  const add = (fields: Pick<HeadlineItem, 'kicker' | 'title' | 'subtitle'>) => setItems([...state.items, { id: `h${Date.now().toString(36)}`, ...fields }]);
  const remove = (index: number) => setItems(state.items.filter((_, i) => i !== index));
  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= state.items.length) return;
    const items = [...state.items];
    [items[index], items[target]] = [items[target], items[index]];
    setItems(items);
  };
  const go = (index: number) => patchNow({ current: (index + state.items.length) % state.items.length, rotate: 0, visible: true });

  return (
    <div className={styles.grid}>
      <section className={styles.card}>
        <h2>Al aire</h2>
        <button type="button" className={styles.visible} data-on={state.visible ? '' : undefined} onClick={() => patchNow({ visible: !state.visible })}>
          {state.visible ? 'Al aire · tocá para sacarlo' : 'Fuera del aire · tocá para mostrarlo'}
        </button>
        <div className={styles.buttons}>
          <button type="button" className={styles.primary} onClick={() => go(onAir + 1)}>Siguiente título</button>
          <button type="button" onClick={() => go(onAir - 1)}>Anterior</button>
        </div>
        <div className={styles.segment} role="radiogroup" aria-label="Estilo">
          {([['noticiero', 'Noticiero'], ['persona', 'Nombre de quien habla'], ['tarjeta', 'Tarjeta']] as const).map(([style, label]) => (
            <button key={style} type="button" role="radio" aria-checked={state.style === style} onClick={() => patchNow({ style })}>{label}</button>
          ))}
        </div>
        <div className={styles.field}>
          <span>Rotar solos cada (segundos, 0 = a mano)</span>
          <DraftInput label="Segundos de rotación" type="number" min={0} max={600} value={String(state.rotate)} onSave={(raw) => patchNow({ rotate: Math.max(0, Number(raw) || 0) })} />
        </div>
        <div className={styles.field}>
          <span>Texto que corre abajo (opcional, solo noticiero)</span>
          <DraftInput label="Texto que corre abajo" value={state.ticker} maxLength={400} onSave={(ticker) => patchNow({ ticker })} />
        </div>
      </section>

      <section className={styles.card}>
        <h2>Títulos ({state.items.length})</h2>
        <NewHeadline persona={state.style === 'persona'} kicker={state.items.at(-1)?.kicker ?? ''} disabled={state.items.length >= 30} onAdd={add} />
        <ol className={styles.headlines}>
          {state.items.map((item, index) => (
            <li key={item.id} data-on={index === onAir ? '' : undefined}>
              <HeadlineFields item={item} persona={state.style === 'persona'} onSave={(fields) => saveItem(index, fields)} />
              <div className={styles.headlineActions}>
                <button type="button" className={index === onAir ? styles.primary : undefined} onClick={() => go(index)}>
                  {index === onAir ? 'Al aire' : 'Mostrar'}
                </button>
                <button type="button" aria-label="Subir" onClick={() => move(index, -1)} disabled={index === 0}>↑</button>
                <button type="button" aria-label="Bajar" onClick={() => move(index, 1)} disabled={index === state.items.length - 1}>↓</button>
                <button type="button" aria-label={`Borrar «${item.title || 'título'}»`} onClick={() => remove(index)} disabled={state.items.length === 1}>×</button>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

type HeadlineText = Pick<HeadlineItem, 'kicker' | 'title' | 'subtitle'>;

function headlinePlaceholders(persona: boolean) {
  return persona
    ? { kicker: 'Etiqueta (ej. COMENTARISTA)', title: 'Nombre', subtitle: 'Rol o club' }
    : { kicker: 'Antetítulo (ej. ÚLTIMO MOMENTO)', title: 'Titular', subtitle: 'Bajada (opcional)' };
}

/** Un título de la lista: se corrige entero y sale al aire recién con «Guardar». */
function HeadlineFields({ item, persona, onSave }: { item: HeadlineItem; persona: boolean; onSave: (fields: HeadlineText) => void }) {
  const fromItem = (): HeadlineText => ({ kicker: item.kicker, title: item.title, subtitle: item.subtitle });
  const [draft, setDraft] = useState(fromItem);
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    if (!editing) setDraft({ kicker: item.kicker, title: item.title, subtitle: item.subtitle });
  }, [item.kicker, item.title, item.subtitle, editing]);
  const dirty = editing && (draft.kicker !== item.kicker || draft.title !== item.title || draft.subtitle !== item.subtitle);
  const change = (patch: Partial<HeadlineText>) => { setEditing(true); setDraft((current) => ({ ...current, ...patch })); };
  const save = () => { setEditing(false); onSave(draft); };
  const cancel = () => { setEditing(false); setDraft(fromItem()); };
  const hints = headlinePlaceholders(persona);
  const enter = (e: KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); save(); } if (e.key === 'Escape') cancel(); };

  return (
    <div className={styles.headlineFields}>
      <input value={draft.kicker} maxLength={40} placeholder={hints.kicker} aria-label="Antetítulo" onChange={(e) => change({ kicker: e.target.value })} onKeyDown={enter} />
      <input value={draft.title} maxLength={140} placeholder={hints.title} aria-label="Título" onChange={(e) => change({ title: e.target.value })} onKeyDown={enter} />
      <input value={draft.subtitle} maxLength={200} placeholder={hints.subtitle} aria-label="Bajada" onChange={(e) => change({ subtitle: e.target.value })} onKeyDown={enter} />
      {dirty ? (
        <div className={styles.buttons}>
          <button type="button" className={styles.primary} onClick={save} disabled={!draft.title.trim()} title={draft.title.trim() ? undefined : 'Escribí el título para guardarlo.'}>Guardar</button>
          <button type="button" onClick={cancel}>Descartar</button>
        </div>
      ) : null}
    </div>
  );
}

/** Un título nuevo: se escribe todo y recién «Agregar» lo manda. */
function NewHeadline({ persona, kicker, disabled, onAdd }: { persona: boolean; kicker: string; disabled: boolean; onAdd: (fields: HeadlineText) => void }) {
  const empty = (): HeadlineText => ({ kicker, title: '', subtitle: '' });
  const [draft, setDraft] = useState(empty);
  const hints = headlinePlaceholders(persona);
  const ready = Boolean(draft.title.trim()) && !disabled;
  const add = () => {
    if (!ready) return;
    onAdd({ kicker: draft.kicker.trim(), title: draft.title.trim(), subtitle: draft.subtitle.trim() });
    setDraft({ kicker: draft.kicker, title: '', subtitle: '' });
  };
  const enter = (e: KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); add(); } };

  return (
    <div className={styles.newHeadline}>
      <span className={styles.muted}>Título nuevo</span>
      <input value={draft.kicker} maxLength={40} placeholder={hints.kicker} aria-label="Antetítulo del título nuevo" onChange={(e) => setDraft({ ...draft, kicker: e.target.value })} onKeyDown={enter} />
      <input value={draft.title} maxLength={140} placeholder={hints.title} aria-label="Título nuevo" onChange={(e) => setDraft({ ...draft, title: e.target.value })} onKeyDown={enter} />
      <input value={draft.subtitle} maxLength={200} placeholder={hints.subtitle} aria-label="Bajada del título nuevo" onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })} onKeyDown={enter} />
      <button type="button" className={styles.primary} onClick={add} disabled={!ready}>+ Agregar título</button>
      {!ready ? <p className={styles.muted}>{disabled ? 'Entran hasta 30 títulos. Borrá uno para sumar otro.' : 'Escribí el título para agregarlo.'}</p> : null}
    </div>
  );
}

/* ─── varios marcadores ─── */

type DraftTeam = { name: string; short: string; color: string | null; logo: string | null };
const EMPTY_TEAM: DraftTeam = { name: '', short: '', color: null, logo: null };

const STATUS_LABELS: Record<ManualScoreState['status'], string> = { previa: 'Previa', vivo: 'En vivo', final: 'Final' };

/**
 * Los partidos del marcador: el que está al aire y la fila de los que siguen.
 * «Pasar al siguiente» saca al aire el primero de la fila (el overlay hace el
 * cambio animado) y el que sale va al final, con su resultado y el reloj parado.
 */
function GamesCard({ state, send }: { state: ManualScoreState; send: (payload: Payload) => Promise<void> }) {
  const [adding, setAdding] = useState(false);
  const [home, setHome] = useState<DraftTeam>(EMPTY_TEAM);
  const [away, setAway] = useState<DraftTeam>(EMPTY_TEAM);
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [confirming, setConfirming] = useState<string | null>(null);
  const full = state.queue.length >= MAX_GAMES - 1;
  const next = state.queue[0] ?? null;

  const reset = () => { setHome(EMPTY_TEAM); setAway(EMPTY_TEAM); setTitle(''); setAdding(false); };
  const clean = (team: DraftTeam) => (team.name.trim() ? { ...team, name: team.name.trim(), short: team.short.trim() || undefined } : undefined);
  const add = () => {
    void send({ game: { add: { home: clean(home), away: clean(away), title: title.trim() || undefined } } });
    reset();
  };
  const missing = !home.name.trim() || !away.name.trim() ? 'Poné los dos equipos (o elegí cada club) para agregarlo.' : null;

  return (
    <section className={`${styles.card} ${styles.gamesCard}`}>
      <div className={styles.gamesHead}>
        <h2>Partidos de este marcador · {state.queue.length + 1}</h2>
        {next ? (
          <button type="button" className={styles.primaryBtn} onClick={() => void send({ game: { switch: next.id } })}>
            Pasar al siguiente: {next.home.short} vs {next.away.short} →
          </button>
        ) : null}
      </div>

      <ol className={styles.games}>
        <li data-on="">
          <span className={styles.gameOnAir}>Al aire</span>
          <span className={styles.gameName}>{state.home.name} <b>{state.home.score} – {state.away.score}</b> {state.away.name}</span>
          <span className={styles.muted}>{STATUS_LABELS[state.status]}</span>
        </li>
        {state.queue.map((game, index) => (
          <li key={game.id}>
            <span className={styles.gameOrder}>{index === 0 ? 'Sigue' : `${index + 1}°`}</span>
            <span className={styles.gameName}>{game.home.name} <b>{game.home.score} – {game.away.score}</b> {game.away.name}</span>
            <span className={styles.gameActions}>
              <button type="button" onClick={() => void send({ game: { switch: game.id } })}>Pasar al aire</button>
              {confirming === game.id ? (
                <>
                  <button type="button" className={styles.dangerBtn} onClick={() => { setConfirming(null); void send({ game: { remove: game.id } }); }}>Sacarlo</button>
                  <button type="button" onClick={() => setConfirming(null)}>No</button>
                </>
              ) : (
                <button type="button" aria-label={`Sacar ${game.home.name} vs ${game.away.name}`} onClick={() => setConfirming(game.id)}>×</button>
              )}
            </span>
          </li>
        ))}
      </ol>

      {!state.queue.length ? (
        <p className={styles.muted}>¿Transmitís varios partidos? Sumalos acá y, cuando termine este, pasás al siguiente con un toque: la URL de OBS es la misma y cada partido guarda su resultado.</p>
      ) : null}

      {adding ? (
        <div className={styles.gameForm}>
          <div className={styles.field}>
            <span>Traer los dos equipos de un partido de G22</span>
            <MatchPicker
              actionLabel="Agregar este partido"
              onPick={(id, found) => {
                setLoading(true);
                teamsFromMatch(id, found)
                  .then((teams) => {
                    void send({ game: { add: { sport: teams.sport, home: teams.home ?? undefined, away: teams.away ?? undefined, title: teams.title ?? undefined } } });
                    reset();
                  })
                  .catch(() => undefined)
                  .finally(() => setLoading(false));
              }}
            />
            {loading ? <p className={styles.muted}>Trayendo equipos…</p> : null}
          </div>
          <p className={styles.muted}>O cargalo a mano:</p>
          <div className={styles.gameTeams}>
            {([['Local', home, setHome], ['Visitante', away, setAway]] as const).map(([label, team, setTeam]) => (
              <div key={label} className={styles.field}>
                <span>{label}</span>
                <ClubPicker label={`Buscar club ${label.toLowerCase()}`} onPick={(club) => setTeam({ name: club.name, short: club.short, color: club.color, logo: club.logo })} />
                <input value={team.name} maxLength={40} placeholder="Nombre" onChange={(e) => setTeam({ ...team, name: e.target.value })} aria-label={`Nombre del ${label.toLowerCase()}`} />
                <div className={styles.gameTeamRow}>
                  <input value={team.short} maxLength={16} placeholder="Sigla" onChange={(e) => setTeam({ ...team, short: e.target.value })} aria-label={`Sigla del ${label.toLowerCase()}`} />
                  <input type="color" value={team.color ?? (label === 'Local' ? '#00a365' : '#f2f2f2')} onChange={(e) => setTeam({ ...team, color: e.target.value })} aria-label={`Color del ${label.toLowerCase()}`} />
                </div>
              </div>
            ))}
          </div>
          <label className={styles.field}>
            <span>Título (torneo, opcional)</span>
            <input value={title} maxLength={60} placeholder={state.title || 'Igual que el de ahora'} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <div className={styles.gameActions}>
            <button type="button" className={styles.primaryBtn} disabled={Boolean(missing)} title={missing ?? undefined} onClick={add}>Agregar a la fila</button>
            <button type="button" onClick={reset}>Cancelar</button>
          </div>
          {missing ? <p className={styles.muted}>{missing}</p> : null}
        </div>
      ) : (
        <button type="button" className={styles.primaryBtn} onClick={() => setAdding(true)} disabled={full} title={full ? `Entran hasta ${MAX_GAMES} partidos` : undefined}>
          + Sumar otro partido
        </button>
      )}
      {full && !adding ? <p className={styles.muted}>Llegaste a {MAX_GAMES} partidos. Sacá uno que ya terminó para sumar otro.</p> : null}
    </section>
  );
}

/* ─── resultado de la patada ─── */

const KICKS: Array<{ type: string; made: string; missed: string; points: number }> = [
  { type: 'conversion', made: 'Conversión acertada', missed: 'Conversión fallida', points: 2 },
  { type: 'penalty_goal', made: 'Penal convertido', missed: 'Penal fallido', points: 3 },
];

/**
 * Con el shot clock corriendo: cómo terminó la patada. La acertada suma los
 * puntos (y el servidor corta el shot clock al cargarla); la fallida solo lo
 * corta. Si el shot clock no tiene equipo, se elige de quién fue.
 */
function KickResult({ state, team, send }: { state: ManualScoreState; team: 'home' | 'away' | null; send: (payload: Payload) => Promise<void> }) {
  const sides = team ? [team] : (['home', 'away'] as const);
  return (
    <div className={styles.kick}>
      <span className={styles.kickTitle}>Resultado de la patada</span>
      {sides.map((side) => (
        <div key={side} className={styles.kickRow}>
          {!team ? <b className={styles.kickTeam}>{state[side].short}</b> : null}
          {KICKS.map((kick) => (
            <span key={kick.type} className={styles.kickPair}>
              <button type="button" className={styles.kickMade} onClick={() => void send({ score: { event: { team: side, type: kick.type, player: null } } })}>
                {kick.made} <b>+{kick.points}</b>
              </button>
              <button type="button" className={styles.kickMissed} onClick={() => void send({ shot: 'stop' })}>
                {kick.missed}
              </button>
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}
