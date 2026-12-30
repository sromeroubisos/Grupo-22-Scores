import type { CSSProperties, ReactNode } from 'react';
import { isOvalBall, type TvBackdrop, type TvStinger } from '@/lib/overlay/tvMotion';
import type { BoardFx } from './TvBoard';
import { Brand, Crest, teamVars, type TvTeam } from './parts';
import styles from './tvMotion.module.css';

const order = (index: number) => ({ '--i': index }) as CSSProperties;
const times = (count: number, draw: (index: number) => ReactNode) => Array.from({ length: count }, (_, index) => draw(index));

type Teams = { home: TvTeam; away: TvTeam };

/** El fondo a pantalla completa. Se mueve solo y se enciende con cada tanto. */
export function Backdrop({ kind, home, away, logo = null, fx = null }: Teams & { kind: TvBackdrop; logo?: string | null; fx?: BoardFx | null }) {
  return (
    <div className={styles.backdrop} data-kind={kind} aria-hidden="true">
      {kind === 'luces' ? times(5, (index) => <i key={index} className={styles.glow} style={order(index)} />) : null}
      {kind === 'estadio' ? <><i className={styles.crowd} />{times(6, (index) => <i key={index} className={styles.beam} style={order(index)} />)}</> : null}
      {kind === 'cancha' ? <div className={styles.pitch}><i /></div> : null}
      {kind === 'franjas' ? <i className={styles.stripes} /> : null}
      {kind === 'escudos' ? times(4, (row) => (
        <div key={row} className={styles.crests} data-back={row % 2 ? '' : undefined}>
          {times(16, (index) => { const team = (index + row) % 2 ? away : home; return <Crest key={index} src={team.logo} name={team.name} className={styles.crest} />; })}
        </div>
      )) : null}
      {kind === 'nombres' ? times(4, (row) => (
        <div key={row} className={styles.names} data-back={row % 2 ? '' : undefined}>
          {times(8, (index) => <b key={index} data-side={index % 2 ? 'away' : 'home'}>{(index % 2 ? away : home).name}</b>)}
        </div>
      )) : null}
      {kind === 'ondas' ? times(7, (index) => <i key={index} className={styles.wave} style={order(index)} />) : null}
      {kind === 'velocidad' ? times(22, (index) => <i key={index} className={styles.speed} style={{ top: (index * 389) % 1080, ...order(index) }} />) : null}
      {kind === 'confeti' ? times(44, (index) => <i key={index} className={styles.paper} style={{ left: (index * 787) % 1920, ...order(index) }} />) : null}
      {kind === 'rombos' ? times(45, (index) => <i key={index} className={styles.lozenge} style={{ left: (index % 9) * 240 - 120, top: Math.floor(index / 9) * 240 - 60, ...order((index % 9) + Math.floor(index / 9)) }} />) : null}
      {kind === 'trama' ? <><i className={styles.dots} /><i className={styles.dots} data-side="away" /></> : null}
      {kind === 'marca' ? times(4, (row) => (
        <div key={row} className={styles.crests} data-back={row % 2 ? '' : undefined}>{times(12, (index) => <Brand key={index} src={logo} className={styles.mark} />)}</div>
      )) : null}
      <i className={styles.shade} />
      {fx ? <i key={fx.key} className={styles.flash} data-side={fx.side} /> : null}
    </div>
  );
}

/** Tapa la pantalla, deja cambiar lo que hay detrás y se va. `slow`: la cortina que se manda del panel. */
export function Stinger({ kind, home, away, logo, sport, slow = false }: Teams & { kind: TvStinger; logo: string | null; sport: string; slow?: boolean }) {
  const colors = [home.color, '#0b1411', away.color];
  return (
    <div className={styles.stinger} data-kind={kind} data-slow={slow ? '' : undefined} aria-hidden="true">
      {kind === 'barrido' ? [away.color, home.color, '#0b1411'].map((color, index) => <i key={index} style={{ background: color, ...order(index) }} />) : null}
      {kind === 'persiana' ? times(12, (index) => <i key={index} style={{ background: colors[index % 3], left: index * 160, ...order(index) }} />) : null}
      {kind === 'circulo' ? [home.color, away.color, '#0b1411'].map((color, index) => <i key={index} style={{ background: color, ...order(index) }} />) : null}
      {kind === 'mosaico' ? times(40, (index) => {
        const column = index % 8;
        const row = Math.floor(index / 8);
        return <i key={index} style={{ background: colors[(column + row) % 3], left: column * 240, top: row * 216, ...order(column + row) }} />;
      }) : null}
      {kind === 'choque' ? [home, away].map((team, index) => (
        <div key={index} data-side={index ? 'away' : 'home'} style={teamVars(team.color)}><Crest src={team.logo} name={team.name} className={styles.clash} /></div>
      )) : null}
      {kind === 'cinta' ? times(5, (row) => {
        const team = row % 2 ? away : home;
        return <div key={row} data-back={row % 2 ? '' : undefined} style={{ top: row * 216, ...teamVars(team.color), ...order(row) }}>{times(6, (index) => <b key={index}>{team.name}</b>)}</div>;
      }) : null}
      {kind === 'diagonal' || kind === 'tijera' || kind === 'telon' ? [home, away].map((team, index) => <i key={index} data-side={index ? 'away' : 'home'} style={{ background: team.color }} />) : null}
      {kind === 'rombo' ? [home.color, away.color, '#0b1411'].map((color, index) => <i key={index} style={{ background: color, ...order(index) }} />) : null}
      {kind === 'rayos' ? times(18, (index) => <i key={index} style={{ background: colors[(index * 5) % 3], top: index * 60, ...order((index * 7) % 18) }} />) : null}
      {kind === 'pelota' ? <><i style={{ background: `linear-gradient(90deg, ${away.color} 50%, ${home.color} 50%)` }} /><Ball sport={sport} className={styles.roller} /></> : null}
      {kind === 'choque' || kind === 'cinta' || kind === 'pelota' ? null : <Brand src={logo} className={styles.logo} />}
    </div>
  );
}

/** La pelota del deporte: ovalada con costura, o redonda. */
function Ball({ sport, className }: { sport: string; className?: string }) {
  const oval = isOvalBall(sport);
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true">
      <ellipse cx="100" cy="100" rx="94" ry={oval ? 58 : 94} fill="#ffffff" stroke="#0b1411" strokeWidth="7" />
      {oval
        ? <path d="M44 58q14 42 0 84M156 58q-14 42 0 84M66 100h68M78 90v20M93 90v20M107 90v20M122 90v20" fill="none" stroke="#0b1411" strokeWidth="6" />
        : <path d="M100 6q-46 94 0 188M6 100q94-46 188 0M34 34q66 66 132 132" fill="none" stroke="#0b1411" strokeWidth="6" />}
    </svg>
  );
}

/** El tanto a pantalla completa: la palabra del deporte (TRY, GOL, TRIPLE) en el color del club. */
export function Burst({ word, team, sport }: { word: string; team: TvTeam; sport: string }) {
  const fit = Math.min(1, 6.4 / word.length);
  return (
    <div className={styles.burst} style={{ ...teamVars(team.color), '--fit': fit } as CSSProperties} aria-hidden="true">
      <i className={styles.burstBack} />
      <div className={styles.burstRows}>
        {times(4, (row) => <span key={row} data-back={row % 2 ? '' : undefined}>{times(8, (index) => <b key={index}>{word}</b>)}</span>)}
      </div>
      <i className={styles.burstBand} />
      <Ball sport={sport} className={styles.burstBall} />
      <b className={styles.burstWord}>{[...word].map((letter, index) => <i key={index} style={order(index)}>{letter === ' ' ? '\u00a0' : letter}</i>)}</b>
      <span className={styles.burstTeam}><Crest src={team.logo} name={team.name} className={styles.burstCrest} />{team.name}</span>
    </div>
  );
}
