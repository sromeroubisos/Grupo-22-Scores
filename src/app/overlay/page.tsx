import type { Metadata } from 'next';
import { getOverlayAccess } from '@/lib/auth/overlayAccess';
import { getOverlayPlan } from '@/lib/server/overlayPlanStore';
import { createAdminClient } from '@/lib/supabase/admin';
import { hasSharedLinks } from '@/lib/server/overlayLinksStore';
import UiFonts from './_components/UiFonts';
import OverlayBuilder from './OverlayBuilder';
import OverlayLanding from './_landing/OverlayLanding';

export const metadata: Metadata = {
  title: 'Overlays para transmitir partidos · G22 Scores',
  description: 'Marcadores, placas y pantallas en vivo para OBS y vMix. Mirá los diseños y pedí acceso.',
  alternates: { canonical: '/overlay' },
  openGraph: { title: 'Overlays para transmitir partidos · G22 Scores', url: '/overlay', images: ['/overlay-demo/partido.webp'] },
};

/** ¿Ya pidió acceso y está esperando? Si no se puede saber, se muestra el formulario. */
async function hasOpenRequest(email: string): Promise<boolean> {
  try {
    const { data } = await createAdminClient().from('club_leads').select('id').eq('origen', 'overlays').eq('estado', 'nuevo').eq('email', email).limit(1);
    return Boolean(data?.length);
  } catch {
    return false;
  }
}

/**
 * El generador es para quien tiene el rol `usuario_overlay` (o es admin
 * global). El resto ve la landing, con el formulario para pedir acceso. Los
 * overlays en sí (/overlay/partido/…, /overlay/manual/…) siguen públicos: los
 * abre OBS o vMix, que no tienen sesión.
 */
export default async function OverlayBuilderPage() {
  const access = await getOverlayAccess();
  if (access.status === 'signed-out') return <><UiFonts /><OverlayLanding email={null} waiting={false} /></>;

  // Sin el rol, pero con overlays que alguien le compartió: entra solo a gestionar esos.
  const sharedOnly = access.status === 'denied' && (await hasSharedLinks(access.userId));
  if (access.status === 'denied' && !sharedOnly) {
    return <><UiFonts /><OverlayLanding email={access.email} waiting={access.email ? await hasOpenRequest(access.email) : false} /></>;
  }

  // El plan decide qué se puede personalizar (y al aire se vuelve a aplicar).
  const plan = await getOverlayPlan(access.userId, access.role).catch(() => 'basico' as const);
  return <><UiFonts /><OverlayBuilder plan={plan} canCreate={!sharedOnly} /></>;
}
