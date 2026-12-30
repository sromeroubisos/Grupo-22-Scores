'use client';

import { useId, useState } from 'react';
import type { ManualScoreState } from '@/lib/overlay/manualOverlay';
import { countdownView, liveScene, sceneDef, type TvAuto, type TvScene, type TvSceneId } from '@/lib/overlay/tvShow';
import { TournamentPicker } from '../../_builder/Pickers';
import base from './control.module.css';
import styles from './tvPanel.module.css';

/**
 * La mesa de la transmisión completa: qué gráfica sale al aire, a mano o sola.
 * Un toque la manda; las que duran se sacan solas y «Sacar» corta cualquiera.
 */

type Side = 'home' | 'away' | null;
type AirFields = Partial<Omit<TvScene, 'id' | 'at'>>;

const GROUPS: Array<{ label: string; scenes: TvSceneId[] }> = [
  { label: 'Previa', scenes: ['presentacion', 'local', 'visita'] },
  { label: 'Datos', scenes: ['estadisticas', 'tabla', 'goleadores', 'fecha'] },
  { label: 'Cierre', scenes: ['cortina', 'entretiempo', 'final'] },
];

const AUTO: Array<{ key: keyof TvAuto; label: string; hint: string }> = [
  { key: 'anuncios', label: 'Tantos y tarjetas', hint: 'Una placa con el jugador cada vez que cargás uno.' },
  { key: 'previa', label: 'Previa', hint: 'Con el partido en «Previa», rotan presentación, formaciones y tabla.' },
  { key: 'entretiempo', label: 'Entretiempo', hint: 'Con el período en HT, rotan resultado, estadísticas y tabla.' },
  { key: 'final', label: 'Final', hint: 'Con el partido en «Final», rotan resultado, estadísticas y tabla.' },
  { key: 'otros', label: 'Otros partidos', hint: 'Avisa cuando suma alguien en otro partido de la fecha.' },
];

export default function TvPanel({ state, serverNow, onAir, onAuto, onTournament }: {
  state: ManualScoreState;
  serverNow: number;
  onAir: (action: 'stop' | { air: AirFields & { id: TvSceneId } }) => void;
  onAuto: (auto: Partial<TvAuto>) => void;
  onTournament: (tournament: { id: string; name: string } | null) => void;
}) {
  const { tv } = state;
  const live = liveScene(tv.scene, serverNow);
  const liveDef = live ? sceneDef(live.id) : null;
  const left = live && live.id !== 'cuenta' && live.seconds > 0 ? Math.max(0, Math.ceil(live.seconds - (serverNow - Date.parse(live.at)) / 1000)) : null;
  const hasTournament = Boolean(tv.tournament || state.link);
  const air = (id: TvSceneId, fields: AirFields = {}) => onAir({ air: { id, ...fields } });

  /** Por qué no se puede mandar, o null si se puede. */
  const blocked = (id: TvSceneId): string | null => {
    const { needs } = sceneDef(id);
    if (needs === 'torneo' && !hasTournament) return 'Elegí el torneo más abajo';
    if (needs === 'local' && !state.home.players.length) return 'Falta el plantel local';
    if (needs === 'visita' && !state.away.players.length) return 'Falta el plantel visitante';
    return null;
  };

  return (
    <section className={`${base.card} ${styles.desk}`}>
      <h2>Al aire</h2>
      <div className={styles.now} data-on={live ? '' : undefined} role="status">
        <span>{live && liveDef ? <><b>{liveDef.label}</b>{live.id === 'cuenta' ? ` · ${countdownView(live, serverNow).text}` : left !== null ? ` · sale en ${left} s` : ' · hasta que la saques'}</> : 'Solo el marcador'}</span>
        <button type="button" disabled={!live} title={live ? undefined : 'No hay ninguna gráfica mandada a mano.'} onClick={() => onAir('stop')}>Sacar</button>
      </div>

      {GROUPS.map((group) => (
        <div key={group.label} className={styles.group}>
          <h3>{group.label}</h3>
          <div className={styles.scenes}>
            {group.scenes.map((id) => {
              const why = blocked(id);
              return (
                <button key={id} type="button" aria-pressed={live?.id === id} disabled={Boolean(why)} onClick={() => (live?.id === id ? onAir('stop') : air(id))}>
                  <b>{sceneDef(id).label}</b>
                  {why ? <small>{why}</small> : null}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      <TmoDesk state={state} live={live?.id === 'tmo' ? live : null} air={air} />
      <PlayerDesk state={state} air={air} />
      <TextDesk air={air} />

      <div className={styles.group}>
        <h3>Sale solo</h3>
        {AUTO.map((item) => (
          <label key={item.key} className={styles.auto}>
            <input type="checkbox" checked={tv.auto[item.key]} onChange={(event) => onAuto({ [item.key]: event.target.checked })} />
            <span><b>{item.label}</b><small>{item.hint}</small></span>
          </label>
        ))}
      </div>

      <div className={styles.group}>
        <h3>Torneo de las tablas</h3>
        {tv.tournament ? (
          <div className={styles.now}>
            <span><b>{tv.tournament.name}</b></span>
            <button type="button" onClick={() => onTournament(null)}>Cambiar</button>
          </div>
        ) : (
          <>
            <p className={base.muted}>{state.link ? 'Se usa el del partido de G22. Si querés otro, elegilo.' : 'Para la tabla, los goleadores y los otros partidos.'}</p>
            <TournamentPicker onPick={(tournament) => onTournament({ id: tournament.id, name: tournament.name })} />
          </>
        )}
      </div>
    </section>
  );
}

type Air = (id: TvSceneId, fields?: AirFields) => void;

function SideSegment({ state, value, onChange, optional = false }: { state: ManualScoreState; value: Side; onChange: (side: Side) => void; optional?: boolean }) {
  const options: Side[] = optional ? [null, 'home', 'away'] : ['home', 'away'];
  return (
    <div className={base.segment} role="radiogroup" aria-label="Club">
      {options.map((side) => (
        <button key={side ?? 'nadie'} type="button" role="radio" aria-checked={value === side} onClick={() => onChange(side)}>
          {side ? state[side].short || state[side].name || (side === 'home' ? 'Local' : 'Visitante') : 'Ninguno'}
        </button>
      ))}
    </div>
  );
}

function TmoDesk({ state, live, air }: { state: ManualScoreState; live: TvScene | null; air: Air }) {
  const [side, setSide] = useState<Side>(null);
  const [text, setText] = useState('');
  const team = live ? live.team : side;
  const decide = (tone: 'si' | 'no') => air('tmo', { team, tone, title: text.trim(), seconds: 6 });
  return (
    <div className={styles.group}>
      <h3>TMO</h3>
      <SideSegment state={state} value={side} onChange={setSide} optional />
      <label className={base.field}>
        <span>Texto (vacío: el de siempre)</span>
        <input value={text} maxLength={40} placeholder="Ej. Penal y amarilla" onChange={(event) => setText(event.target.value)} />
      </label>
      <div className={styles.scenes}>
        <button type="button" aria-pressed={live?.tone === 'espera'} onClick={() => air('tmo', { team: side, tone: 'espera', seconds: 0 })}><b>En revisión</b></button>
        <button type="button" data-tone="si" onClick={() => decide('si')}><b>Convalidado</b></button>
        <button type="button" data-tone="no" onClick={() => decide('no')}><b>No hay try</b></button>
      </div>
    </div>
  );
}

function PlayerDesk({ state, air }: { state: ManualScoreState; air: Air }) {
  const list = useId();
  const [side, setSide] = useState<Side>('home');
  const [player, setPlayer] = useState('');
  const [out, setOut] = useState('');
  const [detail, setDetail] = useState('');
  const ready = Boolean(player.trim());
  const why = ready ? undefined : 'Escribí el jugador.';
  const send = (id: 'cambio' | 'jugador') => {
    air(id, { team: side, title: player.trim(), subtitle: (id === 'cambio' ? out : detail).trim() });
    setPlayer('');
    setOut('');
    setDetail('');
  };
  return (
    <div className={styles.group}>
      <h3>Cambio o figura</h3>
      <SideSegment state={state} value={side} onChange={setSide} />
      <datalist id={list}>{(side ? state[side].players : []).map((name) => <option key={name} value={name} />)}</datalist>
      <label className={base.field}>
        <span>Jugador (en un cambio, el que entra)</span>
        <input list={list} value={player} maxLength={60} placeholder="16 Diego Rojas" onChange={(event) => setPlayer(event.target.value)} />
      </label>
      <div className={base.pair}>
        <label className={base.field}>
          <span>Sale (cambio)</span>
          <input list={list} value={out} maxLength={60} onChange={(event) => setOut(event.target.value)} />
        </label>
        <label className={base.field}>
          <span>Detalle (figura)</span>
          <input value={detail} maxLength={60} placeholder="Ej. 3 tries" onChange={(event) => setDetail(event.target.value)} />
        </label>
      </div>
      <div className={styles.scenes}>
        <button type="button" disabled={!ready} title={why} onClick={() => send('cambio')}><b>Mandar cambio</b></button>
        <button type="button" disabled={!ready} title={why} onClick={() => send('jugador')}><b>Mandar figura</b></button>
      </div>
      {ready ? null : <p className={base.muted}>Escribí el jugador para mandarlo.</p>}
    </div>
  );
}

function TextDesk({ air }: { air: Air }) {
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [minutes, setMinutes] = useState('10');
  const wait = Math.round(Number(minutes.replace(',', '.')) * 60);
  const validWait = Number.isFinite(wait) && wait >= 5 && wait <= 10_800;
  return (
    <>
      <div className={styles.group}>
        <h3>Rótulo con nombre</h3>
        <div className={base.pair}>
          <label className={base.field}><span>Nombre</span><input value={name} maxLength={60} onChange={(event) => setName(event.target.value)} /></label>
          <label className={base.field}><span>Rol</span><input value={role} maxLength={60} placeholder="Relato" onChange={(event) => setRole(event.target.value)} /></label>
        </div>
        <button type="button" disabled={!name.trim()} onClick={() => air('rotulo', { title: name.trim(), subtitle: role.trim() })}>{name.trim() ? 'Mandar rótulo' : 'Escribí el nombre para mandarlo'}</button>
      </div>
      <div className={styles.group}>
        <h3>Cuenta regresiva</h3>
        <div className={base.inline}>
          <input value={minutes} inputMode="decimal" aria-label="Minutos de la cuenta" onChange={(event) => setMinutes(event.target.value)} />
          <button type="button" disabled={!validWait} onClick={() => air('cuenta', { seconds: wait })}>{validWait ? 'Arrancar' : 'Poné los minutos'}</button>
        </div>
      </div>
    </>
  );
}
