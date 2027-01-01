'use client';

/* eslint-disable @next/next/no-img-element -- fotos recién subidas. */

import { useState } from 'react';
import type { ManualScoreState } from '@/lib/overlay/manualOverlay';
import type { TvScene, TvSceneId } from '@/lib/overlay/tvShow';
import { shrinkIfHuge } from './SponsorsPanel';
import base from './control.module.css';
import styles from './tvPanel.module.css';

/** Piezas que comparten las mesas del panel. */

export type Side = 'home' | 'away' | null;
export type AirFields = Partial<Omit<TvScene, 'id' | 'at'>>;
export type Air = (id: TvSceneId, fields?: AirFields) => void;
export type UploadImage = (file: Blob, name: string) => Promise<{ url: string }>;

export const sideName = (state: ManualScoreState, side: 'home' | 'away') => state[side].short || state[side].name || (side === 'home' ? 'Local' : 'Visitante');

export function SideSegment({ state, value, onChange, optional = false }: { state: ManualScoreState; value: Side; onChange: (side: Side) => void; optional?: boolean }) {
  const options: Side[] = optional ? [null, 'home', 'away'] : ['home', 'away'];
  return (
    <div className={base.segment} role="radiogroup" aria-label="Club">
      {options.map((side) => (
        <button key={side ?? 'nadie'} type="button" role="radio" aria-checked={value === side} onClick={() => onChange(side)}>
          {side ? sideName(state, side) : 'Ninguno'}
        </button>
      ))}
    </div>
  );
}

/** Elegir, ver y quitar una foto. Mientras sube avisa con `onBusy`, así no se manda a medias. */
export function PhotoField({ photo, label = 'Foto (opcional; mejor sin fondo). Sin foto sale el número', uploadImage, onChange, onBusy }: {
  photo: string | null;
  label?: string;
  uploadImage: UploadImage;
  onChange: (url: string | null) => void;
  onBusy: (busy: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const turn = (value: boolean) => { setBusy(value); onBusy(value); };
  const upload = async (file: File | undefined) => {
    if (!file) return;
    turn(true);
    setProblem(null);
    try {
      onChange((await uploadImage(await shrinkIfHuge(file), file.name)).url);
    } catch (error: unknown) {
      setProblem(error instanceof Error ? error.message : 'No se pudo subir la foto.');
    } finally {
      turn(false);
    }
  };
  if (photo) {
    return (
      <div className={styles.photo}>
        <img src={photo} alt="Foto del jugador" loading="lazy" />
        <button type="button" onClick={() => onChange(null)}>Quitar foto</button>
      </div>
    );
  }
  return (
    <>
      <label className={base.field}>
        <span>{busy ? 'Subiendo la foto…' : label}</span>
        <input className={styles.file} type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={(event) => void upload(event.target.files?.[0])} />
      </label>
      {problem ? <p className={base.muted} role="alert">{problem}</p> : null}
    </>
  );
}
