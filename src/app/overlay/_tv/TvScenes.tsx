'use client';

import type { CSSProperties } from 'react';
import { kickoffParts, overlayClock, toOverlayMatch, type OverlayEvent } from '@/lib/overlay/matchOverlayModel';
import type { OverlayFeed } from '@/lib/overlay/overlayFeedTypes';
import { statShare, type LineupPlayer, type ManualStatRow } from '@/lib/overlay/matchStats';
import { rowsAround } from '@/lib/overlay/tvPlayers';
import { countdownView, sameClub, scorerLines, splitPlayer, type TvFamily, type TvScene, type TvSceneId } from '@/lib/overlay/tvShow';
import { Brand, Crest, Panel, fit, teamVars, useWord, type TvTeam } from './parts';
import type { TvStinger } from '@/lib/overlay/tvMotion';
import { cardLook } from '@/lib/overlay/tvSequence';
import { Backdrop, Burst, Stinger } from './TvMotion';
import { Notice } from './TvNotice';
import { Compare, Frame, PitchLineup, PlayerHero, PlayerRow, RoundTower, TableTower, Tag } from './TvPlayers';
import styles from './tv.module.css';

/** Todo lo que puede necesitar una escena. */
export interface SceneData {
  family: TvFamily;
  home: TvTeam;
  away: TvTeam;
  /** "Top 14 · Fecha 7". */
  title: string;
  context: string | null;
  kickoff: string | null;
  logo: string | null;
  events: readonly OverlayEvent[];
  lineups: Record<'home' | 'away', LineupPlayer[]>;
  stats: readonly ManualStatRow[];
  table: OverlayFeed | null;
  leaders: OverlayFeed | null;
  round: OverlayFeed | null;
  scene: TvScene | null;
  serverNow: number;
  sport: string;
  /** La forma de la cortina. */
  stinger: TvStinger;
}

const order = (index: number) => ({ '--i': index }) as CSSProperties;

export function SceneView({ id, data }: { id: TvSceneId; data: SceneData }) {
  switch (id) {
    case 'presentacion': return <Presentation data={data} />;
    case 'local': return <Lineup data={data} side="home" />;
    case 'visita': return <Lineup data={data} side="away" />;
    case 'cuenta': return <Countdown data={data} />;
    case 'estadisticas': return <Stats data={data} />;
    case 'tabla': return <Table data={data} />;
    case 'goleadores': return <Leaders data={data} />;
    case 'fecha': return <Round data={data} />;
    case 'entretiempo': return <Result data={data} word="Entretiempo" />;
    case 'final': return <Result data={data} word="Final" />;
    case 'tmo': return <Tmo data={data} />;
    case 'cambio': return <Substitution data={data} />;
    case 'jugador': return <PlayerPlate data={data} />;
    case 'rotulo': return <NamePlate data={data} />;
    case 'cortina': return <Wipe data={data} />;
    case 'datosLocal': return <TeamFacts data={data} side="home" />;
    case 'datosVisita': return <TeamFacts data={data} side="away" />;
    case 'duelo': return <Duel data={data} />;
    case 'placa': return <Card data={data} />;
    case 'festejo': return <ManualBurst data={data} />;
    // La secuencia se resuelve antes: acá siempre llega la pantalla que toca.
    case 'secuencia': return null;
    case 'aviso': return <ManualNotice data={data} />;
    case 'canchaLocal': return <PitchLineup data={data} side="home" />;
    case 'canchaVisita': return <PitchLineup data={data} side="away" />;
    case 'comparar': return <Compare data={data} />;
    case 'titulares': return <PlayerRow data={data} />;
    case 'ficha': return <PlayerHero data={data} />;
    case 'torreTabla': return <TableTower data={data} />;
    case 'torreFecha': return <RoundTower data={data} />;
    case 'marco': return <Frame data={data} />;
    case 'etiqueta': return <Tag data={data} />;
  }
}

/* ─── a pantalla plena ─── */

function Versus({ data, centre }: { data: SceneData; centre: React.ReactNode }) {
  return (
    <div className={styles.versus}>
      {(['home', 'away'] as const).map((side) => (
        <div key={side} className={styles.vsHalf} data-side={side} style={teamVars(data[side].color)}>
          <Crest src={data[side].logo} name={data[side].name} className={styles.vsGhost} />
          <Crest src={data[side].logo} name={data[side].name} className={styles.vsCrest} />
          <span className={styles.vsName} style={fit(data[side].name)}>{data[side].name}</span>
        </div>
      ))}
      <div className={styles.vsCentre}>{centre}</div>
    </div>
  );
}

/** Bruma: la palabra del momento, enorme, pasando por detrás del cruce. */
function Echo({ data, word }: { data: SceneData; word: string }) {
  if (data.family !== 'bruma') return null;
  return (
    <div className={styles.echo} aria-hidden="true">
      {[0, 1].map((row) => <span key={row}>{Array.from({ length: 6 }, (_, index) => <b key={index}>{word}</b>)}</span>)}
    </div>
  );
}

function Presentation({ data }: { data: SceneData }) {
  const t = useWord();
  const when = data.kickoff ? kickoffParts(data.kickoff) : null;
  return (
    <div className={styles.show}>
      <Echo data={data} word={t('Hoy juegan')} />
      <div className={styles.showTop}><Brand src={data.logo} /><span>{data.title || t('Hoy juegan')}</span></div>
      <Versus data={data} centre={<b className={styles.vsWord}>VS</b>} />
      {data.context || when ? <div className={styles.showFoot}>{[data.context, when ? `${t(when.day)} · ${when.time}` : null].filter(Boolean).join(' · ')}</div> : null}
    </div>
  );
}

function Countdown({ data }: { data: SceneData }) {
  const t = useWord();
  if (!data.scene) return null;
  const view = countdownView(data.scene, data.serverNow);
  return (
    <div className={styles.show}>
      <Echo data={data} word={t('Arrancamos en')} />
      <div className={styles.showTop}><Brand src={data.logo} /><span>{data.scene.title || t('Arrancamos en')}</span></div>
      <Versus data={data} centre={<b className={styles.vsClock}>{view.text}</b>} />
      <div className={styles.showBar}><i style={{ transform: `scaleX(${view.progress})` }} /></div>
    </div>
  );
}

function Result({ data, word }: { data: SceneData; word: string }) {
  const t = useWord();
  const lines = { home: scorerLines(data.events, 'home'), away: scorerLines(data.events, 'away') };
  return (
    <div className={styles.show}>
      <Echo data={data} word={t(word)} />
      <div className={styles.showTop}><Brand src={data.logo} /><span>{t(word)}</span></div>
      <Versus data={data} centre={<b className={styles.vsScore}><span>{data.home.score ?? 0}</span><span>{data.away.score ?? 0}</span></b>} />
      {lines.home.length || lines.away.length ? (
        <div className={styles.scorers}>
          {(['home', 'away'] as const).map((side) => (
            <ul key={side} data-side={side}>
              {lines[side].map((line, index) => <li key={line.label} style={order(index)}><b>{t(line.label)}</b><span>{line.text.replace('Try penal', t('Try penal'))}</span></li>)}
            </ul>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** El resultado grande de la transmisión sin cámara: ocupa el lugar del marcador. */
export function LiveResult({ data, label, time }: { data: SceneData; label: string; time: string | null }) {
  const t = useWord();
  return (
    <div className={`${styles.show} ${styles.live}`}>
      <div className={styles.showTop}><Brand src={data.logo} /><span>{t(label)}</span>{time ? <b className={styles.liveClock}>{time}</b> : null}</div>
      <Versus data={data} centre={<b className={styles.vsScore}>{(['home', 'away'] as const).map((side) => <span key={side}><i key={data[side].score ?? 0} className={styles.liveNum}>{data[side].score ?? 0}</i></span>)}</b>} />
      {data.title ? <div className={styles.showFoot}><span>{data.title}</span></div> : null}
    </div>
  );
}

function Lineup({ data, side }: { data: SceneData; side: 'home' | 'away' }) {
  const t = useWord();
  const team = data[side];
  const starters = data.lineups[side].filter((player) => player.starter);
  const bench = data.lineups[side].filter((player) => !player.starter);
  return (
    <section className={styles.lineup} style={teamVars(team.color)}>
      <header className={styles.luHead}>
        <Crest src={team.logo} name={team.name} className={styles.luCrest} />
        <div>
          <span className={styles.luKicker}>{t(side === 'home' ? 'Formación local' : 'Formación visitante')}</span>
          <b className={styles.luName} style={fit(team.name, 18)}>{team.name}</b>
        </div>
      </header>
      <ol className={styles.luList} style={{ gridTemplateRows: `repeat(${Math.ceil(starters.length / 2)}, auto)` }}>
        {starters.map((player, index) => (
          <li key={`${player.number}-${player.name}`} style={order(index)}>
            <b>{player.number ?? ''}</b><span style={fit(player.name, 20)}>{player.name}</span>{player.captain ? <em>C</em> : null}
          </li>
        ))}
      </ol>
      {bench.length ? (
        <p className={styles.luBench}><b>{t('Suplentes')}</b>{bench.map((player) => <span key={`${player.number}-${player.name}`}><i>{player.number ?? ''}</i> {player.name}</span>)}</p>
      ) : null}
    </section>
  );
}

/* ─── placas y datos de los equipos ─── */

/** «Ya empezamos», publicidad, «Evento terminado»: tapan todo, con su propio fondo. */
function Card({ data }: { data: SceneData }) {
  const t = useWord();
  const title = data.scene?.title;
  if (!title) return null;
  const look = cardLook(title);
  return (
    <>
      <div className={styles.cardBack}><Backdrop kind={look.backdrop} home={data.home} away={data.away} logo={data.logo} /></div>
      <div className={`${styles.show} ${styles.card}`}>
        <Brand src={data.logo} className={styles.cardLogo} />
        <b className={styles.cardTitle} style={{ '--fit': Math.min(1, 15 / t(title).length) } as CSSProperties}>{t(title)}</b>
        <i className={styles.cardLine} />
        {data.scene?.subtitle || data.title ? <span className={styles.cardSub}>{data.scene?.subtitle || data.title}</span> : null}
        {look.clubs ? (
          <div className={styles.cardClubs}>
            {(['home', 'away'] as const).map((side) => <span key={side} data-side={side}><Crest src={data[side].logo} name={data[side].name} className={styles.cardCrest} /><b style={fit(data[side].name, 18)}>{data[side].name}</b></span>)}
          </div>
        ) : null}
      </div>
    </>
  );
}

function ManualBurst({ data }: { data: SceneData }) {
  const t = useWord();
  const { scene } = data;
  return scene?.title ? <Burst word={t(scene.title)} team={data[scene.team ?? 'home']} sport={data.sport} /> : null;
}

function ManualNotice({ data }: { data: SceneData }) {
  const { scene } = data;
  if (!scene) return null;
  const player = splitPlayer(scene.title);
  return <Notice header={scene.kicker} team={scene.team ? data[scene.team] : null} number={player.number} name={player.name} detail={scene.subtitle} photo={scene.photo} facts={scene.facts ?? []} loop={scene.seconds === 0} logo={data.logo} sport={data.sport} />;
}

/** La fila de la tabla de un club, si el torneo la tiene. */
export const standingOf = (table: OverlayFeed | null, name: string) => table?.table?.rows.find((row) => sameClub(row.name, name)) ?? null;

const signed = (value: number) => (value > 0 ? `+${value}` : String(value));

function TeamFacts({ data, side }: { data: SceneData; side: 'home' | 'away' }) {
  const t = useWord();
  const team = data[side];
  const row = standingOf(data.table, team.name);
  if (!row) return null;
  const best = data.leaders?.leaders?.rows.find((leader) => sameClub(leader.club, team.name)) ?? null;
  const facts: Array<[string, string]> = [['Puntos', String(row.points)], ['Jugados', String(row.played)], ['Ganados', String(row.won)], ['Empatados', String(row.drawn)], ['Perdidos', String(row.lost)], ['Diferencia', signed(row.diff)]];
  return (
    <section className={`${styles.lineup} ${styles.facts}`} style={teamVars(team.color)}>
      <header className={styles.luHead}>
        <Crest src={team.logo} name={team.name} className={styles.luCrest} />
        <div>
          <span className={styles.luKicker}>{[t('Así llega'), row.group].filter(Boolean).join(' · ')}</span>
          <b className={styles.luName} style={fit(team.name, 18)}>{team.name}</b>
        </div>
      </header>
      <div className={styles.factBody}>
        <div className={styles.factPos}><b data-largo={t('1º') !== '1º' || undefined}>{t(`${row.position}º`)}</b><span>{t('Posición')}</span></div>
        <ul>{facts.map(([label, value], index) => <li key={label} style={order(index)}><b>{value}</b><span>{t(label)}</span></li>)}</ul>
      </div>
      {best ? <p className={`${styles.luBench} ${styles.factBest}`}><b>{t('Goleador del equipo')}</b><span>{best.name} · {best.value} {data.leaders?.leaders?.unit}</span></p> : null}
    </section>
  );
}

function Duel({ data }: { data: SceneData }) {
  const t = useWord();
  const home = standingOf(data.table, data.home.name);
  const away = standingOf(data.table, data.away.name);
  if (!home || !away) return null;
  // En la posición gana el número más chico.
  const rows = [
    { label: 'Posición', home: t(`${home.position}º`), away: t(`${away.position}º`), edge: away.position - home.position },
    { label: 'Puntos', home: String(home.points), away: String(away.points), edge: home.points - away.points },
    { label: 'Ganados', home: String(home.won), away: String(away.won), edge: home.won - away.won },
    { label: 'Perdidos', home: String(home.lost), away: String(away.lost), edge: away.lost - home.lost },
    { label: 'Diferencia', home: signed(home.diff), away: signed(away.diff), edge: home.diff - away.diff },
  ];
  return (
    <Panel title={t('Mano a mano')} subtitle={data.table?.title ?? ''} logo={data.logo} wide>
      <div className={styles.stHead}>
        {(['home', 'away'] as const).map((side) => (
          <div key={side} data-side={side} style={teamVars(data[side].color)}><Crest src={data[side].logo} name={data[side].name} className={styles.stCrest} /><span style={fit(data[side].name, 14)}>{data[side].name}</span></div>
        ))}
      </div>
      <ol className={`${styles.stRows} ${styles.duel}`}>
        {rows.map((row, index) => (
          <li key={row.label} style={order(index)}><b data-best={row.edge > 0 ? '' : undefined}>{row.home}</b><span>{t(row.label)}</span><b data-best={row.edge < 0 ? '' : undefined}>{row.away}</b></li>
        ))}
      </ol>
    </Panel>
  );
}

/** 0 a 0 no compara nada: esa fila no se muestra. */
export const isZero = (value: string) => value === '' || value === '0';

function Stats({ data }: { data: SceneData }) {
  const t = useWord();
  return (
    <Panel title={t('Estadísticas')} subtitle={data.title} logo={data.logo} wide>
      <div className={styles.stHead}>
        {(['home', 'away'] as const).map((side) => (
          <div key={side} data-side={side} style={teamVars(data[side].color)}>
            <Crest src={data[side].logo} name={data[side].name} className={styles.stCrest} />
            <span style={fit(data[side].name, 12)}>{data[side].name}</span>
            <b>{data[side].score ?? 0}</b>
          </div>
        ))}
      </div>
      <ol className={styles.stRows}>
        {data.stats.filter((row) => !(isZero(row.home) && isZero(row.away))).slice(0, 7).map((row, index) => {
          const share = statShare(row);
          const best = share.home === share.away ? null : share.home > share.away ? 'home' : 'away';
          return (
            <li key={row.id} style={order(index)}>
              <b data-best={best === 'home' ? '' : undefined}>{row.home || '–'}</b>
              <i className={styles.stBar} data-side="home" style={teamVars(data.home.color)}><i style={{ width: `${row.home || row.away ? share.home * 100 : 0}%` }} /></i>
              <span>{t(row.label)}</span>
              <i className={styles.stBar} data-side="away" style={teamVars(data.away.color)}><i style={{ width: `${row.home || row.away ? share.away * 100 : 0}%` }} /></i>
              <b data-best={best === 'away' ? '' : undefined}>{row.away || '–'}</b>
            </li>
          );
        })}
      </ol>
    </Panel>
  );
}

const TABLE_ROWS = 8;

function Table({ data }: { data: SceneData }) {
  const t = useWord();
  const all = data.table?.table?.rows ?? [];
  const playing = (name: string) => (sameClub(name, data.home.name) ? data.home : sameClub(name, data.away.name) ? data.away : null);
  // Con más de una zona, la de los que juegan.
  const zone = all.find((row) => playing(row.name))?.group ?? all[0]?.group ?? null;
  const rows = all.filter((row) => row.group === zone);
  // Se ven los primeros; si el que juega está más abajo, la ventana baja hasta él.
  const shown = rowsAround(rows, (row) => Boolean(playing(row.name)), TABLE_ROWS);
  return (
    <Panel title={t('Posiciones')} subtitle={[data.table?.title, zone].filter(Boolean).join(' · ')} logo={data.logo}>
      <ol className={styles.rows}>
        {shown.map((row, index) => {
          const team = playing(row.name);
          return (
            <li key={`${row.position}-${row.name}`} data-hot={team ? '' : undefined} style={{ ...order(index), ...(team ? teamVars(team.color) : null) }}>
              <b className={styles.pos}>{row.position}</b>
              <Crest src={team?.logo ?? row.logo} name={row.name} className={styles.rowCrest} />
              <span className={styles.rowName} style={fit(row.name, 21)}>{row.name}</span>
              <small>{row.played} {t('PJ')}</small>
              <small>{row.diff > 0 ? `+${row.diff}` : row.diff}</small>
              <b className={styles.val}>{row.points}<i>pts</i></b>
            </li>
          );
        })}
      </ol>
    </Panel>
  );
}

function Leaders({ data }: { data: SceneData }) {
  const t = useWord();
  const leaders = data.leaders?.leaders;
  if (!leaders) return null;
  const teamOf = (club: string | null) => (sameClub(club, data.home.name) ? data.home : sameClub(club, data.away.name) ? data.away : null);
  return (
    <Panel title={t(leaders.label)} subtitle={data.leaders?.title} logo={data.logo}>
      <ol className={styles.rows}>
        {leaders.rows.slice(0, 6).map((row, index) => {
          const team = teamOf(row.club);
          return (
            <li key={`${row.rank}-${row.name}`} data-hot={team ? '' : undefined} style={{ ...order(index), ...(team ? teamVars(team.color) : null) }}>
              <b className={styles.pos}>{row.rank}</b>
              <Crest src={team?.logo ?? row.clubLogo} name={row.club ?? row.name} className={styles.rowCrest} />
              <span className={styles.rowName} style={fit(row.name, 21)}>{row.name}</span>
              <small data-long="">{row.club}</small>
              <b className={styles.val}>{row.value}<i>{leaders.unit}</i></b>
            </li>
          );
        })}
      </ol>
    </Panel>
  );
}

function Round({ data }: { data: SceneData }) {
  const t = useWord();
  const matches = (data.round?.matches ?? []).map(toOverlayMatch).filter((match) => match !== null).slice(0, 7);
  return (
    <Panel title={t('Otros partidos')} subtitle={[data.round?.title, data.round?.subtitle].filter(Boolean).join(' · ')} logo={data.logo} wide>
      <ol className={styles.fixtures}>
        {matches.map((match, index) => {
          const clock = overlayClock(match, data.serverNow);
          const played = match.phase !== 'scheduled';
          return (
            <li key={match.id} data-live={match.phase === 'live' ? '' : undefined} style={order(index)}>
              <span data-side="home" style={fit(match.home.name)}>{match.home.name}</span>
              <Crest src={match.home.logo} name={match.home.name} className={styles.rowCrest} />
              <b>{played ? `${match.home.score ?? 0} - ${match.away.score ?? 0}` : t(clock.label)}</b>
              <Crest src={match.away.logo} name={match.away.name} className={styles.rowCrest} />
              <span data-side="away" style={fit(match.away.name)}>{match.away.name}</span>
              <small>{!played ? '' : clock.minutes ?? clock.time ?? t(clock.label)}</small>
            </li>
          );
        })}
      </ol>
    </Panel>
  );
}

/* ─── zócalos ─── */

/** La pieza de todos los anuncios: escudo · nombre en el color del club · detalle. */
export function Lower({ team, kicker, number, name, detail, tone }: {
  team: TvTeam | null;
  kicker: string;
  number?: string | null;
  name: string;
  detail?: string | null;
  tone?: 'amarilla' | 'roja' | 'marca';
}) {
  return (
    <div className={styles.lower} data-tone={tone} style={teamVars(team?.color ?? '#00a365')}>
      <span className={styles.lwCrest}>{team ? <Crest src={team.logo} name={team.name} className={styles.crest} /> : <Brand src={null} />}</span>
      <span className={styles.lwMain}>
        {number ? <b className={styles.lwNumber}>{number}</b> : null}
        <b className={styles.lwName} style={fit(name, 20)}>{name}</b>
      </span>
      <span className={styles.lwSide}>
        <b>{kicker}</b>
        {detail ? <span>{detail}</span> : null}
      </span>
    </div>
  );
}

function Tmo({ data }: { data: SceneData }) {
  const t = useWord();
  const { scene } = data;
  if (!scene) return null;
  const team = scene.team ? data[scene.team] : null;
  const decided = scene.tone !== 'espera';
  return (
    <div className={styles.tmo} data-tone={scene.tone}>
      <span className={styles.tmoLogo}><Brand src={data.logo} /></span>
      <b className={styles.tmoWord}>{scene.kicker || 'TMO'}</b>
      <span className={styles.tmoCall} key={scene.tone + scene.title}>
        <small>{decided ? t('Decisión') : team ? team.name : t('Árbitro de video')}</small>
        <b>{scene.title || t(scene.tone === 'si' ? 'Try convalidado' : scene.tone === 'no' ? 'No hay try' : 'Revisando la jugada')}</b>
      </span>
    </div>
  );
}

function Substitution({ data }: { data: SceneData }) {
  const t = useWord();
  const { scene } = data;
  if (!scene) return null;
  const team = scene.team ? data[scene.team] : null;
  return (
    <div className={styles.lower} data-sub="" style={teamVars(team?.color ?? '#00a365')}>
      <span className={styles.lwCrest}>{team ? <Crest src={team.logo} name={team.name} className={styles.crest} /> : <Brand src={null} />}</span>
      <span className={styles.subs}>
        {([['entra', scene.title], ['sale', scene.subtitle]] as const).filter(([, raw]) => raw).map(([way, raw], index) => {
          const player = splitPlayer(raw);
          return (
            <span key={way} data-way={way} style={order(index)}>
              <i aria-hidden="true">{way === 'entra' ? '▲' : '▼'}</i>
              {player.number ? <b>{player.number}</b> : null}
              <span style={fit(player.name, 20)}>{player.name}</span>
            </span>
          );
        })}
      </span>
      <span className={styles.lwSide}><b>{t('Cambio')}</b></span>
    </div>
  );
}

function PlayerPlate({ data }: { data: SceneData }) {
  const t = useWord();
  const { scene } = data;
  if (!scene) return null;
  const player = splitPlayer(scene.title);
  return <Lower team={scene.team ? data[scene.team] : null} number={player.number} name={player.name} kicker={scene.kicker || t('Figura del partido')} detail={scene.subtitle} />;
}

function NamePlate({ data }: { data: SceneData }) {
  const { scene } = data;
  if (!scene) return null;
  return <Lower team={scene.team ? data[scene.team] : null} name={scene.title} kicker={scene.subtitle || 'G22 Scores'} detail={scene.kicker} tone="marca" />;
}

/* ─── cortina ─── */

/** Tapa toda la pantalla y se va: el momento de cambiar de cámara. */
function Wipe({ data }: { data: SceneData }) {
  return (
    <Stinger kind={data.stinger} home={data.home} away={data.away} logo={data.logo} sport={data.sport} slow />
  );
}
