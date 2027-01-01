'use client';

import { useId, useState } from 'react';
import type { ManualScoreState } from '@/lib/overlay/manualOverlay';
import { MAX_CARD_FACTS, MAX_COMPARE_ROWS, MAX_ROW_PLAYERS, type TvCompareRow, type TvPlayer } from '@/lib/overlay/tvPlayers';
import type { TvScene } from '@/lib/overlay/tvShow';
import { PhotoField, SideSegment, sideName, type Air, type Side, type UploadImage } from './deskParts';
import base from './control.module.css';
import styles from './tvPanel.module.css';

/** Las mesas de las gráficas de jugadores, la etiqueta y el marco. */

type Props = { state: ManualScoreState; live: TvScene | null; air: Air; stop: () => void };

/** Qué se suele medir en cada deporte. Se puede cambiar por cualquier otra cosa. */
const MEASURES: Record<string, string[]> = {
  rugby: ['Partidos', 'Puntos', 'Tries', 'Tackles', 'Metros', 'Quiebres'],
  futbol: ['Partidos', 'Goles', 'Asistencias', 'Remates', 'Pases', 'Recuperaciones'],
  hockey: ['Partidos', 'Goles', 'Asistencias', 'Remates', 'Pases', 'Recuperaciones'],
  basquet: ['Partidos', 'Puntos', 'Rebotes', 'Asistencias', 'Triples', 'Recuperaciones'],
};
const measuresOf = (sport: string) => MEASURES[sport] ?? ['Partidos', 'Puntos', 'Edad'];

const swap = <T,>(list: readonly T[], index: number, patch: Partial<T>): T[] => list.map((item, at) => (at === index ? { ...item, ...patch } : item));
const empty = (team: Side): TvPlayer => ({ team, name: '', photo: null, detail: '' });

export function CompareDesk({ state, live, air, stop, uploadImage }: Props & { uploadImage: UploadImage }) {
  const id = useId();
  const [players, setPlayers] = useState<TvPlayer[]>([empty('home'), empty('away')]);
  const [rows, setRows] = useState<TvCompareRow[]>(() => measuresOf(state.sport).slice(0, 4).map((label) => ({ label, home: '', away: '' })));
  const [busy, setBusy] = useState(0);
  const filled = rows.filter((row) => row.label.trim() && (row.home.trim() || row.away.trim()));
  const missing = players.some((player) => !player.name.trim()) ? 'Escribí los dos jugadores' : !filled.length ? 'Cargá al menos un dato' : busy ? 'Subiendo la foto' : null;
  return (
    <div className={styles.group}>
      <h3>Comparar dos jugadores</h3>
      <p className={base.muted}>Foto de cada uno, un radar y los números enfrentados. El radar sale con tres datos o más.</p>
      {players.map((player, index) => (
        <fieldset key={index} className={styles.fact}>
          <legend>Jugador {index + 1}</legend>
          <SideSegment state={state} value={player.team} onChange={(team) => setPlayers((all) => swap(all, index, { team }))} />
          <datalist id={`${id}-${index}`}>{(player.team ? state[player.team].players : []).map((name) => <option key={name} value={name} />)}</datalist>
          <div className={base.pair}>
            <label className={base.field}><span>Jugador</span><input list={`${id}-${index}`} value={player.name} maxLength={60} placeholder="10 Simón Herrera" onChange={(event) => setPlayers((all) => swap(all, index, { name: event.target.value }))} /></label>
            <label className={base.field}><span>Debajo</span><input value={player.detail} maxLength={30} placeholder="Ej. Apertura" onChange={(event) => setPlayers((all) => swap(all, index, { detail: event.target.value }))} /></label>
          </div>
          <PhotoField photo={player.photo} uploadImage={uploadImage} onChange={(photo) => setPlayers((all) => swap(all, index, { photo }))} onBusy={(on) => setBusy((count) => count + (on ? 1 : -1))} />
        </fieldset>
      ))}
      <datalist id={`${id}-datos`}>{measuresOf(state.sport).map((label) => <option key={label} value={label} />)}</datalist>
      <div className={styles.grid3} role="group" aria-label="Datos a comparar">
        <span>Dato</span><span>Jugador 1</span><span>Jugador 2</span>
        {rows.map((row, index) => (
          <div key={index} className={styles.cells}>
            <input list={`${id}-datos`} value={row.label} maxLength={20} aria-label={`Dato ${index + 1}`} onChange={(event) => setRows((all) => swap(all, index, { label: event.target.value }))} />
            <input value={row.home} maxLength={8} aria-label={`${row.label || `Dato ${index + 1}`}, jugador 1`} onChange={(event) => setRows((all) => swap(all, index, { home: event.target.value }))} />
            <input value={row.away} maxLength={8} aria-label={`${row.label || `Dato ${index + 1}`}, jugador 2`} onChange={(event) => setRows((all) => swap(all, index, { away: event.target.value }))} />
          </div>
        ))}
      </div>
      <button type="button" disabled={rows.length >= MAX_COMPARE_ROWS} onClick={() => setRows((all) => [...all, { label: '', home: '', away: '' }])}>{rows.length >= MAX_COMPARE_ROWS ? `Hasta ${MAX_COMPARE_ROWS} datos` : 'Sumar otro dato'}</button>
      <div className={styles.scenes}>
        <button type="button" disabled={Boolean(missing)} onClick={() => air('comparar', { players, rows: filled })}><b>{missing ?? 'Mandar comparación'}</b></button>
        {live?.id === 'comparar' ? <button type="button" onClick={stop}><b>Sacar</b></button> : null}
      </div>
    </div>
  );
}

export function RowDesk({ state, live, air, stop, uploadImage }: Props & { uploadImage: UploadImage }) {
  const list = useId();
  const [side, setSide] = useState<Side>('home');
  const [title, setTitle] = useState('');
  const [players, setPlayers] = useState<TvPlayer[]>([empty(null), empty(null), empty(null)]);
  const [busy, setBusy] = useState(0);
  const filled = players.filter((player) => player.name.trim());
  const missing = !filled.length ? 'Escribí un jugador para mandarla' : busy ? 'Subiendo la foto' : null;
  return (
    <div className={styles.group}>
      <h3>Jugadores en fila</h3>
      <p className={base.muted}>Hasta {MAX_ROW_PLAYERS} con foto, abajo, sin tapar el marcador. Van apareciendo de a uno.</p>
      <SideSegment state={state} value={side} onChange={setSide} />
      <label className={base.field}><span>Título (vacío: Titulares)</span><input value={title} maxLength={60} placeholder="Ej. Los goleadores" onChange={(event) => setTitle(event.target.value)} /></label>
      <datalist id={list}>{(side ? state[side].players : []).map((name) => <option key={name} value={name} />)}</datalist>
      {players.map((player, index) => (
        <fieldset key={index} className={styles.fact}>
          <legend>Jugador {index + 1}</legend>
          <div className={base.pair}>
            <label className={base.field}><span>Jugador</span><input list={list} value={player.name} maxLength={60} onChange={(event) => setPlayers((all) => swap(all, index, { name: event.target.value }))} /></label>
            <label className={base.field}><span>Debajo</span><input value={player.detail} maxLength={30} placeholder="Ej. 6 tries" onChange={(event) => setPlayers((all) => swap(all, index, { detail: event.target.value }))} /></label>
          </div>
          <PhotoField photo={player.photo} uploadImage={uploadImage} onChange={(photo) => setPlayers((all) => swap(all, index, { photo }))} onBusy={(on) => setBusy((count) => count + (on ? 1 : -1))} />
        </fieldset>
      ))}
      <button type="button" disabled={players.length >= MAX_ROW_PLAYERS} onClick={() => setPlayers((all) => [...all, empty(null)])}>{players.length >= MAX_ROW_PLAYERS ? `Hasta ${MAX_ROW_PLAYERS} jugadores` : 'Sumar otro jugador'}</button>
      <div className={styles.scenes}>
        <button type="button" disabled={Boolean(missing)} onClick={() => air('titulares', { team: side, title: title.trim(), players: filled.map((player) => ({ ...player, team: side })) })}><b>{missing ?? 'Mandar fila'}</b></button>
        {live?.id === 'titulares' ? <button type="button" onClick={stop}><b>Sacar</b></button> : null}
      </div>
    </div>
  );
}

export function HeroDesk({ state, live, air, stop, uploadImage }: Props & { uploadImage: UploadImage }) {
  const list = useId();
  const [side, setSide] = useState<Side>('home');
  const [player, setPlayer] = useState('');
  const [under, setUnder] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [facts, setFacts] = useState(() => ['Edad', ...measuresOf(state.sport)].slice(0, MAX_CARD_FACTS).map((title) => ({ title, value: '' })));
  const [busy, setBusy] = useState(false);
  const missing = !player.trim() ? 'Escribí el jugador para mandarla' : busy ? 'Subiendo la foto' : null;
  const filled = facts.filter((fact) => fact.title.trim() && fact.value.trim()).map((fact) => ({ icon: 'estrella' as const, logo: null, detail: '', ...fact }));
  return (
    <div className={styles.group}>
      <h3>Ficha a pantalla completa</h3>
      <SideSegment state={state} value={side} onChange={setSide} />
      <datalist id={list}>{(side ? state[side].players : []).map((name) => <option key={name} value={name} />)}</datalist>
      <div className={base.pair}>
        <label className={base.field}><span>Jugador</span><input list={list} value={player} maxLength={60} placeholder="10 Simón Herrera" onChange={(event) => setPlayer(event.target.value)} /></label>
        <label className={base.field}><span>Debajo</span><input value={under} maxLength={80} placeholder="Ej. Apertura" onChange={(event) => setUnder(event.target.value)} /></label>
      </div>
      <PhotoField photo={photo} uploadImage={uploadImage} onChange={setPhoto} onBusy={setBusy} />
      <div className={styles.grid2} role="group" aria-label="Datos de la ficha">
        <span>Dato</span><span>Número</span>
        {facts.map((fact, index) => (
          <div key={index} className={styles.cells}>
            <input value={fact.title} maxLength={16} aria-label={`Dato ${index + 1}`} onChange={(event) => setFacts((all) => swap(all, index, { title: event.target.value }))} />
            <input value={fact.value} maxLength={5} aria-label={`Número de ${fact.title || `dato ${index + 1}`}`} onChange={(event) => setFacts((all) => swap(all, index, { value: event.target.value }))} />
          </div>
        ))}
      </div>
      <div className={styles.scenes}>
        <button type="button" disabled={Boolean(missing)} onClick={() => air('ficha', { team: side, title: player.trim(), subtitle: under.trim(), photo, facts: filled })}><b>{missing ?? 'Mandar ficha'}</b></button>
        {live?.id === 'ficha' ? <button type="button" onClick={stop}><b>Sacar</b></button> : null}
      </div>
    </div>
  );
}

const TAGS: Record<string, string[]> = { rugby: ['Penal', 'Ventaja', 'Scrum', 'Line', 'Knock-on'] };
const COMMON_TAGS = ['Jugador lesionado', 'Hidratación', 'Tiempo cumplido'];

export function TagDesk({ state, live, air, stop }: Props) {
  const [side, setSide] = useState<Side>(null);
  const [text, setText] = useState('');
  const on = live?.id === 'etiqueta' ? live : null;
  const send = (title: string) => (on?.title === title ? stop() : air('etiqueta', { team: side, title }));
  return (
    <div className={styles.group}>
      <h3>Etiqueta en el marcador</h3>
      <p className={base.muted}>Un cartelito pegado al marcador durante 6 segundos. Con club va en su color; sin club, en amarillo.</p>
      <SideSegment state={state} value={side} onChange={setSide} optional />
      <div className={styles.scenes}>
        {[...(TAGS[state.sport] ?? ['Penal']), ...COMMON_TAGS].map((title) => <button key={title} type="button" aria-pressed={on?.title === title} onClick={() => send(title)}><b>{title}</b></button>)}
      </div>
      <label className={base.field}><span>Otro texto</span><input value={text} maxLength={24} placeholder="Ej. Árbitro: M. Paz" onChange={(event) => setText(event.target.value)} /></label>
      <button type="button" disabled={!text.trim()} onClick={() => send(text.trim())}>{text.trim() ? 'Mandar etiqueta' : 'Escribí el texto para mandarla'}</button>
    </div>
  );
}

export function FrameDesk({ state, live, air, stop }: Props) {
  const [title, setTitle] = useState('');
  const on = live?.id === 'marco';
  return (
    <div className={styles.group}>
      <h3>Marco</h3>
      <p className={base.muted}>Bordes con los colores de {sideName(state, 'home')} y {sideName(state, 'away')}, y el resultado abajo. Tapa los bordes de la cámara: si querés que entre entera, achicala en OBS o vMix.</p>
      <label className={base.field}><span>Texto del medio (vacío: el torneo)</span><input value={title} maxLength={40} onChange={(event) => setTitle(event.target.value)} /></label>
      <button type="button" aria-pressed={on} onClick={() => (on ? stop() : air('marco', { title: title.trim() }))}>{on ? 'Sacar marco' : 'Mandar marco'}</button>
    </div>
  );
}
