'use client';

import { useEffect, useLayoutEffect, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { Clock, Handshake, HeartPulse, Shirt, Star, Trophy } from 'lucide-react';
import { isOvalBall } from '@/lib/overlay/tvMotion';
import { FACT_MS, OPEN_MS, type NoticeFact, type NoticeIcon } from '@/lib/overlay/tvNotice';
import { Brand, Crest, fit, teamVars, useWord, type TvTeam } from './parts';
import styles from './tvNotice.module.css';

/* eslint-disable @next/next/no-img-element -- la foto sale en el navegador de OBS: next/image no suma nada. */

type Place = { x: number; y: number; align: 'izq' | 'centro' | 'der'; up: boolean };

/** Dónde se cuelga: pegado al marcador, debajo o, si el marcador va abajo, encima. */
function usePlace(board: RefObject<HTMLDivElement | null>, position: string): Place | null {
  const [place, setPlace] = useState<Place | null>(null);
  // Sin dependencias a propósito: el marcador cambia de tamaño (una amarilla, el shot clock) y el aviso lo sigue.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- solo guarda si cambió, no hay bucle.
  useLayoutEffect(() => {
    const anchor = board.current;
    const stage = anchor?.parentElement;
    const wrap = anchor?.firstElementChild;
    let next: Place | null = null;
    if (stage && wrap) {
      const area = stage.getBoundingClientRect();
      const box = wrap.getBoundingClientRect();
      const ratio = area.width / 1920 || 1;
      const align = position.endsWith('der') ? 'der' : position.endsWith('centro') ? 'centro' : 'izq';
      const up = position.startsWith('abajo');
      const x = align === 'der' ? box.right : align === 'centro' ? box.left + box.width / 2 : box.left;
      next = { align, up, x: Math.round((x - area.left) / ratio), y: Math.round(((up ? box.top : box.bottom) - area.top) / ratio) };
    }
    setPlace((now) => (now?.x === next?.x && now?.y === next?.y && now?.align === next?.align && now?.up === next?.up ? now : next));
  });
  return place;
}

export function NoticeAnchor({ board, position, leaving, children }: { board: RefObject<HTMLDivElement | null>; position: string; leaving: boolean; children: ReactNode }) {
  const place = usePlace(board, position);
  const style: CSSProperties = place
    ? { [place.up ? 'bottom' : 'top']: (place.up ? 1080 - place.y : place.y) + 10, ...(place.align === 'der' ? { right: 1920 - place.x } : { left: place.x }) }
    : { left: 96, bottom: 84 };
  return (
    <div className={styles.anchor} data-align={place?.align ?? 'izq'} data-up={place && !place.up ? undefined : ''} data-leaving={leaving ? '' : undefined} style={style}>
      {children}
    </div>
  );
}

/** El aviso: título, jugador y una franja que va pasando datos. */
export function Notice({ header, team, number, name, detail, photo, facts, loop = false, tone, logo, sport }: {
  header: string;
  team: TvTeam | null;
  number?: string | null;
  name: string;
  detail?: string | null;
  photo?: string | null;
  facts: readonly NoticeFact[];
  /** Da vueltas mientras esté al aire (el que queda hasta que lo saquen). */
  loop?: boolean;
  tone?: 'amarilla' | 'roja';
  logo: string | null;
  sport: string;
}) {
  const t = useWord();
  const [turn, setTurn] = useState(0);
  const total = facts.length;
  useEffect(() => {
    if (total < 2) return undefined;
    // El primero espera a que se despliegue; sin `loop`, el último se queda hasta el final.
    if (!loop && turn >= total - 1) return undefined;
    const timer = window.setTimeout(() => setTurn(turn + 1), turn ? FACT_MS : FACT_MS + OPEN_MS);
    return () => window.clearTimeout(timer);
  }, [total, turn, loop]);
  const [broken, setBroken] = useState<string | null>(null);
  const face = photo && broken !== photo ? photo : null;
  const index = total ? turn % total : 0;
  const fact = facts[index];
  const before = turn > 0 && total > 1 ? facts[(turn - 1) % total] : null;
  const under = detail || (team && team.name !== name ? team.name : '');

  return (
    <div className={styles.notice} data-tone={tone} style={teamVars(team?.color ?? '#00a365')}>
      <div className={styles.head}>
        <b style={fit(header, 26)}>{header || t('Aviso')}</b>
        <Brand src={logo} />
      </div>
      <div className={styles.main}>
        {team ? <Crest src={team.logo} name={team.name} className={styles.ghost} /> : null}
        <span className={styles.face} data-photo={face ? '' : undefined}>
          {face ? <img src={face} alt="" onError={() => setBroken(face)} /> : number ? <b>{number}</b> : team ? <Crest src={team.logo} name={team.name} /> : <Brand src={logo} />}
        </span>
        <span className={styles.who}>
          <b style={fit(name, 19)}>{name}</b>
          {under ? <span>{team && (face || number) ? <Crest src={team.logo} name={team.name} className={styles.mini} /> : null}<em style={fit(under, 28)}>{under}</em></span> : null}
        </span>
      </div>
      {fact ? (
        <div className={styles.strip}>
          {before ? <Fact key={turn - 1} fact={before} sport={sport} state="sale" /> : null}
          <Fact key={turn} fact={fact} sport={sport} state={turn ? 'sigue' : 'abre'} />
        </div>
      ) : null}
    </div>
  );
}

function Fact({ fact, sport, state }: { fact: NoticeFact; sport: string; state: 'abre' | 'sigue' | 'sale' }) {
  return (
    <div className={styles.fact} data-state={state}>
      <span className={styles.lead}>
        {fact.logo ? <Crest src={fact.logo} name={fact.title} /> : fact.value ? <b style={fit(fact.value, 3)}>{fact.value}</b> : <Icon id={fact.icon} sport={sport} />}
      </span>
      <span className={styles.text}>
        <b style={fit(fact.title, 19)}>{fact.title}</b>
        {fact.detail ? <span style={fit(fact.detail, 34)}>{fact.detail}</span> : null}
      </span>
    </div>
  );
}

const ICONS = { estrella: Star, acuerdo: Handshake, trofeo: Trophy, camiseta: Shirt, salud: HeartPulse, reloj: Clock };

function Icon({ id, sport }: { id: NoticeIcon; sport: string }) {
  if (id === 'amarilla' || id === 'roja') return <i className={styles.card} data-tone={id} />;
  if (id === 'pelota') {
    return isOvalBall(sport)
      ? <svg viewBox="0 0 64 64" aria-hidden="true"><g transform="rotate(-35 32 32)" fill="none" stroke="currentColor" strokeWidth="4"><ellipse cx="32" cy="32" rx="28" ry="17" /><path d="M20 32h24M26 27v10M32 27v10M38 27v10" /></g></svg>
      : <svg viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="currentColor" strokeWidth="4"><circle cx="32" cy="32" r="26" /><path d="M8 24c14 8 34 8 48 0M8 40c14-8 34-8 48 0" /></g></svg>;
  }
  const Shape = ICONS[id];
  return <Shape aria-hidden="true" strokeWidth={2} />;
}
