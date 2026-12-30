import type { CSSProperties, ReactNode } from 'react';
import type { TvBackdrop, TvStinger } from '@/lib/overlay/tvMotion';
import type { BoardFx } from './TvBoard';
import { Brand, Crest, teamVars, type TvTeam } from './parts';
import styles from './tvMotion.module.css';

const order = (index: number) => ({ '--i': index }) as CSSProperties;
const times = (count: number, draw: (index: number) => ReactNode) => Array.from({ length: count }, (_, index) => draw(index));

type Teams = { home: TvTeam; away: TvTeam };

/** El fondo a pantalla completa. Se mueve solo y se enciende con cada tanto. */
export function Backdrop({ kind, home, away, fx }: Teams & { kind: TvBackdrop; fx: BoardFx | null }) {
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
      <i className={styles.shade} />
      {fx ? <i key={fx.key} className={styles.flash} data-side={fx.side} /> : null}
    </div>
  );
}

/** Tapa la pantalla, deja cambiar lo que hay detrás y se va. `slow`: la cortina que se manda del panel. */
export function Stinger({ kind, home, away, logo, slow = false }: Teams & { kind: TvStinger; logo: string | null; slow?: boolean }) {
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
      {kind === 'choque' || kind === 'cinta' ? null : <Brand src={logo} className={styles.logo} />}
    </div>
  );
}
