'use client';

/* eslint-disable @next/next/no-img-element -- escudos por el proxy de la misma
   origen; next/image en el navegador embebido de OBS no suma nada. */

import { createContext, useContext, useState, type CSSProperties, type ReactNode } from 'react';
import { inkOn, litOn } from '@/lib/overlay/tvShow';
import { tvWord, type TvLang } from '@/lib/overlay/tvWords';
import styles from './tv.module.css';

/** El idioma de los textos fijos (`idioma=en`). */
export const TvLangContext = createContext<TvLang>('es');
export function useWord() {
  const lang = useContext(TvLangContext);
  return (text: string) => tvWord(lang, text);
}

export type TvTeam = {
  name: string;
  /** Lo que entra en una barra: el nombre, o la sigla si el usuario la eligió o si no entra. */
  label: string;
  short: string;
  logo: string | null;
  color: string;
  score: number | null;
};

export const teamVars = (color: string) => ({ '--team': color, '--team-ink': inkOn(color), '--team-lit': litOn(color) }) as CSSProperties;

/** Escudo con respaldo: si no carga, la inicial. Nunca un ícono roto al aire. */
export function Crest({ src, name, className }: { src: string | null | undefined; name: string; className?: string }) {
  const [broken, setBroken] = useState<string | null>(null);
  if (!src || broken === src) return <span className={`${styles.crestFallback} ${className ?? ''}`} aria-hidden="true">{name.trim().slice(0, 1).toUpperCase()}</span>;
  return <img src={src} alt="" className={className} onError={() => setBroken(src)} />;
}

/** El logo del torneo o el de G22. */
export function Brand({ src, className }: { src: string | null; className?: string }) {
  const [broken, setBroken] = useState<string | null>(null);
  const own = src && broken !== src;
  return <img src={own ? src : '/header-logo.png'} alt="" className={className} data-g22={own ? undefined : ''} onError={own ? () => setBroken(src) : undefined} />;
}

/**
 * Cuerpo de letra según el largo: un nombre largo se achica, no se corta.
 * `room` = cuántas letras entran en esa pieza a tamaño completo.
 */
export function fit(text: string, room = 14): CSSProperties {
  return { '--fit': Math.max(0.36, Math.min(1, room / Math.max(1, text.length))).toFixed(3) } as CSSProperties;
}

/** La cabecera de los paneles a pantalla plena. */
export function Panel({ title, subtitle, logo, wide = false, children }: { title: string; subtitle?: string | null; logo: string | null; wide?: boolean; children: ReactNode }) {
  return (
    <section className={styles.panel} data-wide={wide ? '' : undefined}>
      <header className={styles.panelHead}>
        <Brand src={logo} className={styles.panelLogo} />
        <span className={styles.panelTitle} style={fit(title)}>{title}</span>
        {subtitle ? <span className={styles.panelSub}>{subtitle}</span> : null}
      </header>
      {children}
    </section>
  );
}
