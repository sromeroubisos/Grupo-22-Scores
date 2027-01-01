'use client';

/* eslint-disable @next/next/no-img-element -- las fotos salen en el navegador de OBS: next/image no suma nada. */

import { useState, type CSSProperties } from 'react';
import { overlayClock, toOverlayMatch } from '@/lib/overlay/matchOverlayModel';
import { MAX_ROW_PLAYERS, compareShare, pitchLines, pitchSpots, project, radarPoint, rowsAround, type TvPlayer } from '@/lib/overlay/tvPlayers';
import { sameClub, splitPlayer } from '@/lib/overlay/tvShow';
import type { SceneData } from './TvScenes';
import { Backdrop } from './TvMotion';
import { Brand, Crest, Panel, fit, teamVars, useWord, type TvTeam } from './parts';
import tv from './tv.module.css';
import styles from './tvPlayers.module.css';

/**
 * Las gráficas de jugadores (formación en la cancha, comparación, fila de
 * titulares, ficha), la torre del costado, el marco y la etiqueta. Las cuentas
 * están en `lib/overlay/tvPlayers.ts`; colores y letras, en la familia.
 */

const order = (index: number) => ({ '--i': index }) as CSSProperties;
const BRAND = '#00a365';

/** La foto; si no hay o no carga, el dorsal; si tampoco, el escudo. */
function Face({ photo, number, team, logo, className }: { photo: string | null | undefined; number: string | null; team: TvTeam | null; logo: string | null; className: string }) {
  const [broken, setBroken] = useState<string | null>(null);
  const face = photo && broken !== photo ? photo : null;
  return (
    <span className={className} data-photo={face ? '' : undefined}>
      {face ? <img src={face} alt="" onError={() => setBroken(face)} /> : number ? <b>{number}</b> : team ? <Crest src={team.logo} name={team.name} /> : <Brand src={logo} />}
    </span>
  );
}

/* ─── la formación en la cancha ─── */

const PITCH_W = 1000;
const PITCH_H = 800;
const SHIRT = 'M20 6 33 2c4 6 14 6 18 0l13 4 16 17-12 13-7-6v44H23V30l-7 6L4 23z';

export function PitchLineup({ data, side }: { data: SceneData; side: 'home' | 'away' }) {
  const t = useWord();
  const team = data[side];
  const starters = data.lineups[side].filter((player) => player.starter);
  const bench = data.lineups[side].filter((player) => !player.starter);
  const spots = pitchSpots(data.sport, starters);
  const path = (points: ReadonlyArray<readonly [number, number]>) => points.map((point) => project(point, PITCH_W, PITCH_H).join(',')).join(' ');
  return (
    <section className={`${tv.lineup} ${styles.pitch}`} style={teamVars(team.color)}>
      <header className={`${tv.luHead} ${styles.pitchHead}`}>
        <Crest src={team.logo} name={team.name} className={styles.pitchCrest} />
        <b style={fit(team.name, 20)}>{team.name}</b>
        <span>{t(side === 'home' ? 'Formación local' : 'Formación visitante')}</span>
      </header>
      <div className={styles.pitchBody} data-solo={bench.length ? undefined : ''}>
        <div className={styles.field}>
          <svg viewBox={`-6 -6 ${PITCH_W + 12} ${PITCH_H + 12}`} aria-hidden="true">
            <polygon className={styles.grass} points={path([[0, 0], [100, 0], [100, 100], [0, 100]])} />
            {[0, 1, 2, 3, 4].map((band) => <polygon key={band} className={styles.band} points={path([[0, band * 20], [100, band * 20], [100, band * 20 + 10], [0, band * 20 + 10]])} />)}
            <g className={styles.lines}>
              <polygon points={path([[0, 0], [100, 0], [100, 100], [0, 100]])} />
              {pitchLines(data.sport).map((line, index) => <polyline key={index} points={path(line.points)} strokeDasharray={line.dashed ? '16 14' : undefined} />)}
            </g>
          </svg>
          {spots.map((spot, index) => {
            const player = starters[index];
            const [x, y] = project(spot, PITCH_W, PITCH_H);
            return (
              <span key={`${player.number}-${player.name}-${index}`} className={styles.man} style={{ ...order(index), left: x, top: y }}>
                <svg viewBox="0 0 84 78" aria-hidden="true"><path d={SHIRT} /></svg>
                <b>{player.number ?? ''}</b>
                <em style={fit(player.name, 15)}>{player.name}{player.captain ? ' (C)' : ''}</em>
              </span>
            );
          })}
        </div>
        {bench.length ? (
          <aside className={styles.bench}>
            <b>{t('Suplentes')}</b>
            <ol>{bench.slice(0, 12).map((player, index) => <li key={`${player.number}-${player.name}`} style={order(index)}><i>{player.number ?? ''}</i><span style={fit(player.name, 19)}>{player.name}</span></li>)}</ol>
          </aside>
        ) : null}
      </div>
    </section>
  );
}

/* ─── comparar dos jugadores ─── */

const RADAR = 150;

export function Compare({ data }: { data: SceneData }) {
  const t = useWord();
  const players = data.scene?.players ?? [];
  const rows = (data.scene?.rows ?? []).map((row) => ({ ...row, share: compareShare(row) }));
  if (players.length < 2) return null;
  const pair = (['home', 'away'] as const).map((side, index) => {
    const player = players[index];
    const own = data[player.team ?? side];
    // Dos del mismo club: el segundo va en blanco, si no las dos figuras son una sola mancha.
    const color = index === 1 && (players[0].team ?? 'home') === (player.team ?? 'away') ? '#eef1f0' : own.color;
    return { side, player, team: own, color, ...splitPlayer(player.name) };
  });
  // El radar pide tres medidas; con menos, los renglones alcanzan.
  const axes = rows.filter((row) => row.share);
  const shape = (side: 'home' | 'away') => axes.map((row, index) => radarPoint(index, axes.length, RADAR * Math.max(0.1, row.share![side])).join(',')).join(' ');
  return (
    <Panel title={t('Comparación')} subtitle={data.scene?.subtitle || data.title} logo={data.logo} wide>
      <div className={styles.duo} data-radar={axes.length > 2 ? '' : undefined}>
        {pair.map(({ side, player, team, color, number, name }) => (
          <div key={side} className={styles.one} data-side={side} style={teamVars(color)}>
            <span className={styles.disc}>
              <Face photo={player.photo} number={number} team={team} logo={data.logo} className={styles.face} />
              {team.logo ? <Crest src={team.logo} name={team.name} className={styles.badge} /> : null}
            </span>
            <b style={fit(name, 15)}>{name}</b>
            <small style={fit(player.detail || team.name, 24)}>{player.detail || team.name}</small>
          </div>
        ))}
        {axes.length > 2 ? (
          <svg className={styles.radar} viewBox="-250 -196 500 392" aria-hidden="true">
            {[1, 0.66, 0.33].map((ring) => <polygon key={ring} className={styles.ring} points={axes.map((_, index) => radarPoint(index, axes.length, RADAR * ring).join(',')).join(' ')} />)}
            {axes.map((row, index) => {
              const [x, y] = radarPoint(index, axes.length, RADAR);
              const [lx, ly] = radarPoint(index, axes.length, RADAR + 24);
              return <g key={row.label}><line className={styles.ring} x1="0" y1="0" x2={x} y2={y} /><text data-long={t(row.label).length > 9 ? '' : undefined} x={lx} y={ly + 7} textAnchor={Math.abs(lx) < 30 ? 'middle' : lx > 0 ? 'start' : 'end'}>{t(row.label)}</text></g>;
            })}
            {pair.map(({ side, color }) => <polygon key={side} className={styles.shape} data-side={side} style={teamVars(color)} points={shape(side)} />)}
          </svg>
        ) : null}
      </div>
      <ol className={tv.stRows}>
        {rows.map((row, index) => (
          <li key={`${row.label}-${index}`} style={order(index)}>
            <b data-best="">{row.home || '–'}</b>
            <i className={tv.stBar} data-side="home" style={teamVars(pair[0].color)}>{row.share ? <i style={{ width: `${row.share.home * 100}%` }} /> : null}</i>
            <span>{t(row.label)}</span>
            <i className={tv.stBar} data-side="away" style={teamVars(pair[1].color)}>{row.share ? <i style={{ width: `${row.share.away * 100}%` }} /> : null}</i>
            <b data-best="">{row.away || '–'}</b>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

/* ─── jugadores en fila ─── */

export function PlayerRow({ data }: { data: SceneData }) {
  const t = useWord();
  const { scene } = data;
  const players = (scene?.players ?? []).slice(0, MAX_ROW_PLAYERS);
  if (!scene || !players.length) return null;
  const team = data[scene.team ?? 'home'];
  return (
    <section className={styles.row} style={teamVars(team.color)}>
      <header>
        <Crest src={team.logo} name={team.name} className={styles.rowCrest} />
        <b style={fit(team.name, 24)}>{team.name}</b>
        <span>{t(scene.title || 'Titulares')}</span>
      </header>
      <ol>{players.map((player, index) => <RowCard key={`${player.name}-${index}`} player={player} index={index} team={team} logo={data.logo} />)}</ol>
    </section>
  );
}

function RowCard({ player, index, team, logo }: { player: TvPlayer; index: number; team: TvTeam; logo: string | null }) {
  const { number, name } = splitPlayer(player.name);
  return (
    <li style={order(index)}>
      <Crest src={team.logo} name={team.name} className={styles.rowGhost} />
      <Face photo={player.photo} number={number} team={team} logo={logo} className={styles.rowFace} />
      <span className={styles.rowName}>
        {number && player.photo ? <b>{number}</b> : null}
        <span><em style={fit(name, 14)}>{name}</em>{player.detail ? <small style={fit(player.detail, 20)}>{player.detail}</small> : null}</span>
      </span>
    </li>
  );
}

/* ─── la ficha a pantalla completa ─── */

export function PlayerHero({ data }: { data: SceneData }) {
  const t = useWord();
  const { scene } = data;
  if (!scene) return null;
  const team = data[scene.team ?? 'home'];
  const { number, name } = splitPlayer(scene.title);
  const surname = name.split(' ').slice(-1)[0];
  const facts = scene.facts ?? [];
  return (
    <div className={styles.heroWrap} style={{ ...teamVars(team.color), '--home': team.color, '--away': team.color } as CSSProperties}>
      <div className={tv.cardBack}><Backdrop kind="luces" home={team} away={team} logo={data.logo} /></div>
      <div className={styles.hero}>
        <b className={styles.heroGhost} style={{ '--fit': Math.min(1, 8 / surname.length) } as CSSProperties} aria-hidden="true">{surname}</b>
        <Face photo={scene.photo} number={number} team={team} logo={data.logo} className={styles.heroFace} />
        <div className={styles.heroText}>
          <span className={styles.heroKicker}><Crest src={team.logo} name={team.name} /><em>{t(scene.kicker || 'Ficha del jugador')}</em></span>
          <b className={styles.heroName} style={fit(name, 13)}>{name}</b>
          <span className={styles.heroSub}>{number && scene.photo ? <i>{number}</i> : null}<em style={fit(scene.subtitle || team.name, 30)}>{scene.subtitle || team.name}</em></span>
          {facts.length ? <ul>{facts.map((fact, index) => <li key={`${fact.title}-${index}`} style={order(index)}><b style={fit(fact.value, 5)}>{fact.value || '–'}</b><span>{t(fact.title)}</span></li>)}</ul> : null}
        </div>
      </div>
    </div>
  );
}

/* ─── la torre del costado ─── */

export function TableTower({ data }: { data: SceneData }) {
  const t = useWord();
  const all = data.table?.table?.rows ?? [];
  const playing = (name: string) => (sameClub(name, data.home.name) ? data.home : sameClub(name, data.away.name) ? data.away : null);
  const zone = all.find((row) => playing(row.name))?.group ?? all[0]?.group ?? null;
  const rows = rowsAround(all.filter((row) => row.group === zone), (row) => Boolean(playing(row.name)), 10);
  return (
    <section className={styles.tower}>
      <header><Brand src={data.logo} /><b>{t('Posiciones')}</b></header>
      <ol>
        {rows.map((row, index) => {
          const team = playing(row.name);
          return (
            <li key={`${row.position}-${row.name}`} data-hot={team ? '' : undefined} style={{ ...order(index), ...teamVars(team?.color ?? BRAND) }}>
              <i>{row.position}</i><Crest src={team?.logo ?? row.logo} name={row.name} className={styles.towerCrest} />
              <span style={fit(row.name, 15)}>{row.name}</span><b>{row.points}</b>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function RoundTower({ data }: { data: SceneData }) {
  const t = useWord();
  const matches = (data.round?.matches ?? []).map(toOverlayMatch).filter((match) => match !== null).slice(0, 5);
  return (
    <section className={styles.tower}>
      <header><Brand src={data.logo} /><b>{t('Otros partidos')}</b></header>
      <ol>
        {matches.map((match, index) => {
          const clock = overlayClock(match, data.serverNow);
          const played = match.phase !== 'scheduled';
          return (
            <li key={match.id} className={styles.towerMatch} data-live={match.phase === 'live' ? '' : undefined} style={order(index)}>
              <small>{match.phase === 'live' ? clock.minutes ?? clock.time ?? t(clock.label) : t(clock.label)}</small>
              {(['home', 'away'] as const).map((side) => (
                <span key={side}><Crest src={match[side].logo} name={match[side].name} className={styles.towerCrest} /><em style={fit(match[side].name, 16)}>{match[side].name}</em><b>{played ? match[side].score ?? 0 : ''}</b></span>
              ))}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/* ─── el marco ─── */

/** Bordes de marca con el medio libre: la cámara se ve adentro y el resultado queda abajo. */
export function Frame({ data }: { data: SceneData }) {
  return (
    <div className={styles.frame}>
      {(['home', 'away'] as const).map((side) => (
        <div key={side} className={styles.frameSide} data-side={side} style={teamVars(data[side].color)}><Crest src={data[side].logo} name={data[side].name} className={styles.frameGhost} /></div>
      ))}
      <div className={styles.frameTop} />
      <div className={styles.frameFoot}>
        {(['home', 'away'] as const).map((side) => (
          <div key={side} data-side={side} style={teamVars(data[side].color)}>
            <Crest src={data[side].logo} name={data[side].name} className={styles.frameCrest} />
            <b style={fit(data[side].name, 18)}>{data[side].name}</b>
            <strong>{data[side].score ?? 0}</strong>
          </div>
        ))}
        <span><Brand src={data.logo} />{data.scene?.title || data.title ? <em style={fit(data.scene?.title || data.title, 24)}>{data.scene?.title || data.title}</em> : null}</span>
      </div>
    </div>
  );
}

/* ─── la etiqueta pegada al marcador ─── */

export function Tag({ data }: { data: SceneData }) {
  const t = useWord();
  const { scene } = data;
  if (!scene) return null;
  const team = scene.team ? data[scene.team] : null;
  return (
    <div className={styles.tag} data-alert={team ? undefined : ''} style={teamVars(team?.color ?? '#ffd21f')}>
      {team ? <Crest src={team.logo} name={team.name} className={styles.tagCrest} /> : null}
      <b>{t(scene.title)}</b>
      {scene.subtitle ? <span>{scene.subtitle}</span> : null}
    </div>
  );
}
