'use client';

import Link from 'next/link';
import { useRef, useState, type FormEvent } from 'react';
import { OVERLAY_PROGRAMS, overlayRequestErrors, overlayRequestSchema, PROGRAM_LABELS } from '@/lib/leads/overlayRequest';
import styles from './landing.module.css';

const MAIL = 'hola@g22scores.com';

export default function RequestForm({ email, waiting }: { email: string | null; waiting: boolean }) {
  const form = useRef<HTMLFormElement | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<string | null>(waiting ? email : null);

  const showErrors = (errors: Record<string, string>) => {
    setFields(errors);
    const first = form.current?.querySelector<HTMLElement>(Object.keys(errors).map((name) => `[name="${name}"]`).join(','));
    first?.focus();
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setError(null);
    const parsed = overlayRequestSchema.safeParse(data);
    if (!parsed.success) { showErrors(overlayRequestErrors(parsed.error)); return; }
    setFields({});
    setSending(true);
    try {
      const response = await fetch('/api/leads/overlay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...parsed.data, sitioWeb: data.sitioWeb }),
      });
      const body = await response.json().catch(() => null);
      if (response.ok) setSent(parsed.data.email);
      else {
        if (body?.fields) showErrors(body.fields);
        setError(body?.error ?? 'No pudimos mandar el pedido.');
      }
    } catch {
      setError('No hay conexión. Lo que escribiste sigue acá: probá de nuevo.');
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div className={styles.done} role="status">
        <h3>Recibimos tu pedido</h3>
        <p>Te respondemos a <b>{sent}</b>. Cuando esté activo, entrás a esta misma página y ya podés armar tus overlays.</p>
        {email ? null : <Link href="/register" prefetch={false} className={styles.cta}>Crear mi cuenta con ese mail</Link>}
      </div>
    );
  }

  const field = (name: string) => ({ name, id: `pedido-${name}`, 'aria-invalid': fields[name] ? true : undefined, 'aria-describedby': fields[name] ? `error-${name}` : undefined });
  const problem = (name: string) => (fields[name] ? <span className={styles.problem} id={`error-${name}`}>{fields[name]}</span> : null);

  return (
    <form className={styles.form} ref={form} onSubmit={submit} noValidate>
      <label htmlFor="pedido-nombre">Nombre</label>
      <input {...field('nombre')} autoComplete="name" maxLength={120} />
      {problem('nombre')}

      <label htmlFor="pedido-email">Mail</label>
      <input {...field('email')} type="email" inputMode="email" autoComplete="email" maxLength={160} defaultValue={email ?? ''} readOnly={Boolean(email)} />
      {problem('email')}

      <label htmlFor="pedido-canal">Club, torneo o canal que transmitís</label>
      <input {...field('canal')} maxLength={160} />
      {problem('canal')}

      <label htmlFor="pedido-programa">Con qué transmitís</label>
      <select {...field('programa')} defaultValue="obs">
        {OVERLAY_PROGRAMS.map((id) => <option key={id} value={id}>{PROGRAM_LABELS[id]}</option>)}
      </select>
      {problem('programa')}

      <label htmlFor="pedido-mensaje">Algo más (opcional)</label>
      <textarea {...field('mensaje')} rows={3} maxLength={1000} />
      {problem('mensaje')}

      <div className={styles.trap} aria-hidden="true"><input name="sitioWeb" tabIndex={-1} autoComplete="off" /></div>

      {error ? <p className={styles.failed} role="alert">{error}</p> : null}
      <button type="submit" className={styles.cta} disabled={sending}>{sending ? 'Mandando…' : 'Pedir acceso'}</button>
      <p className={styles.alt}>También podés escribir a <a href={`mailto:${MAIL}?subject=${encodeURIComponent('Acceso a overlays')}`}>{MAIL}</a>.</p>
    </form>
  );
}
