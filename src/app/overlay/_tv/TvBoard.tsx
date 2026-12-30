'use client';

import type { CSSProperties } from 'react';
import type { TeamCards } from '@/lib/overlay/matchOverlayModel';
import type { ShotView } from '@/lib/overlay/shotClock';
import { TV_FAMILY_LAYOUT, TV_SHORT_NAMES, inkOn, type TvFamily } from '@/lib/overlay/tvShow';
import { Brand, Crest, fit, teamVars, useWord, type TvTeam } from './parts';
import styles from './tv.module.css';

/** Un tanto recién hecho: barre la mitad de ese club y después el número sube. */
export type BoardFx = { key: string; side: 'home' | 'away'; title: string; points: number };

const mmss = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/**
 * El marcador de la transmisión completa. Hay tres armados (`TV_FAMILY_LAYOUT`)
 * y cada familia elige uno; la forma y el color los pone la hoja de estilos.
 */
export default function TvBoard({ family, home, away, time, label: clockLabel, expired, showClock, logo, cards, tries, shot, fx }: {
  family: TvFamily;
  home: TvTeam;
  away: TvTeam;
  time: string | null;
  label: string;
  expired: boolean;
  showClock: boolean;
  logo: string | null;
  cards: Record<'home' | 'away', TeamCards> | null;
  tries: Record<'home' | 'away', number> | null;
  shot: ShotView | null;
  fx: BoardFx | null;
}) {
  const t = useWord();
  const layout = TV_FAMILY_LAYOUT[family];
  const team = { home, away };
  const label = (side: 'home' | 'away') => (TV_SHORT_NAMES.has(family) ? team[side].short : team[side].label);
  const clock = showClock ? (
    <span className={styles.clock} data-expired={expired ? '' : undefined} data-word={time ? undefined : ''}>{time ?? t(clockLabel)}</span>
  ) : null;
  const score = (side: 'home' | 'away') => (
    <span className={styles.score} data-side={side}>
      <b key={team[side].score ?? 'x'} className={styles.digits}>{team[side].score ?? '–'}</b>
    </span>
  );
  const marks = (side: 'home' | 'away') => {
    const mine = cards?.[side];
    if (!mine?.yellow && !mine?.red && !tries) return null;
    return (
      <span className={styles.marks}>
        {tries ? <i className={styles.tryMark}>T{tries[side]}</i> : null}
        {Array.from({ length: Math.min(3, mine?.yellow ?? 0) }, (_, i) => <i key={`y${i}`} className={styles.pip} data-tone="amarilla" />)}
        {Array.from({ length: Math.min(3, mine?.red ?? 0) }, (_, i) => <i key={`r${i}`} className={styles.pip} data-tone="roja" />)}
      </span>
    );
  };
  const half = (side: 'home' | 'away') => (
    <div className={styles.half} data-side={side} style={teamVars(team[side].color)}>
      <span className={styles.crestBox}><Crest src={team[side].logo} name={team[side].name} className={styles.crest} /></span>
      <span className={styles.name} style={fit(label(side), 17)}>{label(side)}</span>
      {marks(side)}
      {layout === 'mitades' ? score(side) : null}
      {fx?.side === side ? <span className={styles.sweep} key={fx.key}><b>{t(fx.title)}</b><em>+{fx.points}</em></span> : null}
    </div>
  );
  const sinBins = cards ? (['home', 'away'] as const).flatMap((side) => cards[side].sinBins.map((left, index) => ({ side, left, key: `${side}${index}` }))) : [];
  const shotTeam = shot?.team ? team[shot.team] : null;

  return (
    <div className={styles.boardWrap}>
      <div className={styles.board}>
        {layout === 'barra' ? <span className={styles.lead}><Brand src={logo} /></span> : null}
        {layout === 'barra' ? clock : null}
        {half('home')}
        {layout === 'centro' ? <span className={styles.centre}>{score('home')}{family === 'medallon' ? <span className={styles.medal}><Brand src={logo} /></span> : null}{score('away')}</span> : null}
        {layout === 'barra' ? (
          <span className={styles.pair}>
            <span style={teamVars(home.color)}>{score('home')}</span>
            <span style={teamVars(away.color)}>{score('away')}</span>
          </span>
        ) : null}
        {half('away')}
      </div>
      {layout === 'barra' ? null : <div className={styles.under}>{family === 'fichas' ? <span className={styles.tileLogo}><Brand src={logo} /></span> : null}{clock}</div>}
      {sinBins.length || shot ? (
        <div className={styles.chips}>
          {sinBins.map((item) => (
            <span key={item.key} className={styles.chip} style={teamVars(team[item.side].color)}>
              <b>{team[item.side].short}</b><i className={styles.pip} data-tone="amarilla" /><span>{mmss(item.left)}</span>
            </span>
          ))}
          {shot ? (
            <span className={styles.chip} data-shot="" data-urgent={shot.urgent ? '' : undefined} role="timer" style={shotTeam ? teamVars(shotTeam.color) : { '--team': '#00a365', '--team-ink': inkOn('#00a365') } as CSSProperties}>
              {shotTeam ? <b>{shotTeam.short}</b> : null}
              <span>{shot.time}</span>
              <i className={styles.shotBar}><i style={{ transform: `scaleX(${shot.progress})` }} /></i>
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
