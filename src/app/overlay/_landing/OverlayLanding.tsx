/* eslint-disable @next/next/no-img-element -- miniaturas locales ya achicadas. */
'use client';

import Link from 'next/link';
import { useState } from 'react';
import { TV_FAMILIES, TV_FAMILY_LABELS, type TvFamily } from '@/lib/overlay/tvShow';
import { Canvas } from '../_builder/Canvas';
import RequestForm from './RequestForm';
import styles from './landing.module.css';

const PIECES: Array<[string, string]> = [
  ['Marcador y reloj', 'Con tarjetas, tries y shot clock.'],
  ['Cada tanto, con nombre', 'Cargás el try y sale quién lo hizo.'],
  ['Formaciones y estadísticas', 'Los planteles y los números del partido.'],
  ['Tabla, goleadores y fecha', 'Si el torneo está en G22, se completan solos.'],
  ['Pantallas de espera', 'Ya empezamos, entretiempo, publicidad y final.'],
  ['Transiciones', 'Para pasar de la cancha a una placa sin cortes.'],
];

const STEPS: Array<[string, string]> = [
  ['Elegís el diseño', 'Ponés los equipos, sus colores y sus escudos.'],
  ['Pegás un enlace', 'Va en OBS o vMix como fuente de navegador. No se instala nada.'],
  ['Lo manejás en vivo', 'Desde la compu o el celular. O dejás que siga solo un partido cargado en G22.'],
];

/** Lo que ve en /overlay quien todavía no tiene acceso. */
export default function OverlayLanding({ email, waiting }: { email: string | null; waiting: boolean }) {
  const [family, setFamily] = useState<TvFamily>('poster');
  return (
    <main className={styles.page}>
      <header className={styles.top}>
        <Link href="/" className={styles.home}><img src="/header-logo.png" alt="G22 Scores" /></Link>
        {email
          ? <span className={styles.account}>{email}</span>
          : <Link href="/login?returnTo=%2Foverlay" prefetch={false} className={styles.enter}>Ya tengo acceso</Link>}
      </header>

      <section className={styles.hero}>
        <h1>Tu transmisión, con gráfica de tele</h1>
        <div>
          <p>Marcadores, placas y pantallas para transmitir partidos con OBS o vMix. Los manejás en vivo desde el celular.</p>
          <a href="#pedir" className={styles.cta}>Pedir acceso</a>
        </div>
      </section>

      <section className={styles.show} aria-label="Muestra en vivo">
        <div className={styles.screen}>
          <img src="/overlay-demo/partido.webp" alt="" width={1600} height={900} />
          <Canvas key={family} src={`/overlay/manual/demo?vista=tv&familia=${family}&prueba=1`} title={`Muestra en vivo del diseño ${TV_FAMILY_LABELS[family].label}`} className={styles.live} />
        </div>
        <p className={styles.hint}><b>{TV_FAMILY_LABELS[family].label}.</b> {TV_FAMILY_LABELS[family].hint}</p>
        <div className={styles.designs} role="radiogroup" aria-label="Elegí un diseño para verlo">
          {TV_FAMILIES.map((id) => (
            <button key={id} type="button" role="radio" aria-checked={id === family} onClick={() => setFamily(id)}>
              <img src={`/overlay-thumbs/tv-${id}.webp`} alt="" loading="lazy" />
              <span>{TV_FAMILY_LABELS[id].label}</span>
            </button>
          ))}
        </div>
      </section>

      <section className={styles.block}>
        <h2>Qué podés poner al aire</h2>
        <dl className={styles.pieces}>
          {PIECES.map(([name, text]) => <div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}
        </dl>
      </section>

      <section className={styles.block}>
        <h2>Cómo se usa</h2>
        <ol className={styles.steps}>
          {STEPS.map(([name, text]) => <li key={name}><h3>{name}</h3><p>{text}</p></li>)}
        </ol>
      </section>

      <section className={styles.ask} id="pedir">
        <div>
          <h2>Pedí tu acceso</h2>
          <p>Por ahora lo damos por pedido. Contanos qué transmitís y te respondemos por mail.</p>
          <p>El acceso se activa en tu cuenta de G22, así que usá el mismo mail con el que entrás o vas a crear la cuenta.</p>
        </div>
        <RequestForm email={email} waiting={waiting} />
      </section>
    </main>
  );
}
