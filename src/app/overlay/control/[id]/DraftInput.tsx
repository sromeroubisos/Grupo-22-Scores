'use client';

import { useEffect, useState } from 'react';
import styles from './control.module.css';

/**
 * Un texto del panel que se escribe entero y se manda una sola vez, con
 * «Guardar» o Enter. Antes cada tecla salía al servidor y la respuesta pisaba
 * lo que se seguía tipeando: el título se borraba y se reescribía solo.
 *
 * Mientras hay un cambio sin guardar, lo que llega del servidor (otra persona,
 * la lectura periódica) NO toca el campo. Escape vuelve a lo guardado.
 */
export function DraftInput({
  value,
  onSave,
  label,
  placeholder,
  maxLength,
  type = 'text',
  min,
  max,
  saveLabel = 'Guardar',
  className,
}: {
  value: string;
  onSave: (value: string) => void;
  label: string;
  placeholder?: string;
  maxLength?: number;
  type?: 'text' | 'number' | 'url';
  min?: number;
  max?: number;
  saveLabel?: string;
  className?: string;
}) {
  const [draft, setDraft] = useState(value);
  const [editing, setEditing] = useState(false);
  const dirty = editing && draft !== value;

  // Lo guardado cambió afuera y acá no hay nada a medio escribir: se muestra lo nuevo.
  useEffect(() => {
    if (!editing) setDraft(value);
  }, [value, editing]);

  const commit = () => {
    setEditing(false);
    if (draft !== value) onSave(draft);
  };
  const revert = () => {
    setEditing(false);
    setDraft(value);
  };

  return (
    <div className={className ? `${styles.draft} ${className}` : styles.draft} data-dirty={dirty ? '' : undefined}>
      <input
        type={type}
        value={draft}
        min={min}
        max={max}
        maxLength={maxLength}
        placeholder={placeholder}
        aria-label={label}
        onChange={(e) => { setEditing(true); setDraft(e.target.value); }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') { e.preventDefault(); commit(); }
          if (e.key === 'Escape') revert();
        }}
      />
      {dirty ? (
        <>
          <button type="button" className={styles.primary} onClick={commit}>{saveLabel}</button>
          <button type="button" className={styles.draftCancel} onClick={revert} aria-label={`Descartar el cambio en ${label}`}>×</button>
        </>
      ) : null}
    </div>
  );
}
