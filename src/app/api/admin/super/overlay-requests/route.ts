import { NextResponse, type NextRequest } from 'next/server';
import { requireGlobalAdminContext } from '@/lib/auth/permissions';
import { getRoleLabel, hasOverlayAccess, normalizeRole } from '@/lib/auth/roles';
import { OVERLAY_PLANS, type OverlayPlan } from '@/lib/overlay/overlayPlan';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

/**
 * Pedidos de acceso a overlays, para la administración global.
 *   GET    los que esperan respuesta, uno por mail, con el estado de su cuenta.
 *   PATCH  { email, action: 'dar' | 'descartar', plan? }
 */

type Lead = { id: string; created_at: string; nombre: string; organizacion: string; email: string | null; mensaje: string | null };
type Account = { id: string; email: string; role: string | null };

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

async function allowed() {
  try {
    await requireGlobalAdminContext(await createClient());
    return true;
  } catch {
    return false;
  }
}

async function accountOf(email: string): Promise<Account | null> {
  const admin = createAdminClient();
  // `_` y `%` son comodines de ilike: un mail se busca exacto, sin mirar mayúsculas.
  const { data, error } = await admin.from('users').select('id, email, role').ilike('email', email.replace(/[\\%_]/g, '\\$&')).limit(1);
  if (error) throw new Error(error.message);
  return ((data as Account[] | null) ?? [])[0] ?? null;
}

export async function GET() {
  if (!(await allowed())) return fail('No autorizado', 401);
  const { data, error } = await createAdminClient()
    .from('club_leads')
    .select('id, created_at, nombre, organizacion, email, mensaje')
    .eq('origen', 'overlays')
    .eq('estado', 'nuevo')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) return fail('No se pudieron leer los pedidos.', 500);

  const latest = new Map<string, Lead>();
  for (const lead of (data as Lead[] | null) ?? []) if (lead.email && !latest.has(lead.email)) latest.set(lead.email, lead);
  try {
    const requests = await Promise.all([...latest.values()].slice(0, 50).map(async (lead) => {
      const account = await accountOf(lead.email!);
      return { ...lead, role: account ? normalizeRole(account.role) : null, roleLabel: account ? getRoleLabel(account.role) : null };
    }));
    return NextResponse.json({ requests });
  } catch {
    return fail('No se pudieron leer las cuentas.', 500);
  }
}

export async function PATCH(request: NextRequest) {
  if (!(await allowed())) return fail('No autorizado', 401);
  const body = (await request.json().catch(() => null)) as { email?: unknown; action?: unknown; plan?: unknown } | null;
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!email || (body?.action !== 'dar' && body?.action !== 'descartar')) return fail('Pedido inválido', 400);
  const admin = createAdminClient();

  if (body.action === 'dar') {
    if (!OVERLAY_PLANS.includes(body.plan as OverlayPlan)) return fail('Elegí un plan.', 400);
    const account = await accountOf(email).catch(() => undefined);
    if (account === undefined) return fail('No se pudo buscar la cuenta.', 500);
    if (!account) return fail('Todavía no tiene cuenta en G22 con ese mail.', 409);
    // Una cuenta tiene UN rol: dárselo a quien administra un club o un torneo le sacaría el suyo.
    const role = normalizeRole(account.role);
    if (role !== 'fan' && !hasOverlayAccess(role)) return fail(`Ya tiene el rol ${getRoleLabel(role)}: si se lo cambiás, lo pierde.`, 409);

    // El plan primero: si falla, no queda con el rol y un plan que no es.
    const plan = await admin.from('overlay_plans').upsert({ user_id: account.id, plan: body.plan, updated_at: new Date().toISOString() });
    if (plan.error) return fail('No se pudo guardar el plan.', 500);
    if (role === 'fan') {
      const updated = await admin.from('users').update({ role: 'usuario_overlay' }).eq('id', account.id);
      if (updated.error) return fail('No se pudo dar el acceso.', 500);
    }
  }

  const { error } = await admin.from('club_leads').update({ estado: 'cerrado' }).eq('origen', 'overlays').eq('email', email).eq('estado', 'nuevo');
  if (error) return fail('El pedido no se pudo cerrar.', 500);
  return NextResponse.json({ ok: true });
}
