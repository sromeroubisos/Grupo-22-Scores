'use client';

import { useCallback, useEffect, useState } from 'react';
import { OVERLAY_PLANS, PLAN_LABELS, type OverlayPlan } from '@/lib/overlay/overlayPlan';
import styles from '../page.module.css';

type Item = { id: string; created_at: string; nombre: string; organizacion: string; email: string; mensaje: string | null; role: string | null; roleLabel: string | null };

/** Quién pidió usar los overlays. Sin pedidos no se dibuja nada. */
export default function OverlayRequests({ onGranted }: { onGranted: () => void }) {
  const [items, setItems] = useState<Item[]>([]);
  const [plans, setPlans] = useState<Record<string, OverlayPlan>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await fetch('/api/admin/super/overlay-requests', { cache: 'no-store' });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error);
      setItems(body.requests);
    } catch {
      setError('No se pudieron leer los pedidos de overlays.');
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const answer = async (email: string, action: 'dar' | 'descartar') => {
    setBusy(email);
    setError(null);
    try {
      const response = await fetch('/api/admin/super/overlay-requests', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, action, plan: plans[email] ?? 'colores' }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(body?.error);
      setItems((now) => now.filter((item) => item.email !== email));
      if (action === 'dar') onGranted();
    } catch (cause) {
      setError((cause instanceof Error && cause.message) || 'No se pudo guardar.');
    } finally {
      setBusy(null);
    }
  };

  if (!items.length && !error) return null;
  return (
    <section className={styles.slab} style={{ marginBottom: 24, padding: 18 }}>
      <h2 style={{ margin: 0, fontSize: 17 }}>Pedidos de overlays{items.length ? ` (${items.length})` : ''}</h2>
      {error ? <p role="alert" style={{ margin: '10px 0 0', color: '#f87171' }}>{error}</p> : null}
      {items.map((item) => {
        const blocked = item.role !== 'fan' && item.role !== 'usuario_overlay';
        return (
          <div key={item.id} style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center', justifyContent: 'space-between', padding: '14px 0', borderTop: '1px solid rgba(255,255,255,0.08)', marginTop: 14 }}>
            <div style={{ minWidth: 0, flex: '1 1 320px', fontSize: 14, lineHeight: 1.5, overflowWrap: 'anywhere' }}>
              <b>{item.nombre}</b> · {item.organizacion}
              <br /><a href={`mailto:${item.email}`}>{item.email}</a> · {new Date(item.created_at).toLocaleDateString('es-AR')}
              {item.mensaje ? <p style={{ margin: '4px 0 0', whiteSpace: 'pre-line', color: 'var(--basalt-400)' }}>{item.mensaje}</p> : null}
              {blocked ? (
                <p style={{ margin: '4px 0 0', color: '#fbbf24' }}>
                  {item.role ? `Ya tiene el rol ${item.roleLabel}: si se lo cambiás, lo pierde.` : 'Todavía no tiene cuenta con ese mail: escribile para que la cree.'}
                </p>
              ) : null}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <select
                aria-label={`Plan para ${item.nombre}`}
                value={plans[item.email] ?? 'colores'}
                onChange={(event) => setPlans((now) => ({ ...now, [item.email]: event.target.value as OverlayPlan }))}
                className={styles.btn}
              >
                {OVERLAY_PLANS.map((plan) => <option key={plan} value={plan} style={{ color: '#111' }}>{PLAN_LABELS[plan]}</option>)}
              </select>
              <button type="button" className={`${styles.btn} ${styles.btnPrimary}`} disabled={blocked || busy !== null} onClick={() => void answer(item.email, 'dar')}>Dar acceso</button>
              <button type="button" className={styles.btn} disabled={busy !== null} onClick={() => void answer(item.email, 'descartar')}>Descartar</button>
            </div>
          </div>
        );
      })}
    </section>
  );
}
