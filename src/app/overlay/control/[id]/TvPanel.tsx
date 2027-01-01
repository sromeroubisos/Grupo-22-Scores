'use client';

/* eslint-disable @next/next/no-img-element -- la foto y el escudo de un aviso, recién subidos. */

import { useEffect, useId, useState } from 'react';
import { SCORING, type ManualScoreState } from '@/lib/overlay/manualOverlay';
import { announcedTitle } from '@/lib/overlay/matchOverlayModel';
import { MAX_STEPS, STEP_SCENES, TV_CARDS, TV_SEQUENCES, readSteps, stepsSeconds, type TvStep } from '@/lib/overlay/tvSequence';
import { countdownView, liveScene, sceneDef, type TvAuto, type TvScene, type TvSceneId } from '@/lib/overlay/tvShow';
import { MAX_FACTS, NOTICE_ICONS, noticeSeconds, type NoticeFact, type NoticeIcon } from '@/lib/overlay/tvNotice';
import { ClubPicker, TournamentPicker } from '../../_builder/Pickers';
import { shrinkIfHuge } from './SponsorsPanel';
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
  { label: 'Los equipos', scenes: ['datosLocal', 'datosVisita', 'duelo'] },
  { label: 'Datos', scenes: ['estadisticas', 'tabla', 'goleadores', 'fecha'] },
  { label: 'Cierre', scenes: ['cortina', 'entretiempo', 'final'] },
];

const AUTO: Array<{ key: keyof TvAuto; label: string; hint: string }> = [
  { key: 'anuncios', label: 'Tantos y tarjetas', hint: 'Una placa con el jugador cada vez que cargás uno.' },
  { key: 'previa', label: 'Previa', hint: 'Con el partido en «Previa», rotan presentación, datos de los equipos, formaciones y tabla.' },
  { key: 'entretiempo', label: 'Entretiempo', hint: 'Con el período en HT, rotan resultado, estadísticas y tabla.' },
  { key: 'final', label: 'Final', hint: 'Con el partido en «Final», rotan resultado, estadísticas y tabla.' },
  { key: 'otros', label: 'Otros partidos', hint: 'Avisa cuando suma alguien en otro partido de la fecha.' },
];

export default function TvPanel({ state, serverNow, uploadImage, onAir, onAuto, onTournament }: {
  state: ManualScoreState;
  serverNow: number;
  uploadImage: (file: Blob, name: string) => Promise<{ url: string }>;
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

      <SequenceDesk live={live?.id === 'secuencia' ? live : null} air={air} stop={() => onAir('stop')} />
      <CardDesk live={live?.id === 'placa' ? live : null} air={air} stop={() => onAir('stop')} />
      <BurstDesk state={state} air={air} />
      <TmoDesk state={state} live={live?.id === 'tmo' ? live : null} air={air} />
      <PlayerDesk state={state} air={air} />
      <NoticeDesk state={state} live={live?.id === 'aviso' ? live : null} air={air} stop={() => onAir('stop')} uploadImage={uploadImage} />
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

const EMPTY_FACT: NoticeFact = { icon: 'estrella', logo: null, value: '', title: '', detail: '' };
const NOTICE_HEADERS = ['Debut', 'Partido 100', 'Nuevo récord', 'Vuelve a jugar', 'Lesión', 'Último partido', 'Nuevo club', 'Se va del club'];

/** El aviso que se despliega desde el marcador: foto, nombre y hasta tres datos que van pasando. */
function NoticeDesk({ state, live, air, stop, uploadImage }: { state: ManualScoreState; live: TvScene | null; air: Air; stop: () => void; uploadImage: (file: Blob, name: string) => Promise<{ url: string }> }) {
  const list = useId();
  const headers = useId();
  const [side, setSide] = useState<Side>('home');
  const [header, setHeader] = useState('');
  const [player, setPlayer] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [facts, setFacts] = useState<NoticeFact[]>([EMPTY_FACT]);
  const [stay, setStay] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const filled = facts.filter((fact) => fact.title.trim());
  const missing = !header.trim() ? 'Escribí el título para mandarlo' : !player.trim() ? 'Escribí el jugador para mandarlo' : busy ? 'Subiendo la foto' : null;
  const change = (index: number, patch: Partial<NoticeFact>) => setFacts((all) => all.map((fact, at) => (at === index ? { ...fact, ...patch } : fact)));
  const upload = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setProblem(null);
    try {
      setPhoto((await uploadImage(await shrinkIfHuge(file), file.name)).url);
    } catch (error: unknown) {
      setProblem(error instanceof Error ? error.message : 'No se pudo subir la foto.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className={styles.group}>
      <h3>Aviso desde el marcador</h3>
      <p className={base.muted}>Se despliega pegado al marcador y los datos van pasando solos.</p>
      <SideSegment state={state} value={side} onChange={setSide} optional />
      <datalist id={list}>{(side ? state[side].players : []).map((name) => <option key={name} value={name} />)}</datalist>
      <datalist id={headers}>{NOTICE_HEADERS.map((name) => <option key={name} value={name} />)}</datalist>
      <div className={base.pair}>
        <label className={base.field}><span>Título</span><input list={headers} value={header} maxLength={40} placeholder="Ej. Partido 100" onChange={(event) => setHeader(event.target.value)} /></label>
        <label className={base.field}><span>Jugador</span><input list={list} value={player} maxLength={60} placeholder="10 Simón Herrera" onChange={(event) => setPlayer(event.target.value)} /></label>
      </div>
      {photo ? (
        <div className={styles.photo}>
          <img src={photo} alt="Foto del jugador" loading="lazy" />
          <button type="button" onClick={() => setPhoto(null)}>Quitar foto</button>
        </div>
      ) : (
        <label className={base.field}>
          <span>Foto (opcional; mejor sin fondo). Sin foto sale el número</span>
          <input className={styles.file} type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={(event) => void upload(event.target.files?.[0])} />
        </label>
      )}
      {problem ? <p className={base.muted} role="alert">{problem}</p> : null}
      {facts.map((fact, index) => (
        <fieldset key={index} className={styles.fact}>
          <legend>Dato {index + 1}</legend>
          <div className={base.pair}>
            <label className={base.field}><span>Texto</span><input value={fact.title} maxLength={40} placeholder="Ej. Partidos" onChange={(event) => change(index, { title: event.target.value })} /></label>
            <label className={base.field}><span>Debajo</span><input value={fact.detail} maxLength={50} placeholder="Ej. En el club" onChange={(event) => change(index, { detail: event.target.value })} /></label>
          </div>
          {fact.logo ? (
            <div className={styles.photo}>
              <img src={fact.logo} alt="Escudo elegido" loading="lazy" />
              <button type="button" onClick={() => change(index, { logo: null })}>Quitar escudo</button>
            </div>
          ) : (
            <>
              <div className={base.pair}>
                <label className={base.field}><span>Número grande</span><input value={fact.value} maxLength={5} placeholder="100" onChange={(event) => change(index, { value: event.target.value })} /></label>
                <label className={base.field}>
                  <span>O un ícono</span>
                  <select value={fact.icon} disabled={Boolean(fact.value.trim())} title={fact.value.trim() ? 'Con un número, el ícono no sale.' : undefined} onChange={(event) => change(index, { icon: event.target.value as NoticeIcon })}>
                    {NOTICE_ICONS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                  </select>
                </label>
              </div>
              <p className={base.muted}>O el escudo de un club:</p>
              <ClubPicker label="O el escudo de un club de G22" onPick={(club) => change(index, { logo: club.logo, title: fact.title || club.name })} />
            </>
          )}
          {facts.length > 1 ? <button type="button" onClick={() => setFacts((all) => all.filter((_, at) => at !== index))}>Quitar dato {index + 1}</button> : null}
        </fieldset>
      ))}
      <button type="button" disabled={facts.length >= MAX_FACTS} onClick={() => setFacts((all) => [...all, EMPTY_FACT])}>{facts.length >= MAX_FACTS ? `Hasta ${MAX_FACTS} datos` : 'Sumar otro dato'}</button>
      <label className={styles.auto}>
        <input type="checkbox" checked={stay} onChange={(event) => setStay(event.target.checked)} />
        <span><b>Dejarlo hasta que lo saque</b><small>Si no, se va solo a los {noticeSeconds(filled.length)} segundos.</small></span>
      </label>
      <div className={styles.scenes}>
        <button type="button" disabled={Boolean(missing)} onClick={() => air('aviso', { team: side, kicker: header.trim(), title: player.trim(), photo, facts: filled, ...(stay ? { seconds: 0 } : null) })}><b>{missing ?? 'Mandar aviso'}</b></button>
        {live ? <button type="button" onClick={stop}><b>Sacar aviso</b></button> : null}
      </div>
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

const clock = (seconds: number) => (seconds < 60 ? `${seconds} s` : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')} min`);
const stepName = (step: TvStep) => (step.id === 'placa' ? step.title : sceneDef(step.id).label);
const OWN_KEY = 'g22-overlay-secuencia';

/** Varias pantallas seguidas con un toque: las de siempre, o una armada acá. */
function SequenceDesk({ live, air, stop }: { live: TvScene | null; air: Air; stop: () => void }) {
  const [own, setOwn] = useState<TvStep[]>([]);
  const [pick, setPick] = useState('datosLocal');
  const [seconds, setSeconds] = useState('8');
  useEffect(() => {
    try { setOwn(readSteps(JSON.parse(window.localStorage.getItem(OWN_KEY) ?? '[]'))); } catch { /* sin acceso: se arma de nuevo */ }
  }, []);
  const save = (steps: TvStep[]) => {
    setOwn(steps);
    try { window.localStorage.setItem(OWN_KEY, JSON.stringify(steps)); } catch { /* queda solo en esta pantalla */ }
  };
  const running = (steps: TvStep[]) => Boolean(live) && JSON.stringify(live?.steps) === JSON.stringify(steps);
  const add = () => {
    const card = pick.startsWith('placa:') ? pick.slice(6) : '';
    save([...own, ...readSteps([{ id: card ? 'placa' : pick, seconds: Number(seconds) || 8, title: card }])]);
  };
  const fullList = own.length >= MAX_STEPS;
  return (
    <div className={styles.group}>
      <h3>Secuencias</h3>
      <p className={base.muted}>Un toque y salen una atrás de la otra. Lo que no tenga datos se saltea.</p>
      <div className={styles.scenes}>
        {TV_SEQUENCES.map((item) => (
          <button key={item.id} type="button" aria-pressed={running(item.steps)} onClick={() => (running(item.steps) ? stop() : air('secuencia', { steps: item.steps }))}>
            <b>{item.label}</b><small>{item.hint}</small><small>Hasta {clock(stepsSeconds(item.steps))}</small>
          </button>
        ))}
      </div>
      <h3>Armá la tuya</h3>
      {own.length ? (
        <ol className={styles.steps}>
          {own.map((step, index) => (
            <li key={`${index}-${step.id}`}><span>{index + 1}. {stepName(step)} · {step.seconds} s</span><button type="button" aria-label={`Quitar ${stepName(step)}`} onClick={() => save(own.filter((_, at) => at !== index))}>Quitar</button></li>
          ))}
        </ol>
      ) : null}
      <div className={base.pair}>
        <label className={base.field}>
          <span>Pantalla</span>
          <select value={pick} onChange={(event) => setPick(event.target.value)}>
            {STEP_SCENES.filter((id) => id !== 'placa').map((id) => <option key={id} value={id}>{sceneDef(id).label}</option>)}
            {TV_CARDS.map((card) => <option key={card.title} value={`placa:${card.title}`}>Placa: {card.title}</option>)}
          </select>
        </label>
        <label className={base.field}><span>Segundos (3 a 60)</span><input value={seconds} inputMode="numeric" onChange={(event) => setSeconds(event.target.value)} /></label>
      </div>
      <div className={styles.scenes}>
        <button type="button" disabled={fullList} onClick={add}><b>{fullList ? `Hasta ${MAX_STEPS} pantallas` : 'Agregar'}</b></button>
        <button type="button" disabled={!own.length} aria-pressed={running(own)} onClick={() => (running(own) ? stop() : air('secuencia', { steps: own }))}><b>{own.length ? `Mandar la mía (${clock(stepsSeconds(own))})` : 'Agregá una pantalla para mandarla'}</b></button>
      </div>
    </div>
  );
}

function CardDesk({ live, air, stop }: { live: TvScene | null; air: Air; stop: () => void }) {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  return (
    <div className={styles.group}>
      <h3>Placas a pantalla completa</h3>
      <div className={styles.scenes}>
        {TV_CARDS.map((card) => (
          <button key={card.title} type="button" aria-pressed={live?.title === card.title} onClick={() => (live?.title === card.title ? stop() : air('placa', { title: card.title, seconds: card.seconds }))}>
            <b>{card.title}</b><small>{card.seconds ? `${card.seconds} s` : 'Hasta que la saques'}</small>
          </button>
        ))}
      </div>
      <div className={base.pair}>
        <label className={base.field}><span>Otro texto</span><input value={title} maxLength={60} placeholder="Ej. Tercer tiempo" onChange={(event) => setTitle(event.target.value)} /></label>
        <label className={base.field}><span>Debajo</span><input value={subtitle} maxLength={80} onChange={(event) => setSubtitle(event.target.value)} /></label>
      </div>
      <button type="button" disabled={!title.trim()} onClick={() => air('placa', { title: title.trim(), subtitle: subtitle.trim(), seconds: 0 })}>{title.trim() ? 'Mandar placa' : 'Escribí el texto para mandarla'}</button>
    </div>
  );
}

/** La palabra del tanto a pantalla completa, sin sumar puntos: para repetir el momento. */
function BurstDesk({ state, air }: { state: ManualScoreState; air: Air }) {
  const [side, setSide] = useState<Side>('home');
  return (
    <div className={styles.group}>
      <h3>Tanto a pantalla completa</h3>
      <p className={base.muted}>Solo la animación: no suma puntos.</p>
      <SideSegment state={state} value={side} onChange={setSide} />
      <div className={styles.scenes}>
        {SCORING[state.sport].map((button) => <button key={button.type} type="button" onClick={() => air('festejo', { team: side, title: announcedTitle(button.type) ?? button.label.toUpperCase() })}><b>{button.label}</b></button>)}
      </div>
    </div>
  );
}
